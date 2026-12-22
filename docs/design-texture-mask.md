# 贴图蒙版（Texture Mask）设计稿

> 状态：已实现（配置版本 v8）；已按 BC R135 源码复核（2026-12-21，见第 11 节）
> 分支：`docs/texture-mask-design`
> 目标：给「自定义贴图」的每个图层增加一个可选的 PNG 蒙版，让一张贴图只显示在某形状内，或在该形状处被挖空。
> 配置版本：实现时从 v7 升到 v8（字段可缺省，旧数据不需要迁移）。

## 1. 结论

**走离屏 canvas 合成，不走 BC 原生 `AssetLayer.TextureMask`。**

原因：

| 方案 | 可行性 | 问题 |
|---|---|---|
| BC 原生 `AssetLayer.TextureMask` | 需要把 SCA 的每个伪图层变成真实资产图层 | SCA 是 noarch 道具 + 18 个伪图层，没有 18 个真实 AssetLayer；原生遮罩按「组」而不是按「SCA 图层」生效；原生图片管线绕过 SCA 的 CORS/代理/超时/GIF/去背/状态管理 |
| `DrawImageEx` 的 `TextureAlphaMask` | 可以传蒙版 URL | 蒙版由 BC 的 `DrawGetImage` 加载，不走 SCA 的代理与超时；`DrawCacheTextureAlphaMasks` 没有淘汰；无法和 SCA 的动图帧、去背结果、加载状态保持一致 |
| `AlphaMasks` 矩形 | 可以传矩形 | 只能矩形，不能任意 PNG 形状 |
| 离屏 canvas 合成 | 完全可控 | 直接在现有图层 canvas 上再画一次蒙版，不新增 canvas |

和 Echo 的 `PartsMask` / `生化人体` 是同一类做法，但 SCA 只需要「一张贴图 + 一张蒙版」的单层合成，不需要按组重画整个身体。

## 2. 产品语义

### 2.1 一个图层一个蒙版

每个 SCA 图层可以带一张蒙版：

```js
{
  TextureURL: "https://.../texture.png",
  MaskURL: "https://.../mask.png",
  MaskMode: "keep" // 或 "cut"
}
```

- `keep`：只保留蒙版 alpha **不透明**的地方（`destination-in`）。
- `cut`：把蒙版 alpha **不透明**的地方挖掉（`destination-out`）。
- 蒙版为空、未配置、贴图隐藏（`Visible=false`）或图层未配置 URL 时，完全走现有逻辑，不做任何合成。

### 2.2 蒙版跟随贴图

蒙版按贴图在画面上的目标尺寸拉伸，并套用与贴图相同的缩放、旋转、镜射、偏移。

- 用户按「图层蒙版」理解：贴图移动，蒙版跟着移动。
- 推荐上传与贴图同尺寸、同宽高比的蒙版；不同尺寸会被拉伸，编辑页给出提示。
- 不做单独的蒙版偏移/缩放，避免 UI 和缓存 key 膨胀。需要精确对位就按同尺寸导出。

### 2.3 只使用 alpha 通道

蒙版 PNG 必须有透明通道：

- 形状用「不透明像素」表示；
- 透明像素表示不遮/不保留；
- 纯黑白、没有透明通道的图片不会按颜色生效：`keep` 会保留全部，`cut` 会挖掉全部。

编辑页和文档必须明确写这一点。后续可加 `MaskChannel: "luminance"`，第一期不做。

### 2.4 静态蒙版，动图取第一帧

- 蒙版优先走 `getCorsImage` 静态图片管线；若蒙版本身是多帧 GIF/APNG，先经 `getAnimatedImage` 判定并固定取第 0 帧（`resolveAnimatedFrame(entry, 0).canvas`），不要直接把动画 `<img>` 画进合成（浏览器可能画当前帧，不保证第 0 帧）。
- 动图贴图 + 静态蒙版是支持的：每帧先合成蒙版，再变换。
- 第一版不做逐帧蒙版。

### 2.5 只遮自己，不做全局遮罩层

第一期只影响当前 SCA 图层。

