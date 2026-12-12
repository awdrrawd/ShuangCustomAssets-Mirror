# Discord 频道维护（Bot + REST）

用脚本 / AI 维护一个社区服务器的频道结构：分类、文字 / 论坛 / 公告频道、权限覆盖、AutoMod、Webhook、邀请、置顶内容。本文只写可复用的做法，**不含任何 token、Webhook URL、服务器 ID、用户 ID**。

## 0. 前提

- Bot token：放环境变量 `DISCORD_TOKEN`，或同目录 `.discord-token`（两个都加进 `.gitignore`）
- Bot 权限：Administrator；或最小集合 `Manage Channels / Manage Roles / Manage Webhooks / Manage Guild / Send Messages / Embed Links / Manage Messages / Create Invites / Read Message History`
- 服务器 ID 用 `<GUILD_ID>` 占位；Bot 只在一个服务器时可省略，靠 `GET /users/@me/guilds` 自动识别
- 大陆网络：`NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:<port>`（Node 24 原生支持，无需额外依赖）
- 自检：`GET https://discord.com/api/v10/gateway` 返回 200 才继续

## 1. 认证与自检

```
GET /users/@me                 # Bot 身份
GET /users/@me/guilds          # 是否已拉进目标服务器
GET /guilds/<GUILD_ID>         # features / rules_channel_id / verification_level
```

## 2. 建结构

- 类型：分类 `4`、文字 `0`、公告 `5`（需 COMMUNITY）、论坛 `15`
- 创建：`POST /guilds/<GUILD_ID>/channels`
  `{name, type, parent_id, topic, position, permission_overwrites, rate_limit_per_user}`
- 论坛频道创建时必须带 `available_tags: [{name, moderated:false}]`，**最多 20 个、每个 ≤20 字符**；`default_auto_archive_duration ∈ {60,1440,4320,10080}`
- 频道名用 1–20 位小写 ASCII slug（`bug-reports`），中文说明放 `topic`
- **幂等**：整轮只 `GET` 一次频道列表并缓存，按 `name` 匹配；每建一个就 push 进缓存。每建一个频道都重新 GET 会直接撞 429

## 3. 权限覆盖

- 结构：`{id, type: 0(角色) | 1(成员), allow, deny}`，权限用十进制位串
- 只读：`deny SEND_MESSAGES(2048)`
- 私密：`deny VIEW_CHANNEL(1024) | SEND_MESSAGES(2048)`
- 只让某一人可见：先给 `@everyone` `deny 1024`，再给该成员 `type:1, allow VIEW_CHANNEL(1024)+SEND_MESSAGES(2048)+READ_MESSAGE_HISTORY(65536)+ATTACH_FILES(32768)`
- `PATCH /channels/<ID>` 传 `permission_overwrites` 是**整体替换**，要一次性写全

## 4. 置顶与论坛引导帖

- 文字频道：`POST /channels/<ID>/messages` → `PUT /channels/<ID>/pins/<MSG_ID>`
- `GET /channels/<ID>/pins` 返回的是**消息数组**，不是 `{items}`；按 `items` 解析会以为没有置顶，于是重复发帖
- 论坛频道不能发普通消息（`400 Cannot send messages in a non-text channel`）；要用
  `POST /channels/<ID>/threads {name, message:{content}, flags:2}`，`flags:2` = PINNED
- 幂等：用内容首行标题 / 帖子名比对，已有就跳过

## 5. AutoMod

`POST /guilds/<GUILD_ID>/auto-moderation/rules`

- 邀请链接：`trigger_type:1` + `keyword_filter: ["discord.gg/", "discord.com/invite/"]`
- 提及轰炸：`trigger_type:5` + `mention_total_limit: 6`
- `actions`：`{type:1, metadata:{custom_message}}` 拦截、`{type:2, metadata:{channel_id}}` 告警
- 先 `GET` 规则列表按 `name` 去重

## 6. Webhook / 邀请

- `POST /channels/<ID>/webhooks`：给 CI 打 tag 时推送更新日志；**URL 只存 CI secret，绝不写进仓库或文档**
- `POST /channels/<ID>/invites {max_age:0, max_uses:0}`：永久邀请；先 `GET` 已有的复用，避免重复创建
- vanity 链接需要 3 次 boost，别等

## 7. 开启社区功能（两个坑）

`PATCH /guilds/<GUILD_ID> {features: [...existing, "COMMUNITY"], rules_channel_id, public_updates_channel_id}`

1. 报 `403 Server must raise verification level` 时，**真正缺的是内容过滤**：一起设
   `verification_level: 1, explicit_content_filter: 2`，再重试即可成功。
2. 公告频道：文字 → 公告的 `PATCH {type: 5}` 不被支持（`50086`）；而 `public_updates_channel_id` 指向的频道**删不掉**（`50074`）。可行流程：
   - 把 `public_updates_channel_id` 临时指向另一个文字频道
   - 删掉空频道（先确认没有用户消息，只有系统消息才安全）
   - 新建 `type:5` 频道
   - 再把 `rules_channel_id` / `public_updates_channel_id` 绑回去

## 8. 请求通用

- `429` 带 `retry_after`：按秒数睡够再重试（最多 3 次）
- `5xx`：指数退避重试
- 报错保留 `status` + body 前 300 字符，否则排不动
- 大改前先 `GET` 现状，脚本做成幂等，重复跑只会 `=` 跳过

## 9. 收尾自检

```
GET /guilds/<GUILD_ID>/channels        # 顺序、父子、topic、权限、论坛标签
GET /guilds/<GUILD_ID>/auto-moderation/rules
GET /guilds/<GUILD_ID>/invites
GET /channels/<ID>/pins                 # 每个只读频道应恰好 1 条
GET /guilds/<GUILD_ID>/threads/active   # 论坛引导帖是否 pinned
```

## 10. 不要做的事

- 不要把 token / Webhook URL / 邀请码 / 具体服务器与用户 ID 写进文档、仓库或截图
- 不要删除有用户消息的频道；删除前先 `GET messages?limit=20` 确认只有系统消息
- 不要用 `PATCH` 改频道类型（除公告的特殊流程），类型错了就删了重建
- 不要在每步之间 sleep 等限流；缓存列表 + 429 重试即可
