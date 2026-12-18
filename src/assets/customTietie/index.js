/**
 * 《自定义贴贴》道具注册（P1：组建立/加入/退出 + 属性同步）
 * 渲染（画框重叠/顺序）在 P2 接入，见 doc/custom-tietie-design.md。
 */
import { AssetManager } from "@sugarch/bc-asset-manager";
import { HookManager } from "@sugarch/bc-mod-hook-manager";
import { t } from "../../i18n/index.js";
import { TIETIE_ASSET_NAME, TIETIE_GROUP, TIETIE_PROPERTY_KEY } from "./constants.js";
import { noteTietieRemoved } from "./group.js";
import { openTietieDialog, drawTietieDialog, clickTietieDialog, resetTietieUi, handleTietieExitButton, tietieFocusMemberId } from "./dialog.js";
import { setupTietieRender, drawTietiePreview, refreshTietiePreviewActive, setTietiePreviewActive, debugTietieRoom } from "./render.js";
import { setupTietieInteraction, consumeTietieDragClick, cancelTietieInteraction } from "./interaction.js";
import { setupTietieNet } from "./net.js";
import { setupTietieLeash, syncTietieLeash, debugTietieLeash } from "./leash.js";
import { isRealTietieOwner, shouldCleanTietieRemoval } from "./removal.mjs";

/**
 * 道具预览图：assets/SCA_tietie_logo.png 由 rollup 原样复制到 dist 根目录。
 * 相对 import.meta.url 解析，开发服（localhost:8080）与线上/CDN 都指向同一站点，
 * 不依赖写死的 CDN 域名，也不再借用插件 logo。
 */
const PREVIEW_IMAGE_URL = new URL("../SCA_tietie_logo.png", import.meta.url).href;

const asset = {
    Name: TIETIE_ASSET_NAME,
    Random: false,
    // 纯标记：无图层、无贴图；Left/Top 只在将来加图层时有意义
    Left: 0,
    Top: 0,
    ParentGroup: {},
    Priority: 50,
    PoseMapping: {},
    DynamicGroupName: TIETIE_GROUP,
    AllowColorize: false,
    Extended: true,
    // 让 ItemPropertiesCompress 能通过 Archetype 找到 NoArch baseline，
    // 否则 SCTGroup 在 ServerPlayerAppearanceSync 时会被压缩掉，重登即丢组。
    Archetype: "noarch",
    AllowLock: false,
    AllowTighten: false,
    DrawLocks: false,
    // 让 BC 原生 leash 协议能识别贴贴：带队者换房时 ChatRoomPingLeashedPlayers
    // 会给 ChatRoomLeashList 里的成员发 Leash beep，对方客户端会自动加入新房间。
    Effect: ["Leash"],
    Layer: [{ Name: "Layer1", AllowColorize: false, HasImage: false }],
};

const translation = { CN: TIETIE_ASSET_NAME, EN: "Custom Cuddle", TW: TIETIE_ASSET_NAME };

function isTietieFocus() {
    return typeof DialogFocusItem !== "undefined" && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME;
}

function isTietieItem(item) {
    return item?.Asset?.Name === TIETIE_ASSET_NAME && item.Asset.Group?.Name === TIETIE_GROUP;
}

/**
 * 贴贴只是位置标记，不是拘束。玩家被拘束（CanInteract() === false）时，
 * BC 会把「移除」换成「挣扎」，并按“非 Block 目标”再扣 4 点；手臂/手/口塞
 * 还会继续叠加，挑战值很容易超过 6，普通挣扎永远出不来。ECHO 的贴贴是
 * 登录时由 CustomValidate 自动剔除的临时道具，不依赖这个按钮；我们的贴贴
 * 需要保留组快照，所以改为在拘束状态下直接取下，避免玩家被标记道具困住。
 */
function canDirectRemoveTietie(C, item) {
    return !!C?.IsPlayer?.()
        && isTietieItem(item)
        && !InventoryItemHasEffect(item, "Lock", true);
}

