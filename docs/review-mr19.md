# MR !19 风险审查（逐项说明）

> 用途：把 MR !19 的每个风险拆成独立条目，方便逐条阅读、逐条决定「改 / 不改 / 合并后跟进」。
> 每条固定结构：**结论 → 位置 → 触发路径 → 证据 → 影响 → 修法 → 验证 → 需要你决策的点**。

## 0. 审查对象

| 项 | 内容 |
|---|---|
| MR | `yeshuang26/shuangcustomassets!19` |
| 标题 | `fix(SCA): 補完 R134 相容性缺口 — PropertyData 登記、Block 豁免收斂、CDN 多源回退` |
| 源分支 | `fix/sca-r134-propertydata-block-cdn` |
| 目标分支 | `master`（合并基线 `fc8ee07`） |
| 提交 | `050c395`（R134/Block/CDN）、`e0c6bd7`（旋转中心/文字排版） |
| 审阅提交 | `e0c6bd7` |
| 规模 | 18 个文件，+408 / −120 |
| 审查方式 | GitLab 页面被 Cloudflare 拦截，通过 SSH `refs/merge-requests/19/head` 取完整 diff；BC 行为按 R134 脚本快照核对 |
| 代码验证 | 全量测试 129 项（128 pass / 1 skip / 0 fail）；production 构建成功 |

**总体结论**：三项核心修复方向都成立，测试与构建全绿。合并前建议至少处理 R1、R2、R3；R4、R6、R9 需要你确认产品意图；其余为低风险或后续跟进。

## 1. 风险速查表

| 编号 | 级别 | 建议 | 主题 |
|---|---|---|---|
| R1 | 中 | 合并前决策/建议改 | `PropertyData` 全局注册会波及其他 mod 的同名字段 |
| R2 | 中 | 合并前修（成本低） | 注册过程无异常保护，抛错会中断 `start()` 后续全部初始化 |
| R3 | 中 | 合并前必修（文档） | 文档与仓库规则和实现冲突（AGENTS、贴贴文档、安全文档、README） |
| R4 | 低-中 | 决策 | 收道具时用本版本白名单重建 `Textures`，丢失未知字段 |
| R5 | 低 | 建议修 | `BOOLEAN_PROPERTY_NAMES` 与 `DEFAULT_PROPS` 双清单易漂移 |
| R6 | 低 | 需确认 + 发布说明 | 旋转中心语义变更导致已保存配置的视觉位置改变 |
| R7 | 低 | 建议补 | 两个核心改动（属性注册、CDN 回退）没有测试 |
| R8 | 低 | 记录/可顺手改 | 固定资源注释称「仍有多源回退」，但图标类用途没走解析 |
| R9 | 提示 | 需确认意图 | Block 豁免注释「不再影响 Activity」不准确，聚焦组内仍豁免 |
| R10 | 提示 | 可选优化 | 多镜像串行探测，黑洞源会让首帧等待 15s × N |
| R11 | 提示 | 记录设计取舍 | 超过层数上限会被截断并回写服务器 |

---

## R1. `PropertyData` 全局注册会波及其他 mod 的同名字段

**结论**：这是本 MR 最需要先确认的设计风险。注册本身在 R134 可用，但校验器是**全局按属性名**生效，不按资产隔离；与同一文件里的注释「不会覆盖对方的校验结果」不符。

**位置**

- `src/assets/propertyValidationCompat.js:85` `validateTextures(prop)`
- `src/assets/propertyValidationCompat.js:118` `validateHideOverrides(prop)`
- `src/assets/propertyValidationCompat.js:79` `validateBooleanProp(prop, itemData, defaults)`、`:125` `validateSctGroup`
- `src/assets/propertyValidationCompat.js:138` `registerScaPropertyData()`
- 注册点：`src/app.js:93`

**触发路径（BC R134）**

1. 任何道具进入客户端，最终都会走 `ItemPropertiesDecompress` → `ExtendedItemInit`（扩展道具）或 `ValidationSanitizeProperties`（非扩展道具）。
2. 两者都调用 `ItemPropertiesValidate(properties, asset, { C })`。
3. `ItemPropertiesValidate` 遍历**输入里存在的每个属性名**，只要 `PropertyData[name]` 有登记，就调用 `entry.validate(prop, { asset, C }, defaults[name])`，并用返回值替换原始值（`Scripts/Item.js` 的 `ItemPropertiesValidate`）。
4. SCA 在启动最早阶段注册了 `Textures`、`HideOverrides`、`Hide*`、`SCTGroup`。之后任何资产（不区分是不是 SCA 的道具）只要带 `Textures` 键，都会进入 `validateTextures`：
   - 值不是数组 → `{ status: "error", value: [] }`，原数据被替换成空数组；
   - 是数组 → 每层用 `sanitizeTexture` 白名单重建，任何不认识的字段被删。
