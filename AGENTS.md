# ShuangCustomAssets - AI Agent 规则

## 项目简介

BC（Bondage Club）游戏的自定义贴图/装扮插件，油猴脚本形式加载。支持多层贴图编辑、隐藏系统、姿势独立配置、域名白名单、玩家屏蔽、动图/APNG 播放、多语言文档。构建产物为 ES 模块入口及应用包，经 Netlify/Cloudflare 分发。

## 核心规则

### 1. 每次对话必须读取本文件
- 每次新对话开始时，**必须先读取** `AGENTS.md` 获取最新规则与项目状态。
- 若文件缺失，自动创建并写入默认规则。

### 2. 修改必须提交 Git（权威历史）
- 每次代码修改后**必须 git commit**，commit message 遵循约定式提交（`feat:` / `fix:` / `refactor:` / `docs:` / `style:` …）。
- 修改历史以 `git log` 为准，**不要在文档中维护冗长的修改日志**。
- 重大设计决策、踩坑结论、架构变更 → 记录到 `docs/` 或本文件「项目状态快照」。
- 提交前 `git diff` 检查变更内容；**禁止**直接 push `main`/`master`，禁止未经确认执行 `push --force`、`reset --hard`、`clean -f`。

### 3. 项目上下文规则
- 始终先理解项目整体结构与当前状态（见下）再动手修改。
- 修改前先阅读相关文件，不盲目编辑。
- 优先复用已有的工具函数、组件、样式，避免重复造轮子。

---

## 项目状态快照（给下一个 AI 的指导）

> 每次重要改动后更新本节，保持精简（几百字内）。历史细节看 `git log`，功能说明看 `docs/`。