“让一张贴图遮住其他 SCA 图层/原版身体”是另一个功能：需要处理图层顺序、循环引用、跨玩家同步和 Hide 的交互。本期不做，文档末尾列为后续方向。

## 3. 数据模型

### 3.1 新增字段

`src/assets/constants.js` 的 `DEFAULT_TEXTURE`：

```js
MaskURL: "",       // 蒙版图 URL，空 = 无蒙版
MaskMode: "keep",  // "keep" | "cut"
```

`PoseSettings` 中的每个姿势对象也允许带这两个字段；`resolvePoseParams` 已经按「全局 + 姿势覆盖」合并，新增字段自动继承。

### 3.2 校验

`src/assets/textureValidation.js`：

- `MaskURL`：字符串，`trim()`，最长 1000，和 `TextureURL` 一致。
- `MaskMode`：只接受 `"keep"` / `"cut"`，其他值回退 `"keep"`。
- `sanitizeRenderParams` 负责全局和姿势对象的清洗。
- `sanitizeTexture` / `sanitizeTexturePreservingUnknown` 自动覆盖新字段：
  - 严格导入导出：白名单包含新字段；
  - 收道具/服务端同步：保留未知字段的机制不变；
  - 旧版本客户端收到新字段时按未知字段保留，不会被永久洗掉。

### 3.3 版本与迁移

- 导出配置 `version` 从 `7` 升到 `8`。
- 导入不因版本号拒绝旧配置。
- 旧数据没有 `MaskURL` / `MaskMode`：`sanitizeRenderParams` 补默认值，渲染路径判断 `MaskURL` 为空直接跳过。
- 不需要新增 `PropertyData` 键：`MaskURL` / `MaskMode` 位于已有的 `Textures` 数组内部，R134 的属性注册已经覆盖 `Textures`。

## 4. 渲染设计

### 4.1 管线

```mermaid
flowchart LR
  A[解析全局/姿势参数] --> B{TextureURL 有效且已加载?}
  B -- 否 --> Z[本帧不画 / 等回调重绘]
  B -- 是 --> C{MaskURL 配置?}
  C -- 否 --> D[现有贴图 canvas 流程]
  C -- 是 --> E{蒙版已加载?}
  E -- 否 --> Z
  E -- 是 --> F[按现有变换绘制贴图到图层 canvas]
  F --> G[同一 canvas 上按 MaskMode 再画一次蒙版]
  G --> H[drawCanvas / drawCanvasBlink]
  D --> H
```

### 4.2 修改点

`src/assets/render.js` 的 `renderTexture`：

1. `resolvePoseParams` 之后读取 `params.MaskURL` / `params.MaskMode`。
2. 域名检查与现有 `TextureURL` 一致：`isUrlAllowed(params.MaskURL)`；不可信域名按失败处理（本层不画），并在编辑页显示原因。
3. 蒙版地址走 `resolveTextureImageUrl` + 统一的 `resolveMaskPlan(params)`：
   - 先经 `getAnimatedImage` 判定；多帧时用第 0 帧 canvas，否则走 `getCorsImage(maskUrl, () => queueOneShotRefresh(C), true)`；
   - 复用现有代理策略、超时、大小限制、失败缓存；
   - 未就绪时本帧直接返回，并注册一次补画回调。
4. 贴图（含去背后的 cutout、动图当前帧）照现有逻辑画到每图层的 `tempCanvas`，变换（缩放、旋转、镜射、透明度、包围盒）保持不变。
5. 在同一 `tempCanvas`、同一套 transform 里：
   - 先把 `globalAlpha` 恢复为 `1`（否则 `displayOpacity` 会被乘两次）；
   - 设 `globalCompositeOperation = MaskMode === "cut" ? "destination-out" : "destination-in"`；
   - 用与贴图相同的 `-width / 2, -height / 2, width, height` 参数 `drawImage(maskImg, ...)`；
   - `restore()` 会恢复合成模式，不会污染后续图层。
6. 之后照旧 `drawCanvas(tempCanvas, ...)` / `drawCanvasBlink(...)`。
7. 去背（`RemoveBackground`）只作用于贴图源图；蒙版在去背之后叠。
8. 眨眼画布（`drawCanvasBlink`）与 BC R135 的 layering 变换（`CommonDrawWithLayerTransforms` 包在 `drawCanvas` 外层）都直接复用这份 `tempCanvas`，蒙版自动跟随，不需要额外处理。