5. `register()` 里的 `if (PropertyData[name]) return` 只能挡住「已经注册过该名字」的 mod，挡不住「使用了同名字段但没有注册」的 mod；SCA 启动早，通常先占位，结果取决于加载顺序。

**证据**

- R134 `PropertyData` 是普通可写对象：`Scripts/Property.js` 顶部 `var PropertyData = { ... }`。
- `ItemPropertiesValidate` 对未知键直接 `continue`，对已注册键调用 `validate`，调用参数是 `(propValue, { asset, C: options.C }, defaults[propName])`（`Scripts/Item.js`）。
- SCA 的校验器签名只用了第一个参数：`function validateTextures(prop)`，没有读取 `itemData.asset`。
- 文件头 5–10 行还写着「SCA 的 Textures / Hide* … 没有（也不应该）注册进 BC 的 PropertyData」，与本文件下方新增的注册逻辑自相矛盾。

**影响**

- 如果其他 mod 使用 `Textures`（或 `HideOverrides`）且数据形状不同：其字段会被 SCA 校验器改写甚至清空；在收到道具、切换房间、外观同步时都会发生。
- 部分字段的合并/压缩行为也会跟着变（`ItemPropertiesCompress` 会用 SCA 的 `compare` 深比较决定是否省略该字段）。
- 名字越通用，碰撞概率越高；`SCTGroup` 是插件命名空间，风险最低。

**修法（二选一或组合）**

方案 A（推荐）：把校验限定到 SCA 自己的资产。

```js
function scopeToScaAssets(validate) {
    return function (prop, itemData, defaults) {
        const assetName = itemData?.asset?.Name;
        if (assetName !== ASSET_NAME && assetName !== TIETIE_ASSET_NAME) {
            // 不是本插件资产：不做任何改写，保持原值
            return { status: "ok", value: prop };
        }
        return validate.call(this, prop, itemData, defaults);
    };
}

register("Textures", scopeToScaAssets(validateTextures));
for (const name of BOOLEAN_PROPERTY_NAMES) register(name, scopeToScaAssets(validateBooleanProp));
register("HideOverrides", scopeToScaAssets(validateHideOverrides));
register(TIETIE_PROPERTY_KEY, scopeToScaAssets(validateSctGroup));
```

注意 `validateBooleanProp` / `validateSctGroup` 依赖 `this.validateBoolean` / `this.validateString`，所以必须用 `validate.call(this, ...)`，不能改箭头函数。

方案 B：只注册 `SCTGroup`（插件命名空间），`Textures` / `Hide*` 继续走现有 `ItemPropertiesValidate` hook。这样保留了原方案的低碰撞面，但与 MR 的「走 BC 正规校验」目标只完成一半。

**验证**

在 `tests/regression.test.cjs` 的属性校验用例旁新增：

- stub `PropertyData` / `PropertyDataEntry`，调用 `registerScaPropertyData()`；
- 断言 `PropertyData.Textures.validate(['x'], { asset: { Name: 'OtherModItem' } })` 原样返回；
- 断言对 `ASSET_NAME` 的非数组输入返回 `{ status: 'error', value: [] }`；
- 断言对合法 `ASSET_NAME` 贴图数组返回 `status: 'ok'` 且层字段完整。

**需要你决策的点**

- 是否接受「全局注册」的碰撞面？如果项目明确只服务 SCA 自己的资产，方案 B 更保守；如果确认没有其他 mod 使用这些键，至少把注释改成事实，并按方案 A 加资产判断。

---

## R2. 注册过程无异常保护，抛错会中断 `start()` 后续全部初始化

**结论**：低成本、高收益的健壮性问题。当前失败模式不是「注册失效」，而是「插件半死」。

**位置**

- `src/assets/propertyValidationCompat.js:138-158` `registerScaPropertyData`
- 调用点：`src/app.js:93`

**触发路径**

`start()` 的主体结构是：

```js
try {
    ...
    HookManager.initWithMod(mod);
    registerScaPropertyData();
    AssetManager.enableCustomAssetUseValidation(hasScaTag);
    setupPersistence(HookManager);
    setupSettingsHooks(HookManager);
    setupPropertyValidationCompat(HookManager);
    setupCraftingPropertyCompat(HookManager);
    // CraftingDeserialize / InventoryCraft / CraftingUpdateFromItem / GLDraw2DCanvas 等 hook
    ...
} catch (error) { ... }
```

