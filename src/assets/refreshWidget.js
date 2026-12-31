/**
 * 自定义贴图 - 悬浮刷新按钮
 *
 * 贴图加载失败或卡住后不会自己重试：静态图片与动图缓存都只会保留那份失败结果，
 * 而 BC 也不会在没有人触发 CharacterRefresh 的情况下重新执行 AfterDraw。
 * 这里提供一个贴边半隐藏的小悬浮按钮：
 * - 拖拽只改变垂直位置，松手后吸附到最近的左右边缘，并自动收进去一半
 * - 点击展开当前房间的贴图列表，显示每张图的状态（已加载 / 加载中 / 失败 / 隐藏 / 屏蔽 / 域名未信任）
 * - 可对单张贴图丢弃缓存并重新请求，也可以一次重试全部加载中 / 失败的贴图
 *
 * DOM 只在进入聊天室时创建；模块顶层不碰 document，方便在 Node 测试环境导入纯函数。
 */

import { t } from "../i18n/index.js";
import { Logger, resetCorsImage } from "@lib/utils.js";
import { resetAnimatedImage } from "@lib/gifPlayer.js";
import { ASSET_NAME, MAX_TEXTURE_COUNT } from "./constants.js";
import {
    resolveCharacterParams,
    renderParamsEqual,
    resolveTextureImageUrl,
    resolveMaskPlan,
    getMaskImage,
    getTextureStatusFromParams,
    isTextureBlocked,
    getBlockedPlayers,
    hasBlinkActionSettings
} from "./textureReadiness.js";
import {
    isUrlAllowed,
    getImageLoadingEnabled,
    getRefreshWidgetEnabled,
    getSettings,
    saveSettings,
    extractDomain,
    addDomainToWhitelist,
    REFRESH_WIDGET_EVENT,
    getPlayerLoadMode,
    setPlayerLoadMode,
    isCharacterTextureLoadAllowed,
    PLAYER_LOAD_SCOPE_EVENT
} from "./settings.js";
import { PLAYER_LOAD_MODES, normalizePlayerLoadMode } from "../lib/playerLoadScope.mjs";
import { queueOneShotRefresh, invalidateTextureRenderCache } from "@lib/refreshScheduler.js";
import { resetCutout } from "@lib/backgroundRemoval.js";

const ROOT_ID = "ShuangRefreshWidget";
const LAYOUT_STORAGE_KEY = "SCA_refresh_widget_layout";
const FAB_SIZE = 34;
const FAB_MARGIN = 8;
const PANEL_WIDTH = 330;
const PANEL_MAX_HEIGHT = 420;
const PANEL_MARGIN = 8;
const DRAG_THRESHOLD = 5;
const COLLAPSE_DELAY_MS = 1400;
/** 点「隐藏」后先留在面板里展示提示，再真正收起 */
const HIDE_HINT_MS = 2600;
const TICK_MS = 1200;
/** 面板关闭时只为角标做全房间扫描，降低到每 4.8 秒一次；面板打开时仍每 tick 刷新 */
const CLOSED_SCAN_INTERVAL_MS = 4800;

const REFRESH_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4.5V11h-6.5"/></svg>`;

const STATUS_LABEL_KEYS = {
    ready: "refreshWidget.ready",
    loading: "refreshWidget.loading",
    failed: "refreshWidget.failed",
    hidden: "refreshWidget.hidden",
    blocked: "refreshWidget.blocked",
    untrusted: "refreshWidget.untrusted",
    disabled: "refreshWidget.disabled",
    skipped: "refreshWidget.skipped"
};

// === 纯函数（可单测） ===

/** 依据松手位置决定吸附到哪一侧，而不是记住一个可能已经越界的旧位置 */
export function pickDock(x, viewportWidth) {
    return Number(x) < Number(viewportWidth) / 2 ? "left" : "right";
}

/** 把按钮垂直位置夹在可视区域内，避免窗口变小后按钮跑到画面外 */
export function clampFabTop(top, viewportHeight, fabSize = FAB_SIZE, margin = FAB_MARGIN) {
    const max = Math.max(margin, (Number(viewportHeight) || 0) - fabSize - margin);
    return Math.min(Math.max(Math.round(Number(top) || 0), margin), max);
}

/** 统计面板摘要与角标：只关心「还在加载」和「加载失败」 */
export function summarizeEntries(entries) {
    let loading = 0;
    let failed = 0;
    for (const entry of entries || []) {
        if (entry.state === "loading") loading++;
        else if (entry.state === "failed") failed++;
    }
    return { total: entries?.length || 0, loading, failed };
}

/** 已经加载成功的贴图也允许重刷（例如图床换了内容但网址没变） */
export function isRetryableState(state) {
    return state === "ready" || state === "loading" || state === "failed";
}

const TRUSTABLE_DOMAIN_RE = /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/;

/**
 * 列出这一行中可以一键信任的域名：只接受 https，且域名要能通过白名单校验。
 * 贴图本身未信任、或蒙版未信任（贴图可能已加载但也算异常）都要能处理。
 */
