/**
 * 《自定义贴贴》常量（纯常量源，供打包与 Node 单测共用）
 * 与设计文档 doc/custom-tietie-design.md 对齐：一个道具只属于一个组，最多 10 人。
 */

export const TIETIE_ASSET_NAME = "自定义贴贴";
export const TIETIE_GROUP = "ItemMisc";
export const TIETIE_PROPERTY_KEY = "SCTGroup";
export const TIETIE_MAX_MEMBERS = 10;

/** 对齐点默认值：角色画布 (250, 1000) = 底部中心，与 BC 原生 DrawCharacter 锚点一致 */
export const TIETIE_DEFAULT_PIVOT = Object.freeze({ px: 250, py: 1000 });

/** 组快照消息（P2 即时通道用） */
export const TIETIE_MSG_GROUP = "SCT_Group";
export const TIETIE_MSG_SYNC = "SCT_GroupSync";
/** 主动摘掉道具时的即时退出通知（只含 gid + 退出者） */
export const TIETIE_MSG_LEAVE = "SCT_Leave";

/** 道具对话框面板区域（右侧画布，避开原生 UI；纵向与「自定义贴图」一致，360~890） */
export const TIETIE_PANEL = Object.freeze({ x: 1120, y: 330, w: 760, h: 560 });

/** 数值夹取（快照来自房间其他玩家，必须防脏数据） */
export function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}
