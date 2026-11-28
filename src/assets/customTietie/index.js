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
    Layer: [{ Name: "Layer1", AllowColorize: false, HasImage: false }],
};

const translation = { CN: TIETIE_ASSET_NAME, EN: "Custom Cuddle", TW: TIETIE_ASSET_NAME };

function isTietieFocus() {
    return typeof DialogFocusItem !== "undefined" && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME;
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
    // 临时排查入口：控制台执行 SCA_TietieDebug()
    globalThis.SCA_TietieDebug = debugTietieRoom;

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

    // 摘掉道具即视为退出：移除前清掉快照，重新放上的新道具不会带着旧组回来
    HookManager.hookFunction("InventoryRemove", 0, (args, next) => {
        const [C, group] = args;
        if (group === TIETIE_GROUP && C) {
            const item = InventoryGet(C, group);
            if (item?.Asset?.Name === TIETIE_ASSET_NAME && item.Property) {
                noteTietieRemoved(C, item);
                delete item.Property[TIETIE_PROPERTY_KEY];
            }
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
        if (Array.isArray(obj.Layer)) for (const layer of obj.Layer) layer.HasImage = false;
        if (obj.Wear === undefined) obj.Wear = true;
        if (obj.Enable === undefined) obj.Enable = true;
        if (typeof CraftingAssetsPopulate === "function") CraftingAssets = CraftingAssetsPopulate();
    });
}

/** 道具名（供单元测试/调试使用） */
export const tietieAssetName = TIETIE_ASSET_NAME;
export const tietieLabel = () => t("customTietie.title");
