/**
 * 《自定义贴贴》道具对话框（P1）
 * 两态入口：《创建组！》《加入贴贴！》；已入组则显示成员列表 + 《退出组》。
 * 画框编辑（dx/dy/zoom/order）在 P2 接入，这里只做组的建立/加入/退出。
 */
import { t } from "../../i18n/index.js";
import { TIETIE_PANEL, TIETIE_MAX_MEMBERS } from "./constants.js";
import {
    createSnapshot, readOwnSnapshot, writeOwnSnapshot, scanRoomGroups,
    findMember, withMember, withoutMember, latestSnapshot, announce, ownItem
} from "./group.js";

const P = TIETIE_PANEL;
const ui = { view: "root", groups: [], message: "", page: 0 };
const ROWS_PER_PAGE = 5;

export function resetTietieUi() {
    ui.view = "root";
    ui.groups = [];
    ui.message = "";
    ui.page = 0;
}

/** 打开道具时决定初始视图：自己已在组里 → 成员视图 */
export function openTietieDialog(item) {
    const own = readOwnSnapshot(item);
    ui.view = own && findMember(own, myId()) ? "group" : "root";
    ui.groups = [];
    ui.message = "";
    ui.page = 0;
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

// ============================== 绘制 ==============================

export function drawTietieDialog(item) {
    const own = readOwnSnapshot(item);
    if (ui.view === "group" && !(own && findMember(own, myId()))) ui.view = "root";
    DrawTextFit(t("customTietie.title"), P.x + 20, P.y + 24, P.w - 40, "White");
    if (ui.view === "join") drawJoinView();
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
    const members = [...own.members].sort((a, b) => a.order - b.order);
    members.slice(0, 8).forEach((m, i) => {
        const tags = [m.id === own.leader ? t("customTietie.leader_tag") : "", m.id === myId() ? t("customTietie.me_tag") : ""]
            .filter(Boolean).join(" ");
        DrawTextFit(`${i + 1}. ${memberName(m.id)}  #${m.id} ${tags}`, P.x + 40, P.y + 92 + i * 40, P.w - 80, "White");
    });
    DrawTextFit(t("customTietie.hint_group"), P.x + 30, P.y + P.h - 130, P.w - 60, "Gray");
    DrawButton(P.x + 40, P.y + P.h - 90, 200, 60, t("customTietie.leave"), "Pink");
}

// ============================== 点击 ==============================

export function clickTietieDialog(item) {
    if (ui.view === "join") return clickJoinView(item);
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
    if (clickButton(P.x + 40, P.y + P.h - 90, 200, 60)) leaveGroup(item);
}

// ============================== 行为 ==============================

function createGroup(item) {
    const mine = ownItem() ?? item;
    if (!mine) return;
    writeOwnSnapshot(mine, createSnapshot(myId(), t("customTietie.default_group_name")));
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
    writeOwnSnapshot(mine, next);
    announce(t("customTietie.announce_join", [memberName(myId())]));
    ui.view = "group";
    ui.message = "";
}

function leaveGroup(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) { ui.view = "root"; return; }
    const next = withoutMember(own, myId());
    writeOwnSnapshot(mine, next);
    announce(t("customTietie.announce_leave", [memberName(myId())]));
    ui.view = "root";
    ui.message = "";
}