export function getTrustableDomains(entry) {
    const domains = [];
    const add = url => {
        if (typeof url !== "string" || !url.startsWith("https://")) return;
        const domain = (extractDomain(url) || "").toLowerCase();
        if (!domain || !TRUSTABLE_DOMAIN_RE.test(domain) || domains.includes(domain)) return;
        domains.push(domain);
    };
    for (const usage of entry?.usages || [entry]) {
        if (!usage) continue;
        if (usage.state === "untrusted") add(usage.rawUrl);
        if (usage.maskState === "untrusted") {
            add(usage.maskRawUrl);
            if (Array.isArray(usage.maskSourceUrls)) for (const url of usage.maskSourceUrls) add(url);
            else add(usage.maskSourceUrl);
        }
    }
    return domains;
}

/** 把这些域名写入白名单，返回本次新增成功的域名列表 */
export function trustEntryDomains(entry) {
    const added = [];
    for (const domain of getTrustableDomains(entry)) {
        if (addDomainToWhitelist(domain)) added.push(domain);
    }
    return added;
}

/** 同一网址在多处使用时，按最需要处理的状态展示 */
const GROUP_STATE_PRIORITY = ["failed", "loading", "ready", "untrusted", "disabled", "hidden", "blocked", "skipped"];

function groupStateRank(state) {
    const rank = GROUP_STATE_PRIORITY.indexOf(state);
    return rank === -1 ? GROUP_STATE_PRIORITY.length : rank;
}

/**
 * 按实际请求地址合并贴图条目：同一张图被多个玩家/图层引用时只保留一行。
 * 重复使用不影响状态：只要有任意一处失败/加载中就显示异常，否则显示已加载或未显示原因。
 * 保留首次出现的顺序，避免状态刷新时行位置跳动。
 */
export function groupEntriesByTexture(entries) {
    const groups = new Map();
    for (const entry of entries || []) {
        const key = entry.url || entry.rawUrl || "";
        let group = groups.get(key);
        if (!group) {
            group = { key, url: entry.url || entry.rawUrl || "", state: entry.state, count: 0, usages: [] };
            groups.set(key, group);
        }
        group.usages.push(entry);
        group.count++;
        if (groupStateRank(entry.state) < groupStateRank(group.state)) group.state = entry.state;
    }
    return [...groups.values()];
}

// === 模块状态 ===

let root = null;
let fab = null;
let badge = null;
let panel = null;
let listEl = null;
let summaryEl = null;
let retryAllBtn = null;
let hideBtn = null;
let scopeSelect = null;
let layout = null;
let panelOpen = false;
let entries = [];
/** 等待二次确认信任的条目 key（面板每 1.2 秒重绘，确认状态要跨重绘保留） */
let pendingTrustKey = null;
let drag = null;
let collapseTimer = null;
let hideTimer = null;
let hiding = false;
let ticker = null;
let installed = false;
let lastBadgeScanAt = 0;
let renderedListSignature = "";

// === 基础工具 ===

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function getViewport() {
    return {
        width: window.innerWidth || document.documentElement?.clientWidth || 800,
        height: window.innerHeight || document.documentElement?.clientHeight || 600
    };
}

function getLayout() {
    if (layout) return layout;
    const { height } = getViewport();
    layout = { dock: "right", top: Math.round(height * 0.42) };
    try {
        const saved = JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) || "null");
        if (saved?.dock === "left" || saved?.dock === "right") layout.dock = saved.dock;
        if (Number.isFinite(saved?.top)) layout.top = saved.top;
    } catch (_) {
        // 存档损坏或浏览器禁用 localStorage：当作没存过位置
    }
    return layout;
}

function saveLayout() {
    try { localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(getLayout())); } catch (_) { /* 忽略写入失败 */ }
}

function isChatRoomActive() {
    try {
        return typeof CurrentScreen !== "undefined" && CurrentScreen === "ChatRoom"
            && typeof Player !== "undefined" && !!Player && Player.MemberNumber > 0;
    } catch (_) {
        return false;
    }
}

function displayName(character) {
    try {
        if (typeof CharacterNickname === "function") {
            const name = CharacterNickname(character);
            if (name) return name;
        }
    } catch (_) { /* 角色对象可能在切换房间时缺字段 */ }
    return character?.Nickname || character?.Name || `#${character?.MemberNumber ?? "?"}`;
}

// === 样式 ===

let styleInjected = false;

