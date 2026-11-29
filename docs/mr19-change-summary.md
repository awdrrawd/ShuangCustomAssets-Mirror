# MR !19 变更摘要与 R1–R11 风险处理对照

> 配套文档：逐项证据与代码路径见 [`review-mr19.md`](review-mr19.md)。
> 本文只做变更总览、风险处理结果和合并前检查。

## 0. 元信息

| 项 | 内容 |
|---|---|
| MR | `yeshuang26/shuangcustomassets!19` |
| 原始标题 | `fix(SCA): 補完 R134 相容性缺口 — PropertyData 登記、Block 豁免收斂、CDN 多源回退` |
| 目标分支 | `master`（基线 `fc8ee07`） |
| 原始 MR head | `e0c6bd7`（2 个提交） |
| 审阅后分支 | `mr19-r1-scope`（基于 `origin/mr/19`） |
| 追加提交 | 10 个（R1–R11，R10/R11 合并为一个提交） |
| 追加改动规模 | `e0c6bd7..mr19-r1-scope`：29 文件，+735 / −127 |
| 验证 | 全量 154 tests / 0 fail；production 构建成功 |
| 当前检出 | `master`（分支未推送、未合并） |

## 1. 原始 MR 的 2 个提交

| 提交 | 内容 |
|---|---|
| `050c395` | R134 兼容：`registerScaPropertyData()` 注册 `Textures`/`Hide*`/`SCTGroup`；Block 豁免收窄；CDN 多源回退；bookmarklet 补 Netlify；`SCA_tietie_logo.png` 无损转调色板（420,914 → 118,335 B，逐像素一致） |
| `e0c6bd7` | 贴贴旋转改为绕画布几何中心；对话框标题/字号线调整；对齐点按钮等分布局 |

## 2. 审阅后追加的 10 个提交

| # | 提交 | 类型 | 摘要 |
|---|---|---|---|
| R1 | `aef7fb5` | fix | `PropertyData` 校验器按 `asset.Name` 收口；`compare`/`isSubset` 对其他资产退回 BC 默认语义 |
| R2 | `1da9b20` | fix | 注册失败/不可扩展只告警；先装兼容 hook 再注册；`CommonDeepEqual` 缺失回退 `===` |
| R3 | `062b2c4` | docs | 同步 AGENTS、中英文贴贴/安全文档、README 书签；mirrors 测试锁 README 片段 |
| R4 | `41e5a96` | fix | 收道具/打开编辑框保留未知贴图字段；导入/导出仍严格 |
| R5 | `58a69aa` | refactor | 布尔属性注册清单从 `DEFAULT_PROPS` 派生 |
| R6 | `1f45add` | docs | 补充旋转中心变更的升级提示 |
| R7 | `fc22304` | test | 抽取 CDN 回退、Block 豁免纯函数并补测试；层数上限测试（后由 R11 调整预期） |
| R8 | `4533dbe` | fix | 图标类固定资源改用入口源 `BADGE_ICON_URL`，避免主源挂掉裂图 |
| R9 | `02f9102` | docs | 澄清 Block 豁免只按聚焦组生效，聚焦组内仍豁免 |
| R10/R11 | `6329f0d` | fix | 固定资源 5s 超时；超过 18 层的 `Textures` 原样保留、不自动回写 |

## 3. R1–R11 对照表

| 编号 | 原级别 | 风险摘要 | 处理结果 | 提交 |
|---|---|---|---|---|
| R1 | 中 | 全局注册可能改写其他 mod 的同名字段 | 只对本插件两个资产执行校验；外部资产 `validate` 原样放行、`compare` 用 `===`、`isSubset` 视为等价 | `aef7fb5` |
| R2 | 中 | 注册抛错会中断 `start()` 后续初始化 | `Object.isExtensible` 预检 + 逐字段 try/catch + `safeDeepEqual`；注册移到兼容 hook 之后 | `1da9b20` |
| R3 | 中 | 文档与实现/仓库规则冲突 | AGENTS、贴贴（中英）、安全（中英）、README 书签、mirrors 测试全部同步 | `062b2c4` |
| R4 | 低-中 | 收道具时白名单重建会丢未知贴图字段 | 新增 `sanitizeTexturePreservingUnknown`，接收与 Load 保留未知顶层/姿势字段；导入/导出/备份导入仍严格 | `41e5a96` |
| R5 | 低 | 布尔注册清单与 `DEFAULT_PROPS` 双源漂移 | 从 `DEFAULT_PROPS` 过滤布尔值派生 | `58a69aa` |
| R6 | 低 | 旋转中心语义变更导致旧旋转视觉位移 | 接受新行为；中英文使用文档补升级提示 | `1f45add` |
| R7 | 低 | CDN 回退、Block 豁免、层数上限缺测试 | 抽取 `chooseFixedAssetUrl`/`createFixedAssetResolver`/`shouldExemptTextureBlock`；新增 8 + 11 条测试 | `fc22304` |
| R8 | 低 | 设置页/标签/预览图标不走多源回退 | 新增入口源 `BADGE_ICON_URL`，三处图标改用它；登录徽章/警告图仍走多源解析 | `4533dbe` |
| R9 | 提示 | 「不再影响 Activity」表述过宽 | 只改注释/AGENTS：非聚焦组不受影响，聚焦组内仍豁免（保证贴图可用） | `02f9102` |
| R10 | 提示 | 串行镜像探测，黑洞源 15s × N | `getCorsImage` 支持可选超时；固定资源使用 5s，默认用户贴图仍 15s | `6329f0d` |
| R11 | 提示 | 超过 18 层被截断并触发自动回写 | 超限不截断、不返回 error，原样保留；消费者只使用前 18 层；旧客户端保存也不会丢额外层 | `6329f0d` |

