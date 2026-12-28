import { backupAppearance } from "../lib/persistence.js";
/**
 * 自定义贴图道具 - 服务器同步
 *
 * 除同步外，这里还是所有配置修改提交的汇聚点（listView/editPanel/importExport 等
 * 凡是改动配置都会调用 syncItemToServer）。因此在这里做「前后配置快照对比」，
 * 配置有实质变化才广播编辑动作信标 —— 一劳永逸覆盖所有修改操作，且天然过滤
 * 取消/还原（还原后配置回到原样，对比无差异，不广播）。
 */

import { Logger } from "@lib/utils.js";
import { sendItemEditBeacon } from "./itemEditBeacon.js";
import { ASSET_NAME, DEFAULT_PROPS } from "./constants.js";
import { TIETIE_ASSET_NAME, TIETIE_PROPERTY_KEY } from "./customTietie/constants.js";
import { refreshCraftingAssetButton } from "./customIcon.js";
import { getLiveTextureItem } from "./textureFocus.js";

// 配置快照：itemKey -> JSON 字符串（记录上次同步时的配置基线）
const snapshotStore = new Map();
// 广播防抖：itemKey -> 上次广播时间戳
const lastBroadcast = new Map();
const BEACON_DEBOUNCE_MS = 3000;

/**
 * 制作页需要回写的字段：BC 的 CraftingUpdateFromItem / CraftingSerialize 用
 * ItemPropertiesGetBundleProperties 的白名单过滤属性（没有 PropertyData 条目的
 * 字段只有出现在 baselineProperty 时才会保留）。制作页里直接改配置时槽位里的
 * 还是旧数据，必须由插件显式把自家字段写回去。
 */
const CRAFT_PROPERTY_KEYS = new Map([
    [ASSET_NAME, Object.freeze(Object.keys(DEFAULT_PROPS))],
    [TIETIE_ASSET_NAME, Object.freeze([TIETIE_PROPERTY_KEY])],
]);

/**
 * 把本插件字段从被编辑的道具复制进制作槽位。
 * 深拷贝，避免槽位和预览道具共享引用后又被 BC 的压缩包覆盖。
 * @param {any} item 正在编辑的道具
 * @returns {boolean} 是否写入了制作槽位
 */
export function overlayCraftingProperties(item) {
    const keys = CRAFT_PROPERTY_KEYS.get(item?.Asset?.Name);
    if (!keys || typeof CraftingSelectedItem !== "object" || !CraftingSelectedItem) return false;
    const property = (CraftingSelectedItem.ItemProperty ??= {});
    for (const key of keys) {
        const value = item.Property?.[key];
        if (value !== undefined) property[key] = JSON.parse(JSON.stringify(value));
    }
    // TypeRecord 由 BC 自己维护，留在 ItemProperty 里会被当成非法字段
    delete property.TypeRecord;
    if (item?.Asset?.Name === ASSET_NAME) {
        if (Array.isArray(item.Color)) {
            CraftingSelectedItem.Color = item.Color.join(",");
        }
        refreshCraftingAssetButton(item);
    }
    return true;
}

/** 道具是否装备在制作预览角色上（只有它由制作槽位保存） */
function isOnCraftingPreview(item) {
    try {
        return typeof CraftingPreview !== "undefined"
            && Array.isArray(CraftingPreview?.Appearance)
            && CraftingPreview.Appearance.includes(item);
    } catch (_) {
        return false;
    }
}

/** 制作页：先让 BC 回写（维护 TypeRecord 等原生字段），再补回本插件字段 */
function syncCraftingSlot(item) {
    if (typeof CraftingUpdateFromItem === "function") {
        try { CraftingUpdateFromItem(item); }
        catch (error) { Logger.warn("[ShuangAssets] 制作页回写失败", error); }
    }
    return overlayCraftingProperties(item);
}

