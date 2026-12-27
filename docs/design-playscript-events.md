# PlayScript UUID 联动与「SCA 道具禁声」设计文档

> 状态：已实现并对齐 PlayScript 1.14.325.1.179（联调接口 v1）
> 分支：`docs/playscript-event-design`
> 参考定稿：`给叶霜-SCA自定义拘束与PlayScript联动说明-1226.md`（2026-12-26）
> 目标：
> 1. 为「自定义贴图」的具体操作（图层显隐、动作限制启停/切换等）分配固定事件 UUID，通过同页面 `window` `CustomEvent` 实现与 PlayScript（PS）的细粒度联动；
> 2. 移除旧版 `PlayScript.ItemEvent(item, "mode" / "level", data)` 桥接（**不兼容旧方案**）；
> 3. 新增「SCA 道具禁声」开关，关闭单个自定义贴图道具自身发出的公屏修改广播，避免与 PS 演出台词同时刷屏。

---

## 1. 整体流程与职责边界

### 1.1 双向流程

```mermaid
flowchart LR
  subgraph Setup["配置阶段"]
    A["SCA 操作旁点击「生成剧本」"] --> B["懒生成/复用固定 UUID 并持久化"]
    B --> C["window.dispatchEvent<br/>SCA:PlayScript:setup"]
    C --> D["PS 弹出编辑器<br/>新建剧本或追加入口"]
  end

  subgraph Runtime["运行阶段"]
    E["游戏中实际操作生效"] --> F["仅穿戴者端确认真实状态变更"]
    F --> G["按沉浸设置决定是否省略 actorUid"]
    G --> H["window.dispatchEvent<br/>SCA:PlayScript:trigger"]
    H --> I["PS 按 UUID 命中入口并演出"]
  end
```

### 1.2 职责分工

| 侧 | 负责内容 | 明确不负责 |
|---|---|---|
| **SCA** | 检测本机 PS、展示「生成剧本」按钮、懒生成与持久化固定 UUID、随配置导入导出 UUID、维护「SCA 道具禁声」开关、派发 `setup` / `trigger` 两类事件、按沉浸规则处理 `actorUid` | 不生成 PS 剧本 JSON、不操作剪贴板、不合并剧本树、不管 Craft 绑定与接收许可、不自行拦截 PS 剧本消息 |
| **PlayScript（PS）** | 暴露 `globalThis.PlayScript.scaEventVersion`、监听 `setup` / `trigger` 事件、唤起编辑器新建/追加剧本入口、按 UUID 匹配入口并执行演出、管理 Craft 绑定与接收许可 | 不猜 SCA 图层/状态对应关系、不依赖图床地址或 `label` 识别事件、不用承担 SCA 自身广播静音 |

---

## 2. 接口协议规范

两类通知均通过同一游戏页面的 `window` 分发 `CustomEvent`，载荷放在 `detail` 中，**均不写入公屏**。

### 2.1 本机检测

```js
export function isPlayScriptEventSupported() {
    const version = Number(globalThis?.PlayScript?.scaEventVersion);
    return Number.isFinite(version) && version >= 1;
}
```

- 建议双方约定为 **`>= 1`** 而非严格 `=== 1`：以后 PS 升级到 `scaEventVersion = 2` 时，旧版 SCA 的「生成剧本」按钮仍可正常工作；`detail.v` 继续固定传 `1`。
- 必须在**绘制/打开界面时动态读取**，不要在插件启动时缓存结果，避免油猴脚本加载顺序早于 PS 导致漏检。
- 未检测到 PS 时，「生成剧本」入口置灰/隐藏，原有贴图与动作限制功能完全照常。

### 2.2 配置入口：`SCA:PlayScript:setup`

玩家点击某个操作旁的「生成剧本」按钮时派发。**只请求打开编辑入口，不触发演出。**

```json
{
  "v": 1,
  "uuid": "827416093582190593",
  "label": "位置 1 · 隐藏"
}
```

### 2.3 触发演出：`SCA:PlayScript:trigger`

玩家 10001 操作了穿戴者 10002 的道具，**操作真正生效后**仅在穿戴者端派发：

```json
{
  "v": 1,
  "uuid": "827416093582190593",
  "actorUid": 10001,
  "targetUid": 10002,
  "group": "ItemArms",
  "itemName": "星月披肩",
  "craftAuthorName": "阿岚"
}
```

