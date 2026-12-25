/**
 * 自定义贴图「动作限制」与 PlayScript（BCPS）道具事件的可选桥接。
 *
 * 只在穿戴者 B 的客户端、确认主动方案发生有效变化后调用一次
 * PlayScript.ItemEvent(item, "mode", data)。没有安装 PlayScript 或调用失败时
 * 静默跳过，不影响原有拘束功能；不修改道具自定义属性，也不自行建立通信通道。
 */

import { t } from "../i18n/index.js";
import { ASSET_NAME } from "./constants.js";
import { sanitizeActiveRestraintState, sanitizeRestraintStates } from "./restraintRules.js";
import { characterDisplayName, withDisplayNames } from "./restraintNaming.js";

const PLAYSCRIPT_EVENT_KIND = "mode";
const RESTRAINT_MODULE_ID = "restraint";
const EYE_CODES = Object.freeze({ Open: "open", Closed: "closed" });
const MOUTH_CODES = Object.freeze({ Open: "open", Closed: "closed", Tongue: "tongue" });

function currentPlayer() {
    if (typeof Player !== "undefined" && Player) return Player;
    return typeof globalThis !== "undefined" ? globalThis.Player ?? null : null;
}

function itemGroupName(item) {
    const group = item?.Asset?.Group;
    return typeof group === "string" ? group : group?.Name;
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

/**
 * 用 PlayScript 的实物指纹字段判断远程同步前后的物品是不是同一件。
 * 注意指纹不含 active 状态；换 Craft / 换部位 / 换资产后不应当当作同一个物品。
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

/**
 * 提取当前启用的方案摘要，供前后比较与生成事件字段。
 * signature 覆盖状态全部有效字段（名称、姿势、眼部/口部设置）；
 * index 是 0-based，对外的 data.index 使用 1-based，停用时为 0。
 */
export function getRestraintModeSnapshot(property) {
    const states = withDisplayNames(sanitizeRestraintStates(property?.RestraintStates));
    const activeId = sanitizeActiveRestraintState(property?.ActiveRestraintState, states);
    const index = states.findIndex(single => single.id === activeId);
    const state = index >= 0 ? states[index] : null;
    return {
        id: state?.id ?? "",
        index: state ? index : -1,
        name: state?.name ?? "",
        blindLevel: state?.blindLevel ?? 0,
        gagLevel: state?.gagLevel ?? 0,
        eyeExpression: state?.eyeExpression ?? "",
        mouthExpression: state?.mouthExpression ?? "",
        signature: state ? JSON.stringify(state) : "",
    };
}

/**
 * 比较前后快照，返回 null（无有效变化）或一次 mode 事件描述。
 * op: enabled（无→有）/ switched（不同方案之间）/ updated（当前方案内容或名称变化）/ disabled（有→无）。
 */
export function diffRestraintModeSnapshots(before, after) {
    if (!before || !after) return null;
    const hadBefore = Boolean(before.signature);
    const hasAfter = Boolean(after.signature);
    if (!hadBefore && !hasAfter) return null;
    if (hadBefore && hasAfter && before.id === after.id && before.signature === after.signature) return null;

    if (hadBefore && !hasAfter) return { op: "disabled", previous: before, current: after };
    if (!hadBefore && hasAfter) return { op: "enabled", previous: before, current: after };
    if (before.id !== after.id) return { op: "switched", previous: before, current: after };
    return { op: "updated", previous: before, current: after };
}

const LEVEL_FIELDS = Object.freeze([
    { field: "blind", key: "blindLevel" },
    { field: "gag", key: "gagLevel" },
]);

/**
 * 有效失明/口部混淆等级发生变化的字段，用于 PlayScript 的 level 事件。
 * 停用或没有方案时快照等级为 0，因此启停也会产生 0↔N 的档位变化。
 */
export function diffRestraintLevels(before, after) {
    if (!before || !after) return [];
    const changes = [];
    for (const { field, key } of LEVEL_FIELDS) {
        const from = Number(before[key]) || 0;
        const to = Number(after[key]) || 0;
        if (from !== to) changes.push({ field, from, to });
    }
    return changes;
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

function resolveOperatorName(options) {
    const direct = typeof options?.operatorName === "string" ? options.operatorName.trim() : "";
    if (direct) return direct;
    if (options?.operator) return characterDisplayName(options.operator);
    return characterDisplayName(currentPlayer());
}

function describeRoomMember(memberNumber) {
    const P = currentPlayer();
    if (P && P.MemberNumber === memberNumber) return characterDisplayName(P);
    if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) {
        const found = ChatRoomCharacter.find(entry => entry?.MemberNumber === memberNumber);
        if (found) return characterDisplayName(found);
    }
    return Number.isInteger(memberNumber) && memberNumber > 0 ? `#${memberNumber}` : "";
}

/**
 * 在当前佩戴者（必须为 Player）上确认一件已生效的动作限制变化，并按 v3 协议
 * 调用一次 PlayScript.ItemEvent。返回 PlayScript 的同步结果或内部跳过原因。
 * 未安装 PlayScript、已不是当前佩戴物品、或前后无有效变化时不调用。
 */
export function reportRestraintModeChange(item, beforeSnapshot, afterSnapshot, options = {}) {
    const transition = diffRestraintModeSnapshots(beforeSnapshot, afterSnapshot);
    if (!transition) return { ok: false, why: "unchanged" };

    const ps = typeof globalThis !== "undefined" ? globalThis.PlayScript : null;
    if (!ps || typeof ps.ItemEvent !== "function") return { ok: false, why: "unavailable" };

    const liveItem = livePlayerItem(item);
    if (!liveItem) return { ok: false, why: "stale-item" };

    const current = transition.current;
    const previous = transition.previous;
    const hasActive = Boolean(current?.signature);
    const data = {
        moduleId: RESTRAINT_MODULE_ID,
        module: t("restraint.title"),
        stateId: hasActive ? current.id : "",
        name: hasActive ? current.name : t("restraint.play_script_disabled"),
        index: hasActive ? current.index + 1 : 0,
        operator: resolveOperatorName(options),
        op: transition.op,
        blind: hasActive ? current.blindLevel : 0,
        gag: hasActive ? current.gagLevel : 0,
        eyes: hasActive ? EYE_CODES[current.eyeExpression] || "" : "",
        mouth: hasActive ? MOUTH_CODES[current.mouthExpression] || "" : "",
    };
    // 保留旧字段 id，避免已经写好占位符的剧本失效；新剧本请优先使用 stateId。
    if (hasActive && current.id) data.id = current.id;
    if (previous?.signature && previous.name) data.previous = previous.name;

    let result;
    try {
        result = ps.ItemEvent(liveItem, PLAYSCRIPT_EVENT_KIND, data);
    } catch (error) {
        console.warn("[ShuangAssets] PlayScript.ItemEvent 调用失败", error);
        return { ok: false, why: "error" };
    }
    // 剧本也能单独监听「档位变化（level）」；模式事件照旧返回给调用方
    for (const change of diffRestraintLevels(beforeSnapshot, afterSnapshot)) {
        const levelData = {
            ...data,
            op: "level",
            field: change.field,
            value: change.to,
            from: change.from,
            to: change.to,
        };
        delete levelData.previous;
        try {
            ps.ItemEvent(liveItem, "level", levelData);
        } catch (error) {
            console.warn("[ShuangAssets] PlayScript.ItemEvent(level) 调用失败", error);
        }
    }
    return result;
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
 * 注册远端操作检测：其他玩家（A/C）通过权限编辑穿戴者 B 的道具时，
 * B 客户端收到 ChatRoomSyncItem。仅在 B 仍是 Player、物品指纹未变且主动方案
 * 确实发生变化时补报一次；B 自己操作的回显（Source === Player）不重复上报。
 */
export function setupPlayScriptBridgeHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    try {
        HookManager.hookFunction("ChatRoomSyncItem", 0, (args, next) => {
            const data = args?.[0];
            const target = resolveSyncedWearer(data);
            const group = typeof data?.Item?.Group === "string" ? data.Item.Group : "";
            const source = data?.Source;
            let beforeMode = null;
            let fingerprint = "";
            try {
                if (target && group) {
                    const oldItem = inventoryItem(target, group);
                    if (oldItem?.Asset?.Name === ASSET_NAME) {
                        beforeMode = getRestraintModeSnapshot(oldItem.Property);
                        fingerprint = itemFingerprint(oldItem);
                    }
                }
            } catch (error) {
                console.warn("[ShuangAssets] 读取同步前动作限制状态失败", error);
            }

            const result = next(args);

            try {
                const P = currentPlayer();
                if (target && group && beforeMode && P && Number.isInteger(source) && source !== P.MemberNumber) {
                    const newItem = inventoryItem(target, group);
                    if (newItem?.Asset?.Name === ASSET_NAME && itemFingerprint(newItem) === fingerprint) {
                        reportRestraintModeChange(
                            newItem,
                            beforeMode,
                            getRestraintModeSnapshot(newItem.Property),
                            { operatorName: describeRoomMember(source) },
                        );
                    }
                }
            } catch (error) {
                console.warn("[ShuangAssets] 处理远端动作限制 PlayScript 事件失败", error);
            }
            return result;
        });
    } catch (error) {
        console.warn("[ShuangAssets] 注册 PlayScript 道具同步钩子失败", error);
    }
}