这样蒙版和贴图共用同一个 canvas，几何完全一致，不需要额外的源尺寸 canvas。

### 4.3 缓存与内存

- 不新增任何 canvas：蒙版直接画在现有每图层的 `tempCanvas` 上。
- `currentParams` 追加：
  - `MaskURL`；
  - `MaskMode`；
  - `getTextureRenderEpoch(maskUrl)`（刷新/重试时清缓存并递增，否则同一 URL 重载后不会重绘）；
  - 蒙版自然尺寸（`naturalWidth × naturalHeight`），用于蒙版加载完成后触发一次重绘。
- 蒙版图片由 `getCorsImage` 解码并缓存；同一 URL 被多个图层使用时只解码一份。
- 限制：
  - 蒙版单边不得超过 8192，像素数不得超过 16,777,216；
  - 超过时本层不画，编辑页显示「尺寸过大」；
  - 解码内存无法在下载前避免，但超限图片不会被合成进图层。
- 静态贴图参数不变时命中原有缓存，不会重复合成；只有参数变化才重画。

### 4.4 性能影响

| 场景 | 额外开销 |
|---|---|
| 未配置蒙版 | 0：所有判断都在现有渲染路径开始处，直接跳过 |
| 静态贴图 + 静态蒙版 | 首次加载/改参数时多一次 `drawImage`；正常帧 0 |
| 动图贴图 + 静态蒙版 | 每个动画帧多一次 `drawImage`（和贴图同尺寸） |
| 编辑页拖拽预览 | 每次预览刷新多一次 `drawImage` |
| 内存 | 不新增 canvas；只多一份蒙版图片解码，多个图层共用同一 URL 时共享 |
| 刷新/重绘 | 不额外注册动画计时器；蒙版就绪只排一次补画 |

真正可能拖慢的只有两种情况：

1. 蒙版本体是超大 PNG，解码占内存；
2. 蒙版贴在动图上，每帧都要多合成一次。

第一种用尺寸上限和编辑页提示控制；第二种按现有动图帧率发生，成本是每帧一次同尺寸 `drawImage`，量级远小于重新解码或整角色重画。

### 4.5 加载、失败与保护

`src/assets/textureReadiness.js` 的 `getTextureStatus`：

- 贴图本身状态先按现有逻辑算。
- 如果配置了 `MaskURL`：
  - 域名不可信 → `"failed"`；
  - `getCorsImage` 失败 / 图片宽度为 0 → `"failed"`；
  - 未加载完成 → `"loading"`；
  - 都就绪 → 继续看贴图状态。
- 蒙版失败时，本图层 `getTextureStatus` 返回 `"failed"`，`allTexturesReadyForHide` 会保留原服装，符合「异常保护」的既有语义。
- 渲染层遇到「蒙版已配置但未就绪」时本帧不画；不做「失败就画无蒙版原图」的回退，避免用户以为蒙版生效了。

`src/assets/refreshWidget.js`：

- 面板条目增加 `maskUrl`；
- 重试时同时 `resetCorsImage(maskUrl)`、`invalidateTextureRenderCache(maskUrl)`；
- 状态文案区分「贴图失败」和「蒙版失败」，或在同一行追加「蒙版失败」。

## 5. 编辑界面

### 5.1 入口

编辑图层页右侧按钮行新增「蒙版」按钮：

- 位置建议在「背景移除」右侧空位（`1435,560` 行附近，具体坐标实现时按现有布局微调）；
- 未配置时白底，配置后绿色；
- 点击进入蒙版子页，不直接修改数据。

### 5.2 蒙版子页

建议用 `state.maskEditing` 布尔值控制，不改现有 `currentView` 的列表/隐藏页语义：

- 顶部标题「蒙版」；
- 蒙版 URL 输入框：新增 DOM input `FIELD_MASK_URL = "SCA_MaskURL"`，复用 `URL_BOX_*` 坐标；
- 域名信任按钮：和贴图 URL 一样，未信任时显示；
- 模式两个按钮：
  - 「只保留蒙版内」（`keep`）；
  - 「挖掉蒙版内」（`cut`）；