匿名操作示例（穿戴者视听受限无法得知操作者时）：

```json
{
  "v": 1,
  "uuid": "827416093582190593",
  "targetUid": 10002,
  "group": "ItemArms"
}
```

### 2.4 字段来源与缺省规则

| 键名 | 何时传 | 来源与处理规则 |
|---|---|---|
| `v` | 两次均传 | 固定数字 `1`，标识本协议版本。 |
| `uuid` | 两次必传 | **不透明非空字符串**（最多 256 字符、不含控制字符）原样保存与全等比对；保留前导零和长整数每一位，严禁先转成 JS `Number`。 |
| `label` | `setup` 必传 | 简短中文/当前语言可读标签（最多 80 字符，如 `"位置 1 · 隐藏"`），仅用于玩家识别入口，PS 不拿它匹配事件。 |
| `targetUid` | `trigger` 必传 | 被操作玩家（即当前客户端穿戴者）的 `Player.MemberNumber`；自己操作自己时与 `actorUid` 相同。 |
| `actorUid` | `trigger` 通常传 | 操作者的 `MemberNumber`。满足匿名条件或无法确认操作者时**彻底省略该键**（不传 `0`、`null` 或 `""`），由 PS 显示「某人」；严禁将隐藏的操作者 UID 或昵称塞进任何其他字段。 |
| `group` | `trigger` 必传 | 此刻实际穿戴的 BC 部位组名（取 `item.Asset?.Group?.Name` 或 `ChatRoomSyncItem` 的 `data.Item.Group`）。SCA 注册在 28 个标准部位组（`ALL_ITEM_GROUPS`），运行时可稳定提供；PS 正式绑定后会用它核对穿戴格，不能用配置来源的旧格子代替。 |
| `itemName` | Craft 时传 | `item.Craft?.Name`（非 Craft 或为空时省略）。 |
| `craftAuthorName` | Craft 时传 | `item.Craft?.MemberName`（非 Craft 或为空时省略）。 |

---

## 3. 数据模型、校验与导入导出（v8 兼容）

### 3.1 UUID 生成与分配策略（101 位 `BigInt` 扩展雪花算法）

- **格式**：纯十进制数字字符串（通常约 30 位，理论上限 31 位，远小于 64 字符上限）。**全程使用 `BigInt` 拼接并立即 `.toString(10)`，严禁转成 JS `Number` 或将 `BigInt` 直接写入 `item.Property`**（避免精度丢失或 `JSON.stringify` 报错）。
- **位段结构（共 101 位）**：

  | 位段 | 位宽 | 内容 | 作用 |
  |---|---|---|---|
  | 时间戳 `ts` | 41 位 | 相对固定纪元 `2025-01-01T00:00:00Z`（`1735689600000n`）的毫秒数（钳制 `>= 0n`） | 够用约 69 年；遇时钟回拨时取 `max(now, lastTs)` 顺延 |
  | 用户 ID `uid` | 32 位 | 当前玩家 `Player.MemberNumber` 无符号 32 位（离线/不可用回退 `0n`） | 不取模、支持 42 亿账号，多账号同时生成绝不撞库 |
  | 序列号 `seq` | 12 位 | 同毫秒内自增序号 `0..4095`（溢出时 `lastTs += 1n` 且归 0） | 同一账号同一毫秒连续生成不撞 |
  | 随机盐 `rand16` | 16 位 | `crypto.getRandomValues(new Uint16Array(1))[0]`（不可用回退 `Math.floor(Math.random() * 65536)`） | 兜底同一账号双开浏览器或离线 `uid=0` 的情况 |

  公式：`((ts << 60n) | (uid << 28n) | (seq << 16n) | rand16).toString(10)`

- **独立性**：每个配置中的每个具体操作各自独立，例如：
  - 「位置 1 · 显示」与「位置 1 · 隐藏」是两个不同的 UUID；
  - 「位置 1 · 隐藏」与「位置 2 · 隐藏」是两个不同的 UUID；
  - 两份独立配置即使按钮同名，也各自分配。
