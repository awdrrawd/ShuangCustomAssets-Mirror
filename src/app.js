import "bondage-club-mod-sdk";
import { setupPersistence, persistenceAssetsReady } from "./lib/persistence.js";
/**
 * ShuangCustomAssets 主入口
 */

import { AssetManager } from "@sugarch/bc-asset-manager";
import { HookManager } from "@sugarch/bc-mod-hook-manager";


import ModInfo from "./modInfo.js";
import { registerAssets, initAssets } from "./lib/assetManager.js";
import { Logger } from "./lib/utils.js";
import { setupGifAnimationHooks } from "./lib/gifAnimationLoop.js";
import { setupModTagHooks, hasScaTag } from "./lib/modTag.js";
import assets from "./assets/index.js";
import { ASSET_NAME } from "./assets/constants.js";
import { setupLoginBadge, setupDialogHooks } from "./assets/customTexture.js";
import { initSettings, setupSettingsHooks } from "./assets/settings.js";
import { setupItemEditBeacon } from "./assets/itemEditBeacon.js";
import { setupPropertyValidationCompat, setupCraftingPropertyCompat, registerScaPropertyData } from "./assets/propertyValidationCompat.js";
import { overlayCraftingProperties } from "./assets/serverSync.js";
import { setupRefreshWidget } from "./assets/refreshWidget.js";
import { setupRestraintHooks } from "./assets/restraintRules.js";
import { setupLayerPriorityHooks, setupColorizeHooks } from "./assets/render.js";
import { setupPlayScriptBridgeHooks } from "./assets/playScriptBridge.js";
import { setupCustomIconHooks } from "./assets/customIcon.js";

// 暴露给控制台，方便排查时打开过程日志：ShuangAssets.Logger.debugEnabled = true
/** @type {any} */ (globalThis).ShuangAssets = { Logger };

/**
 * 初始化插件
 */
let resolveAssets, rejectAssets;
const assetsLoaded = new Promise((resolve, reject) => { resolveAssets = resolve; rejectAssets = reject; });

function init() {
    // 注册所有道具
    registerAssets(assets);

    // 初始化道具（在 AssetManager.afterLoad 中执行）
    AssetManager.afterLoad(() => {
        try {
            initAssets();
            persistenceAssetsReady();
            // 设置登录页面加载标识
            setupLoginBadge(HookManager);
            // 注册对话框交互 hook（编辑退出返回列表、隐藏互动格线）
            setupDialogHooks(HookManager);
            // 注册画面切换 / 登入时的动图续播钩子
            setupGifAnimationHooks(HookManager);
            // 注册 mod 安装状态广播与状态图标（Hidden 消息收发 + 角色第二行图标）
            setupModTagHooks(HookManager);
            // 注册编辑动作信标接收钩子（把 SCA-itemedit Action 本地化为接收方语言）
            setupItemEditBeacon(HookManager);
            // 注册房间贴图刷新悬浮按钮（只在聊天室显示）
            setupRefreshWidget(HookManager);
            // 注册动作限制运行期钩子（加载时同步原生效果/表情，刷新时自动落到允许姿势）
            setupRestraintHooks(HookManager);
            // 让动作独立设置的图层优先级在 BC 排序图层时生效
            setupLayerPriorityHooks(HookManager);
            // BC 原生调色盘拖动时降采样并节流重绘，停手补高清
            setupColorizeHooks(HookManager);
            // 注册 PlayScript 道具事件桥接（可选；远端修改以穿戴者客户端确认后上报）
            setupPlayScriptBridgeHooks(HookManager);
            // 注册自定义道具图标钩子（允许将任意贴图图层作为道具图标）
            setupCustomIconHooks(HookManager);
            // 注册扩展设置页面（玩家登录后可用）
            HookManager.afterPlayerLogin(() => {
                initSettings();
            });
            // 唯一的常驻加载确认行（其余过程日志走被 gate 的 Logger.info）
            console.log(`[ShuangAssets] ${ModInfo.fullName} v${ModInfo.version} ✅ loaded`);
            resolveAssets();
        } catch (error) { rejectAssets(error); }
    });
}

/**
 * setup 函数 - 传给 AssetManager.init
 */
function setup() {
    init();
}