### 当前进度
- 压缩贴图 `ActionSettings` 存储（`src/lib/actionCompaction.mjs`）：动作条目改为差量，只保存与全局图层不同的字段（缺失字段渲染时继承全局；同层某字段被任一动作改过时其他条目保留显式值以维持叠加重置语义），`LayerPriority` 与全局优先级相同时一并删除；`MaskSourceTransforms` 按 `resolveMaskSourceTransform` 解析后的实际生效变换逐来源语义比较，旧版预填的等价变换表也会删除。保存（编辑确认）、导入、备份恢复、收道具/属性校验（Load）都会压缩；打开图层编辑时用全局当前值补齐缺省字段，编辑面板读写/预览行为不变。`inheritGlobalFields` 不再为所有启用来源预填 `MaskSourceTransforms`，未设置的来源仍回退旧字段。测试 `tests/action-compaction.test.cjs` + `tests/regression.test.cjs`。
- 新增「贴图颜色后处理与 BC 调色盘联动」（`src/lib/textureColorize.mjs`）：资产及 18 图层开启 `AllowColorize: true`（保持 `HasImage=false` / `EditOpacity=false`），兼容 BC 原生调色盘与编辑页内置调色器（位于图层优先级下方 `y=880/928`：原生 `<input type="color">` + `#RRGGBB` 输入 + 原色重置 + 染色模式切换），直接读写 `item.Color[index]`，取消编辑还原原色，删除图层归 `Default`，`Crafting` 回写同步 `Color`，v8 导入导出同步 `colors`（覆盖重建、追加按 `targetMappings` 迁移）。支持 6 种可选模式（图层 `ColorizeMode`，默认 `multiply`，支持 `ActionSettings` 覆盖）：`multiply`/`color`/`hue`/`overlay`/`bc`/`off`；在非预乘 `ImageData` 上处理并同趟乘入透明度（避免混合模式污染半透明边缘 alpha，位于去背之后、蒙版之前，未信任域名警告图不着色，CORS 失败回退原图）。性能优化：拖拽预览在复用的 `willReadFrequently` 离屏缓冲画布上降采样（≤0.5x 且 ≤131072px）并按 120ms 节流、停手 220ms 或 `change` 时补高清（同时覆盖编辑页色盘与 `setupColorizeHooks` 对 BC 原生调色盘的 `CharacterLoadCanvas` 钩子）；`w3cSetSat` 纯标量零分配。外层新增「道具调色板总览」（`src/assets/palettePanel.js`，入口位于贴图管理右上角 `1775,245` / `Icons/ColorChangeMulti.png`）：支持全部图层批量改色/重置原色/一键切换 6 种染色模式（同步已有 `ActionSettings` 覆盖项），以及分页（5 行/页）单层编辑与 60×60 自动裁边实时着色略缩图（`WeakMap` 缓存，悬停放大预览），复用降采样节流管线，进入拍快照支持取消完整回滚。七语 `editPanel.color*` / `palette.*` 词条齐备，测试见 `tests/texture-colorize.test.cjs` 与 `tests/regression.test.cjs`。
- 新增「图层作为道具图标」（`Property.IconLayer`，-1 表示默认 `SCA_logo.png`，0..`MAX_TEXTURE_COUNT-1` 为对应图层索引）：贴图管理列表移除原放大镜按钮，悬停别名栏即可触发大图预览（失败时别名栏右侧显示警告图标，未信任域名仍保留「信任」按钮），每行右侧「图标」/「图标✓」按钮支持切换/取消（`Visible=false` 的图层也可作缩略图，删除对应图层自动归 -1）。图标（DOM `<img>` 与 Canvas `DrawItemPreview`）和悬停预览共用 `src/lib/imageTrim.js` 自动裁剪四周透明边并保留原比例放大（`WeakMap` 缓存包围盒，DOM 裁剪 PNG 由 `trimmedIconCache` + `cacheGC` 回收，CORS 污染或失败安全回退原图）。纯解析与 hook 在 `src/assets/customIcon.js`：兼容穿戴 `Property`、未穿戴 Crafted 项 `Craft.ItemProperty` 与原始 `CraftingItem.ItemProperty`，无全局 URL 时回退 `ActionSettings` URL；严格复用总开关、加载范围（`playerLoadScope`）、玩家屏蔽、域名白名单与代理策略（`always`/`fallback` + `onerror` 回退默认图标）。覆盖 BC R135 全部图标入口：`ElementButton.CreateForAsset` / `ReloadAssetIcons` / `CreateForActivity`、`CraftingSlots._createButtonAllSections`、`CraftingModeSet`（制作页左上角按钮，并在 `overlayCraftingProperties`/`handleSlotAction` 时即时刷新）、`DialogMenuMapping.crafted._ReloadIcon` 及 `DrawItemPreview` + `DrawImageResize`（等比居中，保留 `HiddenItem.png`，未就绪回退默认）。`DEFAULT_PROPS`、`BaselineProperty`、`PropertyData` 校验与 v8 导入导出（覆盖直接还原、追加按 `targetMappings` 迁移）均已同步；七语 `listView.icon*` 词条齐备。测试见 `tests/regression.test.cjs`。
- 贴图条件统一为「动作设置」`ActionSettings`（取代旧 `PoseSettings` + `StateSettings`，v8 导入/收道具自动迁移；单个键可为纯姿势、`Expression:<组名>:<值>`、`Blink` 或不可见分隔符 `\u001f` 连接的联动组合键）：渲染顺序全局 → 命中单条件（姿势 → 表情标准组/模组组 → 眨眼）→ 更具体的联动组合；所有值运行时从 `AssetGroup.AllowExpression` 与 `Property.Expression` 读取，兼容新表情/模组组。编辑面板「批量配置」进入动作选择页：默认保持原姿势选择页布局与手部/腿部/全身三组分区，底部新增「表情配置」按钮切到表情配置页；表情页左侧按眼部表情（含眨眼，合并 BC Eyes/Eyes2、Echo 左眼/右眼_Luzi 组并统一生成 Expression:Eyes:<值>，匹配时互认兼容旧眼睛键；Fluids/Pussy 不显示但旧配置仍匹配；新/模组表情组自动追加）/眉毛/嘴/脸红/表情图标分组，右侧值网格多选，可切回姿势页；两页共享选中集合，同组多值为备选，不同组/姿势/眨眼相乘联动；姿势与表情值按钮显示游戏原生图标（姿势 `Icons/Poses/<姿势名>.png`，表情 `Icons/Expressions/<组>/<值>.png`，眨眼 `Icons/WinkBoth.png`）+ 当前语言文字（七语表情词典在 `src/lib/expressionLabels.js`，未知新 token 自动拆词兜底，图标缺失时仍显示文字）；「编辑选中动作」复用批量编辑页循环配置、单独启用/停用；批量编辑预览通过 `state.actionEditing` + `state.actionSwitchMode` 强制命中（含眨眼在普通画布、组合动作的姿势预览），不改真实表情不广播。动作级「图层优先级」`LayerPriority` 可随 `ActionSettings` 独立保存（全局仍在 `item.Property.OverridePriority`），`CharacterAppearanceSortLayers` 钩子在排序期间临时替换并按 `resolveCharacterParams` 解析后还原；`getFieldValue/setFieldValue` 按动作编辑目标读写优先级，创建新动作配置继承当前全局优先级。`textureReadiness` 的三方调用（渲染、隐藏保护比较正常/眨眼参数、刷新悬浮球、列表预览）、未信任域名扫描、严格/保留未知校验均走 `ActionSettings`；贴图工坊 v8 导入导出保留统一动作（非姿势动作原样透传，且保留动作级 `LayerPriority`）。测试见 `tests/regression.test.cjs`、`tests/texture-studio.test.cjs`。
- 动作限制：加载/刷新时通过 `CharacterLoadEffect`、`CharacterLoadCanvas` 前置钩子重算原生 `AllowActivePose` / `Effect` 并同步眼口表情，`PoseRefresh` 后置钩子校正当前姿势；语音混淆额外经 `SpeechGetGagLevel` 钩子统计自定义贴图（BC 原生只统计嘴/头/颈/设备分组）。失明不自己算等级：把捆法 `blindLevel` 映射成 BC 原生 `Property.Effect`（`BlindLight/BlindNormal/BlindHeavy`，靠 `AllowEffect` 保留），由原版 `CharacterGetEffects` / `GetBlindLevel` / `CharacterGetDarkFactor` 生效；因第三方 mod 会吞掉 `Player.GetBlindLevel` 返回值，另加最外层 ModSDK 兼容钩子，仅在内层返回值低于 BC 原生 `_BlindLevel` 缓存时恢复该缓存（不自算等级，`eyesOnly` 原样放行）。闭眼控制不写 `Eyes/Eyes2` 的 `Closed` 表情（避免原版把双眼闭合额外算 2 级失明），视觉由 `DrawCharacter` 临时改用 `CanvasBlink` 闭眼画布实现。「伸舌」口部控制直接使用 BC 原生 `Mouth.Property.Expression = "Ahegao"`（不再用 `TonguePinch`）。方案名不再自动叫「捆法 1」：未命名或旧默认名按允许姿势/效果自动命名（如 `轻松背手 · 跪姿`），重名追加序号；自动命名的方案编辑时实时预览、再次保存按新内容重算，手动改名后保持不变（清空名称可恢复自动命名）；启用/切换/停用/删除当前方案时在房间发送 `Emote` 公开播报（带 `MsgId`，与贴贴组 announce 一致），本地状态行与 `SCA-itemedit` 编辑信标保留；运行期另以最外层 `Player.CanInteract` / `Player.IsRestrained` 兼容钩子恢复本插件方案的 `Block`/`BlockWardrobe`/`Freeze` 原生语义（第三方「解除互动限制」类 mod 会把两者强制为 true/false，仅对自定义贴图当前方案生效，不干预其他道具）。
- 自定义贴图新增可选的「动作限制」功能（不新开道具）：每个道具可配置最多 12 个捆法（`RestraintStates` / `ActiveRestraintState`），每个捆法按上/下身/全身选择允许姿势（不再单独提供强制姿势，只允许一个姿势即等价强制），并配置眼部失明等级（轻/中/重）、口部混淆等级（轻/中/重/极重）、睁眼/闭眼/张嘴/闭嘴/伸舌表情控制，以及 BC 原生拘束效果多选（方案字段 `effects`：`Block` 手部禁止、`BlockWardrobe` 禁止换装、`Freeze` 禁止出房间、`Slow` 缓慢离开，写入 `Property.Effect` 且不额外自算逻辑；`Slow` 等级由 BC 原版按姿势/Heavy/Light/其他 Slow 装备计算，单件只有一个 Slow 标记；`RESTRAINT_EFFECT_NAMES` 同步扩充资产 `AllowEffect`，自定义贴图资产设 `AlwaysInteract: true` 保证启用 `Block` 后仍能从道具菜单进入 SCA 面板解除方案）；加载、编辑保存、切换和配置导入时写入 BC 原生 `AllowActivePose` / `Effect`，并立即应用姿势、眼部/口部表情（原表情会被记录并在解除控制/停用时恢复）；运行期通过前置 `CharacterLoadEffect` 钩子每次刷新重算原生字段与眼口表情、后置 `PoseRefresh` 钩子把不在允许范围的当前姿势自动落到允许姿势，并在打开已启用捆法的道具时立即刷新应用。纯逻辑在 `src/assets/restraintRules.js`，Canvas 列表/编辑页在 `src/assets/restraintPanel.js`（编辑页在眼部/口部下方新增「拘束效果」一行，旧数据缺字段按未勾选处理），入口按钮在主贴图列表；属性校验、Craft baseline 与 v8 导入导出均包含新字段，视觉差异沿用图层 `ActionSettings`。测试覆盖规则清洗、原生效果派生、表情恢复、属性校验、Craft 回写、导入导出及面板点击流程（`tests/regression.test.cjs`）。
- 新增「贴图加载代理」（设置 → 图片控制）：填 `https://proxy/?url={url}` 后按策略走代理（默认全部走代理，可切为直连失败后才走）；`{url}` 是 URL 编码后的原图地址，`{url_raw}` 原样插入（路径式代理用），留空即关闭。静态图（`utils.getCorsImage`，仅玩家贴图，固定 CDN 资源不代理）与动图字节下载（`gifPlayer` 的 `fetchImageBufferWithProxy`）都覆盖，缓存 key 始终是原网址；改设置会清掉失败缓存并重画房间。代理策略默认「全部走代理」（always，代理失败不回落到直连），可切到「失败后才走代理」（fallback）；默认值在 settingsStorage 的 proxyMode。模板校验/拼接是纯函数 `src/lib/corsProxy.mjs`，测试 `tests/cors-proxy.test.cjs` + `tests/regression.test.cjs`。动图嗅探确认不是动图后，字节写入 `src/lib/imageSeeds.js`（Blob URL，静态管线 `<img>` 加载后立刻 revoke，未用到的交给 cacheGC），静态图不再二次下载；下载超时改为缓存 `error` 条目（不再每次重绘重新排队、占满并发队列），嗅探并发 3→4；自建 Pages 代理 `tools/cors-proxy/` 上游 12s 超时、边缘缓存 1 小时、浏览器 5 分钟缓存。
- 修复手机端设置页无法滚动：设置容器及所有后代改为 `touch-action:none`（滚动元素自身必须声明，祖先设置管不到）；触摸拖动改走 touch 事件按位移写 `scrollTop`（移动端 pointer 会被原生手势 `pointercancel`，一次只能走一小步），鼠标仍走 pointer；触摸阈值 10px、鼠标 4px，超过阈值才抑制这次 click；从输入框/下拉框起手不拦截。回归测试见 `tests/regression.test.cjs`。
- 修正隐藏设置「详细调整」的部位组标签（CN/EN）：BC 的翻译词典是扁平数组 `[原文, 译文, …]`，`TranslationString` 用 `indexOf` 查；游戏已把组描述本地化后（如「手臂（左）」），二次查找会命中别人的译文并取到**下一条英文原文**，于是 ArmsLeft 显示 `Arm (Right)`、ArmsRight 显示 `Blush`、Emoticon 显示 `Emoticon`。现改为只按偶数下标建表翻译（`src/lib/hideGroupLabels.mjs`），并维护详细调整页全部组的 CN/EN 名称（含 Luzi/笨笨蛋Luzi 自定义组，来源标注「（Luzi）」；拘束组统一加「拘束」避免与身体组重名）；分组清单抽到 `src/lib/hideGroups.mjs` 供 `constants.js` 与覆盖率单测共用。其他语言仍走游戏词典，缺条目回退英文名。测试 `tests/hide-group-labels.test.cjs`。
- 新增 Beta loader `loader.beta.user.js`：指向 Cloudflare Pages `test` 分支，带 `@updateURL`/`@downloadURL`；与正式版共用 `__ShuangAssetsStartup` 启动守卫，测试前需停用正式 loader。CF Pages 生产分支是 `master`，`test` 是独立预览分支，两者部署互不影响。本地 `deploy.sh`（gitignore）支持通道参数：`bash deploy.sh beta` 只发 `--branch=test`，正式服不动；默认（无参数）先 test 再 master，正式服发布时 Beta 同步更新；`bash deploy.sh prod` 只发正式服（回滚用）。
- 新增《自定义贴贴》道具（`src/assets/customTietie/`）：每个成员道具的 `Property.SCTGroup` 存组快照，按 `(v, by)` 收敛；Hidden `SCT_Group`/`SCT_GroupSync` 只作提示，成员本人扫描房间道具后改自己的副本（主动拉取）。重登/回房以组长道具里的快照为准；主动摘道具会发 `SCT_Leave` 即时退出并写 `SCA_tietie_left` 标记，组长退出立即顺位（另有 1s 兜底轮询），重放后不会被旧组自动拉回；在场但没戴/新道具无快照/加入别组的普通成员先宽限再清理，离线的默认保留；组面板「管理」页可踢出不在房间内的成员。房间排布：组员在 `ChatRoomCharacter` 中连续成块，块从组内 `order` 最小成员（配置里的第一个）当前位置开始，块内按 `order` 排序，新成员（`order=max+1`）自然追加在块尾，不再按页/排做交集或居中。锚点 X 取当前页**最上排**组员的格子中心（`CharX + Space / 2`，`Space = ViewWidth / min(人数, 5)`）平均值，Y 取最上排顶端，Zoom 取上排平均；**整组居中偏移必须按所有可见组员的画布视觉中心计算**，让下排成员围绕上排锚点摆放。只按上排算居中会把下排甩出屏幕，全员平均锚点会把整组拉到画面中央。跨页补画只在真正的双页房间生效（总人数 > 10；当前页人数可能因过滤少于 10，不能因此跳过），并跳过 `/focus`、`CurrentCharacter`、`DialogFocusItem` 等详情/对话状态，避免组员被画进玩家详情或物品预览。跨页时只在当前页已有该组组员时才补画缺员：组块连续，缺员要么全在本页可见组员之前（当前页是后 10 人），要么全在其后（当前页是前 10 人）；前者画在第一个可见组员的原生绘制点之前，后者画在最后一个之后，保持组内 `order` 层级；补画只画身体、不带名字。整组都不在本页则保持原样不补画，避免小组被画到没有成员的页面。组员的角色名原生可见者固定画在原槽位，整帧绘制结束后统一补画，避免被第二排背景/家具盖住。外观界面预览绘制整组（优先压制原生/其他 mod 对组员的重复绘制），编辑页带选框拖拽移动/四角缩放、滚轮缩放、面板行微调与「重置位置」，修改只写本地 Property，`确认并返回`/退出时才同步服务器并广播；编辑播报使用专属的「修改贴贴位置」文案，被动同步/成员变更不触发编辑播报。组面板新增「管理」页：列出不在房间（含下线/换房）的成员，任何在场组员都可踢出；移除时 `removeMember` 以操作者为 `by` 并递增版本，组长被踢时顺位给在场成员。被踢者回房后，若同 `gid` 的最新快照已不含自己且版本更新，`adoptLatestRoomSnapshot` 会清空其本地旧快照。组上限 20 人（`TIETIE_MAX_MEMBERS`）；成员列表 10 行/页、拉人 5 行/页、管理 10 行/页，成员行序号跨页连续。被其他道具拘束（`CanInteract()` false）时，物品菜单把贴贴的「挣扎」替换为「移除」，点击直接 `InventoryRemove`，不走挣扎小游戏；仅对未上锁的贴贴生效。新增带队（`snapshot.lead`）：成员列表每行可设/取消带队者（任何在场组员都能改）；贴贴带 `Effect: ["Leash"]`，带队者把自己的 `ChatRoomLeashList` 填上组内所有成员、组员把 `ChatRoomLeashPlayer` 指向带队者，换房时靠 BC 原生 `ChatRoomPingLeashedPlayers` 的 leash beep 把组员带到新房间（先退出到房间列表再进房也有效；离线、没戴贴贴、被 Tethered/Mounted/Enclose 困住或关闭 leashing 的成员不跟随；同组但暂在别房的成员也会被 beep 拉过来；手动离房只解除本次牵引，下次 beep 仍可能重新带上）。实现见 `src/assets/customTietie/leash.js`，离开房间时不要清 `ChatRoomLeashList`，否则 beep 发不出去。成员帧新增 `rotation`（-180..180，围绕画布自身几何中心旋转；对齐点只用于多人堆叠定位）：编辑页第 6 行步进 ±15°、滚轮 ±5°、`+`/`-` 循环，选框上方 `↻` 手柄可直接拖拽旋转；绘制在 `DrawImageEx` 阶段用 `MainCanvas` 2D transform 旋转身体（名字不转），选框/命中优先用 DrawImageEx 实际身体目标矩形（`bodyGeometries` + `geometryQuad()`/`geometryLocalPoint()`，身高缩放/上下裁剪/mirror/invert 后仍与模型对齐），缺失时回退 `memberQuad()`；旋转手柄由 `geometryHandle()`/`rotationHandle()` 统一。测试见 `tests/custom-tietie-*.test.cjs`。
- 修复掉线重连后贴贴组不再连续的问题：布局模型改为 `membership.mjs::collectMembers`（纯函数），严格规则不变（自己道具里的快照必须属于该组），但在进房/重连宽限期（`isTietieRoomGraceActive`）内，对「房间里最新组快照把他列为组员、自己道具里的快照还没落地」的角色补位，避免整组已按锚点铺开而该成员留在原生槽位。`ChatRoomSync` 后的「采纳组长快照」现在是带 20 秒截止的待办：`playerItem()` 未就绪时由 1s 轮询重试，不再因为外观晚到而永久跳过（重连后自己道具里的旧快照会因此补回，其他客户端看到的重排随之恢复）。测试 `tests/custom-tietie-membership.test.cjs`。
- 修复穿带前置条件的骨盆道具（如贞操带/快感管理内裤/训练腰带）时贴贴组进不去：BC R135 `ValidationGetPrerequisiteBlockingGroups` 会建临时 SIMPLE 角色并把真实 Appearance 道具引用套上去，遍历所有部位调用 `InventoryRemove`（含 `ItemMisc`），旧 hook 因此把共享贴贴道具的 `SCTGroup` 删掉，表现为短暂加入后退出。`InventoryRemove` hook 现在先通过 `removal.mjs::shouldCleanTietieRemoval` 判断真实玩家/在线角色且目标含 `ItemMisc`，跳过临时验证角色；测试 `tests/custom-tietie-snapshot.test.cjs`。
- 房间贴贴新增悬停光圈与逐像素身体点选（`render.js` / `roomPick.mjs`）：房间内有贴贴组时，悬停组员实际画出的身体会沿轮廓亮青色光圈（只标组员，普通玩家不亮）；点击被位移/旋转的身体转发 `ChatRoomCharacterViewClickCharacter`（ClickX/Y 为角色相对、未缩放坐标），透明处穿透到后面的人，原生格子与名字标签行为不变，跨页补画组员不可点。合成光圈按几何/来源画布缓存（500ms TTL）；开关 `tietieHaloEnabled` / `tietieBodyClickEnabled` 在设置 → 贴贴设置，说明见 `docs/usage-tietie.md`。光圈样式在「设置 → 贴贴设置 → 调整样式」独立页配置（颜色/粗细/发光/透明度，左侧当前角色实时预览；`customTietie/haloStylePage.js`，通用合成在 `halo.js`，默认值与钳制在 `lib/haloStyle.mjs`，房间与预览共用）。悬停时该角色固定在原槽位的名字标签保持原色、外描边改用光圈颜色。开关 `tietieGlobalHighlightEnabled`（高亮显示全局应用，默认关）开启后，绘制位置与原生槽位左上角相差 >2px 的身体也视为“被位移”（其他模组的贴贴，如 Echo），光圈与点击同样生效；名字高亮仍只处理本插件组员。房间帧的旋转/镜像只在 `ChatRoomCharacterViewDraw` 期间套用，对话框/资料页不再跟着转。
- 新增贴图加载范围（`playerLoadScope`，默认 `all`）：`无 < 自己 < 主人 < 恋人 < 白名单 < 好友 < 全部` 七档，设置 → 显示管理与刷新悬浮球面板都能切换；每档是前面所有关系的并集（主人=拥有关系双向，恋人=双向，好友档也包含白名单）。纯判断在 `src/lib/playerLoadScope.mjs`，`render.js`、`textureReadiness.js` 的异常保护、`refreshWidget.js` 三处统一在调用图片/动图缓存前拦截，范围外玩家贴图不进入下载队列；悬浮球显示「范围外未加载」且不可重试。测试 `tests/player-load-scope.test.cjs` + `tests/regression.test.cjs`。
- 新增房间贴图刷新悬浮按钮（`src/assets/refreshWidget.js`，仅聊天室显示）：34px 贴边半隐藏、悬停展开、垂直拖拽后吸附最近左右边缘，位置保存在本机 `SCA_refresh_widget_layout`。面板按贴图实际网址去重列出当前房间全部 SCA 贴图及状态（已加载/加载中/失败/已隐藏/已屏蔽/域名未信任/加载已关闭），同一张图被多个玩家/图层使用时只占一行并显示使用处数（悬停显示角色与图层，状态取最需处理的一档），支持单张或批量（仅加载中/失败）重试。重试会清空静态图片与 GIF/APNG/WebP 缓存、关闭串流 decoder、递增 URL 重绘代数使该层 canvas 失效，再只重绘受影响角色；面板新增「隐藏」：写入 `refreshWidgetEnabled=false`，先在面板提示「设置 → 显示管理」可重新打开，2.6 秒后收起；设置页显示管理新增同名开关，切换时广播 `SCA_refresh_widget_changed` 让悬浮球即时出现/消失，重登后保持隐藏。文档见 `docs/usage-refresh-widget.md`。
- 新增贴图背景移除：每图层 `RemoveBackground`（静态图专用），从四边取主色并只删除与边缘连通的近似色像素，保留主体内部封闭同色区；容差（0–255）与羽化（0–8）是全局设置（设置 → 图片控制），改动会清空处理缓存并重画房间角色。算法在 `src/lib/backgroundRemovalCore.mjs`（纯函数、Node 测试），缓存/异步处理在 `src/lib/backgroundRemoval.js`（2048px/4M px 上限、48 MiB 预算、`cacheGC` 清理、失败回退原图）；`render.js` 用 cutout 版本参与图层缓存 key，`textureReadiness` 把处理中算 `loading` 以保护 `HideOnlyWhenReady`。动图第一版不处理，开启时提示；刷新悬浮球重试同时 `resetCutout`。贴图工坊新增「自动去背」按钮，并在导入/导出/姿势矩阵中保留 `RemoveBackground` 字段。
- 新增图层蒙版（Texture Mask）：每图层 `MaskURL` / `MaskMode`（`keep` 只保留蒙版内 / `cut` 挖掉蒙版内），纯逻辑在 `src/lib/textureMask.mjs`（模式归一化、合成方式、`resolveMaskPlan`、尺寸限制、状态合并），加载/状态在 `textureReadiness.getMaskImage`（静态图走 `getCorsImage`，多帧 GIF/APNG/WebP 固定取第 0 帧），渲染在 `render.js` 的现有每图层 `tempCanvas` 内同一 transform 叠加 `destination-in/out`（不新增 canvas；眨眼、动图、去背、旋转/镜射、R135 layering 变换自动跟随）。蒙版未就绪/失败/未信任/超限（单边 8192 或 16M 像素）时本层不画，`getTextureStatus` 合并为 `loading`/`failed` 以联动 `HideOnlyWhenReady`。编辑页新增「蒙版」按钮与子页（`maskPanel.js`，DOM 输入 `CustomTextureMaskURLInput`，模式切换/清除/返回/域名信任；返回后蒙版与贴图一起保存）；导出配置版本升到 v8（导入不因版本拒绝旧配置），贴图工坊同步接受/保留 v8 与 `MaskURL`/`MaskMode`。刷新悬浮球显示「蒙版失败」并同时重试贴图与蒙版 URL。测试 `tests/regression.test.cjs`、`tests/texture-studio.test.cjs`。
- 蒙版编辑增强：新增可选字段 `MaskSources`（`image`/`custom`/`body` 可同时启用并合并）、`MaskShape`（兼容旧单选：图片/自定义/`bodyUpper`/`bodyLower`/`thigh`/`calf`）、`MaskParts`、`MaskPoints`/`MaskShapeWidth/Height`、`MaskFollowTexture` 及独立变换 `MaskOffsetX/Y`、`MaskScaleX/Y`、`MaskScaleLocked`、`MaskRotation`、`MaskMirrorH/V`。身体预设直接读当前角色 `C.DrawnAssets` 的 `BodyUpper`/`BodyLower`/`Head`/`Arms`/`Hands` 游戏原图并随体型/姿势/模组变化，定位走 BC `CommonDrawComputeDrawingCoordinates`（回退 500x1000 常量）；大腿/小腿按跪姿/站姿 alpha 分段，全身姿势无 `BodyLower` 时状态 `unavailable`，整层贴图不绘制。所有启用来源在统一角色坐标包围盒内按各自基准摆放后共用一组变换（仅单一图片保留 `MaskFollowTexture`）；多来源渲染先合成联合蒙版画布再一次性 keep/cut，覆盖层轮廓/手柄也按联合包围盒显示，并通过 `GLDraw2DCanvas`/`DrawCanvas` 捕获 GL atlas 与 Layering 平移避免错位。蒙版页顶部三页签为可叠加开关；多来源时 `MaskSourceTransforms` 为 `image/custom/body` 分别保存独立偏移/缩放/旋转/镜射（单来源继续用旧字段，字段与拖拽/手柄只作用于当前选中来源，主页面「调整：来源 ⇄」切换），覆盖层按各自布局画全部轮廓但只围绕当前来源显示控制框，画出新自定义形状或拖动只改该来源不动身体部位。身体部位选择页按 4 列分层排版并联动父子（选脚带左右脚、选小腿/大腿/下半身带全相关子部位，取消子部位同步取消父部位，全选子部位回填父部位）；`head / bodyUpper / armsLeft / handsLeft / armsRight / handsRight / bodyLower / hips / thigh / thighLeft / thighRight / calf / calfLeft / calfRight / feet / feetLeft / feetRight` 全部可任意组合（`hips` 取 `BodyLower` alpha 顶部到胯线之间，`bodyLower` 联动包含胯部）。点选立即写内存并标记预览，无确认按钮；选择页底部有「返回蒙版设置」按钮（再点「身体部位」也能返回），打开选择页时蒙版 URL 输入框隐藏（`positionEditPanelInputs` 使用 `maskInputsShowing`）。图层「确认」随 `tempTextureData` 一起把 `MaskSources`/`MaskSourceTransforms` 同步服务器。`textureValidation.js`、`editPanel.js`、`refreshWidget.js`、`inheritsGlobalFields` 与贴图工坊 core/app 全部保留/清洗新字段（含 `MaskSources`/`MaskParts`，多个源 URL 一并纳入刷新重试）；测试见 `tests/regression.test.cjs`、`tests/texture-studio.test.cjs`。
- 兼容 BC R135 `InventoryReplaceAppearance` 重建外观后 `DialogFocusItem` 脱节：新增 `src/assets/textureFocus.js::getLiveTextureItem`，自定义贴图的 Load/Draw/Click、编辑面板、列表/取消、导入导出、自由变换与 `serverSync` 统一按当前实际佩戴/制作预览中的同组同资产道具解析；蒙版功能建立在此之上。
- 新增独立「SCA 贴图工坊」`tools/texture-studio/`（`npm run studio`，端口 8081）：导入任意浏览器可解码原图，支持裁剪/擦除/还原/魔棒/液化（含袖子横向拉伸）、500×1000 角色画布参考图 1:1 对齐、默认模型参考由 `capture.html` 在客户端运行时生成（不打包 BC 素材，按姿势命名自动绑定；默认 Normal/H1000，可选体型/身高或复制当前登录角色身体）、网格/中线/锚点/吸附、键盘微调与撤销、32 姿势矩阵、v8 JSON 导入导出（兼容旧 `PoseSettings`/`StateSettings`，非姿势 `ActionSettings` 原样透传，保留图层全部蒙版字段（含形状/独立变换））及 URL/CORS 预检。几何与校验复刻 `render.js` / `textureValidation.js`，单测在 `tests/texture-studio.test.cjs`，说明见 `tools/texture-studio/README.md`。
- 新增「书签加载」安装方式（Bookmarklet）：`bookmarklet.html` 提供可拖到书签栏的 `javascript:` 链接，点击后向当前 BC 页面注入 `dist/assets/main.js`（Cloudflare 失败时依次回退 Netlify、GitHub Pages 镜像），无需油猴；刷新后需重新点击。README 中英文均已补充步骤。
- 兼容 BC R134 的属性校验重写：R134 的 `ExtendedItemInit` / `ValidationSanitizeProperties` 会调用 `ItemPropertiesValidate`，用已注册的 `PropertyData` 重建 `item.Property`，未注册键被静默丢弃（`Textures`、`Hide*`、`HideOverrides` 全丢，登录/收到道具后贴图消失）。新增 `src/assets/propertyValidationCompat.js`：启动时 `registerScaPropertyData()` 把 `Textures` / `Hide*` / `HideOverrides`（自定义贴图）与 `SCTGroup`（自定义贴贴）注册进 `PropertyData`，校验器按 `asset.Name` 收口，只处理本插件资产；`ItemPropertiesValidate` hook 保留为注册不可用时的兜底。注册失败（`PropertyData` 不可扩展、`PropertyDataEntry` 结构变化、`CommonDeepEqual` 缺失等）只告警，不中断启动。收道具与打开编辑框时用 `sanitizeTexturePreservingUnknown`（清洗已知字段、保留本版本不认识的字段），导入/导出仍用严格 `sanitizeTexture`，避免新旧客户端混用时丢新字段。`Hide` / `LockedBy` 等原生字段仍走 BC 校验，调用方 `omit` 的字段不还原。R133 及更早没有 `PropertyData` 时注册直接跳过，hook 行为等价于原样输出。
- ExtensionSettings 只保存 `ShuangCustomAssets` 偏好/白名单，不再保存外观或订制备份。外观与订制备份存入浏览器 IndexedDB（`ShuangCustomAssetsBackups` / store `backups`，按账号 `MemberNumber` 隔离）；无 IDB 记录时会一次性迁移旧 `ShuangCustomAssets.appearanceBackup` 与 `ShuangCustomAssetsCraft`，随后删除/清空旧字段。登录校验前捕获原始资料，资产就绪后恢复；正常删除更新 IDB 备份，冲突槽位保留但不覆盖。导入导出备份仍为 `ShuangCustomAssetsBackupFile` JSON，导入先校验全部记录再覆盖 IDB。实现见 docs/architecture.md。
- 槽位采用 Canvas 顺序布局，与其他页面一致；方形放大镜悬停预览，加载失败改为警告图标，支持批量删除模式；取消恢复优先级，导入超限不再部分写入，姿势字段统一校验。
- 隐藏设置新增「贴图异常保护」道具属性 `HideOnlyWhenReady`：开启后只要有贴图未就绪、加载失败、域名不可信或被屏蔽就不写入 `Property.Hide`，保留原服装；就绪后自动重算并完整刷新角色。**默认开启**（`DEFAULT_PROPS`/`BaselineProperty` 为 `true`，老道具缺字段按开启处理，导入旧配置同样默认开启）；玩家手动隐藏（`Visible=false`）或未配置 URL 的贴图状态为 `none`，不参与判定，不会因此触发保护。
- 隐藏设置新增「详细调整」：每个分类行右侧独立入口，按分类分页列出全部部位组，逐组设置 `HideOverrides`（true 强制隐藏 / false 强制显示）覆盖分类开关；切换只在本机预览，确认后统一同步一次，返回/退出还原进入前快照。分类存在覆盖时外层按钮显示「部分」；悬停部位组显示当前穿戴物品名（优先本地化描述，空部位灰色显示「无」）；异常保护说明改为可换行的大字号悬浮提示。
- 设置页从 Y=75 加宽，五区锚点导航（主控制 / 显示管理 / 贴贴设置 / 图片控制 / 缓存管理）及 200px 自定义贴图数量摘要（进度条按 BC 200 个自制槽位上限显示当前 `Player.Crafting` 里自定义贴图道具个数，不按字节）；独立插件总开关与加载贴图开关，停用插件拒绝他人新增/修改自己的贴图；缓存管理导入/导出外观与 Craft JSON 备份（导出/导入为异步，备份本体在 IndexedDB）。他人管理页可快捷封锁佩戴者。登入还原前重建 Craft 索引，残缺登入/验证结果不覆盖完整备份。
- 编辑页保留原始 MouseX/MouseY 差值「移动」与缩放「拖移」两个 100×40 按钮，和任意变形互斥；缩放拖移每像素 0.5%，支持等比与独立 XY，旋转保留 BAR。BAR 使用 SCA_slider.png 缩为 35px；数量摘要带底框与线性进度条。
- 实验任意变形：编辑页新增独立按钮，支持中心缩放/旋转与平移，仅当前编辑角色/物件/图层启用；与旧移动/拖移互斥。不可见/未信任或无有效绘图捕获时不画框；最小边长约 32 CSS px，启用工具时恢复旧零/极小尺寸。
- 清理完成：数量摘要只读取 `Player.Crafting` 实时计数，不再计算备份字节或 hook ServerSend；拖曳鼠标/触控共用开始/结束处理；移除旧容量词条与重复封锁按钮分派。
- 新增全局贴图下载队列（`src/lib/downloadQueue.js`）：静态 `<img>` 与动图嗅探 fetch 共用可配置下载单元，`textureDownloadConcurrency` 默认 4、范围 1–16（设置 → 图片控制可改），FIFO 等待、任一请求结束立即取下一个；超时从拿到下载单元才开始计时（下载超时默认 60 秒，`settingsVersion: 2` 把旧默认 15 秒一次迁移到 60 秒），超时错误码 `TEXTURE_DOWNLOAD_TIMEOUT` 独立打印「贴图下载超时」；下载超时会把任务放回队列末尾并重新计时，最多重试 3 次（初始 1 次 + 3 次重试），404/CORS/大小超限/解析等其它失败不重试；关闭下载导致的 active abort 归类为 disabled；固定插件资源不进队列；批量取消/重置先标记条目完成再释放槽位避免误发新请求。测试见 `tests/regression.test.cjs`。
- 图片下载有超时/大小限制，动图解码有单图和全局预算；关闭动图跳过完整 JS 解码。超出 64M px 解码预算的 Animated WebP 不再直接失败，改走串流模式：保留压缩数据与 ImageDecoder，LRU 缓存 4 帧（第 0 帧钉住）+ 1 帧「上一次画出的帧」，预取 3 帧、未就绪时保留上一帧并在 16 ms 后快速重绘；帧时长读 ANMF 头。单张 720×1280×84 帧从 295 MiB 降到约 38 MB，代价是每帧约 10 ms 解码。翻译引擎、字库及教程结构集中 src/i18n/，支持 TW/CN/EN/DE/FR/RU/UA；字库按语言拆分于 src/i18n/locales/，messages.js 仅汇出目录；教程保存 key 并在绘制时翻译，旧 L(cn,en) 标签经字库映射沿用七语。npm test 运行回归测试。
- Rollup 输出 dist/assets/main.js + 内容哈希应用模块，SDK 随包，入口在载入相依模块前检查同名 SDK 注册（等待游戏后再次检查）；旧 shuang-assets.js 保留相容入口，构建复制 PNG 资源。部署整个 dist。
- 用户支持入口：Discord `https://discord.gg/vdhWjMpm8C`（永久邀请）。README 中/英加「帮助与反馈」段（报 bug 模板要点），两个 loader 加 `@supportURL`，邀请链接集中在常量 `SUPPORT_DISCORD_URL`；设置页新增「关于」页（项目名 + 版本 + 标语、开发成员头像卡 `DEV_MEMBERS = ["叶霜", "Likulisu"]` 不翻译、联系我们 Discord 按钮 + 邀请地址、页脚 MIT / 仓库链接；七语 key `settings.about` / `about_tagline` / `credits` / `contact` / `contact_help` / `join_discord`），主控制里临时的两行已移除。服务器侧结构为 6 分类 14 频道、4 个论坛频道带标签、`#rules`/`#faq`/`#download` 置顶、`#bug-reports` 置顶模板帖、AutoMod 两条、`#changelog` webhook。
- AssetManager 使用 SCA_INFO 安装标记限制自定义资产：未安装插件的目标角色不在道具列表显示贴图资产，操作来源也必须已广播 SCA 标记；标记按 MemberNumber 缓存，避免 BC 替换角色对象后误判，离房时清除。

