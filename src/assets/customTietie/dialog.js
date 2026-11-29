/**
 * 《自定义贴贴》道具对话框（P2）
 *
 * 视图：root（创建/加入）→ join（房间组列表）→ group（成员列表）→ edit（画框编辑）
 *       group → pull（拉未入组的人）
 *       group → manage（踢出不在房间内的成员）
 * 人人平等：任何成员都能编辑任何成员的帧参数；编辑只改本地 Property 供预览，
 * 确认（返回列表/退出对话框）时才同步服务器并广播。
 */
import { t } from "../../i18n/index.js";
import { Logger } from "../../lib/utils.js";
import { TIETIE_PANEL, TIETIE_MAX_MEMBERS, TIETIE_ASSET_NAME, TIETIE_DEFAULT_PIVOT } from "./constants.js";
import {
    createSnapshot, readOwnSnapshot, writeOwnSnapshot, writeOwnSnapshotLocal, commitOwnSnapshot,
    scanRoomGroups, snapshotOfCharacter, findMember, withMember, withoutMember, removeMember,
    latestSnapshot, updateMember, moveMember, escortOf, setEscort, announce, ownItem, requestGroupSync,
    playerItem, adoptLatestRoomSnapshot, pruneLostMembers, prunePlayerSnapshot, clearTietieLeftMarker
} from "./group.js";
import { syncTietieLeash } from "./leash.js";
import { normalizeAngle, equalButtonLayout } from "./layout.mjs";

const P = TIETIE_PANEL;
const ROWS_PER_PAGE = 5;
/** 成员列表每页 10 行：10 × 36px = 360，正好放进内容区（CONTENT_Y 450 ~ 页脚 820） */
const MEMBER_ROWS_PER_PAGE = 10;

/**
 * BC 的 MainCanvas 是 textAlign="center"，DrawTextFit 的 X 是文字中心而不是左边界。
 * 所有文字统一以面板中心线 CX 对齐，避免标题/提示偏向左侧（旧布局就是按左边界写的）。
 */
const CX = P.x + P.w / 2;
const TITLE_Y = P.y + 30;
const SUB_Y = P.y + 80;
const CONTENT_Y = P.y + 120;
const FOOTER_Y = P.y + P.h - 70;
const MESSAGE_Y = P.y + P.h - 110;

/**
 * 对齐点预设：脚底中心 / 胸口 / 头顶（角色画布 500×1000）。
 * 这个点只用来决定「跟其他成员怎么堆叠对齐」（见 layout.mjs 的 frameOf），
 * 跟旋转中心是两个独立的概念——旋转永远围绕画布自身几何中心转，跟这里选哪个
 * 对齐点无关，见 layout.mjs 的 rotationCenterOf 和 render.js 里 DrawImageEx hook
 * 的说明。
 */
const PIVOTS = [
    { key: "pivot_feet", px: 250, py: 1000 },
    { key: "pivot_chest", px: 250, py: 600 },
    { key: "pivot_head", px: 250, py: 260 },
];

/** page 用于加入/拉人/管理列表；groupPage 独立，返回编辑页后仍停在第 2 页成员上 */
const ui = { view: "root", groups: [], candidates: [], message: "", page: 0, groupPage: 0, selected: null };

/** 待提交的编辑：{ item, owner }，owner 在退出时可能已取不到，先缓存 */
let pendingEdit = null;

function markPendingEdit(item) {
    if (!item) return;
    const owner = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    pendingEdit = { item, owner };
}

/** 把本次编辑一次性同步服务器并广播（不产生中间帧的网络请求） */
function commitPendingEdit() {
    const pending = pendingEdit;
    if (!pending) return;
    pendingEdit = null;
    try { commitOwnSnapshot(pending.item, pending.owner); }
    catch (e) { Logger.warn("[Tietie] 提交编辑失败:", e); }
}

export function resetTietieUi() {
    commitPendingEdit();
    ui.view = "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.groupPage = 0;
    ui.selected = null;
}

export function openTietieDialog(item) {
    commitPendingEdit();
    // 先把自己这份补齐：对方可能是不会回 Hidden 广播的客户端，或自己之前落后了
    adoptLatestRoomSnapshot(playerItem());
    prunePlayerSnapshot();
    // 当前对话框如果是别人的道具，也把它里面已经摘掉道具的成员剔掉
    const beforePrune = readOwnSnapshot(item);
    const afterPrune = pruneLostMembers(beforePrune);
    if (afterPrune !== beforePrune) writeOwnSnapshot(item, afterPrune, { broadcast: true });
    const own = readOwnSnapshot(item);
    ui.view = own && findMember(own, myId()) ? "group" : "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.groupPage = 0;
    ui.selected = null;
    // 重登/换房后自己那份可能落后：向同组问一次最新快照
    if (own) requestGroupSync();
}