function injectStyle() {
    if (styleInjected) return;
    styleInjected = true;
    const style = document.createElement("style");
    style.id = "ShuangRefreshWidgetStyle";
    style.textContent = `
#${ROOT_ID} { position:fixed; inset:0; z-index:950; pointer-events:none; font-family:Arial,'Microsoft YaHei',sans-serif; }
#${ROOT_ID}[hidden] { display:none; }
#${ROOT_ID} .sca-rw-fab {
    position:absolute; width:${FAB_SIZE}px; height:${FAB_SIZE}px; padding:0; border-radius:50%;
    border:1px solid rgba(255,255,255,.28); background:rgba(32,35,41,.9); color:#eef0f4;
    display:flex; align-items:center; justify-content:center; cursor:grab; pointer-events:auto;
    touch-action:none; box-shadow:0 2px 8px rgba(0,0,0,.35);
    transition:transform .18s ease, background .15s, box-shadow .15s;
}
#${ROOT_ID} .sca-rw-fab:hover { background:rgba(52,57,66,.96); box-shadow:0 3px 14px rgba(0,0,0,.5); }
#${ROOT_ID} .sca-rw-fab:active { cursor:grabbing; }
#${ROOT_ID} .sca-rw-fab svg { width:18px; height:18px; pointer-events:none; }
#${ROOT_ID}.sca-rw-peek.sca-rw-left .sca-rw-fab { transform:translateX(-50%); }
#${ROOT_ID}.sca-rw-peek.sca-rw-right .sca-rw-fab { transform:translateX(50%); }
#${ROOT_ID}.sca-rw-dragging .sca-rw-fab { transition:none; cursor:grabbing; }
#${ROOT_ID} .sca-rw-spin svg { animation:sca-rw-spin-anim .7s ease; }
@keyframes sca-rw-spin-anim { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
#${ROOT_ID} .sca-rw-badge {
    position:absolute; top:-4px; min-width:15px; height:15px; padding:0 3px; border-radius:8px;
    background:#f08c00; color:#fff; font-size:10px; font-weight:700; line-height:15px;
    text-align:center; pointer-events:none; box-shadow:0 1px 3px rgba(0,0,0,.5);
}
#${ROOT_ID}.sca-rw-left .sca-rw-badge { right:-3px; }
#${ROOT_ID}.sca-rw-right .sca-rw-badge { left:-3px; }
#${ROOT_ID} .sca-rw-badge[hidden] { display:none; }
#${ROOT_ID} .sca-rw-badge-failed { background:#e53935; }
#${ROOT_ID} .sca-rw-panel {
    position:absolute; display:flex; flex-direction:column; overflow:hidden; pointer-events:auto;
    background:rgba(24,26,31,.97); color:#f1f2f4; border:1px solid rgba(255,255,255,.16);
    border-radius:10px; box-shadow:0 12px 32px rgba(0,0,0,.5);
}
#${ROOT_ID} .sca-rw-panel[hidden] { display:none; }
#${ROOT_ID} .sca-rw-head { display:flex; align-items:center; gap:8px; padding:8px 10px 6px 12px; border-bottom:1px solid rgba(255,255,255,.1); }
#${ROOT_ID} .sca-rw-title { flex:1; font-size:13px; font-weight:700; letter-spacing:.2px; }
#${ROOT_ID} .sca-rw-retry-all {
    padding:3px 8px; border-radius:5px; border:1px solid rgba(76,175,80,.55);
    background:rgba(76,175,80,.18); color:#9fe0a8; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-retry-all:hover:not(:disabled) { background:rgba(76,175,80,.3); }
#${ROOT_ID} .sca-rw-retry-all:disabled { opacity:.35; cursor:default; }
#${ROOT_ID} .sca-rw-close { width:22px; height:22px; border:none; border-radius:4px; background:transparent; color:#b9bec7; font-size:18px; line-height:1; cursor:pointer; }
#${ROOT_ID} .sca-rw-close:hover { background:rgba(255,255,255,.12); color:#fff; }
#${ROOT_ID} .sca-rw-hide {
    padding:2px 8px; border-radius:5px; border:1px solid rgba(255,255,255,.22);
    background:rgba(255,255,255,.08); color:#d9dde3; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-hide:hover:not(:disabled) { background:rgba(255,255,255,.18); color:#fff; }
#${ROOT_ID} .sca-rw-hide:disabled { opacity:.45; cursor:default; }
#${ROOT_ID} .sca-rw-summary.sca-rw-hint { color:#ffd28a; background:rgba(255,210,138,.08); }
#${ROOT_ID} .sca-rw-summary { padding:5px 12px; font-size:11px; color:#9aa1ab; border-bottom:1px solid rgba(255,255,255,.07); }
#${ROOT_ID} .sca-rw-list { overflow-y:auto; overscroll-behavior:contain; padding:4px 0; }
#${ROOT_ID} .sca-rw-empty { padding:18px 12px; text-align:center; font-size:12px; color:#9aa1ab; }
#${ROOT_ID} .sca-rw-row { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:8px; align-items:center; padding:4px 10px 4px 12px; }
#${ROOT_ID} .sca-rw-actions { display:flex; align-items:center; gap:4px; }
#${ROOT_ID} .sca-rw-trust {
    height:24px; padding:0 7px; border-radius:5px; border:1px solid rgba(255,167,56,.55);
    background:rgba(255,167,56,.18); color:#ffc98a; font-size:11px; white-space:nowrap; cursor:pointer;
}
#${ROOT_ID} .sca-rw-trust:hover { background:rgba(255,167,56,.32); color:#fff; }
#${ROOT_ID} .sca-rw-trust-confirm { border-color:rgba(76,175,80,.6); background:rgba(76,175,80,.22); color:#9fe0a8; }
#${ROOT_ID} .sca-rw-trust-confirm:hover { background:rgba(76,175,80,.36); color:#e6ffe9; }
#${ROOT_ID} .sca-rw-trust-cancel { border-color:rgba(255,255,255,.22); background:rgba(255,255,255,.08); color:#d9dde3; }
#${ROOT_ID} .sca-rw-trust-cancel:hover { background:rgba(255,255,255,.2); color:#fff; }
#${ROOT_ID} .sca-rw-row:hover { background:rgba(255,255,255,.06); }
#${ROOT_ID} .sca-rw-info { min-width:0; }
#${ROOT_ID} .sca-rw-line { display:flex; align-items:center; gap:6px; }
#${ROOT_ID} .sca-rw-count { padding:1px 5px; border-radius:8px; background:rgba(255,255,255,.08); font-size:10px; color:#aeb5bf; white-space:nowrap; }
#${ROOT_ID} .sca-rw-state { padding:1px 6px; border-radius:8px; font-size:10px; white-space:nowrap; }
#${ROOT_ID} .sca-rw-state-ready { background:rgba(76,175,80,.18); color:#8de39a; }
#${ROOT_ID} .sca-rw-state-loading { background:rgba(245,158,11,.18); color:#ffc46b; }
#${ROOT_ID} .sca-rw-state-failed { background:rgba(229,57,53,.2); color:#ff8b86; }
#${ROOT_ID} .sca-rw-state-hidden { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-blocked { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-disabled { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-untrusted { background:rgba(230,81,0,.2); color:#ffab73; }
#${ROOT_ID} .sca-rw-state-skipped { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-scope-row { display:flex; align-items:center; gap:8px; padding:6px 12px; border-bottom:1px solid rgba(255,255,255,.07); }
#${ROOT_ID} .sca-rw-scope-label { flex-shrink:0; font-size:11px; color:#9aa1ab; }
#${ROOT_ID} .sca-rw-scope-select {
    flex:1; min-width:0; padding:3px 6px; border-radius:5px; border:1px solid rgba(255,255,255,.22);
    background:rgba(255,255,255,.08); color:#eef0f4; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-scope-select option { background:#1c1e23; color:#eef0f4; }
#${ROOT_ID} .sca-rw-url { margin-top:1px; font-size:10px; color:#8d95a1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#${ROOT_ID} .sca-rw-refresh {
    width:24px; height:24px; padding:3px; border-radius:5px; border:1px solid transparent;
    background:rgba(255,255,255,.07); color:#dfe3e9; display:flex; align-items:center; justify-content:center; cursor:pointer;
}
#${ROOT_ID} .sca-rw-refresh:hover:not(:disabled) { background:rgba(255,255,255,.16); }
#${ROOT_ID} .sca-rw-refresh:disabled { opacity:.25; cursor:default; }
#${ROOT_ID} .sca-rw-refresh svg { width:14px; height:14px; }
`;
    document.head.appendChild(style);
}

