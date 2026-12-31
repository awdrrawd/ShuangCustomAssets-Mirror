/**
 * 自定义贴图道具 - 共享可变状态
 * 所有模块通过 state.xxx 访问和修改共享状态，确保同一引用
 */

import { barDrag, stepperPress } from "./constants.js";

export const state = {
    deleteMode: false,
    currentEditTexture: -1,
    tempTextureData: null,
    maskEditing: false, // 是否处于图层蒙版子页
    playScriptEventsEditing: false, // 是否处于图层剧本事件子页
    maskEditSource: null, // 当前变换字段调整的蒙版来源（image/custom/body；多来源时切换）
    maskPartSelecting: false, // 是否处于蒙版子页内的「身体部位」多选页
    maskAutoConvertPending: false, // 进入蒙版子页后等待图片就绪再自动切独立变换
    maskTextureGeometry: null, // 当前编辑图层最近一次渲染几何（蒙版覆盖层/独立变换用）
    returnToMaskAfterTrust: false, // 添加可信域名确认后是否返回蒙版子页
    currentListPage: 0,
    currentView: "list", // "list" | "hide" | "hideDetail" | "addDomainConfirm" | "tutorial" | "restraintList" | "restraintEdit" | "palette"
    // 调色板总览页
    palettePage: 0,
    originalPaletteSnapshot: null,
    _paletteInputsReady: false,
    // 动作限制（捆法）子页面
    restraintPage: 0,
    restraintEditIndex: -1,
    restraintDraft: null,
    restraintDraftAutoName: false,
    hideDetailCategory: 0, // 详细调整：当前分类索引
    hideDetailPage: 0,     // 详细调整：当前页码
    originalHideOverrides: null, // 进入详细调整前的逐组覆盖快照（取消/退出时还原）
    pendingDomainToAdd: null, // 待确认添加的域名
    tutorialPage: 0, // 教程当前页码（0-indexed）
    // 进入编辑前的原始贴图数据（用于「退出=取消编辑并返回列表」时还原）
    originalEditTexture: null,
    // 进入编辑前该图层在 item.Color 中的原始值（用于取消编辑时还原）
    originalEditLayerColor: undefined,

    // 图层优先级（OverridePriority）的临时值和原始值（用于取消编辑时还原）
    tempPriority: 50,
    originalOverridePriority: undefined,

    // === 编辑图层 - "移动"拖拽模式 ===
    freeTransform: false,
    transformGeometry: null,
    transformView: null,
    transformDragging: false,
    maskTransformDragging: false,
    isDragMode: false,     // 是否已开启拖拽模式（点击「移动」按钮切换）
    dragActive: false,     // 当前是否正在进行一次拖拽（鼠标/触摸按住且位于角色预览区域内）
    dragMove: null,
    isScaleDragMode: false,
    scaleDrag: null,

    // === CharacterRefresh 节流 ===
    _lastTextureRefresh: 0,       // 上次刷新时间戳
    _pendingTextureRefresh: false, // 是否有待刷新

    // === 顶部状态提示（导入/导出等结果） ===
    statusMessage: null,      // { text: string, color: string }
    statusMessageExpiry: 0,   // 时间戳，超过则不再显示

    // === 字段变更标记 ===
    _fieldsDirty: false,
    // 调色盘/编辑页颜色拖拽中：true 时颜色后处理走降采样快速预览，停手后自动补一次高清渲染
    _colorPreviewActive: false,

    // === 动作独立配置编辑（姿势 / 表情 / 眨眼 / 联动组合统一）===
    // null = 编辑全局配置；非 null = 当前编辑的 ActionSettings 键
    actionEditing: null,
    // 视角模式：false=全局视角（角色不换姿势，渲染全局配置），true=当前姿势视角（角色切到当前姿势预览）
    poseViewMode: false,
    // 上一帧的角色姿势键名，用于检测姿势变化并自动切换编辑目标
    lastPoseKey: null,
    // 动作页面状态：false=正常编辑, "select"=动作选择页, "special"=批量编辑页
    actionSwitchMode: false,
    // 预览姿势映射（仅修改 DrawPoseMapping，不影响 ActivePoseMapping，不同步服务器）
    previewPoseMapping: null,

    // === 动作多选 / 批量编辑 ===
    // 选中的动作原子列表（姿势名、Expression:<组>:<值>、Blink）
    actionSelectedList: [],
    // 生成的待编辑动作键列表（单个或联动组合）
    actionComboList: [],
    // 当前预览的组合索引
    actionComboIndex: 0,
    // 动作选择页当前视图：pose=原姿势分区页 / expression=表情配置页
    actionPageView: null,
    // 动作选择页表情配置页当前表情分组（eyes / eyebrows / mouth / blush / emoticon / expr:<组>）
    actionPageCategory: null,
    // 动作选择页当前值列表页码
    actionPagePage: 0,

    // === 鼠标/触摸按下状态（由 document 事件监听器维护） ===
    _pointerDown: false,
    _stepperListenerReady: false,
};

/** 重置动作编辑/选择状态（离开编辑/图层时调用，避免预览状态残留） */
export function resetActionState() {
    state.actionEditing = null;
    state.actionSwitchMode = false;
    state.actionSelectedList = [];
    state.actionComboList = [];
    state.actionComboIndex = 0;
    state.actionPageView = null;
    state.actionPageCategory = null;
    state.actionPagePage = 0;
}

/**
 * 重置"移动"拖拽模式状态（进入/退出编辑图层时调用，避免状态残留到下一次编辑）
 */
export function resetDragState() {
    state.freeTransform = false;
    state.transformGeometry = null;
    state.transformView = null;
    state.transformDragging = false;
    state.maskTransformDragging = false;
    state.isDragMode = false;
    state.dragActive = false;
    state.dragMove = null;
    state.isScaleDragMode = false;
    state.scaleDrag = null;
    barDrag.fieldId = null;
    stepperPress.fieldId = null;
}

/**
 * 显示一条临时状态提示（用于导入/导出结果）
 * @param {string} text
 * @param {string} [color]
 * @param {number} [durationMs]
 */
export function showStatus(text, color = "#4CAF50", durationMs = 5000) {
    state.statusMessage = { text, color };
    state.statusMessageExpiry = Date.now() + durationMs;
}
