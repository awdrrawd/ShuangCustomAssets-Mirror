/**
 * 自定义贴图与 PlayScript（BCPS）UUID 事件联动桥接。
 *
 * 协议说明：
 * - 动态检测 `Number(globalThis?.PlayScript?.scaEventVersion) >= 1`（不在启动时缓存）；
 * - 配置阶段派发 `window` `CustomEvent("SCA:PlayScript:setup", { detail: { v: 1, uuid, label } })`；
 * - 运行阶段（仅穿戴者客户端、实际状态变更生效后）派发
 *   `window` `CustomEvent("SCA:PlayScript:trigger", { detail: { v: 1, uuid, targetUid, ... } })`；
 * - UUID 为 101 位 `BigInt` 扩展雪花算法生成的十进制纯数字字符串，全程不转 JS `Number`。
 */

import { ASSET_NAME, MAX_TEXTURE_COUNT } from "./constants.js";
import { sanitizeActiveRestraintState, sanitizeRestraintStates } from "./restraintRules.js";
import { sanitizePlayScriptEventId } from "./textureValidation.js";

export const PLAYSCRIPT_EVENT_PROTOCOL_VERSION = 1;
export const PLAYSCRIPT_SETUP_EVENT = "SCA:PlayScript:setup";
export const PLAYSCRIPT_TRIGGER_EVENT = "SCA:PlayScript:trigger";

// 固定纪元：2025-01-01T00:00:00Z
const SNOWFLAKE_EPOCH = 1735689600000n;
const SNOWFLAKE_MAX_SEQ = 4095n; // 12 位序列号上限
const SNOWFLAKE_UID_MASK = 0xFFFFFFFFn; // 32 位完整账号 ID
const SNOWFLAKE_RAND_MASK = 0xFFFFn; // 16 位随机盐
const MAX_LABEL_LENGTH = 80;

let lastSnowflakeTs = -1n;
let lastSnowflakeSeq = 0n;

function currentPlayer() {
    if (typeof Player !== "undefined" && Player) return Player;
    return typeof globalThis !== "undefined" ? globalThis.Player ?? null : null;
}

function itemGroupName(item) {
    const group = item?.Asset?.Group;
    return typeof group === "string" ? group : (group?.Name ?? "");
}

function inventoryItem(C, group) {
    if (!C || !group) return null;
    if (typeof InventoryGet === "function") {
        try {
            const item = InventoryGet(C, group);
            if (item) return item;
        } catch {
            // 回退到 Appearance 查找，避免读取异常中断同步流程
        }
    }
    return Array.isArray(C.Appearance)
        ? C.Appearance.find(entry => itemGroupName(entry) === group) ?? null
        : null;
}

function isOnCraftingPreview(item) {
    try {
        return typeof CraftingPreview !== "undefined"
            && Array.isArray(CraftingPreview?.Appearance)
            && CraftingPreview.Appearance.includes(item);
    } catch {
        return false;
    }
}

/**
 * 物品实物指纹（不含 Visible / ActiveRestraintState），用于过滤普通穿脱与换道具。
 */
function itemFingerprint(item) {
    if (!item || item.Asset?.Name !== ASSET_NAME) return "";
    const group = itemGroupName(item);
    const craftName = String(
        item.Craft?.Name || item.Property?.CustomName || item.Property?.Name || "",
    ).slice(0, 64);
    const by = Number(item.Craft?.MemberNumber) || 0;
    return `${group}\u0000${item.Asset.Name}\u0000${craftName}\u0000${by}`;
}

function livePlayerItem(item) {
    const P = currentPlayer();
    if (!P || !item || item.Asset?.Name !== ASSET_NAME) return null;
    const live = inventoryItem(P, itemGroupName(item));
    if (!live || live.Asset?.Name !== ASSET_NAME) return null;
    if (live === item) return live;
    // 编辑器可能持有已脱节的 DialogFocusItem，但共享佩戴道具的 Property 时仍视为同一件
    if (live.Property && item.Property && live.Property === item.Property) return live;
    return null;
}

function readBlindLevel(player) {
    if (!player || typeof player !== "object") return 0;
    try {
        if (typeof player.GetBlindLevel === "function") {
            const level = Number(player.GetBlindLevel());
            if (Number.isFinite(level)) return level;
        }
    } catch {
        // 读取异常时回退 BC 原生缓存
    }
    const cached = Number(player._BlindLevel);
    return Number.isFinite(cached) ? cached : 0;
}

