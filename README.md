<div align="center">

# ShuangCustomAssets

**霜系列插件 - 自定义道具与外观扩展**
让玩家上传图床链接实现动态贴图效果

[简体中文](./README.md) | [English](./README.en.md)

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/platform-Bondage%20Club-green.svg)](https://www.bondageprojects.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)

</div>

## 📦 安装教程

### 油猴脚本安装

**方法一：一键安装（推荐）**
1. 点击这个链接：[loader.user.js](https://gitgud.io/yeshuang26/shuangcustomassets/-/raw/master/loader.user.js)
2. Tampermonkey 会自动弹出安装界面
3. 点击 **安装** 完成

> 备用链接1 `https://shuang-custom-assets.pages.dev/loader.user.js`
> 备用链接2 `https://shuang-custom-assets.netlify.app/loader.user.js`

**Beta 测试版安装**（尝鲜，可选）

新功能先发测试服：`https://test.shuang-custom-assets.pages.dev`

1. 在油猴里先**停用**（不要删除）正式版 `loader.user.js`
2. 打开 [`loader.beta.user.js`](https://test.shuang-custom-assets.pages.dev/loader.beta.user.js)，点 **安装**
3. 刷新游戏页面

> 正式版与 Beta 共用启动守卫 `__ShuangAssetsStartup`：同时启用时先加载的生效，Beta 会被跳过并在控制台提示。换回正式版时停用 Beta、启用正式版即可。
> Beta 不提供书签安装，道具与配置和正式版完全通用。

**方法二：手动安装**
1. 点击这里下载脚本：[`loader.user.js`](loader.user.js)
2. 打开 Tampermonkey 管理面板
3. 点击 **添加新脚本**
4. 将下载的脚本内容粘贴进去
5. 保存并刷新游戏页面

### 方法三：用书签加载（Bookmarklet，无需油猴）

适合无法安装油猴、或在临时设备上使用。原理是新建一个 `javascript:` 书签，点击时把插件模块注入当前游戏页面。

1. 显示浏览器书签栏（`Ctrl+Shift+B` / `Cmd+Shift+B`）
2. 新建一个书签，名称填 `ShuangCustomAssets`
3. 网址一栏粘贴下面这一整行：

```text
javascript:(async()=>{const h=location.hostname;if(!/(bondageprojects|bondage-europe|bondageeurope|bondage-asia)/.test(h)){alert('请在 Bondage Club 游戏页面使用此书签');return}console.log('[ShuangCustomAssets] 正在加载...');const urls=['https://shuang-custom-assets.pages.dev/assets/main.js','https://shuang-custom-assets.netlify.app/assets/main.js','https://awdrrawd.github.io/ShuangCustomAssets-Mirror/assets/main.js'];for(const u of urls){try{await import(u+'?t='+Date.now());return}catch(e){console.warn('[ShuangCustomAssets] 加载失败:',u,e?.message??e)}}alert('ShuangCustomAssets 加载失败，请检查网络或改用油猴安装')})()
```

4. 打开 Bondage Club，点击书签栏里的 `ShuangCustomAssets`
5. 控制台出现 `[ShuangCustomAssets] 正在加载...` 且角色界面出现插件功能即成功

说明：

- 书签注入的是 `dist/assets/main.js` 模块，和油猴版使用同一份构建
- **刷新页面后需要再点一次书签**；长期使用建议装油猴版
- 仅支持上面列出的 BC 镜像域名；Cloudflare 加载失败时会自动尝试 GitHub Pages 镜像
- 也可以打开 [`bookmarklet.html`](https://shuang-custom-assets.pages.dev/bookmarklet.html) 已部署页面，把页面上的链接直接拖到书签栏

## 📚 使用教程

详细的使用文档请参考以下链接：

| 教程 | 说明 | English |
|------|------|---------|
| [使用教程总览](./docs/usage-overview.md) | 功能一览与快速上手 | [Overview](./docs/en/usage-overview.md) |
| [贴图管理基础](./docs/usage-textures.md) | 添加、编辑、删除图层，显示/隐藏切换 | [Textures](./docs/en/usage-textures.md) |
| [编辑面板详解](./docs/usage-edit-panel.md) | URL、偏移、缩放、旋转、透明度、镜射、移动拖拽 | [Edit Panel](./docs/en/usage-edit-panel.md) |
| [动作独立配置](./docs/usage-pose-settings.md) | 统一绑定姿势、表情与眨眼动作，支持批量配置和联动组合 | [Per-Action](./docs/en/usage-pose-settings.md) |
| [隐藏设置](./docs/usage-hide-settings.md) | 隐藏头部、身体、服饰、道具等部位（8 个分类），支持逐组详细调整与贴图异常时保留原服装 | [Hide Settings](./docs/en/usage-hide-settings.md) |
| [自定义贴贴](./docs/usage-tietie.md) | 多人组队站位：最多 20 人共享位置、缩放与前后顺序 | [Custom Cuddle](./docs/en/usage-tietie.md) |
| [导入导出](./docs/usage-import-export.md) | JSON 配置的导出、分享和导入 | [Import/Export](./docs/en/usage-import-export.md) |
| [安全设置](./docs/usage-security.md) | 域名白名单、不可信域名提示、动图播放 | [Security](./docs/en/usage-security.md) |

> 英文版完整文档见 [docs/en/](./docs/en/) 目录，英文版 README 见 [README.en.md](./README.en.md)。

### 开发版安装

本地开发请使用开发版加载器：[`loader.dev.user.js`](loader.dev.user.js)

1. 启动本地构建和服务器：
   ```bash
   npm install
   npm run dev      # 终端1: 构建监听
   npm run serve    # 终端2: 本地服务器
   ```
2. 安装 `loader.dev.user.js` 到油猴
3. 刷新游戏页面

### 安装验证

安装完成后：
- 刷新游戏页面
- 控制台会显示 `[ShuangAssets] Shuang自定义道具扩展 v0.2.x ✅ loaded`（版本号随构建变化）
- 进入任意部位的物品栏，可找到「自定义贴图」道具；「杂项」栏还可找到「自定义贴贴」道具

## 💬 帮助与反馈

遇到问题、想交流贴图做法、跟进版本更新，或者想找人一起拍照，加入 Discord 服务器：

[**加入 Discord 服务器**](https://discord.gg/vdhWjMpm8C)　（永久邀请，`discord.gg/vdhWjMpm8C`）

报 bug 前请先看 `#faq`；在 `#bug-reports` 发帖时按模板填全：

- 控制台首行 `[ShuangAssets] Shuang自定义道具扩展 vX.Y.Z`（F12 → Console）
- 通道：正式版 / Beta
- 浏览器 + 油猴版本 + 所在的 BC 服务器
- 复现步骤、期望与实际、报错截图
- 其他模组（怀疑冲突时列出）

代码与翻译的修改仍走仓库 MR：<https://gitgud.io/yeshuang26/shuangcustomassets>

## ✨ 功能特性

### 自定义贴图道具

- **多图层支持**：单个道具支持最多 18 个独立图层
- **全部位可用**：注册到所有物品部位组，任意位置都可使用
- **URL 贴图**：玩家输入图床链接，动态加载自定义贴图
- **参数调节**：每个图层可独立调整 X/Y 偏移、缩放、旋转
- **实时预览**：参数修改后自动刷新角色模型
- **本地调节**：调整时不上传服务器，确认后才同步
- **导入导出**：支持 JSON 配置导入导出，方便分享

### 自定义贴贴道具

- **多人合影**：把同房间最多 20 名玩家排成一组，共享位置、缩放和前后顺序
- **自由摆位**：拖动、四角缩放、滚轮微调，可设置对齐点（脚底 / 胸口 / 头顶）与水平/垂直翻转
- **组管理**：创建或加入房间里的组、拉人、分页成员列表、踢出已离开房间的成员
- **同步**：组状态保存在每个成员自己的道具里，随外观同步，换房/重登后保留；摘掉道具即退出
- **人人可编辑**：任何组员都能调整任意成员的位置，确认后统一同步

详细操作见 [自定义贴贴](./docs/usage-tietie.md)。

### 编辑器界面

```
贴图管理
├── 图层列表（最多 18 个）
├── 添加新贴图
├── 确认保存（同步到服务器）
├── 导出配置（复制到剪贴板）
└── 导入配置（从剪贴板读取）

图层编辑
├── 贴图 URL
├── X 偏移 / Y 偏移
├── 缩放 / 旋转
└── 删除 / 确认 / 取消
```

## 🎮 使用方法

### 添加自定义贴图

1. 在任意部位物品栏找到"自定义贴图"并装备
2. 点击道具打开编辑面板
3. 点击"添加新贴图"创建图层
4. 输入图床 URL（需支持 CORS）
5. 调整偏移、缩放、旋转参数
6. 点击"确认"返回列表
7. 点击"确认保存"同步到服务器

### 使用自定义贴贴

1. 在「杂项」物品栏装备「自定义贴贴」
2. 点击道具，选择「创建组！」或「加入贴贴！」
3. 在成员页点击任意成员，拖动或缩放调整位置，点击「确认并返回」同步

最多 20 人；摘下道具即退出。详见 [自定义贴贴](./docs/usage-tietie.md)。

### 推荐图床

需支持 CORS 的图床服务：
- GitHub Pages
- jsDelivr CDN
- imgur（需配置）

### 配置导入导出

- **导出**：点击「导出配置」，配置 JSON 自动复制到剪贴板
- **导入**：复制配置 JSON 到剪贴板，点击「覆盖导入」或「追加导入」

配置格式：

```json
{
  "type": "ShuangCustomAssets",
  "version": 8,
  "textures": [
    {
      "TextureURL": "https://...",
      "Alias": "图层别名",
      "OffsetX": 0,
      "OffsetY": 0,
      "ScaleX": 100,
      "ScaleY": 100,
      "Rotation": 0,
      "Opacity": 100,
      "MirrorH": false,
      "MirrorV": false,
      "Visible": true
    }
  ],
  "overridePriority": { "Layer1": 50 },
  "hideHead": false,
  "hideClothing": false
}
```

## 🛠️ 开发

```bash
# 安装依赖
npm install

# 开发模式（监听文件变化）
npm run dev

# 构建
npm run build

# 本地测试服务器
npm run serve
```

### 部署到 Cloudflare Pages

同一个 `dist` 有两个通道，可按需分别发布：

| 通道 | `--branch` | 访问地址 | 对应 loader |
| --- | --- | --- | --- |
| Beta | `test` | `https://test.shuang-custom-assets.pages.dev` | `loader.beta.user.js` |
| 正式服 | `master`（项目生产分支） | `https://shuang-custom-assets.pages.dev` | `loader.user.js` |

```bash
# 安装 wrangler（如果还没安装）
npm install -g wrangler

# 登录 Cloudflare
wrangler login

# 只更新 Beta：正式服完全不动
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=test

# 正式服 + Beta 一起更新（先 Beta 后正式服，正式服失败时 Beta 不会落后）
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=test
wrangler pages deploy dist --project-name=shuang-custom-assets --branch=master
```

两次部署互不影响：`--branch=test` 只移动 `test.shuang-custom-assets.pages.dev` 别名，`--branch=master` 只更新生产域名。本地 `deploy.sh`（已 gitignore）封装了上面的组合：`bash deploy.sh` 两通道全发、`bash deploy.sh beta` 只发 Beta、`bash deploy.sh prod` 只发正式服。

> 代码快速更新
> ```bash
> npm run build
> bash deploy.sh        # Beta + 正式服；只发 Beta 用 bash deploy.sh beta
> netlify deploy --prod
> ```

### 添加新道具

1. 在 `src/assets/` 目录下创建新文件，例如 `myAsset.js`
2. 编写道具定义并导出注册函数
3. 在 `src/assets/index.js` 中导入并注册

详细教程请参考 [docs/HOW_TO_ADD_ASSETS.md](./docs/HOW_TO_ADD_ASSETS.md)

## 📁 目录结构

```
ShuangCustomAssets/
├── src/
│   ├── assets/               # 道具定义目录
│   │   ├── index.js          # 道具注册入口
│   │   ├── _template.js      # 道具模板
│   │   ├── customTexture.js  # 自定义贴图道具
│   │   └── customTietie/     # 自定义贴贴道具
│   ├── lib/
│   │   ├── assetManager.js   # 资产管理器封装
│   │   └── utils.js          # 工具函数
│   ├── main.js               # 主入口
│   └── modInfo.js            # 插件信息
├── dist/                     # 构建输出
│   └── shuang-assets.js      # 编译后的代码
├── docs/                     # 文档
├── loader.dev.user.js        # 开发版油猴脚本
├── loader.user.js            # 生产版油猴脚本
├── package.json
├── rollup.config.js
└── README.md
```

## 📋 技术细节

### 道具注册

道具注册到所有物品部位组，确保玩家可以在任意位置使用：

```javascript
const ALL_ITEM_GROUPS = [
    "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
    "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
    "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
    "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
    "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
    "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings",
    "ItemHandheld"
];
```

### 数据同步

道具属性通过 `Item.Property.Textures` 存储并自动同步到其他玩家：

- `ChatRoomCharacterItemUpdate` - 同步到服务器
- `CharacterRefresh` - 刷新角色画布
- 其他玩家收到同步后会自动加载相同 URL 的贴图

## 📦 依赖

- [@sugarch/bc-asset-manager](https://github.com/SugarChain-Studio/bc-modding-utilities)
- [@sugarch/bc-mod-hook-manager](https://github.com/SugarChain-Studio/bc-modding-utilities)
- bondage-club-mod-sdk

## License

MIT

## Build and maintenance

Run `npm ci`, `npm test`, and `npm run build`. Deploy the whole `dist/` directory; the entry is `dist/assets/main.js`. SDK and application modules are bundled locally. [Loading, backup and translation architecture](./docs/architecture.md).
