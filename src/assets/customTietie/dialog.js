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

/** 编辑视图的行坐标 */
const rowY = (i) => P.y + 84 + i * 52;
const MINUS_X = P.x + 140;
const VALUE_X = P.x + 212;
const PLUS_X = P.x + 352;

// ============================== 绘制 ==============================

export function drawTietieDialog(item) {
    const own = readOwnSnapshot(item);
    if ((ui.view === "group" || ui.view === "edit") && !(own && findMember(own, myId()))) ui.view = "root";
    if (ui.view === "edit" && !(own && findMember(own, ui.selected))) ui.view = "group";
    DrawTextFit(t("customTietie.title"), P.x + 20, P.y + 24, P.w - 40, "White");
    if (ui.view === "join") drawJoinView();
    else if (ui.view === "pull") drawPullView();
    else if (ui.view === "edit") drawEditView(own);
    else if (ui.view === "group") drawGroupView(own);
    else drawRootView();
    if (ui.message) DrawTextFit(ui.message, P.x + 20, P.y + P.h - 8, P.w - 40, "Pink");
}

function drawRootView() {
    DrawButton(P.x + 60, P.y + 90, 300, 90, t("customTietie.create"), "White");
    DrawButton(P.x + 400, P.y + 90, 300, 90, t("customTietie.join"), "White");
    DrawTextFit(t("customTietie.hint_root"), P.x + 40, P.y + 220, P.w - 80, "Gray");
}

function drawJoinView() {
    DrawTextFit(t("customTietie.join_title"), P.x + 20, P.y + 60, P.w - 40, "White");
    if (ui.groups.length === 0) {
        DrawTextFit(t("customTietie.no_groups"), P.x + 40, P.y + 140, P.w - 80, "Gray");
    }
    const start = ui.page * ROWS_PER_PAGE;
    ui.groups.slice(start, start + ROWS_PER_PAGE).forEach((g, i) => {
        const m = g.snap;
        const label = `${m.name} · ${m.members.length}/${TIETIE_MAX_MEMBERS} · ${t("customTietie.leader")} ${memberName(m.leader)}`;
        DrawButton(P.x + 40, P.y + 90 + i * 62, P.w - 80, 54, label, "White");
    });
    drawPager();
    DrawButton(P.x + 40, P.y + P.h - 90, 160, 60, t("customTietie.back"), "White");
}

function drawPager() {
    const pages = Math.max(1, Math.ceil(ui.groups.length / ROWS_PER_PAGE));
    DrawTextFit(`${ui.page + 1}/${pages}`, P.x + P.w / 2 - 60, P.y + P.h - 60, 120, "Gray");
    if (ui.page > 0) DrawButton(P.x + P.w - 240, P.y + P.h - 90, 90, 60, "◀", "White");
    if (ui.page < pages - 1) DrawButton(P.x + P.w - 130, P.y + P.h - 90, 90, 60, "▶", "White");
}