- PlayScript UUID 联动与「SCA 道具禁声」（`src/assets/playScriptBridge.js`、`src/assets/playScriptEventPanel.js`，已移除旧版 `PlayScript.ItemEvent`，已对齐 PlayScript `1.14.325.1.179` v1 定稿）：动态检测 `Number(globalThis?.PlayScript?.scaEventVersion) >= 1`；配置阶段经 `window` `CustomEvent("SCA:PlayScript:setup", { detail: { v: 1, uuid, label } })` 请求打开编辑器（`label <= 80`），运行阶段仅在穿戴者端状态实际变化后派发 `SCA:PlayScript:trigger`（`group` 传当前实际穿戴组，`ChatRoomSyncItem` 跳过自己回显，同步**前**调用 BC 原版 `ChatRoomHideIdentity(actor)` 暂存匿名判断，找不到操作者同样省略 `actorUid`；无原版函数时回退操作前盲度 `>= 3`）。UUID 采用 101 位 `BigInt` 扩展雪花算法（41 位相对纪元时间戳 + 32 位完整 `MemberNumber` + 12 位同毫秒序号 + 16 位随机盐）输出十进制纯数字字符串，校验允许最长 256 字符并拒绝控制字符，懒生成并就近存在 `Textures[i].PlayScriptEvents.{show,hide}`、`RestraintStates[i].eventId` 与顶层 `RestraintDisableEventId`，随 v8 导入导出/Craft 白名单/PropertyData/贴图工坊完整保留且导入绝不触发 `trigger`。新增道具禁声开关 `Property.MuteBroadcast`（仅拦截 SCA 自身 `SCA-itemedit` 信标与动作限制 `Emote` 播报，不影响 PlayScript 剧本与原生消息）。分散式 UI：主列表左上角禁声开关 + 显隐按钮绑定角标与悬停 UUID，图层编辑页「剧本事件」独立子页，动作限制列表底部停用事件条与编辑页启用事件行（新生成/清除均立即静默持久化防丢，新建未保存捆法自动先存，无 PS 时已有 UUID 只读查看并可复制）。测试见 `tests/regression.test.cjs`、`tests/texture-studio.test.cjs`。
- HTML 使用手册 `docs/tutorial.html` 目录改为分层结构（主章节 + 小功能子项，支持搜索过滤、滚动高亮与侧栏自动跟随），并补充动作限制列表/编辑/房间效果、批量姿势与表情配置、贴图加载范围、贴图加载代理、图层蒙版（编辑页/身体部位多选）、贴图工坊、贴贴成员/管理页等实机截图；截图继续压缩为 WebP data URI 内嵌，原图保留在 `docs/tutorial-images/`。
- HTML 使用手册新增「按步骤详细教程」章节（第 03 节，后续章节顺延；19 张带批注截图全分辨率 WebP 原图存于 `docs/按步骤详细教程/`，缩小版存于 `docs/tutorial-images/steps/` 并内嵌 data URI）：物品栏装备道具 → 添加贴图 → 对齐位置 → 身体部位蒙版只保留右腿 → 批量配置并腿姿势 → 保存并检查两种站姿；目录与 hero 增加入口。