const extended = {
    Archetype: "noarch",
    DrawImages: false,
    ChangeWhenLocked: false,
    // BC 的 Crafting 校验按 baseline 的键类型判断，string 类型保证快照字符串不被丢弃
    BaselineProperty: { [TIETIE_PROPERTY_KEY]: "" },
    ScriptHooks: {
        Load: (_data, originalFunction) => {
            originalFunction();
            if (isTietieFocus()) {
                openTietieDialog(DialogFocusItem);
                refreshTietiePreviewActive(DialogFocusItem);
            }
        },
        Draw: (_data, originalFunction) => {
            // 先补画组内其他成员（在原生预览标题/面板之下），再走原生 UI
            if (isTietieFocus()) drawTietiePreview(DialogFocusItem, tietieFocusMemberId());
            originalFunction();
            if (isTietieFocus()) drawTietieDialog(DialogFocusItem);
        },
        Click: (_data, originalFunction) => {
            // 拖动选框/角点结束后的那次点击不应再命中面板或退出按钮
            if (isTietieFocus() && consumeTietieDragClick()) return;
            // 子页面先把右上角退出改成「返回上一级」；组页/首页交给 originalFunction()
            // 走 NoArch.Click 的 DialogLeaveFocusItem，否则整个道具对话框关不掉。
            if (isTietieFocus() && handleTietieExitButton()) return;
            originalFunction();
            if (isTietieFocus()) clickTietieDialog(DialogFocusItem);
        },
        Exit: () => {
            cancelTietieInteraction();
            resetTietieUi();
            setTietiePreviewActive(false);
        },
    },
};