## 4. 运行行为变化

| 场景 | 变化 |
|---|---|
| 其他 mod 使用 `Textures`/`HideOverrides` 等同名属性 | 不再被 SCA 校验器改写；压缩/子集比较恢复 BC 默认语义 |
| `PropertyData` 不可扩展或 `PropertyDataEntry` 结构变化 | 注册降级为告警，兼容 hook 继续工作，不再中断启动 |
| 收到/打开 SCA 贴图时遇到未知字段 | 保留；显式导入/导出仍按严格白名单 |
| 收到超过 18 层的 `Textures` | 原样保留；当前版本渲染/列表/刷新/异常保护/未信任扫描只看前 18 层；不再自动回写截断结果 |
| 固定资源镜像 | 单源 5s 超时；三个镜像最坏等待从约 45s 降到约 15s |
| 设置页/玩家标签/道具预览图标 | 从当前加载入口源取图；登录徽章与警告图仍走 `resolveTextureImageUrl` 多源解析 |
| Block 豁免 | 非聚焦组恢复原有 Block；聚焦组内仍豁免（Dialog/Activity 等调用端不区分） |
| 贴贴旋转 | 绕画布几何中心；旧版本保存的非零旋转会按新中心重新渲染 |

## 5. 验证记录

```text
node --test tests/*.test.cjs
→ 154 tests / 154 pass / 0 fail

node node_modules/rollup/dist/bin/rollup -c --environment NODE_ENV:production
→ created dist in 1.2s
```

新增/调整的测试：

- `tests/fixed-asset.test.cjs`：8 条，覆盖回退顺序、loading 不跳级、全失败兜底、缓存行为；
- `tests/texture-block.test.cjs`：11 条，覆盖原结果、Enclose、Focus、DialogFocusItem、资产/组不匹配；
- `tests/regression.test.cjs`：
  - R1 资产收口、`DEFAULT_PROPS` 全覆盖、重复注册幂等；
  - R2 冻结对象、单字段构造失败、`CommonDeepEqual` 缺失；
  - R4 未知顶层/姿势字段保留；
  - R10 固定资源 5000ms、用户贴图默认 15000ms；
  - R11 超限保留、尾部 null 清理。

## 6. 已知边界

1. **R9 的聚焦组豁免仍保留**：聚焦组内的 Activity/其他检查仍可能拿到 `false`；这是为了让贴图在 Block 组里可打开/使用。若要收紧到「只看 `DialogFocusItem`」，需要真机验证物品列表/挣扎路径，当前未做。
2. **R8 图标没有二次回退**：`BADGE_ICON_URL` 使用入口源；若入口源缺少 PNG（正常部署不会），图标仍会裂。登录徽章/警告图有多源回退。
3. **R10 仍是串行回退**：5s/源，最坏仍是 N × 5s；没有改成并行竞速/预取，以免增加请求和失败日志。
4. **显式导入/备份导入仍限制 18 层**：`importExport` 与 `persistence.importPlayerBackup` 会拒绝超过上限的配置；这是用户主动导入时的严格校验，不走 R11 的接收保留路径。
5. **R6 无数据迁移**：旧 `rotation` 数值保留，但视觉按新中心解释；已在 `docs/usage-tietie.md` 中英文加升级提示。
6. **未做真机验证**：本次只有 Node 测试与 production 构建；图标断网表现、字体排版、Activity/Struggle 时序、贴贴旋转实机效果仍需游戏内回归。

## 7. 合并/应用方式

分支 `mr19-r1-scope` 基于 `origin/mr/19` 的 `e0c6bd7`，包含原始 MR + 10 个追加提交；**没有 push**。

可选方式：

1. 从 `mr19-r1-scope` 新建一个 MR 指向 `master`（作为 MR !19 的替代/修订版）；
2. 把 10 个提交交给 MR 作者，让他更新原 MR；
3. 先合并原 MR !19，再把 `e0c6bd7..mr19-r1-scope` rebase/cherry-pick 到新 master（注意 R1–R11 依赖原 MR 的代码）。

合并前建议再跑一次：

```bash
git diff --stat e0c6bd7..mr19-r1-scope
node --test tests/*.test.cjs
node node_modules/rollup/dist/bin/rollup -c --environment NODE_ENV:production
```

## 8. 提交清单

```text
6329f0d fix(SCA): 固定资源短超时并保留超限贴图层
02f9102 docs(SCA): 澄清 Block 豁免仅按聚焦组生效
4533dbe fix(SCA): 图标类固定资源使用入口源，避免主源挂掉裂图
fc22304 test(SCA): 补齐 CDN 回退、Block 豁免与层数上限回归
1f45add docs(customTietie): 补充旋转中心升级提示
58a69aa refactor(SCA): 布尔属性注册清单从 DEFAULT_PROPS 派生
41e5a96 fix(SCA): 收道具/打开编辑框时保留未知贴图字段
062b2c4 docs(SCA): 同步注册+兜底、旋转中心与多源 CDN 文档
1da9b20 fix(SCA): 自定义属性注册失败时降级而不是中断启动
aef7fb5 fix(SCA): PropertyData 校验器按资产收口
```