### 技术要点 / 关键结构
- **入口**：`src/main.js`（HookManager 注册所有 hooks）
- **贴图逻辑**：`src/assets/customTexture.js`（asset 定义、extended hooks、Load/Click/Draw）
- **模块拆分**：`src/assets/`（constants / state / editPanel / listView / render / importExport / dialogHooks / hideArray / serverSync / loginBadge / cdnFallback / tutorial / modTag / settings）+ `src/lib/`（gifPlayer / gifAnimationLoop / refreshScheduler / utils / modTag）
- **构建**：rollup 输出 ES 模块，版本号 tag-based（`git describe --tags`），`package.json` + `rollup.config.js`
- **UI 偏好**：设置页使用 HTML/CSS；贴图管理按用户要求使用 Canvas，与其他道具页面一致，绘制与点击共用布局
- **配置版本**：导入导出有 version 字段（当前 v8，含动作设置 `ActionSettings` 与图层蒙版 `MaskURL`/`MaskMode`），改动需配套迁移逻辑（v8 将旧 `PoseSettings`/`StateSettings` 迁入 `ActionSettings`，蒙版字段随图层保留）
- **兼容性**：配置需兼容旧数据导入（Load 钩子做字段迁移）；canvas 绘制与 DOM 输入框生命周期挂在道具 Load/Draw/Exit 钩子上

