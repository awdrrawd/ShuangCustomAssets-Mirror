import { messages } from "../i18n/messages.js";
import { t } from "../i18n/index.js";
import { sanitizeTexturePreservingUnknown, sanitizePlayScriptEventId } from "./textureValidation.js";
import { compactActionSettings } from "../lib/actionCompaction.mjs";
/**
 * 自定义贴图道具 - 游戏多图层版本
 * 每个贴图对应一个游戏图层
 *
 * 主模块：道具定义 + extended hooks + register
 * 各子模块按职责拆分到同目录下的独立文件中
 */

import {
    ASSET_NAME, LAYER_NAMES,
    ALL_ITEM_GROUPS, ALL_HIDEABLE_GROUPS,
    DEFAULT_PROPS, HIDE_CATEGORIES,
    BADGE_ICON_URL, assetStrings, migrateScaleField,
    RESTRAINT_EFFECT_NAMES
} from "./constants.js";
import { state, resetDragState, resetActionState } from "./state.js";
import { updateHideArray, sanitizeHideOverrides } from "./hideArray.js";
import { syncItemToServer, recordItemBaseline } from "./serverSync.js";
import {
    drawTextureEditPanel, handleTextureEditClick,
    unregisterPoseHook, cancelColorPreviewTimers, createEditPanelDomInputs, positionEditPanelInputs, removeEditPanelInputs
} from "./editPanel.js";
import {
    drawAddDomainConfirm, handleAddDomainConfirmClick,
    drawHideSettings, handleHideSettingsClick,
    drawTextureListMain, handleTextureListClick, returnToListFromSubview, handlePlayerBlockClick
} from "./listView.js";
import { drawTutorial, handleTutorialClick } from "./tutorial.js";
import { drawHideDetail, handleHideDetailClick } from "./hideDetail.js";
import {
    drawRestraintList, handleRestraintListClick,
    drawRestraintEditor, handleRestraintEditorClick
} from "./restraintPanel.js";
import {
    drawPaletteOverview, handlePaletteOverviewClick,
    createPaletteDomInputs, positionPaletteDomInputs, removePaletteDomInputs
} from "./palettePanel.js";
import { normalizeRestraintProperty, resolveRestraintItem, applyRestraintActivePose, applyRestraintFacialEffects } from "./restraintRules.js";
import { sanitizeIconLayer } from "./customIcon.js";
import { renderTexture } from "./render.js";
import { getLiveTextureItem } from "./textureFocus.js";


// 为 main.js 向后兼容重新导出
export { setupLoginBadge } from "./loginBadge.js";
export { setupDialogHooks } from "./dialogHooks.js";

// 只有编辑图层 / 调色板总览处于打开状态时才需要每帧同步 DOM 输入框；
// 切走时补一次隐藏（移出画布），之后列表/隐藏/动作限制页不再做无谓的定位与查询
let editInputsShown = false;
let paletteInputsShown = false;

/**
 * 检查道具是否被锁且当前玩家无权解锁
 * noarch archetype 的 ChangeWhenLocked 不会自动生效，需手动检查
 */
function isItemLockedForPlayer(item) {
    if (!item?.Property?.LockedBy) return false;
    const C = CharacterGetCurrent();
    if (!C) return false;
    return !DialogCanUnlock(C, item);
}

/**
 * 道具定义
 * 参考 echo 玩偶设计：注册到 ItemMisc + ItemHandheld，所有部位可用
 * @type {CustomAssetDefinition}
 */
const asset = {
    Name: ASSET_NAME,
    Random: false,
    Left: 125,
    Top: 225,
    ParentGroup: {},
    Priority: 50,
    PoseMapping: {},
    DynamicGroupName: "ItemMisc",
    AllowColorize: true,
    Extended: true,
    AllowLock: true,       // 允许上锁
    AllowTighten: true,    // 允许调节松紧度
    // 允许通过 Effect 施加失明/混淆等级与拘束效果（Block / BlockWardrobe / Freeze / Slow）
    AllowEffect: [...RESTRAINT_EFFECT_NAMES],
    // 即使被自身方案的 Block 效果禁用手部，也仍可从道具菜单进入 SCA 面板解除或调整方案；
    // 只放开该道具自身的扩展界面入口，移除/解锁/挣扎与衣柜/互动仍走 BC 原生限制。
    AlwaysInteract: true,
    DrawLocks: false,      // 不自动添加 Lock 图层（避免干扰多层贴图结构）
    Difficulty: 2,         // 基础松紧度
    Layer: LAYER_NAMES.map(name => ({ Name: name, AllowColorize: true }))
};

