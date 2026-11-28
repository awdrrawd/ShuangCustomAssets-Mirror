/**
 * 《自定义贴贴》道具对话框（P2）
 *
 * 视图：root（创建/加入）→ join（房间组列表）→ group（成员列表）→ edit（画框编辑）
 *       group → pull（拉未入组的人）
 * 人人平等：任何成员都能编辑任何成员的帧参数；编辑立即写本地 Property，网络同步 250ms 合并。
 */
import { t } from "../../i18n/index.js";
import { TIETIE_PANEL, TIETIE_MAX_MEMBERS, TIETIE_ASSET_NAME } from "./constants.js";
import {
    createSnapshot, readOwnSnapshot, writeOwnSnapshot, writeOwnSnapshotDebounced,
    scanRoomGroups, snapshotOfCharacter, findMember, withMember, withoutMember, latestSnapshot,
    updateMember, moveMember, announce, ownItem, requestGroupSync
} from "./group.js";

const P = TIETIE_PANEL;
const ROWS_PER_PAGE = 5;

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

/** 对齐点预设：脚底中心 / 胸口 / 头顶（角色画布 500×1000） */
const PIVOTS = [
    { key: "pivot_feet", px: 250, py: 1000 },
    { key: "pivot_chest", px: 250, py: 600 },
    { key: "pivot_head", px: 250, py: 260 },
];

const ui = { view: "root", groups: [], candidates: [], message: "", page: 0, selected: null };

export function resetTietieUi() {
    ui.view = "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.selected = null;
}

export function openTietieDialog(item) {
    const own = readOwnSnapshot(item);
    ui.view = own && findMember(own, myId()) ? "group" : "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.selected = null;
    // 重登/换房后自己那份可能落后：向同组问一次最新快照
    if (own) requestGroupSync();
}

function myId() {
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return Number(C?.MemberNumber) || 0;
}

function memberName(id) {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    const C = list.find(c => Number(c.MemberNumber) === id);
    return C ? (C.Nickname || C.Name || `#${id}`) : `#${id}`;
}

function clickButton(x, y, w, h) {
    return typeof MouseIn === "function" && MouseIn(x, y, w, h);
}