- **懒生成（Lazy Generation）**：只在玩家**首次点击某个操作旁的「生成剧本」**时生成并写入对应字段并持久化。未联动 PS 的道具不生成任何 UUID，避免膨胀道具属性和网络同步体积。
- **稳定复用**：之后再次点击「生成剧本」或实际操作触发时，始终读取原 UUID，不覆盖、不重新生成。
- **隐私说明**：UUID 仅在配置阶段生成并固定，运行期他人操作不会重新生成，因此不影响运行期沉浸匿名；二进制位拼接转十进制后肉眼也不直接露出明文 `MemberNumber`。

### 3.2 推荐存储结构（实体就近存储）

把 UUID 直接挂在对应实体内部，而非另建全局字典，好处是：删除图层/捆法、追加导入发生槽位重排时，UUID 会**自然跟随实体移动或清理**，不会出现下标错位。

1. **图层显隐事件 UUID**（存于 `Textures[i]` 内部）：
   ```js
   // src/assets/constants.js -> DEFAULT_TEXTURE
   PlayScriptEvents: {
       // show: "<uuid>", // 可选，懒生成后写入
       // hide: "<uuid>", // 可选，懒生成后写入
   }
   ```
   - 亦可扁平为 `EventShowId: ""` / `EventHideId: ""`；相比之下 `PlayScriptEvents` 更易扩展后续图层级操作（如蒙版开关等），且只需一个字段入口。
2. **动作限制事件 UUID**（存于 `RestraintStates[i]` 与道具顶层）：
   - 某个捆法启用/切入时触发的 UUID：存于 `RestraintStates[i].eventId`（字符串，默认 `""`）；
   - 停用全部捆法（从激活态 → 无激活态）时触发的 UUID：存于道具顶层 `item.Property.RestraintDisableEventId`（字符串，默认 `""`）。
3. **「SCA 道具禁声」开关**（存于道具顶层）：
   ```js
   // src/assets/constants.js -> DEFAULT_PROPS
   MuteBroadcast: false
   ```
   - 布尔值，默认 `false`（保持现有行为）。

4. **v8 导出 JSON 示例（随道具配置完整导入导出）**：
   ```json
   {
     "type": "ShuangCustomAssets",
     "version": 8,
     "muteBroadcast": true,
     "restraintDisableEventId": "35860329481729304829104827199",
     "textures": [
       {
         "Alias": "面纱",
         "TextureURL": "https://...",
         "PlayScriptEvents": {
           "show": "35860329481729304829104827164",
           "hide": "35860329481729304829104827165"
         }
       }
     ],
     "restraintStates": [
       {
         "id": "r1",
         "name": "轻松背手 · 跪姿",
         "eventId": "35860329481729304829104827180"
       }
     ]
   }
   ```

### 3.3 各模块校验与同步改造点

| 文件 | 改造内容 |
|---|---|
| `src/assets/constants.js` | `DEFAULT_TEXTURE` 增加 `PlayScriptEvents: {}`（或显隐事件字段）；`DEFAULT_PROPS` 增加 `MuteBroadcast: false`、`RestraintDisableEventId: ""`。 |
| `src/assets/customTexture.js` | `extended.BaselineProperty` 同步新增 `MuteBroadcast`、`RestraintDisableEventId`，与 `DEFAULT_PROPS` 保持一致（避免 R132+ `CraftingValidate` / `ValidationSanitizeProperties` 误报缺失或丢字段）。 |
| `src/assets/propertyValidationCompat.js` | `BOOLEAN_PROPERTY_NAMES` 会从 `DEFAULT_PROPS` 自动派生并注册 `MuteBroadcast`；额外用 `register("RestraintDisableEventId", ASSET_NAME, validateEventId)` 按资产名收口注册。保留 `PLAYSCRIPT_PRESERVED_FIELDS` 中的 `Property.PlayScript` 透传兜底。 |
| `src/assets/textureValidation.js` | `sanitizeTexture` / `sanitizeTexturePreservingUnknown` 增加 `PlayScriptEvents` 清洗 helper：仅接受纯对象，值必须是字符串（`trim().slice(0, 64)`），空串丢弃；`sanitizeTexturePreservingUnknown` 同时保留未来可能新增的事件键。 |
| `src/assets/restraintRules.js` | `sanitizeRestraintState` 保留并清洗 `eventId`（字符串，`trim().slice(0, 64)`）。 |
| `src/assets/serverSync.js` | `CRAFT_PROPERTY_KEYS` 从 `Object.keys(DEFAULT_PROPS)` 自动派生，自动包含新顶层字段，确保在 Craft 制作页直接修改/生成剧本时写入 `CraftingSelectedItem.ItemProperty`。 |
| `src/assets/importExport.js` | 导出 JSON 新增 `muteBroadcast` 与 `restraintDisableEventId`（`textures` 与 `restraintStates` 内的 UUID 随数组自然导出）；覆盖导入直接还原；追加导入时图层 UUID 随 `targetMappings` 自然落入目标槽位，捆法 UUID 随 `restraintStates` 合并保留；`muteBroadcast` / `restraintDisableEventId` 在追加模式下仅当原道具未设置时才采用导入值（避免意外覆盖当前配置）。**导入操作本身绝不触发 `SCA:PlayScript:trigger`。** |
| `tools/texture-studio/` | 同步保留/透传 `MuteBroadcast`、`RestraintDisableEventId`、`PlayScriptEvents`、`RestraintStates[i].eventId`，防止玩家用贴图工坊编辑导出后把已绑定的 UUID 和禁声开关洗掉。 |