`registerScaPropertyData` 内有两类可能抛错的操作：

1. `PropertyData[name] = new PropertyDataEntry(...)`：如果未来 BC 把 `PropertyData` 冻结（`Object.freeze`），ES module 是严格模式，赋值会抛 `TypeError`；
2. `new PropertyDataEntry(...)`：如果 BC 改变构造签名（R134 是 `(name, metaData, functions)`），也会抛错。

一旦抛出，`catch` 只记录错误，**该行之后的所有 setup 都被跳过**：持久化、设置 hook、属性兼容 hook、制作页兼容、Crafting 相关 hook、GL 纹理泄漏修复、资产注册等。结果是插件大部分功能不可用，比「注册失败」严重得多。

**证据**

- R134 `PropertyData` 目前是普通对象，赋值可用；但这是对 BC 内部结构的依赖，MR 自己的注释也承认「若 BC 改变构造方式需要同步调整」。
- `app.js` 的 `start()` 是单个大 `try`，没有分段隔离。

**修法**

```js
export function registerScaPropertyData() {
    if (typeof PropertyData !== "object" || PropertyData === null || typeof PropertyDataEntry !== "function") return;
    if (Object.isFrozen(PropertyData)) {
        Logger.warn("[ShuangAssets] PropertyData 被冻结，跳过自定义属性注册，继续使用兼容 hook");
        return;
    }

    const register = (name, validate) => {
        if (PropertyData[name]) return;
        try {
            PropertyData[name] = new PropertyDataEntry(name, {}, {
                validate,
                compare(a, b) { return CommonDeepEqual(a, b); },
            });
        } catch (error) {
            Logger.warn(`[ShuangAssets] 注册自定义属性失败: ${name}`, error);
        }
    };
    ...
}
```

需要新增 `import { Logger } from "@lib/utils.js";`（或相对路径 `../lib/utils.js`）。

**验证**

- 单测 stub `PropertyData = Object.freeze({})`，断言 `registerScaPropertyData()` 不抛、返回后其他初始化仍可继续；
- stub `PropertyDataEntry = class { constructor() { throw new Error('changed'); } }`，断言逐项失败被吞掉且已注册项保留。

**需要你决策的点**

- 是否接受「只告警、不失败」的降级策略？这与现有 `setupPropertyValidationCompat` 的 `if (typeof ... !== 'function') return;` 风格一致，建议接受。

---

## R3. 文档与仓库规则、实现冲突（合并前必须同步）

**结论**：不是运行时 bug，但违反仓库「修改同步文档」的规则；其中 `AGENTS.md` 是给下一个 AI/维护者的权威上下文，矛盾会导致后续把这次修复改回去。

**位置与逐条说明**

| 文件 | 现状 | 应该改成 |
|---|---|---|
| `AGENTS.md:64` | 「解决方式是 hook `ItemPropertiesValidate` … **不要把这些字段注册进 `PropertyData`**，否则会绕过 BC 原生校验并影响压缩/合并语义。」 | 说明 R134 起改为「注册进 `PropertyData`，hook 降级为兼容备援」，并解释为什么之前结论不再适用（注册后 `compress/compare/validate` 走 BC 正规流程） |
| `src/assets/propertyValidationCompat.js:5-10` | 文件头仍写「没有（也不应该）注册进 BC 的 PropertyData」 | 改为「已注册；hook 只在注册不可用时兜底」，与下方 `registerScaPropertyData` 一致 |
| `docs/usage-tietie.md:52` | 「拖动选框上方的 `↻` 手柄 \| 围绕对齐点直接旋转该成员」 | 「围绕画布自身几何中心旋转；对齐点只决定多人堆叠位置」 |
| `docs/usage-tietie.md:57` | 「选择该成员围绕哪个身体位置缩放、旋转和定位」 | 对齐点只影响定位/堆叠；缩放、旋转不再跟随对齐点 |
| `docs/usage-tietie.md:59` | 「围绕对齐点旋转该成员（-180° ~ 180°）」 | 同上 |
| `docs/en/usage-tietie.md:44,49,51` | 英文对应描述 | 同步修改 |
| `docs/usage-security.md:71,137` | 「插件自身服务域名（`shuang-custom-assets.pages.dev`）仍始终允许」 | 实际 `ALWAYS_ALLOWED_DOMAINS` 由 `ASSET_BASES` 推导：入口域名 + Cloudflare + Netlify + GitHub 镜像；写明「插件自身所有镜像域名与当前加载入口」 |
| `docs/en/usage-security.md` 对应段落 | 同上 | 同步修改 |
| `README.md:44`、`README.en.md` 书签代码块 | 只有 Cloudflare + GitHub 两源 | 与 `bookmarklet.html` 一致补 Netlify；或让测试同时校验 README |