/** 生成道具唯一标识（不同部位的贴图道具独立快照） */
function itemKeyOf(item) {
    const g = item?.Asset?.Group?.Name || "";
    const n = item?.Asset?.Name || "";
    return `${g}:${n}`;
}

/**
 * 记录道具配置基线。每次打开道具编辑（Load hook）时调用，
 * 让后续配置变化有对比基线，避免"打开后第一次修改"被当成基线不广播。
 */
export function recordItemBaseline(item) {
    if (!item) return;
    snapshotStore.set(itemKeyOf(item), JSON.stringify(item.Property ?? {}));
}

/**
 * 同步道具属性到服务器
 * ChatRoomCharacterItemUpdate: 实时同步给房间内在线玩家（不更新服务器端 ChatRoomData）
 * ChatRoomCharacterUpdate: 更新服务器端 ChatRoomData，确保新进入房间的玩家能获取最新配置
 * ServerPlayerAppearanceSync: 持久化到 Player 账号数据，确保玩家重新登录时能恢复配置
 */
export function syncItemToServer(item, owner = null, { beacon = true } = {}) {
    // BC R135 外观同步会重建 Appearance 数组，DialogFocusItem / 调用方持有的旧实例
    // 可能已脱节；同步前统一取当前实际佩戴（或制作预览中）的同一件道具。
    const character = owner ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    item = getLiveTextureItem(item, character);
    // 制作页：预览道具由制作槽位保存。BC 只在退出扩展对话框时回写槽位，
    // 直接点「接受」或切页时槽位仍是旧配置 —— 每次编辑都主动回写，避免直接修改丢失。
    // 不在预览角色身上的道具（例如玩家自己的道具）仍走正常同步流程。
    if (typeof CurrentScreen !== "undefined" && CurrentScreen === "Crafting"
        && isOnCraftingPreview(item) && syncCraftingSlot(item)) return;

    // 默认同步「当前正在编辑的角色」；tietie 采纳自己那份时可能正在编辑别人，
    // 必须显式传 owner=Player，否则会把别人的道具广播出去。
    const C = owner ?? CharacterGetCurrent();
    if (!C || typeof ChatRoomCharacterItemUpdate !== "function") return;

    // ===== 配置变化检测 + 编辑动作广播 =====
    // 所有修改操作都汇聚到这里；靠「前后快照对比」自动判断配置是否变化，
    // 有实质变化才广播（并受 3s 防抖限制）。取消/还原/无变化的确认退出因
    // 对比无差异而天然不广播。
    const key = itemKeyOf(item);
    const snap = JSON.stringify(item.Property ?? {});
    const prev = snapshotStore.get(key);
    // 道具禁声：仅屏蔽该 SCA 道具自身的公屏编辑广播，不影响 snapshotStore 更新（避免解除禁声时补播旧改动）
    const muted = item?.Property?.MuteBroadcast === true;
    if (beacon && !muted && prev !== undefined && prev !== snap) {
        const now = Date.now();
        const last = lastBroadcast.get(key) || 0;
        if (now - last >= BEACON_DEBOUNCE_MS) {
            const kind = item.Asset?.Name === TIETIE_ASSET_NAME ? "tietie" : "texture";
            sendItemEditBeacon(C, kind);
            lastBroadcast.set(key, now);
        }
    }
    snapshotStore.set(key, snap);

    // 实时同步给房间内在线玩家
    ChatRoomCharacterItemUpdate(C, item.Asset.Group.Name);

    // 如果是玩家自己的道具，更新服务器端 ChatRoomData 和账号数据
    // 确保离线玩家上线后进入房间时能从 ChatRoomData 获取最新配置
    if (C.IsPlayer()) {
        backupAppearance(true);
        if (typeof ChatRoomCharacterUpdate === "function") {
            ChatRoomCharacterUpdate(C);
        }
        if (typeof ServerPlayerAppearanceSync === "function") {
            ServerPlayerAppearanceSync();
        }
    }

    Logger.info(`[ShuangAssets] 已同步道具到服务器`);
}