- 状态行：未配置 / 加载中 / 已就绪 / 加载失败 / 域名未信任 / 尺寸过大；
- 提示文字：
  - 「蒙版按透明度生效；纯黑白图无效」；
  - 「建议与贴图同尺寸/同宽高比，否则会被拉伸」；
  - 「动图蒙版只使用第一帧」；
- 「清除蒙版」按钮：清空 `MaskURL`，画布缓存一起释放；
- 「返回」按钮：回到图层编辑页；
- 进入蒙版子页时隐藏贴图 URL 与全部数值输入框，只保留蒙版 URL 输入框；返回图层页后恢复。
- 底部仍显示姿势信息栏：蒙版和其他字段一样，可以全局设置，也可以在「当前姿势」里独立覆盖。

### 5.3 保存

`handleTextureEditClick` 的确认保存分支：

- 深拷贝 `tempTextureData` 时新字段自动带上；
- 显式规范化 `MaskURL = String(...).trim()`、`MaskMode = "cut" ? "cut" : "keep"`；
- `inheritGlobalFields` 增加 `MaskURL` / `MaskMode`，保证新建姿势配置时继承全局；
- `removeEditPanelInputs` / `positionEditPanelInputs` 同步管理蒙版输入框；
- **R135 前置**：编辑目标不能只认 `DialogFocusItem`（R135 外观同步会经 `InventoryReplaceAppearance` 重建 `Appearance`，旧实例会脱节）。统一通过 `getLiveTextureItem()` 从 `CharacterGetCurrent().Appearance` 取当前实际佩戴的同组同资产道具，蒙版读写、预览、自由变换与 `syncItemToServer` 都用它（必要时同时写旧对象），见第 11 节。

### 5.4 文案

新增 i18n key（七种语言都要）：

- `editPanel.mask`
- `editPanel.mask_url`
- `editPanel.mask_mode_keep`
- `editPanel.mask_mode_cut`
- `editPanel.mask_clear`
- `editPanel.mask_status_none/loading/ready/failed/untrusted/too_large`
- `editPanel.mask_hint_alpha`
- `editPanel.mask_hint_size`
- `editPanel.mask_hint_animated`

## 6. 用户操作流程

1. 准备一张透明背景的蒙版 PNG：
   - 想保留的区域画成不透明；
   - 想裁掉/不显示的区域保持透明；
   - 推荐与贴图同尺寸、同宽高比。
2. 打开自定义贴图 → 编辑某个图层 → 点「蒙版」。
3. 填入蒙版 URL；如果域名不在白名单，点「信任」。
4. 选模式：
   - 「只保留蒙版内」：贴图只出现在蒙版形状里；
   - 「挖掉蒙版内」：贴图在蒙版形状处被挖空。
5. 回到图层页，继续调位置/缩放/旋转；蒙版会跟着贴图一起动。
6. 需要不同姿势用不同蒙版时，进入「当前姿势」的独立配置再设置一遍；未设置的字段继承全局。
7. 点「确认保存」同步到道具；其他玩家看到的是同一份 `Textures` 配置。
8. 想取消时点「清除蒙版」，图层恢复为无蒙版状态。

### 常见问题

| 现象 | 原因 |
|---|---|
| 蒙版完全没效果 | 蒙版没有透明通道，纯黑白图；改用透明 PNG |
| 整张图消失 | `keep` + 蒙版全透明，或 `cut` + 蒙版全不透明 |
| 蒙版位置不对 | 蒙版尺寸/宽高比与贴图不同，被拉伸；按同尺寸重做 |
| 蒙版域名为空/不加载 | 域名未信任、图床无 CORS、代理设置不对；看编辑页状态与刷新悬浮球 |
| 动图蒙版不动 | 第一期只取第一帧 |
| 换姿势后蒙版变了 | 该姿势有独立配置；切回全局视角检查 |

## 7. 实施清单

按文件拆分，便于后续提交：