export default function register() {
    AssetManager.addAssetWithConfig(TIETIE_GROUP, asset, { translation, extended, noMirror: true });
    setupTietieRender(HookManager);
    setupTietieInteraction(HookManager);
    setupTietieNet(HookManager);
    setupTietieLeash(HookManager);
    // 临时排查入口：控制台执行 SCA_TietieDebug() / SCA_TietieLeashDebug()
    globalThis.SCA_TietieDebug = debugTietieRoom;
    globalThis.SCA_TietieLeashDebug = debugTietieLeash;

    // BC R135 会自动给带 Leash 效果的资产补 AllowEffect += "IsLeashed"（见 AssetAdd），
    // 于是贴贴道具会被 CharacterRefreshLeash 当成 dynamicLeash：往 Property.Effect
    // 写 IsLeashed/空数组并主动触发 ChatRoomCharacterUpdate，干扰贴贴自身的快照同步。
    // 贴贴带队只需要 Asset.Effect 含 Leash（ChatRoomCanBeLeashedBy 与 beep 路径都不依赖
    // AllowEffect 的 IsLeashed），这里在资产加载后摘掉 R135 自动补的那一项，并清掉旧属性。
    if (typeof ItemPropertiesValidate === "function") {
        HookManager.hookFunction("ItemPropertiesValidate", 1, (args, next) => {
            const [properties, asset] = args;
            if (asset?.Name === TIETIE_ASSET_NAME && properties && typeof properties === "object"
                && Array.isArray(properties.Effect) && properties.Effect.includes("IsLeashed")) {
                const cleaned = { ...properties };
                const effects = cleaned.Effect.filter(effect => effect !== "IsLeashed");
                if (effects.length) cleaned.Effect = effects;
                else delete cleaned.Effect;
                args[0] = cleaned;
            }
            return next(args);
        });
    }

    // 贴贴对话框打开时，屏蔽角色预览区域（面板/退出按钮/左侧菜单之外）的点击。
    // 否则点到胸口等部位会命中外观界面的部位热区，直接退出贴贴设置。
    HookManager.hookFunction("CommonClick", 1000, (args, next) => {
        if (DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
            && Number.isFinite(MouseX) && Number.isFinite(MouseY)
            && MouseX > 120 && MouseX < 1100) {
            return;
        }
        return next(args);
    });

    // 摘掉道具即视为退出：移除前清掉快照，重新放上的新道具不会带着旧组回来。
    // 只处理真实玩家/在线角色：BC 的 ValidationGetPrerequisiteBlockingGroups 会把真实角色
    // Appearance 里的同一批道具引用套到临时 SIMPLE 验证角色上反复 InventoryRemove，
    // 例如穿戴带 Prerequisite 的贞操带/内裤时会遍历移除每个部位（含 ItemMisc），
    // 若不跳过临时角色就会把真实贴贴道具对象上的 SCTGroup 删掉，导致贴贴组立刻解散。
    HookManager.hookFunction("InventoryRemove", 0, (args, next) => {
        const [C, group] = args;
        if (shouldCleanTietieRemoval(C, group)) {
            const item = InventoryGet(C, TIETIE_GROUP);
            if (item?.Asset?.Name === TIETIE_ASSET_NAME && item.Property) {
                noteTietieRemoved(C, item);
                delete item.Property[TIETIE_PROPERTY_KEY];
            }
        }
        const ret = next(args);
        if (isRealTietieOwner(C)) {
            try { syncTietieLeash(); } catch { /* 不在房间/未就绪 */ }
        }
        return ret;
    });

    // 被拘束时原生菜单只有「挣扎」：把贴贴的 Struggle 换成「移除」。
    HookManager.hookFunction("DialogMenuButtonBuild", 0, (args, next) => {
        const ret = next(args);
        const [C] = args;
        // 只处理普通物品菜单；上锁/制作/权限等模式有自己的按钮表。
        const mode = typeof DialogMenuMode === "string" ? DialogMenuMode : "";
        if (mode && mode !== "items") return ret;
        const item = C?.FocusGroup ? InventoryGet(C, C.FocusGroup.Name) : null;
        if (!C?.CanInteract?.() && canDirectRemoveTietie(C, item)
            && !DialogMenuButton.includes("Remove")) {
            DialogMenuButton = DialogMenuButton.filter(button => button !== "Struggle");
            DialogMenuButton.push("Remove");
        }
        return ret;
    });

    // 点击「移除」时 BC 会进入挣扎小游戏；贴贴直接取下，不走难度判定。
    HookManager.hookFunction("DialogStruggleStart", 0, (args, next) => {
        const [C, action, PrevItem, NextItem] = args;
        if (NextItem == null && !C?.CanInteract?.() && canDirectRemoveTietie(C, PrevItem)) {
            const removed = InventoryRemove(C, TIETIE_GROUP, false);
            if (removed?.length) {
                CharacterRefresh(C, true, true);
                try { ChatRoomPublishAction(C, action, PrevItem, null); } catch { /* 单人模式 */ }
                DialogChangeMode("items");
            }
            return;
        }
        return next(args);
    });

    const preview = `Assets/Female3DCG/${TIETIE_GROUP}/Preview/${TIETIE_ASSET_NAME}.png`;
    AssetManager.addImageMapping({ [preview]: PREVIEW_IMAGE_URL });

    AssetManager.afterLoad(() => {
        const obj = AssetGet("Female3DCG", TIETIE_GROUP, TIETIE_ASSET_NAME);
        if (!obj) return;
        // 纯标记不应阻挡其它部位，也不参与上锁/松紧
        obj.Block = [];
        obj.AllowLock = false;
        obj.AllowTighten = false;
        if (Array.isArray(obj.AllowEffect)) {
            const autoIsLeashed = obj.AllowEffect.indexOf("IsLeashed");
            if (autoIsLeashed >= 0) obj.AllowEffect.splice(autoIsLeashed, 1);
        }
        if (Array.isArray(obj.Layer)) for (const layer of obj.Layer) layer.HasImage = false;
        if (obj.Wear === undefined) obj.Wear = true;
        if (obj.Enable === undefined) obj.Enable = true;
        if (typeof CraftingAssetsPopulate === "function") CraftingAssets = CraftingAssetsPopulate();
    });
}

/** 道具名（供单元测试/调试使用） */
export const tietieAssetName = TIETIE_ASSET_NAME;
export const tietieLabel = () => t("customTietie.title");