const translation = {
    CN: messages.CN["asset.custom_texture"],
    EN: messages.EN["asset.custom_texture"]
};

const layerNames = {
    CN: Object.fromEntries(LAYER_NAMES.map((name, i) => [name, `图层${i + 1}`])),
    EN: Object.fromEntries(LAYER_NAMES.map(name => [name, name]))
};

/**
 * 扩展配置
 */
const extended = {
    Archetype: "noarch",
    DrawImages: false,
    ChangeWhenLocked: false, // 上锁后禁止切换配置（标准束缚道具行为）
    // 声明自定义属性的字段及默认值类型
    // BC 的 Crafting 系统会根据 baselineProperty 的键来决定保存哪些属性
    //
    // 注意：这里刻意不把 Hide 列进来。BC 核心的 ValidationSanitizeProperties() 每次解析外观
    // 差异时都会用这份 BaselineProperty 去检查 item.Property 是否缺栏位，只要少一个就会印出
    // "Initializing one or more missing extended item properties from ..." 的警告（Push=false，
    // 只在本地补一次，不会写回服务器）。而 hideArray.js 的 updateHideArray 是刻意在没有任何
    // 分类需要隐藏时 delete item.Property.Hide（省流量，不送一个空数组上服务器）--如果这里把
    // Hide 也列进 BaselineProperty，就会变成：validation 侦测到 Hide 缺栏位 -> 本地补回 []
    // -> 下一次 updateHideArray 又把它删掉 -> 下一次 validation 又侦测到缺栏位……无限反复触发
    // 同一句核心警告。Hide 本身有 BC 原生的 ValidationSanitizeAllowedPropertyArray /
    // ValidationSanitizeStringArray 负责校验，不需要也不应该被这份 BaselineProperty 强制要求
    // 「必须存在」。
    AllowEffect: [...RESTRAINT_EFFECT_NAMES],
    BaselineProperty: {
        Textures: [],          // 贴图数组
        IconLayer: -1,         // 自定义道具图标图层索引（-1 = 默认图标）
        HideEmoticon: false,   // 隐藏表情图标
        HideCosplay: false,    // 隐藏 cosplay 部位
        HideFacial: false,     // 隐藏五官
        HideHead: false,       // 隐藏头部
        HideBodyUpper: false,  // 隐藏上半身
        HideBodyLower: false,  // 隐藏下半身
        HideClothing: false,   // 隐藏服饰
        HideItems: false,      // 隐藏拘束道具
        HideOnlyWhenReady: true, // 贴图全部就绪时才隐藏部位，异常时保留原服装（默认开启）
        HideOverrides: {}, // 逐组覆盖：{ 组名: true=隐藏, false=显示 }
        // 动作限制（捆法）及派生给 BC 的原生姿势/效果字段
        RestraintStates: [],
        ActiveRestraintState: "",
        RestraintDisableEventId: "",
        MuteBroadcast: false,
        SetPose: [],
        AllowActivePose: [],
        Effect: [],
        // 兼容字段：保留 HideBody 让老自制道具(v5)的 ItemProperty 能通过 CraftingValidate，
        // 避免 Textures 被连带丢弃。详见 DEFAULT_PROPS 中同样位置的注释。
        HideBody: false
    },
    ScriptHooks: {
        Load: (data, originalFunction) => {
            originalFunction();
            const focusItem = getLiveTextureItem(DialogFocusItem);
            if (!focusItem) return;
            const { C: restraintC, item } = resolveRestraintItem(focusItem);

            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            if (!item.Property.Textures) item.Property.Textures = [];
            item.Property.IconLayer = sanitizeIconLayer(item.Property.IconLayer);
            item.Property.MuteBroadcast = item.Property.MuteBroadcast === true;
            item.Property.RestraintDisableEventId = sanitizePlayScriptEventId(item.Property.RestraintDisableEventId);
            // 兼容旧数据：v5 及以前用单一 HideBody 开关，v6 拆为 头部/上半身/下半身 三个
            // 旧 HideBody=true 时，三个新分类全部置 true（等价于原来的「隐藏整个身体」），然后删除旧字段
            if (item.Property.HideBody === true) {
                item.Property.HideHead = true;
                item.Property.HideBodyUpper = true;
                item.Property.HideBodyLower = true;
                item.Property.HideBody = false;
            }
            // 兼容旧数据：补齐分类开关字段
            for (const cat of HIDE_CATEGORIES) {
                if (item.Property[cat.key] === undefined) item.Property[cat.key] = false;
            }
            // 旧道具没有该字段时按默认开启处理；玩家显式关闭的 false 保留
            if (typeof item.Property.HideOnlyWhenReady !== "boolean") item.Property.HideOnlyWhenReady = true;
            item.Property.HideOverrides = sanitizeHideOverrides(item.Property.HideOverrides);
            // 根据开关刷新 Hide 数组，确保生效
            updateHideArray(item);
            // 动作限制：清洗捆法列表并把当前捆法同步到原生 AllowActivePose / Effect
            const activeRestraint = normalizeRestraintProperty(item.Property);
            if (activeRestraint && restraintC) {
                // 打开道具时立即应用已启用的捆法（姿势限制与眼口效果）
                try {
                    if (typeof CharacterRefresh === "function") CharacterRefresh(restraintC, false, false);
                    applyRestraintActivePose(restraintC, activeRestraint);
                    applyRestraintFacialEffects(restraintC, activeRestraint);
                } catch (error) {
                    console.warn("[ShuangAssets] 打开道具时应用动作限制失败", error);
                }
            }

            // 兼容旧数据：v6 及以前贴图用单一 Scale 字段，v7 拆分为 ScaleX/ScaleY（默认等比锁定，行为不变）
            item.Property.Textures = item.Property.Textures.map(texture => {
                try {
                    if (texture == null) return null;
                    const cleaned = sanitizeTexturePreservingUnknown(texture);
                    cleaned.ActionSettings = compactActionSettings(cleaned);
                    return cleaned;
                } catch { return null; }
            });

            state.deleteMode = false;
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.maskEditing = false;
            state.maskPartSelecting = false;
            state.maskAutoConvertPending = false;
            state.maskTextureGeometry = null;
            state.returnToMaskAfterTrust = false;
            state.playScriptEventsEditing = false;
            state.originalEditTexture = null;
            state.originalEditLayerColor = undefined;
            cancelColorPreviewTimers();
            state.originalOverridePriority = undefined;
            state.currentListPage = 0;
            state.currentView = "list";
            state.restraintPage = 0;
            state.restraintEditIndex = -1;
            state.restraintDraft = null;
            state.restraintDraftAutoName = false;
            state.palettePage = 0;
            state.originalPaletteSnapshot = null;
            state.hideDetailCategory = 0;
            state.hideDetailPage = 0;
            state.originalHideOverrides = null;
            state._pendingTextureRefresh = false;
            resetActionState();
            resetDragState();
            // 记录配置基线：让后续配置变化有对比依据（供 syncItemToServer 检测并广播编辑动作）
            recordItemBaseline(item);
        },

        Draw: (data, originalFunction) => {
            originalFunction();
            const item = getLiveTextureItem(DialogFocusItem);
            if (!item) return;

            // 仅当编辑图层/调色板视图打开或刚从该视图退出时同步 DOM 输入框；
            // 退出时补跑一次 position 把输入框移到画布外，之后不再每帧查询/写样式
            const locked = isItemLockedForPlayer(item);
            const editingLayer = state.currentEditTexture >= 0;
            if (editingLayer || editInputsShown) {
                createEditPanelDomInputs();
                positionEditPanelInputs();
                editInputsShown = editingLayer;
            }
            const paletteView = state.currentView === "palette" && state.currentEditTexture < 0;
            if (paletteView || paletteInputsShown) {
                createPaletteDomInputs();
                positionPaletteDomInputs(item, locked);
                paletteInputsShown = paletteView;
            }

            if (state.currentView === "addDomainConfirm") {
                drawAddDomainConfirm();
            } else if (state.currentView === "tutorial") {
                drawTutorial();
            } else if (state.currentEditTexture >= 0) {
                drawTextureEditPanel(item, state.currentEditTexture, data);
            } else if (state.currentView === "hide") {
                drawHideSettings(item);
            } else if (state.currentView === "hideDetail") {
                drawHideDetail(item);
            } else if (state.currentView === "restraintList") {
                drawRestraintList(item);
            } else if (state.currentView === "restraintEdit") {
                drawRestraintEditor(item);
            } else if (state.currentView === "palette") {
                drawPaletteOverview(item, isItemLockedForPlayer(item));
            } else {
                drawTextureListMain(item, data, isItemLockedForPlayer(item));
            }

            // 锁状态指示器：道具被锁且当前玩家无权解锁时，在顶部显示红色提示
            if (isItemLockedForPlayer(item)) {
                DrawText(t("customTexture.locked"), 1500, 95, "#FF4444", "Black");
            }

            // 前往设置按钮（1775,25）：基础 Draw 会在此画权限模式图标（且带反灰效果），
            // 本插件把它重定向为「前往插件偏好设置」，所以在其上重绘一个正常白底、不反灰的按钮，
            // 并把悬停提示改为「前往设置」（点击逻辑见 Click 钩子顶部对该坐标的拦截）
            DrawButton(1775, 25, 90, 90, "", "White", "Icons/DialogPermissionMode.png",
                t("customTexture.go_to_settings"));
        },

        Click: (data, originalFunction) => {
            let item = getLiveTextureItem(DialogFocusItem);
            if (item?.Asset?.Name === ASSET_NAME && handlePlayerBlockClick()) return;

            // 权限模式图标（Icons/DialogPermissionMode.png，坐标 1775,25,90,90，
            // 由扩展道具基础 Draw 统一绘制，见 TypedItem.js 的 TypedItemDraw/TypedItemClick）：
            // 本插件把它改为直接前往插件自身的偏好设置，而不是切换权限模式；
            // 必须在 originalFunction() 之前判断并 return，否则默认行为会先被触发
            if (item?.Asset?.Name === ASSET_NAME && MouseIn(1775, 25, 90, 90)) {
                // 先完整退出本道具的编辑状态和整个物品对话框，避免残留贴图网址/数值输入框等 DOM 元素
                // 以及仍处于 focus 状态的道具，导致跳转后的偏好设置界面显示错乱。
                returnToListFromSubview();
                if (typeof DialogLeave === "function") {
                    DialogLeave();
                }
                PreferenceSubscreenExtensionsOpen("ShuangCustomAssets");
                return;
            }

            originalFunction();
            item = getLiveTextureItem(item);
            if (!item) return;

            // 锁权限检查：道具被锁且当前玩家无权解锁时，阻止所有自定义操作
            // noarch archetype 不会自动检查 ChangeWhenLocked，需在此手动拦截
            // 例外：允许翻页浏览（列表页翻页按钮 1885,810,90,90）
            const isLocked = isItemLockedForPlayer(item);
            const isPaginationClick = state.currentView === "list"
                && state.currentEditTexture < 0
                && MouseIn(1885, 810, 90, 90);
            if (isLocked && !isPaginationClick) {
                DialogExtendedMessage = t("customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf");
                return;
            }

            if (state.currentView === "addDomainConfirm") {
                handleAddDomainConfirmClick(item, data);
            } else if (state.currentView === "tutorial") {
                handleTutorialClick();
            } else if (state.currentEditTexture >= 0) {
                handleTextureEditClick(item, state.currentEditTexture, data);
            } else if (state.currentView === "hide") {
                handleHideSettingsClick(item);
            } else if (state.currentView === "hideDetail") {
                handleHideDetailClick(item);
            } else if (state.currentView === "restraintList") {
                handleRestraintListClick(item);
            } else if (state.currentView === "restraintEdit") {
                handleRestraintEditorClick(item);
            } else if (state.currentView === "palette") {
                handlePaletteOverviewClick(item);
            } else {
                handleTextureListClick(item, data);
            }
        },

        Exit: (data) => {
            returnToListFromSubview();
            state.deleteMode = false;
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.maskEditing = false;
            state.maskPartSelecting = false;
            state.maskAutoConvertPending = false;
            state.maskTextureGeometry = null;
            state.returnToMaskAfterTrust = false;
            state.playScriptEventsEditing = false;
            state.originalEditTexture = null;
            state.originalEditLayerColor = undefined;
            cancelColorPreviewTimers();
            state.originalOverridePriority = undefined;
            state.currentListPage = 0;
            state.currentView = "list";
            state.restraintPage = 0;
            state.restraintEditIndex = -1;
            state.restraintDraft = null;
            state.restraintDraftAutoName = false;
            state.palettePage = 0;
            state.originalPaletteSnapshot = null;
            state.hideDetailCategory = 0;
            state.hideDetailPage = 0;
            state.originalHideOverrides = null;
            state.tutorialPage = 0;
            state.poseViewMode = false;
            resetActionState();
            resetDragState();
            unregisterPoseHook();
            removeEditPanelInputs();
            removePaletteDomInputs();
            editInputsShown = false;
            paletteInputsShown = false;
        },

        // 绘制每个图层
        AfterDraw: (data, originalFunction, drawData) => {
            renderTexture(data, originalFunction, drawData);
        }
    }
};