**为什么必须处理**

- `AGENTS.md` 明确是「每次对话必须读取」的规则文件，保留旧结论会让下一个 agent 认为「注册 `PropertyData` 是错误做法」并回退本 MR 的核心变更。
- `docs/usage-tietie.md` 是用户可见文档，旋转行为已经变了，继续写「围绕对齐点」属于错误说明。
- `docs/usage-security.md` 描述的是安全边界（哪些域名总是被信任），实现已经把范围扩大，文档必须准确。
- README 与 `bookmarklet.html` 是同一段代码的两个副本，现在已经不一致；新测试只锁 `loader.user.js` + `bookmarklet.html`，不会发现 README 漂移。

**建议的验证**

- 文档改动不需要跑代码测试；合并前人工过一遍中英文对应段落。
- 可选：把 `mirrors.test.cjs` 的同步检查扩展到 README 代码块，防止下一次再漂移。

---

## R4. 收道具时用本版本白名单重建 `Textures`，丢失未知字段

**结论**：这是注册方案带来的向前兼容回退，属于需要明确接受或修复的设计取舍。

**位置**

- `src/assets/propertyValidationCompat.js:85-113` `validateTextures`
- 依赖：`src/assets/textureValidation.js` 的 `sanitizeTexture` / `sanitizeRenderParams`
- 修改前的行为：`setupPropertyValidationCompat` 把输入原值 `result.value[name] = properties[name]` 放回，`Textures` 内部字段完全不碰

**触发路径**

1. 旧流程（改动前）：`ItemPropertiesValidate` 不认识 `Textures` → 跳过 → hook 把原始数组原样写回。未知字段保留。
2. 新流程（本 MR）：`Textures` 已注册 → `validateTextures` 每层调用 `sanitizeTexture`。
3. `sanitizeTexture` 是**白名单重建**：
   - `sanitizeRenderParams` 只复制 `TextureURL`、`OffsetX/Y`、`ScaleX/Y`、`Rotation`、`Opacity`、`Visible`、`MirrorH/V`、`ScaleLocked`、`RemoveBackground`；
   - `sanitizeTexture` 再补 `Alias`、`TextureURLSource`、`CurrentConfigurator`、`PoseSettings`；
   - `PoseSettings` 的键必须匹配 `^[A-Za-z]+(?:\+[A-Za-z]+)*$`，最多 100 条，内部字段同样只保留白名单 + `enabled`。
4. 任何不在白名单里的字段（未来新增的渲染字段、其他 mod 塞进 `Textures` 的附加数据）会在**收道具/切房/外观同步**时被删除。

**影响**

- 版本错配场景：vN+1 新增 `BlendMode` 字段 → vN（本 MR 之后的版本）客户端收到后渲染时就丢了；玩家在 vN 上再编辑任意贴图（触发 `ServerPlayerAppearanceSync` / `ServerAppearanceBundle`）→ 服务器上的配置被写回旧格式，vN+1 用户永久丢失该字段。
- 注意 BC 的自动回写条件：`status !== "ok"` 或 Init 回调改了属性时，`ValidationSanitizeProperties` 才算 `changed`，玩家自己的外观才会 `ChatRoomCharacterUpdate` 回写。`sanitizeTexture` 成功时 `status` 是 `ok`，所以**不会立即**自动回写；但本地对象已经是删减版，后续任何一次正常的服务器同步都会带上删减版。
- `PoseSettings` 里未来新增的姿势名会被正则过滤，属于同一类问题。

**修法**

方案 A：保留未知键（推荐，兼顾校验与向前兼容）。

```js
function validateLayer(raw) {
    const clean = sanitizeTexture(raw);
    for (const key of Object.keys(raw)) {
        if (!(key in clean)) clean[key] = raw[key];
    }
    return clean;
}
```

对 `PoseSettings` 也做同样的未知键合并，或只对已知字段做范围修正、不重建对象。

方案 B：只做浅层类型校验（数组、每层是对象、长度上限），不做白名单重建。风险最低，但校验强度回到改动前。

方案 C：明确接受「新客户端会裁剪未知字段」，并在文档/发布说明写清版本兼容要求。

**验证**