function findRoomCharacter(memberNumber) {
    if (!Number.isInteger(memberNumber) || memberNumber <= 0) return null;
    const P = currentPlayer();
    if (P && P.MemberNumber === memberNumber) return P;
    const list = typeof ChatRoomCharacter !== "undefined"
        ? ChatRoomCharacter
        : (typeof globalThis !== "undefined" ? globalThis.ChatRoomCharacter : null);
    if (Array.isArray(list)) {
        return list.find(entry => entry?.MemberNumber === memberNumber) ?? null;
    }
    return null;
}

function resolveChatRoomHideIdentityFn() {
    if (typeof ChatRoomHideIdentity === "function") return ChatRoomHideIdentity;
    if (typeof globalThis !== "undefined" && typeof globalThis.ChatRoomHideIdentity === "function") {
        return globalThis.ChatRoomHideIdentity;
    }
    return null;
}

function resolveHideIdentityBeforeSync(wearer, source) {
    if (!Number.isInteger(source) || source <= 0) return true;
    if (wearer && source === wearer.MemberNumber) return false;
    const actor = findRoomCharacter(source);
    if (!actor) return true;
    const hideFn = resolveChatRoomHideIdentityFn();
    if (hideFn) {
        try {
            return Boolean(hideFn(actor));
        } catch {
            // 原版判断异常时按匿名处理，避免误泄操作者身份
            return true;
        }
    }
    // 兼容无 ChatRoomHideIdentity 的环境：回退至操作前盲度
    return readBlindLevel(wearer) >= 3;
}

function randomSalt16() {
    try {
        const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : null;
        if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
            const buf = new Uint16Array(1);
            cryptoObj.getRandomValues(buf);
            return BigInt(buf[0]) & SNOWFLAKE_RAND_MASK;
        }
    } catch {
        // 退回 Math.random
    }
    return BigInt(Math.floor(Math.random() * 65536)) & SNOWFLAKE_RAND_MASK;
}

/**
 * 动态检测本机 PlayScript 是否支持 UUID 事件协议（>= 1）。
 * 严禁在启动时缓存，避免油猴脚本加载顺序早于 PS 导致漏检。
 */
export function isPlayScriptEventSupported() {
    const version = Number(typeof globalThis !== "undefined" ? globalThis?.PlayScript?.scaEventVersion : NaN);
    return Number.isFinite(version) && version >= 1;
}

/**
 * 生成 101 位 BigInt 扩展雪花事件 UUID（纯十进制数字字符串，约 30 位）。
 * 位段：41 位时间戳 | 32 位完整 MemberNumber | 12 位同毫秒序号 | 16 位随机盐。
 */
export function generatePlayScriptEventId(memberNumber = currentPlayer()?.MemberNumber) {
    const rawTs = BigInt(Date.now()) - SNOWFLAKE_EPOCH;
    const nowTs = rawTs > 0n ? rawTs : 0n;

    if (nowTs > lastSnowflakeTs) {
        lastSnowflakeTs = nowTs;
        lastSnowflakeSeq = 0n;
    } else {
        lastSnowflakeSeq += 1n;
        if (lastSnowflakeSeq > SNOWFLAKE_MAX_SEQ) {
            lastSnowflakeTs += 1n;
            lastSnowflakeSeq = 0n;
        }
    }

    const numericUid = Number(memberNumber);
    const uid = Number.isSafeInteger(numericUid) && numericUid > 0
        ? BigInt(Math.trunc(numericUid)) & SNOWFLAKE_UID_MASK
        : 0n;
    const rand16 = randomSalt16();

    return ((lastSnowflakeTs << 60n) | (uid << 28n) | (lastSnowflakeSeq << 16n) | rand16).toString(10);
}

/** 仅用于测试重置雪花时钟状态（不影响正常运行时单调递增）。 */
export function _resetSnowflakeStateForTest() {
    lastSnowflakeTs = -1n;
    lastSnowflakeSeq = 0n;
}

function dispatchCustomEvent(name, detail) {
    const target = (typeof window !== "undefined" && window)
        ? window
        : (typeof globalThis !== "undefined" ? globalThis : null);
    if (!target || typeof target.dispatchEvent !== "function") {
        return { ok: false, why: "no-window" };
    }
    const EventCtor = typeof CustomEvent === "function"
        ? CustomEvent
        : (typeof globalThis !== "undefined" && typeof globalThis.CustomEvent === "function"
            ? globalThis.CustomEvent
            : null);
    if (!EventCtor) return { ok: false, why: "no-custom-event" };
    try {
        target.dispatchEvent(new EventCtor(name, { detail }));
        return { ok: true };
    } catch (error) {
        console.warn(`[ShuangAssets] 派发 ${name} 失败`, error);
        return { ok: false, why: "error" };
    }
}

