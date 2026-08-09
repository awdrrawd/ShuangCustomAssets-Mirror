# ShuangCustomAssets - AI Agent 规则

## 核心规则

### 1. 每次对话必须读取本文件
- 每次新对话开始时，**必须先读取** `AGENT.MD` 文件以获取最新规则。
- 如果文件不存在，则自动创建并写入默认规则。

### 2. 修改记录规则
- 每次对项目代码进行修改后，**必须将修改内容摘要追加到本文件末尾**。
- 摘要格式：`[YYYY-MM-DD HH:MM] <修改描述> - <涉及文件>`
- 保持修改记录简洁，一行一条。

### 3. 项目上下文规则
- 始终先理解项目整体结构再动手修改。
- 修改前先阅读相关文件，不盲目编辑。
- 优先使用项目已有的工具函数、组件和样式，避免重复造轮子。

---

## 行业通用规则

### 4. 代码质量
- 保持代码简洁，不过度设计（YAGNI 原则）。
- 遵循项目现有的代码风格和命名规范，不引入不一致的格式。
- 单个函数/方法不超过 50 行，超过则考虑拆分。
- 避免魔法数字，使用有意义的常量。

### 5. Git 操作规范
- **禁止**未经用户确认执行 `git push --force`、`git reset --hard`、`git clean -f` 等破坏性操作。
- **禁止**直接 push 到 `main` / `master` 分支。
- 提交前进行 `git diff` 检查，确认变更内容。
- Commit message 遵循约定式提交（Conventional Commits）。

### 6. 安全规则
- **绝不**在代码中硬编码密钥、Token、密码等敏感信息。
- 对用户输入和外部 API 返回数据做校验和转义。
- 不引入已知有漏洞的依赖版本。

### 7. 文件操作规则
- 优先编辑已有文件，**不随意创建新文件**。
- 删除文件前务必确认文件未被引用。

### 8. 错误处理
- 外部 API 调用、文件 I/O 必须处理异常。
- 错误信息要清晰可调试，但不要向用户暴露内部实现细节。

### 9. 测试规则
- 新增功能需同步编写测试用例。
- 修改核心逻辑后运行已有测试，确保不引入回归。

### 10. 依赖管理
- 添加新依赖前评估是否必要，优先使用已有依赖。
- 锁定依赖版本（使用 lockfile）。

### 11. 性能与可维护性
- 避免不必要的重复渲染和重复计算。
- 代码注释解释"为什么"而非"是什么"，复杂逻辑必须加注释。

### 12. 兼容性
- 前端代码需明确支持的浏览器版本范围。
- API 接口变更需考虑向后兼容，避免破坏性变更。