export default function register(AssetManager) {
    // 注册到所有物品部位组，让玩家可以在任何部位使用
    // 注意：ALL_ITEM_GROUPS 已经显式包含了 ItemTorso 与 ItemTorso2 两者，
    // 而 SDK 默认会把这两个组互相镜像注册（ItemTorso <-> ItemTorso2）。
    // 若不关闭镜像，注册 ItemTorso 时会自动带出 ItemTorso2，随后再显式注册
    // ItemTorso2 时就会撞上刚才镜像出来的同名道具，触发
    // "[AssetManager] Asset {ItemTorso2:...} already existed!" 警告。
    // 这里两个组都已经在列表里手动列出，因此不需要 SDK 的自动镜像，关闭即可。
    AssetManager.addAssetWithConfig(ALL_ITEM_GROUPS, asset, {
        layerNames,
        extended,
        translation,
        assetStrings,
        noMirror: true
    });

    // 将道具预览图标映射到远程图片
    // BC 默认从 Assets/Female3DCG/<Group>/Preview/<AssetName>.png 加载图标
    // 由于道具注册到所有 ItemXxx 组，需要为每个组添加映射
    const previewMappings = {};
    for (const group of ALL_ITEM_GROUPS) {
        previewMappings[`Assets/Female3DCG/${group}/Preview/${asset.Name}.png`] = BADGE_ICON_URL;
    }
    AssetManager.addImageMapping(previewMappings);

    // 在资源加载完成后，手动设置 AllowHide 和制作系统属性
    // BC 的 Validation 会检查 Property.Hide 中的组名是否在 Asset.AllowHide 中
    // SDK 的 addAssetWithConfig 不会传递 AllowHide，需要手动设置
    // 同时需要设置 Wear/Enable 并重建 CraftingAssets，否则自制道具会丢失
    const allAllowHide = ALL_HIDEABLE_GROUPS;
    AssetManager.afterLoad(() => {
        for (const group of ALL_ITEM_GROUPS) {
            const assetObj = AssetGet("Female3DCG", group, asset.Name);
            if (assetObj) {
                assetObj.AllowHide = allAllowHide;
                // 每层贴图都是靠 AfterDraw(renderTexture) 手动画上去的，图层本身没有对应的
                // 服务器 PNG（Assets/Female3DCG/<Group>/自定义贴图_LayerN.png）。BC 绘制角色时
                // 会为每个 HasImage 的图层请求该 PNG -> 全部 404（控制台刷屏）。把每层的 HasImage
                // 关掉，BC 就不再请求底图，但 AfterDraw 钩子仍照常逐层触发（两者独立），贴图正常渲染。
                // 这比映射一张 1x1 透明 PNG 更干净：直接消灭请求，而不是让请求成功返回空图。
                if (Array.isArray(assetObj.Layer)) {
                    for (const layer of assetObj.Layer) layer.HasImage = false;
                }
                // 自定义贴图不应 block 任何其他部位（不阻止其他道具装备/使用）
                assetObj.Block = [];
                // 允许上锁和松紧度（SDK 可能不透传，在此确保）
                assetObj.AllowLock = true;
                assetObj.AllowTighten = true;
                // SDK 的 addAssetWithConfig 不传递 AllowEffect；不补上的话
                // ItemPropertiesValidate 会按空 AllowEffect 把失明/混淆/拘束 Effect 丢掉
                assetObj.AllowEffect = Array.from(new Set([
                    ...(Array.isArray(assetObj.AllowEffect) ? assetObj.AllowEffect : []),
                    ...RESTRAINT_EFFECT_NAMES,
                ]));
                assetObj.AlwaysInteract = true;
                // 确保道具可用于制作系统（CraftingAssetsPopulate 会过滤 Wear/Enable）
                if (assetObj.Wear === undefined) assetObj.Wear = true;
                if (assetObj.Enable === undefined) assetObj.Enable = true;
            }
        }
        // 重新构建 CraftingAssets，确保自定义道具被包含
        // CraftingAssetsPopulate 在 AssetLoadAll 结束时调用，可能在自定义道具注册之前
        if (typeof CraftingAssetsPopulate === "function") {
            CraftingAssets = CraftingAssetsPopulate();
        }
    });
}