### 已知坑（踩过，别再踩）
- **拖曳与 Canvas**：旧变形框曾在实机错位。新实验模式由 render.js 捕获当前编辑角色/物件/图层几何，通过 DrawCharacter 内最终 DrawImageEx 的 SourcePos/目标尺寸/上下文矩阵映射到 SVG，反矩阵处理指针。GLDraw2DCanvas 捕获当前贴图实际 atlas 偏移（含 ECHO 扩画布），排除眨眼。 不 hook 原生 Canvas；受控浏览器已验证，仍待完整游戏测试。原始移动/拖移保留。
- **Crafting 校验**：BC 的 `CraftingValidate` 用 `typeof value !== typeof baseline[key]` 校验，删字段会导致老配置被静默丢弃 → 删字段时必须留兼容字段 + Load 钩子迁移。
- **R132 noarch 属性丢弃**：R132 的 `CraftingUpdateFromItem` 把 noarch 道具的 `craft.TypeRecord` 强写为 `{}`（R131 只在道具自身有 TypeRecord 时才写，noarch 保持 null），而 `ExtendedItemSetOptionByRecord` 收集允许字段的循环跳过 NoArch 选项 → 传入非空 TypeRecord 时，`Textures` / `Hide*` 等 baselineProperty 字段被判非法丢弃（控制台报 "Ignoring unsanctioned/invalid item properties"），预览刷新与佩戴时配置不生效。解法：app.js hook `InventoryCraft`，把本插件道具的空 TypeRecord 归一为 null（对 noarch 而言 {} 与 null 语义一致）。
- **R134 图像缓存与“模型加载不出来”**：R134 把 BC 的 `DrawImageCache` / `GLDrawImageCache` 改为 `fetch`（`accept: image/*`）+ Content-Type 校验 + Cache API（只缓存 `location.origin`）。若服务器把图片以 `text/html` / `application/octet-stream` 等非 `image/*` 返回，或跨域响应没有 CORS，BC 会打印 `Expected an image, got ...` / `Failed to load image`，基础角色资源可能整片空白。SCA 的用户贴图与动图走自维护的 `new Image()` + canvas 管线（`getCorsImage` / `gifPlayer`），不经过 BC 的 `GLDrawImageCache`，因此不受该缓存故障影响；只有插件 logo / 道具预览图标等静态资源走 BC 的图片管线。SCA 的 CDN 已确认返回 `Content-Type: image/png` 且 Cloudflare 带 `Access-Control-Allow-Origin: *`。
- **R134 自定义属性被校验清空**：R134 起 `ExtendedItemInit` 和（非扩展道具的）`ValidationSanitizeProperties` 都会调用 `ItemPropertiesValidate`，它只把 `PropertyData` 里注册过的键写进返回的 `value`；未注册键既不报错也不保留。任何靠 `BaselineProperty` 存自定义字段的模组都会在 `ItemPropertiesDecompress` → `ExtendedItemInit` 时丢字段，`NoArch.Init` 随后只补默认值。解决方式是启动时 `registerScaPropertyData()` 把本插件字段注册进 `PropertyData`（校验器按 `asset.Name` 收口，其他资产原样放行），让它们走 BC 正规的校验/压缩流程；`ItemPropertiesValidate` hook 保留为注册不可用时的兜底。注册依赖 BC 内部结构（`PropertyData` / `PropertyDataEntry` / `CommonDeepEqual`），失败时必须只告警并降级，不能中断 `start()`。
- **离线踢人同步**：踢人只写操作者自己道具里的快照；离线目标收不到 `SCT_Leave`。目标回房时 `adoptLatestRoomSnapshot` 会比较同 `gid` 的最新快照：若已不含自己且版本更新，就清空其本地旧快照，避免被旧组拉回。不要只依赖即时消息。
- **DialogDraw 复用 DrawCharacter 触发房间补画**：BC 的角色交互页走 `DialogDraw`，其中会 `DrawCharacter(Player)` / `DrawCharacter(CurrentCharacter)`；这些调用也会进入全局 `DrawCharacter` hook。若跨页补画的外层 after 分支只判断 `CurrentScreen === "ChatRoom"`，就会在对话框里再画一次组员，且 `drawLast` 会包含他们。所有房间定位/补画/名字处理必须限定在 `ChatRoomCharacterViewDraw` 期间（`inRoomCharacterViewDraw` 标记），对话框中的 `DrawCharacter` 直接放行。`DialogDraw` 本身只重画 Player + 目标，上一帧残留的补画组员用房间背景重铺清除。
- **R134 ChatRoomActiveView.Draw 抓原始引用**：R134 的 `ChatRoomViews` 在脚本加载时把 `ChatRoomCharacterViewDraw` 的原始函数存进 `ChatRoomViews.Character.Draw`；之后 hook 全局 `ChatRoomCharacterViewDraw` 只替换全局变量，`ChatRoomActiveView.Draw()` 仍调用对象里的旧函数，导致 view draw hook、name queue、跨页补画计划全部不触发。`src/assets/customTietie/render.js` 的 `bindCharacterViewDraw()` 在每帧 `ChatRoomUpdateDisplay` 把 `ChatRoomViews.Character.Draw` / `Click`（及已激活的同一对象）重新指向 hook 后的全局函数；Click 不重绑时点击 hook 同样不会触发。
- **R133 与 bc-asset-manager 的 patchFunction 锚点**：@sugarch/bc-asset-manager(<=1.4.3) 内置的 `GLDrawLoadImage`(crossOrigin) 与 `ItemColorLoad`(ColorGroups.csv 路径) 补丁锚点在 R133 已失效，启动时报 "ModSDK: Patching ...: Patch ... not applied"。`build/assetManagerCompat.cjs` 由 rollup 插件 `asset-manager-r133-compat` 在打包时作两件事：更新 `ItemColorLoad` 的锚点文字（R133 起路径不再带 `AssetFamily`），并给这两处 `patchFunction` 的补丁表包一层**运行时过滤** —— 只把「当前游戏函数源码里仍然存在」的锚点交给 ModSDK，失效的丢弃并留一条 `console.debug` 线索（取源码优先用 ModSDK 记录的 `original`，避免别的 mod 已把全局换成 router）。因此同一份产物在 R132（锚点仍在，crossOrigin 补丁照常生效）与 R133（锚点消失，自动跳过）都正常；函式库自行修好后自动退化为原样传递，转换幂等。本插件图层均 `AllowColorize:false`，ItemColorLoad 那条注入本身对本插件无功能影响。
- **制作页直接改贴图保存不上**：BC 的 `CraftingUpdateFromItem`（退出扩展对话框时调用）和 R134 的 `CraftingSerialize`（真正写服务器时）都会用 `ItemPropertiesGetBundleProperties` 的 `allowedProperties` 过滤属性——它从 `ExtendedItemInitPropertyIgnore`、`Effect`（IsLeashed）、兼容键（`LayerOverrides` / `wceOverrideHide`）、扩展选项的 `baselineProperty` 以及 `TypeRecord` / `OverrideHeight` 收集，**不会**自动包含 `PropertyData` 注册键。因此即使 R134 下已注册 `Textures` / `Hide*`（见上一条），它们仍必须出现在 `baselineProperty`，或被 `setupCraftingPropertyCompat` 补进白名单；一旦制作页里取不到 NoArch 数据（或 `baselineProperty` 没带上）仍会被静默丢掉；而 `syncItemToServer` 原本在 `CurrentScreen === "Crafting"` 时直接 return，槽位里一直是最初打开对话框时的旧配置，表现为「直接修改不保存，导入/新建才有效」。修复在 `propertyValidationCompat.js` 的 `setupCraftingPropertyCompat`（白名单兜底补自家字段、尊重 omit）与 `serverSync.js`（编辑时把字段写回 `CraftingSelectedItem.ItemProperty`，并在 `CraftingUpdateFromItem` 之后补写一次）；回归用例见 `tests/regression.test.cjs` 的 crafting 两条。
- **超过 18 层的 Textures**：`validateTextures` 不截断、不返回 error，原样保留（避免 BC 的 `ServerAppearanceLoadFromBundle` 因 `updateValid=false` 自动把截断结果回写服务器）。当前版本的渲染、列表、刷新悬浮球、`allTexturesReadyForHide` 与设置页未信任域名扫描都只使用前 `MAX_TEXTURE_COUNT` 层。
- **Block 拦截**：贴图需 `Block=[]` + `InventoryGroupIsBlockedForCharacter` 豁免，避免被其他道具 Block。豁免按「当前聚焦组」生效：非聚焦组的 Activity / Struggle / PrivateBed / Pandora 等调用不受影响；聚焦组内的调用仍会豁免（保证贴图在 Block 组里可打开/使用），不要把注释理解成「这些路径完全不碰贴图」。
- **拖拽卡顿**：`CharacterRefresh` 节流 200ms，拖拽场景需独立更短的刷新间隔。
- **CDN 多源 fallback**：固定资源（logo、警告图）按入口源优先，失败时按清单顺序尝试其余镜像（`src/lib/mirrors.js`：Cloudflare Pages、Netlify、GitHub Pages）。单源使用 5s 超时（`FIXED_ASSET_TIMEOUT_MS`），避免黑洞源把后续镜像等待放大 N 倍。
- **图层底图 404**：贴图靠 AfterDraw 手绘，图层本身没有服务器 PNG。BC 会为每个 `HasImage` 的图层请求 `<Group>/<AssetName>_LayerN.png` → 全部 404。解法：afterLoad 里给每层设 `HasImage=false`（AfterDraw 与 HasImage 相互独立，仍照常逐层触发），比映射 1x1 透明 PNG 更干净。
- **图层数量**：改 `MAX_TEXTURE_COUNT`（constants.js）即可，LAYER_NAMES / asset.Layer / 分页 / 导入上限全部由它派生；教程数字文案位于 src/i18n/locales/<语言>.js，修改上限时需同步。