// === DOM 构建 ===

function buildDom() {
    if (root) return;
    injectStyle();

    root = el("div");
    root.id = ROOT_ID;
    root.classList.add("sca-rw-peek", "sca-rw-right");

    fab = el("button", "sca-rw-fab");
    fab.type = "button";
    fab.title = t("refreshWidget.button_title");
    fab.setAttribute("aria-label", t("refreshWidget.button_title"));
    fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = REFRESH_SVG;
    badge = el("span", "sca-rw-badge");
    badge.hidden = true;
    fab.appendChild(badge);

    panel = el("div", "sca-rw-panel");
    panel.hidden = true;
    const head = el("div", "sca-rw-head");
    head.appendChild(el("span", "sca-rw-title", t("refreshWidget.title")));
    retryAllBtn = el("button", "sca-rw-retry-all", t("refreshWidget.retry_all"));
    retryAllBtn.type = "button";
    retryAllBtn.disabled = true;
    retryAllBtn.addEventListener("click", () => {
        retryTextures(entries.filter(entry => entry.state === "loading" || entry.state === "failed"));
    });
    const closeButton = el("button", "sca-rw-close", "×");
    closeButton.type = "button";
    closeButton.title = t("refreshWidget.close");
    closeButton.setAttribute("aria-label", t("refreshWidget.close"));
    closeButton.addEventListener("click", closePanel);
    hideBtn = el("button", "sca-rw-hide", t("refreshWidget.hide"));
    hideBtn.type = "button";
    hideBtn.title = t("refreshWidget.hide_hint");
    hideBtn.setAttribute("aria-label", t("refreshWidget.hide"));
    hideBtn.addEventListener("click", hideWidget);
    head.append(retryAllBtn, hideBtn, closeButton);

    const scopeRow = el("div", "sca-rw-scope-row");
    scopeRow.appendChild(el("span", "sca-rw-scope-label", t("refreshWidget.player_scope")));
    scopeSelect = el("select", "sca-rw-scope-select");
    scopeSelect.setAttribute("aria-label", t("refreshWidget.player_scope"));
    scopeSelect.title = t("settings.player_load_scope_help");
    for (const mode of PLAYER_LOAD_MODES) {
        const option = el("option", "", t(`settings.player_load_scope_${mode}`));
        option.value = mode;
        scopeSelect.appendChild(option);
    }
    scopeSelect.addEventListener("change", () => {
        setPlayerLoadMode(normalizePlayerLoadMode(scopeSelect.value));
    });
    scopeRow.appendChild(scopeSelect);

    summaryEl = el("div", "sca-rw-summary");
    listEl = el("div", "sca-rw-list");
    panel.append(head, scopeRow, summaryEl, listEl);
    root.append(fab, panel);
    document.body.appendChild(root);

    fab.addEventListener("pointerenter", expandFab);
    fab.addEventListener("pointerleave", scheduleCollapse);
    fab.addEventListener("pointerdown", onFabPointerDown);
    fab.addEventListener("pointermove", onFabPointerMove);
    fab.addEventListener("pointerup", onFabPointerUp);
    fab.addEventListener("pointercancel", onFabPointerCancel);
    fab.addEventListener("keydown", onFabKeyDown);
}