/** 当前编辑视图选中的成员（给外观预览画选框/交互用） */
export function tietieFocusMemberId() {
    return ui.view === "edit" && Number.isInteger(ui.selected) ? ui.selected : 0;
}

/** 交互层需要的最小状态；不在编辑视图时返回 null */
export function getTietieEditState() {
    if (ui.view !== "edit") return null;
    const item = ownItem();
    const own = readOwnSnapshot(item);
    if (!item || !own || !findMember(own, ui.selected)) return null;
    return { item, selected: ui.selected };
}

/** 拖动/滚轮等交互统一走这里：只改本地 Property，等确认时再提交 */
export function applyTietieMemberPatch(patch) {
    const state = getTietieEditState();
    if (!state) return false;
    const own = readOwnSnapshot(state.item);
    const next = updateMember(own, state.selected, patch, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(state.item, next);
    markPendingEdit(state.item);
    return true;
}

/** 滚轮落在编辑面板的 X/Y/缩放/顺序行上时微调；返回是否消费了事件 */
export function handleTietieWheelRows(x, y, delta) {
    if (ui.view !== "edit") return false;
    if (x < P.x + 16 || x > P.x + P.w - 16) return false;
    const step = delta < 0 ? 1 : -1;
    for (let row = 0; row <= 6; row++) {
        if (Math.abs(y - rowY(row)) > 24) continue;
        if (row === 3) return moveSelected(ownItem(), step);
        if (row === 4 || row === 5) return false;
        const state = getTietieEditState();
        if (!state) return false;
        const m = findMember(readOwnSnapshot(state.item), state.selected);
        if (!m) return false;
        if (row === 0) return applyTietieMemberPatch({ dx: m.dx + step * 10 });
        if (row === 1) return applyTietieMemberPatch({ dy: m.dy + step * 10 });
        if (row === 6) return applyTietieMemberPatch({ rotation: normalizeAngle(m.rotation + step * 5) });
        return applyTietieMemberPatch({ zoom: Math.round((m.zoom + step * 0.1) * 100) / 100 });
    }
    return false;
}

/** 当前道具的归属者（管理员替对方换装时是对方的 MemberNumber） */
function myId() {
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return Number(C?.MemberNumber) || 0;
}

/** 操作者本人。广播/编辑署名和「（我）」标签必须用它，不能用道具归属者 */
function playerId() {
    return Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0) || 0;
}

function memberName(id) {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    const C = list.find(c => Number(c.MemberNumber) === id);
    return C ? (C.Nickname || C.Name || `#${id}`) : `#${id}`;
}

function clickButton(x, y, w, h) {
    return typeof MouseIn === "function" && MouseIn(x, y, w, h);
}

/** 当前房间内的 MemberNumber 集合；用于判断组员是否已离房/下线 */
function roomCharacterIds() {
    const list = typeof ChatRoomCharacter === "undefined" ? null : ChatRoomCharacter;
    if (!Array.isArray(list)) return new Set();
    return new Set(list
        .map(C => Number(C?.MemberNumber))
        .filter(Number.isInteger));
}

/** 不在房间内的组员（离线/换房）；当前页过滤不影响这个列表 */
function absentMembers(own) {
    if (!own || !Array.isArray(ChatRoomCharacter)) return [];
    const present = roomCharacterIds();
    return own.members
        .filter(m => !present.has(Number(m.id)))
        .sort((a, b) => a.order - b.order || a.id - b.id);
}