### 3.4 版本兼容说明

- 当前导入导出配置版本为 v8；所有新字段均为**可选且有安全默认值**，老版本 v8 配置导入时不会报错或触发破坏性迁移。
- 「普通贴图上调试 → 导出配置 → 导入 Craft 制作页」链路会完整保留全部操作 ↔ UUID 映射与禁声开关，无需在 SCA 内存储任何 PS 剧本正文。
- 旧客户端收到包含新字段的道具时，`sanitizeTexturePreservingUnknown` / `PropertyData` 机制可避免未知子字段被洗掉。

---

## 4. 运行期触发、去重与远端同步逻辑

### 4.1 单端触发原则

**只在穿戴者（`Player`）客户端、操作真正生效后派发 `SCA:PlayScript:trigger`。**

- 穿戴者自己操作自己：本地修改并生效后直接 diff 派发一次（`actorUid = Player.MemberNumber`）；随后服务器回显 `ChatRoomSyncItem` 时，因 `data.Source === Player.MemberNumber` 直接跳过，保证**只报一次**。
- 他人操作穿戴者的道具：**操作端不派发 `trigger`**；服务器校验权限并广播 `ChatRoomSyncItem` 后，由穿戴者端捕获变更、完成 diff 并派发一次（`actorUid = data.Source`，或按沉浸规则省略）。
- 结论：**对于所有写入 `item.Property` 的有状态变更，无需额外约定跨端通信协议。**

### 4.2 状态快照与 diff 设计

```js
// 物品实物指纹：不含动态状态（Visible / ActiveRestraintState），用于过滤普通穿脱与换道具
function itemFingerprint(item) {
    if (!item || item.Asset?.Name !== ASSET_NAME) return "";
    const group = itemGroupName(item);
    const craftName = String(item.Craft?.Name || item.Property?.CustomName || item.Property?.Name || "").slice(0, 64);
    const by = Number(item.Craft?.MemberNumber) || 0;
    return `${group}\u0000${item.Asset.Name}\u0000${craftName}\u0000${by}`;
}
```

快照包含：
1. **图层显隐表**：每个非空槽位 `i` 的 `{ visible: texture.Visible !== false, showUuid, hideUuid }`；
   - `true → false` 且 `hideUuid` 非空 ⇒ 产生一次 trigger（`uuid = hideUuid`）；
   - `false → true` 且 `showUuid` 非空 ⇒ 产生一次 trigger（`uuid = showUuid`）。
2. **动作限制状态**：`{ activeId, activeEventId, disableEventId }`；
   - 无 → 有，或 A → B 且新方案 `eventId` 非空 ⇒ 产生一次 trigger（`uuid = 新方案.eventId`）；
   - 有 → 无（停用或删除当前激活方案）且 `disableEventId` 非空 ⇒ 产生一次 trigger（`uuid = disableEventId`）。

### 4.3 触发入口清单