// === 位置与展开 ===

function applyLayout() {
    if (!root) return;
    const { width, height } = getViewport();
    const state = getLayout();
    state.top = clampFabTop(state.top, height);
    root.classList.toggle("sca-rw-left", state.dock === "left");
    root.classList.toggle("sca-rw-right", state.dock === "right");
    fab.style.top = state.top + "px";
    fab.style.left = (state.dock === "left" ? 0 : Math.max(0, width - FAB_SIZE)) + "px";
    if (panelOpen) positionPanel();
}

function positionPanel() {
    if (!panel || panel.hidden) return;
    const { width, height } = getViewport();
    const panelWidth = Math.max(180, Math.min(PANEL_WIDTH, width - PANEL_MARGIN * 2));
    panel.style.width = panelWidth + "px";
    panel.style.maxHeight = Math.max(120, Math.min(PANEL_MAX_HEIGHT, height - PANEL_MARGIN * 2)) + "px";
    const top = Math.min(
        Math.max(getLayout().top + FAB_SIZE / 2 - panel.offsetHeight / 2, PANEL_MARGIN),
        Math.max(PANEL_MARGIN, height - panel.offsetHeight - PANEL_MARGIN)
    );
    panel.style.top = Math.round(top) + "px";
    panel.style.left = getLayout().dock === "left"
        ? (FAB_SIZE + PANEL_MARGIN) + "px"
        : Math.max(PANEL_MARGIN, width - FAB_SIZE - PANEL_MARGIN - panelWidth) + "px";
}

function expandFab() {
    if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
    }
    root?.classList.remove("sca-rw-peek");
}

function scheduleCollapse() {
    if (!root || panelOpen) return;
    clearTimeout(collapseTimer);
    collapseTimer = setTimeout(() => {
        collapseTimer = null;
        if (!panelOpen && !drag && !fab.matches(":hover")) root.classList.add("sca-rw-peek");
    }, COLLAPSE_DELAY_MS);
}

// === 拖拽与点击 ===

function onFabPointerDown(event) {
    if (event.pointerType !== "touch" && event.button !== 0) return;
    expandFab();
    drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTop: getLayout().top,
        moved: false
    };
    try { fab.setPointerCapture(event.pointerId); } catch (_) { /* 不支持捕获时仍可继续 */ }
    event.preventDefault();
}

function onFabPointerMove(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
        drag.moved = true;
        root.classList.add("sca-rw-dragging");
        if (panelOpen) closePanel();
    }
    getLayout().top = clampFabTop(drag.startTop + dy, getViewport().height);
    applyLayout();
    event.preventDefault();
}

function onFabPointerUp(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const wasDrag = drag.moved;
    drag = null;
    root.classList.remove("sca-rw-dragging");
    try { fab.releasePointerCapture(event.pointerId); } catch (_) { /* 已经释放 */ }
    if (!wasDrag) {
        togglePanel();
        return;
    }
    getLayout().dock = pickDock(event.clientX, getViewport().width);
    saveLayout();
    applyLayout();
    scheduleCollapse();
}

function onFabPointerCancel(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    root.classList.remove("sca-rw-dragging");
    applyLayout();
    scheduleCollapse();
}

function onFabKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    togglePanel();
}

// === 面板 ===

function togglePanel() {
    if (panelOpen) closePanel();
    else openPanel();
}