function refreshGroupList() {
    ui.groups = scanRoomGroups().filter(g => !findMember(g.snap, myId()));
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
const rowY = (i) => CONTENT_Y + i * 54;
/** 成员列表行：10 人也必须塞进页脚以上 */
const groupRowY = (i) => CONTENT_Y + i * 36;

// ============================== 绘制 ==============================

export function drawTietieDialog(item) {
    const own = readOwnSnapshot(item);
    if ((ui.view === "group" || ui.view === "edit") && !(own && findMember(own, myId()))) ui.view = "root";
    if (ui.view === "edit" && !(own && findMember(own, ui.selected))) ui.view = "group";
    // 标题由各视图自己画：join/pull/group/edit 用当前上下文（组名、成员名）占同一行，
    // 避免再叠一层「自定义贴贴」标题。
    if (ui.view === "join") drawJoinView();
    else if (ui.view === "pull") drawPullView();
    else if (ui.view === "edit") drawEditView(own);
    else if (ui.view === "group") drawGroupView(own);
    else drawRootView();
    if (ui.message) DrawTextFit(ui.message, CX, MESSAGE_Y, P.w - 80, "Pink", "Black");
}

function drawRootView() {
    DrawTextFit(t("customTietie.title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    DrawButton(P.x + 60, CONTENT_Y, 300, 90, t("customTietie.create"), "White");
    DrawButton(P.x + 400, CONTENT_Y, 300, 90, t("customTietie.join"), "White");
    DrawTextFit(t("customTietie.hint_root"), CX, CONTENT_Y + 170, P.w - 80, "Gray", "Black");
}

function drawJoinView() {
    DrawTextFit(t("customTietie.join_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    if (ui.groups.length === 0) {
        DrawTextFit(t("customTietie.no_groups"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    const start = ui.page * ROWS_PER_PAGE;
    ui.groups.slice(start, start + ROWS_PER_PAGE).forEach((g, i) => {
        const m = g.snap;
        const label = `${m.name} · ${m.members.length}/${TIETIE_MAX_MEMBERS} · ${t("customTietie.leader")} ${memberName(m.leader)}`;
        DrawButton(P.x + 40, CONTENT_Y + i * 54, P.w - 80, 48, label, "White");
    });
    drawPager();
    DrawButton(P.x + 40, FOOTER_Y, 180, 60, t("customTietie.back"), "White");
}

function drawPager() {
    const pages = Math.max(1, Math.ceil(ui.groups.length / ROWS_PER_PAGE));
    DrawTextFit(`${ui.page + 1}/${pages}`, CX, FOOTER_Y + 30, 120, "Gray", "Black");
    if (ui.page > 0) DrawButton(P.x + P.w - 240, FOOTER_Y, 90, 60, "◀", "White");
    if (ui.page < pages - 1) DrawButton(P.x + P.w - 130, FOOTER_Y, 90, 60, "▶", "White");
}

function drawGroupView(own) {
    if (!own) { drawRootView(); return; }
    const header = `${own.name} · ${own.members.length}/${TIETIE_MAX_MEMBERS}`;
    DrawTextFit(header, CX, TITLE_Y, P.w - 40, "White", "Black");
    const members = [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
    members.slice(0, TIETIE_MAX_MEMBERS).forEach((m, i) => {
        const tags = [m.id === own.leader ? t("customTietie.leader_tag") : "", m.id === myId() ? t("customTietie.me_tag") : ""]
            .filter(Boolean).join(" ");
        DrawButton(P.x + 40, groupRowY(i), P.w - 80, 32,
            `${i + 1}. ${memberName(m.id)}  #${m.id} ${tags}`, "White");
    });
    DrawTextFit(t("customTietie.hint_group"), CX, SUB_Y, P.w - 80, "Gray", "Black");
    DrawButton(CX - 202, FOOTER_Y, 200, 60, t("customTietie.leave"), "Pink");
    DrawButton(CX + 22, FOOTER_Y, 180, 60, t("customTietie.pull"), "White");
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
    ui.candidates.slice(0, ROWS_PER_PAGE).forEach((C, i) => {
        DrawButton(P.x + 40, CONTENT_Y + i * 54, P.w - 80, 48, `${C.Nickname || C.Name || "#" + C.MemberNumber}  #${C.MemberNumber}`, "White");
    });
    DrawButton(P.x + 40, FOOTER_Y, 180, 60, t("customTietie.back"), "White");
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
    DrawButton(CX - 110, FOOTER_Y, 220, 60, t("customTietie.back_list"), "White");
}

function drawNumberRow(row, label, value) {
    DrawTextFit(label, LABEL_X, rowY(row), 140, "White", "Black");
    DrawButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "−", "White");
    DrawTextFit(String(value), VALUE_X, rowY(row), VALUE_W, "White", "Black");
    DrawButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "+", "White");
}

function drawOrderRow(row, own, m) {
    const n = own.members.length;
    DrawTextFit(t("customTietie.order"), LABEL_X, rowY(row), 140, "White", "Black");
    DrawButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "▲", "White");
    DrawTextFit(`${m.order + 1}/${n}`, VALUE_X, rowY(row), VALUE_W, "White", "Black");
    DrawButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "▼", "White");
}

function drawPivotRow(row, m) {
    DrawTextFit(t("customTietie.pivot"), LABEL_X, rowY(row), 140, "White", "Black");
    PIVOTS.forEach((p, i) => {
        const active = m.px === p.px && m.py === p.py;
        DrawButton(MINUS_X + i * 128, rowY(row) - 20, 104, 40, t(`customTietie.${p.key}`), active ? "Gray" : "White");
    });
}

function drawMirrorRow(row, m) {
    DrawTextFit(t("customTietie.mirror"), LABEL_X, rowY(row), 140, "White", "Black");
    DrawButton(MINUS_X, rowY(row) - 20, 104, 40, "⇔", m.mirror ? "Gray" : "White");
    DrawButton(MINUS_X + 128, rowY(row) - 20, 104, 40, "⇕", m.invert ? "Gray" : "White");
}

// ============================== 点击 ==============================

export function clickTietieDialog(item) {
    if (ui.view === "join") return clickJoinView(item);
    if (ui.view === "pull") return clickPullView(item);
    if (ui.view === "edit") return clickEditView(item);
    if (ui.view === "group") return clickGroupView(item);
    return clickRootView(item);
}

function clickRootView(item) {
    if (clickButton(P.x + 60, CONTENT_Y, 300, 90)) return createGroup(item);
    if (clickButton(P.x + 400, CONTENT_Y, 300, 90)) { refreshGroupList(); ui.view = "join"; ui.page = 0; return; }
}

function clickJoinView(item) {
    const start = ui.page * ROWS_PER_PAGE;
    ui.groups.slice(start, start + ROWS_PER_PAGE).forEach((g, i) => {
        if (clickButton(P.x + 40, CONTENT_Y + i * 54, P.w - 80, 48)) joinGroup(item, g.snap.gid);
    });
    const pages = Math.max(1, Math.ceil(ui.groups.length / ROWS_PER_PAGE));
    if (ui.page > 0 && clickButton(P.x + P.w - 240, FOOTER_Y, 90, 60)) ui.page -= 1;
    if (ui.page < pages - 1 && clickButton(P.x + P.w - 130, FOOTER_Y, 90, 60)) ui.page += 1;
    if (clickButton(P.x + 40, FOOTER_Y, 180, 60)) { ui.view = "root"; ui.message = ""; }
}

function clickGroupView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) return;
    const members = [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
    members.slice(0, TIETIE_MAX_MEMBERS).forEach((m, i) => {
        if (clickButton(P.x + 40, groupRowY(i), P.w - 80, 32)) {
            ui.selected = m.id;
            ui.view = "edit";
        }
    });
    if (clickButton(CX - 202, FOOTER_Y, 200, 60)) leaveGroup(item);
    if (clickButton(CX + 22, FOOTER_Y, 180, 60)) { refreshCandidates(); ui.view = "pull"; ui.message = ""; }
}

function clickPullView(item) {
    ui.candidates.slice(0, ROWS_PER_PAGE).forEach((C, i) => {
        if (clickButton(P.x + 40, CONTENT_Y + i * 54, P.w - 80, 48)) pullMember(item, Number(C.MemberNumber));
    });
    if (clickButton(P.x + 40, FOOTER_Y, 180, 60)) { ui.view = "group"; ui.message = ""; }
}

function pullMember(item, targetId) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !Number.isInteger(targetId)) return;
    const next = withMember(own, targetId, myId());
    if (!next) { ui.message = t("customTietie.err_full"); return; }
    writeOwnSnapshot(mine, next, { broadcast: true });
    announce(t("customTietie.announce_pull", [memberName(myId()), memberName(targetId)]));
    refreshCandidates();
    ui.message = "";
}

function clickEditView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    const m = own && findMember(own, ui.selected);
    if (!m) { ui.view = "group"; return; }
    if (clickButton(CX - 110, FOOTER_Y, 220, 60)) { ui.view = "group"; return; }

    if (clickButton(MINUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx - 10 });
    if (clickButton(PLUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx + 10 });
    if (clickButton(MINUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy - 10 });
    if (clickButton(PLUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy + 10 });
    if (clickButton(MINUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom - 0.1 });
    if (clickButton(PLUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom + 0.1 });
    if (clickButton(MINUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, -1);
    if (clickButton(PLUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, 1);

    PIVOTS.forEach((p, i) => {
        if (clickButton(MINUS_X + i * 128, rowY(4) - 20, 104, 40)) patchSelected(item, { px: p.px, py: p.py });
    });
    if (clickButton(MINUS_X, rowY(5) - 20, 104, 40)) patchSelected(item, { mirror: !m.mirror });
    if (clickButton(MINUS_X + 128, rowY(5) - 20, 104, 40)) patchSelected(item, { invert: !m.invert });
}

// ============================== 行为 ==============================

function createGroup(item) {
    const mine = ownItem() ?? item;
    if (!mine) return;
    writeOwnSnapshot(mine, createSnapshot(myId(), t("customTietie.default_group_name")), { broadcast: true });
    announce(t("customTietie.announce_create", [memberName(myId())]));
    ui.view = "group";
    ui.message = "";
}

function joinGroup(item, gid) {
    const mine = ownItem() ?? item;
    const target = latestSnapshot(ui.groups.filter(g => g.snap.gid === gid).map(g => g.snap));
    if (!target) { ui.message = t("customTietie.err_gone"); return; }
    const next = withMember(target, myId(), myId());
    if (!next) { ui.message = t("customTietie.err_full"); return; }
    writeOwnSnapshot(mine, next, { broadcast: true });
    announce(t("customTietie.announce_join", [memberName(myId())]));
    ui.view = "group";
    ui.message = "";
}

function leaveGroup(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) { ui.view = "root"; return; }
    const next = withoutMember(own, myId());
    writeOwnSnapshot(mine, next, { broadcast: true });
    announce(t("customTietie.announce_leave", [memberName(myId())]));
    ui.view = "root";
    ui.message = "";
}

function patchSelected(item, patch) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return;
    const next = updateMember(own, ui.selected, patch, myId());
    if (next) writeOwnSnapshotDebounced(mine, next);
}

function moveSelected(item, delta) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return;
    const next = moveMember(own, ui.selected, delta, myId());
    if (next) writeOwnSnapshotDebounced(mine, next);
}