- 单测：给一层贴图加 `FutureField: 1`，断言 `validateTextures` 返回值仍包含该字段（方案 A/B）；
- 单测：`PoseSettings` 加未知键，断言保留（方案 A）。

**需要你决策的点**

- 这个项目是否在意「新旧 SCA 客户端混用」时的字段丢失？如果发布节奏是所有人尽快升级，方案 C 也可接受；如果存在长期不升级的用户，建议方案 A。

---

## R5. `BOOLEAN_PROPERTY_NAMES` 与 `DEFAULT_PROPS` 双清单漂移

**结论**：不会立刻造成数据丢失（还有 hook 兜底），但会让「哪些字段走 BC 校验」变得不确定。

**位置**

- `src/assets/propertyValidationCompat.js:121-126` `BOOLEAN_PROPERTY_NAMES`
- 对照：`src/assets/constants.js:44` `DEFAULT_PROPS`

**触发路径**

- `CUSTOM_PROPERTIES_BY_ASSET` 用 `Object.keys(DEFAULT_PROPS)` 派生，注册清单却手写了 10 个布尔键。
- 未来给 `DEFAULT_PROPS` 加一个布尔属性（例如 `HideShoes`）而忘记改 `BOOLEAN_PROPERTY_NAMES`：
  - 该字段不会被注册；
  - `setupPropertyValidationCompat` 的 `registered[name]` 为假，会继续走 hook 还原；
  - 结果是「部分字段走 BC 校验、部分字段走 hook」，行为不一致，且注释「注册后 hook 自动让位」不再成立。
- 删除字段时反过来也会留下注册残留。

**修法**

```js
const SPECIAL_VALIDATORS = {
    Textures: validateTextures,
    HideOverrides: validateHideOverrides,
};

for (const [name, value] of Object.entries(DEFAULT_PROPS)) {
    const validate = SPECIAL_VALIDATORS[name]
        ?? (typeof value === "boolean" ? validateBooleanProp : null);
    if (validate) register(name, validate);
    else Logger.warn(`[ShuangAssets] 未登记默认属性的校验器: ${name}`);
}
register(TIETIE_PROPERTY_KEY, validateSctGroup);
```

**验证**

- 单测断言 `Object.keys(DEFAULT_PROPS)` 中每个键都能在 `PropertyData` 找到（`SCTGroup` 单独断言）；
- 新增字段时测试会自动失败，提醒补校验器。

---

## R6. 旋转中心语义变更导致已保存配置的视觉位置改变

**结论**：这是有意的行为修复，但属于**无数据迁移的语义变更**，需要在发布说明里明确。

**位置**

- `src/assets/customTietie/layout.mjs:54` `rotationCenterOf`
- `src/assets/customTietie/layout.mjs:71` `memberQuad`、`:90` `memberCenter`、`:96` `memberLocalPoint`、`:100` `rotationHandle`
- `src/assets/customTietie/render.js:455-475` DrawImageEx 旋转中心
- `src/assets/customTietie/interaction.js:106-110`

**变化前后**

| | 旧 | 新 |
|---|---|---|
| 旋转中心 | 成员对齐点 `(frame.X + px*Zoom, frame.Y + py*Zoom)`，`py` 为 1000 / 600 / 260 | 画布几何中心 `(frame.X + 250*Zoom, frame.Y + 500*Zoom)` |
| 选框/手柄/hit-test | 绕对齐点 | 绕几何中心（同步更新） |
| 对齐点作用 | 定位 + 缩放 + 旋转 | 仅定位/堆叠 |

**影响**

- 任何已保存 `rotation ≠ 0` 的成员，升级后会看到贴图位置/姿态变化：以前绕脚底/胸口摆动，现在绕自身中心转。
- 数据本身没有损坏：`rotation` 数值不变，`px/py` 不变；只是渲染解释变了。
- 多人堆叠时，`frameOf` 仍按对齐点摆放画布，但旋转后对齐点不再固定，旋转成员的「脚底」会偏离锚点。这是本轮设计取舍，需要产品确认。
- 选框、命中、手柄已同步改为同一中心，功能自洽，不会出现「框和身体错位」。

**建议**

1. 在 `docs/usage-tietie.md` / EN 和发布说明写一句：「旋转围绕贴图自身中心；对齐点只影响多人堆叠定位」。
2. 如果希望旧配置保持视觉一致，需要做一次数据迁移（按旧中心反解新位置）；通常不值得，明确告知即可。
3. 实机对比一组旧数据（rotation 45°/90°，三种对齐点），确认变化符合预期后再合并。

**验证**