/**
 * 配置阶段：向 PlayScript 派发 `SCA:PlayScript:setup` 请求打开编辑器绑定入口。
 * 只请求编辑入口，绝不触发演出。
 */
export function emitPlayScriptSetup(uuid, label) {
    const cleanUuid = sanitizePlayScriptEventId(uuid);
    if (!cleanUuid) return { ok: false, why: "invalid-uuid" };
    if (!isPlayScriptEventSupported()) return { ok: false, why: "unavailable" };

    const detail = {
        v: PLAYSCRIPT_EVENT_PROTOCOL_VERSION,
        uuid: cleanUuid,
        label: String(label || "").trim().slice(0, MAX_LABEL_LENGTH),
    };
    return dispatchCustomEvent(PLAYSCRIPT_SETUP_EVENT, detail);
}

/**
 * 沉浸匿名判断：
 * - 无效操作者 UID 一律按匿名处理；
 * - 自己操作自己永远不匿名；
 * - 若调用方已传入操作前暂存的 `hideIdentity`（布尔值），直接沿用；
 * - 否则优先调用 BC 原版 `ChatRoomHideIdentity(actor)`，找不到操作者或调用异常时 fail-closed；
 * - 无原版函数时回退到操作前盲度 `>= 3`。
 */
export function isWearerAnonymousToActor(player, { actorUid, actor, hideIdentity, beforeBlindLevel } = {}) {
    if (!Number.isInteger(actorUid) || actorUid <= 0) return true;
    if (player && actorUid === player.MemberNumber) return false;
    if (typeof hideIdentity === "boolean") return hideIdentity;
    const hideFn = resolveChatRoomHideIdentityFn();
    if (hideFn) {
        const targetActor = actor ?? findRoomCharacter(actorUid);
        if (!targetActor) return true;
        try {
            return Boolean(hideFn(targetActor));
        } catch {
            return true;
        }
    }
    return Number.isFinite(beforeBlindLevel) ? beforeBlindLevel >= 3 : readBlindLevel(player) >= 3;
}

/**
 * 运行阶段：在穿戴者端派发 `SCA:PlayScript:trigger`。
 * 满足匿名条件时彻底省略 `actorUid` 键。
 */
export function emitPlayScriptTrigger(item, uuid, { actorUid, actor, hideIdentity, beforeBlindLevel } = {}) {
    if (isOnCraftingPreview(item)) return { ok: false, why: "crafting-preview" };
    const cleanUuid = sanitizePlayScriptEventId(uuid);
    if (!cleanUuid) return { ok: false, why: "empty-uuid" };
    if (!isPlayScriptEventSupported()) return { ok: false, why: "unavailable" };

    const P = currentPlayer();
    const liveItem = livePlayerItem(item);
    if (!P || !liveItem) return { ok: false, why: "not-wearer" };

    const detail = {
        v: PLAYSCRIPT_EVENT_PROTOCOL_VERSION,
        uuid: cleanUuid,
        targetUid: P.MemberNumber,
    };

    const validActorUid = Number.isInteger(actorUid) && actorUid > 0 ? actorUid : null;
    if (validActorUid !== null && !isWearerAnonymousToActor(P, {
        actorUid: validActorUid,
        actor,
        hideIdentity,
        beforeBlindLevel,
    })) {
        detail.actorUid = validActorUid;
    }

    const group = itemGroupName(liveItem);
    if (group) detail.group = group;

    const itemName = typeof liveItem.Craft?.Name === "string" ? liveItem.Craft.Name.trim() : "";
    if (itemName) detail.itemName = itemName;

    const craftAuthorName = typeof liveItem.Craft?.MemberName === "string" ? liveItem.Craft.MemberName.trim() : "";
    if (craftAuthorName) detail.craftAuthorName = craftAuthorName;

    return dispatchCustomEvent(PLAYSCRIPT_TRIGGER_EVENT, detail);
}

/**
 * 抓取道具当前的可联动状态快照（图层显隐 + 动作限制激活态与对应 UUID）。
 */
export function getPlayScriptItemSnapshot(property) {
    const rawTextures = Array.isArray(property?.Textures) ? property.Textures : [];
    const layers = Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => {
        const texture = rawTextures[i];
        if (!texture || typeof texture !== "object") return null;
        return {
            visible: texture.Visible !== false,
            show: sanitizePlayScriptEventId(texture.PlayScriptEvents?.show),
            hide: sanitizePlayScriptEventId(texture.PlayScriptEvents?.hide),
        };
    });

    const states = sanitizeRestraintStates(property?.RestraintStates);
    const activeId = sanitizeActiveRestraintState(property?.ActiveRestraintState, states);
    const activeState = states.find(single => single.id === activeId) ?? null;

    return {
        layers,
        restraint: {
            activeId,
            activeEventId: sanitizePlayScriptEventId(activeState?.eventId),
            disableEventId: sanitizePlayScriptEventId(property?.RestraintDisableEventId),
        },
    };
}