### 部署 / 分发
- Netlify（`netlify.toml`）+ Cloudflare Pages 双源分发。
- 油猴脚本：`loader.user.js`（发布版）/ `loader.dev.user.js`（开发版）。

---

## 行业通用规则

### 4. 代码质量
- 保持代码简洁，不过度设计（YAGNI 原则）。
- 遵循项目现有代码风格与命名规范。
- 单个函数/方法不超过 50 行，超过考虑拆分。
- 避免魔法数字，使用有意义的常量。

### 5. Git 操作规范
- 只有用户明确说「幫我推送」时才可 push；本地 commit 不代表授权推送。
- 禁止未经用户确认执行 `git push --force`、`git reset --hard`、`git clean -f` 等破坏性操作。
- 禁止直接 push 到 `main` / `master` 分支。
- 提交前进行 `git diff` 检查，确认变更内容。
- Commit message 遵循约定式提交（Conventional Commits）。

### 6. 安全规则
- 绝不硬编码密钥、Token、密码等敏感信息。
- 对用户输入和外部 API 返回数据做校验和转义。
- 不引入已知有漏洞的依赖版本。

### 7. 文件操作规则
- 优先编辑已有文件，不随意创建新文件。
- 删除文件前确认未被引用。

### 8. 错误处理
- 外部 API 调用、文件 I/O 必须处理异常。
- 错误信息清晰可调试，但不对用户暴露内部实现细节。

### 9. 测试规则
- 新增功能同步编写测试用例。
- 修改核心逻辑后运行已有测试，确保不引入回归。

### 10. 依赖管理
- 添加新依赖前评估是否必要，优先使用已有依赖。
- 锁定依赖版本（lockfile）。

### 11. 性能与可维护性
- 避免不必要的重复渲染和重复计算。
- 注释解释"为什么"而非"是什么"，复杂逻辑必须加注释。

### 12. 兼容性
- 前端代码明确支持的浏览器版本范围。
- API 接口变更考虑向后兼容，避免破坏性变更。