- 现有 `tests/custom-tietie-layout.test.cjs` 已覆盖新的中心计算；
- 真机：用旧版保存一个 `rotation=90` 的成员，升级后检查位置/选框/拖拽是否自洽；
- 回归「对齐点切换 + 旋转」组合，确认堆叠位置仍符合预期。

---

## R7. 两个核心改动没有测试

**结论**：MR 新增的测试只覆盖纯布局函数与镜像清单字符串，真正的风险点（全局属性注册、CDN 回退）没有回归保护。

**现状**

- 新增 `tests/mirrors.test.cjs`：只断言 `loader.user.js` / `bookmarklet.html` 含有 `MIRRORS` 里的每个 origin。
- 新增/更新 `tests/custom-tietie-layout.test.cjs`：覆盖 `rotationCenterOf`、`equalButtonLayout`、`memberQuad` 等纯函数。
- 没有测试：`registerScaPropertyData`、`validateTextures`、`resolveFixedAssetUrl`、`dialogHooks` 的豁免条件。

**建议补的测试（按优先级）**

1. **属性注册**（对应 R1/R2/R4）：
   - stub `PropertyData` / `PropertyDataEntry`，断言注册的键集合；
   - 非数组 `Textures` → `{ status:'error', value: [] }`；
   - 合法贴图 → `status:'ok'`，层字段完整；
   - 尾部 `null` 被清理；超过 `MAX_TEXTURE_COUNT`（当前 18）被截断；
   - 已有同名 entry 不被覆盖；重复调用幂等；
   - 非 SCA 资产原样返回（如果采用 R1 方案 A）。
2. **CDN 回退**：
   - stub `getCorsImage` 返回 `{ loaded, failed }` 序列；
   - 断言按 `ASSET_BASES` 顺序返回第一个可用源；
   - 加载中不跳级、全部失败时缓存最后一个、成功后缓存。
3. **Block 豁免**（对应 R9）：
   - stub 原函数 + `HookManager`，覆盖「无贴贴 / 有贴贴但未聚焦 / 聚焦在贴贴组 / 被 Enclose」四种组合。

这些都可以在现有 `tests/regression.test.cjs` 的 vm 沙箱里做，不需要真机。

---

## R8. 固定资源注释与图标类用途不一致

**结论**：注释承诺了「多源回退」，但只有走渲染管线的 URL 才真正享受。

**位置**

- `src/assets/constants.js` 固定资源注释与新常量 `BADGE_IMAGE_URL` / `UNTRUSTED_DOMAIN_IMAGE_URL`
- `src/assets/settings.js:961` `Image: BADGE_IMAGE_URL`（设置页图标）
- `src/lib/modTag.js:162` `DrawImageResize(BADGE_IMAGE_URL, ...)`（玩家标签图标）
- `src/assets/render.js` 中 `UNTRUSTED_DOMAIN_IMAGE_URL` 之后会经过 `resolveTextureImageUrl`

**说明**

- 登录徽章的 `TextureURL` 和不可信域名警告图会走 `resolveTextureImageUrl` → `resolveFixedAssetUrl`，确实有多源回退。
- 设置页图标、玩家标签图标是 `DrawImageResize` / `Image` 直接使用常量 URL，**不经过解析**；主源挂了就裂图。
- 这不算本 MR 引入的回归（改动前也是硬编码主源），但注释容易让人误以为全都已支持。

**建议**

- 要么把这两处改为 `resolveFixedAssetUrl("SCA_logo.png")`（函数内部有 URL 缓存，逐帧调用成本可接受）；
- 要么把注释改成「仅渲染管线内的用途享有多源回退，图标类直连主源」。
- 如果改调用，注意 `settings.js` 在设置对象构造时求值，`resolveFixedAssetUrl` 会触发 `getCorsImage`（需要浏览器环境）；确认调用时机。

**验证**

- 手动：屏蔽 `shuang-custom-assets.pages.dev` 后看设置页图标与玩家标签是否仍显示；
- 或为 `resolveFixedAssetUrl` 加单测（见 R7）。

---

## R9. Block 豁免注释「不再影响 Activity」不准确

**结论**：收窄方向正确，但注释对范围的描述过于绝对；在「当前聚焦组」内，豁免仍然生效。

**位置**

- `src/assets/dialogHooks.js:87-105`
- 关键条件：`const isCurrentFocus = C.FocusGroup?.Name === GroupName || (DialogFocusItem?.Asset?.Name === ASSET_NAME && ...)`

**触发路径**

