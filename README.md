<div align="center">

# ShuangCustomAssets-Mirror

**[ShuangCustomAssets](https://gitgud.io/yeshuang26/shuangcustomassets)（霜系列插件）的自動鏡像與 GitHub Pages 備援節點**

Bondage Club 自訂道具與外觀擴充 · 動態貼圖

[繁體中文](#繁體中文) | [English](#english)

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/awdrrawd/ShuangCustomAssets-Mirror/blob/upstream/LICENSE)
[![Platform](https://img.shields.io/badge/platform-Bondage%20Club-green.svg)](https://www.bondageprojects.com/)

</div>

---

## 繁體中文

### 這個倉庫是什麼

這裡是 [ShuangCustomAssets](https://gitgud.io/yeshuang26/shuangcustomassets)（作者：yeshuang26）的 **GitHub 鏡像**，目的有兩個：

1. **完整備份**：原始碼、完整提交歷史與 tag 都會同步保存。
2. **備援載入節點**：把鏡像建置後的成果發佈到 GitHub Pages，當 Cloudflare Pages / Netlify 連不上時，載入器可以自動改用這裡。

`upstream` 分支與上游完全一致；本倉庫唯一的建置期調整，是把 GitHub Pages 版本內「固定資源」的網址改指向本站（見下方[載入通道](#載入通道)）。功能、問題回報與開發請以上游為準。

### 分支說明

| 分支 | 內容 |
|---|---|
| [`master`](https://github.com/awdrrawd/ShuangCustomAssets-Mirror/tree/master) | 自動化流程（`.github/workflows/mirror.yml`）、本說明，以及供外部圖示引用的 `assets/`；不含原始碼 |
| [`upstream`](https://github.com/awdrrawd/ShuangCustomAssets-Mirror/tree/upstream) | 上游預設分支的完整鏡像（含歷史與 tag），由流程強制對齊，**請勿手動修改** |
| `gh-pages` | 建置產物，由 GitHub Pages 對外提供，只保留最新一次部署 |

### 安裝

**油猴腳本（推薦）**

1. 安裝 [Tampermonkey](https://www.tampermonkey.net/) 之類的使用者腳本管理器。
2. 點擊安裝：[`loader.user.js`](https://raw.githubusercontent.com/awdrrawd/ShuangCustomAssets-Mirror/upstream/loader.user.js)
3. 在彈出的畫面按下 **安裝**，重新整理 Bondage Club 頁面即可。

> 上游也提供其他安裝連結（見[上游說明](https://gitgud.io/yeshuang26/shuangcustomassets)）：
> `https://shuang-custom-assets.pages.dev/loader.user.js`、`https://shuang-custom-assets.netlify.app/loader.user.js`

**書籤載入（不需油猴）**

開啟 [bookmarklet 頁面](https://awdrrawd.github.io/ShuangCustomAssets-Mirror/bookmarklet.html)，把頁面上的連結拖到書籤列，進入遊戲後點一下書籤即可。重新整理後需要再點一次。

### 載入通道

`loader.user.js` 會依序嘗試以下三個來源，前一個失敗才換下一個：

| 順序 | 來源 | 位置 |
|---|---|---|
| 1 | Cloudflare Pages | `shuang-custom-assets.pages.dev`（上游部署） |
| 2 | Netlify | `shuang-custom-assets.netlify.app`（上游部署） |
| 3 | GitHub Pages | `awdrrawd.github.io/ShuangCustomAssets-Mirror`（**本倉庫部署**） |

其他入口的通道數不同：`loader.user_NetlifyFirst.js` 為 Netlify → Cloudflare；書籤為 Cloudflare → GitHub Pages。

> 說明：上游程式碼把固定資源（徽章、警告圖等）寫死為 Cloudflare → Netlify。本倉庫部署的 GitHub Pages 版本會在**建置時**把這些資源的主源改成本站、備援維持 Netlify，讓「從 GitHub Pages 載入的程式碼」連圖片也優先走 GitHub Pages。若上游改版導致替換點對不上，流程會跳過替換（退回上游原樣）並在 Actions 記錄 warning。

### 同步機制

```mermaid
flowchart LR
    A["上游 gitgud.io"] -->|"每 3 小時檢查 HEAD<br/>有更新才同步"| B["upstream 分支<br/>(歷史 + tag)"]
    B -->|build| C["gh-pages"]
    C --> D["GitHub Pages"]
```

- **排程**：每 3 小時一次（也可在 Actions 手動執行）。先用 `git ls-remote` 比對上游 HEAD，沒有更新就直接結束，不 clone、不 build。
- **增量同步**：有更新時，只向上游抓取新增的部分，再強制對齊 `upstream` 分支並同步 tag。
- **建置**：從鏡像的 commit 建置，版本號由 tag 與 commit 數推算，與上游一致。建置前只會替換固定資源的網址（不動 `upstream` 分支）。
- **延遲**：上游更新後，鏡像最多落後約 3 小時。

**驗證鏡像是否最新**：以下兩個指令輸出的 SHA 應該相同。

```bash
git ls-remote https://gitgud.io/yeshuang26/shuangcustomassets.git HEAD
git ls-remote https://github.com/awdrrawd/ShuangCustomAssets-Mirror.git refs/heads/upstream
```

### 回報問題

- 功能、Bug、建議 → 請回報到[上游](https://gitgud.io/yeshuang26/shuangcustomassets)。
- 鏡像不同步、GitHub Pages 無法載入、Actions 失敗 → 歡迎在本倉庫開 [Issue](https://github.com/awdrrawd/ShuangCustomAssets-Mirror/issues)。

### 授權與致謝

程式碼著作權屬於原作者 **yeshuang26**，採用 [MIT License](https://github.com/awdrrawd/ShuangCustomAssets-Mirror/blob/upstream/LICENSE)。本倉庫僅負責鏡像與部署。

---

## English

**ShuangCustomAssets-Mirror** is an automatic GitHub mirror and GitHub Pages fallback node for [ShuangCustomAssets](https://gitgud.io/yeshuang26/shuangcustomassets), a Bondage Club mod for custom items and dynamic textures. The `upstream` branch is identical to upstream; the only build-time change is the fixed-asset origin in the GitHub Pages build (see below). Please report feature requests and bugs upstream.

**Branches**

- `master`: automation (`.github/workflows/mirror.yml`), this README, and `assets/` (referenced by external icons); no source code.
- `upstream`: full mirror of the upstream default branch, including history and tags. Force-synced by the workflow; do not edit by hand.
- `gh-pages`: build output served by GitHub Pages (latest deployment only).

**Install**

- Userscript: [`loader.user.js`](https://raw.githubusercontent.com/awdrrawd/ShuangCustomAssets-Mirror/upstream/loader.user.js) (requires Tampermonkey or a similar manager).
- Bookmarklet: [bookmarklet page](https://awdrrawd.github.io/ShuangCustomAssets-Mirror/bookmarklet.html).

**Load channels**: the loader tries Cloudflare Pages, then Netlify, then this repo's GitHub Pages. Upstream hard-codes fixed assets (badge, warning image, etc.) to Cloudflare then Netlify. The GitHub Pages build rewrites that origin to this site at build time (Netlify stays as fallback), and skips the rewrite with a warning if upstream's code no longer matches.

**Sync**: every 3 hours the workflow compares the upstream HEAD with the last deployed commit and does nothing if they match. Otherwise it fetches only the new objects, force-aligns `upstream` (plus tags), builds, and deploys to GitHub Pages. The mirror can lag upstream by up to about 3 hours.

**License**: MIT, © yeshuang26. This repo only handles mirroring and deployment.