function openPanel() {
    if (!root || !getRefreshWidgetEnabled()) return;
    clearHideHint();
    panelOpen = true;
    expandFab();
    fab.setAttribute("aria-expanded", "true");
    refreshPanelContents();
    panel.hidden = false;
    positionPanel();
    // 点击面板/按钮以外的任何地方收起；capture 阶段监听，避免被游戏的点击处理吞掉
    document.addEventListener("pointerdown", onDocumentPointerDown, true);
    document.addEventListener("keydown", onDocumentKeyDown);
}

function closePanel() {
    if (!panelOpen) return;
    panelOpen = false;
    pendingTrustKey = null;
    if (panel) panel.hidden = true;
    fab?.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onDocumentPointerDown, true);
    document.removeEventListener("keydown", onDocumentKeyDown);
    scheduleCollapse();
}

function onDocumentPointerDown(event) {
    if (root?.contains(event.target)) return;
    closePanel();
}

/** 隐藏悬浮球：先写设置，再在面板里提示如何从设置重新打开，随后收起 */
function hideWidget() {
    const settings = getSettings();
    settings.refreshWidgetEnabled = false;
    saveSettings();
    hiding = true;
    if (hideBtn) hideBtn.disabled = true;
    if (retryAllBtn) retryAllBtn.disabled = true;
    if (summaryEl) {
        summaryEl.classList.add("sca-rw-hint");
        summaryEl.textContent = t("refreshWidget.hide_hint");
    }
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
        hideTimer = null;
        if (getRefreshWidgetEnabled()) return; // 提示期间已在设置里重新打开
        closePanel();
        if (root) root.hidden = true;
    }, HIDE_HINT_MS);
}

/** 恢复面板正常状态（设置里重新打开、或重新进入房间时） */
function clearHideHint() {
    hiding = false;
    clearTimeout(hideTimer);
    hideTimer = null;
    if (hideBtn) hideBtn.disabled = false;
    summaryEl?.classList.remove("sca-rw-hint");
}

function onDocumentKeyDown(event) {
    if (event.key === "Escape") closePanel();
}

function panelEntriesSignature() {
    const keys = entries.map(entry => {
        const maskFailures = (entry.usages || []).filter(usage => usage.state === "failed"
            && ["failed", "too_large", "untrusted", "unavailable"].includes(usage.maskState)).length;
        return [
            entry.key,
            entry.state,
            entry.count,
            maskFailures,
            getTrustableDomains(entry).join(","),
        ].join("|");
    });
    return `${pendingTrustKey || ""}\n${keys.join("\n")}`;
}

function refreshPanelContents() {
    if (scopeSelect) scopeSelect.value = getPlayerLoadMode();
    entries = collectRoomTextures();
    lastBadgeScanAt = Date.now();
    if (pendingTrustKey && !entries.some(entry => entry.key === pendingTrustKey && getTrustableDomains(entry).length)) {
        pendingTrustKey = null;
    }
    const counts = summarizeEntries(entries);
    if (summaryEl) summaryEl.textContent = t("refreshWidget.summary", [counts.total, counts.loading, counts.failed]);
    if (retryAllBtn) retryAllBtn.disabled = counts.loading + counts.failed === 0;
    const signature = panelEntriesSignature();
    if (signature !== renderedListSignature) renderList();
    updateBadge(entries);
}

function renderList() {
    if (!listEl) return;
    renderedListSignature = panelEntriesSignature();
    const scrollTop = listEl.scrollTop;
    const fragment = document.createDocumentFragment();
    if (!entries.length) {
        fragment.appendChild(el("div", "sca-rw-empty", t("refreshWidget.empty")));
    } else {
        for (const entry of entries) fragment.appendChild(buildEntryRow(entry));
    }
    listEl.replaceChildren(fragment);
    listEl.scrollTop = scrollTop;
}

function usageTooltip(entry) {
    const lines = (entry.usages || []).map(usage => `${usage.characterName} · ${t("refreshWidget.layer", [usage.layerIndex + 1])}`);
    return [entry.url, ...lines].join("\n");
}