0. `src/assets/customTexture.js` / `editPanel.js` / `freeTransform.js` / `serverSync.js`（R135 前置）
   - 统一 `getLiveTextureItem()`，兼容 R135 `InventoryReplaceAppearance` 重建 `Appearance` 后 `DialogFocusItem` 脱节。
1. `src/assets/constants.js`
   - `DEFAULT_TEXTURE.MaskURL/MaskMode`
   - `FIELD_MASK_URL`
   - 蒙版页需要的坐标常量。
2. `src/assets/textureValidation.js`
   - 字段清洗与模式白名单。
3. `src/lib/textureMask.mjs`（新增纯逻辑）
   - `resolveMaskPlan(params)`：域名检查、URL 解析、`MaskMode` 归一化、合成模式映射，供渲染/状态/编辑页/刷新共用。
4. `src/assets/render.js`
   - 蒙版加载（含多帧蒙版取第 0 帧）、源尺寸合成、缓存 key、尺寸限制、失败跳过。
5. `src/assets/textureReadiness.js`
   - `getTextureStatus` 合并蒙版状态（与 `resolveMaskPlan` 共用同一份解析）。
6. `src/assets/editPanel.js`
   - 蒙版按钮/子页、DOM 输入、点击处理、保存规范化、姿势继承。
7. `src/assets/customTexture.js`
   - Draw/Click 分发 `state.maskEditing`；退出时清理。
8. `src/assets/state.js`
   - `maskEditing` 初始值与重置。
9. `src/assets/importExport.js`
   - 导出 `version: 8`；严格清洗自动覆盖新字段。
10. `src/assets/refreshWidget.js`
    - 条目 `maskUrl`、重试清缓存并递增 mask epoch、状态文案。
11. `src/i18n/locales/*.js`
    - 七语言文案。
12. `docs/usage-textures.md` / `docs/en/usage-textures.md`
    - 用户说明与常见问题。

## 8. 测试计划

### 8.1 纯逻辑测试

新增蒙版回归用例（当前位于 `tests/regression.test.cjs`，纯逻辑模块在 `src/lib/textureMask.mjs`）：

- `resolveMaskPlan`：域名检查、URL 解析、`MaskMode` 归一化、多帧蒙版取第 0 帧、超限判定。
- `sanitizeRenderParams`：
  - `MaskURL` trim / 超长截断 / 非字符串丢弃；
  - `MaskMode` 只保留 `keep/cut`，非法值回退 `keep`；
  - 缺省字段不破坏旧数据。
- `resolvePoseParams`：
  - 姿势独立配置覆盖 `MaskURL/MaskMode`；
  - 姿势未设置时继承全局。
- `getTextureStatus`：
  - 无蒙版时与旧行为完全一致；
  - 蒙版 loading → `loading`；
  - 蒙版失败 → `failed`；
  - 蒙版未信任 → `failed`。
- `sanitizeTexture` 导入导出 round-trip。
- 旧配置（无蒙版字段）导入后行为不变。

### 8.2 渲染测试

canvas 合成函数抽成可测试的纯逻辑（例如 `src/lib/textureMask.mjs` 的 `resolveMaskPlan`），Node 测试覆盖：

- `keep` + 半透明蒙版 → 只保留 alpha > 0 的像素；
- `cut` + 半透明蒙版 → 对应区域被擦除；
- 蒙版尺寸不同于贴图 → 按目标绘制尺寸拉伸；
- 尺寸超限 → 返回不可绘制，状态失败。

浏览器实机验证：

- 静态贴图 + `keep` / `cut`；
- 动图贴图 + 静态蒙版；
- 蒙版加载中/失败/域名未信任；
- 蒙版清除后恢复原样；
- 旋转/镜射/非等比缩放时蒙版跟随；
- 姿势独立蒙版；
- 隐藏部位异常保护在蒙版未就绪时保留原服装；
- 刷新悬浮球能重试蒙版；
- 18 层全部带蒙版时的内存与帧率。

## 9. 验收标准