- `InventoryGroupIsBlockedForCharacter` 的调用者包括 `InventoryGroupIsBlocked` → `Activity.js`、`Struggle.js`、`Dialog.js` 等。
- 在物品/活动对话框里，`C.FocusGroup` 就是当前组。因此：
  - 当 `GroupName === C.FocusGroup.Name` 且该组装备了贴贴时，豁免返回 `false`；
  - `Activity.js:2132` 在构建活动列表时用 `item.Asset.Group.Name` 检查，若活动目标组正好是聚焦组，仍然会拿到豁免。
- 也就是说，MR 修复的是「与聚焦组无关的调用」（例如玩家手臂被绑时，`Activity.js:2015` 检查 `ItemArms` 不再被任意贴贴绕过；`Struggle.js:1157` 的难度计算不再被贴贴干扰），但「聚焦组内的活动/挣扎」仍然豁免，这与原行为一致。

**建议**

- 把注释改为「不再影响与当前聚焦组无关的调用；聚焦组内仍保留豁免」。
- 如果产品目标是「只允许打开/编辑/脱下贴贴本身」，把条件收紧为只认 `DialogFocusItem`（去掉 `C.FocusGroup` 那一路），但必须先实机回归：
  1. hood 挡住 ItemMouth，玩家嘴巴里有贴贴 → 仍能点开、编辑、脱下；
  2. 手臂被绑 + ItemArms 贴贴 → 不能借此绕过手臂活动限制；
  3. 对话页对聚焦组做活动 → 是否符合预期。

**验证**

真机三场景 + 控制台确认 `DialogFocusItem` 在这些路径上是否已设置。

---

## R10. 多镜像串行探测，黑洞源会让首帧等待 15s × N（提示）

**结论**：不是正确性问题，是体验问题；镜像链从 2 个变成最多 4 个，放大了最坏等待。

**位置**

- `src/assets/cdnFallback.js` `resolveFixedAssetUrl`
- `src/lib/utils.js:132` `getCorsImage` 超时来自 `getImageTimeoutMs()`
- `src/lib/imageLimits.js` 默认 `DEFAULT_IMAGE_TIMEOUT_MS = 15000`

**触发路径**

- `resolveFixedAssetUrl` 逐个调用 `getCorsImage(url)`；只有当前源 `failed` 才继续下一个，`loaded` 才缓存。
- 如果某个源被网络黑洞（不是快速 404/CORS 错误），要等 15 秒才标记失败。
- Beta 场景的 `ASSET_BASES` 可能包含：test pages.dev → prod pages.dev → netlify → github，最坏接近 45–60 秒，期间固定资源（徽章/警告图）不显示。

**建议**

- 对固定资源使用更短超时（例如 4–5 秒），或改用并行 `fetch`/`HEAD` 探测后选第一个成功源；
- 或在首屏并行预加载前两个源，取先到者。
- 注意 `getCorsImage` 同时服务于用户贴图，不宜全局缩短超时；可以给固定资源单独加 `timeoutMs` 参数。

**验证**

- 用 devtools 把 `pages.dev` 设为 blackhole（或离线），测量徽章/警告图出现时间；
- 按修改前后对比。

---

## R11. 超过层数上限会被截断并回写（提示）

**结论**：防御性行为，当前编辑器不会产生超过 18 层的配置；记录为设计取舍即可。

**位置**

- `src/assets/propertyValidationCompat.js:93-96`：`prop.length > MAX_TEXTURE_COUNT` → `status: "error"` + 截断
- `MAX_TEXTURE_COUNT = 18`（`src/assets/constants.js:228`）

**触发路径**

1. `validateTextures` 截断到 18 层并返回 `status: "error"`。
2. `ExtendedItemInit` 看到 error → `ret = true` + `console.error`。
3. 对玩家自己的外观，`ServerAppearanceLoadFromBundle` 在 `updateValid = false` 时调用 `ChatRoomCharacterUpdate(C)`，把截断后的配置**回写服务器**。
4. 另一端如果真的有超过 18 层的配置，多余层会永久丢失。

**说明**

- 当前 SCA 编辑器与导入都限制在 18 层，正常路径不会触发。
- 如果未来支持更多层，旧客户端会自动砍掉并回写，属于跨版本兼容隐患（与 R4 同类）。
- 也可以把「截断」降级为 `status: "ok"` + 单独告警，避免 `valid=false` 触发自动回写；但那样错误不再进入 BC 的错误日志。

**建议**

- 若维持现状，在文档里写清「最多 18 层，超出的配置会被截断」；
- 若在意跨版本，按 R4 方案 A 处理（不做破坏性重建/截断）。

---

## 附录 A：审阅时核对过的 BC R134 事实