// main.js owns the shared startup promise, including concurrent mirror loads.
export async function start() {
    if (globalThis.bcModSdk.getModsInfo().some(mod => mod.name === ModInfo.name)) return;
    try {
        // 加载 SDK
        // SDK is bundled so startup does not depend on a separate CDN request.

        // 注册模组
        const mod = /** @type {any} */ (globalThis).bcModSdk.registerMod({
            name: ModInfo.name,
            fullName: ModInfo.fullName,
            version: ModInfo.version,
            repository: ModInfo.repository
        });

        // 初始化 HookManager
        HookManager.initWithMod(mod);
        // Hide custom assets from characters without SCA instead of letting BC equip
        // and subsequently remove them during synchronization.
        AssetManager.enableCustomAssetUseValidation(hasScaTag);
        setupPersistence(HookManager);
        setupSettingsHooks(HookManager);
        setupPropertyValidationCompat(HookManager);
        setupCraftingPropertyCompat(HookManager);
        // 先装兜底 hook，再尝试把自定义属性注册进 BC 的 PropertyData：
        // 注册失败时（BC 内部结构变化/PropertyData 不可扩展）只告警，兜底 hook 仍然生效。
        // 这一步仍早于任何道具载入，注册时机不受影响。见 propertyValidationCompat.js。
        registerScaPropertyData();

        // Hook CraftingDeserialize：修复空名称的自制道具被丢弃的问题
        // BC 的 CraftingDeserialize 在 Name 为空时返回 null，导致无名称的自制道具在重新登录后丢失
        // 这里在反序列化前将空名称替换为默认值
        // 注意：必须使用 CraftingSerializeFieldSep ("¶") 作为分隔符，
        // CraftingDeserialize 内部用 "¶" 分隔各个字段，Item/Property/Lock/Name/.../Description/.../Effects
        // 如果错误使用 CraftingSerializeItemSep ("§")，单个道具字符串中不含 "§"，
        // split 会返回整个字符串作为单个元素，再 join 会追加 "§§§Crafted Item" 到末尾破坏数据
        HookManager.hookFunction("CraftingDeserialize", 0, (args, next) => {
            const craftString = args[0];
            if (typeof craftString === "string" && craftString.length > 0) {
                const sep = typeof CraftingSerializeFieldSep !== "undefined" ? CraftingSerializeFieldSep : ",";
                const parts = craftString.split(sep);
                // parts[0] = Item(道具名), parts[3] = Name(自制名称)
                if (parts[0] && (!parts[3] || parts[3] === "")) {
                    parts[3] = "Crafted Item";
                    args[0] = parts.join(sep);
                }
            }
            const craft = next(args);
            // 兼容 v5 及以前自制道具：v6 把单一 HideBody 拆为 头部/上半身/下半身 三个开关，
            // 老自制道具反序列化出的 ItemProperty 里仍带 HideBody。这里在反序列化后立即把
            // HideBody=true 迁移到三个新字段，让老道具的「隐藏身体」设置在新版本自动生效
            // （否则 updateHideArray 不再读取 HideBody，隐藏会失效）。
            // 注意：不删除 HideBody 字段本身——保留它让 BC 的 CraftingValidate (typeof 校验) 通过，
            // 避免整个 ItemProperty 被判废导致 Textures 连带丢失。
            if (craft && craft.ItemProperty && typeof craft.ItemProperty === "object" && craft.ItemProperty.HideBody === true) {
                craft.ItemProperty.HideHead = true;
                craft.ItemProperty.HideBodyUpper = true;
                craft.ItemProperty.HideBodyLower = true;
            }
            return craft;
        });

        // Hook InventoryCraft：绕过 BC R132 的 noarch 属性丢弃回归
        // R132 起 CraftingUpdateFromItem 会把 noarch 道具的 craft.TypeRecord 强制写成 {}（R131 保持 null），
        // 而 ExtendedItemSetOptionByRecord 收集允许字段时会跳过 NoArch 选项类型 —— 于是传入非空
        // TypeRecord 时，本插件 BaselineProperty 的字段（Textures / Hide* 等）被判为非法字段丢弃
        // （控制台报 "Ignoring unsanctioned/invalid item properties"），制作界面预览刷新与佩戴时配置不生效。
        // 对 noarch 道具来说 {} 与 null 语义完全一致，这里在应用前把空对象归一为 null，
        // 让 BC 走 typeRecord == null 的正确分支；BC 上游修复后本 hook 无副作用。
        HookManager.hookFunction("InventoryCraft", 0, (args, next) => {
            const craft = args[3];
            if (craft && craft.Item === ASSET_NAME && craft.TypeRecord
                && typeof craft.TypeRecord === "object" && Object.keys(craft.TypeRecord).length === 0) {
                craft.TypeRecord = null;
            }
            return next(args);
        });

        // Hook CraftingUpdateFromItem：BC 的 ItemPropertiesGetBundleProperties 白名单只保留
        // baselineProperty / PropertyData 里有的键，本插件的 Textures / Hide* 在制作页可能被
        // 过滤，导致退出扩展对话框后槽位里没有贴图配置。这里在 BC 回写之后把本插件字段补回去。
        HookManager.hookFunction("CraftingUpdateFromItem", 0, (args, next) => {
            const result = next(args);
            try { overlayCraftingProperties(args[0]); } catch (_) { /* 属性缺失时忽略 */ }
            return result;
        });

        // Hook GLDraw2DCanvas：修复 BC WebGL 纹理泄漏
        // BC 的 GLDraw2DCanvas 在替换纹理时仅调用 gl.textureCache.delete(name) 删除缓存条目，
        // 但不调用 gl.deleteTexture() 释放 GPU 资源。每次 CharacterRefresh 都会泄露一个 WebGL 纹理，
        // 累积到一定程度触发 WebGL Context Lost，导致所有贴图（包括游戏自带的）全部崩溃。
        // 此 hook 在缓存条目被删除前先释放对应的 GPU 纹理，从源头修复泄漏。
        HookManager.hookFunction("GLDraw2DCanvas", 0, (args, next) => {
            const gl = args[0];
            const Img = args[1];
            if (gl?.textureCache) {
                const name = Img?.getAttribute?.("name");
                if (name) {
                    const old = gl.textureCache.get(name);
                    if (old?.texture) {
                        gl.deleteTexture(old.texture);
                    }
                }
            }
            return next(args);
        });

        // 设置 AssetManager 日志
        AssetManager.setLogger(Logger);

        // ⚠️ 关键：调用 AssetManager.init 并传入 setup 函数
        AssetManager.init(setup);
        await assetsLoaded;
    } catch (error) {
        // 保留错误抛出：初始化过程中任何一步失败都会在这里被捕获并打印完整堆栈，
        // 方便排查问题；正常流程不会打印额外的过程日志
        console.error(`[ShuangAssets] 初始化失败:`, error);
        throw error;
    }
}