| 触发来源 | 入口文件 | 处理方式 |
|---|---|---|
| 本地切换图层显隐 | `src/assets/listView.js`（`handleSlotAction` `"visible"`） | 修改前后抓快照，同步后仅当穿戴者是 `Player` 且非制作预览时调用 diff 派发。 |
| 本地启停/切换/删除当前捆法 | `src/assets/restraintPanel.js` | 修改前后抓快照，同步后仅当穿戴者是 `Player` 且非制作预览时调用 diff 派发。 |
| 远端修改生效 | `ChatRoomSyncItem` hook（`src/assets/playScriptBridge.js`） | `next(args)` 前后抓快照；确认目标是 `Player`、物品指纹一致、且 `data.Source !== Player.MemberNumber` 时调用 diff 派发。 |

### 4.4 明确不触发 `trigger` 的场景

- 普通穿脱道具、或更换为另一件自定义贴图/Craft（指纹不一致）；
- 在 Craft 制作页预览角色上编辑（`isOnCraftingPreview(item)`）；
- 批量导入配置（`importConfig` 覆盖/追加）；
- 点击「生成剧本」按钮（只发 `setup`，绝不发 `trigger`）；
- 道具已上锁且当前玩家无权修改（操作被拦截，状态未变）；
- 对应操作从未点过「生成剧本」（没有 UUID）；
- 状态未发生实际变化（例如重复设置相同档位/同一激活方案）。

### 4.5 沉浸匿名判断

- **自己操作自己**（`actorUid === targetUid`）：永远不匿名，正常携带 `actorUid`。
- **他人操作**：穿戴者端在 `ChatRoomSyncItem` **应用变更前**（`next(args)` 之前），先用房间里的操作者角色对象调用 BC 原版 **`ChatRoomHideIdentity(actor)`** 并暂存结果；变更生效后按该操作前结果决定是否传 `actorUid`（例如解除遮眼时仍沿用解除前的判断，避免事后补出原本不可见的身份）。
- BC R134/R135 原版 `ChatRoomHideIdentity` 已统一考虑聊天感官剥夺设置、失聪/失明等级与房间例外规则；房间内找不到操作者角色对象、来源 UID 无效或原版函数抛错时，按 fail-closed 匿名处理。
- 仅在缺失 `ChatRoomHideIdentity` 的老旧/简化环境中，回退到操作前 `Player.GetBlindLevel() >= 3`（复用 `src/assets/restraintRules.js` 中防第三方 mod 吞返回值的最外层兼容 hook）。
- 判定为「无法得知操作者」时，派发对象中**完全不包含 `actorUid` 键**（不传 `0`、`null` 或 `""`），也不写入其他字段。

---

## 5. 「SCA 道具禁声」机制设计

### 5.1 定位澄清（重要）

**「SCA 道具禁声」只关闭这个 SCA 道具自身发往公屏的默认修改广播，不限制 PS 剧本的任何节点。**

- 目的：玩家已为该道具配置了 PS 演出时，避免每次操作同时冒出 SCA 默认修改提示和 PS 演出台词造成刷屏/穿帮。
- **不受影响的内容**：
  - PS 剧本的所有节点（发言、动作、私聊、状态控制、道具控制等）全部照常执行；
  - BC 原生自带的穿脱/上锁/挣扎系统消息；
  - SCA 隐藏协议消息（如 `SCA_INFO` 安装标记）；
  - 界面底部仅自己可见的本地状态栏提示（`showStatus`）。

### 5.2 拦截的两处公屏广播

查源码，自定义贴图道具发往公屏的修改广播有且仅有两处：

1. **编辑动作信标**：`src/assets/serverSync.js` → `src/assets/itemEditBeacon.js::sendItemEditBeacon`
   - 类型：`Action`（`Content: "SCA-itemedit"`，`「XX 编辑了 YY 的自定义贴图」`）
   - 拦截位置：`syncItemToServer()` 广播前检查 `item.Property?.MuteBroadcast === true`，为 `true` 时直接跳过 `sendItemEditBeacon`。
2. **动作限制播报**：`src/assets/restraintPanel.js` → `announceRestraint()`
   - 类型：`Emote`（`「XX 启用/切换/停用了动作限制：…」`）
   - 拦截位置：`announceRestraint(message, item)` 内部检查 `item?.Property?.MuteBroadcast === true`，为 `true` 时直接返回。