function buildEntryRow(entry) {
    const row = el("div", "sca-rw-row");
    const info = el("div", "sca-rw-info");
    const line = el("div", "sca-rw-line");
    line.appendChild(el("span", `sca-rw-state sca-rw-state-${entry.state}`, statusLabel(entry.state)));
    if (entry.count > 1) line.appendChild(el("span", "sca-rw-count", t("refreshWidget.usage", [entry.count])));
    const maskFailures = (entry.usages || []).filter(usage => usage.state === "failed"
        && ["failed", "too_large", "untrusted", "unavailable"].includes(usage.maskState));
    if (maskFailures.length > 0) {
        const maskBadge = el("span", "sca-rw-state sca-rw-state-failed", t("refreshWidget.mask_failed"));
        maskBadge.title = maskFailures[0].maskRawUrl || maskFailures[0].maskUrl || "";
        line.appendChild(maskBadge);
    }
    const url = el("div", "sca-rw-url", entry.url.replace(/^https?:\/\//, ""));
    url.title = usageTooltip(entry);
    info.append(line, url);

    const actions = el("div", "sca-rw-actions");
    const domains = getTrustableDomains(entry);
    if (domains.length && pendingTrustKey === entry.key) {
        const confirmBtn = el("button", "sca-rw-trust sca-rw-trust-confirm", t("refreshWidget.trust_confirm"));
        confirmBtn.type = "button";
        confirmBtn.title = domains.join("\n");
        confirmBtn.addEventListener("click", () => confirmTrust(entry));
        const cancelBtn = el("button", "sca-rw-trust sca-rw-trust-cancel", "×");
        cancelBtn.type = "button";
        cancelBtn.title = t("listView.cancel");
        cancelBtn.setAttribute("aria-label", t("listView.cancel"));
        cancelBtn.addEventListener("click", () => {
            pendingTrustKey = null;
            renderList();
        });
        actions.append(confirmBtn, cancelBtn);
    } else {
        if (domains.length) {
            const trustBtn = el("button", "sca-rw-trust", t("editPanel.trust"));
            trustBtn.type = "button";
            trustBtn.title = t("refreshWidget.trust_hint");
            trustBtn.setAttribute("aria-label", t("refreshWidget.trust_hint"));
            trustBtn.addEventListener("click", () => {
                pendingTrustKey = entry.key;
                renderList();
            });
            actions.appendChild(trustBtn);
        }
        const button = el("button", "sca-rw-refresh");
        button.type = "button";
        button.innerHTML = REFRESH_SVG;
        button.title = t("refreshWidget.retry_one");
        button.setAttribute("aria-label", t("refreshWidget.retry_one"));
        button.disabled = !isRetryableState(entry.state);
        button.addEventListener("click", () => retryTextures([entry]));
        actions.appendChild(button);
    }
    row.append(info, actions);
    return row;
}

function statusLabel(state) {
    return t(STATUS_LABEL_KEYS[state] || "refreshWidget.failed");
}

// === 房间贴图收集 ===

function roomCharacters() {
    const characters = [];
    try {
        if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) characters.push(...ChatRoomCharacter);
        if (typeof Player !== "undefined" && Player && !characters.includes(Player)) characters.push(Player);
    } catch (_) {
        // 登录切换期间角色列表可能暂时不可用
    }
    return characters;
}

function collectRoomTextures() {
    return groupEntriesByTexture(collectTextureUsages());
}

function collectTextureUsages() {
    const blocked = getBlockedPlayers();
    const loadingEnabled = getImageLoadingEnabled();
    const result = [];
    for (const character of roomCharacters()) {
        if (!character?.Appearance) continue;
        const characterName = displayName(character);
        const memberNumber = character.MemberNumber ?? 0;
        for (let itemIndex = 0; itemIndex < character.Appearance.length; itemIndex++) {
            const item = character.Appearance[itemIndex];
            if (item?.Asset?.Name !== ASSET_NAME) continue;
            const textures = item.Property?.Textures;
            if (!Array.isArray(textures)) continue;
            for (let layerIndex = 0; layerIndex < Math.min(textures.length, MAX_TEXTURE_COUNT); layerIndex++) {
                const texture = textures[layerIndex];
                if (!texture) continue;
                const normalParams = resolveCharacterParams(texture, character, { blink: false });
                const blinkParams = hasBlinkActionSettings(texture)
                    ? resolveCharacterParams(texture, character, { blink: true })
                    : normalParams;
                const variants = [{ params: normalParams, suffix: "" }];
                if (!renderParamsEqual(normalParams, blinkParams)) variants.push({ params: blinkParams, suffix: "Blink" });
                for (const { params, suffix } of variants) {
                    if (!params.TextureURL) continue;
                    const state = resolveEntryState(texture, character, params, blocked, loadingEnabled);
                    const maskPlan = resolveMaskPlan(params);
                    const probeMask = maskPlan.configured
                        && !["blocked", "hidden", "disabled", "untrusted", "skipped"].includes(state);
                    const mask = probeMask ? getMaskImage(params, undefined, character, maskPlan) : null;
                    result.push({
                        characterKey: String(memberNumber),
                        character,
                        characterName,
                        memberNumber,
                        itemIndex,
                        layerIndex,
                        variant: suffix,
                        texture,
                        rawUrl: params.TextureURL,
                        url: resolveTextureImageUrl(params.TextureURL),
                        maskRawUrl: maskPlan.rawUrl,
                        maskUrl: maskPlan.url,
                        maskSourceUrl: mask?.sourceUrl || "",
                        maskSourceUrls: Array.isArray(mask?.sourceUrls) ? [...mask.sourceUrls] : [],
                        maskState: mask?.state ?? "none",
                        state
                    });
                }
            }
        }
    }
    return result;
}

function resolveEntryState(texture, character, params, blocked, loadingEnabled) {
    if (isTextureBlocked(texture, character, blocked)) return "blocked";
    if (params.Visible === false) return "hidden";
    if (!loadingEnabled) return "disabled";
    if (!isUrlAllowed(params.TextureURL)) return "untrusted";
    // 加载范围外：不查询/触发图片缓存，直接显示未加载，避免进入下载队列
    if (!isCharacterTextureLoadAllowed(character)) return "skipped";
    return getTextureStatusFromParams(params, character);
}

// === 刷新 ===

function confirmTrust(entry) {
    pendingTrustKey = null;
    const added = trustEntryDomains(entry);
    if (!added.length) {
        renderList();
        return;
    }
    Logger.info(`已信任域名: ${added.join(", ")}`);
    // 同一域名可能被多行共用：一起重绘，免得用户还要逐行点重试
    const affected = entries.filter(item => getTrustableDomains(item).some(domain => added.includes(domain)));
    retryTextures(affected.length ? affected : [entry]);
}

function retryTextures(list) {
    if (!list?.length) return;
    const urls = new Set();
    const characters = new Set();
    for (const entry of list) {
        for (const usage of entry.usages || [entry]) {
            if (usage.rawUrl) urls.add(usage.rawUrl);
            if (usage.url) urls.add(usage.url);
            if (usage.maskRawUrl) urls.add(usage.maskRawUrl);
            if (usage.maskUrl) urls.add(usage.maskUrl);
            if (Array.isArray(usage.maskSourceUrls)) {
                for (const url of usage.maskSourceUrls) if (url) urls.add(url);
            } else if (usage.maskSourceUrl) urls.add(usage.maskSourceUrl);
            if (usage.character) characters.add(usage.character);
        }
    }
    for (const url of urls) {
        resetCorsImage(url);
        resetAnimatedImage(url);
        resetCutout(url);
        invalidateTextureRenderCache(url);
    }
    for (const character of characters) queueOneShotRefresh(character);
    spinFab();
    Logger.info(`已请求重新加载 ${urls.size} 张贴图`);
    setTimeout(() => {
        try { updateView(); } catch (_) { /* 下一步 tick 会重试 */ }
    }, 30);
}

function spinFab() {
    if (!fab) return;
    fab.classList.remove("sca-rw-spin");
    void fab.offsetWidth; // 强制重排，让连续点击也能重新播放动画
    fab.classList.add("sca-rw-spin");
    setTimeout(() => fab?.classList.remove("sca-rw-spin"), 700);
}

function updateBadge(list) {
    if (!badge) return;
    const counts = summarizeEntries(list);
    const count = counts.loading + counts.failed;
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.classList.toggle("sca-rw-badge-failed", counts.failed > 0);
}

function updateView(force = false) {
    if (!root || root.hidden || hiding) return;
    if (panelOpen) {
        refreshPanelContents();
        return;
    }
    const now = Date.now();
    if (!force && now - lastBadgeScanAt < CLOSED_SCAN_INTERVAL_MS) return;
    lastBadgeScanAt = now;
    updateBadge(collectRoomTextures());
}

// === 生命周期 ===

export function syncRefreshWidgetVisibility() {
    if (!isChatRoomActive() || !getRefreshWidgetEnabled()) {
        if (root) {
            clearHideHint();
            closePanel();
            root.hidden = true;
        }
        return;
    }
    buildDom();
    clearHideHint();
    root.hidden = false;
    applyLayout();
    updateView(true);
}

function ensureTicker() {
    if (ticker) return;
    ticker = setInterval(() => {
        try { updateView(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮状态更新失败", error); }
    }, TICK_MS);
}

/**
 * 注册悬浮刷新按钮。
 * 只在聊天室画面显示；进入/离开房间由 CommonSetScreen 钩子同步，
 * 插件在房间内热加载时由启动后的延迟同步兜底。
 * @param {object} hooks - HookManager
 */
export function setupRefreshWidget(hooks) {
    if (installed) return;
    installed = true;
    hooks.hookFunction("CommonSetScreen", 1, (args, next) => {
        const result = next(args);
        try { syncRefreshWidgetVisibility(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮显示状态同步失败", error); }
        return result;
    });
    window.addEventListener("resize", () => {
        if (!root || root.hidden) return;
        applyLayout();
    });
    // 设置页开关：关掉立即消失，打开立即出现（不用回房间重进）
    window.addEventListener(REFRESH_WIDGET_EVENT, () => {
        try { syncRefreshWidgetVisibility(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮显示状态同步失败", error); }
    });
    window.addEventListener(PLAYER_LOAD_SCOPE_EVENT, () => {
        if (scopeSelect) scopeSelect.value = getPlayerLoadMode();
        try { updateView(true); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮加载范围更新失败", error); }
    });
    ensureTicker();
    setTimeout(() => {
        try { syncRefreshWidgetVisibility(); } catch (_) { /* 等下一次画面切换 */ }
    }, 500);
}