/**
 * 比较前后快照，返回本次实际生效变更对应的 UUID 列表。
 * - 图层仅在前后均非空且 visible 实际翻转时产生 UUID；
 * - 动作限制仅在 activeId 实际变化时产生启用或停用 UUID；
 * - 同一激活捆法原地编辑名称/内容不触发。
 */
export function diffPlayScriptItemSnapshots(before, after) {
    if (!before || !after) return [];
    const uuids = [];

    for (let i = 0; i < MAX_TEXTURE_COUNT; i++) {
        const prev = before.layers?.[i];
        const next = after.layers?.[i];
        if (!prev || !next) continue;
        if (prev.visible && !next.visible && next.hide) {
            uuids.push(next.hide);
        } else if (!prev.visible && next.visible && next.show) {
            uuids.push(next.show);
        }
    }

    const beforeActive = before.restraint?.activeId || "";
    const afterActive = after.restraint?.activeId || "";
    if (beforeActive !== afterActive) {
        if (afterActive) {
            if (after.restraint?.activeEventId) uuids.push(after.restraint.activeEventId);
        } else if (beforeActive) {
            if (after.restraint?.disableEventId) uuids.push(after.restraint.disableEventId);
        }
    }

    return uuids;
}

/**
 * 比较前后快照并派发所有命中的 `SCA:PlayScript:trigger` 事件。
 */
export function reportPlayScriptItemChanges(item, beforeSnapshot, afterSnapshot, options = {}) {
    const uuids = diffPlayScriptItemSnapshots(beforeSnapshot, afterSnapshot);
    return uuids.map(uuid => emitPlayScriptTrigger(item, uuid, options));
}

function resolveSyncedWearer(data) {
    const P = currentPlayer();
    const targetNumber = data?.Item?.Target;
    if (!P || !Number.isInteger(targetNumber) || targetNumber !== P.MemberNumber) return null;
    if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) {
        const found = ChatRoomCharacter.find(entry => entry?.MemberNumber === targetNumber);
        if (found) {
            if (found !== P && typeof found.IsPlayer === "function" && !found.IsPlayer()) return null;
            return found;
        }
    }
    return P;
}

/**
 * 注册远端操作检测：其他玩家通过权限编辑穿戴者道具时，
 * 穿戴者客户端收到 ChatRoomSyncItem。仅在目标仍是 Player、物品指纹一致且
 * `Source !== Player.MemberNumber` 时 diff 派发一次；自己操作的回显直接跳过。
 */
export function setupPlayScriptBridgeHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    try {
        HookManager.hookFunction("ChatRoomSyncItem", 0, (args, next) => {
            const data = args?.[0];
            const target = resolveSyncedWearer(data);
            const group = typeof data?.Item?.Group === "string" ? data.Item.Group : "";
            const source = data?.Source;
            let beforeSnap = null;
            let fingerprint = "";
            let beforeHideIdentity = true;

            try {
                if (target && group) {
                    const oldItem = inventoryItem(target, group);
                    if (oldItem?.Asset?.Name === ASSET_NAME) {
                        beforeSnap = getPlayScriptItemSnapshot(oldItem.Property);
                        fingerprint = itemFingerprint(oldItem);
                        beforeHideIdentity = resolveHideIdentityBeforeSync(target, source);
                    }
                }
            } catch (error) {
                console.warn("[ShuangAssets] 读取同步前 PlayScript 状态失败", error);
            }

            const result = next(args);

            try {
                const P = currentPlayer();
                if (target && group && beforeSnap && P && Number.isInteger(source) && source !== P.MemberNumber) {
                    const newItem = inventoryItem(target, group);
                    if (newItem?.Asset?.Name === ASSET_NAME && itemFingerprint(newItem) === fingerprint) {
                        reportPlayScriptItemChanges(
                            newItem,
                            beforeSnap,
                            getPlayScriptItemSnapshot(newItem.Property),
                            { actorUid: source, hideIdentity: beforeHideIdentity },
                        );
                    }
                }
            } catch (error) {
                console.warn("[ShuangAssets] 处理远端 PlayScript UUID 事件失败", error);
            }
            return result;
        });
    } catch (error) {
        console.warn("[ShuangAssets] 注册 PlayScript 道具同步钩子失败", error);
    }
}