### 5.3 跨端一致性与开关切换细节

- `MuteBroadcast` 保存在 `item.Property` 中并随服务器同步，因此**无论穿戴者本人还是他人**修改这件已禁声的道具，操作端都能直接读到 `item.Property.MuteBroadcast === true` 并保持静音，无需额外同步。
- 切换禁声开关本身调用 `syncItemToServer(item, null, { beacon: false })`：开启禁声的那一下不会再多发一条「编辑了自定义贴图」的广播；关闭禁声恢复默认行为也不额外刷屏。
- UI 建议放置位置：贴图管理主列表顶部（或隐藏设置页顶部）放置独立开关按钮，配合七语词条（如 `listView.mute_broadcast` / `listView.mute_broadcast_hint`）清晰提示「关闭此道具的默认修改广播（不影响 PS 剧本与游戏原生消息）」。

---

## 6. 旧方案清理与分步实施路线

### 6.1 旧方案清理

按确认结论，**不兼容旧版 `PlayScript.ItemEvent(item, "mode" / "level", data)`**，实现时直接清理：

- 重构 `src/assets/playScriptBridge.js` 为新的 UUID 事件模块（保留导出 `setupPlayScriptBridgeHooks(HookManager)` 方便 `src/main.js` 挂载）；
- 移除 `getRestraintModeSnapshot`、`diffRestraintModeSnapshots`、`diffRestraintLevels`、`reportRestraintModeChange` 及旧 `ItemEvent` 调用逻辑；
- 移除 `tests/regression.test.cjs` 中旧 `ItemEvent` 回归用例，替换为新 UUID 协议测试；
- 保留 `src/assets/propertyValidationCompat.js` 中的 `Property.PlayScript` 透传（以防 PS 自身在道具上写标记字段被洗掉）。

### 6.2 分阶段实施步骤

- **Phase 1 — 数据模型、校验与导入导出**
  - 更新 `constants.js`、`customTexture.js`、`propertyValidationCompat.js`、`textureValidation.js`、`restraintRules.js`、`importExport.js`；
  - 确认 `serverSync.js` 的 `CRAFT_PROPERTY_KEYS` 覆盖新字段；
  - 同步 `tools/texture-studio/` 透传保留新字段，避免工坊编辑丢失 UUID 或禁声开关；
  - 补充导入导出与 `PropertyData` 校验单测。
- **Phase 2 — 「SCA 道具禁声」**
  - 在 `serverSync.js` 与 `restraintPanel.js` 接入 `MuteBroadcast` 拦截；
  - 在贴图管理界面新增开关按钮及七语 i18n 词条；
  - 补充开启/关闭禁声的广播拦截单测。
- **Phase 3 — PlayScript UUID 事件核心**
  - 实现 UUID 生成、动态版本检测、`emitPlayScriptSetup`、`emitPlayScriptTrigger`、沉浸匿名判断；
  - 实现前后快照 diff（图层显隐 + 动作限制启停/切换/删除）与 `ChatRoomSyncItem` 远端去重；
  - 清理旧 `ItemEvent` 桥接代码。