- 不配置蒙版时，渲染、状态、导入导出、列表预览与当前版本完全一致。
- `keep` / `cut` 在实机上像素正确。
- 蒙版未就绪时不会画出「无蒙版的错误结果」。
- 蒙版字段能跨玩家同步，旧客户端不会把它洗掉。
- 编辑页能清楚看到蒙版状态和失败原因。
- 不新增 canvas；未配置蒙版时零额外绘制，配置后仅在重绘时多一次同尺寸 `drawImage`。
- 不新增 `PropertyData` 键，不破坏 R134/R135 属性校验。
- R135 下编辑/保存始终作用于当前实际佩戴的道具，`DialogFocusItem` 脱节不会丢配置。

## 10. 后续方向（不在本期）

- 蒙版使用亮度而不是 alpha（`MaskChannel: "luminance"`）。
- 蒙版羽化/阈值。
- 多层蒙版叠加。
- 蒙版使用画布坐标（固定 500×1000），而不是跟随贴图。
- 「遮罩层」：一个 SCA 图层遮住其他 SCA 图层，需要定义目标、顺序和循环检测。
- 引用另一个 SCA 图层当蒙版，省去重复上传。
- 蒙版预览叠加层（红色显示被裁掉区域）。

## 11. BC R135 源码复核（2026-12-21）

对照 R135 实际脚本（`R135/BondageClub/Scripts/`）复核结论：**原方案成立，渲染路线不变；补充一处前置兼容与一处实现修正。**

### 11.1 原方案仍然成立

- SCA 仍走 `DynamicAfterDraw`（`CommonDraw.js` 对每个 layer 调用 `AfterDraw`，传 `drawCanvas` / `drawCanvasBlink` / `PersistentData`）；R135 的 `drawCanvas` 仍经 `CommonDrawWithLayerTransforms` 包装，layering 变换在 `tempCanvas` 外层统一套用，蒙版已合成进 `tempCanvas`，自动跟随。
- R135 `GLDraw.js` 相对 R134 无变化；`DrawImageEx` 的绘制选项对 SCA 自建 `tempCanvas` 无影响。
- 眨眼、动图换帧、去背、旋转/镜射/非等比缩放均与现有 `render.js` 管线兼容（见 4.2 第 8 条）。

### 11.2 原生蒙版路线在 R135 依然不可取

- `AssetLayer.TextureMask`：R135 `CommonDraw.js` 仍用 `baseURLExpression + layerURL` 生成蒙版资源路径，并按 `Groups` + layer `Priority` 作用于整组图层。SCA 是 `HasImage=false` 的伪图层，没有真实资源文件，蒙版 URL 也无法按 `item.Property` 动态变化。
- `DrawImageEx` 的 `TextureAlphaMask`：R135 `Drawing.js` 的 `DrawApplyTextureAlphaMask` 仍经 `DrawGetImage` 走 BC 自身加载管线（不走 SCA 代理/超时/状态），蒙版在源图坐标应用，`DrawCacheTextureAlphaMasks` 全局 Map 仍无清理/淘汰逻辑；`ImageCache.js` 新增的 `loaded()` Promise 不改变这些限制。

### 11.3 R135 属性校验与资产变更

- R135 `ValidationSanitizeProperties` 现在对所有道具执行（不再跳过 `ItemScript`）；`ItemPropertiesValidate` 会保留未注册的属性名，`PropertyData` / `PropertyDataEntry` 机制仍在。SCA 注册的 `Textures` 校验器继续生效；`MaskURL` / `MaskMode` 在 `Textures` 内由 `sanitizeRenderParams` / `sanitizeTexturePreservingUnknown` 接管，无需新增 `PropertyData` 键。
- R135 `ItemPropertiesGetBundleProperties` 与 R134 一致，crafting 白名单兜底仍需要。
- R135 `AssetAdd` 会为 `AllowEffect` 含 `Leash` 的资产自动补 `IsLeashed`；SCA 贴图资产没有 Leash，不受影响。

### 11.4 R135 前置兼容：`DialogFocusItem` 脱节