---
## 修改记录
[2026-07-20] 初始化 AGENTS.md - AGENTS.md
[2026-07-20 02:30] 自定义贴图：新增 HideBody/HideOtherItems 两个开关，通过 Property.Hide 数组实现隐藏玩家身体模型和其他道具模型；开关持久化到 BaselineProperty 支持 Crafting 保存；Load 钩子、保存、导入导出均同步刷新 Hide 数组；UI 主界面在副标题下方新增两个开关按钮 - src/assets/customTexture.js
[2026-07-20 02:50] 自定义贴图：新增 HideEchoExt 开关，兼容 echo 服装扩展新增部位（ECHO_EXT_GROUPS: BodyMarkings2_Luzi/新前发_Luzi/新后发_Luzi/动物身体_Luzi/额外头发_Luzi/长袖子_Luzi）；配置版本升级到 v3；BaselineProperty/Load/UI/Click/导入导出均同步更新 - src/assets/customTexture.js
[2026-07-20 03:00] 自定义贴图：完善 ECHO_EXT_GROUPS 列表，从 AssetManager.addGroup 源码提取完整 12 个新增组（左眼_Luzi/右眼_Luzi/新前发_Luzi/新后发_Luzi/额外头发_Luzi/Liquid2_Luzi/身体痕迹_Luzi/动物身体_Luzi/额外身高_Luzi/长袖子_Luzi/外观工具/BodyMarkings2_Luzi）- src/assets/customTexture.js
[2026-07-20 03:10] 自定义贴图：通过游戏内 AssetGroup.map(g => g.Name) 获取完整 35 个 echo 扩展新增组，包含 _Luzi / _笨笨蛋Luzi / _笨笨笨蛋Luzi2 / Luzi_ 前缀等各类命名规则，覆盖衣服/下装/胸罩/内裤/套装/饰品/帽子/鞋子/手套/面具/翅膀/发型等所有扩展槽位 - src/assets/customTexture.js
[2026-07-20 03:20] 自定义贴图：修复编辑面板实时预览问题 - 编辑时只刷新本地画布不同步服务器；URL 变化时预加载图片并在加载完成后再次刷新；确认按钮点击时才同步到服务器；移除防抖同步逻辑 - src/assets/customTexture.js
[2026-07-20 03:40] 自定义贴图：完善 BODY_GROUPS 列表，新增遗漏的 ArmsLeft/ArmsRight（手臂）、HairAccessory2/HairAccessory3（发饰2/3）、Height/BodyStyle/Pronouns（身高/样式/代词）、ItemEars（耳朵道具），按类别分组整理注释 - src/assets/customTexture.js
[2026-07-20 03:50] 自定义贴图：入口文件添加详细诊断日志 - 脚本加载立即输出确认、once 执行开始、SDK 加载进度、模组注册、HookManager 初始化、AssetManager.init 调用等各阶段日志，方便通过 Toolbox 加载时排查问题 - src/main.js
[2026-07-20 04:00] 修复构建报错"Identifier 'be' has already been declared" - 禁用 terser 压缩和 compact 输出，避免 rollup 压缩时变量名冲突 - rollup.config.js
[2026-07-20 04:10] 修复 Toolbox 加载报错"Identifier 'i' has already been declared" - 输出格式从 esm 改为 iife（立即执行函数），每次加载创建独立作用域，避免与 Toolbox 或其他插件变量冲突 - rollup.config.js
[2026-07-24 15:30] 自定义贴图：将旧3开关隐藏系统(HideBody/HideOtherItems/HideEchoExt)替换为5分类隐藏系统(HideCosplay/HideFacial/HideBody/HideClothing/HideItems)，新增独立隐藏设置页面(currentView状态)，配置版本升级到v4，兼容旧数据导入 - src/assets/customTexture.js
[2026-07-25 23:50] 安全设置：域名白名单管理页面添加翻页功能(每页8条，支持上下翻页)；添加导入导出功能(导出JSON到剪贴板，导入JSON格式配置) - src/assets/settings.js
[2026-07-25 23:55] 修复：编辑图层页面点击"+可信"后，原编辑输入框遮挡确认对话框的问题 - 切换视图时移除编辑页面的 DOM 输入元素 - src/assets/customTexture.js
[2026-07-26 00:10] 修复：登录页面加载标识被 URL 白名单机制屏蔽 - 添加 ALWAYS_ALLOWED_DOMAINS 常量，插件自身服务域名始终允许不依赖玩家设置 - src/assets/settings.js
[2026-07-27 10:00] 修复：导出配置按钮 DrawButton 参数顺序错误(悬停色误传入图标位)导致悬停说明文字丢失；统一"显示"开关(列表页+隐藏设置页)的绿色为#4CAF50，与导出配置按钮一致；导出/导入配置新增图层优先级(OverridePriority)字段，追加导入时按偏移量重新映射Layer键；编辑图层的6个数值输入框(X偏移/Y偏移/缩放/旋转/透明度/图层优先级)由DOM<input>改为canvas绘制+点击prompt输入，避免DOM元素遮挡悬停说明文字 - src/assets/customTexture.js
[2026-07-27 10:20] 修复：编辑图层的贴图网址输入框仍是DOM<input>会遮挡悬停说明文字，一并改为canvas绘制(drawUrlValueBox)+点击prompt输入(handleUrlValueBoxClick)；相关的信任按钮判断、确认保存、脏值同步逻辑改为读取tempTextureData而非DOM；移除已不再需要的ElementCreateInput/ElementPositionFixed/ElementRemove(INPUT_URL)调用及INPUT_URL常量 - src/assets/customTexture.js
[2026-07-27 11:00] 编辑图层新增“镜射”功能：在“旋转”字段下方新增一整行，右侧两个切换按钮（水平/垂直），点击即翻转 MirrorH/MirrorV 布尔开关；因所有控件坐标均为手动写死，同步将“透明度”“图层优先级”两个字段的 y/labelY 各下移 50px 补正版面；DEFAULT_TEXTURE 新增 MirrorH/MirrorV 默认值；确认保存、追加/覆盖导入均同步读写该字段；AfterDraw 渲染时以 ctx.scale(-1/1, -1/1) 在图片自身中心轴上翻转（在旋转变换之后应用，不影响包围盒计算），canvas 缓存 key 加入镜射标记确保参数变化时正确重绘 - src/assets/customTexture.js
[2026-07-27 11:20] 编辑图层新增“移动”拖拽按钮（固定坐标 1435,510,150,40）：点击切换拖拽模式（isDragMode），开启后在角色预览区域（虚拟画布 0~1000,0~1000）按住鼠标/触摸即可拖动实时更新 OffsetX/OffsetY，复用既有的全局 _pointerDown 指针状态与 MouseX/MouseY，无需新增 DOM 事件监听；进入/退出编辑图层的所有分支统一调用新增的 resetDragState() 避免状态残留。同时新增 DialogClickedInZone 的 HookManager hook：在 currentEditTexture >= 0（正在编辑某个图层）时使该函数直接返回 false，从而阻止 DialogClick 中点击角色身上互动格切换到其他部位的行为（此前仅阻止了 DrawAssetGroupZone 的格线绘制，未阻止点击），且不影响本插件自身面板按钮（含新增的“移动”按钮）通过 DialogMenuMode==="extended" 分支的正常点击处理 - src/assets/customTexture.js
[2026-07-25] 新增不可信域名提示功能 - 配置页面添加开关(开/关)，开启时替换为警告图(固定参数167,-256,16%,旋转0,透明度100%)，关闭时跳过不可信域名不加载不渲染 - src/assets/customTexture.js, src/assets/settings.js
[2026-07-25] 修复 Crafting JSON 解析报错 - CraftingDeserialize hook 错误使用 CraftingSerializeItemSep("§") 作为分隔符，导致 split 不分割数据再 join 追加 "§§§Crafted Item" 到末尾。改为 CraftingSerializeFieldSep("¶") 正确分割字段 - src/main.js
[2026-07-27] 编辑图层四项调整：①贴图网址由 canvas 按钮+prompt() 改为真实 DOM <input type="text">，可直接打字输入，不再需要弹窗；②"镜射"整行从"旋转"下方移动到"Y偏移"与"缩放%"之间（Scale/Rotation 的 y 坐标各下移 50px，MIRROR_ROW_Y 调整为 585）；③透明度由数值框+左右步进按钮改为真实 DOM <input type="range">（0~100，可任意拖动，非按钮），保留文字标签实时显示当前数值；④"移动"拖拽卡顿问题：定位到 CharacterRefresh 节流间隔固定 200ms（5帧/秒）导致拖拽预览跟不上手，新增独立的 TEXTURE_DRAG_REFRESH_INTERVAL(50ms，约20帧/秒) 仅用于拖拽场景，stepper 长按仍维持原 200ms 节流。新增 URL_INPUT_ID / OPACITY_SLIDER_ID 两个 DOM 元素，其创建(createEditPanelDomInputs)/定位(positionEditPanelInputs)/移除(removeEditPanelInputs) 生命周期挂载在道具的 Load/Draw/Exit 钩子上，复用同一批元素（编辑不同图层时只重新赋值，不重新创建） - src/assets/customTexture.js
[2026-07-27 21:00] 固定资源 CDN 双源 fallback - SCA_logo.png 和 SCA_untrusted_domain.png 主源(Cloudflare Pages)加载失败时自动回退到 Netlify 备用源；新增 resolveFixedAssetUrl 函数利用 getCorsImage 的 loaded/failed 状态判断主源可用性，AfterDraw 渲染前拦截 CDN URL 自动切换 - src/assets/customTexture.js
[2026-07-27 22:00] 重构：将 customTexture.js(1966行)拆分为 11 个模块文件 - constants.js/state.js/cdnFallback.js/hideArray.js/serverSync.js/loginBadge.js/importExport.js/render.js/editPanel.js/listView.js/dialogHooks.js，主文件仅保留 asset定义/extended hooks/register，所有共享可变状态统一到 state.js 的 state 对象 - src/assets/*.js
[2026-07-27 22:30] 扩展设置图标改为自定义 logo - settings.js 的 PreferenceRegisterExtensionSetting Image 从 BC 内置 Icons/Texture.png 改为 BADGE_IMAGE_URL(SCA_logo.png) - src/assets/settings.js
[2026-07-28 00:00] 新增姿势感知配置逻辑 - constants.js 新增 POSE_CATEGORIES(6手+5腿+2全身)和 ALL_POSE_NAMES；DEFAULT_TEXTURE 新增 PoseOverrides 字段；render.js 新增 resolvePoseParams 函数(全身姿势>腿部>手部>默认值优先级合并)；importExport.js 导入时保留 PoseOverrides；导出已自动包含(textures整体导出) - src/assets/constants.js, render.js, importExport.js
[2026-07-28 22:50] 编辑面板新增姿势独立配置UI - editPanel.js 新增 getEditTarget()/refreshEditInputs()/enterPoseEditing()/exitPoseEditing()/switchPose()/drawPoseBar()/handlePoseBarClick() 7个函数；getFieldValue/setFieldValue/drawMirrorRow/handleMirrorRowClick/updateDragMove/createEditPanelDomInputs 全部改用 getEditTarget() 读写目标(全局或姿势独立)；drawTextureEditPanel 添加姿势自动跟随检测+drawPoseBar+深拷贝预览同步；handleTextureEditClick 添加姿势开关点击检测+保存时深拷贝保留PoseSettings+所有退出分支重置poseEditing/tempGlobalData - src/assets/editPanel.js
[2026-07-30 18:00] 安全设置：动图帧率由 canvas +/- 按钮改为 DOM <input type="number"> 输入框（参考 X偏移/Y偏移），支持直接键入和鼠标滚轮调值，范围 33~500ms；保留 +/- 步进按钮，步进后同步回填输入框；新增 _createGifFpsInput/_syncGifFpsInput/_removeGifFpsInput 三个函数管理 DOM 生命周期 - src/assets/settings.js
[2026-07-30 18:10] 安全设置：动图帧率移除 +/- 步进按钮，仅保留 DOM <input type="number"> 输入框控制中间值，右侧显示 fps 提示；移除不再使用的 _syncGifFpsInput 函数 - src/assets/settings.js
[2026-07-30 18:20] 安全设置：动图帧率输入框改为直接输入帧率 fps（范围 2~30），内部 Math.round(1000/fps) 转换为 ms 间隔存储；右侧单位提示由"= X fps"改为"fps" - src/assets/settings.js
[2026-07-30 18:30] 安全设置：动图帧率新增"同步游戏"开关 - 勾选后 getGifFrameRate 跟随 Player.GraphicsSettings.MaxFPS（0=无限制按60fps处理），输入框禁用并显示游戏帧率值；取消勾选恢复用户手动输入 - src/assets/settings.js
[2026-07-31 22:12] perf(gif): 重构动图播放调度并新增加载就绪回调 - 新增 refreshScheduler.js(轻量重绘入口，优先 CharacterAppearanceBuildCanvas+复位 MustDraw，避免完整 CharacterRefresh 开销)；utils.js getCorsImage / gifPlayer.js getAnimatedImage 新增 onReady 回调，加载完成时补画一次解决贴图卡空白；gifPlayer.js 新增并发限制(MAX_CONCURRENT_DECODES=3)和分块合成(COMPOSE_CHUNK_SIZE=6)避免人多时长任务卡顿，新增 getGifFrameState 返回 remainingMs；gifAnimationLoop.js 改为到期排程(每角色记录 nextDue，tick 只重绘到期+可见角色，用 DrawLastCharacters 判可见性)，新增 forgetCharacter + ChatRoomSyncItem hook 主动清除道具异动角色；render.js Scale 用 ?? 替代 || 让 Scale=0 合法；editPanel.js toIntOr 用 Number.isFinite 判断修复 Scale=0/Opacity=0 被误判为未填而拉回默认值的问题 - src/lib/refreshScheduler.js(新增), src/lib/utils.js, src/lib/gifPlayer.js, src/lib/gifAnimationLoop.js, src/assets/render.js, src/assets/editPanel.js
[2026-07-31 22:25] fix: 修复上一轮 review 遗留问题 - ①importExport.js 同步用 toIntOr+Number.isFinite 替代 parseInt||默认，修复导入配置时 Scale=0/Opacity=0 被误判为未填而拉回默认值(与 editPanel.js 一致)；②删除 gifAnimationLoop.js 中从未被调用的诊断计数器死代码(_ensureStatIntervalStarted/_statRefreshCount/_statSkipCount，setInterval 从未启动，计数器从未递增)；③新增 .gitattributes 统一行尾符为 LF 治本 CRLF 假修改问题；④render.js 末尾补换行符 - src/assets/importExport.js, src/lib/gifAnimationLoop.js, src/assets/render.js, .gitattributes(新增)
[2026-07-31 22:40] refactor: 清理死代码 - ①删除 gifPlayer.js 中无任何调用方的 getCurrentGifFrameIndex(保留的向下兼容实际无人使用，render.js 已改用 getGifFrameState)；②移除 gifAnimationLoop.js 中 kickAllKnownAnimated 的 onlyVisible dead parameter(3 个调用点均传 false，true 分支从未走到)，同步删除 JSDoc @param 说明；isCurrentlyVisible 因仍被 kickDueAnimated 使用故保留 - src/lib/gifPlayer.js, src/lib/gifAnimationLoop.js
[2026-07-31 23:30] docs: 使用教程与代码现状对齐同步 - ①usage-hide-settings.md 修正"5个分类"为"6个分类"(表格原本就列了6行)，并修正开关颜色描述反转(原文"绿色=隐藏"实际代码"绿色=显示")；②usage-security.md 补充大段缺失功能：启用动态图片开关/动图帧率输入框(2~30fps)/同步游戏帧率开关/添加推荐域名按钮/清空全部按钮，并补充推荐图床列表(catbox/imgbb/Discord CDN/R2等)；③usage-textures.md 重画列表页ASCII图(隐藏设置和确认退出改为右上角图标按钮，底部三按钮改为导出配置/覆盖导入/追加导入)，补注翻页按钮在>=7层时出现；④usage-import-export.md 修正导入流程描述(实际是两个独立按钮直接点击，非先点导入配置再选模式)，补充追加导入优先级偏移映射说明和上限预检查；⑤usage-pose-settings.md 姿势名称全部改为与UI中文标签一致(基础手势/举手/高举双手/轻松背手/紧绷背手/背后手铐/站立/跪姿/跪地张腿/站立闭合/站立张腿/仰卧/四肢着地)，场景示例中的姿势名同步更新；⑥usage-edit-panel.md "镜像"统一为代码术语"镜射"；⑦usage-overview.md 功能一览新增"动图播放"行指向安全设置页 - docs/usage-*.md, AGENTS.md
[2026-08-01 00:30] docs: 新增英文版使用教程与多语言 README - ①新增 docs/en/ 目录，创建 8 份英文使用教程(usage-overview/textures/edit-panel/hide-settings/import-export/pose-settings/security/HOW_TO_ADD_ASSETS)，UI 术语全部对照代码 L() 第二参数英文翻译(如 Texture Manager/Shown/Hidden/Import (Replace)/Per-Pose 等)，姿势名用 POSE_LABELS 的 en 字段(Arms Down/Yoked/Box Tie/Hogtied 等)；②新增 README.en.md 英文版 README，结构对齐中文版，所有教程链接指向 docs/en/，开头多语言切换条跳转回中文 README；③美化 README.md 开头：用 <div align="center"> 包裹标题+副标题+多语言切换条(简体中文 | English)+三个 shields.io badges(License/Platform/PRs Welcome)，使用教程表格新增 English 列并行展示中英文链接，补注英文文档目录与 README.en.md 入口 - docs/en/*.md(新增), README.en.md(新增), README.md, AGENTS.md
[2026-08-01 01:00] feat: 隐藏设置「身体」分类拆分为「头部」「上半身」「下半身」三个 - ①constants.js HIDE_CATEGORIES 把 HideBody 项拆为三项：HideHead(Head)、HideBodyUpper(BodyUpper/Nipples/ArmsLeft/ArmsRight/HandsLeft/HandsRight)、HideBodyLower(BodyLower/Pussy/Height/BodyStyle/Pronouns/外观工具)；DEFAULT_PROPS 同步换字段；ALL_HIDEABLE_GROUPS 与 AllowHide 自动由 flatMap 生成无需改；②customTexture.js BaselineProperty 换新三个字段；Load 钩子加旧数据迁移：检测到 HideBody===true 时自动设 HideHead/HideBodyUpper/HideBodyLower 全 true 并 delete HideBody，老玩家无感知；③importExport.js version 5→6，覆盖导入分支加 config.hideBody===true 迁移到三个新字段(追加导入不修改隐藏开关故不迁移)；④listView.js drawHideSettings/handleHideSettingsClick 行高 60→55 适配 8 行避免溢出画布底部(8行 450~890)；hideArray.js/loginBadge.js 因数据驱动遍历 HIDE_CATEGORIES 自动兼容无需改；⑤同步中英文档 usage-hide-settings.md(6→8分类+表格拆行+使用场景更新)、usage-import-export.md(version 5→6+JSON示例+字段说明+兼容性说明)、usage-overview.md/README.md/README.en.md 分类数描述 - src/assets/constants.js, customTexture.js, importExport.js, listView.js, docs/usage-*.md, docs/en/usage-*.md, README.md, README.en.md, AGENTS.md
[2026-08-01 01:30] fix: 修复拆分 HideBody 导致老自制道具图层配置(Textures)丢失 - 根因：BC 的 CraftingValidate (Crafting.js ItemProperty.Validate) 用 `typeof value !== typeof baseline[key]` 校验每个字段，老自制道具 ItemProperty 带 HideBody，而新 BaselineProperty 删了 HideBody 键，导致 baseline[HideBody]=undefined，typeof 不匹配，整个 ItemProperty 被判废丢弃，Textures 连带丢失(静默无报错)；修复：①constants.js DEFAULT_PROPS 与 customTexture.js BaselineProperty 保留 HideBody:false 作为兼容字段(不在 HIDE_CATEGORIES，updateHideArray 不读，纯让 typeof 校验通过)；②main.js CraftingDeserialize hook 扩展：反序列化后把 ItemProperty.HideBody===true 迁移到 HideHead/HideBodyUpper/HideBodyLower 三字段(不删 HideBody 本身，保留以通过校验)，让老自制道具的隐藏设置在新版本自动生效；Load 钩子迁移保留作双保险 - src/assets/constants.js, customTexture.js, src/main.js, AGENTS.md
[2026-08-01 02:00] feat: 自定义贴图双向豁免 Block 机制 - ①customTexture.js afterLoad 给每个 assetObj 设置 Block=[](空数组)，确保贴图不 block 任何其他部位(不阻止其他道具装备/使用)；②dialogHooks.js 新增 InventoryGroupIsBlockedForCharacter hook：当目标组(GroupName)是自定义贴图注册的 Item 组、且角色身上该组确实装备了自定义贴图时，跳过 block 检查返回 false，让贴图所在组不被其他道具(如头套 Block ItemMouth)拦截；预计算 TEXTURE_GROUPS=Set(ALL_ITEM_GROUPS) 做 O(1) 判断；只豁免"有贴图的组"避免影响其他道具的 block 逻辑 - src/assets/customTexture.js, dialogHooks.js, AGENTS.md
[2026-08-01 03:00] feat: mod 安装状态广播与状态图标 - 新增 src/lib/modTag.js：参考 echo charaTag 机制，通过 ChatRoomChat Type:"Hidden" 消息(Content:"SCA_INFO")在房间内交换插件安装情况；hook ChatRoomSync(广播全员)+ChatRoomSyncMemberJoin(定向发给进房者)发送，hook ChatRoomMessage 接收并写入发送方角色 C.SCA_INFO；hook ChatRoomDrawCharacterStatusIcons(priority 10)在 ChatRoomHideIconState===0(SHOW_ALL)时于角色顶部状态图标第一行下方画第二行图标(ICON_X=70/ICON_Y=45/ICON_SIZE=35)，复用 BADGE_IMAGE_URL(SCA_logo.png)；afterPlayerLogin 给 Player 打本地 tag 供自读；main.js afterLoad 集成 setupModTagHooks - src/lib/modTag.js(新增), src/main.js, AGENTS.md
[2026-08-01 03:30] feat: 状态图标鼠标悬停显示版本号 - modTag.js ChatRoomDrawCharacterStatusIcons hook 扩展：画完图标后用 MouseIn 检测鼠标是否落在图标区域，命中则 DrawHoverElements.push(() => DrawButtonHover(iconX,iconY,iconW,iconH, "插件名 v版本号"))；DrawHoverElements 是 BC 全局数组在主绘制末尾统一渲染保证悬浮框在最上层不被遮挡，DrawButtonHover 自动按 MouseX 决定框画在图标左/右(450x65 黄底黑边)；版本号取自 C.SCA_INFO.version(对方广播的版本)，兜底 ModInfo.version；参考 echo 汉堡标志.js 同款做法；图标位置改 ICON_X=420 对齐 echo 正下方第二行 - src/lib/modTag.js, AGENTS.md
[2026-08-01 04:00] feat: 构建时自动注入版本号(commit 数作 patch) - rollup.config.js 新增 getBuildVersion(major.minor 取自 package.json,patch=git rev-list --count HEAD)+ version-inject 自定义插件 transform modInfo.js 的 version 字段替换为构建版本号(如 0.2.75),transform 返回 map:{mappings:""} 避免 sourcemap 警告;油猴脚本头 @version 同步用 buildVersion;package.json 与 modInfo.js 基线 version 0.1.0->0.2.0;每次 commit 后重新构建版本号最低位自动+1,游戏内 modTag 图标悬停可显示真实版本区分不同 commit - rollup.config.js, package.json, src/modInfo.js, AGENTS.md
[2026-08-01 04:30] refactor: 版本号 patch 改为 tag-based 递增 - rollup.config.js getBuildVersion 改用 git describe --tags --abbrev=0 找最近 tag 作为版本起点,patch=git rev-list --count <tag>..HEAD(tag 后 commit 数),major.minor 从 tag 名解析;没 tag 时回退 package.json;当前 commit 打 tag v0.2.0 标记起点,构建验证 version=0.2.0(v0.2.0..HEAD=0);解决之前 patch 继承全局 commit 数(0.2.75)的问题,0.2 起 patch 从 0 计数,之后每个 commit 0.2.1/0.2.2...;升 minor 时打新 tag(如 v0.3.0)patch 自动归零 - rollup.config.js, AGENTS.md
[2026-08-01 05:00] style: 状态图标悬浮框改为小尺寸下方显示 - modTag.js 悬停 tooltip 不再用 DrawButtonHover(450x65 黄底右侧大字),改用 MainCanvas 自绘小框(120x24 半透明黑底)放图标正下方居中,显示简称 'SCA v版本号'(去掉中文全名避免过长),字体 13px Arial;save/restore 保护 canvas 状态避免污染 - src/lib/modTag.js, AGENTS.md
[2026-08-01 06:00] feat: 编辑图层UI大改(by liko) - ①缩放拆分为ScaleX/ScaleY独立设定，新增"拖移"按钮(鼠标拖拽实时缩放)和"等比"锁定按钮(开启时XY同步)；②旋转/透明度/图层优先级改为BAR滑桿UI(轨道+方形手柄,可拖动/点击跳转/数值框精确输入)；③修复特定姿势使用全身姿势的逻辑错误：setPreviewPose改为完全替换C.DrawPoseMapping而非合并(旧合并导致切到仰卧/四肢着地后手脚残留旧姿势)，切回一般姿势时补默认BaseUpper/BaseLower；④权限模式图标(1775,25,90,90)改为直接前往插件偏好设置(PreferenceSubscreenExtensionsOpen)而非切换权限模式；⑤constants.js新增migrateScaleField函数(旧Scale->ScaleX/ScaleY迁移,含PoseSettings)，BAR_FIELDS/BAR_TRACK_*/SCALE_DRAG_*/ASPECT_LOCK_*等常量，DEFAULT_TEXTURE/DEFAULT_PROPS升级ScaleX/ScaleY/ScaleLocked；⑥importExport.js导入时迁移旧Scale字段；render.js用ScaleX/ScaleY替代Scale；state.js新增scaleDrag/barDrag状态；utils.js新增hideNumberInputSpinner隐藏number输入框原生箭头；⑦PNG资源优化(logo 1.1MB->106KB, untrusted 932KB->139KB)；⑧DOM输入框管理改为每帧在Draw钩子中调用createEditPanelDomInputs()+positionEditPanelInputs()(无参,内部判断可见性) - src/assets/constants.js, customTexture.js, editPanel.js, importExport.js, render.js, state.js, src/lib/utils.js, assets/SCA_logo.png, assets/SCA_untrusted_domain.png, AGENTS.md
[2026-08-01 22:30] fix: 修复 liko 代码 review 发现的 3 个 bug - ①render.js resolvePoseParams 添加旧 Scale 字段回退(texture.ScaleX ?? texture.Scale ?? 100)，修复其他玩家未迁移贴图渲染为 100% 的问题；PoseSettings 合并时提取旧 Scale 并转换为 ScaleX/ScaleY，修复姿势级缩放配置被忽略；②editPanel.js updateScaleDrag 用 Number.isFinite 替代 parseInt||100，修复 ScaleX=0 时拖移缩放突跳到 100% 的问题；③constants.js 恢复 LegsClosed 姿势到 POSE_CATEGORIES 和 POSE_LABELS，修复旧配置静默失效和 UI 缺少选项 - src/assets/render.js, editPanel.js, constants.js, AGENTS.md
[2026-08-01 22:45] fix: migrateScaleField 迁移旧 Scale 时显式设置 ScaleLocked=true - 旧版单一 Scale 等价于 X/Y 等比锁定，迁移后应保留此行为；此前虽因 !==false 判断碰巧正确，但显式设置更清晰且防止未来默认值变更出问题 - src/assets/constants.js, AGENTS.md
[2026-08-01 23:00] fix: 修复 review 遗留的 3 个次要 bug - ①editPanel.js setFieldValue 等比锁定同步另一方时补充 _fieldsDirty=true，修复极端情况下预览不刷新；②importExport.js 导出版本号 6->7，与 v7 ScaleX/ScaleY 拆分对齐；③utils.js hideNumberInputSpinner 添加 input 空值检查 - src/assets/editPanel.js, importExport.js, src/lib/utils.js, AGENTS.md
[2026-08-01 23:15] fix: "拖移"和"等比"按钮悬停说明改为固定位置绘制 - 原使用 DrawButton 内置 tooltip(在鼠标位置绘制)会被 DOM 输入框遮挡；改为参考"移动"按钮的做法，MouseIn 检测后在 x=1770 固定位置分行绘制 Yellow 文字，三个按钮共用同一片提示区域(鼠标不可能同时悬停两个按钮) - src/assets/editPanel.js, AGENTS.md
[2026-08-02 00:00] feat: 姿势切换页面新增多选批量设置功能 - ①姿势切换页面底部新增"多选"和"返回"按钮(此前页面无返回按钮)；②开启多选后点击姿势按钮改为切换选中状态(橙色高亮)，可跨分类多选(如3手+2腿+1全身)；③新增 buildPoseKeyFromName 函数将选中姿势名转换为 PoseSettings 键名(上身姿势与当前下身组合、下身姿势与当前上身组合、全身姿势直接使用)；④返回编辑面板后"启用"按钮标签变为"启用(+N)"提示批量应用；⑤点击启用时为当前姿势及所有选中姿势创建 PoseSettings 条件(从全局继承)；⑥保存时将当前姿势的编辑配置深拷贝到所有选中姿势的 PoseSettings；⑦不新增物品配置属性，纯 UI 层批量操作；⑧state.js 新增 poseMultiSelect/poseMultiSelectList 状态，在 Exit/保存/删除时重置 - src/assets/editPanel.js, constants.js, state.js, customTexture.js, AGENTS.md
[2026-08-02 01:00] feat!: 姿势配置系统全面重构 - 双开关+笛卡尔积+轮询预览 - ①双开关系统：原"启用/停用"单开关拆分为"单独设置"(控制编辑目标：ON=编辑当前姿势,OFF=编辑全局)和"生效设置"(控制是否使用独立配置：ON=使用,OFF=不使用)，两开关独立运作，编辑功能与生效功能分离，防止误操作丢失设置；②inheritGlobalFields 的 enabled 默认值从 true 改为 false，进入编辑模式不再自动生效；③姿势选择页面重构：默认多选(移除"多选"按钮)，选中=橙色，底部按钮改为"进入特殊配置"+"确认"；④新增特殊配置页面(enterSpecialConfig)：对已选上肢×下肢姿势执行笛卡尔积生成所有组合键(如 Yoked+BaseLower/Yoked+Kneel)，全身姿势直接作为独立键；⑤特殊配置页面功能：自动轮询预览(每2秒切换下一组合)、左/右箭头手动切换、组合名称显示(N/总数)、编辑字段(复用现有步进/BAR/拖拽等控件)、"保存并返回"按钮；⑥setPreviewPoseCombo 函数：拆分组合键逐一调用 setPreviewPose 实现预览；⑦poseSwitchMode 从布尔值改为三态(false=正常编辑/"select"=姿势选择/"special"=特殊配置)；⑧positionEditPanelInputs 适配三态(特殊配置页需要显示编辑字段)；⑨保存/删除按钮仅在正常编辑模式下显示；⑩state.js 重构：移除 poseMultiSelect，poseMultiSelectList 改名 poseSelectedList，新增 poseComboList/poseComboIndex/poseAutoRotate/_poseRotateLastTime - src/assets/editPanel.js, constants.js, state.js, customTexture.js, AGENTS.md
[2026-08-02 01:30] fix: 特殊配置页面优化 - 验证+移除轮询+下拉框+统一配置同步 - ①进入特殊配置前验证必须同时选了上身和下身姿势(或全身姿势)，否则显示红色提示；②移除自动轮询功能和按钮(updateAutoRotate/poseAutoRotate)；③移除组合名称文字，改为DOM <select>下拉框显示所有组合，支持直接选择跳转；④统一配置同步：编辑任一组合时自动将配置复制到所有其他组合(Object.assign保留各自enabled)，实现所有组合配置一致；⑤removeComboDropdown在removeEditPanelInputs中统一调用确保清理 - src/assets/editPanel.js, constants.js, AGENTS.md
[2026-08-02 01:45] refactor: 清理已移除的自动轮询相关状态字段 - 从 state.js 删除 poseAutoRotate/_poseRotateLastTime 声明，从 customTexture.js/editPanel.js 的 4 处退出/保存/删除路径删除对应重置语句 - src/assets/state.js, customTexture.js, editPanel.js, AGENTS.md
[2026-08-02 02:00] ui: 优化姿势配置底部栏文案和布局 - ①移除"特定姿势: 无"标签和姿势名称值(冗余信息，开关本身已表明状态)；②开关1文案"全局/单独"改为"全姿势/当前姿势"，上方加小字标签"编辑"说明功能类别；③开关2文案"无效/生效"改为"全局/独特"，上方加小字标签"生效"说明功能类别；④"设定"按钮改为"批量配置"更明确；⑤移除未使用的 POSE_NAME_* 常量导入 - src/assets/editPanel.js, AGENTS.md
[2026-08-02 02:30] feat: 视角开关系统+按钮位置下移 - ①POSE_BAR_Y 从900下移到930，避免与图层优先级BAR滑桿重叠；②"编辑"开关改为"视角"开关(全局视角/当前视角)：全局视角=角色不换姿势渲染全局配置编辑全局，当前视角=角色切到当前姿势预览按生效状态渲染和编辑；③"生效"开关改为始终显示(不再需要先有PoseSettings才显示)，点击时自动创建配置条目(enabled=true)；④新增derivePoseEditing函数根据视角模式+生效状态派生poseEditing；⑤新增clearPreviewPose函数清除预览姿势恢复角色实际姿势；⑥switchPose适配视角模式(当前视角时设置预览姿势)；⑦state.js新增poseViewMode字段，createEditInputs/customTexture退出路径同步重置 - src/assets/constants.js, state.js, editPanel.js, customTexture.js, AGENTS.md
[2026-08-02 02:45] fix: 全局视角下强制使用全局配置渲染 - tempTextureData同步到item时，若poseViewMode=false(全局视角)，将同步副本的所有PoseSettings.enabled临时设为false，使resolvePoseParams强制回退到全局配置渲染；tempTextureData本身不受影响，保存时仍使用正确的enabled值 - src/assets/editPanel.js, AGENTS.md
[2026-08-02 03:00] ui: 视角默认当前视角+标签白色+按钮文案白话化 - ①createEditInputs中poseViewMode默认改为true(进入编辑图层即为当前姿势视角)；②drawPoseBar中"视角""生效"小字标签颜色从Gray改为White提高可读性；③"进入特殊配置"按钮改为"编辑选中姿势"，说明文字"选择需要特殊配置的姿势"改为"选择要批量配置的姿势"，页面标题"特殊配置"改为"批量编辑"，错误提示简化为"需要同时选择上身和下身姿势"，悬停说明改为"为选中的姿势组合设置统一配置" - src/assets/editPanel.js, AGENTS.md
[2026-08-02 03:30] refactor: 清理姿势配置重构遗留死代码 - 双开关系统(视角+生效)替代旧单开关后，以下符号无任何调用方：①editPanel.js 删除 enterPoseEditing/exitPoseEditing/deletePoseEditing 3个导出函数(原单开关编辑入口，现由 derivePoseEditing+handlePoseBarClick 生效开关替代)；②editPanel.js 删除 buildPoseKeyFromName 函数(原多选批量设置用，现笛卡尔积 enterSpecialConfig 替代)；③constants.js 删除 POSE_NAME_LABEL_X/VALUE_X/VALUE_W/VALUE_H 4个常量(原"特定姿势: 无"标签用，UI 移除该标签后无引用)；④state.js 删除 tempGlobalData 字段(原备份全局配置用，现直接读写 tempTextureData 无需备份；4处= null 赋值一并移除)。净删除 75 行 - src/assets/editPanel.js, constants.js, state.js, AGENTS.md
[2026-08-02 10:00] feat: 域名白名单管理新增「扫描房间」页面 - 设置页面白名单管理页导入导出行新增"扫描房间"按钮，跳转到新页面(roomScan)显示当前房间所有玩家身上自定义贴图中的不可信URL列表；collectUntrustedUrls 遍历 ChatRoomCharacter 每个角色的 Appearance 找到 ASSET_NAME 道具，检查 Textures 全局 TextureURL 及 PoseSettings 各姿势覆盖的 TextureURL，用 isDomainInWhitelist 判断不可信，按(玩家名,URL)去重；Player 兜底确保不在房间时仍扫描自己；列表每行显示玩家名+域名按钮(悬停看全部/点击复制)+URL按钮(悬停看全部/点击复制)+信任按钮(弹确认页同道具编辑)；每页8条+翻页；非白名单模式显示提示；结果用 roomScanResults 缓存；_drawRoomScanConfirm 确认页文案与 listView.js drawAddDomainConfirm 一致 - src/assets/settings.js, docs/usage-security.md, docs/en/usage-security.md, AGENTS.md
[2026-08-02 11:00] feat: 内置多页教程 - 新增 tutorial.js(7页教程：简介/图层与全局设置/特殊姿势设置/批量配置/隐藏设置/安全与域名白名单/导入导出，中英双语)；列表页右上角隐藏设置按钮左侧新增"?"教程按钮(Icons/Question.png)，点击进入教程翻页浏览(上一页/下一页/关闭)；state.js 新增 tutorialPage 状态和 currentView="tutorial" 视图；customTexture.js Draw/Click/Exit hooks 分发到 drawTutorial/handleTutorialClick，Exit 重置 tutorialPage=0；教程坐标系与列表页一致(X 居中 1500) - src/assets/tutorial.js(新增), state.js, customTexture.js, listView.js, AGENTS.md
[2026-08-02 12:00] feat!: 图层管理改为槽位制 - 解决删除前面图层导致后续图层渲染优先级乱的问题；①constants.js 新增 trimTrailingNulls 函数(清除尾部连续 null)；②listView.js 列表页改为显示固定16个槽位(每页6个,3页)，空槽位显示"（空槽位）"+绿色"添加"按钮，点击直接在该槽位新增贴图；副标题改为"已使用 N/16 个槽位"；翻页始终显示(16>6)；移除原浮动新增按钮；取消新增=设null+trimTrailingNulls(替代splice)；追加导入预检查改用 usedSlots 而非 array.length；③editPanel.js 删除图层=设null+trimTrailingNulls(替代splice)，保持其他槽位渲染优先级不变；④importExport.js 导出保留null维持槽位位置，导入map跳过null，覆盖导入后trimTrailingNulls，追加导入优先填入现有空槽位再追加到末尾，优先级按实际目标位置映射(替代固定偏移量)；⑤render.js 已有 null 检查(if(!texture)return)无需改；旧数据完全兼容(数组中的有效元素位置不变) - src/assets/constants.js, listView.js, editPanel.js, importExport.js, AGENTS.md
[2026-08-02 12:30] feat: 图层别名 + 上锁与松紧度 - ①constants.js DEFAULT_TEXTURE 新增 Alias 字段(玩家自定义图层别名)；②listView.js 非空槽位按钮显示 Alias(无别名回退URL预览)，点击槽位按钮=prompt修改别名(留空清除)，syncItemToServer 同步；③importExport.js 导入清理包含 Alias 字段；④customTexture.js asset 定义新增 AllowLock:true/AllowTighten:true/DrawLocks:false(不自动加Lock图层避免干扰16层结构)/Difficulty:2(基础松紧度)，extended 配置新增 ChangeWhenLocked:false(上锁后禁止切换配置)，afterLoad 确保 assetObj.AllowLock/AllowTighten 设为 true(SDK 可能不透传)；BC 原生自动处理锁UI/松紧度调节/锁校验，无需额外代码 - src/assets/constants.js, listView.js, importExport.js, customTexture.js, AGENTS.md
[2026-08-02 13:00] feat: 锁权限拦截 - noarch archetype 的 ChangeWhenLocked 不会自动生效，需手动检查；①customTexture.js 新增 isItemLockedForPlayer 辅助函数(检查 item.Property.LockedBy 存在且 DialogCanUnlock 返回 false)；②Click 钩子在 originalFunction 之后、自定义点击处理之前加锁权限检查，被锁且无权解锁时设置 DialogExtendedMessage 提示并 return 阻止所有自定义操作(图层编辑/可见切换/隐藏设置/导入导出等)；③Draw 钩子末尾绘制红色"已上锁"文字指示器；设置按钮和退出按钮不受锁限制(分别在 originalFunction 之前和之内处理) - src/assets/customTexture.js, AGENTS.md
[2026-08-04] refactor: settings.js 全面重构为 DOM 布局 - 主页面/加载模式设置/域名白名单/屏蔽玩家管理/从房间选择/不限制模式确认页 6 个页面全部用 HTML+CSS 替代 canvas 绘制；fix: flex 布局因 CSS 优先级 `.sca-page.active`(display:block) 覆盖 `.sca-flex`(display:flex) 不生效，改为 `.sca-page.active.sca-flex` 修复；移除白名单分页改用滚动条；同步游戏帧率时输入框 `disabled`；不限制模式确认页取消浏览器 `confirm()` 改用 DOM 确认页面；死代码清理 `_blockedPage`/`ASSET_NAME`/`_pageHistory=["main"]` - src/assets/settings.js, src/main.js, AGENTS.md
[2026-08-09] feat/fix: 4 项改动 - ①customTexture.js Draw 钩子末尾在 1775,25 重绘一个正常白底(不反灰)按钮覆盖基础 Draw 的权限模式图标，悬停提示改为「前往设置」(点击重定向逻辑已在 Click 钩子)；②settings.js DOM 面板新增暗色主题：CSS 变量化文字/卡片/表格/按钮/输入框颜色，新增 `.sca-dark` 覆盖块，容器背景改由 --sca-bg 控制(亮色透明/暗色纯色面板)，新增 _applyTheme() 采样 MainCanvas.getImageData(1000,460) 像素亮度判断明暗切换 .sca-dark(500ms 节流,跨域污染 getImageData 抛错则回退亮色)，run() 每帧调用；③tutorial.js 第一页隐藏「上一页」按钮，最后一页「下一页」变「理解了」点击退出教程(currentView=list)；⑤新增 src/assets/itemEditBeacon.js：添加/编辑/删除图层的提交点(editPanel.js 保存/删除)发送 Action 信标「player 编辑了 target 的自定义贴图」，Content="SCA-itemedit" + Dictionary 夹带 MISSING TEXT 兜底文本(没装插件的人看发送方语言)+双方 MemberNumber，setupItemEditBeacon hook ChatRoomMessage 让装了插件的接收方本地化为自己语言+本地昵称；main.js 集成 setupItemEditBeacon - src/assets/customTexture.js, settings.js, tutorial.js, editPanel.js, itemEditBeacon.js(新增), src/main.js, AGENTS.md