- **Phase 4 — 分散式 Canvas UI（不挤爆现有列表）**
  - **主贴图列表页**：左上角 `动作限制 (1000,25,220,45)` 正下方 `(1000,78,220,44)` 放「道具禁声：开/关」开关（悬停使用大字号自动换行 `drawHoverTooltip`，避开下方 `松紧度：` 文字）；槽位行不新增按钮，仅对已绑定显/隐事件的图层在「显示/隐藏」按钮右上角绘制绿色小圆点角标，并在悬停提示中显示已绑定动作与 UUID。
  - **图层编辑页 → 独立「剧本事件」子页**：在上方 `绑紧/解松` 正下方 `(1050,295,300,50)` 新增 1 个「剧本事件」入口按钮（与下方图层编辑区及 DOM 输入框分离，有绑定时亮绿并显示 `(1/2)` / `(2/2)`，悬停使用右侧大字号 `drawHoverTooltip` 显示 UUID），点击进入宽敞的「图层剧本事件」子页（展示「显示图层时」「隐藏图层时」两块的完整 UUID + `生成/编辑剧本` + `复制 UUID` + `清除`）。进入子页时隐藏全部编辑页 DOM 输入框，右上角返回回到图层编辑页。
  - **动作限制页**：捆法列表摘要末尾标 `[剧本✓]` + 悬停看完整 UUID；列表页底部 `Y=905..945` 放「停用动作限制 · 剧本事件」条；捆法编辑页在口部表情行下方 `Y=800..840` 放「启用此捆法 · 剧本事件」条（`保存/取消` 下移至 `Y=860`）。
  - **防丢机制**：点击「生成剧本」新生成 UUID（或「清除」解绑）时立即静默写入 `item.Property` 并 `syncItemToServer(item, null, { beacon: false })`；新建未保存的图层/捆法点「生成剧本」前自动持久化，防止在 PS 写完剧本后回 SCA 取消导致 UUID 丢失。
  - **无 PS 只读降级**：未安装 PlayScript 时，已有 UUID 依然完整可见并支持「复制」，仅禁用「生成/编辑剧本」按钮。
  - 统一根据 `isPlayScriptEventSupported()` 动态点亮/禁用，点击懒生成 UUID 并发送 `SCA:PlayScript:setup`；
  - 补齐七语词条（CN/TW/EN/DE/FR/RU/UA）。
- **Phase 5 — 测试与实机联调**
  - 更新并运行 `npm test`（`tests/regression.test.cjs`、`tests/texture-studio.test.cjs`）；
  - 按下方联调清单与 PS 新版本做实机验证；
  - 同步更新 `docs/usage-textures.md`、`docs/architecture.md` 与 `AGENTS.md` 项目状态快照。

### 6.3 首次实机联调清单

1. **基础闭环**：执行「隐藏 → 显示 → 隐藏」，两次隐藏应命中同一个 UUID，显示走另一个独立 UUID。
2. **仅配置不演出**：单独点击「生成剧本」，聊天室不应出现任何演出台词。
3. **无重复触发**：穿戴者自己操作时本地触发一次，`ChatRoomSyncItem` 回显不再触发第二次；他人操作时仅穿戴者端触发一次。
4. **沉浸匿名**：穿戴者在失明/沉浸条件下被他人操作时，`detail` 中无 `actorUid` 字段，且其他字段不含操作者身份。
5. **非 Craft → Craft 迁移**：在普通贴图配置「生成剧本」→ 导出 JSON → 导入 Craft 制作页 → 穿戴新 Craft，UUID 与禁声开关保持一致，导入过程不触发演出。
6. **道具禁声**：开启 `MuteBroadcast` 后修改图层/切换捆法，公屏不再出现「编辑了自定义贴图」和「启用了动作限制」广播，但 `SCA:PlayScript:trigger` 与 PS 演出全部正常。
7. **无 PS 降级**：未安装 PS 时，所有原有贴图、动作限制、禁声功能正常，无控制台报错。

---

## 7. 定稿确认与联调注意事项（PlayScript 1.14.325.1.179）

### 7.1 已拍板项
1. **检测版本比较方式**：已确认使用 `Number(globalThis.PlayScript?.scaEventVersion) >= 1`（`detail.v` 保持 `1`）。
2. **字段约束**：`uuid` 为不透明非空字符串（最长 256 字符、不含控制字符）；`label` 最长 80 字符；`group` 为触发时必传的实际穿戴部位核对字段。
3. **沉浸匿名口径**：穿戴者端在 `ChatRoomSyncItem` 应用变更前调用 BC 原版 `ChatRoomHideIdentity(actor)` 暂存结果，生效后按操作前结果决定是否省略 `actorUid`（找不到操作者同样省略）。
4. **「SCA 道具禁声」**：只关闭 SCA 自身的 `Action` 编辑广播与 `Emote` 动作限制播报；禁声时仍发 `trigger`，PS 剧本所有节点与 BC 原生消息不受影响。

### 7.2 联调注意事项
- **未绑定 Craft 仅限作者自测**：PS 侧在未绑定 Craft 时，只响应 `actorUid === targetUid === Player.MemberNumber` 的事件，他人操作不会触发。
- **跨玩家联调**：须先在 PS 将剧本绑定到对应 Craft，穿戴者接收剧本包并穿着该 Craft 后才可触发；超过 12 个入口时双方须使用 `.179` 或更新版。