function drawGroupView(own) {
    if (!own) { drawRootView(); return; }
    const header = `${own.name} · ${own.members.length}/${TIETIE_MAX_MEMBERS}`;
    DrawTextFit(header, P.x + 20, P.y + 60, P.w - 40, "White");
    const members = [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
    members.slice(0, 8).forEach((m, i) => {
        const tags = [m.id === own.leader ? t("customTietie.leader_tag") : "", m.id === myId() ? t("customTietie.me_tag") : ""]
            .filter(Boolean).join(" ");
        DrawButton(P.x + 40, P.y + 88 + i * 42, P.w - 80, 36,
            `${i + 1}. ${memberName(m.id)}  #${m.id} ${tags}`, "White");
    });
    DrawTextFit(t("customTietie.hint_group"), P.x + 30, P.y + P.h - 130, P.w - 60, "Gray");
    DrawButton(P.x + 40, P.y + P.h - 90, 200, 60, t("customTietie.leave"), "Pink");
    DrawButton(P.x + 260, P.y + P.h - 90, 180, 60, t("customTietie.pull"), "White");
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
    DrawTextFit(t("customTietie.pull_title"), P.x + 20, P.y + 60, P.w - 40, "White");
    if (ui.candidates.length === 0) {
        DrawTextFit(t("customTietie.pull_empty"), P.x + 40, P.y + 140, P.w - 80, "Gray");
    }
    ui.candidates.slice(0, ROWS_PER_PAGE).forEach((C, i) => {
        DrawButton(P.x + 40, P.y + 90 + i * 62, P.w - 80, 54, `${C.Nickname || C.Name || "#" + C.MemberNumber}  #${C.MemberNumber}`, "White");
    });
    DrawButton(P.x + 40, P.y + P.h - 90, 160, 60, t("customTietie.back"), "White");
}

function drawEditView(own) {
    const m = own && findMember(own, ui.selected);
    if (!m) { drawGroupView(own); return; }
    DrawTextFit(`${memberName(m.id)}  #${m.id}`, P.x + 20, P.y + 46, P.w - 40, "White");
    DrawTextFit(t("customTietie.hint_edit"), P.x + 20, P.y + 72, P.w - 40, "Gray");
    drawNumberRow(0, "X", m.dx);
    drawNumberRow(1, "Y", m.dy);
    drawNumberRow(2, t("customTietie.scale"), Number(m.zoom.toFixed(2)));
    drawOrderRow(3, own, m);
    drawPivotRow(4, m);
    drawMirrorRow(5, m);
    DrawButton(P.x + 40, P.y + P.h - 90, 220, 60, t("customTietie.back_list"), "White");
}

function drawNumberRow(row, label, value) {
    DrawTextFit(label, P.x + 24, rowY(row), 100, "White");
    DrawButton(MINUS_X, rowY(row) - 20, 64, 40, "−", "White");
    DrawTextFit(String(value), VALUE_X, rowY(row), 130, "White");
    DrawButton(PLUS_X, rowY(row) - 20, 64, 40, "+", "White");
}

function drawOrderRow(row, own, m) {
    const n = own.members.length;
    DrawTextFit(t("customTietie.order"), P.x + 24, rowY(row), 100, "White");
    DrawButton(MINUS_X, rowY(row) - 20, 64, 40, "▲", "White");
    DrawTextFit(`${m.order + 1}/${n}`, VALUE_X, rowY(row), 130, "White");
    DrawButton(PLUS_X, rowY(row) - 20, 64, 40, "▼", "White");
}

function drawPivotRow(row, m) {
    DrawTextFit(t("customTietie.pivot"), P.x + 24, rowY(row), 100, "White");
    PIVOTS.forEach((p, i) => {
        const active = m.px === p.px && m.py === p.py;
        DrawButton(MINUS_X + i * 96, rowY(row) - 20, 88, 40, t(`customTietie.${p.key}`), active ? "Gray" : "White");
    });
}

function drawMirrorRow(row, m) {
    DrawTextFit(t("customTietie.mirror"), P.x + 24, rowY(row), 100, "White");
    DrawButton(MINUS_X, rowY(row) - 20, 88, 40, "⇔", m.mirror ? "Gray" : "White");
    DrawButton(MINUS_X + 96, rowY(row) - 20, 88, 40, "⇕", m.invert ? "Gray" : "White");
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
    if (clickButton(P.x + 60, P.y + 90, 300, 90)) return createGroup(item);
    if (clickButton(P.x + 400, P.y + 90, 300, 90)) { refreshGroupList(); ui.view = "join"; ui.page = 0; return; }
}

function clickJoinView(item) {
    const start = ui.page * ROWS_PER_PAGE;
    ui.groups.slice(start, start + ROWS_PER_PAGE).forEach((g, i) => {
        if (clickButton(P.x + 40, P.y + 90 + i * 62, P.w - 80, 54)) joinGroup(item, g.snap.gid);
    });
    const pages = Math.max(1, Math.ceil(ui.groups.length / ROWS_PER_PAGE));
    if (ui.page > 0 && clickButton(P.x + P.w - 240, P.y + P.h - 90, 90, 60)) ui.page -= 1;
    if (ui.page < pages - 1 && clickButton(P.x + P.w - 130, P.y + P.h - 90, 90, 60)) ui.page += 1;
    if (clickButton(P.x + 40, P.y + P.h - 90, 160, 60)) { ui.view = "root"; ui.message = ""; }
}

function clickGroupView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) return;
    const members = [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
    members.slice(0, 8).forEach((m, i) => {
        if (clickButton(P.x + 40, P.y + 88 + i * 42, P.w - 80, 36)) {
            ui.selected = m.id;
            ui.view = "edit";
        }
    });
    if (clickButton(P.x + 40, P.y + P.h - 90, 200, 60)) leaveGroup(item);
    if (clickButton(P.x + 260, P.y + P.h - 90, 180, 60)) { refreshCandidates(); ui.view = "pull"; ui.message = ""; }
}

function clickPullView(item) {
    ui.candidates.slice(0, ROWS_PER_PAGE).forEach((C, i) => {
        if (clickButton(P.x + 40, P.y + 90 + i * 62, P.w - 80, 54)) pullMember(item, Number(C.MemberNumber));
    });
    if (clickButton(P.x + 40, P.y + P.h - 90, 160, 60)) { ui.view = "group"; ui.message = ""; }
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
    if (clickButton(P.x + 40, P.y + P.h - 90, 220, 60)) { ui.view = "group"; return; }

    if (clickButton(MINUS_X, rowY(0) - 20, 64, 40)) patchSelected(item, { dx: m.dx - 10 });
    if (clickButton(PLUS_X, rowY(0) - 20, 64, 40)) patchSelected(item, { dx: m.dx + 10 });
    if (clickButton(MINUS_X, rowY(1) - 20, 64, 40)) patchSelected(item, { dy: m.dy - 10 });
    if (clickButton(PLUS_X, rowY(1) - 20, 64, 40)) patchSelected(item, { dy: m.dy + 10 });
    if (clickButton(MINUS_X, rowY(2) - 20, 64, 40)) patchSelected(item, { zoom: m.zoom - 0.1 });
    if (clickButton(PLUS_X, rowY(2) - 20, 64, 40)) patchSelected(item, { zoom: m.zoom + 0.1 });
    if (clickButton(MINUS_X, rowY(3) - 20, 64, 40)) moveSelected(item, -1);
    if (clickButton(PLUS_X, rowY(3) - 20, 64, 40)) moveSelected(item, 1);

    PIVOTS.forEach((p, i) => {
        if (clickButton(MINUS_X + i * 96, rowY(4) - 20, 88, 40)) patchSelected(item, { px: p.px, py: p.py });
    });
    if (clickButton(MINUS_X, rowY(5) - 20, 88, 40)) patchSelected(item, { mirror: !m.mirror });
    if (clickButton(MINUS_X + 96, rowY(5) - 20, 88, 40)) patchSelected(item, { invert: !m.invert });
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
