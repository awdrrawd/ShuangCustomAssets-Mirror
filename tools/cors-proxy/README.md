# SCA 贴图加载代理

给自定义贴图用的可选加载代理（用于绕开图床的 CORS 响应头问题）：**只在直连加载失败时**才会被插件请求，用来处理图床返回不合法（如重复 `Access-Control-Allow-Origin`）或缺失 CORS 头的响应。

部署形态是 Cloudflare Pages 的 advanced mode `_worker.js`。之所以不用普通 Worker：部分网络访问不了 `*.workers.dev`，而 `*.pages.dev` 通常可以。

## 部署

需要 Cloudflare 账号，以及具备 **Cloudflare Pages: Edit** 权限的 API Token。

Linux / macOS / Git Bash：

```bash
export CLOUDFLARE_ACCOUNT_ID=<账户 ID>
export CLOUDFLARE_API_TOKEN=<API Token>
node tools/cors-proxy/deploy.mjs
```

Windows PowerShell：

```powershell
$env:CLOUDFLARE_ACCOUNT_ID="<账户 ID>"
$env:CLOUDFLARE_API_TOKEN="<API Token>"
node tools/cors-proxy/deploy.mjs
```

可选环境变量：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PROJECT_NAME` | `sca-cors-proxy` | Pages 项目名，同时决定 `<项目>.pages.dev` |
| `PRODUCTION_BRANCH` | `main` | 生产分支 |

脚本会查询（不存在则创建）Pages 项目，然后用 direct upload 上传 `worker.mjs`（服务端文件名为 `_worker.js`），最后输出部署地址。修改 `worker.mjs` 后重新执行一次即可更新。

> 凭证只从环境变量读取，不要提交到仓库；脚本和源码里都不包含账号、Token、账户 ID。

## 在插件里启用

设置 → 图片控制 → 跨域代理，填写：

```
https://<项目名>.pages.dev/?url={url}
```

- `{url}`：URL 编码后的原图地址（推荐）
- `{url_raw}`：原样地址（仅路径式代理需要）
- 留空 = 关闭

## 行为

| 项 | 规则 |
|---|---|
| 目标协议 | 只允许 `https://`；`http:`、带账号密码的地址返回 400 |
| 方法 | GET / HEAD / OPTIONS（OPTIONS 直接 204，其余 405） |
| 大小 | 上游 `Content-Length` > 25 MB 返回 413 |
| 超时 | 上游 12 秒未完成返回 502（短于插件默认的 15 秒图片超时） |
| 缓存 | 上游响应在 Cloudflare 边缘缓存 1 小时；浏览器侧 2xx 为 `public, max-age=300`，避免每次渲染都回源图床 |
| 响应头 | 强制单值 `Access-Control-Allow-Origin: *`；透传 `Content-Type`、`ETag`、`Last-Modified` |
| 状态码 | 原样透传（404 也会带上 CORS 头，插件会显示 HTTP 404 而不是 CORS 错误） |

## 安全提示

- 默认**不限制目标域名**：任何知道地址的人都能把它当通用代理使用。需要收紧时，在 `worker.js` 的 `fetch` 开头加一个 hostname 白名单即可。
- 代理服务器能看到被代理的图片 URL 和请求方 IP，请只部署在自己信任的账号下。
- 免费额度以 Cloudflare Pages Functions 当前套餐为准；被滥用时优先加白名单或改用私有部署。