- R135 `Character.Appearance` 改为 getter/setter；`ServerAppearanceLoadFromBundle` 每次外观同步都调用 `InventoryReplaceAppearance` 重建 `Appearance` 数组和 Item 实例。
- `DialogFocusItem` 只在打开对话框时赋值一次，之后可能指向已脱节的旧实例（tietie 已在 `8c01eec` 修复同类问题）。
- SCA 当前 `customTexture.js` 的 Load/Draw/Click、`editPanel.js`、`freeTransform.js`、`serverSync.js` 都直接依赖 `DialogFocusItem`；蒙版编辑若沿用会一起踩坑。
- 解决：实现蒙版前先统一 `getLiveTextureItem()`，按 `CharacterGetCurrent().Appearance` 找当前实际佩戴的同组同资产道具；编辑、预览、自由变换、保存同步、蒙版子页都以它为准（必要时同时写旧对象）。

### 11.5 其它 R135 注意点

- `DrawCharacter(C, X, Y, Zoom, options, legacyCanvas)` 第 5 参改为 options 对象，旧位置参数仍兼容。SCA `freeTransform.js` 的 `DrawCharacter` hook 只读 `args[0]`/`args[1]`，不受影响；后续若新增蒙版预览绘制，使用 `options.destCanvas`，不要依赖第 6 个位置参数。
- R135 `DrawText` / `DrawRect` / `DrawEmptyRect` 等新增可选 `canvas` 参数，默认仍为 `MainCanvas`，不影响现有编辑页绘制。
- 蒙版若为多帧动图，必须按 2.4 固定取第 0 帧，不能直接把动画 `<img>` 画进合成。

## 12. 形状/独立调整扩展（2026-12-22）

第一版蒙版只能输入 PNG URL 并跟随贴图变换；后续在保持 v8 兼容的前提下增加可调整蒙版：

- **数据**：`MaskShape`（`""` 图片 / `custom` 自定义 / `bodyUpper` / `bodyLower` / `thigh` / `calf`）、`MaskPoints` + `MaskShapeWidth/Height`、`MaskFollowTexture`，以及独立 `MaskOffsetX/Y`、`MaskScaleX/Y`、`MaskScaleLocked`、`MaskRotation`、`MaskMirrorH/V`。旧配置缺少新字段时仍按「跟随贴图」渲染。
- **方式**：图片蒙版首次调整或打开蒙版页时，按当前贴图几何把旧布局换算成独立字段，画面不跳；`MaskFollowTexture` 可随时切回。独立蒙版在 `tempCanvas` 中脱离贴图 transform，用自己的布局绘制后仍做 `destination-in/out`。
- **游戏身体轮廓**：直接读取当前角色 `C.DrawnAssets` 中 `BodyUpper` / `BodyLower` 的 AssetGroup 原图（角色体型、姿势、模组身体都通过游戏自身的绘制 URL）。定位优先调用 BC `CommonDrawComputeDrawingCoordinates`（含姿势位移），回退 500x1000 常量；`thigh`/`calf`/`feet` 用 alpha 轮廓自动找胯部/膝/踝分段，跪姿仅有大腿，小腿/脚为空；`thighLeft/Right`、`calfLeft/Right`、`feetLeft/Right` 再按对应分段的 alpha 包围盒中线拆分（游戏设置中角色左侧位于图片右侧）。所有 `MaskParts` 任意多选后按游戏坐标叠加。全身姿势没有 `BodyLower` 时状态 `unavailable`，整层贴图不绘制（不会回退成无蒙版原图）。
- **自定义形状**：局部坐标单多边形，固定源画布尺寸后拖动顶点不会改变中心；蒙版页在角色预览上用 SVG 顶点/手柄编辑。
- **边缘轮廓**：`maskContour.mjs` 对蒙版 alpha 做边界追踪/RDP 简化，`maskOverlay.js` 把轮廓、虚线框、8 个缩放手柄、旋转手柄和自定义顶点叠在角色预览上；移动/缩放/旋转/顶点拖动直接写独立字段。
- **图/asset 细节**：身体部位图像与裁剪结果按 URL/部位/尺寸 LRU 缓存 24 项；图片蒙版与身体原图都走 `getCorsImage`（非玩家贴图静态缓存）。渲染缓存 key 纳入形状、顶点、布局和蒙版 render epoch；刷新悬浮球重试蒙版图片/身体源图。