> 来源：`bondageprojects.elementfx.com/R134/BondageClub/Scripts/*.js` 快照。若后续 R13x 改动这些内部结构，需要重新核对。

| 结论 | 依据 |
|---|---|
| `PropertyData` 是普通可写对象 | `Scripts/Property.js` 顶部 `var PropertyData = { ... }` |
| 构造签名 `(name, metaData, functions)` | `Scripts/Property.js` `class PropertyDataEntry`，`functions` 可取 `compress/decompress/union/difference/compare/validate/isSubset` |
| 校验调用签名 `validate(prop, itemData, defaults)` | `PropertyDataEntry.prototype.validate` 内部 `this._validate.call(this, prop, itemData, defaults)` |
| `ItemPropertiesValidate` 用 `baselineProperty` 生成 defaults，并把 `{ asset, C }` 传给校验器 | `Scripts/Item.js` `ItemPropertiesValidate` |
| 已注册但没有 `compress` 的字段：与 baseline 深比较相等则省略，否则原样发送 | `Scripts/Item.js` `ItemPropertiesCompress` |
| 已注册但没有 `difference` 的字段：多个非空值做差会返回 `undefined`；BC 目前只有单元素 `difference` 调用（`ExtendedItemSetOptionByRecord`），因此安全 | `Scripts/Item.js` `ItemPropertiesDifference`、`Scripts/ExtendedItem.js` |
| `ItemPropertiesCompare` / `IsSubset` 会使用已注册的 `compare`；主要用于 TypedItem/ModularItem，SCA 是 noarch，不走这条 | `Scripts/Item.js`、`Scripts/TypedItem.js`、`Scripts/ModularItem.js` |
| `ExtendedItemInit` 在 `status !== "ok"` 时 `ret = true` 并打印错误 | `Scripts/ExtendedItem.js` `ExtendedItemInit` |
| 玩家自己的外观更新 `updateValid=false` 时会自动回写 | `Scripts/Server.js` `ServerAppearanceLoadFromBundle` |
| `InventoryGroupIsBlockedForCharacter` 先查 Block，再处理 Enclose；被 Enclose 时只有同组的封闭道具可用 | `Scripts/Inventory.js` |
| `Character.prototype.IsPlayer` / `IsEnclose` 存在 | `Scripts/Character.js` |
| `MainCanvas.textBaseline` 全局为 `middle`，`DrawTextFit` 不自行设置 | `Scripts/Drawing.js` |

## 附录 B：本次审查实际执行的验证

```text
# 在 MR 提交的独立 worktree 中
node --test tests/*.test.cjs
→ 129 tests / 128 pass / 0 fail / 1 skip

node ../node_modules/rollup/dist/bin/rollup -c --environment NODE_ENV:production
→ created dist in 1.2s（ES 输出保留 import.meta.url）

# 新增/修改的针对性测试
node --test tests/mirrors.test.cjs tests/custom-tietie-layout.test.cjs
→ 14 pass / 0 fail

# SCA_tietie_logo.png 像素对比（upng-js 解码旧版/新版）
→ 500×500，最大通道差 0，alpha 差异 0（仅转调色板，无损）
```

审查用的临时 worktree 与下载的 BC 源码已清理；未修改工作区、未合并、未推送。

## 附录 C：合并前 checklist

- [ ] **R1** 决定是否把校验器按资产名限定（或只注册 `SCTGroup`），并修正「不会覆盖对方」的注释
- [ ] **R2** 给 `registerScaPropertyData` 加 `try/catch` + `Object.isFrozen` 保护 + `Logger.warn`
- [ ] **R3** 更新 `AGENTS.md`、`propertyValidationCompat.js` 文件头、中英文 `usage-tietie.md`、中英文 `usage-security.md`、`README` 书签代码块
- [ ] **R4** 决定是否保留 `Textures` 未知字段（建议保留），或写清兼容性取舍
- [ ] **R5** 把 `BOOLEAN_PROPERTY_NAMES` 改为从 `DEFAULT_PROPS` 派生
- [ ] **R6** 在发布说明/使用文档写明旋转中心变更；实机确认旧数据表现
- [ ] **R7** 至少补 `registerScaPropertyData` 与 `resolveFixedAssetUrl` 的单测
- [ ] **R8** 修正固定资源注释，或让图标类用途也走 `resolveFixedAssetUrl`
- [ ] **R9** 确认 Block 豁免的产品预期，修正注释；实机回归三个场景
- [ ] **R10** 可选：为固定资源单独设置更短超时/并行探测
- [ ] **R11** 在文档记录「最多 18 层、超出会截断」的行为