/** 组员按绘制顺序排列（成员列表与点击命中共用同一顺序） */
function orderedMembers(own) {
    return [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
}

// ============================== 卡片外观 ==============================

const PANEL_BG = "rgba(12, 16, 26, 0.78)";
const PANEL_BORDER = "rgba(255, 255, 255, 0.16)";
const CARD_BG = "rgba(255, 255, 255, 0.07)";
const CARD_HOVER = "rgba(77, 208, 225, 0.24)";
const CARD_BORDER = "rgba(255, 255, 255, 0.10)";
const NEUTRAL = "rgba(255, 255, 255, 0.12)";
const NEUTRAL_HOVER = "rgba(255, 255, 255, 0.24)";
const ACCENT = "#4DD0E1";
const ACCENT_HOVER = "#80DEEA";
const GOLD = "#FFC857";
const PINK = "#F06292";
const PINK_HOVER = "#F48FB1";
const DARK_TEXT = "#10222A";

function fillRoundRect(x, y, w, h, r, fill, stroke = null) {
    const ctx = MainCanvas;
    const rr = Math.min(r, w / 2, h / 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
    ctx.restore();
}

/**
 * 任意对齐、固定字号的文字（Canvas 默认 textAlign=center，列表行需要左对齐才像列表）。
 * 与 DrawTextFit 不同：字号是调用方显式给定的固定值，不会随文字长度自动放大到 36，
 * 用于需要精确控制行高（避免相邻行重叠）的场合；超宽文字仍会被 maxWidth 压缩，不会溢出。
 * outline 可选，画一层偏移 1px 的描边色，效果等同 DrawTextFit 的 BackColor 参数。
 */
function drawTextAt(text, x, y, color, size, align = "left", maxWidth = 0, outline = null) {
    const ctx = MainCanvas;
    ctx.save();
    ctx.font = CommonGetFont(String(size));
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    if (outline) { ctx.fillStyle = outline; ctx.fillText(text, x + 1, y + 1, maxWidth || undefined); }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth || undefined);
    ctx.restore();
}

function drawCard(x, y, w, h) {
    const over = MouseIn(x, y, w, h);
    fillRoundRect(x, y, w, h, 9, over ? CARD_HOVER : CARD_BG, over ? ACCENT : CARD_BORDER);
}

/**
 * fontSize 可选：不传则沿用原本的 DrawTextFit 自动放大行为（给大多数按钮用，如 管理/返回/离开）。
 * 传了就改用固定字号的 drawTextAt——DrawTextFit 只按宽度收缩，不管按钮高度，短文字在小按钮
 * （比如成员行内 96×32 的带队按钮）里可能被放大到跟高度不成比例，这里用固定字号精确控制。
 */
function drawPillButton(x, y, w, h, label, base, hover, textColor = DARK_TEXT, active = false, fontSize = null) {
    const over = MouseIn(x, y, w, h);
    const fill = active ? ACCENT : over ? hover : base;
    fillRoundRect(x, y, w, h, h / 2, fill, "rgba(0, 0, 0, 0.35)");
    const color = active ? DARK_TEXT : textColor;
    if (fontSize) drawTextAt(label, x + w / 2, y + h / 2 + 1, color, fontSize, "center", w - 24);
    else DrawTextFit(label, x + w / 2, y + h / 2 + 1, w - 24, color);
}

function drawTag(label, x, y, color) {
    const w = label.length > 2 ? 76 : 58;
    fillRoundRect(x, y + 6, w, 20, 10, color);
    // 20px 高的小徽章用固定字号（DrawTextFit 只管宽度不管高度，短文字如"我"单字
    // 在这么窄的宽度限制下会被自动放大到接近 36px 的上限，纵向直接溢出徽章撞到相邻行）。
    drawTextAt(label, x + w / 2, y + 17, "#161006", 16, "center", w - 10);
    return w + 6;
}

function drawCountBadge(text) {
    const x = P.x + P.w - 138;
    const y = P.y + 16;
    fillRoundRect(x, y, 108, 32, 16, "rgba(77, 208, 225, 0.16)", "rgba(77, 208, 225, 0.60)");
    DrawTextFit(text, x + 54, y + 17, 88, ACCENT);
}

function drawPanel() {
    fillRoundRect(P.x, P.y, P.w, P.h, 20, PANEL_BG, PANEL_BORDER);
    fillRoundRect(P.x + 14, P.y + 18, 4, P.h - 36, 2, "rgba(77, 208, 225, 0.35)");
}

function refreshGroupList() {
    // 自己这份没有该组快照时，即使别的成员道具里还列着我，也允许重新加入/切换
    const own = readOwnSnapshot(ownItem());
    ui.groups = scanRoomGroups().filter(g => {
        if (!findMember(g.snap, myId())) return true;
        if (!own || own.gid !== g.snap.gid) return true;
        return !findMember(own, myId()); // 自己这份含同组但已没有自己 = 已退出，允许重新加入
    });
}

/**
 * 编辑视图：左侧标签 + [−] 数值 [+] 整体以 CX 对称。
 * 旧坐标把数值中心放在 [-] 按钮右侧 8px，长数值会压住按钮。
 */
const LABEL_X = P.x + 180;
const MINUS_X = P.x + 290;
const VALUE_X = P.x + 470;
const PLUS_X = P.x + 570;
const STEP_W = 80;
const VALUE_W = 160;
const rowY = (i) => CONTENT_Y + i * 50;
/** 成员列表行：10 行/页，正好塞进页脚以上 */
const groupRowY = (i) => CONTENT_Y + i * 36;

// ============================== 绘制 ==============================

export function drawTietieDialog(item) {
    const own = readOwnSnapshot(item);
    if ((ui.view === "group" || ui.view === "edit" || ui.view === "manage")
        && !(own && findMember(own, myId()))) {
        commitPendingEdit();
        ui.view = "root";
    }
    if (ui.view === "edit" && !(own && findMember(own, ui.selected))) {
        commitPendingEdit();
        ui.view = "group";
    }
    drawPanel();
    // 标题由各视图自己画：join/pull/group/edit 用当前上下文（组名、成员名）占同一行，
    // 避免再叠一层「自定义贴贴」标题。
    if (ui.view === "join") drawJoinView();
    else if (ui.view === "pull") drawPullView();
    else if (ui.view === "manage") drawManageView(own);
    else if (ui.view === "edit") drawEditView(own);
    else if (ui.view === "group") drawGroupView(own);
    else drawRootView();
    if (ui.message) DrawTextFit(ui.message, CX, MESSAGE_Y, P.w - 80, "Pink", "Black");
}

function drawRootView() {
    DrawTextFit(t("customTietie.title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    drawPillButton(P.x + 60, CONTENT_Y, 300, 80, t("customTietie.create"), ACCENT, ACCENT_HOVER, DARK_TEXT);
    drawPillButton(P.x + 400, CONTENT_Y, 300, 80, t("customTietie.join"), GOLD, "#FFD98A", "#231800");
    DrawTextFit(t("customTietie.hint_root"), CX, CONTENT_Y + 170, P.w - 80, "rgba(205, 215, 225, 0.9)", "Black");
}

function drawJoinView() {
    DrawTextFit(t("customTietie.join_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    if (ui.groups.length === 0) {
        DrawTextFit(t("customTietie.no_groups"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    const view = paginate(ui.groups, ui.page, ROWS_PER_PAGE);
    view.items.forEach(drawJoinRow);
    drawPager(view.pages, view.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawJoinRow(g, i) {
    const m = g.snap;
    const x = P.x + 30;
    const y = CONTENT_Y + i * 54;
    const w = P.w - 60;
    drawCard(x, y, w, 48);
    drawTextAt(m.name, x + 16, y + 24, "#FFFFFF", 26, "left", 260);
    drawTextAt(`${t("customTietie.leader")} ${memberName(m.leader)}`,
        x + 300, y + 24, "rgba(205, 215, 225, 0.8)", 20, "left", 260);
    drawTextAt(`${m.members.length}/${TIETIE_MAX_MEMBERS}`, x + w - 16, y + 24, ACCENT, 24, "right");
}

/** 页码越界（成员被踢/组解散）时夹回最后一页，避免进入空白页 */
function paginate(list, page, perPage) {
    const pages = Math.max(1, Math.ceil(list.length / perPage));
    const current = Math.min(Math.max(0, page), pages - 1);
    return { pages, page: current, items: list.slice(current * perPage, current * perPage + perPage) };
}

/** 右下角 ◀ ▶ 翻页（加入/拉人/管理/成员列表共用位置） */
function drawPagerArrows(pages, page) {
    if (page > 0) drawPillButton(P.x + P.w - 180, FOOTER_Y, 56, 56, "◀", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    if (page < pages - 1) drawPillButton(P.x + P.w - 100, FOOTER_Y, 56, 56, "▶", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawPager(pages, page) {
    if (pages <= 1) return;
    DrawTextFit(`${page + 1}/${pages}`, CX, FOOTER_Y + 28, 120, "rgba(205, 215, 225, 0.9)", "Black");
    drawPagerArrows(pages, page);
}

/** 返回点击后的页码；没点翻页返回 null */
function clickPager(pages, page) {
    if (page > 0 && clickButton(P.x + P.w - 180, FOOTER_Y, 56, 56)) return page - 1;
    if (page < pages - 1 && clickButton(P.x + P.w - 100, FOOTER_Y, 56, 56)) return page + 1;
    return null;
}

/**
 * drawGroupView 的头部要塞 3 行文字（组名/带队信息/提示），但 TITLE_Y 到 SUB_Y 原本
 * 只留了给 2 行用的间距（50px），DrawTextFit 又会把短字符串自动放大到 36px 字号，
 * 3 行实际会彼此压线甚至重叠。这里用固定字号的 drawTextAt 取代自动放大的 DrawTextFit，
 * 行高可预先算好，再各留出安全间距（见每行后的 px 差值注释）。
 * 三行字号在这个基础上再 +1pt（用户反馈：贴贴组/带队/点击成员这三行偏小）。
 */
const GROUP_ESCORT_Y = TITLE_Y + 34; // 距组名(字号26)34px，足够 (26+20)/2*1.3≈30 的安全间距
const GROUP_HINT_Y = GROUP_ESCORT_Y + 28; // 距带队信息(字号20)28px，足够 (20+18)/2*1.3≈25 的安全间距

function drawGroupView(own) {
    if (!own) { drawRootView(); return; }
    // own.name 默认就是 t("customTietie.default_group_name")（"贴贴组"），
    // 创建后也可能被改名，但这里显示的始终是这一行「组名」文字。
    drawTextAt(own.name, CX, TITLE_Y, "#FFFFFF", 27, "center", P.w - 300, "Black");
    drawCountBadge(`${own.members.length}/${TIETIE_MAX_MEMBERS}`);
    const escort = escortOf(own);
    // "带队" 这里指的是这行状态文字；成员列表每一行的带队按钮标签是另一个单独调整的字号，见 drawMemberRow。
    drawTextAt(`${t("customTietie.escort")}: ${escort ? memberName(escort.id) : t("customTietie.escort_none")}`,
        CX, GROUP_ESCORT_Y, escort ? ACCENT : "rgba(205, 215, 225, 0.9)", 21, "center", P.w - 120, "Black");
    // hint_group 的文案是「点击成员即可调整其位置与顺序」
    drawTextAt(t("customTietie.hint_group"), CX, GROUP_HINT_Y, "rgba(205, 215, 225, 0.9)", 19, "center", P.w - 120, "Black");
    const view = paginate(orderedMembers(own), ui.groupPage, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => drawMemberRow(m, i, view.page * MEMBER_ROWS_PER_PAGE + i + 1, own));
    drawPillButton(P.x + 30, FOOTER_Y, 140, 56, t("customTietie.manage"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    drawPillButton(CX - 202, FOOTER_Y, 180, 56, t("customTietie.leave"), PINK, PINK_HOVER, "#2A0713");
    // 拉人按钮收窄，给右下角的页码/翻页箭头让位（页码画在拉人与箭头之间）
    drawPillButton(CX + 22, FOOTER_Y, 130, 56, t("customTietie.pull"), ACCENT, ACCENT_HOVER, DARK_TEXT);
    if (view.pages > 1) {
        // 页码夹在「拉人」按钮与 ◀ ▶ 箭头之间，宽度只够 "1/2"
        DrawTextFit(`${view.page + 1}/${view.pages}`, P.x + P.w - 204, FOOTER_Y + 29, 38, "rgba(205, 215, 225, 0.9)", "Black");
        drawPagerArrows(view.pages, view.page);
    }
}

function drawMemberRow(m, row, number, own) {
    const x = P.x + 30;
    const y = groupRowY(row);
    const w = P.w - 60;
    const leader = m.id === own.leader;
    drawCard(x, y, w, 32);
    fillRoundRect(x + 6, y + 5, 22, 22, 11, leader ? GOLD : "rgba(255, 255, 255, 0.14)");
    DrawTextFit(String(number), x + 17, y + 17, 18, leader ? "#231800" : "#FFFFFF");
    drawTextAt(memberName(m.id), x + 38, y + 17, "#FFFFFF", 24, "left", 240);
    drawTextAt(`#${m.id}`, x + 286, y + 17, "rgba(205, 215, 225, 0.70)", 19, "left", 100);
    let tagX = x + 400;
    if (leader) tagX += drawTag(t("customTietie.leader"), tagX, y, GOLD);
    if (m.id === playerId()) drawTag(t("customTietie.me_tag").replace(/[（）()]/g, ""), tagX, y, "#FF8AA8");
    // 当前带队者即使已经离房也要保留按钮，否则没有入口取消带队
    if (roomCharacterIds().has(m.id) || Number(own.lead) === m.id) {
        const active = Number(own.lead) === m.id;
        // 固定字号（-2pt 微调）：96×32 的小按钮里，"带队"/"带队中" 原本走 DrawTextFit
        // 自动放大，纵向容易溢出按钮撞到旁边的名字/序号。
        drawPillButton(x + w - 96, y, 96, 32,
            active ? t("customTietie.escort_active") : t("customTietie.escort"),
            active ? ACCENT : NEUTRAL, active ? ACCENT_HOVER : NEUTRAL_HOVER,
            active ? DARK_TEXT : "#FFFFFF", false, 20);
    }
}

function drawManageView(own) {
    if (!own) { drawRootView(); return; }
    DrawTextFit(t("customTietie.manage_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    DrawTextFit(t("customTietie.manage_hint"), CX, SUB_Y, P.w - 80, "rgba(205, 215, 225, 0.9)", "Black");
    const absent = paginate(absentMembers(own), ui.page, MEMBER_ROWS_PER_PAGE);
    if (absent.items.length === 0) {
        DrawTextFit(t("customTietie.manage_empty"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    absent.items.forEach(drawAbsentRow);
    drawPager(absent.pages, absent.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawAbsentRow(m, i) {
    const x = P.x + 30;
    const y = groupRowY(i);
    const w = P.w - 60;
    drawCard(x, y, w, 32);
    drawTextAt(memberName(m.id), x + 16, y + 16, "#FFFFFF", 23, "left", 220);
    drawTextAt(`#${m.id}`, x + 250, y + 16, "rgba(205, 215, 225, 0.70)", 18, "left", 100);
    drawTextAt(t("customTietie.absent"), x + 360, y + 16, "rgba(255, 154, 168, 0.95)", 19, "left", 160);
    drawPillButton(P.x + P.w - 160, y, 140, 32,
        t("customTietie.kick"), PINK, PINK_HOVER, "#2A0713");
}

function refreshCandidates() {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    ui.candidates = list.filter((C) => {
        const id = Number(C.MemberNumber);
        if (!Number.isInteger(id) || id === myId()) return false;
        const wears = C?.Appearance?.some(i => i?.Asset?.Name === TIETIE_ASSET_NAME);
        return wears && !snapshotOfCharacter(C);
    });
}

function drawPullView() {
    DrawTextFit(t("customTietie.pull_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    if (ui.candidates.length === 0) {
        DrawTextFit(t("customTietie.pull_empty"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    const view = paginate(ui.candidates, ui.page, ROWS_PER_PAGE);
    view.items.forEach(drawCandidateRow);
    drawPager(view.pages, view.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawCandidateRow(C, i) {
    const x = P.x + 30;
    const y = CONTENT_Y + i * 54;
    const w = P.w - 60;
    drawCard(x, y, w, 48);
    drawTextAt(C.Nickname || C.Name || `#${C.MemberNumber}`, x + 16, y + 24, "#FFFFFF", 26, "left", 280);
    drawTextAt(`#${C.MemberNumber}`, x + 320, y + 24, "rgba(205, 215, 225, 0.70)", 20, "left", 140);
    drawTextAt(t("customTietie.pull"), x + w - 16, y + 24, ACCENT, 22, "right");
}

function drawEditView(own) {
    const m = own && findMember(own, ui.selected);
    if (!m) { drawGroupView(own); return; }
    DrawTextFit(`${memberName(m.id)}  #${m.id}`, CX, TITLE_Y, P.w - 40, "White", "Black");
    DrawTextFit(t("customTietie.hint_edit"), CX, SUB_Y, P.w - 80, "Gray", "Black");
    drawNumberRow(0, "X", m.dx);
    drawNumberRow(1, "Y", m.dy);
    drawNumberRow(2, t("customTietie.scale"), Number(m.zoom.toFixed(2)));
    drawOrderRow(3, own, m);
    drawPivotRow(4, m);
    drawMirrorRow(5, m);
    drawNumberRow(6, t("customTietie.rotation"), `${Math.round(Number(m.rotation) || 0)}°`);
    drawPillButton(CX - 220, FOOTER_Y, 200, 56, t("customTietie.reset_position"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    drawPillButton(CX, FOOTER_Y, 220, 56, t("customTietie.back_list"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawRowHover(row) {
    const y = rowY(row) - 24;
    if (MouseIn(P.x + 20, y, P.w - 40, 48)) {
        fillRoundRect(P.x + 20, y, P.w - 40, 48, 12, "rgba(255, 255, 255, 0.06)");
    }
}

function drawNumberRow(row, label, value) {
    drawRowHover(row);
    DrawTextFit(label, LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "−", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    DrawTextFit(String(value), VALUE_X, rowY(row), VALUE_W, "White", "Black");
    drawPillButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "+", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

function drawOrderRow(row, own, m) {
    const n = own.members.length;
    drawRowHover(row);
    DrawTextFit(t("customTietie.order"), LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "▲", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    DrawTextFit(`${m.order + 1}/${n}`, VALUE_X, rowY(row), VALUE_W, "White", "Black");
    drawPillButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "▼", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}

/**
 * 对齐点按钮的宽度/间距：随 PIVOTS 数量自动算，占满与数字行 [-]...[+] 相同的总宽度
 * （MINUS_X 到 PLUS_X+STEP_W），新增/减少选项都不会把按钮挤出面板或互相重叠。
 * 具体的等分算法在 layout.mjs 的 equalButtonLayout（纯函数，有单测覆盖），
 * 这里只负责把它接到这个对话框自己的坐标系上。
 * 画图（drawPivotRow）和点击判定（clickEditView）必须用同一个函数算坐标，
 * 否则两边的数字一旦改动就可能各自漂移，点击命中的按钮会跟画出来的位置不一致。
 */
function pivotButtonLayout() {
    return equalButtonLayout((PLUS_X + STEP_W) - MINUS_X, PIVOTS.length);
}

function drawPivotRow(row, m) {
    drawRowHover(row);
    DrawTextFit(t("customTietie.pivot"), LABEL_X, rowY(row), 140, "White", "Black");
    const { btnW, step } = pivotButtonLayout();
    PIVOTS.forEach((p, i) => {
        const active = m.px === p.px && m.py === p.py;
        drawPillButton(MINUS_X + i * step, rowY(row) - 20, btnW, 40, t(`customTietie.${p.key}`),
            NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", active);
    });
}

function drawMirrorRow(row, m) {
    drawRowHover(row);
    DrawTextFit(t("customTietie.mirror"), LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, 104, 40, "⇔", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", m.mirror);
    drawPillButton(MINUS_X + 128, rowY(row) - 20, 104, 40, "⇕", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", m.invert);
}

// ============================== 点击 ==============================

/**
 * 右上角退出按钮（1885,25）在子页面改为返回上一级。
 * 返回 false 时交给 NoArch.Click 的默认逻辑，真正关闭道具对话框。
 */
export function handleTietieExitButton() {
    if (typeof MouseIn !== "function" || !MouseIn(1885, 25, 90, 90)) return false;
    if (ui.view === "join") {
        ui.view = "root";
        ui.message = "";
        return true;
    }
    if (ui.view === "pull" || ui.view === "edit" || ui.view === "manage") {
        if (ui.view === "edit") commitPendingEdit();
        ui.view = "group";
        ui.message = "";
        return true;
    }
    return false;
}

export function clickTietieDialog(item) {
    if (ui.view === "join") return clickJoinView(item);
    if (ui.view === "pull") return clickPullView(item);
    if (ui.view === "manage") return clickManageView(item);
    if (ui.view === "edit") return clickEditView(item);
    if (ui.view === "group") return clickGroupView(item);
    return clickRootView(item);
}

function clickRootView(item) {
    if (clickButton(P.x + 60, CONTENT_Y, 300, 80)) return createGroup(item);
    if (clickButton(P.x + 400, CONTENT_Y, 300, 80)) { refreshGroupList(); ui.view = "join"; ui.page = 0; return; }
}

function clickJoinView(item) {
    const view = paginate(ui.groups, ui.page, ROWS_PER_PAGE);
    view.items.forEach((g, i) => {
        if (clickButton(P.x + 30, CONTENT_Y + i * 54, P.w - 60, 48)) joinGroup(item, g.snap.gid);
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "root"; ui.message = ""; }
}

function clickGroupView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) return;
    const view = paginate(orderedMembers(own), ui.groupPage, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => {
        const rowX = P.x + 30;
        const rowY = groupRowY(i);
        if ((roomCharacterIds().has(m.id) || Number(own.lead) === m.id)
            && clickButton(rowX + P.w - 60 - 96, rowY, 96, 32)) {
            toggleEscort(item, m.id);
            return;
        }
        if (clickButton(rowX, rowY, P.w - 60, 32)) {
            ui.selected = m.id;
            ui.view = "edit";
        }
    });
    if (clickButton(P.x + 30, FOOTER_Y, 140, 56)) { ui.page = 0; ui.view = "manage"; ui.message = ""; return; }
    if (clickButton(CX - 202, FOOTER_Y, 180, 56)) { leaveGroup(item); return; }
    if (clickButton(CX + 22, FOOTER_Y, 130, 56)) {
        ui.page = 0;
        refreshCandidates();
        ui.view = "pull";
        ui.message = "";
        return;
    }
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) ui.groupPage = nextPage;
}

function clickManageView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) { ui.view = "root"; return; }
    const view = paginate(absentMembers(own), ui.page, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => {
        if (clickButton(P.x + P.w - 160, groupRowY(i), 140, 32)) kickAbsentMember(item, m.id);
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "group"; ui.message = ""; }
}

function kickAbsentMember(item, targetId) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !findMember(own, targetId)) return;
    const present = roomCharacterIds();
    if (present.has(Number(targetId))) {
        ui.message = t("customTietie.err_present");
        return;
    }
    const next = removeMember(own, targetId, playerId(), present);
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t("customTietie.announce_kick", [memberName(playerId()), memberName(targetId)]));
    ui.message = "";
    if (!next) ui.view = "root";
}

function clickPullView(item) {
    const view = paginate(ui.candidates, ui.page, ROWS_PER_PAGE);
    view.items.forEach((C, i) => {
        if (clickButton(P.x + 30, CONTENT_Y + i * 54, P.w - 60, 48)) pullMember(item, Number(C.MemberNumber));
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "group"; ui.message = ""; }
}

function pullMember(item, targetId) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !Number.isInteger(targetId)) return;
    const next = withMember(own, targetId, playerId());
    if (!next) { ui.message = t("customTietie.err_full", [TIETIE_MAX_MEMBERS]); return; }
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t("customTietie.announce_pull", [memberName(myId()), memberName(targetId)]));
    refreshCandidates();
    ui.message = "";
}

function clickEditView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    const m = own && findMember(own, ui.selected);
    if (!m) { ui.view = "group"; return; }
    if (clickButton(CX - 220, FOOTER_Y, 200, 56)) { resetSelectedFrame(item); return; }
    if (clickButton(CX, FOOTER_Y, 220, 56)) { commitPendingEdit(); ui.view = "group"; return; }

    if (clickButton(MINUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx - 10 });
    if (clickButton(PLUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx + 10 });
    if (clickButton(MINUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy - 10 });
    if (clickButton(PLUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy + 10 });
    if (clickButton(MINUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom - 0.1 });
    if (clickButton(PLUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom + 0.1 });
    if (clickButton(MINUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, -1);
    if (clickButton(PLUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, 1);

    const { btnW, step } = pivotButtonLayout();
    PIVOTS.forEach((p, i) => {
        if (clickButton(MINUS_X + i * step, rowY(4) - 20, btnW, 40)) patchSelected(item, { px: p.px, py: p.py });
    });
    if (clickButton(MINUS_X, rowY(5) - 20, 104, 40)) patchSelected(item, { mirror: !m.mirror });
    if (clickButton(MINUS_X + 128, rowY(5) - 20, 104, 40)) patchSelected(item, { invert: !m.invert });
    if (clickButton(MINUS_X, rowY(6) - 20, STEP_W, 40)) rotateSelected(item, -1);
    if (clickButton(PLUS_X, rowY(6) - 20, STEP_W, 40)) rotateSelected(item, 1);
}

// ============================== 行为 ==============================

function createGroup(item) {
    const mine = ownItem() ?? item;
    if (!mine) return;
    clearTietieLeftMarker();
    writeOwnSnapshot(mine, createSnapshot(myId(), t("customTietie.default_group_name")), { broadcast: true });
    syncTietieLeash();
    announce(t("customTietie.announce_create", [memberName(myId())]));
    ui.groupPage = 0;
    ui.view = "group";
    ui.message = "";
}

function joinGroup(item, gid) {
    const mine = ownItem() ?? item;
    const target = latestSnapshot(ui.groups.filter(g => g.snap.gid === gid).map(g => g.snap));
    if (!target) { ui.message = t("customTietie.err_gone"); return; }
    // 自己已经被别的成员道具列为组员（但自己这份丢了快照）时，直接重新领养该组
    const existing = findMember(target, myId());
    const next = existing
        ? { ...target, v: target.v + 1, ts: Date.now(), by: playerId() }
        : withMember(target, myId(), playerId());
    if (!next) { ui.message = t("customTietie.err_full", [TIETIE_MAX_MEMBERS]); return; }
    clearTietieLeftMarker();
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t("customTietie.announce_join", [memberName(myId())]));
    ui.groupPage = 0;
    ui.view = "group";
    ui.message = "";
}

function leaveGroup(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) { ui.view = "root"; return; }
    const next = withoutMember(own, myId());
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t("customTietie.announce_leave", [memberName(myId())]));
    ui.view = "root";
    ui.message = "";
}

/** 任何组员都能切换带队者；点当前带队者 = 取消 */
function toggleEscort(item, id) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !findMember(own, id)) return;
    const next = setEscort(own, Number(own.lead) === id ? 0 : id, playerId());
    if (!next) return;
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    ui.message = Number(next.lead) === id
        ? t("customTietie.escort_set", [memberName(id)])
        : t("customTietie.escort_clear");
}

function resetSelectedFrame(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    const m = own && findMember(own, ui.selected);
    if (!m) return false;
    const next = updateMember(own, ui.selected, {
        dx: 0,
        dy: 0,
        zoom: 1,
        px: TIETIE_DEFAULT_PIVOT.px,
        py: TIETIE_DEFAULT_PIVOT.py,
        rotation: 0,
        mirror: false,
        invert: false,
    }, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(mine, next);
    markPendingEdit(mine);
    return true;
}

function rotateSelected(item, direction) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    const m = own && findMember(own, ui.selected);
    if (!m) return false;
    patchSelected(item, { rotation: normalizeAngle((Number(m.rotation) || 0) + direction * 15) });
    return true;
}

function patchSelected(item, patch) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return;
    const next = updateMember(own, ui.selected, patch, playerId());
    if (next) {
        writeOwnSnapshotLocal(mine, next);
        markPendingEdit(mine);
    }
}

function moveSelected(item, delta) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return false;
    const next = moveMember(own, ui.selected, delta, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(mine, next);
    markPendingEdit(mine);
    return true;
}
