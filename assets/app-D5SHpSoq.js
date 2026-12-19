function getDefaultExportFromCjs (x) {
	return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
}

var bcmodsdk = {};

var hasRequiredBcmodsdk;
function requireBcmodsdk () {
	if (hasRequiredBcmodsdk) return bcmodsdk;
	hasRequiredBcmodsdk = 1;
	(function (exports) {
		(function(){const o="1.2.0";function e(o){alert("Mod ERROR:\n"+o);const e=new Error(o);throw console.error(e),e}const t=new TextEncoder;function n(o){return !!o&&"object"==typeof o&&!Array.isArray(o)}function r(o){const e=new Set;return o.filter((o=>!e.has(o)&&e.add(o)))}const i=new Map,a=new Set;function c(o){a.has(o)||(a.add(o),console.warn(o));}function s(o){const e=[],t=new Map,n=new Set;for(const r of f.values()){const i=r.patching.get(o.name);if(i){e.push(...i.hooks);for(const[e,a]of i.patches.entries())t.has(e)&&t.get(e)!==a&&c(`ModSDK: Mod '${r.name}' is patching function ${o.name} with same pattern that is already applied by different mod, but with different pattern:\nPattern:\n${e}\nPatch1:\n${t.get(e)||""}\nPatch2:\n${a}`),t.set(e,a),n.add(r.name);}}e.sort(((o,e)=>e.priority-o.priority));const r=function(o,e){if(0===e.size)return o;let t=o.toString().replaceAll("\r\n","\n");for(const[n,r]of e.entries())t.includes(n)||c(`ModSDK: Patching ${o.name}: Patch ${n} not applied`),t=t.replaceAll(n,r);return (0, eval)(`(${t})`)}(o.original,t);let i=function(e){var t,i;const a=null===(i=(t=m.errorReporterHooks).hookChainExit)||void 0===i?void 0:i.call(t,o.name,n),c=r.apply(this,e);return null==a||a(),c};for(let t=e.length-1;t>=0;t--){const n=e[t],r=i;i=function(e){var t,i;const a=null===(i=(t=m.errorReporterHooks).hookEnter)||void 0===i?void 0:i.call(t,o.name,n.mod),c=n.hook.apply(this,[e,o=>{if(1!==arguments.length||!Array.isArray(e))throw new Error(`Mod ${n.mod} failed to call next hook: Expected args to be array, got ${typeof o}`);return r.call(this,o)}]);return null==a||a(),c};}return {hooks:e,patches:t,patchesSources:n,enter:i,final:r}}function l(o,e=false){let r=i.get(o);if(r)e&&(r.precomputed=s(r));else {let e=window;const a=o.split(".");for(let t=0;t<a.length-1;t++)if(e=e[a[t]],!n(e))throw new Error(`ModSDK: Function ${o} to be patched not found; ${a.slice(0,t+1).join(".")} is not object`);const c=e[a[a.length-1]];if("function"!=typeof c)throw new Error(`ModSDK: Function ${o} to be patched not found`);const l=function(o){let e=-1;for(const n of t.encode(o)){let o=255&(e^n);for(let e=0;e<8;e++)o=1&o?-306674912^o>>>1:o>>>1;e=e>>>8^o;}return ((-1^e)>>>0).toString(16).padStart(8,"0").toUpperCase()}(c.toString().replaceAll("\r\n","\n")),d={name:o,original:c,originalHash:l};r=Object.assign(Object.assign({},d),{precomputed:s(d),router:()=>{},context:e,contextProperty:a[a.length-1]}),r.router=function(o){return function(...e){return o.precomputed.enter.apply(this,[e])}}(r),i.set(o,r),e[r.contextProperty]=r.router;}return r}function d(){for(const o of i.values())o.precomputed=s(o);}function p(){const o=new Map;for(const[e,t]of i)o.set(e,{name:e,original:t.original,originalHash:t.originalHash,sdkEntrypoint:t.router,currentEntrypoint:t.context[t.contextProperty],hookedByMods:r(t.precomputed.hooks.map((o=>o.mod))),patchedByMods:Array.from(t.precomputed.patchesSources)});return o}const f=new Map;function u(o){f.get(o.name)!==o&&e(`Failed to unload mod '${o.name}': Not registered`),f.delete(o.name),o.loaded=false,d();}function g(o,t){o&&"object"==typeof o||e("Failed to register mod: Expected info object, got "+typeof o),"string"==typeof o.name&&o.name||e("Failed to register mod: Expected name to be non-empty string, got "+typeof o.name);let r=`'${o.name}'`;"string"==typeof o.fullName&&o.fullName||e(`Failed to register mod ${r}: Expected fullName to be non-empty string, got ${typeof o.fullName}`),r=`'${o.fullName} (${o.name})'`,"string"!=typeof o.version&&e(`Failed to register mod ${r}: Expected version to be string, got ${typeof o.version}`),o.repository||(o.repository=void 0),void 0!==o.repository&&"string"!=typeof o.repository&&e(`Failed to register mod ${r}: Expected repository to be undefined or string, got ${typeof o.version}`),null==t&&(t={}),t&&"object"==typeof t||e(`Failed to register mod ${r}: Expected options to be undefined or object, got ${typeof t}`);const i=true===t.allowReplace,a=f.get(o.name);a&&(a.allowReplace&&i||e(`Refusing to load mod ${r}: it is already loaded and doesn't allow being replaced.\nWas the mod loaded multiple times?`),u(a));const c=o=>{let e=g.patching.get(o.name);return e||(e={hooks:[],patches:new Map},g.patching.set(o.name,e)),e},s=(o,t)=>(...n)=>{var i,a;const c=null===(a=(i=m.errorReporterHooks).apiEndpointEnter)||void 0===a?void 0:a.call(i,o,g.name);g.loaded||e(`Mod ${r} attempted to call SDK function after being unloaded`);const s=t(...n);return null==c||c(),s},p={unload:s("unload",(()=>u(g))),hookFunction:s("hookFunction",((o,t,n)=>{"string"==typeof o&&o||e(`Mod ${r} failed to patch a function: Expected function name string, got ${typeof o}`);const i=l(o),a=c(i);"number"!=typeof t&&e(`Mod ${r} failed to hook function '${o}': Expected priority number, got ${typeof t}`),"function"!=typeof n&&e(`Mod ${r} failed to hook function '${o}': Expected hook function, got ${typeof n}`);const s={mod:g.name,priority:t,hook:n};return a.hooks.push(s),d(),()=>{const o=a.hooks.indexOf(s);o>=0&&(a.hooks.splice(o,1),d());}})),patchFunction:s("patchFunction",((o,t)=>{"string"==typeof o&&o||e(`Mod ${r} failed to patch a function: Expected function name string, got ${typeof o}`);const i=l(o),a=c(i);n(t)||e(`Mod ${r} failed to patch function '${o}': Expected patches object, got ${typeof t}`);for(const[n,i]of Object.entries(t))"string"==typeof i?a.patches.set(n,i):null===i?a.patches.delete(n):e(`Mod ${r} failed to patch function '${o}': Invalid format of patch '${n}'`);d();})),removePatches:s("removePatches",(o=>{"string"==typeof o&&o||e(`Mod ${r} failed to patch a function: Expected function name string, got ${typeof o}`);const t=l(o);c(t).patches.clear(),d();})),callOriginal:s("callOriginal",((o,t,n)=>{"string"==typeof o&&o||e(`Mod ${r} failed to call a function: Expected function name string, got ${typeof o}`);const i=l(o);return Array.isArray(t)||e(`Mod ${r} failed to call a function: Expected args array, got ${typeof t}`),i.original.apply(null!=n?n:globalThis,t)})),getOriginalHash:s("getOriginalHash",(o=>{"string"==typeof o&&o||e(`Mod ${r} failed to get hash: Expected function name string, got ${typeof o}`);return l(o).originalHash}))},g={name:o.name,fullName:o.fullName,version:o.version,repository:o.repository,allowReplace:i,api:p,loaded:true,patching:new Map};return f.set(o.name,g),Object.freeze(p)}function h(){const o=[];for(const e of f.values())o.push({name:e.name,fullName:e.fullName,version:e.version,repository:e.repository});return o}let m;const y=void 0===window.bcModSdk?window.bcModSdk=function(){const e={version:o,apiVersion:1,registerMod:g,getModsInfo:h,getPatchingInfo:p,errorReporterHooks:Object.seal({apiEndpointEnter:null,hookEnter:null,hookChainExit:null})};return m=e,Object.freeze(e)}():(n(window.bcModSdk)||e("Failed to init Mod SDK: Name already in use"),1!==window.bcModSdk.apiVersion&&e(`Failed to init Mod SDK: Different version already loaded ('1.2.0' vs '${window.bcModSdk.version}')`),window.bcModSdk.version!==o&&alert(`Mod SDK warning: Loading different but compatible versions ('1.2.0' vs '${window.bcModSdk.version}')\nOne of mods you are using is using an old version of SDK. It will work for now but please inform author to update`),window.bcModSdk);return (Object.defineProperty(exports,"__esModule",{value:true}),exports.default=y),y})();
	} (bcmodsdk));
	return bcmodsdk;
}

requireBcmodsdk();

var TW = {
    "settings.credits": "開發成員",
    "settings.about": "關於",
    "settings.about_tagline": "Bondage Club 的自訂貼圖與自訂貼貼外掛",
    "settings.contact": "聯絡我們",
    "settings.contact_help": "問題回報、功能建議與版本通知都在這裡。",
    "settings.join_discord": "加入伺服器",
    "editPanel.free_transform": "任意變形",
    "settings.custom_texture_count": "自訂貼圖",
    "settings.custom_texture_count_value": "{0} 個",
    "settings.custom_texture_count_help": "目前自訂貼圖道具數量；BC 訂製欄位共 200 個，與其他自製道具共用",
    "settings.main_controls": "主要控制",
    "settings.display_management": "顯示管理",
    "settings.cache_management": "備份管理",
    "settings.plugin_enabled": "插件總開關",
    "settings.plugin_help": "插件的總開關。停用後將停止載入所有貼圖，並禁止他人對你套用自訂貼圖。",
    "settings.sync_game_fps": "同步遊戲幀率",
    "settings.backup_export": "匯出備份",
    "settings.backup_import": "匯入備份",
    "settings.backup_help": "備份你的貼圖與訂製資料，不包含圖片檔案。匯入時恢復缺失資料，保留已佔用的欄位。",
    "settings.backup_imported": "備份已匯入；衝突欄位保留目前資料。",
    "settings.backup_failed": "備份操作失敗，請檢查檔案格式。",
    "settings.images_disabled": "已停用圖片載入，請在插件設定中開啟",
    "settings.images_enabled": "載入貼圖",
    "settings.images_help": "顯示分享的貼圖，但不包含未信任網域或已封鎖玩家的內容。",
    "settings.refresh_widget_enabled": "貼圖重新整理懸浮球",
    "settings.refresh_widget_help": "聊天室裡顯示貼圖重新整理懸浮球；關掉後需要在這裡重新開啟",
    "settings.tietie_halo": "貼貼懸停光圈",
    "settings.tietie_halo_help": "滑鼠指到會被點選的貼貼角色時，沿著他實際畫出的位置亮起光圈",
    "settings.tietie_body_click": "點擊貼貼角色身體",
    "settings.tietie_body_click_help": "貼貼後可以直接點畫出來的身體來選取角色；原本的點擊範圍照常有效",
    "settings.tietie_global_highlight": "高亮顯示全域套用",
    "settings.tietie_global_highlight_help": "對房間裡所有被其他模組擺離原位的角色也顯示光圈並支援點擊選取，不限於本插件的貼貼組；關閉時只作用於本插件",
    "settings.tietie_halo_style": "貼貼光圈樣式",
    "settings.tietie_halo_style_help": "顏色、邊緣粗細、發光模糊與不透明度，調整會即時預覽",
    "settings.tietie_halo_style_open": "調整樣式",
    "settings.tietie_halo_color": "顏色",
    "settings.tietie_halo_width": "邊緣粗細",
    "settings.tietie_halo_blur": "發光模糊",
    "settings.tietie_halo_alpha": "不透明度",
    "settings.tietie_halo_reset": "恢復預設",
    "settings.tietie_halo_preview": "預覽使用你目前的角色外觀",
    "settings.tietie_section": "貼貼設定",
    "settings.image_options": "圖片控制",
    "settings.capacity": "容量",
    "settings.block_images": "隱藏此玩家的貼圖",
    "settings.unblock_images": "顯示此玩家的貼圖",
    "constants.arm_pose": "手臂姿勢",
    "constants.leg_pose": "腿部姿勢",
    "constants.full_body_pose": "全身姿勢",
    "constants.arms_down": "雙臂垂下",
    "constants.yoked": "雙臂平舉",
    "constants.over_the_head": "高舉雙手",
    "constants.box_tie": "雙臂背縛",
    "constants.elbow_touch": "手肘相貼",
    "constants.back_cuffs": "背後手銬",
    "constants.standing": "站立",
    "constants.legs_closed": "雙腿併攏",
    "constants.kneel": "跪姿",
    "constants.kneeling_spread": "跪地張腿",
    "constants.spread": "站立張腿",
    "constants.hogtied": "四肢背縛",
    "constants.all_fours": "四肢著地",
    "constants.emoticon": "表情圖示",
    "constants.cosplay": "角色扮演",
    "constants.face": "五官",
    "constants.head": "頭部",
    "constants.body_upper": "上半身",
    "constants.body_lower": "下半身",
    "constants.clothing": "服飾",
    "constants.restraints": "拘束道具",
    "constants.x_offset": "X 位移",
    "constants.y_offset": "Y 位移",
    "constants.scale_x": "X 縮放 %",
    "constants.scale_y": "Y 縮放 %",
    "constants.rotation": "旋轉",
    "constants.opacity": "不透明度 %",
    "constants.layer_priority": "圖層優先順序",
    "customTexture.locked": "已上鎖",
    "customTexture.go_to_settings": "前往設定",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "此道具已上鎖，沒有權限的玩家無法修改設定。",
    "editPanel.view": "檢視",
    "editPanel.pose_view": "目前姿勢",
    "editPanel.global_view": "全域檢視",
    "editPanel.switch_view_global_or_current_pose": "切換檢視：全域或目前姿勢",
    "editPanel.active": "生效",
    "editPanel.unique": "獨立",
    "editPanel.global": "全域",
    "editPanel.switch_config_source_for_current_pose": "切換目前姿勢使用的設定來源",
    "editPanel.batch": "批次設定",
    "editPanel.open_pose_selection_page_for_batch_configuration": "開啟姿勢選擇頁面以進行批次設定",
    "editPanel.switch_pose": "切換姿勢",
    "editPanel.select_poses_for_batch_configuration": "選擇要批次設定的姿勢",
    "editPanel.edit_selected": "編輯選取姿勢",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "為選取的姿勢組合設定相同配置，需同時選取上身與下身姿勢",
    "editPanel.confirm": "確認",
    "editPanel.back_to_edit_panel": "返回編輯面板",
    "editPanel.need_to_select_both_upper_and_lower_poses": "需同時選取上身與下身姿勢",
    "editPanel.previous_combo": "上一個組合",
    "editPanel.next_combo": "下一個組合",
    "editPanel.save_back": "儲存並返回",
    "editPanel.save_config_and_return_to_pose_selection": "儲存設定並返回姿勢選擇頁面",
    "editPanel.drag": "拖移",
    "editPanel.lock": "等比",
    "editPanel.mirror": "鏡像",
    "editPanel.h_flip": "水平",
    "editPanel.flip_the_image_horizontally": "水平翻轉圖片",
    "editPanel.v_flip": "垂直",
    "editPanel.flip_the_image_vertically": "垂直翻轉圖片",
    "editPanel.move": "移動",
    "editPanel.batch_edit": "批次編輯",
    "editPanel.edit_layer": "編輯圖層 {0}",
    "editPanel.auto_previews_on_change_press_to_return": "修改後自動預覽，按 ✓ 返回",
    "editPanel.image": "貼圖",
    "editPanel.remove_background": "背景移除",
    "editPanel.remove_background_help": "自動移除與圖片邊緣相連的純色背景（僅靜態圖；容差/羽化在插件設定中調整）",
    "editPanel.remove_background_animated_unsupported": "動圖暫不支援背景移除，仍會顯示原動畫",
    "editPanel.trust": "信任",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "將這張圖片的網域加入信任清單",
    "editPanel.save_this_layer_back_to_list": "儲存此圖層並返回列表",
    "editPanel.delete_this_layer": "刪除此圖層",
    "importExport.copied_to_clipboard_layers": "✔ 已複製到剪貼簿，共 {0} 個圖層",
    "importExport.clipboard_copy_failed_downloading_instead": "複製到剪貼簿失敗，改為下載：{0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ 剪貼簿無法使用，已改為下載設定檔",
    "importExport.texture_limit_exceeded": "超過貼圖數量上限",
    "importExport.import_ok_layers": "✔ {0}匯入成功，共 {1} 個圖層",
    "importExport.import_failed": "匯入失敗：{0}",
    "importExport.import_failed_2": "✘ 匯入失敗：{0}",
    "importExport.cannot_read_clipboard": "無法讀取剪貼簿：{0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ 無法讀取剪貼簿，請確認已複製設定 JSON",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} 編輯了自己的自訂貼圖",
    "itemEditBeacon.edited_s_custom_texture": "{0} 編輯了 {1} 的自訂貼圖",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} 修改了自己貼貼的位置",
    "itemEditBeacon.adjusted_s_tietie": "{0} 修改了 {1} 貼貼的位置",
    "listView.confirm_trusted_domain": "⚠ 確認信任網域 ⚠",
    "listView.add": "確認新增",
    "listView.add_to_whitelist": "將 {0} 加入信任清單",
    "listView.cancel": "取消",
    "listView.discard_and_go_back": "放棄新增並返回",
    "listView.trusted_domain_added": "✔ 已新增信任網域：{0}",
    "listView.hide_settings": "隱藏設定",
    "listView.choose_which_part_categories_to_hide": "選擇要隱藏的部位類別",
    "listView.parts": "{0} 個部位",
    "listView.this_category_covers_groups": "此類別包含 {0} 個群組",
    "listView.hidden": "已隱藏",
    "listView.shown": "已顯示",
    "listView.toggle_hiding": "切換「{0}」的隱藏狀態",
    "listView.confirm_back_to_list": "確認並返回列表",
    "listView.hide_guard": "貼圖異常保護",
    "listView.hide_guard_help": "貼圖未就緒、載入失敗或網域不受信任時不隱藏部位，保留原服裝",
    "listView.detailed_adjustment": "詳細調整",
    "listView.detailed_adjustment_help": "逐個部位組調整是否隱藏",
    "listView.detailed_hide": "詳細調整",
    "listView.detailed_hide_hint": "逐組切換；確認後統一同步，返回則放棄修改",
    "listView.partial": "部分",
    "listView.confirm_and_sync": "確認並同步",
    "listView.back_and_discard": "返回並放棄修改",
    "listView.equipped_item": "正在使用：{0}",
    "listView.none": "無",
    "listView.clear_category_overrides": "清除本分類覆蓋",
    "listView.texture_manager": "貼圖管理",
    "listView.slots_used": "已使用 {0}/{1} 個欄位",
    "listView.hide_settings_hide_body_parts_clothing": "隱藏設定：隱藏身體部位或服飾",
    "listView.tutorial": "使用教學",
    "listView.finish_deleting": "完成刪除",
    "listView.delete_mode_click_a_slot_s_delete_button": "刪除模式：按欄位的刪除按鈕",
    "listView.next_page": "下一頁",
    "listView.confirm_exit_save_and_close": "確認並離開（儲存並關閉）",
    "listView.export": "匯出",
    "listView.copy_current_config_to_clipboard": "將目前設定複製到剪貼簿",
    "listView.import_replace": "匯入（取代）",
    "listView.replace_all_layers_with_clipboard_config": "以剪貼簿設定取代所有圖層",
    "listView.import_append": "匯入（追加）",
    "listView.append_clipboard_config_after_current_layers": "在現有圖層後追加剪貼簿設定",
    "listView.texture_limit_reached_max": "✘ 已達貼圖上限（最多 {0} 個）",
    "listView.enter_layer_alias_leave_empty_to_clear": "輸入圖層別名，留空可清除：",
    "settings.whitelist": "信任清單",
    "settings.unrestricted": "不限制",
    "settings.custom_texture_security_settings": "自訂貼圖－安全設定",
    "settings.current_mode": "目前模式：",
    "settings.load_mode_settings": "載入模式設定",
    "settings.choose_whitelist_or_unrestricted_mode": "選擇信任清單或不限制模式",
    "settings.domain_whitelist": "網域信任清單",
    "settings.domains": "{0} 個網域",
    "settings.add_or_remove_trusted_domains": "新增或移除信任網域",
    "settings.untrusted_domain_warning": "未信任網域警告",
    "settings.on": "開啟",
    "settings.off": "關閉",
    "settings.enable_animated_images": "啟用動態圖片",
    "settings.gif_frame_rate": "GIF 幀率",
    "settings.sync_fps": "同步遊戲幀率：{0}",
    "settings.background_removal": "背景移除",
    "settings.background_removal_help": "自動移除靜態貼圖中與邊緣相連的純色背景；容差越大移除越多，羽化讓邊緣更柔和",
    "settings.background_removal_tolerance": "背景容差",
    "settings.background_removal_feather": "背景羽化",
    "settings.image_limits": "圖片載入限制",
    "settings.image_limits_help": "載入貼圖時檢查圖片大小，超過上限則中止（預設關閉）",
    "settings.cors_proxy": "貼圖載入代理",
    "settings.cors_proxy_help": "填入代理模板後啟用代理；{url} 會替換成經過 URL 編碼的原圖網址，{url_raw} 原樣替換。留空關閉，載入策略見下方。",
    "settings.cors_proxy_invalid": "代理模板無效：必須包含 {url}（或 {url_raw}），並以 https:// 開頭。",
    "settings.proxy_mode": "代理策略",
    "settings.proxy_mode_always": "全部走代理",
    "settings.proxy_mode_fallback": "失敗後才走代理",
    "settings.proxy_mode_help": "全部走代理：所有貼圖都經代理載入，代理失敗就直接失敗，不回落直連；失敗後才走代理：先直連，載入失敗再試代理。未填寫代理位址時兩項都無效。",
    "settings.image_limits_enabled": "啟用圖片大小檢查",
    "settings.image_limit_max_file_size": "檔案大小上限",
    "settings.image_limit_max_frame_pixels": "單幀像素上限",
    "settings.image_limit_max_animation_pixels": "動畫總像素上限",
    "settings.image_limit_max_animation_frames": "動畫幀數上限",
    "settings.image_limit_timeout": "載入逾時",
    "settings.image_limit_mb": "MB",
    "settings.image_limit_mpx": "百萬像素",
    "settings.image_limit_seconds": "秒",
    "settings.download_concurrency": "貼圖並行下載數",
    "settings.download_concurrency_unit": "個",
    "settings.download_concurrency_help": "同時下載的貼圖數量上限（預設 4，範圍 1–16）；超出的請求排隊等待，任一下載結束後自動開始下一個。",
    "settings.blocked_players": "已封鎖玩家",
    "settings.players": "{0} 位玩家",
    "settings.block_textures_from_or_configured_by_specific_players": "封鎖指定玩家提供或設定的貼圖",
    "settings.select_load_mode": "選擇載入模式",
    "settings.whitelist_mode": "信任清單模式",
    "settings.current": "目前",
    "settings.only_load_textures_from_trusted_domains_recommended": "僅載入信任網域的貼圖（建議）",
    "settings.unrestricted_mode": "不限制模式",
    "settings.load_any_https_texture_url_privacy_risk": "載入任意 HTTPS 貼圖網址（有隱私風險）",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "不限制模式會載入所有 HTTPS 貼圖，其中可能包含不當內容。",
    "settings.only_texture_urls_from_these_domains_will_load": "僅載入來自這些網域的貼圖網址",
    "settings.domain": "網域",
    "settings.action": "操作",
    "settings.no_domains_add_one": "（尚無網域，請新增）",
    "settings.delete": "刪除",
    "settings.add_domain": "新增網域：",
    "settings.example_com": "example.com",
    "settings.add": "新增",
    "settings.add_defaults": "加入預設網域",
    "settings.scan_room": "掃描房間",
    "settings.clear_all": "全部清除",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "已封鎖玩家提供或設定的貼圖都會隱藏",
    "settings.id": "編號",
    "settings.nickname": "暱稱",
    "settings.no_blocked_players": "（沒有已封鎖玩家）",
    "settings.unblock": "解除封鎖",
    "settings.add_block": "新增封鎖",
    "settings.enter_membernumber": "輸入玩家編號",
    "settings.from_room": "從房間選擇 >>>",
    "settings.room_untrusted_domain_scan": "掃描房間內未信任網域",
    "settings.this_feature_is_only_available_in_whitelist_mode": "此功能僅適用於信任清單模式",
    "settings.please_switch_to_whitelist_mode_first": "請先切換至信任清單模式",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "目前房間所有玩家使用的未信任貼圖網域",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "目前不在房間內，只掃描了自己的貼圖",
    "settings.no_untrusted_domains_found": "✔ 未發現未信任網域",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "目前房間的所有貼圖網域都已在信任清單中",
    "settings.untrusted_domains_found": "發現 {0} 個未信任網域",
    "settings.player": "玩家",
    "settings.url": "網址",
    "settings.select_from_room": "從房間選擇",
    "settings.blocked": "已封鎖",
    "settings.block": "封鎖",
    "settings.privacy_security_warning": "⚠ 隱私與安全警告 ⚠",
    "settings.enable": "啟用",
    "settings.custom_texture_settings": "自訂道具設定",
    "settings.back": "返回",
    "settings.exit": "離開",
    "textureListDom.edit": "編輯",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "圖片無法使用（網路、CORS 或大小限制）",
    "textureListDom.image_not_trusted_or_player_blocked": "圖片未受信任或玩家已被封鎖",
    "textureListDom.loading_image": "正在載入圖片…",
    "textureListDom.no_image_set": "尚未設定圖片",
    "textureListDom.slot": "欄位 {0}：",
    "textureListDom.empty": "（空白）",
    "textureListDom.empty_slot": "（空欄位）",
    "textureListDom.click_to_edit_alias": "點擊編輯別名",
    "textureListDom.slot_2": "欄位",
    "tutorial.what_is_custom_texture": "什麼是自訂貼圖？",
    "tutorial.overlay_custom_images_on_your_character": "將自訂圖片疊加在你的角色上。",
    "tutorial.core_features": "主要功能：",
    "tutorial.up_to_18_layers_with_independent_settings": "• 最多 18 個圖層，可獨立設定",
    "tutorial.animated_gif_playback": "• 播放 GIF 動畫",
    "tutorial.per_pose_texture_switching": "• 依姿勢切換貼圖",
    "tutorial.hide_body_parts_clothing": "• 隱藏身體部位或服飾",
    "tutorial.domain_whitelist_security": "• 網域信任清單保護",
    "tutorial.click_next_to_continue": "點擊「下一頁」繼續。",
    "tutorial.layers_global_settings": "圖層與全域設定",
    "tutorial.each_layer_has_global_settings_as_defaults": "每個圖層都以全域設定作為預設值：",
    "tutorial.texture_url_the_image_url": "• 貼圖網址：圖片的 URL",
    "tutorial.x_y_offset_image_position": "• X/Y 位移：圖片位置",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• X/Y 縮放：水平與垂直縮放",
    "tutorial.rotation_360_to_360_degrees": "• 旋轉：-360 至 360 度",
    "tutorial.opacity_0_100": "• 不透明度：0–100%",
    "tutorial.mirror_flip_h_v": "• 鏡像：水平或垂直翻轉",
    "tutorial.without_per_pose_settings_just_adjust_globals": "沒有獨立姿勢設定時，只需調整全域設定。",
    "tutorial.per_pose_settings": "各姿勢獨立設定",
    "tutorial.set_different_params_for_specific_poses": "為指定姿勢設定不同參數。",
    "tutorial.two_toggles_at_the_bottom": "底部有兩個切換按鈕：",
    "tutorial.view_toggle": "「檢視」切換：",
    "tutorial.global_edit_global_no_pose_change": "  全域＝編輯全域設定，不改變姿勢",
    "tutorial.current_edit_preview_current_pose": "  目前＝編輯並預覽目前姿勢",
    "tutorial.active_toggle": "「生效」切換：",
    "tutorial.on_use_pose_specific_config": "  開啟＝使用該姿勢的獨立設定",
    "tutorial.off_fall_back_to_global_config": "  關閉＝使用全域設定",
    "tutorial.batch_configuration": "批次設定",
    "tutorial.batch_config_for_multiple_poses": "同時設定多個姿勢：",
    "tutorial.1_click_batch_config_to_select_poses": "1. 點擊「批次設定」選擇姿勢",
    "tutorial.2_multi_select_orange_selected": "2. 可多選，橘色表示已選取",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. 點擊「編輯選取姿勢」進行批次編輯",
    "tutorial.4_adjust_params_all_combos_sync": "4. 調整參數，所有組合同步套用",
    "tutorial.5_save_to_apply_to_all_selected": "5. 儲存後套用至所有選取項目",
    "tutorial.useful_same_image_across_poses_etc": "適用於多個姿勢共用同一張圖片等情境。",
    "tutorial.hide_parts_that_occlude_your_textures": "隱藏遮住貼圖的部位。",
    "tutorial.8_categories": "共 8 個類別：",
    "tutorial.emoticon_chat_emotes": "• 表情圖示：聊天表情",
    "tutorial.cosplay_hair_wings_animal_body": "• 角色扮演：頭髮、翅膀、動物身體",
    "tutorial.face_eyes_eyebrows_mouth": "• 五官：眼睛、眉毛、嘴巴",
    "tutorial.head_body_upper_body_lower": "• 頭部／上半身／下半身",
    "tutorial.clothing_clothes_shoes_etc": "• 服飾：衣服、鞋子等",
    "tutorial.restraints_all_restraint_items": "• 拘束道具：所有拘束物品",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• 貼圖異常保護：貼圖未載入/失敗/網域不受信任時保留原服裝",
    "tutorial.click_the_hide_icon_on_the_list_page": "點擊列表頁面的隱藏圖示；每個分類右側的「詳細調整」可逐組設定。",
    "tutorial.security_whitelist": "安全與信任清單",
    "tutorial.whitelist_mode_only_trusted_domains_load": "信任清單模式：只載入信任網域的內容。",
    "tutorial.ways_to_add_trusted_domains": "新增信任網域的方式：",
    "tutorial.click_trust_in_the_edit_panel": "• 在編輯面板點擊「信任」",
    "tutorial.add_manually_in_whitelist_page": "• 在信任清單頁面手動新增",
    "tutorial.scan_room_for_all_untrusted": "• 使用「掃描房間」找出未信任網域",
    "tutorial.untrusted_domain_warning": "未信任網域警告：",
    "tutorial.on_show_warning_image": "  開啟＝顯示警告圖片",
    "tutorial.off_skip_silently": "  關閉＝直接略過，不顯示提示",
    "tutorial.adjust_in_extension_settings": "可在擴充設定中調整。",
    "tutorial.image_loading_proxy": "貼圖載入代理",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "圖床的 CORS 標頭不合法時，圖片無法作為貼圖載入。",
    "tutorial.enable_the_proxy_in_image_controls": "設定 → 圖片控制 → 貼圖載入代理，填入模板即可啟用。",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "模板裡的 {url} 會替換成 URL 編碼後的原圖網址。",
    "tutorial.always_proxy_is_the_default": "預設「全部走代理」：所有貼圖都經代理，失敗不回落直連。",
    "tutorial.fallback_mode_tries_direct_first": "可切換「失敗後才走代理」：先直連，失敗再試代理。",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "代理會隱藏你的 IP 與瀏覽器資訊，圖床只看到代理請求。",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "代理必須回傳 Access-Control-Allow-Origin，否則仍會失敗。",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "留空關閉；外掛自身資源永遠直連。",
    "tutorial.import_export": "匯入／匯出",
    "tutorial.three_buttons_at_the_bottom": "底部有三個按鈕：",
    "tutorial.export_copy_configs_to_clipboard": "• 匯出：將設定複製到剪貼簿",
    "tutorial.import_replace_replace_all": "• 匯入（取代）：取代全部內容",
    "tutorial.import_append_add_after_current": "• 匯入（追加）：加在現有圖層之後",
    "tutorial.config_includes_all_params_url_offset": "設定包含所有參數（網址、位移、",
    "tutorial.scale_rotation_opacity_mirror_etc": "縮放、旋轉、不透明度、鏡像等）。",
    "tutorial.replace_includes_hide_settings_and_priorities": "取代匯入也包含隱藏設定與優先順序。",
    "tutorial.append_checks_the_18_layer_limit": "追加匯入會檢查 18 個圖層的上限。",
    "tutorial.page": "第 {0}/{1} 頁",
    "tutorial.close_tutorial": "關閉教學",
    "tutorial.prev": "上一頁",
    "tutorial.got_it": "了解了",
    "tutorial.next": "下一頁",
    "gifPlayer.animated_image": "動態圖片",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "無法解析 GIF/APNG/WebP，主機可能不支援 CORS 或檔案已損毀：{0}",
    "gifPlayer.texture_download_timeout": "貼圖下載逾時（占用下載單元 {0} 秒內未完成）：{1}",
    "utils.static_image": "靜態圖片",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "圖片載入失敗，主機可能未提供 CORS／Access-Control-Allow-Origin 標頭：{0}",
    "editPanel.help_line_1": "啟用後，",
    "editPanel.help_line_2": "在預覽畫面拖曳",
    "editPanel.help_line_3": "即可調整圖片大小",
    "editPanel.help_line_4": "鎖定 X/Y",
    "editPanel.help_line_5": "縮放比例",
    "editPanel.help_line_6": "按住並拖曳預覽畫面",
    "editPanel.help_line_7": "以移動選取的貼圖",
    "editPanel.help_line_8": "放開後停止移動",
    "editPanel.help_line_9": "縮放與旋轉可使用欄位調整",
    "settings.help_line_1": "即將加入信任清單的網域：{0}",
    "settings.help_line_2": "加入後，將允許載入來自此網域的貼圖網址",
    "settings.help_line_3": "請注意以下風險：",
    "settings.help_line_4": "1. 請確認你信任此網域的提供者",
    "settings.help_line_5": "2. 此網域的所有網址都將允許載入",
    "settings.help_line_6": "3. 惡意網域可能追蹤你的 IP 位址",
    "settings.help_line_7": "4. 惡意網域可能造成隱私資料外洩",
    "settings.help_line_8": "確定要將此網域加入信任清單嗎？",
    "settings.help_line_9": "不限制模式會載入任意 HTTPS 位址的貼圖",
    "settings.help_line_10": "請注意以下風險：",
    "settings.help_line_11": "1. 其他玩家可能提供惡意貼圖網址",
    "settings.help_line_12": "2. 這些網址可能用於追蹤你的 IP 位址",
    "settings.help_line_13": "3. 惡意網址可能造成隱私資料外洩",
    "settings.help_line_14": "4. 第三方可能記錄你的真實 IP 位址",
    "settings.help_line_15": "強烈建議繼續使用信任清單模式",
    "settings.help_line_16": "確定要啟用不限制模式嗎？",
    "listView.help_line_1": "即將加入信任清單的網域：{0}",
    "listView.help_line_2": "加入後，將允許載入來自此網域的貼圖網址",
    "listView.help_line_3": "請注意以下風險：",
    "listView.help_line_4": "1. 請確認你信任此網域的提供者",
    "listView.help_line_5": "2. 此網域的所有網址都將允許載入",
    "listView.help_line_6": "3. 惡意網域可能追蹤你的 IP 位址",
    "listView.help_line_7": "4. 惡意網域可能造成隱私資料外洩",
    "listView.help_line_8": "確定要將此網域加入信任清單嗎？",
    "validation.invalid_type": "無效的設定類型",
    "validation.invalid_format": "設定格式錯誤",
    "asset.custom_texture": "自訂貼圖",
    "textureListDom.add_hint": "點擊將貼圖加入此欄位",
    "textureListDom.delete_hint": "點擊刪除按鈕移除此圖層",
    "importExport.mode_append": "追加",
    "importExport.mode_replace": "取代",
    "refreshWidget.title": "貼圖重新整理",
    "refreshWidget.button_title": "貼圖重新整理",
    "refreshWidget.retry_all": "重試異常",
    "refreshWidget.close": "關閉",
    "refreshWidget.hide": "隱藏",
    "refreshWidget.hide_hint": "懸浮球已隱藏。可在 設定 → 顯示管理 中重新開啟。",
    "refreshWidget.empty": "目前房間沒有可重新整理的自訂貼圖",
    "refreshWidget.summary": "共 {0} 張 · 載入中 {1} · 失敗 {2}",
    "refreshWidget.ready": "已載入",
    "refreshWidget.loading": "載入中",
    "refreshWidget.failed": "載入失敗",
    "refreshWidget.hidden": "已隱藏",
    "refreshWidget.blocked": "已封鎖",
    "refreshWidget.untrusted": "網域未受信任",
    "refreshWidget.disabled": "載入已關閉",
    "refreshWidget.layer": "圖層 {0}",
    "refreshWidget.usage": "{0} 處使用",
    "refreshWidget.retry_one": "重新載入這張貼圖",
    "customTietie.title": "自訂貼貼",
    "customTietie.create": "建立組！",
    "customTietie.join": "加入貼貼！",
    "customTietie.join_title": "房間裡的貼貼組",
    "customTietie.no_groups": "房間裡還沒有可加入的貼貼組",
    "customTietie.hint_root": "戴上道具後，建立組或加入已有的組；摘下道具即退出。",
    "customTietie.hint_group": "點擊成員即可調整其位置與順序",
    "customTietie.leader": "組長",
    "customTietie.leader_tag": "（組長）",
    "customTietie.escort": "帶隊",
    "customTietie.escort_active": "帶隊中",
    "customTietie.escort_none": "未設定",
    "customTietie.escort_set": "{0} 開始帶隊",
    "customTietie.escort_clear": "已取消帶隊",
    "customTietie.me_tag": "（我）",
    "customTietie.leave": "退出組",
    "customTietie.back": "返回",
    "customTietie.default_group_name": "貼貼組",
    "customTietie.announce_create": "{0} 建立了貼貼組",
    "customTietie.announce_join": "{0} 加入了貼貼組",
    "customTietie.announce_leave": "{0} 退出了貼貼組",
    "customTietie.err_full": "這個組已滿（{0} 人）",
    "customTietie.err_gone": "這個組已經不存在了",
    "customTietie.hint_edit": "拖動/滾輪調整；確認後同步",
    "customTietie.scale": "縮放",
    "customTietie.order": "順序",
    "customTietie.pivot": "對齊點",
    "customTietie.pivot_feet": "腳底",
    "customTietie.pivot_chest": "胸口",
    "customTietie.pivot_head": "頭頂",
    "customTietie.mirror": "翻轉",
    "customTietie.rotation": "旋轉",
    "customTietie.back_list": "確認並返回",
    "customTietie.reset_position": "重置位置",
    "customTietie.pull": "拉人",
    "customTietie.pull_title": "房間裡還沒入組的貼貼",
    "customTietie.pull_empty": "沒有可拉的人（對方需要先戴上自訂貼貼）",
    "customTietie.announce_pull": "{0} 把 {1} 拉進了貼貼組",
    "customTietie.manage": "管理",
    "customTietie.manage_title": "成員管理",
    "customTietie.manage_hint": "不在房間內的成員可以踢出",
    "customTietie.absent": "不在房間",
    "customTietie.kick": "踢出",
    "customTietie.manage_empty": "沒有不在房間內的成員",
    "customTietie.err_present": "該成員還在房間內，不能踢出",
    "customTietie.announce_kick": "{0} 把 {1} 移出了貼貼組",
    "settings.player_load_scope": "貼圖載入範圍",
    "settings.player_load_scope_help": "按關係層級載入自訂貼圖：無 < 自己 < 主人 < 戀人 < 白名單 < 好友 < 全部，每一檔都包含前面所有檔位；範圍外玩家的貼圖不會進入下載佇列。",
    "settings.player_load_scope_none": "無",
    "settings.player_load_scope_self": "自己",
    "settings.player_load_scope_owner": "主人",
    "settings.player_load_scope_lover": "戀人",
    "settings.player_load_scope_whitelist": "白名單",
    "settings.player_load_scope_friends": "好友",
    "settings.player_load_scope_all": "全部",
    "refreshWidget.player_scope": "載入範圍",
    "refreshWidget.skipped": "範圍外未載入"
};

var CN = {
    "settings.credits": "开发成员",
    "settings.about": "关于",
    "settings.about_tagline": "Bondage Club 的自定义贴图与自定义贴贴插件",
    "settings.contact": "联系我们",
    "settings.contact_help": "问题反馈、功能建议与版本通知都在这里。",
    "settings.join_discord": "加入服务器",
    "editPanel.free_transform": "任意变形",
    "settings.custom_texture_count": "自定义贴图",
    "settings.custom_texture_count_value": "{0} 个",
    "settings.custom_texture_count_help": "当前自定义贴图道具数量；BC 订制槽位共 200 个，与其他自制道具共享",
    "settings.main_controls": "主控制",
    "settings.display_management": "显示管理",
    "settings.cache_management": "缓存管理",
    "settings.plugin_enabled": "总开关",
    "settings.plugin_help": "插件的总开关，停用时，将停止任何图片加载，并禁止他人对自己使用自定义贴图",
    "settings.sync_game_fps": "同步游戏帧率",
    "settings.backup_export": "导出备份",
    "settings.backup_import": "导入备份",
    "settings.backup_help": "备份自己的贴图与订制资料（不含图片文件）。导入后恢复缺失资料，保留目前已占用的槽位。",
    "settings.backup_imported": "备份已导入；冲突槽位保留目前资料。",
    "settings.backup_failed": "备份操作失败，请确认文件格式。",
    "settings.images_disabled": "已停用图片加载，请在插件设置中开启",
    "settings.images_enabled": "加载贴图",
    "settings.images_help": "显示所有贴图分享，除未信任网域与被屏蔽的玩家",
    "settings.refresh_widget_enabled": "贴图刷新悬浮球",
    "settings.refresh_widget_help": "聊天室里显示贴图刷新悬浮球；关掉后需要在这里重新打开",
    "settings.tietie_halo": "贴贴悬停光圈",
    "settings.tietie_halo_help": "鼠标指到会被点选的贴贴角色时，沿着他实际画出的位置亮起光圈",
    "settings.tietie_body_click": "点击贴贴角色身体",
    "settings.tietie_body_click_help": "贴贴后可以直接点画出来的身体来选取角色；原本的点击范围照常有效",
    "settings.tietie_global_highlight": "高亮显示全局应用",
    "settings.tietie_global_highlight_help": "对房间里所有被其他模组摆离原位的身体也显示光圈并支持点击选中，不限于本插件的贴贴组；关闭时只作用于本插件",
    "settings.tietie_halo_style": "贴贴光圈样式",
    "settings.tietie_halo_style_help": "颜色、边缘粗细、发光模糊和不透明度，调整会实时预览",
    "settings.tietie_halo_style_open": "调整样式",
    "settings.tietie_halo_color": "颜色",
    "settings.tietie_halo_width": "边缘粗细",
    "settings.tietie_halo_blur": "发光模糊",
    "settings.tietie_halo_alpha": "不透明度",
    "settings.tietie_halo_reset": "恢复默认",
    "settings.tietie_halo_preview": "预览使用你当前的角色外观",
    "settings.tietie_section": "贴贴设置",
    "settings.image_options": "图片控制",
    "settings.capacity": "容量",
    "settings.block_images": "隐藏此玩家的贴图",
    "settings.unblock_images": "恢复此玩家的贴图",
    "constants.arm_pose": "手部姿势",
    "constants.leg_pose": "腿部姿势",
    "constants.full_body_pose": "全身姿势",
    "constants.arms_down": "基础手势",
    "constants.yoked": "举手",
    "constants.over_the_head": "高举双手",
    "constants.box_tie": "轻松背手",
    "constants.elbow_touch": "紧绷背手",
    "constants.back_cuffs": "背后手铐",
    "constants.standing": "站立",
    "constants.legs_closed": "站立闭合",
    "constants.kneel": "跪姿",
    "constants.kneeling_spread": "跪地张腿",
    "constants.spread": "站立张腿",
    "constants.hogtied": "四肢背缚",
    "constants.all_fours": "四肢着地",
    "constants.emoticon": "表情图标",
    "constants.cosplay": "cosplay",
    "constants.face": "五官",
    "constants.head": "头部",
    "constants.body_upper": "上半身",
    "constants.body_lower": "下半身",
    "constants.clothing": "服饰",
    "constants.restraints": "拘束道具",
    "constants.x_offset": "X偏移",
    "constants.y_offset": "Y偏移",
    "constants.scale_x": "缩放X%",
    "constants.scale_y": "缩放Y%",
    "constants.rotation": "旋转",
    "constants.opacity": "不透明度%",
    "constants.layer_priority": "图层优先级",
    "customTexture.locked": "已上锁",
    "customTexture.go_to_settings": "前往设置",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "此道具已上锁，无权限的玩家无法修改配置",
    "editPanel.view": "视角",
    "editPanel.pose_view": "当前视角",
    "editPanel.global_view": "全局视角",
    "editPanel.switch_view_global_or_current_pose": "切换视角：全局视角或当前姿势视角",
    "editPanel.active": "生效",
    "editPanel.unique": "独特",
    "editPanel.global": "全局",
    "editPanel.switch_config_source_for_current_pose": "切换当前姿势使用的配置来源",
    "editPanel.batch": "批量配置",
    "editPanel.open_pose_selection_page_for_batch_configuration": "打开姿势选择页面，批量配置多个姿势",
    "editPanel.switch_pose": "切换姿势",
    "editPanel.select_poses_for_batch_configuration": "选择要批量配置的姿势",
    "editPanel.edit_selected": "编辑选中姿势",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "为选中的姿势组合设置统一配置（需同时选上身和下身姿势）",
    "editPanel.confirm": "确认",
    "editPanel.back_to_edit_panel": "返回编辑面板",
    "editPanel.need_to_select_both_upper_and_lower_poses": "需要同时选择上身和下身姿势",
    "editPanel.previous_combo": "上一个组合",
    "editPanel.next_combo": "下一个组合",
    "editPanel.save_back": "保存并返回",
    "editPanel.save_config_and_return_to_pose_selection": "保存配置并返回姿势选择页面",
    "editPanel.drag": "拖移",
    "editPanel.lock": "等比",
    "editPanel.mirror": "镜像",
    "editPanel.h_flip": "水平",
    "editPanel.flip_the_image_horizontally": "水平镜像翻转图片",
    "editPanel.v_flip": "垂直",
    "editPanel.flip_the_image_vertically": "垂直镜像翻转图片",
    "editPanel.move": "移动",
    "editPanel.batch_edit": "批量编辑",
    "editPanel.edit_layer": "编辑图层{0}",
    "editPanel.auto_previews_on_change_press_to_return": "修改后自动预览，点击「确认」返回列表",
    "editPanel.image": "贴图",
    "editPanel.remove_background": "背景移除",
    "editPanel.remove_background_help": "自动移除与图片边缘相连的纯色背景（仅静态图；容差/羽化在插件设置中调整）",
    "editPanel.remove_background_animated_unsupported": "动图暂不支持背景移除，仍会显示原动画",
    "editPanel.trust": "信任",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "将该图片的域名加入可信白名单",
    "editPanel.save_this_layer_back_to_list": "保存该图层并返回列表",
    "editPanel.delete_this_layer": "删除此图层",
    "importExport.copied_to_clipboard_layers": "✔ 已复制到剪贴板，共 {0} 个图层",
    "importExport.clipboard_copy_failed_downloading_instead": "复制到剪贴板失败，改为下载: {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ 剪贴板不可用，已改为下载配置文件",
    "importExport.texture_limit_exceeded": "超过贴图数量上限",
    "importExport.import_ok_layers": "✔ {0}导入成功，共 {1} 个图层",
    "importExport.import_failed": "导入失败: {0}",
    "importExport.import_failed_2": "✘ 导入失败: {0}",
    "importExport.cannot_read_clipboard": "读取剪贴板失败: {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ 读取剪贴板失败，请确保已复制配置 JSON",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} 编辑了自己的自定义贴图",
    "itemEditBeacon.edited_s_custom_texture": "{0} 编辑了 {1} 的自定义贴图",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} 修改了自己贴贴的位置",
    "itemEditBeacon.adjusted_s_tietie": "{0} 修改了 {1} 贴贴的位置",
    "listView.confirm_trusted_domain": "⚠ 添加可信域名确认 ⚠",
    "listView.add": "确认添加",
    "listView.add_to_whitelist": "将 {0} 加入白名单",
    "listView.cancel": "取消",
    "listView.discard_and_go_back": "放弃添加并返回",
    "listView.trusted_domain_added": "✔ 已添加可信域名: {0}",
    "listView.hide_settings": "隐藏设置",
    "listView.choose_which_part_categories_to_hide": "选择需要隐藏的部位分类",
    "listView.parts": "{0}个部位",
    "listView.this_category_covers_groups": "该分类包含 {0} 个部位组",
    "listView.hidden": "隐藏",
    "listView.shown": "显示",
    "listView.toggle_hiding": "点击切换是否隐藏「{0}」",
    "listView.hide_guard": "贴图异常保护",
    "listView.hide_guard_help": "贴图未就绪、加载失败或域名不可信时不隐藏部位，保留原服装",
    "listView.detailed_adjustment": "详细调整",
    "listView.detailed_adjustment_help": "逐个部位组调整是否隐藏",
    "listView.detailed_hide": "详细调整",
    "listView.detailed_hide_hint": "逐组切换；确认后统一同步，返回则放弃修改",
    "listView.partial": "部分",
    "listView.confirm_and_sync": "确认并同步",
    "listView.back_and_discard": "返回并放弃修改",
    "listView.equipped_item": "正在使用：{0}",
    "listView.none": "无",
    "listView.clear_category_overrides": "清除本分类覆盖",
    "listView.confirm_back_to_list": "确认并返回列表",
    "listView.texture_manager": "贴图管理",
    "listView.slots_used": "已使用 {0}/{1} 个槽位",
    "listView.hide_settings_hide_body_parts_clothing": "隐藏设置：隐藏身体部位/服饰等",
    "listView.tutorial": "使用教程",
    "listView.finish_deleting": "结束批量删除",
    "listView.delete_mode_click_a_slot_s_delete_button": "批量删除：点击槽位删除按钮即可删除",
    "listView.next_page": "下一页",
    "listView.confirm_exit_save_and_close": "确认并退出（保存并关闭）",
    "listView.export": "导出配置",
    "listView.copy_current_config_to_clipboard": "将当前配置复制到剪贴板",
    "listView.import_replace": "覆盖导入",
    "listView.replace_all_layers_with_clipboard_config": "用剪贴板配置覆盖当前所有图层",
    "listView.import_append": "追加导入",
    "listView.append_clipboard_config_after_current_layers": "将剪贴板配置追加到当前图层后",
    "listView.texture_limit_reached_max": "✘ 超过贴图数量上限（最多 {0} 个）",
    "listView.enter_layer_alias_leave_empty_to_clear": "请输入图层别名（留空清除别名）：",
    "settings.whitelist": "白名单模式",
    "settings.unrestricted": "不限制模式",
    "settings.custom_texture_security_settings": "自定义贴图 - 安全设置",
    "settings.current_mode": "当前模式：",
    "settings.load_mode_settings": "加载模式设置",
    "settings.choose_whitelist_or_unrestricted_mode": "选择白名单模式或不限制模式",
    "settings.domain_whitelist": "域名白名单管理",
    "settings.domains": "{0} 个域名",
    "settings.add_or_remove_trusted_domains": "添加或移除可信域名，仅这些域名下的贴图会加载",
    "settings.untrusted_domain_warning": "不可信域名提示",
    "settings.on": "开",
    "settings.off": "关",
    "settings.enable_animated_images": "启用动态图片",
    "settings.gif_frame_rate": "动图帧率",
    "settings.sync_fps": "同步游戏帧率: {0}",
    "settings.background_removal": "背景移除",
    "settings.background_removal_help": "自动移除静态贴图中与边缘相连的纯色背景；容差越大移除越多，羽化让边缘更柔和",
    "settings.background_removal_tolerance": "背景容差",
    "settings.background_removal_feather": "背景羽化",
    "settings.image_limits": "图片加载限制",
    "settings.image_limits_help": "加载贴图时检查图片大小，超限则中断（默认关闭，不限制）",
    "settings.cors_proxy": "贴图加载代理",
    "settings.cors_proxy_help": "填入代理模板后启用代理；{url} 会替换成经过 URL 编码的原图地址，{url_raw} 原样替换。留空关闭，加载策略见下方。",
    "settings.cors_proxy_invalid": "代理模板无效：必须包含 {url}（或 {url_raw}），并以 https:// 开头。",
    "settings.proxy_mode": "代理策略",
    "settings.proxy_mode_always": "全部走代理",
    "settings.proxy_mode_fallback": "失败后才走代理",
    "settings.proxy_mode_help": "全部走代理：所有贴图都经代理加载，代理失败就直接失败，不回落直连；失败后才走代理：先直连，加载失败再试代理。未填写代理地址时两项都无效。",
    "settings.image_limits_enabled": "启用图片大小检查",
    "settings.image_limit_max_file_size": "最大文件大小",
    "settings.image_limit_max_frame_pixels": "单帧最大像素",
    "settings.image_limit_max_animation_pixels": "动画总像素上限",
    "settings.image_limit_max_animation_frames": "动画最大帧数",
    "settings.image_limit_timeout": "加载超时",
    "settings.image_limit_mb": "MB",
    "settings.image_limit_mpx": "百万像素",
    "settings.image_limit_seconds": "秒",
    "settings.download_concurrency": "贴图并发下载数",
    "settings.download_concurrency_unit": "个",
    "settings.download_concurrency_help": "同时下载的贴图数量上限（默认 4，范围 1–16）；超出的请求排队等待，任一请求结束后自动开始下一个。",
    "settings.blocked_players": "屏蔽玩家管理",
    "settings.players": "{0} 人",
    "settings.block_textures_from_or_configured_by_specific_players": "屏蔽某玩家的贴图来源或配置，其贴图将不显示",
    "settings.select_load_mode": "选择贴图加载模式",
    "settings.whitelist_mode": "白名单模式",
    "settings.current": "当前",
    "settings.only_load_textures_from_trusted_domains_recommended": "仅加载来自可信域名的贴图 URL（推荐）",
    "settings.unrestricted_mode": "不限制模式",
    "settings.load_any_https_texture_url_privacy_risk": "加载所有 HTTPS 贴图 URL（存在隐私风险）",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "不限制模式下，所有 HTTPS 贴图都会加载，可能包含不适宜内容。",
    "settings.only_texture_urls_from_these_domains_will_load": "仅来自这些域名的贴图 URL 会被加载",
    "settings.domain": "域名",
    "settings.action": "操作",
    "settings.no_domains_add_one": "（暂无域名，请添加）",
    "settings.delete": "删除",
    "settings.add_domain": "添加域名:",
    "settings.example_com": "example.com",
    "settings.add": "添加",
    "settings.add_defaults": "添加推荐域名",
    "settings.scan_room": "扫描房间",
    "settings.clear_all": "清空全部",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "被屏蔽的玩家，其贴图来源或配置的贴图将不会显示",
    "settings.id": "ID",
    "settings.nickname": "昵称",
    "settings.no_blocked_players": "（暂无屏蔽的玩家）",
    "settings.unblock": "取消屏蔽",
    "settings.add_block": "添加屏蔽",
    "settings.enter_membernumber": "输入 MemberNumber",
    "settings.from_room": "从房间中选择 >>>",
    "settings.room_untrusted_domain_scan": "房间不可信域名扫描",
    "settings.this_feature_is_only_available_in_whitelist_mode": "此功能仅在白名单模式下可用",
    "settings.please_switch_to_whitelist_mode_first": "请先切换到白名单模式",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "当前房间内所有玩家身上的不可信贴图域名",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "当前不在房间中，仅扫描了自己的贴图",
    "settings.no_untrusted_domains_found": "✔ 未发现不可信域名",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "当前房间内所有玩家的贴图域名均已在白名单中",
    "settings.untrusted_domains_found": "发现 {0} 个不可信域名",
    "settings.player": "玩家",
    "settings.url": "URL",
    "settings.select_from_room": "从房间选择要屏蔽的玩家",
    "settings.blocked": "已屏蔽",
    "settings.block": "屏蔽",
    "settings.privacy_security_warning": "⚠ 隐私安全警告 ⚠",
    "settings.enable": "确定开启",
    "settings.custom_texture_settings": "自定义道具设置",
    "settings.back": "返回",
    "settings.exit": "退出",
    "textureListDom.edit": "编辑",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "图片已失效或无法加载（网络、跨域限制或大小超限）",
    "textureListDom.image_not_trusted_or_player_blocked": "图片尚未信任或来源玩家已被屏蔽",
    "textureListDom.loading_image": "图片加载中…",
    "textureListDom.no_image_set": "未设置图片",
    "textureListDom.slot": "槽位{0}:",
    "textureListDom.empty": "(空)",
    "textureListDom.empty_slot": "（空槽位）",
    "textureListDom.click_to_edit_alias": "点击修改别名",
    "textureListDom.slot_2": "槽位",
    "tutorial.what_is_custom_texture": "什么是自定义贴图？",
    "tutorial.overlay_custom_images_on_your_character": "自定义贴图可以在角色身上叠加自定义图片。",
    "tutorial.core_features": "核心功能：",
    "tutorial.up_to_18_layers_with_independent_settings": "• 最多 18 个图层，可独立设置图片和参数",
    "tutorial.animated_gif_playback": "• 支持 GIF 动图播放",
    "tutorial.per_pose_texture_switching": "• 支持按姿势切换不同贴图效果",
    "tutorial.hide_body_parts_clothing": "• 可隐藏身体部位/服饰，避免遮挡贴图",
    "tutorial.domain_whitelist_security": "• 域名白名单安全机制",
    "tutorial.click_next_to_continue": "点击「下一页」继续了解各项功能。",
    "tutorial.layers_global_settings": "图层与全局设置",
    "tutorial.each_layer_has_global_settings_as_defaults": "每个图层有一组「全局设置」，作为默认参数：",
    "tutorial.texture_url_the_image_url": "• 贴图网址：图片的 URL 地址",
    "tutorial.x_y_offset_image_position": "• X/Y 偏移：图片在角色身上的位置",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• 缩放 X/Y：水平和垂直缩放比例",
    "tutorial.rotation_360_to_360_degrees": "• 旋转：图片旋转角度（-360~360°）",
    "tutorial.opacity_0_100": "• 不透明度：0-100%",
    "tutorial.mirror_flip_h_v": "• 镜射：水平/垂直翻转图片",
    "tutorial.without_per_pose_settings_just_adjust_globals": "不用特殊姿势设置时，只需调整全局设置。",
    "tutorial.per_pose_settings": "特殊姿势设置",
    "tutorial.set_different_params_for_specific_poses": "可为特定姿势设置不同的贴图参数。",
    "tutorial.two_toggles_at_the_bottom": "底部有两个开关：",
    "tutorial.view_toggle": "「视角」开关：",
    "tutorial.global_edit_global_no_pose_change": "  全局视角 = 编辑全局配置，角色不换姿势",
    "tutorial.current_edit_preview_current_pose": "  当前视角 = 编辑当前姿势配置并预览",
    "tutorial.active_toggle": "「生效」开关：",
    "tutorial.on_use_pose_specific_config": "  开启 = 该姿势使用独立配置",
    "tutorial.off_fall_back_to_global_config": "  关闭 = 回退到全局配置",
    "tutorial.batch_configuration": "批量配置",
    "tutorial.batch_config_for_multiple_poses": "需要为多个姿势设置相同效果时使用：",
    "tutorial.1_click_batch_config_to_select_poses": "1. 点击「批量配置」进入姿势选择页",
    "tutorial.2_multi_select_orange_selected": "2. 多选需要配置的姿势（橙色 = 选中）",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. 点击「编辑选中姿势」进入批量编辑",
    "tutorial.4_adjust_params_all_combos_sync": "4. 调整参数，所有选中姿势组合会同步",
    "tutorial.5_save_to_apply_to_all_selected": "5. 保存后所有选中姿势都有相同配置",
    "tutorial.useful_same_image_across_poses_etc": "适合：多个姿势用同一张贴图、统一调整偏移等。",
    "tutorial.hide_parts_that_occlude_your_textures": "隐藏设置可隐藏遮挡贴图的身体部位或服饰。",
    "tutorial.8_categories": "8 个分类：",
    "tutorial.emoticon_chat_emotes": "• 表情图标：聊天表情",
    "tutorial.cosplay_hair_wings_animal_body": "• cosplay：发型、翅膀、动物身体等",
    "tutorial.face_eyes_eyebrows_mouth": "• 五官：眼睛、眉毛、嘴巴等",
    "tutorial.head_body_upper_body_lower": "• 头部 / 上半身 / 下半身：身体模型",
    "tutorial.clothing_clothes_shoes_etc": "• 服饰：衣服、鞋子、饰品等",
    "tutorial.restraints_all_restraint_items": "• 拘束道具：所有拘束物品",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• 贴图异常保护：贴图未加载/失败/域名不可信时保留原服装",
    "tutorial.click_the_hide_icon_on_the_list_page": "在列表页右上角点击隐藏图标进入；每个分类右侧的「详细调整」可逐组设置。",
    "tutorial.security_whitelist": "安全与域名白名单",
    "tutorial.whitelist_mode_only_trusted_domains_load": "白名单模式（推荐）：只加载可信域名的图片。",
    "tutorial.ways_to_add_trusted_domains": "添加可信域名的方式：",
    "tutorial.click_trust_in_the_edit_panel": "• 编辑面板中点击「信任」按钮",
    "tutorial.add_manually_in_whitelist_page": "• 白名单管理页面手动添加",
    "tutorial.scan_room_for_all_untrusted": "• 「扫描房间」查看房间内不可信域名",
    "tutorial.untrusted_domain_warning": "不可信域名提示：",
    "tutorial.on_show_warning_image": "  开启 = 显示警告图片",
    "tutorial.off_skip_silently": "  关闭 = 直接跳过不加载",
    "tutorial.adjust_in_extension_settings": "在扩展设置页面可调整安全选项。",
    "tutorial.image_loading_proxy": "贴图加载代理",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "图床的 CORS 头不合法时，图片无法作为贴图加载。",
    "tutorial.enable_the_proxy_in_image_controls": "设置 → 图片控制 → 贴图加载代理，填入模板即可启用。",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "模板里的 {url} 会替换成 URL 编码后的原图地址。",
    "tutorial.always_proxy_is_the_default": "默认「全部走代理」：所有贴图都经代理，失败不回落直连。",
    "tutorial.fallback_mode_tries_direct_first": "可切换「失败后才走代理」：先直连，失败再试代理。",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "代理会隐藏你的 IP 与浏览器信息，图床只看到代理请求。",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "代理必须返回 Access-Control-Allow-Origin，否则仍会失败。",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "留空关闭；插件自身资源永远直连。",
    "tutorial.import_export": "导入导出",
    "tutorial.three_buttons_at_the_bottom": "在列表页底部有三个按钮：",
    "tutorial.export_copy_configs_to_clipboard": "• 导出配置：复制所有图层配置到剪贴板",
    "tutorial.import_replace_replace_all": "• 覆盖导入：用剪贴板配置替换所有图层",
    "tutorial.import_append_add_after_current": "• 追加导入：在当前图层后追加配置",
    "tutorial.config_includes_all_params_url_offset": "配置包含图层所有参数（URL、偏移、",
    "tutorial.scale_rotation_opacity_mirror_etc": "缩放、旋转、透明度、镜射、姿势设置等）。",
    "tutorial.replace_includes_hide_settings_and_priorities": "覆盖导入包含隐藏设置和图层优先级。",
    "tutorial.append_checks_the_18_layer_limit": "追加导入超过 18 层上限会提示。",
    "tutorial.page": "第 {0}/{1} 页",
    "tutorial.close_tutorial": "关闭教程",
    "tutorial.prev": "上一页",
    "tutorial.got_it": "理解了",
    "tutorial.next": "下一页",
    "gifPlayer.animated_image": "动图",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "GIF/APNG/WebP 解析失败（可能该图床未开启跨域 CORS，或档案已损毁）: {0}",
    "gifPlayer.texture_download_timeout": "贴图下载超时（占用下载单元 {0} 秒内未完成）: {1}",
    "utils.static_image": "静态图片",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "图片加载失败（很可能是图床未开启跨域 CORS，无 Access-Control-Allow-Origin 响应头）: {0}",
    "editPanel.help_line_1": "开启后可在左侧",
    "editPanel.help_line_2": "预览区域拖动",
    "editPanel.help_line_3": "缩放图片",
    "editPanel.help_line_4": "锁定缩放X/Y",
    "editPanel.help_line_5": "比例始终一致",
    "editPanel.help_line_6": "左侧预览区按住拖动",
    "editPanel.help_line_7": "移动目前编辑的贴图",
    "editPanel.help_line_8": "放开即可停止移动",
    "editPanel.help_line_9": "缩放与旋转使用数值栏",
    "settings.help_line_1": "即将添加域名到白名单: {0}",
    "settings.help_line_2": "添加后，来自该域名的贴图 URL 将被允许加载",
    "settings.help_line_3": "请注意以下风险：",
    "settings.help_line_4": "1. 请确认您信任该域名提供者",
    "settings.help_line_5": "2. 该域名的所有 URL 都将被加载",
    "settings.help_line_6": "3. 恶意域名可能用于追踪您的 IP 地址",
    "settings.help_line_7": "4. 恶意域名可能导致隐私信息泄露",
    "settings.help_line_8": "确定要添加此域名到可信列表吗？",
    "settings.help_line_9": "不限制模式将加载来自任意 HTTPS 地址的贴图 URL",
    "settings.help_line_10": "请注意以下风险：",
    "settings.help_line_11": "1. 其他玩家可能提供恶意的贴图 URL",
    "settings.help_line_12": "2. 这些 URL 可能被用于追踪您的 IP 地址",
    "settings.help_line_13": "3. 恶意 URL 可能导致隐私信息泄露",
    "settings.help_line_14": "4. 您的真实 IP 可能被第三方记录",
    "settings.help_line_15": "我们强烈建议您保持白名单模式",
    "settings.help_line_16": "确定要开启不限制模式吗？",
    "listView.help_line_1": "即将添加域名到白名单: {0}",
    "listView.help_line_2": "添加后，来自该域名的贴图 URL 将被允许加载",
    "listView.help_line_3": "请注意以下风险：",
    "listView.help_line_4": "1. 请确认您信任该域名提供者",
    "listView.help_line_5": "2. 该域名的所有 URL 都将被加载",
    "listView.help_line_6": "3. 恶意域名可能用于追踪您的 IP 地址",
    "listView.help_line_7": "4. 恶意域名可能导致隐私信息泄露",
    "listView.help_line_8": "确定要添加此域名到可信列表吗？",
    "validation.invalid_type": "无效的配置类型",
    "validation.invalid_format": "配置格式错误",
    "asset.custom_texture": "自定义贴图",
    "textureListDom.add_hint": "点击添加贴图到此槽位",
    "textureListDom.delete_hint": "点击右侧删除按钮移除此图层",
    "importExport.mode_append": "追加",
    "importExport.mode_replace": "覆盖",
    "refreshWidget.title": "贴图刷新",
    "refreshWidget.button_title": "贴图刷新",
    "refreshWidget.retry_all": "重试异常",
    "refreshWidget.close": "关闭",
    "refreshWidget.hide": "隐藏",
    "refreshWidget.hide_hint": "悬浮球已隐藏。可在 设置 → 显示管理 中重新打开。",
    "refreshWidget.empty": "当前房间没有可刷新的自定义贴图",
    "refreshWidget.summary": "共 {0} 张 · 加载中 {1} · 失败 {2}",
    "refreshWidget.ready": "已加载",
    "refreshWidget.loading": "加载中",
    "refreshWidget.failed": "加载失败",
    "refreshWidget.hidden": "已隐藏",
    "refreshWidget.blocked": "已屏蔽",
    "refreshWidget.untrusted": "域名未信任",
    "refreshWidget.disabled": "加载已关闭",
    "refreshWidget.layer": "图层 {0}",
    "refreshWidget.usage": "{0} 处使用",
    "refreshWidget.retry_one": "重新加载这张贴图",
    "customTietie.title": "自定义贴贴",
    "customTietie.create": "创建组！",
    "customTietie.join": "加入贴贴！",
    "customTietie.join_title": "房间里的贴贴组",
    "customTietie.no_groups": "房间里还没有可加入的贴贴组",
    "customTietie.hint_root": "戴上道具后，创建组或加入已有的组；摘下道具即退出。",
    "customTietie.hint_group": "点击成员即可调整其位置与顺序",
    "customTietie.leader": "组长",
    "customTietie.leader_tag": "（组长）",
    "customTietie.escort": "带队",
    "customTietie.escort_active": "带队中",
    "customTietie.escort_none": "未设置",
    "customTietie.escort_set": "{0} 开始带队",
    "customTietie.escort_clear": "已取消带队",
    "customTietie.me_tag": "（我）",
    "customTietie.leave": "退出组",
    "customTietie.back": "返回",
    "customTietie.default_group_name": "贴贴组",
    "customTietie.announce_create": "{0} 创建了贴贴组",
    "customTietie.announce_join": "{0} 加入了贴贴组",
    "customTietie.announce_leave": "{0} 退出了贴贴组",
    "customTietie.err_full": "这个组已满（{0} 人）",
    "customTietie.err_gone": "这个组已经不存在了",
    "customTietie.hint_edit": "拖动/滚轮调整；确认后同步",
    "customTietie.scale": "缩放",
    "customTietie.order": "顺序",
    "customTietie.pivot": "对齐点",
    "customTietie.pivot_feet": "脚底",
    "customTietie.pivot_chest": "胸口",
    "customTietie.pivot_head": "头顶",
    "customTietie.mirror": "翻转",
    "customTietie.rotation": "旋转",
    "customTietie.back_list": "确认并返回",
    "customTietie.reset_position": "重置位置",
    "customTietie.pull": "拉人",
    "customTietie.pull_title": "房间里还没入组的贴贴",
    "customTietie.pull_empty": "没有可拉的人（对方需要先戴上自定义贴贴）",
    "customTietie.announce_pull": "{0} 把 {1} 拉进了贴贴组",
    "customTietie.manage": "管理",
    "customTietie.manage_title": "成员管理",
    "customTietie.manage_hint": "不在房间内的成员可以踢出",
    "customTietie.absent": "不在房间",
    "customTietie.kick": "踢出",
    "customTietie.manage_empty": "没有不在房间内的成员",
    "customTietie.err_present": "该成员还在房间内，不能踢出",
    "customTietie.announce_kick": "{0} 把 {1} 移出了贴贴组",
    "settings.player_load_scope": "贴图加载范围",
    "settings.player_load_scope_help": "按关系层级加载自定义贴图：无 < 自己 < 主人 < 恋人 < 白名单 < 好友 < 全部，每一档都包含前面所有档位；范围外玩家的贴图不会进入下载队列。",
    "settings.player_load_scope_none": "无",
    "settings.player_load_scope_self": "自己",
    "settings.player_load_scope_owner": "主人",
    "settings.player_load_scope_lover": "恋人",
    "settings.player_load_scope_whitelist": "白名单",
    "settings.player_load_scope_friends": "好友",
    "settings.player_load_scope_all": "全部",
    "refreshWidget.player_scope": "加载范围",
    "refreshWidget.skipped": "范围外未加载"
};

var EN = {
    "settings.credits": "Developers",
    "settings.about": "About",
    "settings.about_tagline": "Custom textures and group poses for Bondage Club",
    "settings.contact": "Contact",
    "settings.contact_help": "Bug reports, feature requests and release notes.",
    "settings.join_discord": "Join the server",
    "editPanel.free_transform": "Transform",
    "settings.custom_texture_count": "Custom Textures",
    "settings.custom_texture_count_value": "{0} items",
    "settings.custom_texture_count_help": "Current number of custom texture items; BC has 200 craft slots shared with all crafted items",
    "settings.main_controls": "Main controls",
    "settings.display_management": "Display management",
    "settings.cache_management": "Backup management",
    "settings.plugin_enabled": "Plugin enabled",
    "settings.plugin_help": "The plugin master switch. Disable to stop all texture loading and prevent others from applying custom textures to you.",
    "settings.sync_game_fps": "Match game frame rate",
    "settings.backup_export": "Export backup",
    "settings.backup_import": "Import backup",
    "settings.backup_help": "Back up your textures and crafts, excluding image files. Import restores missing data and preserves occupied slots.",
    "settings.backup_imported": "Backup imported; occupied slots retain their current data.",
    "settings.backup_failed": "Backup operation failed. Check the file format.",
    "settings.images_disabled": "Image loading is disabled in plugin settings",
    "settings.images_enabled": "Load textures",
    "settings.images_help": "Display shared textures except those from untrusted domains or blocked players.",
    "settings.refresh_widget_enabled": "Texture refresh widget",
    "settings.refresh_widget_help": "Shows the texture refresh widget in the chat room; turn it back on here after hiding it",
    "settings.tietie_halo": "Cuddle hover halo",
    "settings.tietie_halo_help": "Glows around where the character is actually drawn when your pointer would select them",
    "settings.tietie_body_click": "Click cuddled bodies",
    "settings.tietie_body_click_help": "Click the drawn body of a cuddled character to select them; the original click area still works",
    "settings.tietie_global_highlight": "Apply highlight globally",
    "settings.tietie_global_highlight_help": "Show the halo and allow body click on any body repositioned by other mods, not just this plugin's cuddle groups; when off, only this plugin's groups are affected",
    "settings.tietie_halo_style": "Cuddle halo style",
    "settings.tietie_halo_style_help": "Color, edge thickness, glow blur and opacity; changes preview live",
    "settings.tietie_halo_style_open": "Customize style",
    "settings.tietie_halo_color": "Color",
    "settings.tietie_halo_width": "Edge thickness",
    "settings.tietie_halo_blur": "Glow blur",
    "settings.tietie_halo_alpha": "Opacity",
    "settings.tietie_halo_reset": "Reset to defaults",
    "settings.tietie_halo_preview": "Preview uses your current character appearance",
    "settings.tietie_section": "Cuddle settings",
    "settings.image_options": "Image controls",
    "settings.capacity": "Capacity",
    "settings.block_images": "Hide this player’s textures",
    "settings.unblock_images": "Show this player’s textures",
    "constants.arm_pose": "Arm Pose",
    "constants.leg_pose": "Leg Pose",
    "constants.full_body_pose": "Full Body Pose",
    "constants.arms_down": "Arms Down",
    "constants.yoked": "Yoked",
    "constants.over_the_head": "Over The Head",
    "constants.box_tie": "Box Tie",
    "constants.elbow_touch": "Elbow Touch",
    "constants.back_cuffs": "Back Cuffs",
    "constants.standing": "Standing",
    "constants.legs_closed": "Legs Closed",
    "constants.kneel": "Kneel",
    "constants.kneeling_spread": "Kneeling Spread",
    "constants.spread": "Spread",
    "constants.hogtied": "Hogtied",
    "constants.all_fours": "All Fours",
    "constants.emoticon": "Emoticon",
    "constants.cosplay": "Cosplay",
    "constants.face": "Face",
    "constants.head": "Head",
    "constants.body_upper": "Body Upper",
    "constants.body_lower": "Body Lower",
    "constants.clothing": "Clothing",
    "constants.restraints": "Restraints",
    "constants.x_offset": "X Offset",
    "constants.y_offset": "Y Offset",
    "constants.scale_x": "Scale X %",
    "constants.scale_y": "Scale Y %",
    "constants.rotation": "Rotation",
    "constants.opacity": "Opacity %",
    "constants.layer_priority": "Layer Priority",
    "customTexture.locked": "Locked",
    "customTexture.go_to_settings": "Go to settings",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "This item is locked. Players without permission cannot modify configuration.",
    "editPanel.view": "View",
    "editPanel.pose_view": "Pose View",
    "editPanel.global_view": "Global View",
    "editPanel.switch_view_global_or_current_pose": "Switch view: global or current pose",
    "editPanel.active": "Active",
    "editPanel.unique": "Unique",
    "editPanel.global": "Global",
    "editPanel.switch_config_source_for_current_pose": "Switch config source for current pose",
    "editPanel.batch": "Batch",
    "editPanel.open_pose_selection_page_for_batch_configuration": "Open pose selection page for batch configuration",
    "editPanel.switch_pose": "Switch Pose",
    "editPanel.select_poses_for_batch_configuration": "Select poses for batch configuration",
    "editPanel.edit_selected": "Edit Selected",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "Set unified config for selected pose combinations (requires both upper and lower poses)",
    "editPanel.confirm": "Confirm",
    "editPanel.back_to_edit_panel": "Back to edit panel",
    "editPanel.need_to_select_both_upper_and_lower_poses": "Need to select both upper and lower poses",
    "editPanel.previous_combo": "Previous combo",
    "editPanel.next_combo": "Next combo",
    "editPanel.save_back": "Save & Back",
    "editPanel.save_config_and_return_to_pose_selection": "Save config and return to pose selection",
    "editPanel.drag": "Drag",
    "editPanel.lock": "Lock",
    "editPanel.mirror": "Mirror",
    "editPanel.h_flip": "H-Flip",
    "editPanel.flip_the_image_horizontally": "Flip the image horizontally",
    "editPanel.v_flip": "V-Flip",
    "editPanel.flip_the_image_vertically": "Flip the image vertically",
    "editPanel.move": "Move",
    "editPanel.batch_edit": "Batch Edit",
    "editPanel.edit_layer": "Edit Layer {0}",
    "editPanel.auto_previews_on_change_press_to_return": "Auto-previews on change; press ✓ to return",
    "editPanel.image": "Image",
    "editPanel.remove_background": "Background removal",
    "editPanel.remove_background_help": "Remove the edge-connected solid background of static images (tolerance/feather in plugin settings)",
    "editPanel.remove_background_animated_unsupported": "Animated images do not support background removal yet; the original animation is shown",
    "editPanel.trust": "Trust",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "Add this image's domain to the trusted whitelist",
    "editPanel.save_this_layer_back_to_list": "Save this layer & back to list",
    "editPanel.delete_this_layer": "Delete this layer",
    "importExport.copied_to_clipboard_layers": "✔ Copied to clipboard, {0} layers",
    "importExport.clipboard_copy_failed_downloading_instead": "Clipboard copy failed, downloading instead: {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ Clipboard unavailable, downloaded config file",
    "importExport.texture_limit_exceeded": "Texture limit exceeded",
    "importExport.import_ok_layers": "✔ {0} import OK, {1} layers",
    "importExport.import_failed": "Import failed: {0}",
    "importExport.import_failed_2": "✘ Import failed: {0}",
    "importExport.cannot_read_clipboard": "Cannot read clipboard: {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ Cannot read clipboard, make sure the config JSON is copied",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} edited their own custom texture",
    "itemEditBeacon.edited_s_custom_texture": "{0} edited {1}'s custom texture",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} changed their cuddle position",
    "itemEditBeacon.adjusted_s_tietie": "{0} changed {1}'s cuddle position",
    "listView.confirm_trusted_domain": "⚠ Confirm Trusted Domain ⚠",
    "listView.add": "Add",
    "listView.add_to_whitelist": "Add {0} to whitelist",
    "listView.cancel": "Cancel",
    "listView.discard_and_go_back": "Discard and go back",
    "listView.trusted_domain_added": "✔ Trusted domain added: {0}",
    "listView.hide_settings": "Hide Settings",
    "listView.choose_which_part_categories_to_hide": "Choose which part categories to hide",
    "listView.parts": "{0} parts",
    "listView.this_category_covers_groups": "This category covers {0} groups",
    "listView.hidden": "Hidden",
    "listView.shown": "Shown",
    "listView.toggle_hiding": "Toggle hiding \"{0}\"",
    "listView.hide_guard": "Texture Failure Guard",
    "listView.hide_guard_help": "Keeps the original outfit while textures load, fail, or are untrusted",
    "listView.detailed_adjustment": "Details",
    "listView.detailed_adjustment_help": "Adjust individual part groups",
    "listView.detailed_hide": "Details",
    "listView.detailed_hide_hint": "Toggle groups; confirm to sync once; going back discards changes",
    "listView.partial": "Partial",
    "listView.confirm_and_sync": "Confirm",
    "listView.back_and_discard": "Back and discard",
    "listView.equipped_item": "Equipped: {0}",
    "listView.none": "None",
    "listView.clear_category_overrides": "Clear category overrides",
    "listView.confirm_back_to_list": "Confirm & back to list",
    "listView.texture_manager": "Texture Manager",
    "listView.slots_used": "{0}/{1} slots used",
    "listView.hide_settings_hide_body_parts_clothing": "Hide settings: hide body parts / clothing",
    "listView.tutorial": "Tutorial",
    "listView.finish_deleting": "Finish deleting",
    "listView.delete_mode_click_a_slot_s_delete_button": "Delete mode: click a slot's Delete button",
    "listView.next_page": "Next page",
    "listView.confirm_exit_save_and_close": "Confirm & Exit (save and close)",
    "listView.export": "Export",
    "listView.copy_current_config_to_clipboard": "Copy current config to clipboard",
    "listView.import_replace": "Import (Replace)",
    "listView.replace_all_layers_with_clipboard_config": "Replace all layers with clipboard config",
    "listView.import_append": "Import (Append)",
    "listView.append_clipboard_config_after_current_layers": "Append clipboard config after current layers",
    "listView.texture_limit_reached_max": "✘ Texture limit reached (max {0})",
    "listView.enter_layer_alias_leave_empty_to_clear": "Enter layer alias (leave empty to clear):",
    "settings.whitelist": "Whitelist",
    "settings.unrestricted": "Unrestricted",
    "settings.custom_texture_security_settings": "Custom Texture - Security Settings",
    "settings.current_mode": "Current mode: ",
    "settings.load_mode_settings": "Load Mode Settings",
    "settings.choose_whitelist_or_unrestricted_mode": "Choose whitelist or unrestricted mode",
    "settings.domain_whitelist": "Domain Whitelist",
    "settings.domains": "{0} domains",
    "settings.add_or_remove_trusted_domains": "Add or remove trusted domains",
    "settings.untrusted_domain_warning": "Untrusted domain warning",
    "settings.on": "On",
    "settings.off": "Off",
    "settings.enable_animated_images": "Enable animated images",
    "settings.gif_frame_rate": "GIF Frame Rate",
    "settings.sync_fps": "Sync FPS: {0}",
    "settings.background_removal": "Background removal",
    "settings.background_removal_help": "Remove edge-connected solid backgrounds from static textures; higher tolerance removes more, feather softens edges",
    "settings.background_removal_tolerance": "Background tolerance",
    "settings.background_removal_feather": "Background feather",
    "settings.image_limits": "Image Loading Limits",
    "settings.image_limits_help": "Check image size when loading textures; abort if exceeded (disabled by default)",
    "settings.cors_proxy": "Texture loading proxy",
    "settings.cors_proxy_help": "Fill in a proxy template to enable it. {url} becomes the URL-encoded image address, {url_raw} is inserted as-is. Leave empty to disable; the loading strategy is set below.",
    "settings.cors_proxy_invalid": "Invalid proxy template: it must contain {url} (or {url_raw}) and start with https://.",
    "settings.proxy_mode": "Proxy strategy",
    "settings.proxy_mode_always": "Always proxy",
    "settings.proxy_mode_fallback": "Only after a failure",
    "settings.proxy_mode_help": "Always proxy: every texture loads through the proxy; if the proxy fails the texture fails, with no direct fallback. Only after a failure: try direct first, then retry through the proxy. Both options are inactive while the proxy address is empty.",
    "settings.image_limits_enabled": "Enable image size check",
    "settings.image_limit_max_file_size": "Max file size",
    "settings.image_limit_max_frame_pixels": "Max frame pixels",
    "settings.image_limit_max_animation_pixels": "Max animation pixels",
    "settings.image_limit_max_animation_frames": "Max animation frames",
    "settings.image_limit_timeout": "Load timeout",
    "settings.image_limit_mb": "MB",
    "settings.image_limit_mpx": "Mpx",
    "settings.image_limit_seconds": "sec",
    "settings.download_concurrency": "Concurrent texture downloads",
    "settings.download_concurrency_unit": "slots",
    "settings.download_concurrency_help": "Maximum number of textures downloading at the same time (default 4, range 1–16). Extra requests wait in a queue and start as soon as a slot frees up.",
    "settings.blocked_players": "Blocked Players",
    "settings.players": "{0} players",
    "settings.block_textures_from_or_configured_by_specific_players": "Block textures from or configured by specific players",
    "settings.select_load_mode": "Select Load Mode",
    "settings.whitelist_mode": "Whitelist Mode",
    "settings.current": "Current",
    "settings.only_load_textures_from_trusted_domains_recommended": "Only load textures from trusted domains (recommended)",
    "settings.unrestricted_mode": "Unrestricted Mode",
    "settings.load_any_https_texture_url_privacy_risk": "Load any HTTPS texture URL (privacy risk)",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "In unrestricted mode, all HTTPS textures will load. This may include inappropriate content.",
    "settings.only_texture_urls_from_these_domains_will_load": "Only texture URLs from these domains will load",
    "settings.domain": "Domain",
    "settings.action": "Action",
    "settings.no_domains_add_one": "(No domains, add one)",
    "settings.delete": "Delete",
    "settings.add_domain": "Add domain:",
    "settings.example_com": "example.com",
    "settings.add": "Add",
    "settings.add_defaults": "Add Defaults",
    "settings.scan_room": "Scan Room",
    "settings.clear_all": "Clear All",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "Textures from or configured by blocked players will be hidden",
    "settings.id": "ID",
    "settings.nickname": "Nickname",
    "settings.no_blocked_players": "(No blocked players)",
    "settings.unblock": "Unblock",
    "settings.add_block": "Add Block",
    "settings.enter_membernumber": "Enter MemberNumber",
    "settings.from_room": "From Room >>>",
    "settings.room_untrusted_domain_scan": "Room Untrusted Domain Scan",
    "settings.this_feature_is_only_available_in_whitelist_mode": "This feature is only available in Whitelist mode",
    "settings.please_switch_to_whitelist_mode_first": "Please switch to Whitelist mode first",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "Untrusted texture domains from all players in the current room",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "Not in a room, only your own textures were scanned",
    "settings.no_untrusted_domains_found": "✔ No untrusted domains found",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "All texture domains in the current room are already whitelisted",
    "settings.untrusted_domains_found": "{0} untrusted domains found",
    "settings.player": "Player",
    "settings.url": "URL",
    "settings.select_from_room": "Select from Room",
    "settings.blocked": "Blocked",
    "settings.block": "Block",
    "settings.privacy_security_warning": "⚠ Privacy & Security Warning ⚠",
    "settings.enable": "Enable",
    "settings.custom_texture_settings": "Custom Item Settings",
    "settings.back": "Back",
    "settings.exit": "Exit",
    "textureListDom.edit": "Edit",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "Image unavailable (network, CORS or size limit)",
    "textureListDom.image_not_trusted_or_player_blocked": "Image not trusted or player blocked",
    "textureListDom.loading_image": "Loading image…",
    "textureListDom.no_image_set": "No image set",
    "textureListDom.slot": "Slot {0}:",
    "textureListDom.empty": "(empty)",
    "textureListDom.empty_slot": "(empty slot)",
    "textureListDom.click_to_edit_alias": "Click to edit alias",
    "textureListDom.slot_2": "Slot",
    "tutorial.what_is_custom_texture": "What is Custom Texture?",
    "tutorial.overlay_custom_images_on_your_character": "Overlay custom images on your character.",
    "tutorial.core_features": "Core features:",
    "tutorial.up_to_18_layers_with_independent_settings": "• Up to 18 layers with independent settings",
    "tutorial.animated_gif_playback": "• Animated GIF playback",
    "tutorial.per_pose_texture_switching": "• Per-pose texture switching",
    "tutorial.hide_body_parts_clothing": "• Hide body parts / clothing",
    "tutorial.domain_whitelist_security": "• Domain whitelist security",
    "tutorial.click_next_to_continue": "Click \"Next\" to continue.",
    "tutorial.layers_global_settings": "Layers & Global Settings",
    "tutorial.each_layer_has_global_settings_as_defaults": "Each layer has global settings as defaults:",
    "tutorial.texture_url_the_image_url": "• Texture URL: the image URL",
    "tutorial.x_y_offset_image_position": "• X/Y Offset: image position",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• Scale X/Y: horizontal & vertical scale",
    "tutorial.rotation_360_to_360_degrees": "• Rotation: -360 to 360 degrees",
    "tutorial.opacity_0_100": "• Opacity: 0-100%",
    "tutorial.mirror_flip_h_v": "• Mirror: flip H / V",
    "tutorial.without_per_pose_settings_just_adjust_globals": "Without per-pose settings, just adjust globals.",
    "tutorial.per_pose_settings": "Per-Pose Settings",
    "tutorial.set_different_params_for_specific_poses": "Set different params for specific poses.",
    "tutorial.two_toggles_at_the_bottom": "Two toggles at the bottom:",
    "tutorial.view_toggle": "\"View\" toggle:",
    "tutorial.global_edit_global_no_pose_change": "  Global = edit global, no pose change",
    "tutorial.current_edit_preview_current_pose": "  Current = edit & preview current pose",
    "tutorial.active_toggle": "\"Active\" toggle:",
    "tutorial.on_use_pose_specific_config": "  On = use pose-specific config",
    "tutorial.off_fall_back_to_global_config": "  Off = fall back to global config",
    "tutorial.batch_configuration": "Batch Configuration",
    "tutorial.batch_config_for_multiple_poses": "Batch config for multiple poses:",
    "tutorial.1_click_batch_config_to_select_poses": "1. Click \"Batch Config\" to select poses",
    "tutorial.2_multi_select_orange_selected": "2. Multi-select (orange = selected)",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. Click \"Edit Selected\" to batch edit",
    "tutorial.4_adjust_params_all_combos_sync": "4. Adjust params - all combos sync",
    "tutorial.5_save_to_apply_to_all_selected": "5. Save to apply to all selected",
    "tutorial.useful_same_image_across_poses_etc": "Useful: same image across poses, etc.",
    "tutorial.hide_parts_that_occlude_your_textures": "Hide parts that occlude your textures.",
    "tutorial.8_categories": "8 categories:",
    "tutorial.emoticon_chat_emotes": "• Emoticon: chat emotes",
    "tutorial.cosplay_hair_wings_animal_body": "• Cosplay: hair, wings, animal body",
    "tutorial.face_eyes_eyebrows_mouth": "• Face: eyes, eyebrows, mouth",
    "tutorial.head_body_upper_body_lower": "• Head / Body Upper / Body Lower",
    "tutorial.clothing_clothes_shoes_etc": "• Clothing: clothes, shoes, etc.",
    "tutorial.restraints_all_restraint_items": "• Restraints: all restraint items",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• Failure guard: keep the original outfit while textures load, fail, or are untrusted",
    "tutorial.click_the_hide_icon_on_the_list_page": "Click the hide icon on the list page; use Details on each category for individual groups.",
    "tutorial.security_whitelist": "Security & Whitelist",
    "tutorial.whitelist_mode_only_trusted_domains_load": "Whitelist mode: only trusted domains load.",
    "tutorial.ways_to_add_trusted_domains": "Ways to add trusted domains:",
    "tutorial.click_trust_in_the_edit_panel": "• Click \"Trust\" in the edit panel",
    "tutorial.add_manually_in_whitelist_page": "• Add manually in whitelist page",
    "tutorial.scan_room_for_all_untrusted": "• \"Scan Room\" for all untrusted",
    "tutorial.untrusted_domain_warning": "Untrusted domain warning:",
    "tutorial.on_show_warning_image": "  On = show warning image",
    "tutorial.off_skip_silently": "  Off = skip silently",
    "tutorial.adjust_in_extension_settings": "Adjust in extension settings.",
    "tutorial.image_loading_proxy": "Texture loading proxy",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "If an image host sends broken CORS headers, its images cannot load as textures.",
    "tutorial.enable_the_proxy_in_image_controls": "Settings → Image controls → Texture loading proxy: fill in a template to enable it.",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "{url} is replaced with the URL-encoded image address.",
    "tutorial.always_proxy_is_the_default": "Always proxy (default): every texture goes through the proxy, with no direct fallback.",
    "tutorial.fallback_mode_tries_direct_first": "Only after a failure: try direct first, then the proxy.",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "The proxy hides your IP and browser details from the image host.",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "The proxy must return Access-Control-Allow-Origin, or loading still fails.",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "Leave empty to disable; plugin-owned assets always load directly.",
    "tutorial.import_export": "Import / Export",
    "tutorial.three_buttons_at_the_bottom": "Three buttons at the bottom:",
    "tutorial.export_copy_configs_to_clipboard": "• Export: copy configs to clipboard",
    "tutorial.import_replace_replace_all": "• Import (Replace): replace all",
    "tutorial.import_append_add_after_current": "• Import (Append): add after current",
    "tutorial.config_includes_all_params_url_offset": "Config includes all params (URL, offset,",
    "tutorial.scale_rotation_opacity_mirror_etc": "scale, rotation, opacity, mirror, etc.)",
    "tutorial.replace_includes_hide_settings_and_priorities": "Replace includes hide settings and priorities.",
    "tutorial.append_checks_the_18_layer_limit": "Append checks the 18-layer limit.",
    "tutorial.page": "Page {0}/{1}",
    "tutorial.close_tutorial": "Close tutorial",
    "tutorial.prev": "Prev",
    "tutorial.got_it": "Got it",
    "tutorial.next": "Next",
    "gifPlayer.animated_image": "animated image",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "Failed to parse GIF/APNG/WebP (the host may not support CORS, or the file is corrupted): {0}",
    "gifPlayer.texture_download_timeout": "Texture download timed out (did not finish within {0}s of holding a download slot): {1}",
    "utils.static_image": "static image",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "Failed to load image (the host likely has no CORS / Access-Control-Allow-Origin header): {0}",
    "editPanel.help_line_1": "When enabled,",
    "editPanel.help_line_2": "drag on the preview",
    "editPanel.help_line_3": "to resize the image",
    "editPanel.help_line_4": "Lock the X/Y",
    "editPanel.help_line_5": "scale ratio together",
    "editPanel.help_line_6": "Hold and drag on the preview",
    "editPanel.help_line_7": "to move the selected texture",
    "editPanel.help_line_8": "Release to stop moving",
    "editPanel.help_line_9": "Use fields for scale/rotation",
    "settings.help_line_1": "About to add domain to whitelist: {0}",
    "settings.help_line_2": "Once added, texture URLs from this domain will be allowed",
    "settings.help_line_3": "Please note the following risks:",
    "settings.help_line_4": "1. Make sure you trust this domain's provider",
    "settings.help_line_5": "2. All URLs from this domain will be loaded",
    "settings.help_line_6": "3. A malicious domain may track your IP address",
    "settings.help_line_7": "4. A malicious domain may leak private info",
    "settings.help_line_8": "Add this domain to the trusted list?",
    "settings.help_line_9": "Unrestricted mode loads texture URLs from any HTTPS address",
    "settings.help_line_10": "Please note the following risks:",
    "settings.help_line_11": "1. Other players may provide malicious texture URLs",
    "settings.help_line_12": "2. These URLs may be used to track your IP address",
    "settings.help_line_13": "3. Malicious URLs may leak private information",
    "settings.help_line_14": "4. Your real IP may be recorded by third parties",
    "settings.help_line_15": "We strongly recommend keeping Whitelist mode",
    "settings.help_line_16": "Are you sure you want to enable Unrestricted mode?",
    "listView.help_line_1": "About to add domain to whitelist: {0}",
    "listView.help_line_2": "Once added, texture URLs from this domain will be allowed",
    "listView.help_line_3": "Please note the following risks:",
    "listView.help_line_4": "1. Make sure you trust this domain's provider",
    "listView.help_line_5": "2. All URLs from this domain will be loaded",
    "listView.help_line_6": "3. A malicious domain may track your IP address",
    "listView.help_line_7": "4. A malicious domain may leak private info",
    "listView.help_line_8": "Add this domain to the trusted list?",
    "validation.invalid_type": "Invalid configuration type",
    "validation.invalid_format": "Invalid configuration format",
    "asset.custom_texture": "Custom Texture",
    "textureListDom.add_hint": "Click to add a texture to this slot",
    "textureListDom.delete_hint": "Click Delete to remove this layer",
    "importExport.mode_append": "Append",
    "importExport.mode_replace": "Replace",
    "refreshWidget.title": "Texture refresh",
    "refreshWidget.button_title": "Texture refresh",
    "refreshWidget.retry_all": "Retry failures",
    "refreshWidget.close": "Close",
    "refreshWidget.hide": "Hide",
    "refreshWidget.hide_hint": "Widget hidden. Re-enable it in Settings → Display management.",
    "refreshWidget.empty": "No custom textures in this room",
    "refreshWidget.summary": "{0} textures · {1} loading · {2} failed",
    "refreshWidget.ready": "Loaded",
    "refreshWidget.loading": "Loading",
    "refreshWidget.failed": "Failed",
    "refreshWidget.hidden": "Hidden",
    "refreshWidget.blocked": "Blocked",
    "refreshWidget.untrusted": "Untrusted domain",
    "refreshWidget.disabled": "Loading off",
    "refreshWidget.layer": "Layer {0}",
    "refreshWidget.usage": "used {0}×",
    "refreshWidget.retry_one": "Reload this texture",
    "customTietie.title": "Custom Cuddle",
    "customTietie.create": "Create group!",
    "customTietie.join": "Join cuddle!",
    "customTietie.join_title": "Cuddle groups in this room",
    "customTietie.no_groups": "No joinable cuddle group in this room yet",
    "customTietie.hint_root": "Wear the item, then create or join a group. Removing the item leaves the group.",
    "customTietie.hint_group": "Click a member to adjust their position and order",
    "customTietie.leader": "Leader",
    "customTietie.leader_tag": "(leader)",
    "customTietie.escort": "Lead",
    "customTietie.escort_active": "Leading",
    "customTietie.escort_none": "Not set",
    "customTietie.escort_set": "{0} is now leading",
    "customTietie.escort_clear": "Leading cleared",
    "customTietie.me_tag": "(me)",
    "customTietie.leave": "Leave group",
    "customTietie.back": "Back",
    "customTietie.default_group_name": "Cuddle group",
    "customTietie.announce_create": "{0} created a cuddle group",
    "customTietie.announce_join": "{0} joined a cuddle group",
    "customTietie.announce_leave": "{0} left a cuddle group",
    "customTietie.err_full": "This group is full ({0})",
    "customTietie.err_gone": "This group no longer exists",
    "customTietie.hint_edit": "Drag or scroll to adjust; sync on confirm",
    "customTietie.scale": "Scale",
    "customTietie.order": "Order",
    "customTietie.pivot": "Pivot",
    "customTietie.pivot_feet": "Feet",
    "customTietie.pivot_chest": "Chest",
    "customTietie.pivot_head": "Head",
    "customTietie.mirror": "Flip",
    "customTietie.rotation": "Rotation",
    "customTietie.back_list": "Confirm & back",
    "customTietie.reset_position": "Reset position",
    "customTietie.pull": "Pull in",
    "customTietie.pull_title": "Ungrouped cuddle wearers",
    "customTietie.pull_empty": "Nobody to pull (they must wear the item first)",
    "customTietie.announce_pull": "{0} pulled {1} into the cuddle group",
    "customTietie.manage": "Manage",
    "customTietie.manage_title": "Member management",
    "customTietie.manage_hint": "Members not in the room can be kicked",
    "customTietie.absent": "Not in room",
    "customTietie.kick": "Kick",
    "customTietie.manage_empty": "No members outside the room",
    "customTietie.err_present": "That member is still in the room",
    "customTietie.announce_kick": "{0} kicked {1} from the cuddle group",
    "settings.player_load_scope": "Texture load scope",
    "settings.player_load_scope_help": "Loads custom textures by relationship tier: None < Self < Owner < Lover < Whitelist < Friends < All; each tier includes every tier before it, and textures from players outside the scope never enter the download queue.",
    "settings.player_load_scope_none": "None",
    "settings.player_load_scope_self": "Self",
    "settings.player_load_scope_owner": "Owner",
    "settings.player_load_scope_lover": "Lover",
    "settings.player_load_scope_whitelist": "Whitelist",
    "settings.player_load_scope_friends": "Friends",
    "settings.player_load_scope_all": "All",
    "refreshWidget.player_scope": "Load scope",
    "refreshWidget.skipped": "Out of scope (not loaded)"
};

var DE = {
    "settings.credits": "Entwickler",
    "settings.about": "Über",
    "settings.about_tagline": "Eigene Texturen und Gruppenposen für Bondage Club",
    "settings.contact": "Kontakt",
    "settings.contact_help": "Bugreports, Feature-Wünsche und Release-Notes.",
    "settings.join_discord": "Server beitreten",
    "editPanel.free_transform": "Frei transformieren",
    "settings.custom_texture_count": "Eigene Texturen",
    "settings.custom_texture_count_value": "{0} Gegenstände",
    "settings.custom_texture_count_help": "Aktuelle Anzahl eigener Texturgegenstände; BC hat 200 Anfertigungsplätze, geteilt mit allen angefertigten Gegenständen",
    "settings.main_controls": "Hauptsteuerung",
    "settings.display_management": "Anzeigeverwaltung",
    "settings.cache_management": "Sicherungsverwaltung",
    "settings.plugin_enabled": "Plugin aktiv",
    "settings.plugin_help": "Hauptschalter des Plugins. Deaktivieren stoppt das Laden aller Texturen und verhindert, dass andere eigene Texturen auf dich anwenden.",
    "settings.sync_game_fps": "Spielbildrate übernehmen",
    "settings.backup_export": "Sicherung exportieren",
    "settings.backup_import": "Sicherung importieren",
    "settings.backup_help": "Sichert Texturen und Anfertigungen ohne Bilddateien. Der Import stellt fehlende Daten wieder her und behält belegte Plätze bei.",
    "settings.backup_imported": "Sicherung importiert; belegte Plätze behalten ihre Daten.",
    "settings.backup_failed": "Sicherung fehlgeschlagen. Dateiformat prüfen.",
    "settings.images_disabled": "Das Laden von Bildern ist in den Plugin-Einstellungen deaktiviert.",
    "settings.images_enabled": "Texturen laden",
    "settings.images_help": "Zeigt geteilte Texturen außer von nicht vertrauenswürdigen Domains oder blockierten Spielern.",
    "settings.refresh_widget_enabled": "Textur-Aktualisierungs-Widget",
    "settings.refresh_widget_help": "Zeigt das Textur-Aktualisierungs-Widget im Chatraum; nach dem Ausblenden hier wieder einschalten",
    "settings.tietie_halo": "Kuschel-Hover-Aura",
    "settings.tietie_halo_help": "Leuchtet um die tatsächlich gezeichnete Figur, wenn der Zeiger sie auswählen würde",
    "settings.tietie_body_click": "Kuschel-Körper anklicken",
    "settings.tietie_body_click_help": "Die gezeichnete Figur direkt anklicken, um sie auszuwählen; der ursprüngliche Klickbereich funktioniert weiterhin",
    "settings.tietie_global_highlight": "Hervorhebung global anwenden",
    "settings.tietie_global_highlight_help": "Hover-Aura und Körperklick auch bei Figuren zeigen, die von anderen Mods verschoben wurden, nicht nur bei den Kuschel-Gruppen dieses Plugins; aus = nur dieses Plugin",
    "settings.tietie_halo_style": "Kuschel-Aura-Stil",
    "settings.tietie_halo_style_help": "Farbe, Randstärke, Leuchtunschärfe und Deckkraft; Änderungen werden sofort angezeigt",
    "settings.tietie_halo_style_open": "Stil anpassen",
    "settings.tietie_halo_color": "Farbe",
    "settings.tietie_halo_width": "Randstärke",
    "settings.tietie_halo_blur": "Leuchtunschärfe",
    "settings.tietie_halo_alpha": "Deckkraft",
    "settings.tietie_halo_reset": "Auf Standard zurücksetzen",
    "settings.tietie_halo_preview": "Die Vorschau nutzt dein aktuelles Charakteraussehen",
    "settings.tietie_section": "Kuschel-Einstellungen",
    "settings.image_options": "Bildoptionen",
    "settings.capacity": "Kapazität",
    "settings.block_images": "Texturen dieses Spielers ausblenden",
    "settings.unblock_images": "Texturen dieses Spielers anzeigen",
    "constants.arm_pose": "Armhaltung",
    "constants.leg_pose": "Beinhaltung",
    "constants.full_body_pose": "Ganzkörperhaltung",
    "constants.arms_down": "Arme unten",
    "constants.yoked": "Arme seitlich hoch",
    "constants.over_the_head": "Arme über dem Kopf",
    "constants.box_tie": "Arme hinter dem Rücken",
    "constants.elbow_touch": "Ellbogen zusammen",
    "constants.back_cuffs": "Handschellen hinten",
    "constants.standing": "Stehend",
    "constants.legs_closed": "Beine geschlossen",
    "constants.kneel": "Kniend",
    "constants.kneeling_spread": "Kniend, Beine gespreizt",
    "constants.spread": "Beine gespreizt",
    "constants.hogtied": "Hände und Füße hinten verbunden",
    "constants.all_fours": "Auf allen vieren",
    "constants.emoticon": "Emoticons",
    "constants.cosplay": "Cosplay",
    "constants.face": "Gesicht",
    "constants.head": "Kopf",
    "constants.body_upper": "Oberkörper",
    "constants.body_lower": "Unterkörper",
    "constants.clothing": "Kleidung",
    "constants.restraints": "Fesseln",
    "constants.x_offset": "X-Versatz",
    "constants.y_offset": "Y-Versatz",
    "constants.scale_x": "X-Skalierung %",
    "constants.scale_y": "Y-Skalierung %",
    "constants.rotation": "Drehung",
    "constants.opacity": "Deckkraft %",
    "constants.layer_priority": "Ebenenpriorität",
    "customTexture.locked": "Gesperrt",
    "customTexture.go_to_settings": "Zu den Einstellungen",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "Dieser Gegenstand ist gesperrt. Ohne Berechtigung können Spieler die Konfiguration nicht ändern.",
    "editPanel.view": "Ansicht",
    "editPanel.pose_view": "Posenansicht",
    "editPanel.global_view": "Globale Ansicht",
    "editPanel.switch_view_global_or_current_pose": "Ansicht wechseln: global oder aktuelle Pose",
    "editPanel.active": "Aktiv",
    "editPanel.unique": "Individuell",
    "editPanel.global": "Global",
    "editPanel.switch_config_source_for_current_pose": "Konfigurationsquelle für die aktuelle Pose wechseln",
    "editPanel.batch": "Stapelkonfiguration",
    "editPanel.open_pose_selection_page_for_batch_configuration": "Posenauswahl für die Stapelkonfiguration öffnen",
    "editPanel.switch_pose": "Pose wechseln",
    "editPanel.select_poses_for_batch_configuration": "Posen für die Stapelkonfiguration auswählen",
    "editPanel.edit_selected": "Auswahl bearbeiten",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "Einheitliche Einstellungen für gewählte Kombinationen; Ober- und Unterkörperposen auswählen",
    "editPanel.confirm": "Bestätigen",
    "editPanel.back_to_edit_panel": "Zurück zum Editor",
    "editPanel.need_to_select_both_upper_and_lower_poses": "Ober- und Unterkörperposen auswählen",
    "editPanel.previous_combo": "Vorige Kombination",
    "editPanel.next_combo": "Nächste Kombination",
    "editPanel.save_back": "Speichern & zurück",
    "editPanel.save_config_and_return_to_pose_selection": "Einstellungen speichern und zur Posenauswahl zurückkehren",
    "editPanel.drag": "Ziehen",
    "editPanel.lock": "Proportionen sperren",
    "editPanel.mirror": "Spiegeln",
    "editPanel.h_flip": "Horizontal",
    "editPanel.flip_the_image_horizontally": "Bild horizontal spiegeln",
    "editPanel.v_flip": "Vertikal",
    "editPanel.flip_the_image_vertically": "Bild vertikal spiegeln",
    "editPanel.move": "Verschieben",
    "editPanel.batch_edit": "Stapelbearbeitung",
    "editPanel.edit_layer": "Ebene {0} bearbeiten",
    "editPanel.auto_previews_on_change_press_to_return": "Änderungen werden sofort angezeigt; mit ✓ zurück",
    "editPanel.image": "Bild",
    "editPanel.remove_background": "Hintergrund entfernen",
    "editPanel.remove_background_help": "Entfernt zusammenhängenden einfarbigen Hintergrund statischer Bilder (Toleranz/Weichzeichnen in den Einstellungen)",
    "editPanel.remove_background_animated_unsupported": "Animierte Bilder unterstützen noch keine Hintergrundentfernung; die Originalanimation wird angezeigt",
    "editPanel.trust": "Vertrauen",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "Domain dieses Bildes zur Vertrauensliste hinzufügen",
    "editPanel.save_this_layer_back_to_list": "Ebene speichern und zur Liste zurückkehren",
    "editPanel.delete_this_layer": "Diese Ebene löschen",
    "importExport.copied_to_clipboard_layers": "✔ In die Zwischenablage kopiert: {0} Ebenen",
    "importExport.clipboard_copy_failed_downloading_instead": "Kopieren fehlgeschlagen, stattdessen Download: {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ Zwischenablage nicht verfügbar, Konfigurationsdatei heruntergeladen",
    "importExport.texture_limit_exceeded": "Texturlimit überschritten",
    "importExport.import_ok_layers": "✔ Import ({0}) erfolgreich: {1} Ebenen",
    "importExport.import_failed": "Import fehlgeschlagen: {0}",
    "importExport.import_failed_2": "✘ Import fehlgeschlagen: {0}",
    "importExport.cannot_read_clipboard": "Zwischenablage nicht lesbar: {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ Zwischenablage nicht lesbar. Wurde die JSON-Konfiguration kopiert?",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} hat die eigene Textur bearbeitet",
    "itemEditBeacon.edited_s_custom_texture": "{0} hat die Textur von {1} bearbeitet",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} hat die Position des eigenen Kuschel-Items geändert",
    "itemEditBeacon.adjusted_s_tietie": "{0} hat die Position des Kuschel-Items von {1} geändert",
    "listView.confirm_trusted_domain": "⚠ Vertrauenswürdige Domain bestätigen ⚠",
    "listView.add": "Hinzufügen",
    "listView.add_to_whitelist": "{0} zur Vertrauensliste hinzufügen",
    "listView.cancel": "Abbrechen",
    "listView.discard_and_go_back": "Verwerfen und zurück",
    "listView.trusted_domain_added": "✔ Vertrauenswürdige Domain hinzugefügt: {0}",
    "listView.hide_settings": "Ausblenden",
    "listView.choose_which_part_categories_to_hide": "Auszublendende Kategorien auswählen",
    "listView.parts": "{0} Teile",
    "listView.this_category_covers_groups": "Diese Kategorie umfasst {0} Gruppen",
    "listView.hidden": "Ausgeblendet",
    "listView.shown": "Sichtbar",
    "listView.toggle_hiding": "„{0}“ ein-/ausblenden",
    "listView.confirm_back_to_list": "Bestätigen und zur Liste",
    "listView.hide_guard": "Texturfehler-Schutz",
    "listView.hide_guard_help": "Outfit bleibt sichtbar, solange Texturen laden, fehlschlagen oder nicht vertrauenswürdig sind",
    "listView.detailed_adjustment": "Details",
    "listView.detailed_adjustment_help": "Einzelne Gruppen ein-/ausblenden",
    "listView.detailed_hide": "Details",
    "listView.detailed_hide_hint": "Gruppen umschalten; bestätigen synchronisiert einmalig, zurück verwirft",
    "listView.partial": "Teils",
    "listView.confirm_and_sync": "Bestätigen",
    "listView.back_and_discard": "Zurück und verwerfen",
    "listView.equipped_item": "Ausgerüstet: {0}",
    "listView.none": "Keine",
    "listView.clear_category_overrides": "Kategorie-Overrides löschen",
    "listView.texture_manager": "Texturverwaltung",
    "listView.slots_used": "{0}/{1} Plätze belegt",
    "listView.hide_settings_hide_body_parts_clothing": "Ausblenden: Körperteile oder Kleidung",
    "listView.tutorial": "Anleitung",
    "listView.finish_deleting": "Löschen beenden",
    "listView.delete_mode_click_a_slot_s_delete_button": "Löschmodus: Löschknopf eines Platzes anklicken",
    "listView.next_page": "Nächste Seite",
    "listView.confirm_exit_save_and_close": "Bestätigen & schließen (speichern)",
    "listView.export": "Exportieren",
    "listView.copy_current_config_to_clipboard": "Aktuelle Konfiguration in die Zwischenablage kopieren",
    "listView.import_replace": "Import (Ersetzen)",
    "listView.replace_all_layers_with_clipboard_config": "Alle Ebenen durch die Zwischenablage-Konfiguration ersetzen",
    "listView.import_append": "Import (Anhängen)",
    "listView.append_clipboard_config_after_current_layers": "Zwischenablage-Konfiguration nach den vorhandenen Ebenen anhängen",
    "listView.texture_limit_reached_max": "✘ Texturlimit erreicht (max. {0})",
    "listView.enter_layer_alias_leave_empty_to_clear": "Ebenenname eingeben (leer lassen zum Löschen):",
    "settings.whitelist": "Vertrauensliste",
    "settings.unrestricted": "Unbeschränkt",
    "settings.custom_texture_security_settings": "Eigene Texturen – Sicherheit",
    "settings.current_mode": "Aktueller Modus: ",
    "settings.load_mode_settings": "Lademodus",
    "settings.choose_whitelist_or_unrestricted_mode": "Vertrauensliste oder unbeschränkten Modus wählen",
    "settings.domain_whitelist": "Domain-Vertrauensliste",
    "settings.domains": "{0} Domains",
    "settings.add_or_remove_trusted_domains": "Vertrauenswürdige Domains hinzufügen oder entfernen",
    "settings.untrusted_domain_warning": "Warnung bei nicht vertrauter Domain",
    "settings.on": "Ein",
    "settings.off": "Aus",
    "settings.enable_animated_images": "Animierte Bilder aktivieren",
    "settings.gif_frame_rate": "GIF-Bildrate",
    "settings.sync_fps": "Spielbildrate: {0}",
    "settings.background_removal": "Hintergrund entfernen",
    "settings.background_removal_help": "Entfernt zusammenhängende einfarbige Hintergründe statischer Texturen; höhere Toleranz entfernt mehr, Weichzeichnen glättet Kanten",
    "settings.background_removal_tolerance": "Hintergrund-Toleranz",
    "settings.background_removal_feather": "Hintergrund-Weichzeichnen",
    "settings.image_limits": "Bildladelimits",
    "settings.image_limits_help": "Bildgröße beim Laden prüfen; bei Überschreitung abbrechen (standardmäßig aus)",
    "settings.cors_proxy": "Bildlade-Proxy",
    "settings.cors_proxy_help": "Proxy-Vorlage eintragen, um den Proxy zu aktivieren. {url} wird durch die URL-kodierte Bildadresse ersetzt, {url_raw} unverändert übernommen. Leer lassen zum Deaktivieren; die Ladestrategie steht darunter.",
    "settings.cors_proxy_invalid": "Ungültige Proxy-Vorlage: muss {url} (oder {url_raw}) enthalten und mit https:// beginnen.",
    "settings.proxy_mode": "Proxy-Strategie",
    "settings.proxy_mode_always": "Immer über Proxy",
    "settings.proxy_mode_fallback": "Nur nach Fehler",
    "settings.proxy_mode_help": "Immer über Proxy: Alle Texturen werden über den Proxy geladen; schlägt der Proxy fehl, schlägt die Textur fehl (kein direkter Fallback). Nur nach Fehler: zuerst direkt, bei Fehler erneut über den Proxy. Ohne Proxy-Adresse sind beide Optionen wirkungslos.",
    "settings.image_limits_enabled": "Bildgrößenprüfung aktivieren",
    "settings.image_limit_max_file_size": "Maximale Dateigröße",
    "settings.image_limit_max_frame_pixels": "Maximale Pixel pro Bild",
    "settings.image_limit_max_animation_pixels": "Maximale Animationspixel",
    "settings.image_limit_max_animation_frames": "Maximale Animationsbilder",
    "settings.image_limit_timeout": "Ladezeitlimit",
    "settings.image_limit_mb": "MB",
    "settings.image_limit_mpx": "MPx",
    "settings.image_limit_seconds": "Sek.",
    "settings.download_concurrency": "Gleichzeitige Texturdownloads",
    "settings.download_concurrency_unit": "Slots",
    "settings.download_concurrency_help": "Maximale Anzahl gleichzeitig heruntergeladener Texturen (Standard 4, Bereich 1–16). Weitere Anfragen warten in einer Warteschlange und starten, sobald ein Platz frei wird.",
    "settings.blocked_players": "Blockierte Spieler",
    "settings.players": "{0} Spieler",
    "settings.block_textures_from_or_configured_by_specific_players": "Texturen bestimmter Spieler oder deren Einstellungen blockieren",
    "settings.select_load_mode": "Lademodus wählen",
    "settings.whitelist_mode": "Vertrauenslistenmodus",
    "settings.current": "Aktuell",
    "settings.only_load_textures_from_trusted_domains_recommended": "Nur Texturen vertrauenswürdiger Domains laden (empfohlen)",
    "settings.unrestricted_mode": "Unbeschränkter Modus",
    "settings.load_any_https_texture_url_privacy_risk": "Jede HTTPS-Textur-URL laden (Datenschutzrisiko)",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "Im unbeschränkten Modus werden alle HTTPS-Texturen geladen, auch möglicherweise unangemessene Inhalte.",
    "settings.only_texture_urls_from_these_domains_will_load": "Nur Textur-URLs dieser Domains werden geladen",
    "settings.domain": "Domain",
    "settings.action": "Aktion",
    "settings.no_domains_add_one": "(Keine Domains; bitte hinzufügen)",
    "settings.delete": "Löschen",
    "settings.add_domain": "Domain hinzufügen:",
    "settings.example_com": "example.com",
    "settings.add": "Hinzufügen",
    "settings.add_defaults": "Standarddomains hinzufügen",
    "settings.scan_room": "Raum prüfen",
    "settings.clear_all": "Alle entfernen",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "Texturen blockierter Spieler oder deren Einstellungen werden ausgeblendet",
    "settings.id": "ID",
    "settings.nickname": "Spitzname",
    "settings.no_blocked_players": "(Keine blockierten Spieler)",
    "settings.unblock": "Entsperren",
    "settings.add_block": "Blockieren",
    "settings.enter_membernumber": "Mitgliedsnummer eingeben",
    "settings.from_room": "Aus dem Raum >>>",
    "settings.room_untrusted_domain_scan": "Nicht vertraute Domains im Raum prüfen",
    "settings.this_feature_is_only_available_in_whitelist_mode": "Nur im Vertrauenslistenmodus verfügbar",
    "settings.please_switch_to_whitelist_mode_first": "Bitte zuerst zum Vertrauenslistenmodus wechseln",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "Nicht vertraute Textur-Domains aller Spieler im Raum",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "Nicht in einem Raum; nur eigene Texturen geprüft",
    "settings.no_untrusted_domains_found": "✔ Keine nicht vertrauten Domains gefunden",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "Alle Textur-Domains im Raum sind bereits auf der Vertrauensliste",
    "settings.untrusted_domains_found": "{0} nicht vertraute Domains gefunden",
    "settings.player": "Spieler",
    "settings.url": "URL",
    "settings.select_from_room": "Aus dem Raum auswählen",
    "settings.blocked": "Blockiert",
    "settings.block": "Blockieren",
    "settings.privacy_security_warning": "⚠ Datenschutz- und Sicherheitswarnung ⚠",
    "settings.enable": "Aktivieren",
    "settings.custom_texture_settings": "Einstellungen für eigene Gegenstände",
    "settings.back": "Zurück",
    "settings.exit": "Schließen",
    "textureListDom.edit": "Bearbeiten",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "Bild nicht verfügbar (Netzwerk, CORS oder Größenlimit)",
    "textureListDom.image_not_trusted_or_player_blocked": "Bild nicht vertrauenswürdig oder Spieler blockiert",
    "textureListDom.loading_image": "Bild wird geladen…",
    "textureListDom.no_image_set": "Kein Bild festgelegt",
    "textureListDom.slot": "Platz {0}:",
    "textureListDom.empty": "(leer)",
    "textureListDom.empty_slot": "(freier Platz)",
    "textureListDom.click_to_edit_alias": "Klicken, um den Namen zu ändern",
    "textureListDom.slot_2": "Platz",
    "tutorial.what_is_custom_texture": "Was sind eigene Texturen?",
    "tutorial.overlay_custom_images_on_your_character": "Eigene Bilder über deinen Charakter legen.",
    "tutorial.core_features": "Hauptfunktionen:",
    "tutorial.up_to_18_layers_with_independent_settings": "• Bis zu 18 unabhängig einstellbare Ebenen",
    "tutorial.animated_gif_playback": "• Animierte GIFs abspielen",
    "tutorial.per_pose_texture_switching": "• Texturwechsel je nach Pose",
    "tutorial.hide_body_parts_clothing": "• Körperteile und Kleidung ausblenden",
    "tutorial.domain_whitelist_security": "• Sicherheit durch Domain-Vertrauensliste",
    "tutorial.click_next_to_continue": "Mit „Weiter“ fortfahren.",
    "tutorial.layers_global_settings": "Ebenen und globale Einstellungen",
    "tutorial.each_layer_has_global_settings_as_defaults": "Jede Ebene nutzt globale Standardwerte:",
    "tutorial.texture_url_the_image_url": "• Textur-URL: Bildadresse",
    "tutorial.x_y_offset_image_position": "• X/Y-Versatz: Bildposition",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• X/Y-Skalierung: Breite und Höhe",
    "tutorial.rotation_360_to_360_degrees": "• Drehung: -360 bis 360 Grad",
    "tutorial.opacity_0_100": "• Deckkraft: 0–100 %",
    "tutorial.mirror_flip_h_v": "• Spiegeln: horizontal / vertikal",
    "tutorial.without_per_pose_settings_just_adjust_globals": "Ohne eigene Posenwerte genügen globale Einstellungen.",
    "tutorial.per_pose_settings": "Einstellungen pro Pose",
    "tutorial.set_different_params_for_specific_poses": "Bestimmten Posen eigene Werte zuweisen.",
    "tutorial.two_toggles_at_the_bottom": "Unten gibt es zwei Schalter:",
    "tutorial.view_toggle": "Schalter „Ansicht“:",
    "tutorial.global_edit_global_no_pose_change": "  Global = globale Werte, ohne Posenwechsel",
    "tutorial.current_edit_preview_current_pose": "  Aktuell = aktuelle Pose bearbeiten und ansehen",
    "tutorial.active_toggle": "Schalter „Aktiv“:",
    "tutorial.on_use_pose_specific_config": "  Ein = eigene Einstellungen dieser Pose",
    "tutorial.off_fall_back_to_global_config": "  Aus = globale Einstellungen verwenden",
    "tutorial.batch_configuration": "Stapelkonfiguration",
    "tutorial.batch_config_for_multiple_poses": "Mehrere Posen gemeinsam einstellen:",
    "tutorial.1_click_batch_config_to_select_poses": "1. „Stapelkonfiguration“ zur Posenauswahl öffnen",
    "tutorial.2_multi_select_orange_selected": "2. Mehrfachauswahl (orange = ausgewählt)",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. „Auswahl bearbeiten“ für gemeinsame Änderungen",
    "tutorial.4_adjust_params_all_combos_sync": "4. Werte ändern – alle Kombinationen werden angepasst",
    "tutorial.5_save_to_apply_to_all_selected": "5. Speichern, um alles Ausgewählte anzupassen",
    "tutorial.useful_same_image_across_poses_etc": "Nützlich für dasselbe Bild in mehreren Posen.",
    "tutorial.hide_parts_that_occlude_your_textures": "Teile ausblenden, die deine Texturen verdecken.",
    "tutorial.8_categories": "8 Kategorien:",
    "tutorial.emoticon_chat_emotes": "• Emoticons: Chat-Emotes",
    "tutorial.cosplay_hair_wings_animal_body": "• Cosplay: Haare, Flügel, Tierkörper",
    "tutorial.face_eyes_eyebrows_mouth": "• Gesicht: Augen, Augenbrauen, Mund",
    "tutorial.head_body_upper_body_lower": "• Kopf / Oberkörper / Unterkörper",
    "tutorial.clothing_clothes_shoes_etc": "• Kleidung: Kleider, Schuhe usw.",
    "tutorial.restraints_all_restraint_items": "• Fesseln: sämtliche Fesselgegenstände",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• Fehlerschutz: Original-Outfit bleibt sichtbar, solange Texturen laden oder fehlschlagen",
    "tutorial.click_the_hide_icon_on_the_list_page": "Das Ausblendsymbol auf der Listenseite anklicken; „Details“ je Kategorie für einzelne Gruppen.",
    "tutorial.security_whitelist": "Sicherheit und Vertrauensliste",
    "tutorial.whitelist_mode_only_trusted_domains_load": "Vertrauenslistenmodus: nur vertraute Domains laden.",
    "tutorial.ways_to_add_trusted_domains": "Vertrauenswürdige Domains hinzufügen:",
    "tutorial.click_trust_in_the_edit_panel": "• Im Editor auf „Vertrauen“ klicken",
    "tutorial.add_manually_in_whitelist_page": "• Manuell auf der Vertrauenslistenseite hinzufügen",
    "tutorial.scan_room_for_all_untrusted": "• „Raum prüfen“ sucht nicht vertraute Domains",
    "tutorial.untrusted_domain_warning": "Warnung bei nicht vertrauter Domain:",
    "tutorial.on_show_warning_image": "  Ein = Warnbild anzeigen",
    "tutorial.off_skip_silently": "  Aus = ohne Hinweis überspringen",
    "tutorial.adjust_in_extension_settings": "In den Erweiterungseinstellungen anpassen.",
    "tutorial.image_loading_proxy": "Textur-Ladeproxy",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "Bei ungültigen CORS-Headern des Bildhosts lädt das Bild nicht als Textur.",
    "tutorial.enable_the_proxy_in_image_controls": "Einstellungen → Bildsteuerung → Textur-Ladeproxy: Vorlage eintragen zum Aktivieren.",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "{url} wird durch die URL-kodierte Bildadresse ersetzt.",
    "tutorial.always_proxy_is_the_default": "Immer über Proxy (Standard): alle Texturen über den Proxy, kein direkter Fallback.",
    "tutorial.fallback_mode_tries_direct_first": "Nur nach Fehler: zuerst direkt, danach über den Proxy.",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "Der Proxy verbirgt deine IP und Browserdaten vor dem Bildhost.",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "Der Proxy muss Access-Control-Allow-Origin liefern, sonst schlägt das Laden fehl.",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "Leer lassen zum Deaktivieren; eigene Assets laden immer direkt.",
    "tutorial.import_export": "Import / Export",
    "tutorial.three_buttons_at_the_bottom": "Unten gibt es drei Schaltflächen:",
    "tutorial.export_copy_configs_to_clipboard": "• Export: Einstellungen in die Zwischenablage kopieren",
    "tutorial.import_replace_replace_all": "• Import (Ersetzen): alles ersetzen",
    "tutorial.import_append_add_after_current": "• Import (Anhängen): nach vorhandenen Ebenen ergänzen",
    "tutorial.config_includes_all_params_url_offset": "Enthalten sind alle Werte (URL, Versatz,",
    "tutorial.scale_rotation_opacity_mirror_etc": "Skalierung, Drehung, Deckkraft, Spiegelung usw.).",
    "tutorial.replace_includes_hide_settings_and_priorities": "Ersetzen umfasst Ausblendungen und Prioritäten.",
    "tutorial.append_checks_the_18_layer_limit": "Anhängen prüft das Limit von 18 Ebenen.",
    "tutorial.page": "Seite {0}/{1}",
    "tutorial.close_tutorial": "Anleitung schließen",
    "tutorial.prev": "Zurück",
    "tutorial.got_it": "Verstanden",
    "tutorial.next": "Weiter",
    "gifPlayer.animated_image": "animiertes Bild",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "GIF/APNG/WebP konnte nicht gelesen werden (Host ohne CORS oder beschädigte Datei): {0}",
    "gifPlayer.texture_download_timeout": "Texturdownload-Zeitlimit überschritten (nicht innerhalb von {0}s in einem Download-Slot fertig): {1}",
    "utils.static_image": "statisches Bild",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "Bild konnte nicht geladen werden (Host vermutlich ohne CORS-/Access-Control-Allow-Origin-Header): {0}",
    "editPanel.help_line_1": "Nach dem Aktivieren",
    "editPanel.help_line_2": "in der Vorschau ziehen,",
    "editPanel.help_line_3": "um die Bildgröße zu ändern",
    "editPanel.help_line_4": "X/Y-Skalierung",
    "editPanel.help_line_5": "proportional verknüpfen",
    "editPanel.help_line_6": "In der Vorschau gedrückt halten und ziehen,",
    "editPanel.help_line_7": "um die gewählte Textur zu verschieben",
    "editPanel.help_line_8": "Zum Beenden loslassen",
    "editPanel.help_line_9": "Skalierung/Drehung über die Felder einstellen",
    "settings.help_line_1": "Folgende Domain wird zur Vertrauensliste hinzugefügt: {0}",
    "settings.help_line_2": "Danach dürfen Textur-URLs dieser Domain geladen werden",
    "settings.help_line_3": "Bitte folgende Risiken beachten:",
    "settings.help_line_4": "1. Stelle sicher, dass du dem Domainanbieter vertraust",
    "settings.help_line_5": "2. Alle URLs dieser Domain können geladen werden",
    "settings.help_line_6": "3. Bösartige Domains können deine IP-Adresse verfolgen",
    "settings.help_line_7": "4. Bösartige Domains können private Daten offenlegen",
    "settings.help_line_8": "Diese Domain zur Vertrauensliste hinzufügen?",
    "settings.help_line_9": "Der unbeschränkte Modus lädt Texturen von jeder HTTPS-Adresse",
    "settings.help_line_10": "Bitte folgende Risiken beachten:",
    "settings.help_line_11": "1. Andere Spieler können bösartige Textur-URLs angeben",
    "settings.help_line_12": "2. Diese URLs können deine IP-Adresse verfolgen",
    "settings.help_line_13": "3. Bösartige URLs können private Daten offenlegen",
    "settings.help_line_14": "4. Dritte können deine echte IP-Adresse speichern",
    "settings.help_line_15": "Wir empfehlen dringend den Vertrauenslistenmodus",
    "settings.help_line_16": "Unbeschränkten Modus wirklich aktivieren?",
    "listView.help_line_1": "Folgende Domain wird zur Vertrauensliste hinzugefügt: {0}",
    "listView.help_line_2": "Danach dürfen Textur-URLs dieser Domain geladen werden",
    "listView.help_line_3": "Bitte folgende Risiken beachten:",
    "listView.help_line_4": "1. Stelle sicher, dass du dem Domainanbieter vertraust",
    "listView.help_line_5": "2. Alle URLs dieser Domain können geladen werden",
    "listView.help_line_6": "3. Bösartige Domains können deine IP-Adresse verfolgen",
    "listView.help_line_7": "4. Bösartige Domains können private Daten offenlegen",
    "listView.help_line_8": "Diese Domain zur Vertrauensliste hinzufügen?",
    "validation.invalid_type": "Ungültiger Konfigurationstyp",
    "validation.invalid_format": "Ungültiges Konfigurationsformat",
    "asset.custom_texture": "Eigene Textur",
    "textureListDom.add_hint": "Klicken, um diesem Platz eine Textur hinzuzufügen",
    "textureListDom.delete_hint": "Auf Löschen klicken, um diese Ebene zu entfernen",
    "importExport.mode_append": "Anhängen",
    "importExport.mode_replace": "Ersetzen",
    "refreshWidget.title": "Texturen aktualisieren",
    "refreshWidget.button_title": "Texturen aktualisieren",
    "refreshWidget.retry_all": "Fehler erneut laden",
    "refreshWidget.close": "Schließen",
    "refreshWidget.hide": "Ausblenden",
    "refreshWidget.hide_hint": "Widget ausgeblendet. Unter Einstellungen → Anzeigeverwaltung wieder einschalten.",
    "refreshWidget.empty": "Keine eigenen Texturen in diesem Raum",
    "refreshWidget.summary": "{0} Texturen · {1} werden geladen · {2} fehlgeschlagen",
    "refreshWidget.ready": "Geladen",
    "refreshWidget.loading": "Wird geladen",
    "refreshWidget.failed": "Fehlgeschlagen",
    "refreshWidget.hidden": "Ausgeblendet",
    "refreshWidget.blocked": "Blockiert",
    "refreshWidget.untrusted": "Domain nicht vertrauenswürdig",
    "refreshWidget.disabled": "Laden deaktiviert",
    "refreshWidget.layer": "Ebene {0}",
    "refreshWidget.usage": "{0}× verwendet",
    "refreshWidget.retry_one": "Diese Textur neu laden",
    "customTietie.title": "Eigenes Kuscheln",
    "customTietie.create": "Gruppe erstellen!",
    "customTietie.join": "Kuscheln beitreten!",
    "customTietie.join_title": "Kuschel-Gruppen im Raum",
    "customTietie.no_groups": "Noch keine beitretbare Kuschel-Gruppe",
    "customTietie.hint_root": "Item anlegen, dann Gruppe erstellen oder beitreten. Ablegen = verlassen.",
    "customTietie.hint_group": "Klicke auf ein Mitglied, um Position und Reihenfolge anzupassen",
    "customTietie.leader": "Leiter",
    "customTietie.leader_tag": "(Leiter)",
    "customTietie.escort": "Führen",
    "customTietie.escort_active": "Führt",
    "customTietie.escort_none": "Nicht festgelegt",
    "customTietie.escort_set": "{0} führt jetzt",
    "customTietie.escort_clear": "Führung aufgehoben",
    "customTietie.me_tag": "(ich)",
    "customTietie.leave": "Gruppe verlassen",
    "customTietie.back": "Zurück",
    "customTietie.default_group_name": "Kuschel-Gruppe",
    "customTietie.announce_create": "{0} hat eine Kuschel-Gruppe erstellt",
    "customTietie.announce_join": "{0} ist einer Kuschel-Gruppe beigetreten",
    "customTietie.announce_leave": "{0} hat eine Kuschel-Gruppe verlassen",
    "customTietie.err_full": "Diese Gruppe ist voll ({0})",
    "customTietie.err_gone": "Diese Gruppe existiert nicht mehr",
    "customTietie.hint_edit": "Ziehen/Scrollen = anpassen; Sync nach Bestätigung",
    "customTietie.scale": "Skalierung",
    "customTietie.order": "Reihenfolge",
    "customTietie.pivot": "Bezugspunkt",
    "customTietie.pivot_feet": "Füße",
    "customTietie.pivot_chest": "Brust",
    "customTietie.pivot_head": "Kopf",
    "customTietie.mirror": "Spiegeln",
    "customTietie.rotation": "Drehung",
    "customTietie.back_list": "Bestätigen & zurück",
    "customTietie.reset_position": "Position zurücksetzen",
    "customTietie.pull": "Hereinziehen",
    "customTietie.pull_title": "Nicht gruppierte Kuschel-Items",
    "customTietie.pull_empty": "Niemand zum Hereinziehen (Item zuerst anlegen)",
    "customTietie.announce_pull": "{0} hat {1} in die Kuschel-Gruppe gezogen",
    "customTietie.manage": "Verwalten",
    "customTietie.manage_title": "Mitgliederverwaltung",
    "customTietie.manage_hint": "Mitglieder außerhalb des Raums können entfernt werden",
    "customTietie.absent": "Nicht im Raum",
    "customTietie.kick": "Entfernen",
    "customTietie.manage_empty": "Keine Mitglieder außerhalb des Raums",
    "customTietie.err_present": "Dieses Mitglied ist noch im Raum",
    "customTietie.announce_kick": "{0} hat {1} aus der Kuschel-Gruppe entfernt",
    "settings.player_load_scope": "Textur-Ladeumfang",
    "settings.player_load_scope_help": "Texturen nach Beziehungsstufe laden: Keine < Ich < Besitzer < Liebhaber < Whitelist < Freunde < Alle; jede Stufe schließt alle vorherigen ein, und Texturen von Spielern außerhalb des Umfangs gelangen nie in die Download-Warteschlange.",
    "settings.player_load_scope_none": "Keine",
    "settings.player_load_scope_self": "Ich",
    "settings.player_load_scope_owner": "Besitzer",
    "settings.player_load_scope_lover": "Liebhaber",
    "settings.player_load_scope_whitelist": "Whitelist",
    "settings.player_load_scope_friends": "Freunde",
    "settings.player_load_scope_all": "Alle",
    "refreshWidget.player_scope": "Ladeumfang",
    "refreshWidget.skipped": "Außerhalb des Umfangs (nicht geladen)"
};

var FR = {
    "settings.credits": "Développeurs",
    "settings.about": "À propos",
    "settings.about_tagline": "Textures personnalisées et poses de groupe pour Bondage Club",
    "settings.contact": "Contact",
    "settings.contact_help": "Rapports de bugs, suggestions et notes de version.",
    "settings.join_discord": "Rejoindre le serveur",
    "editPanel.free_transform": "Transformation libre",
    "settings.custom_texture_count": "Textures personnalisées",
    "settings.custom_texture_count_value": "{0} objets",
    "settings.custom_texture_count_help": "Nombre actuel d’objets à texture personnalisée ; BC dispose de 200 emplacements de création partagés avec tous les objets créés",
    "settings.main_controls": "Commandes principales",
    "settings.display_management": "Gestion de l’affichage",
    "settings.cache_management": "Gestion des sauvegardes",
    "settings.plugin_enabled": "Activer le plugin",
    "settings.plugin_help": "Interrupteur principal du plugin. Le désactiver arrête le chargement des textures et empêche les autres de t’en appliquer.",
    "settings.sync_game_fps": "Suivre la fréquence du jeu",
    "settings.backup_export": "Exporter la sauvegarde",
    "settings.backup_import": "Importer la sauvegarde",
    "settings.backup_help": "Sauvegarde les textures et créations sans les fichiers image. L’import restaure les données manquantes et conserve les emplacements occupés.",
    "settings.backup_imported": "Sauvegarde importée ; les emplacements occupés conservent leurs données.",
    "settings.backup_failed": "Échec de la sauvegarde. Vérifie le format du fichier.",
    "settings.images_disabled": "Le chargement des images est désactivé dans les paramètres du plugin.",
    "settings.images_enabled": "Charger les textures",
    "settings.images_help": "Affiche les textures partagées, sauf celles de domaines non fiables ou de joueurs bloqués.",
    "settings.refresh_widget_enabled": "Widget d'actualisation des textures",
    "settings.refresh_widget_help": "Affiche le widget d'actualisation des textures dans le salon ; réactivez-le ici après l'avoir masqué",
    "settings.tietie_halo": "Halo de survol des câlins",
    "settings.tietie_halo_help": "Fait briller l'endroit où le personnage est réellement dessiné quand le pointeur le sélectionnerait",
    "settings.tietie_body_click": "Cliquer sur le corps du câlin",
    "settings.tietie_body_click_help": "Cliquez sur le corps dessiné d'un personnage en câlin pour le sélectionner ; la zone de clic d'origine reste active",
    "settings.tietie_global_highlight": "Appliquer la surbrillance globalement",
    "settings.tietie_global_highlight_help": "Afficher l'aura et autoriser le clic sur le corps de tout personnage déplacé par d'autres mods, pas seulement les groupes Cuddle de ce plugin ; désactivé = seulement ce plugin",
    "settings.tietie_halo_style": "Style d'aura Cuddle",
    "settings.tietie_halo_style_help": "Couleur, épaisseur du bord, flou lumineux et opacité ; l'aperçu se met à jour en direct",
    "settings.tietie_halo_style_open": "Personnaliser le style",
    "settings.tietie_halo_color": "Couleur",
    "settings.tietie_halo_width": "Épaisseur du bord",
    "settings.tietie_halo_blur": "Flou lumineux",
    "settings.tietie_halo_alpha": "Opacité",
    "settings.tietie_halo_reset": "Réinitialiser",
    "settings.tietie_halo_preview": "L'aperçu utilise l'apparence actuelle de votre personnage",
    "settings.tietie_section": "Paramètres Cuddle",
    "settings.image_options": "Options des images",
    "settings.capacity": "Capacité",
    "settings.block_images": "Masquer les textures de ce joueur",
    "settings.unblock_images": "Afficher les textures de ce joueur",
    "constants.arm_pose": "Pose des bras",
    "constants.leg_pose": "Pose des jambes",
    "constants.full_body_pose": "Pose du corps",
    "constants.arms_down": "Bras baissés",
    "constants.yoked": "Bras levés sur les côtés",
    "constants.over_the_head": "Bras au-dessus de la tête",
    "constants.box_tie": "Bras attachés dans le dos",
    "constants.elbow_touch": "Coudes joints",
    "constants.back_cuffs": "Menottes dans le dos",
    "constants.standing": "Debout",
    "constants.legs_closed": "Jambes serrées",
    "constants.kneel": "À genoux",
    "constants.kneeling_spread": "À genoux, jambes écartées",
    "constants.spread": "Jambes écartées",
    "constants.hogtied": "Poignets reliés aux chevilles dans le dos",
    "constants.all_fours": "À quatre pattes",
    "constants.emoticon": "Émoticônes",
    "constants.cosplay": "Cosplay",
    "constants.face": "Visage",
    "constants.head": "Tête",
    "constants.body_upper": "Haut du corps",
    "constants.body_lower": "Bas du corps",
    "constants.clothing": "Vêtements",
    "constants.restraints": "Entraves",
    "constants.x_offset": "Décalage X",
    "constants.y_offset": "Décalage Y",
    "constants.scale_x": "Échelle X %",
    "constants.scale_y": "Échelle Y %",
    "constants.rotation": "Rotation",
    "constants.opacity": "Opacité %",
    "constants.layer_priority": "Priorité du calque",
    "customTexture.locked": "Verrouillé",
    "customTexture.go_to_settings": "Ouvrir les paramètres",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "Cet objet est verrouillé. Les joueurs sans autorisation ne peuvent pas modifier sa configuration.",
    "editPanel.view": "Vue",
    "editPanel.pose_view": "Vue de la pose",
    "editPanel.global_view": "Vue globale",
    "editPanel.switch_view_global_or_current_pose": "Changer de vue : globale ou pose actuelle",
    "editPanel.active": "Actif",
    "editPanel.unique": "Spécifique",
    "editPanel.global": "Global",
    "editPanel.switch_config_source_for_current_pose": "Changer la source des réglages de la pose actuelle",
    "editPanel.batch": "Réglage groupé",
    "editPanel.open_pose_selection_page_for_batch_configuration": "Ouvrir les poses à configurer ensemble",
    "editPanel.switch_pose": "Changer de pose",
    "editPanel.select_poses_for_batch_configuration": "Choisir les poses à configurer ensemble",
    "editPanel.edit_selected": "Modifier la sélection",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "Appliquer les mêmes réglages aux combinaisons choisies ; sélectionner le haut et le bas du corps",
    "editPanel.confirm": "Confirmer",
    "editPanel.back_to_edit_panel": "Retour à l’éditeur",
    "editPanel.need_to_select_both_upper_and_lower_poses": "Sélectionner les poses du haut et du bas du corps",
    "editPanel.previous_combo": "Combinaison précédente",
    "editPanel.next_combo": "Combinaison suivante",
    "editPanel.save_back": "Enregistrer et revenir",
    "editPanel.save_config_and_return_to_pose_selection": "Enregistrer les réglages et revenir aux poses",
    "editPanel.drag": "Glisser",
    "editPanel.lock": "Garder les proportions",
    "editPanel.mirror": "Miroir",
    "editPanel.h_flip": "Horizontal",
    "editPanel.flip_the_image_horizontally": "Retourner l’image horizontalement",
    "editPanel.v_flip": "Vertical",
    "editPanel.flip_the_image_vertically": "Retourner l’image verticalement",
    "editPanel.move": "Déplacer",
    "editPanel.batch_edit": "Modification groupée",
    "editPanel.edit_layer": "Modifier le calque {0}",
    "editPanel.auto_previews_on_change_press_to_return": "Aperçu automatique ; appuyer sur ✓ pour revenir",
    "editPanel.image": "Image",
    "editPanel.remove_background": "Suppression du fond",
    "editPanel.remove_background_help": "Supprime le fond uni relié aux bords des images statiques (tolérance/adoucissement dans les paramètres)",
    "editPanel.remove_background_animated_unsupported": "Les images animées ne prennent pas encore en charge la suppression du fond ; l'animation d'origine est affichée",
    "editPanel.trust": "Autoriser",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "Ajouter le domaine de cette image à la liste autorisée",
    "editPanel.save_this_layer_back_to_list": "Enregistrer ce calque et revenir à la liste",
    "editPanel.delete_this_layer": "Supprimer ce calque",
    "importExport.copied_to_clipboard_layers": "✔ Copié dans le presse-papiers : {0} calques",
    "importExport.clipboard_copy_failed_downloading_instead": "Échec de la copie, téléchargement à la place : {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ Presse-papiers indisponible, fichier de configuration téléchargé",
    "importExport.texture_limit_exceeded": "Limite de textures dépassée",
    "importExport.import_ok_layers": "✔ Import ({0}) réussi : {1} calques",
    "importExport.import_failed": "Échec de l’import : {0}",
    "importExport.import_failed_2": "✘ Échec de l’import : {0}",
    "importExport.cannot_read_clipboard": "Impossible de lire le presse-papiers : {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ Presse-papiers illisible. Vérifie que la configuration JSON est copiée.",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} a modifié sa propre texture personnalisée",
    "itemEditBeacon.edited_s_custom_texture": "{0} a modifié la texture personnalisée de {1}",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} a modifié la position de son câlin",
    "itemEditBeacon.adjusted_s_tietie": "{0} a modifié la position du câlin de {1}",
    "listView.confirm_trusted_domain": "⚠ Confirmer le domaine fiable ⚠",
    "listView.add": "Ajouter",
    "listView.add_to_whitelist": "Ajouter {0} à la liste autorisée",
    "listView.cancel": "Annuler",
    "listView.discard_and_go_back": "Annuler et revenir",
    "listView.trusted_domain_added": "✔ Domaine fiable ajouté : {0}",
    "listView.hide_settings": "Masquage",
    "listView.choose_which_part_categories_to_hide": "Choisir les catégories à masquer",
    "listView.parts": "{0} parties",
    "listView.this_category_covers_groups": "Cette catégorie comprend {0} groupes",
    "listView.hidden": "Masqué",
    "listView.shown": "Affiché",
    "listView.toggle_hiding": "Afficher/masquer « {0} »",
    "listView.confirm_back_to_list": "Confirmer et revenir à la liste",
    "listView.hide_guard": "Protection des textures",
    "listView.hide_guard_help": "La tenue d'origine reste visible si une texture charge, échoue ou n'est pas fiable",
    "listView.detailed_adjustment": "Détails",
    "listView.detailed_adjustment_help": "Ajuster chaque groupe de parties",
    "listView.detailed_hide": "Détails",
    "listView.detailed_hide_hint": "Basculez les groupes ; confirmer synchronise une fois, retour annule",
    "listView.partial": "Partiel",
    "listView.confirm_and_sync": "Confirmer",
    "listView.back_and_discard": "Retour et annuler",
    "listView.equipped_item": "Équipé : {0}",
    "listView.none": "Aucun",
    "listView.clear_category_overrides": "Effacer les exceptions de la catégorie",
    "listView.texture_manager": "Gestion des textures",
    "listView.slots_used": "{0}/{1} emplacements utilisés",
    "listView.hide_settings_hide_body_parts_clothing": "Masquage : parties du corps ou vêtements",
    "listView.tutorial": "Tutoriel",
    "listView.finish_deleting": "Terminer la suppression",
    "listView.delete_mode_click_a_slot_s_delete_button": "Mode suppression : cliquer sur Supprimer dans un emplacement",
    "listView.next_page": "Page suivante",
    "listView.confirm_exit_save_and_close": "Confirmer et quitter (enregistrer)",
    "listView.export": "Exporter",
    "listView.copy_current_config_to_clipboard": "Copier la configuration actuelle dans le presse-papiers",
    "listView.import_replace": "Importer (remplacer)",
    "listView.replace_all_layers_with_clipboard_config": "Remplacer tous les calques par la configuration du presse-papiers",
    "listView.import_append": "Importer (ajouter)",
    "listView.append_clipboard_config_after_current_layers": "Ajouter la configuration du presse-papiers après les calques actuels",
    "listView.texture_limit_reached_max": "✘ Limite de textures atteinte (max. {0})",
    "listView.enter_layer_alias_leave_empty_to_clear": "Saisir un alias de calque (laisser vide pour effacer) :",
    "settings.whitelist": "Liste autorisée",
    "settings.unrestricted": "Sans restriction",
    "settings.custom_texture_security_settings": "Textures personnalisées – Sécurité",
    "settings.current_mode": "Mode actuel : ",
    "settings.load_mode_settings": "Mode de chargement",
    "settings.choose_whitelist_or_unrestricted_mode": "Choisir la liste autorisée ou le mode sans restriction",
    "settings.domain_whitelist": "Liste des domaines autorisés",
    "settings.domains": "{0} domaines",
    "settings.add_or_remove_trusted_domains": "Ajouter ou retirer des domaines fiables",
    "settings.untrusted_domain_warning": "Alerte de domaine non fiable",
    "settings.on": "Activé",
    "settings.off": "Désactivé",
    "settings.enable_animated_images": "Activer les images animées",
    "settings.gif_frame_rate": "Fréquence des GIF",
    "settings.sync_fps": "Fréquence du jeu : {0}",
    "settings.background_removal": "Suppression du fond",
    "settings.background_removal_help": "Supprime le fond uni relié aux bords des textures statiques ; une tolérance plus élevée supprime davantage, le lissage adoucit les bords",
    "settings.background_removal_tolerance": "Tolérance du fond",
    "settings.background_removal_feather": "Adoucissement du fond",
    "settings.image_limits": "Limites des images",
    "settings.image_limits_help": "Vérifier la taille au chargement ; annuler si la limite est dépassée (désactivé par défaut)",
    "settings.cors_proxy": "Proxy de chargement des textures",
    "settings.cors_proxy_help": "Remplissez un modèle de proxy pour l’activer. {url} est remplacé par l’adresse encodée de l’image, {url_raw} est inséré tel quel. Laisser vide pour désactiver ; la stratégie de chargement se règle en dessous.",
    "settings.cors_proxy_invalid": "Modèle de proxy invalide : doit contenir {url} (ou {url_raw}) et commencer par https://.",
    "settings.proxy_mode": "Stratégie de proxy",
    "settings.proxy_mode_always": "Toujours via le proxy",
    "settings.proxy_mode_fallback": "Seulement après échec",
    "settings.proxy_mode_help": "Toujours via le proxy : toutes les textures passent par le proxy ; si le proxy échoue, la texture échoue (aucun repli direct). Seulement après échec : direct d’abord, puis le proxy en cas d’échec. Les deux options sont inactives sans adresse de proxy.",
    "settings.image_limits_enabled": "Vérifier la taille des images",
    "settings.image_limit_max_file_size": "Taille maximale du fichier",
    "settings.image_limit_max_frame_pixels": "Pixels maximaux par image",
    "settings.image_limit_max_animation_pixels": "Pixels maximaux par animation",
    "settings.image_limit_max_animation_frames": "Nombre maximal d’images d’animation",
    "settings.image_limit_timeout": "Délai de chargement",
    "settings.image_limit_mb": "Mo",
    "settings.image_limit_mpx": "Mpx",
    "settings.image_limit_seconds": "s",
    "settings.download_concurrency": "Téléchargements de textures simultanés",
    "settings.download_concurrency_unit": "emplacements",
    "settings.download_concurrency_help": "Nombre maximal de textures téléchargées en même temps (4 par défaut, plage 1–16). Les requêtes supplémentaires patientent dans une file et démarrent dès qu’un emplacement se libère.",
    "settings.blocked_players": "Joueurs bloqués",
    "settings.players": "{0} joueurs",
    "settings.block_textures_from_or_configured_by_specific_players": "Bloquer les textures fournies ou configurées par certains joueurs",
    "settings.select_load_mode": "Choisir le mode de chargement",
    "settings.whitelist_mode": "Mode liste autorisée",
    "settings.current": "Actuel",
    "settings.only_load_textures_from_trusted_domains_recommended": "Charger uniquement les textures de domaines fiables (recommandé)",
    "settings.unrestricted_mode": "Mode sans restriction",
    "settings.load_any_https_texture_url_privacy_risk": "Charger toute URL de texture HTTPS (risque pour la vie privée)",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "Le mode sans restriction charge toutes les textures HTTPS, y compris d’éventuels contenus inappropriés.",
    "settings.only_texture_urls_from_these_domains_will_load": "Seules les URL de textures de ces domaines seront chargées",
    "settings.domain": "Domaine",
    "settings.action": "Action",
    "settings.no_domains_add_one": "(Aucun domaine ; ajoute-en un)",
    "settings.delete": "Supprimer",
    "settings.add_domain": "Ajouter un domaine :",
    "settings.example_com": "example.com",
    "settings.add": "Ajouter",
    "settings.add_defaults": "Ajouter les domaines par défaut",
    "settings.scan_room": "Analyser la salle",
    "settings.clear_all": "Tout effacer",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "Les textures fournies ou configurées par les joueurs bloqués seront masquées",
    "settings.id": "ID",
    "settings.nickname": "Pseudo",
    "settings.no_blocked_players": "(Aucun joueur bloqué)",
    "settings.unblock": "Débloquer",
    "settings.add_block": "Bloquer",
    "settings.enter_membernumber": "Saisir le numéro de membre",
    "settings.from_room": "Depuis la salle >>>",
    "settings.room_untrusted_domain_scan": "Domaines non fiables de la salle",
    "settings.this_feature_is_only_available_in_whitelist_mode": "Disponible uniquement en mode liste autorisée",
    "settings.please_switch_to_whitelist_mode_first": "Passe d’abord en mode liste autorisée",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "Domaines de textures non fiables de tous les joueurs de la salle",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "Hors d’une salle ; seules tes textures ont été analysées",
    "settings.no_untrusted_domains_found": "✔ Aucun domaine non fiable trouvé",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "Tous les domaines de textures de la salle sont déjà autorisés",
    "settings.untrusted_domains_found": "{0} domaines non fiables trouvés",
    "settings.player": "Joueur",
    "settings.url": "URL",
    "settings.select_from_room": "Choisir dans la salle",
    "settings.blocked": "Bloqué",
    "settings.block": "Bloquer",
    "settings.privacy_security_warning": "⚠ Avertissement de confidentialité et de sécurité ⚠",
    "settings.enable": "Activer",
    "settings.custom_texture_settings": "Paramètres des objets personnalisés",
    "settings.back": "Retour",
    "settings.exit": "Quitter",
    "textureListDom.edit": "Modifier",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "Image indisponible (réseau, CORS ou limite de taille)",
    "textureListDom.image_not_trusted_or_player_blocked": "Image non fiable ou joueur bloqué",
    "textureListDom.loading_image": "Chargement de l’image…",
    "textureListDom.no_image_set": "Aucune image définie",
    "textureListDom.slot": "Emplacement {0} :",
    "textureListDom.empty": "(vide)",
    "textureListDom.empty_slot": "(emplacement vide)",
    "textureListDom.click_to_edit_alias": "Cliquer pour modifier l’alias",
    "textureListDom.slot_2": "Emplacement",
    "tutorial.what_is_custom_texture": "Qu’est-ce qu’une texture personnalisée ?",
    "tutorial.overlay_custom_images_on_your_character": "Superpose tes images sur ton personnage.",
    "tutorial.core_features": "Fonctions principales :",
    "tutorial.up_to_18_layers_with_independent_settings": "• Jusqu’à 18 calques réglables séparément",
    "tutorial.animated_gif_playback": "• Lecture de GIF animés",
    "tutorial.per_pose_texture_switching": "• Textures différentes selon la pose",
    "tutorial.hide_body_parts_clothing": "• Masquage du corps et des vêtements",
    "tutorial.domain_whitelist_security": "• Sécurité par liste de domaines autorisés",
    "tutorial.click_next_to_continue": "Clique sur « Suivant » pour continuer.",
    "tutorial.layers_global_settings": "Calques et réglages globaux",
    "tutorial.each_layer_has_global_settings_as_defaults": "Chaque calque a des réglages globaux par défaut :",
    "tutorial.texture_url_the_image_url": "• URL de texture : adresse de l’image",
    "tutorial.x_y_offset_image_position": "• Décalage X/Y : position de l’image",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• Échelle X/Y : largeur et hauteur",
    "tutorial.rotation_360_to_360_degrees": "• Rotation : de -360 à 360 degrés",
    "tutorial.opacity_0_100": "• Opacité : 0–100 %",
    "tutorial.mirror_flip_h_v": "• Miroir : horizontal / vertical",
    "tutorial.without_per_pose_settings_just_adjust_globals": "Sans réglages par pose, ajuste les réglages globaux.",
    "tutorial.per_pose_settings": "Réglages par pose",
    "tutorial.set_different_params_for_specific_poses": "Définis des paramètres propres à chaque pose.",
    "tutorial.two_toggles_at_the_bottom": "Deux boutons en bas :",
    "tutorial.view_toggle": "Bouton « Vue » :",
    "tutorial.global_edit_global_no_pose_change": "  Global = réglages globaux, sans changer de pose",
    "tutorial.current_edit_preview_current_pose": "  Actuel = modifier et voir la pose actuelle",
    "tutorial.active_toggle": "Bouton « Actif » :",
    "tutorial.on_use_pose_specific_config": "  Activé = réglages propres à la pose",
    "tutorial.off_fall_back_to_global_config": "  Désactivé = réglages globaux",
    "tutorial.batch_configuration": "Configuration groupée",
    "tutorial.batch_config_for_multiple_poses": "Configurer plusieurs poses ensemble :",
    "tutorial.1_click_batch_config_to_select_poses": "1. Ouvrir « Réglage groupé » pour choisir les poses",
    "tutorial.2_multi_select_orange_selected": "2. Sélection multiple (orange = sélectionné)",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. Cliquer sur « Modifier la sélection »",
    "tutorial.4_adjust_params_all_combos_sync": "4. Ajuster les paramètres pour toutes les combinaisons",
    "tutorial.5_save_to_apply_to_all_selected": "5. Enregistrer pour appliquer à toute la sélection",
    "tutorial.useful_same_image_across_poses_etc": "Utile pour utiliser la même image dans plusieurs poses.",
    "tutorial.hide_parts_that_occlude_your_textures": "Masque les parties qui couvrent tes textures.",
    "tutorial.8_categories": "8 catégories :",
    "tutorial.emoticon_chat_emotes": "• Émoticônes : émotions du chat",
    "tutorial.cosplay_hair_wings_animal_body": "• Cosplay : cheveux, ailes, corps animal",
    "tutorial.face_eyes_eyebrows_mouth": "• Visage : yeux, sourcils, bouche",
    "tutorial.head_body_upper_body_lower": "• Tête / Haut du corps / Bas du corps",
    "tutorial.clothing_clothes_shoes_etc": "• Vêtements : habits, chaussures, etc.",
    "tutorial.restraints_all_restraint_items": "• Entraves : tous les objets de contrainte",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• Protection : garde la tenue d'origine si une texture charge, échoue ou n'est pas fiable",
    "tutorial.click_the_hide_icon_on_the_list_page": "Clique sur l’icône de masquage dans la liste ; « Détails » par catégorie pour les groupes.",
    "tutorial.security_whitelist": "Sécurité et liste autorisée",
    "tutorial.whitelist_mode_only_trusted_domains_load": "Liste autorisée : seuls les domaines fiables sont chargés.",
    "tutorial.ways_to_add_trusted_domains": "Pour ajouter des domaines fiables :",
    "tutorial.click_trust_in_the_edit_panel": "• Cliquer sur « Autoriser » dans l’éditeur",
    "tutorial.add_manually_in_whitelist_page": "• Ajouter manuellement dans la liste autorisée",
    "tutorial.scan_room_for_all_untrusted": "• « Analyser la salle » trouve les domaines non fiables",
    "tutorial.untrusted_domain_warning": "Alerte de domaine non fiable :",
    "tutorial.on_show_warning_image": "  Activé = afficher une image d’avertissement",
    "tutorial.off_skip_silently": "  Désactivé = ignorer sans avertissement",
    "tutorial.adjust_in_extension_settings": "À régler dans les paramètres de l’extension.",
    "tutorial.image_loading_proxy": "Proxy de chargement des textures",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "Si le CORS de l’hébergeur est invalide, l’image ne peut pas servir de texture.",
    "tutorial.enable_the_proxy_in_image_controls": "Réglages → Contrôle des images → Proxy de chargement : remplissez un modèle pour l’activer.",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "{url} est remplacé par l’adresse encodée de l’image.",
    "tutorial.always_proxy_is_the_default": "Toujours via le proxy (défaut) : toutes les textures passent par le proxy, aucun repli direct.",
    "tutorial.fallback_mode_tries_direct_first": "Seulement après échec : direct d’abord, puis le proxy.",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "Le proxy cache votre IP et les infos du navigateur à l’hébergeur.",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "Le proxy doit renvoyer Access-Control-Allow-Origin, sinon le chargement échoue.",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "Vide = désactivé ; les ressources du plugin restent en direct.",
    "tutorial.import_export": "Import / Export",
    "tutorial.three_buttons_at_the_bottom": "Trois boutons en bas :",
    "tutorial.export_copy_configs_to_clipboard": "• Exporter : copier les réglages dans le presse-papiers",
    "tutorial.import_replace_replace_all": "• Importer (remplacer) : tout remplacer",
    "tutorial.import_append_add_after_current": "• Importer (ajouter) : ajouter après les calques actuels",
    "tutorial.config_includes_all_params_url_offset": "La configuration contient tout (URL, décalage,",
    "tutorial.scale_rotation_opacity_mirror_etc": "échelle, rotation, opacité, miroir, etc.).",
    "tutorial.replace_includes_hide_settings_and_priorities": "Le remplacement inclut masquage et priorités.",
    "tutorial.append_checks_the_18_layer_limit": "L’ajout vérifie la limite de 18 calques.",
    "tutorial.page": "Page {0}/{1}",
    "tutorial.close_tutorial": "Fermer le tutoriel",
    "tutorial.prev": "Précédent",
    "tutorial.got_it": "Compris",
    "tutorial.next": "Suivant",
    "gifPlayer.animated_image": "image animée",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "Échec de lecture GIF/APNG/WebP (CORS non pris en charge ou fichier corrompu) : {0}",
    "gifPlayer.texture_download_timeout": "Délai de téléchargement de texture dépassé (pas terminé après {0}s dans un emplacement) : {1}",
    "utils.static_image": "image fixe",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "Échec du chargement de l’image (en-tête CORS / Access-Control-Allow-Origin probablement absent) : {0}",
    "editPanel.help_line_1": "Une fois activé,",
    "editPanel.help_line_2": "glisse sur l’aperçu",
    "editPanel.help_line_3": "pour redimensionner l’image",
    "editPanel.help_line_4": "Verrouille les échelles X/Y",
    "editPanel.help_line_5": "pour garder les proportions",
    "editPanel.help_line_6": "Maintiens et glisse sur l’aperçu",
    "editPanel.help_line_7": "pour déplacer la texture choisie",
    "editPanel.help_line_8": "Relâche pour arrêter le déplacement",
    "editPanel.help_line_9": "Utilise les champs pour l’échelle et la rotation",
    "settings.help_line_1": "Domaine à ajouter à la liste autorisée : {0}",
    "settings.help_line_2": "Les URL de textures de ce domaine seront ensuite autorisées",
    "settings.help_line_3": "Attention aux risques suivants :",
    "settings.help_line_4": "1. Assure-toi de faire confiance au fournisseur du domaine",
    "settings.help_line_5": "2. Toutes les URL de ce domaine pourront être chargées",
    "settings.help_line_6": "3. Un domaine malveillant peut suivre ton adresse IP",
    "settings.help_line_7": "4. Un domaine malveillant peut divulguer des données privées",
    "settings.help_line_8": "Ajouter ce domaine à la liste autorisée ?",
    "settings.help_line_9": "Le mode sans restriction charge les textures de toute adresse HTTPS",
    "settings.help_line_10": "Attention aux risques suivants :",
    "settings.help_line_11": "1. D’autres joueurs peuvent fournir des URL malveillantes",
    "settings.help_line_12": "2. Ces URL peuvent servir à suivre ton adresse IP",
    "settings.help_line_13": "3. Des URL malveillantes peuvent divulguer des données privées",
    "settings.help_line_14": "4. Des tiers peuvent enregistrer ta véritable adresse IP",
    "settings.help_line_15": "Nous recommandons vivement le mode liste autorisée",
    "settings.help_line_16": "Activer le mode sans restriction ?",
    "listView.help_line_1": "Domaine à ajouter à la liste autorisée : {0}",
    "listView.help_line_2": "Les URL de textures de ce domaine seront ensuite autorisées",
    "listView.help_line_3": "Attention aux risques suivants :",
    "listView.help_line_4": "1. Assure-toi de faire confiance au fournisseur du domaine",
    "listView.help_line_5": "2. Toutes les URL de ce domaine pourront être chargées",
    "listView.help_line_6": "3. Un domaine malveillant peut suivre ton adresse IP",
    "listView.help_line_7": "4. Un domaine malveillant peut divulguer des données privées",
    "listView.help_line_8": "Ajouter ce domaine à la liste autorisée ?",
    "validation.invalid_type": "Type de configuration invalide",
    "validation.invalid_format": "Format de configuration invalide",
    "asset.custom_texture": "Texture personnalisée",
    "textureListDom.add_hint": "Cliquer pour ajouter une texture ici",
    "textureListDom.delete_hint": "Cliquer sur Supprimer pour retirer ce calque",
    "importExport.mode_append": "Ajout",
    "importExport.mode_replace": "Remplacement",
    "refreshWidget.title": "Actualiser les textures",
    "refreshWidget.button_title": "Actualiser les textures",
    "refreshWidget.retry_all": "Réessayer les échecs",
    "refreshWidget.close": "Fermer",
    "refreshWidget.hide": "Masquer",
    "refreshWidget.hide_hint": "Widget masqué. Réactivez-le dans Réglages → Gestion de l'affichage.",
    "refreshWidget.empty": "Aucune texture personnalisée dans cette pièce",
    "refreshWidget.summary": "{0} textures · {1} en chargement · {2} en échec",
    "refreshWidget.ready": "Chargée",
    "refreshWidget.loading": "Chargement",
    "refreshWidget.failed": "Échec",
    "refreshWidget.hidden": "Masquée",
    "refreshWidget.blocked": "Bloquée",
    "refreshWidget.untrusted": "Domaine non fiable",
    "refreshWidget.disabled": "Chargement désactivé",
    "refreshWidget.layer": "Calque {0}",
    "refreshWidget.usage": "utilisée {0}×",
    "refreshWidget.retry_one": "Recharger cette texture",
    "customTietie.title": "Câlin personnalisé",
    "customTietie.create": "Créer un groupe !",
    "customTietie.join": "Rejoindre un câlin !",
    "customTietie.join_title": "Groupes de câlin dans la salle",
    "customTietie.no_groups": "Aucun groupe de câlin à rejoindre",
    "customTietie.hint_root": "Portez l'objet, puis créez ou rejoignez un groupe. Le retirer = quitter.",
    "customTietie.hint_group": "Cliquez sur un membre pour régler sa position et son ordre",
    "customTietie.leader": "Chef",
    "customTietie.leader_tag": "(chef)",
    "customTietie.escort": "Mener",
    "customTietie.escort_active": "Mène",
    "customTietie.escort_none": "Non défini",
    "customTietie.escort_set": "{0} mène maintenant",
    "customTietie.escort_clear": "Guide retiré",
    "customTietie.me_tag": "(moi)",
    "customTietie.leave": "Quitter le groupe",
    "customTietie.back": "Retour",
    "customTietie.default_group_name": "Groupe câlin",
    "customTietie.announce_create": "{0} a créé un groupe de câlin",
    "customTietie.announce_join": "{0} a rejoint un groupe de câlin",
    "customTietie.announce_leave": "{0} a quitté un groupe de câlin",
    "customTietie.err_full": "Ce groupe est plein ({0})",
    "customTietie.err_gone": "Ce groupe n'existe plus",
    "customTietie.hint_edit": "Glisser/molette = ajuster ; sync après confirmation",
    "customTietie.scale": "Échelle",
    "customTietie.order": "Ordre",
    "customTietie.pivot": "Point d'ancrage",
    "customTietie.pivot_feet": "Pieds",
    "customTietie.pivot_chest": "Poitrine",
    "customTietie.pivot_head": "Tête",
    "customTietie.mirror": "Miroir",
    "customTietie.rotation": "Rotation",
    "customTietie.back_list": "Confirmer et revenir",
    "customTietie.reset_position": "Réinitialiser la position",
    "customTietie.pull": "Inviter",
    "customTietie.pull_title": "Porteurs non groupés",
    "customTietie.pull_empty": "Personne à inviter (l'objet doit être porté)",
    "customTietie.announce_pull": "{0} a intégré {1} au groupe",
    "customTietie.manage": "Gérer",
    "customTietie.manage_title": "Gestion des membres",
    "customTietie.manage_hint": "Les membres absents de la pièce peuvent être exclus",
    "customTietie.absent": "Absent de la pièce",
    "customTietie.kick": "Exclure",
    "customTietie.manage_empty": "Aucun membre absent",
    "customTietie.err_present": "Ce membre est encore dans la pièce",
    "customTietie.announce_kick": "{0} a exclu {1} du groupe câlin",
    "settings.player_load_scope": "Portée de chargement des textures",
    "settings.player_load_scope_help": "Charger les textures par niveau de relation : Aucun < Moi < Propriétaire < Amoureux < Liste blanche < Amis < Tous ; chaque niveau inclut tous les précédents et les textures des joueurs hors portée n'entrent jamais dans la file de téléchargement.",
    "settings.player_load_scope_none": "Aucun",
    "settings.player_load_scope_self": "Moi",
    "settings.player_load_scope_owner": "Propriétaire",
    "settings.player_load_scope_lover": "Amoureux",
    "settings.player_load_scope_whitelist": "Liste blanche",
    "settings.player_load_scope_friends": "Amis",
    "settings.player_load_scope_all": "Tous",
    "refreshWidget.player_scope": "Portée",
    "refreshWidget.skipped": "Hors portée (non chargé)"
};

var RU = {
    "settings.credits": "Разработчики",
    "settings.about": "О плагине",
    "settings.about_tagline": "Пользовательские текстуры и групповые позы для Bondage Club",
    "settings.contact": "Связаться",
    "settings.contact_help": "Здесь принимают отчёты об ошибках, предложения и новости версий.",
    "settings.join_discord": "Присоединиться",
    "editPanel.free_transform": "Трансформация",
    "settings.custom_texture_count": "Свои текстуры",
    "settings.custom_texture_count_value": "{0} шт.",
    "settings.custom_texture_count_help": "Текущее количество предметов со своими текстурами; в BC 200 слотов изготовления, общих для всех созданных предметов",
    "settings.main_controls": "Основное управление",
    "settings.display_management": "Настройки отображения",
    "settings.cache_management": "Управление копиями",
    "settings.plugin_enabled": "Включить плагин",
    "settings.plugin_help": "Главный переключатель плагина. Отключение останавливает загрузку текстур и запрещает другим применять к вам свои текстуры.",
    "settings.sync_game_fps": "Синхронизация с частотой кадров игры",
    "settings.backup_export": "Экспорт копии",
    "settings.backup_import": "Импорт копии",
    "settings.backup_help": "Сохраняет текстуры и изготовления без файлов изображений. Импорт восстанавливает недостающие данные, не затрагивая занятые ячейки.",
    "settings.backup_imported": "Копия импортирована; данные занятых ячеек сохранены.",
    "settings.backup_failed": "Ошибка резервного копирования. Проверьте формат файла.",
    "settings.images_disabled": "Загрузка изображений отключена в настройках плагина.",
    "settings.images_enabled": "Загружать текстуры",
    "settings.images_help": "Показывает общие текстуры, кроме текстур с недоверенных доменов или от заблокированных игроков.",
    "settings.refresh_widget_enabled": "Виджет обновления текстур",
    "settings.refresh_widget_help": "Показывает виджет обновления текстур в комнате; после скрытия включите его здесь",
    "settings.tietie_halo": "Ореол при наведении (обнимашки)",
    "settings.tietie_halo_help": "Подсвечивает место, где персонаж реально нарисован, когда курсор выберет его",
    "settings.tietie_body_click": "Клик по телу в обнимашках",
    "settings.tietie_body_click_help": "Кликайте по нарисованному телу персонажа в обнимашках, чтобы выбрать его; исходная область клика тоже работает",
    "settings.tietie_global_highlight": "Применять подсветку ко всем",
    "settings.tietie_global_highlight_help": "Показывать ауру и разрешать клик по телу для персонажей, смещённых другими модами, а не только для групп Cuddle этого плагина; выкл. = только этот плагин",
    "settings.tietie_halo_style": "Стиль ауры Cuddle",
    "settings.tietie_halo_style_help": "Цвет, толщина края, размытие свечения и прозрачность; предпросмотр обновляется сразу",
    "settings.tietie_halo_style_open": "Настроить стиль",
    "settings.tietie_halo_color": "Цвет",
    "settings.tietie_halo_width": "Толщина края",
    "settings.tietie_halo_blur": "Размытие свечения",
    "settings.tietie_halo_alpha": "Прозрачность",
    "settings.tietie_halo_reset": "Сбросить настройки",
    "settings.tietie_halo_preview": "Предпросмотр использует текущий вид персонажа",
    "settings.tietie_section": "Настройки Cuddle",
    "settings.image_options": "Настройки изображений",
    "settings.capacity": "Объём",
    "settings.block_images": "Скрыть текстуры этого игрока",
    "settings.unblock_images": "Показать текстуры этого игрока",
    "constants.arm_pose": "Поза рук",
    "constants.leg_pose": "Поза ног",
    "constants.full_body_pose": "Поза всего тела",
    "constants.arms_down": "Руки опущены",
    "constants.yoked": "Руки подняты в стороны",
    "constants.over_the_head": "Руки над головой",
    "constants.box_tie": "Руки связаны за спиной",
    "constants.elbow_touch": "Локти вместе",
    "constants.back_cuffs": "Наручники за спиной",
    "constants.standing": "Стоя",
    "constants.legs_closed": "Ноги вместе",
    "constants.kneel": "На коленях",
    "constants.kneeling_spread": "На коленях, ноги разведены",
    "constants.spread": "Ноги разведены",
    "constants.hogtied": "Руки и ноги связаны за спиной",
    "constants.all_fours": "На четвереньках",
    "constants.emoticon": "Эмоции",
    "constants.cosplay": "Косплей",
    "constants.face": "Лицо",
    "constants.head": "Голова",
    "constants.body_upper": "Верх тела",
    "constants.body_lower": "Низ тела",
    "constants.clothing": "Одежда",
    "constants.restraints": "Средства связывания",
    "constants.x_offset": "Смещение X",
    "constants.y_offset": "Смещение Y",
    "constants.scale_x": "Масштаб X %",
    "constants.scale_y": "Масштаб Y %",
    "constants.rotation": "Поворот",
    "constants.opacity": "Непрозрачность %",
    "constants.layer_priority": "Приоритет слоя",
    "customTexture.locked": "Заперто",
    "customTexture.go_to_settings": "Открыть настройки",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "Предмет заперт. Игроки без разрешения не могут менять настройки.",
    "editPanel.view": "Вид",
    "editPanel.pose_view": "Текущая поза",
    "editPanel.global_view": "Общий вид",
    "editPanel.switch_view_global_or_current_pose": "Переключить вид: общий или текущая поза",
    "editPanel.active": "Активно",
    "editPanel.unique": "Отдельно",
    "editPanel.global": "Общие",
    "editPanel.switch_config_source_for_current_pose": "Сменить источник настроек текущей позы",
    "editPanel.batch": "Пакетная настройка",
    "editPanel.open_pose_selection_page_for_batch_configuration": "Открыть выбор поз для пакетной настройки",
    "editPanel.switch_pose": "Сменить позу",
    "editPanel.select_poses_for_batch_configuration": "Выбрать позы для пакетной настройки",
    "editPanel.edit_selected": "Изменить выбранное",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "Общие настройки выбранных комбинаций; выберите позы верха и низа тела",
    "editPanel.confirm": "Подтвердить",
    "editPanel.back_to_edit_panel": "Вернуться к редактору",
    "editPanel.need_to_select_both_upper_and_lower_poses": "Нужно выбрать позы верха и низа тела",
    "editPanel.previous_combo": "Предыдущая комбинация",
    "editPanel.next_combo": "Следующая комбинация",
    "editPanel.save_back": "Сохранить и назад",
    "editPanel.save_config_and_return_to_pose_selection": "Сохранить настройки и вернуться к выбору поз",
    "editPanel.drag": "Перетаскивание",
    "editPanel.lock": "Сохранять пропорции",
    "editPanel.mirror": "Отражение",
    "editPanel.h_flip": "По горизонтали",
    "editPanel.flip_the_image_horizontally": "Отразить изображение по горизонтали",
    "editPanel.v_flip": "По вертикали",
    "editPanel.flip_the_image_vertically": "Отразить изображение по вертикали",
    "editPanel.move": "Переместить",
    "editPanel.batch_edit": "Пакетное редактирование",
    "editPanel.edit_layer": "Редактировать слой {0}",
    "editPanel.auto_previews_on_change_press_to_return": "Автопросмотр изменений; нажмите ✓ для возврата",
    "editPanel.image": "Изображение",
    "editPanel.remove_background": "Удаление фона",
    "editPanel.remove_background_help": "Удаляет связанный с краями однотонный фон статических изображений (допуск/размытие в настройках)",
    "editPanel.remove_background_animated_unsupported": "Анимированные изображения пока не поддерживают удаление фона; показывается исходная анимация",
    "editPanel.trust": "Доверять",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "Добавить домен изображения в список доверенных",
    "editPanel.save_this_layer_back_to_list": "Сохранить слой и вернуться к списку",
    "editPanel.delete_this_layer": "Удалить этот слой",
    "importExport.copied_to_clipboard_layers": "✔ Скопировано в буфер обмена: {0} слоёв",
    "importExport.clipboard_copy_failed_downloading_instead": "Не удалось скопировать, выполняется скачивание: {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ Буфер обмена недоступен, файл настроек скачан",
    "importExport.texture_limit_exceeded": "Превышен лимит текстур",
    "importExport.import_ok_layers": "✔ Импорт ({0}) завершён: {1} слоёв",
    "importExport.import_failed": "Ошибка импорта: {0}",
    "importExport.import_failed_2": "✘ Ошибка импорта: {0}",
    "importExport.cannot_read_clipboard": "Не удалось прочитать буфер обмена: {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ Буфер обмена недоступен. Убедитесь, что JSON настроек скопирован.",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} изменил(а) свою текстуру",
    "itemEditBeacon.edited_s_custom_texture": "{0} изменил(а) текстуру игрока {1}",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} изменил(а) позицию своих обнимашек",
    "itemEditBeacon.adjusted_s_tietie": "{0} изменил(а) позицию обнимашек игрока {1}",
    "listView.confirm_trusted_domain": "⚠ Подтверждение доверенного домена ⚠",
    "listView.add": "Добавить",
    "listView.add_to_whitelist": "Добавить {0} в список доверенных",
    "listView.cancel": "Отмена",
    "listView.discard_and_go_back": "Отменить и вернуться",
    "listView.trusted_domain_added": "✔ Добавлен доверенный домен: {0}",
    "listView.hide_settings": "Настройки скрытия",
    "listView.choose_which_part_categories_to_hide": "Выберите категории для скрытия",
    "listView.parts": "{0} частей",
    "listView.this_category_covers_groups": "Эта категория включает {0} групп",
    "listView.hidden": "Скрыто",
    "listView.shown": "Показано",
    "listView.toggle_hiding": "Показать/скрыть «{0}»",
    "listView.confirm_back_to_list": "Подтвердить и вернуться к списку",
    "listView.hide_guard": "Защита при ошибке текстуры",
    "listView.hide_guard_help": "Исходная одежда остаётся, пока текстуры загружаются, недоступны или недоверенны",
    "listView.detailed_adjustment": "Детали",
    "listView.detailed_adjustment_help": "Настройка отдельных групп",
    "listView.detailed_hide": "Детали",
    "listView.detailed_hide_hint": "Переключайте группы; подтверждение синхронизирует один раз, назад отменяет",
    "listView.partial": "Часть",
    "listView.confirm_and_sync": "Подтвердить",
    "listView.back_and_discard": "Назад и отменить",
    "listView.equipped_item": "Надето: {0}",
    "listView.none": "Нет",
    "listView.clear_category_overrides": "Сбросить исключения категории",
    "listView.texture_manager": "Управление текстурами",
    "listView.slots_used": "Занято ячеек: {0}/{1}",
    "listView.hide_settings_hide_body_parts_clothing": "Скрыть части тела или одежду",
    "listView.tutorial": "Руководство",
    "listView.finish_deleting": "Завершить удаление",
    "listView.delete_mode_click_a_slot_s_delete_button": "Режим удаления: нажмите кнопку удаления ячейки",
    "listView.next_page": "Следующая страница",
    "listView.confirm_exit_save_and_close": "Подтвердить и выйти (сохранить)",
    "listView.export": "Экспорт",
    "listView.copy_current_config_to_clipboard": "Скопировать текущие настройки в буфер обмена",
    "listView.import_replace": "Импорт (замена)",
    "listView.replace_all_layers_with_clipboard_config": "Заменить все слои настройками из буфера обмена",
    "listView.import_append": "Импорт (добавление)",
    "listView.append_clipboard_config_after_current_layers": "Добавить настройки из буфера обмена после текущих слоёв",
    "listView.texture_limit_reached_max": "✘ Достигнут лимит текстур (макс. {0})",
    "listView.enter_layer_alias_leave_empty_to_clear": "Введите псевдоним слоя (пусто — удалить):",
    "settings.whitelist": "Список доверенных",
    "settings.unrestricted": "Без ограничений",
    "settings.custom_texture_security_settings": "Свои текстуры — безопасность",
    "settings.current_mode": "Текущий режим: ",
    "settings.load_mode_settings": "Режим загрузки",
    "settings.choose_whitelist_or_unrestricted_mode": "Выберите список доверенных или режим без ограничений",
    "settings.domain_whitelist": "Доверенные домены",
    "settings.domains": "{0} доменов",
    "settings.add_or_remove_trusted_domains": "Добавить или удалить доверенные домены",
    "settings.untrusted_domain_warning": "Предупреждение о недоверенном домене",
    "settings.on": "Вкл.",
    "settings.off": "Выкл.",
    "settings.enable_animated_images": "Включить анимацию",
    "settings.gif_frame_rate": "Частота кадров GIF",
    "settings.sync_fps": "Частота кадров игры: {0}",
    "settings.background_removal": "Удаление фона",
    "settings.background_removal_help": "Удаляет связанный с краями однотонный фон статических текстур; выше допуск — больше удаляется, размытие смягчает края",
    "settings.background_removal_tolerance": "Допуск фона",
    "settings.background_removal_feather": "Размытие фона",
    "settings.image_limits": "Ограничения загрузки изображений",
    "settings.image_limits_help": "Проверять размер при загрузке; прерывать при превышении (по умолчанию выключено)",
    "settings.cors_proxy": "Прокси загрузки текстур",
    "settings.cors_proxy_help": "Укажите шаблон прокси, чтобы включить его. {url} заменяется URL-кодированным адресом изображения, {url_raw} вставляется как есть. Оставьте пустым, чтобы отключить; стратегия загрузки настраивается ниже.",
    "settings.cors_proxy_invalid": "Неверный шаблон прокси: должен содержать {url} (или {url_raw}) и начинаться с https://.",
    "settings.proxy_mode": "Стратегия прокси",
    "settings.proxy_mode_always": "Всегда через прокси",
    "settings.proxy_mode_fallback": "Только после ошибки",
    "settings.proxy_mode_help": "Всегда через прокси: все текстуры загружаются через прокси; при сбое прокси загрузка не выполняется (без прямого отката). Только после ошибки: сначала напрямую, при ошибке — через прокси. Без адреса прокси обе опции не действуют.",
    "settings.image_limits_enabled": "Проверять размер изображений",
    "settings.image_limit_max_file_size": "Максимальный размер файла",
    "settings.image_limit_max_frame_pixels": "Максимум пикселей в кадре",
    "settings.image_limit_max_animation_pixels": "Максимум пикселей в анимации",
    "settings.image_limit_max_animation_frames": "Максимум кадров анимации",
    "settings.image_limit_timeout": "Тайм-аут загрузки",
    "settings.image_limit_mb": "МБ",
    "settings.image_limit_mpx": "Мпкс",
    "settings.image_limit_seconds": "с",
    "settings.download_concurrency": "Одновременных загрузок текстур",
    "settings.download_concurrency_unit": "шт.",
    "settings.download_concurrency_help": "Максимум одновременно загружаемых текстур (по умолчанию 4, диапазон 1–16). Остальные запросы ждут в очереди и запускаются, как только освободится место.",
    "settings.blocked_players": "Заблокированные игроки",
    "settings.players": "{0} игроков",
    "settings.block_textures_from_or_configured_by_specific_players": "Блокировать текстуры, предоставленные или настроенные указанными игроками",
    "settings.select_load_mode": "Выбрать режим загрузки",
    "settings.whitelist_mode": "Режим доверенных доменов",
    "settings.current": "Текущий",
    "settings.only_load_textures_from_trusted_domains_recommended": "Загружать текстуры только с доверенных доменов (рекомендуется)",
    "settings.unrestricted_mode": "Режим без ограничений",
    "settings.load_any_https_texture_url_privacy_risk": "Загружать любые HTTPS-текстуры (риск для приватности)",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "В режиме без ограничений загружаются все HTTPS-текстуры, в том числе потенциально нежелательное содержимое.",
    "settings.only_texture_urls_from_these_domains_will_load": "Будут загружаться текстуры только с этих доменов",
    "settings.domain": "Домен",
    "settings.action": "Действие",
    "settings.no_domains_add_one": "(Нет доменов, добавьте домен)",
    "settings.delete": "Удалить",
    "settings.add_domain": "Добавить домен:",
    "settings.example_com": "example.com",
    "settings.add": "Добавить",
    "settings.add_defaults": "Добавить стандартные домены",
    "settings.scan_room": "Сканировать комнату",
    "settings.clear_all": "Очистить всё",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "Текстуры, предоставленные или настроенные заблокированными игроками, будут скрыты",
    "settings.id": "ID",
    "settings.nickname": "Псевдоним",
    "settings.no_blocked_players": "(Нет заблокированных игроков)",
    "settings.unblock": "Разблокировать",
    "settings.add_block": "Заблокировать",
    "settings.enter_membernumber": "Введите номер участника",
    "settings.from_room": "Из комнаты >>>",
    "settings.room_untrusted_domain_scan": "Поиск недоверенных доменов в комнате",
    "settings.this_feature_is_only_available_in_whitelist_mode": "Доступно только в режиме доверенных доменов",
    "settings.please_switch_to_whitelist_mode_first": "Сначала включите режим доверенных доменов",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "Недоверенные домены текстур всех игроков в комнате",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "Вы не в комнате; проверены только ваши текстуры",
    "settings.no_untrusted_domains_found": "✔ Недоверенных доменов не найдено",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "Все домены текстур в комнате уже доверенные",
    "settings.untrusted_domains_found": "Найдено недоверенных доменов: {0}",
    "settings.player": "Игрок",
    "settings.url": "URL",
    "settings.select_from_room": "Выбрать из комнаты",
    "settings.blocked": "Заблокирован",
    "settings.block": "Заблокировать",
    "settings.privacy_security_warning": "⚠ Предупреждение о приватности и безопасности ⚠",
    "settings.enable": "Включить",
    "settings.custom_texture_settings": "Настройки своих предметов",
    "settings.back": "Назад",
    "settings.exit": "Выход",
    "textureListDom.edit": "Изменить",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "Изображение недоступно (сеть, CORS или лимит размера)",
    "textureListDom.image_not_trusted_or_player_blocked": "Изображение недоверенное или игрок заблокирован",
    "textureListDom.loading_image": "Загрузка изображения…",
    "textureListDom.no_image_set": "Изображение не задано",
    "textureListDom.slot": "Ячейка {0}:",
    "textureListDom.empty": "(пусто)",
    "textureListDom.empty_slot": "(пустая ячейка)",
    "textureListDom.click_to_edit_alias": "Нажмите, чтобы изменить псевдоним",
    "textureListDom.slot_2": "Ячейка",
    "tutorial.what_is_custom_texture": "Что такое свои текстуры?",
    "tutorial.overlay_custom_images_on_your_character": "Накладывайте свои изображения на персонажа.",
    "tutorial.core_features": "Основные функции:",
    "tutorial.up_to_18_layers_with_independent_settings": "• До 18 слоёв с отдельными настройками",
    "tutorial.animated_gif_playback": "• Воспроизведение GIF-анимации",
    "tutorial.per_pose_texture_switching": "• Смена текстур для каждой позы",
    "tutorial.hide_body_parts_clothing": "• Скрытие частей тела и одежды",
    "tutorial.domain_whitelist_security": "• Защита списком доверенных доменов",
    "tutorial.click_next_to_continue": "Нажмите «Далее», чтобы продолжить.",
    "tutorial.layers_global_settings": "Слои и общие настройки",
    "tutorial.each_layer_has_global_settings_as_defaults": "Каждый слой использует общие настройки по умолчанию:",
    "tutorial.texture_url_the_image_url": "• URL текстуры: адрес изображения",
    "tutorial.x_y_offset_image_position": "• Смещение X/Y: положение изображения",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• Масштаб X/Y: по горизонтали и вертикали",
    "tutorial.rotation_360_to_360_degrees": "• Поворот: от -360 до 360 градусов",
    "tutorial.opacity_0_100": "• Непрозрачность: 0–100%",
    "tutorial.mirror_flip_h_v": "• Отражение: горизонтальное / вертикальное",
    "tutorial.without_per_pose_settings_just_adjust_globals": "Без отдельных настроек поз достаточно общих.",
    "tutorial.per_pose_settings": "Настройки для каждой позы",
    "tutorial.set_different_params_for_specific_poses": "Задавайте отдельные параметры для нужных поз.",
    "tutorial.two_toggles_at_the_bottom": "Внизу два переключателя:",
    "tutorial.view_toggle": "Переключатель «Вид»:",
    "tutorial.global_edit_global_no_pose_change": "  Общий = общие настройки без смены позы",
    "tutorial.current_edit_preview_current_pose": "  Текущий = редактирование и просмотр текущей позы",
    "tutorial.active_toggle": "Переключатель «Активно»:",
    "tutorial.on_use_pose_specific_config": "  Вкл. = отдельные настройки позы",
    "tutorial.off_fall_back_to_global_config": "  Выкл. = общие настройки",
    "tutorial.batch_configuration": "Пакетная настройка",
    "tutorial.batch_config_for_multiple_poses": "Настройка нескольких поз сразу:",
    "tutorial.1_click_batch_config_to_select_poses": "1. Откройте «Пакетную настройку» и выберите позы",
    "tutorial.2_multi_select_orange_selected": "2. Множественный выбор (оранжевый = выбрано)",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. Нажмите «Изменить выбранное»",
    "tutorial.4_adjust_params_all_combos_sync": "4. Измените параметры для всех комбинаций",
    "tutorial.5_save_to_apply_to_all_selected": "5. Сохраните для применения ко всему выбранному",
    "tutorial.useful_same_image_across_poses_etc": "Удобно для одного изображения в разных позах.",
    "tutorial.hide_parts_that_occlude_your_textures": "Скройте части, закрывающие ваши текстуры.",
    "tutorial.8_categories": "8 категорий:",
    "tutorial.emoticon_chat_emotes": "• Эмоции: значки эмоций в чате",
    "tutorial.cosplay_hair_wings_animal_body": "• Косплей: волосы, крылья, тело животного",
    "tutorial.face_eyes_eyebrows_mouth": "• Лицо: глаза, брови, рот",
    "tutorial.head_body_upper_body_lower": "• Голова / Верх тела / Низ тела",
    "tutorial.clothing_clothes_shoes_etc": "• Одежда: одежда, обувь и т. д.",
    "tutorial.restraints_all_restraint_items": "• Средства связывания: все такие предметы",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• Защита: исходная одежда остаётся, пока текстура загружается или недоступна",
    "tutorial.click_the_hide_icon_on_the_list_page": "Нажмите значок скрытия на странице списка; «Детали» у категории — для отдельных групп.",
    "tutorial.security_whitelist": "Безопасность и доверенные домены",
    "tutorial.whitelist_mode_only_trusted_domains_load": "В этом режиме загружаются только доверенные домены.",
    "tutorial.ways_to_add_trusted_domains": "Способы добавить доверенные домены:",
    "tutorial.click_trust_in_the_edit_panel": "• Нажмите «Доверять» в редакторе",
    "tutorial.add_manually_in_whitelist_page": "• Добавьте вручную в списке доверенных",
    "tutorial.scan_room_for_all_untrusted": "• «Сканировать комнату» находит недоверенные домены",
    "tutorial.untrusted_domain_warning": "Предупреждение о недоверенном домене:",
    "tutorial.on_show_warning_image": "  Вкл. = показывать предупреждающее изображение",
    "tutorial.off_skip_silently": "  Выкл. = пропускать без уведомления",
    "tutorial.adjust_in_extension_settings": "Настраивается в параметрах расширения.",
    "tutorial.image_loading_proxy": "Прокси загрузки текстур",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "Если у хостинга неверные CORS-заголовки, изображение не загрузится как текстура.",
    "tutorial.enable_the_proxy_in_image_controls": "Настройки → Управление изображениями → Прокси загрузки: укажите шаблон.",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "{url} заменяется URL-кодированным адресом изображения.",
    "tutorial.always_proxy_is_the_default": "Всегда через прокси (по умолчанию): без прямого отката.",
    "tutorial.fallback_mode_tries_direct_first": "Только после ошибки: сначала напрямую, затем прокси.",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "Прокси скрывает ваш IP и данные браузера от хостинга.",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "Прокси должен возвращать Access-Control-Allow-Origin, иначе загрузка не пройдёт.",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "Пусто = выключено; ресурсы плагина всегда напрямую.",
    "tutorial.import_export": "Импорт / Экспорт",
    "tutorial.three_buttons_at_the_bottom": "Внизу три кнопки:",
    "tutorial.export_copy_configs_to_clipboard": "• Экспорт: копировать настройки в буфер обмена",
    "tutorial.import_replace_replace_all": "• Импорт (замена): заменить всё",
    "tutorial.import_append_add_after_current": "• Импорт (добавление): добавить после текущих слоёв",
    "tutorial.config_includes_all_params_url_offset": "Настройки содержат все параметры (URL, смещение,",
    "tutorial.scale_rotation_opacity_mirror_etc": "масштаб, поворот, непрозрачность, отражение и т. д.).",
    "tutorial.replace_includes_hide_settings_and_priorities": "Замена включает настройки скрытия и приоритеты.",
    "tutorial.append_checks_the_18_layer_limit": "Добавление проверяет лимит в 18 слоёв.",
    "tutorial.page": "Страница {0}/{1}",
    "tutorial.close_tutorial": "Закрыть руководство",
    "tutorial.prev": "Назад",
    "tutorial.got_it": "Понятно",
    "tutorial.next": "Далее",
    "gifPlayer.animated_image": "анимированное изображение",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "Не удалось разобрать GIF/APNG/WebP (нет поддержки CORS или файл повреждён): {0}",
    "gifPlayer.texture_download_timeout": "Тайм-аут загрузки текстуры (не завершена за {0} с в слоте загрузки): {1}",
    "utils.static_image": "статичное изображение",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "Не удалось загрузить изображение (вероятно, отсутствует заголовок CORS / Access-Control-Allow-Origin): {0}",
    "editPanel.help_line_1": "После включения",
    "editPanel.help_line_2": "тяните в области просмотра,",
    "editPanel.help_line_3": "чтобы менять размер изображения",
    "editPanel.help_line_4": "Связать масштабы X/Y",
    "editPanel.help_line_5": "для сохранения пропорций",
    "editPanel.help_line_6": "Зажмите и тяните в области просмотра,",
    "editPanel.help_line_7": "чтобы перемещать выбранную текстуру",
    "editPanel.help_line_8": "Отпустите, чтобы остановить движение",
    "editPanel.help_line_9": "Масштаб и поворот задаются в полях",
    "settings.help_line_1": "Добавление домена в список доверенных: {0}",
    "settings.help_line_2": "После добавления загрузка текстур с этого домена будет разрешена",
    "settings.help_line_3": "Учтите следующие риски:",
    "settings.help_line_4": "1. Убедитесь, что доверяете владельцу домена",
    "settings.help_line_5": "2. Все URL этого домена будут доступны для загрузки",
    "settings.help_line_6": "3. Вредоносный домен может отслеживать ваш IP-адрес",
    "settings.help_line_7": "4. Вредоносный домен может раскрыть личные данные",
    "settings.help_line_8": "Добавить этот домен в список доверенных?",
    "settings.help_line_9": "Режим без ограничений загружает текстуры с любых HTTPS-адресов",
    "settings.help_line_10": "Учтите следующие риски:",
    "settings.help_line_11": "1. Другие игроки могут указать вредоносные URL текстур",
    "settings.help_line_12": "2. Эти URL могут использоваться для отслеживания вашего IP",
    "settings.help_line_13": "3. Вредоносные URL могут раскрыть личные данные",
    "settings.help_line_14": "4. Третьи лица могут записать ваш настоящий IP-адрес",
    "settings.help_line_15": "Настоятельно рекомендуем режим доверенных доменов",
    "settings.help_line_16": "Включить режим без ограничений?",
    "listView.help_line_1": "Добавление домена в список доверенных: {0}",
    "listView.help_line_2": "После добавления загрузка текстур с этого домена будет разрешена",
    "listView.help_line_3": "Учтите следующие риски:",
    "listView.help_line_4": "1. Убедитесь, что доверяете владельцу домена",
    "listView.help_line_5": "2. Все URL этого домена будут доступны для загрузки",
    "listView.help_line_6": "3. Вредоносный домен может отслеживать ваш IP-адрес",
    "listView.help_line_7": "4. Вредоносный домен может раскрыть личные данные",
    "listView.help_line_8": "Добавить этот домен в список доверенных?",
    "validation.invalid_type": "Неверный тип настроек",
    "validation.invalid_format": "Неверный формат настроек",
    "asset.custom_texture": "Своя текстура",
    "textureListDom.add_hint": "Нажмите, чтобы добавить текстуру в ячейку",
    "textureListDom.delete_hint": "Нажмите «Удалить», чтобы убрать этот слой",
    "importExport.mode_append": "Добавление",
    "importExport.mode_replace": "Замена",
    "refreshWidget.title": "Обновить текстуры",
    "refreshWidget.button_title": "Обновить текстуры",
    "refreshWidget.retry_all": "Повторить ошибки",
    "refreshWidget.close": "Закрыть",
    "refreshWidget.hide": "Скрыть",
    "refreshWidget.hide_hint": "Виджет скрыт. Включите его в Настройки → Настройки отображения.",
    "refreshWidget.empty": "В этой комнате нет пользовательских текстур",
    "refreshWidget.summary": "Текстур: {0} · загружается {1} · ошибок {2}",
    "refreshWidget.ready": "Загружено",
    "refreshWidget.loading": "Загрузка",
    "refreshWidget.failed": "Ошибка",
    "refreshWidget.hidden": "Скрыто",
    "refreshWidget.blocked": "Заблокировано",
    "refreshWidget.untrusted": "Домен не доверен",
    "refreshWidget.disabled": "Загрузка отключена",
    "refreshWidget.layer": "Слой {0}",
    "refreshWidget.usage": "используется {0}×",
    "refreshWidget.retry_one": "Перезагрузить эту текстуру",
    "customTietie.title": "Свои обнимашки",
    "customTietie.create": "Создать группу!",
    "customTietie.join": "Присоединиться!",
    "customTietie.join_title": "Группы обнимашек в комнате",
    "customTietie.no_groups": "Нет групп, к которым можно присоединиться",
    "customTietie.hint_root": "Наденьте предмет, затем создайте группу или присоединитесь. Сняли — вышли.",
    "customTietie.hint_group": "Нажмите на участника, чтобы изменить позицию и порядок",
    "customTietie.leader": "Лидер",
    "customTietie.leader_tag": "(лидер)",
    "customTietie.escort": "Вести",
    "customTietie.escort_active": "Ведёт",
    "customTietie.escort_none": "Не задан",
    "customTietie.escort_set": "{0} теперь ведёт",
    "customTietie.escort_clear": "Ведущий сброшен",
    "customTietie.me_tag": "(я)",
    "customTietie.leave": "Выйти из группы",
    "customTietie.back": "Назад",
    "customTietie.default_group_name": "Группа обнимашек",
    "customTietie.announce_create": "{0} создал(а) группу обнимашек",
    "customTietie.announce_join": "{0} присоединился(ась) к группе обнимашек",
    "customTietie.announce_leave": "{0} вышел(ла) из группы обнимашек",
    "customTietie.err_full": "Группа заполнена ({0})",
    "customTietie.err_gone": "Этой группы больше нет",
    "customTietie.hint_edit": "Тяните/крутите колесо; синхронизация после подтверждения",
    "customTietie.scale": "Масштаб",
    "customTietie.order": "Порядок",
    "customTietie.pivot": "Точка привязки",
    "customTietie.pivot_feet": "Стопы",
    "customTietie.pivot_chest": "Грудь",
    "customTietie.pivot_head": "Голова",
    "customTietie.mirror": "Отражение",
    "customTietie.rotation": "Поворот",
    "customTietie.back_list": "Подтвердить и назад",
    "customTietie.reset_position": "Сбросить позицию",
    "customTietie.pull": "Позвать",
    "customTietie.pull_title": "Не в группе",
    "customTietie.pull_empty": "Некого звать (сначала наденьте предмет)",
    "customTietie.announce_pull": "{0} добавил(а) {1} в группу обнимашек",
    "customTietie.manage": "Управление",
    "customTietie.manage_title": "Управление участниками",
    "customTietie.manage_hint": "Участников вне комнаты можно исключить",
    "customTietie.absent": "Не в комнате",
    "customTietie.kick": "Исключить",
    "customTietie.manage_empty": "Нет участников вне комнаты",
    "customTietie.err_present": "Этот участник всё ещё в комнате",
    "customTietie.announce_kick": "{0} исключил(а) {1} из группы обнимашек",
    "settings.player_load_scope": "Область загрузки текстур",
    "settings.player_load_scope_help": "Загружать текстуры по уровням отношений: Нет < Я < Владелец < Возлюбленный < Белый список < Друзья < Все; каждый уровень включает все предыдущие, а текстуры игроков вне области не попадают в очередь загрузки.",
    "settings.player_load_scope_none": "Нет",
    "settings.player_load_scope_self": "Я",
    "settings.player_load_scope_owner": "Владелец",
    "settings.player_load_scope_lover": "Возлюбленный",
    "settings.player_load_scope_whitelist": "Белый список",
    "settings.player_load_scope_friends": "Друзья",
    "settings.player_load_scope_all": "Все",
    "refreshWidget.player_scope": "Область загрузки",
    "refreshWidget.skipped": "Вне области (не загружено)"
};

var UA = {
    "settings.credits": "Розробники",
    "settings.about": "Про плагін",
    "settings.about_tagline": "Власні текстури та групові пози для Bondage Club",
    "settings.contact": "Зв'язок",
    "settings.contact_help": "Тут приймають звіти про помилки, пропозиції та новини версій.",
    "settings.join_discord": "Долучитися",
    "editPanel.free_transform": "Вільне перетворення",
    "settings.custom_texture_count": "Власні текстури",
    "settings.custom_texture_count_value": "{0} шт.",
    "settings.custom_texture_count_help": "Поточна кількість предметів із власними текстурами; у BC 200 слотів виготовлення, спільних для всіх створених предметів",
    "settings.main_controls": "Основне керування",
    "settings.display_management": "Керування відображенням",
    "settings.cache_management": "Керування копіями",
    "settings.plugin_enabled": "Увімкнути плагін",
    "settings.plugin_help": "Головний перемикач плагіна. Вимкнення зупиняє завантаження текстур і забороняє іншим застосовувати до вас власні текстури.",
    "settings.sync_game_fps": "Синхронізація з частотою кадрів гри",
    "settings.backup_export": "Експорт копії",
    "settings.backup_import": "Імпорт копії",
    "settings.backup_help": "Зберігає текстури й виготовлення без файлів зображень. Імпорт відновлює відсутні дані, не змінюючи зайняті комірки.",
    "settings.backup_imported": "Копію імпортовано; дані зайнятих комірок збережено.",
    "settings.backup_failed": "Помилка резервного копіювання. Перевірте формат файлу.",
    "settings.images_disabled": "Завантаження зображень вимкнено в налаштуваннях плагіна.",
    "settings.images_enabled": "Завантажувати текстури",
    "settings.images_help": "Показує спільні текстури, окрім текстур із недовірених доменів або від заблокованих гравців.",
    "settings.refresh_widget_enabled": "Віджет оновлення текстур",
    "settings.refresh_widget_help": "Показує віджет оновлення текстур у кімнаті; після приховування увімкніть його тут",
    "settings.tietie_halo": "Німб при наведенні (обійми)",
    "settings.tietie_halo_help": "Підсвічує місце, де персонаж реально намальований, коли курсор вибере його",
    "settings.tietie_body_click": "Клік по тілу в обіймах",
    "settings.tietie_body_click_help": "Клікайте по намальованому тілу персонажа в обіймах, щоб вибрати його; початкова область кліку теж працює",
    "settings.tietie_global_highlight": "Застосовувати підсвічування до всіх",
    "settings.tietie_global_highlight_help": "Показувати ауру та дозволяти клік по тілу для персонажів, зміщених іншими модами, а не лише для груп Cuddle цього плагіна; вимк. = лише цей плагін",
    "settings.tietie_halo_style": "Стиль аури Cuddle",
    "settings.tietie_halo_style_help": "Колір, товщина краю, розмиття світіння й прозорість; попередній перегляд оновлюється одразу",
    "settings.tietie_halo_style_open": "Налаштувати стиль",
    "settings.tietie_halo_color": "Колір",
    "settings.tietie_halo_width": "Товщина краю",
    "settings.tietie_halo_blur": "Розмиття світіння",
    "settings.tietie_halo_alpha": "Прозорість",
    "settings.tietie_halo_reset": "Скинути налаштування",
    "settings.tietie_halo_preview": "Попередній перегляд використовує поточний вигляд персонажа",
    "settings.tietie_section": "Налаштування Cuddle",
    "settings.image_options": "Налаштування зображень",
    "settings.capacity": "Обсяг",
    "settings.block_images": "Приховати текстури цього гравця",
    "settings.unblock_images": "Показати текстури цього гравця",
    "constants.arm_pose": "Поза рук",
    "constants.leg_pose": "Поза ніг",
    "constants.full_body_pose": "Поза всього тіла",
    "constants.arms_down": "Руки опущені",
    "constants.yoked": "Руки підняті в сторони",
    "constants.over_the_head": "Руки над головою",
    "constants.box_tie": "Руки зв’язані за спиною",
    "constants.elbow_touch": "Лікті разом",
    "constants.back_cuffs": "Наручники за спиною",
    "constants.standing": "Стоячи",
    "constants.legs_closed": "Ноги разом",
    "constants.kneel": "На колінах",
    "constants.kneeling_spread": "На колінах, ноги розведені",
    "constants.spread": "Ноги розведені",
    "constants.hogtied": "Руки й ноги зв’язані за спиною",
    "constants.all_fours": "Навкарачки",
    "constants.emoticon": "Емоції",
    "constants.cosplay": "Косплей",
    "constants.face": "Обличчя",
    "constants.head": "Голова",
    "constants.body_upper": "Верхня частина тіла",
    "constants.body_lower": "Нижня частина тіла",
    "constants.clothing": "Одяг",
    "constants.restraints": "Засоби зв’язування",
    "constants.x_offset": "Зміщення X",
    "constants.y_offset": "Зміщення Y",
    "constants.scale_x": "Масштаб X %",
    "constants.scale_y": "Масштаб Y %",
    "constants.rotation": "Обертання",
    "constants.opacity": "Непрозорість %",
    "constants.layer_priority": "Пріоритет шару",
    "customTexture.locked": "Замкнено",
    "customTexture.go_to_settings": "Відкрити налаштування",
    "customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf": "Предмет замкнено. Гравці без дозволу не можуть змінювати налаштування.",
    "editPanel.view": "Вигляд",
    "editPanel.pose_view": "Поточна поза",
    "editPanel.global_view": "Загальний вигляд",
    "editPanel.switch_view_global_or_current_pose": "Перемкнути вигляд: загальний або поточна поза",
    "editPanel.active": "Активно",
    "editPanel.unique": "Окремо",
    "editPanel.global": "Загальні",
    "editPanel.switch_config_source_for_current_pose": "Змінити джерело налаштувань поточної пози",
    "editPanel.batch": "Пакетне налаштування",
    "editPanel.open_pose_selection_page_for_batch_configuration": "Відкрити вибір поз для пакетного налаштування",
    "editPanel.switch_pose": "Змінити позу",
    "editPanel.select_poses_for_batch_configuration": "Вибрати пози для пакетного налаштування",
    "editPanel.edit_selected": "Змінити вибране",
    "editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u": "Спільні налаштування вибраних комбінацій; виберіть пози верху й низу тіла",
    "editPanel.confirm": "Підтвердити",
    "editPanel.back_to_edit_panel": "Повернутися до редактора",
    "editPanel.need_to_select_both_upper_and_lower_poses": "Потрібно вибрати пози верху й низу тіла",
    "editPanel.previous_combo": "Попередня комбінація",
    "editPanel.next_combo": "Наступна комбінація",
    "editPanel.save_back": "Зберегти й назад",
    "editPanel.save_config_and_return_to_pose_selection": "Зберегти налаштування й повернутися до вибору поз",
    "editPanel.drag": "Перетягування",
    "editPanel.lock": "Зберігати пропорції",
    "editPanel.mirror": "Віддзеркалення",
    "editPanel.h_flip": "Горизонтально",
    "editPanel.flip_the_image_horizontally": "Віддзеркалити зображення горизонтально",
    "editPanel.v_flip": "Вертикально",
    "editPanel.flip_the_image_vertically": "Віддзеркалити зображення вертикально",
    "editPanel.move": "Перемістити",
    "editPanel.batch_edit": "Пакетне редагування",
    "editPanel.edit_layer": "Редагувати шар {0}",
    "editPanel.auto_previews_on_change_press_to_return": "Автоперегляд змін; натисніть ✓ для повернення",
    "editPanel.image": "Зображення",
    "editPanel.remove_background": "Видалення фону",
    "editPanel.remove_background_help": "Видаляє пов'язаний із краями однотонний фон статичних зображень (допуск/розмиття в налаштуваннях)",
    "editPanel.remove_background_animated_unsupported": "Анімовані зображення поки не підтримують видалення фону; показується оригінальна анімація",
    "editPanel.trust": "Довіряти",
    "editPanel.add_this_image_s_domain_to_the_trusted_whitelist": "Додати домен зображення до списку довірених",
    "editPanel.save_this_layer_back_to_list": "Зберегти шар і повернутися до списку",
    "editPanel.delete_this_layer": "Видалити цей шар",
    "importExport.copied_to_clipboard_layers": "✔ Скопійовано в буфер обміну: {0} шарів",
    "importExport.clipboard_copy_failed_downloading_instead": "Не вдалося скопіювати, натомість файл завантажується: {0}",
    "importExport.clipboard_unavailable_downloaded_config_file": "✔ Буфер обміну недоступний, файл налаштувань завантажено",
    "importExport.texture_limit_exceeded": "Перевищено ліміт текстур",
    "importExport.import_ok_layers": "✔ Імпорт ({0}) завершено: {1} шарів",
    "importExport.import_failed": "Помилка імпорту: {0}",
    "importExport.import_failed_2": "✘ Помилка імпорту: {0}",
    "importExport.cannot_read_clipboard": "Не вдалося прочитати буфер обміну: {0}",
    "importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied": "✘ Буфер обміну недоступний. Переконайтеся, що JSON налаштувань скопійовано.",
    "itemEditBeacon.edited_their_own_custom_texture": "{0} змінив(-ла) власну текстуру",
    "itemEditBeacon.edited_s_custom_texture": "{0} змінив(-ла) текстуру гравця {1}",
    "itemEditBeacon.adjusted_their_own_tietie": "{0} змінив(-ла) позицію своїх обіймів",
    "itemEditBeacon.adjusted_s_tietie": "{0} змінив(-ла) позицію обіймів гравця {1}",
    "listView.confirm_trusted_domain": "⚠ Підтвердження довіреного домену ⚠",
    "listView.add": "Додати",
    "listView.add_to_whitelist": "Додати {0} до списку довірених",
    "listView.cancel": "Скасувати",
    "listView.discard_and_go_back": "Скасувати й повернутися",
    "listView.trusted_domain_added": "✔ Додано довірений домен: {0}",
    "listView.hide_settings": "Налаштування приховування",
    "listView.choose_which_part_categories_to_hide": "Виберіть категорії для приховування",
    "listView.parts": "{0} частин",
    "listView.this_category_covers_groups": "Ця категорія містить {0} груп",
    "listView.hidden": "Приховано",
    "listView.shown": "Показано",
    "listView.toggle_hiding": "Показати/приховати «{0}»",
    "listView.confirm_back_to_list": "Підтвердити й повернутися до списку",
    "listView.hide_guard": "Захист при помилці текстури",
    "listView.hide_guard_help": "Початковий одяг залишається, доки текстури завантажуються, недоступні або недовірені",
    "listView.detailed_adjustment": "Деталі",
    "listView.detailed_adjustment_help": "Налаштування окремих груп",
    "listView.detailed_hide": "Деталі",
    "listView.detailed_hide_hint": "Перемикайте групи; підтвердження синхронізує один раз, назад скасовує",
    "listView.partial": "Частка",
    "listView.confirm_and_sync": "Підтвердити",
    "listView.back_and_discard": "Назад і скасувати",
    "listView.equipped_item": "Вдягнено: {0}",
    "listView.none": "Немає",
    "listView.clear_category_overrides": "Скинути винятки категорії",
    "listView.texture_manager": "Керування текстурами",
    "listView.slots_used": "Зайнято комірок: {0}/{1}",
    "listView.hide_settings_hide_body_parts_clothing": "Приховати частини тіла чи одяг",
    "listView.tutorial": "Посібник",
    "listView.finish_deleting": "Завершити видалення",
    "listView.delete_mode_click_a_slot_s_delete_button": "Режим видалення: натисніть кнопку видалення комірки",
    "listView.next_page": "Наступна сторінка",
    "listView.confirm_exit_save_and_close": "Підтвердити й вийти (зберегти)",
    "listView.export": "Експорт",
    "listView.copy_current_config_to_clipboard": "Скопіювати поточні налаштування в буфер обміну",
    "listView.import_replace": "Імпорт (заміна)",
    "listView.replace_all_layers_with_clipboard_config": "Замінити всі шари налаштуваннями з буфера обміну",
    "listView.import_append": "Імпорт (додавання)",
    "listView.append_clipboard_config_after_current_layers": "Додати налаштування з буфера обміну після поточних шарів",
    "listView.texture_limit_reached_max": "✘ Досягнуто ліміту текстур (макс. {0})",
    "listView.enter_layer_alias_leave_empty_to_clear": "Введіть псевдонім шару (порожньо — видалити):",
    "settings.whitelist": "Список довірених",
    "settings.unrestricted": "Без обмежень",
    "settings.custom_texture_security_settings": "Власні текстури — безпека",
    "settings.current_mode": "Поточний режим: ",
    "settings.load_mode_settings": "Режим завантаження",
    "settings.choose_whitelist_or_unrestricted_mode": "Виберіть список довірених або режим без обмежень",
    "settings.domain_whitelist": "Довірені домени",
    "settings.domains": "{0} доменів",
    "settings.add_or_remove_trusted_domains": "Додати або видалити довірені домени",
    "settings.untrusted_domain_warning": "Попередження про недовірений домен",
    "settings.on": "Увімк.",
    "settings.off": "Вимк.",
    "settings.enable_animated_images": "Увімкнути анімацію",
    "settings.gif_frame_rate": "Частота кадрів GIF",
    "settings.sync_fps": "Частота кадрів гри: {0}",
    "settings.background_removal": "Видалення фону",
    "settings.background_removal_help": "Видаляє пов'язаний із краями однотонний фон статичних текстур; більший допуск видаляє більше, розмиття пом'якшує краї",
    "settings.background_removal_tolerance": "Допуск фону",
    "settings.background_removal_feather": "Розмиття фону",
    "settings.image_limits": "Обмеження завантаження зображень",
    "settings.image_limits_help": "Перевіряти розмір під час завантаження; переривати в разі перевищення (типово вимкнено)",
    "settings.cors_proxy": "Проксі завантаження текстур",
    "settings.cors_proxy_help": "Укажіть шаблон проксі, щоб увімкнути його. {url} замінюється URL-кодованою адресою зображення, {url_raw} вставляється як є. Залиште порожнім, щоб вимкнути; стратегія завантаження налаштовується нижче.",
    "settings.cors_proxy_invalid": "Невірний шаблон проксі: має містити {url} (або {url_raw}) і починатися з https://.",
    "settings.proxy_mode": "Стратегія проксі",
    "settings.proxy_mode_always": "Завжди через проксі",
    "settings.proxy_mode_fallback": "Лише після помилки",
    "settings.proxy_mode_help": "Завжди через проксі: усі текстури завантажуються через проксі; якщо проксі не працює, завантаження не виконується (без прямого відкату). Лише після помилки: спочатку напряму, у разі помилки — через проксі. Без адреси проксі обидві опції не діють.",
    "settings.image_limits_enabled": "Перевіряти розмір зображень",
    "settings.image_limit_max_file_size": "Максимальний розмір файлу",
    "settings.image_limit_max_frame_pixels": "Максимум пікселів у кадрі",
    "settings.image_limit_max_animation_pixels": "Максимум пікселів в анімації",
    "settings.image_limit_max_animation_frames": "Максимум кадрів анімації",
    "settings.image_limit_timeout": "Час очікування завантаження",
    "settings.image_limit_mb": "МБ",
    "settings.image_limit_mpx": "Мпкс",
    "settings.image_limit_seconds": "с",
    "settings.download_concurrency": "Одночасних завантажень текстур",
    "settings.download_concurrency_unit": "шт.",
    "settings.download_concurrency_help": "Максимум текстур, що завантажуються одночасно (типово 4, діапазон 1–16). Інші запити чекають у черзі й запускаються, щойно звільниться місце.",
    "settings.blocked_players": "Заблоковані гравці",
    "settings.players": "{0} гравців",
    "settings.block_textures_from_or_configured_by_specific_players": "Блокувати текстури, надані або налаштовані вказаними гравцями",
    "settings.select_load_mode": "Вибрати режим завантаження",
    "settings.whitelist_mode": "Режим довірених доменів",
    "settings.current": "Поточний",
    "settings.only_load_textures_from_trusted_domains_recommended": "Завантажувати текстури лише з довірених доменів (рекомендовано)",
    "settings.unrestricted_mode": "Режим без обмежень",
    "settings.load_any_https_texture_url_privacy_risk": "Завантажувати будь-які HTTPS-текстури (ризик для приватності)",
    "settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ": "У режимі без обмежень завантажуються всі HTTPS-текстури, зокрема потенційно небажаний вміст.",
    "settings.only_texture_urls_from_these_domains_will_load": "Завантажуватимуться текстури лише з цих доменів",
    "settings.domain": "Домен",
    "settings.action": "Дія",
    "settings.no_domains_add_one": "(Доменів немає, додайте домен)",
    "settings.delete": "Видалити",
    "settings.add_domain": "Додати домен:",
    "settings.example_com": "example.com",
    "settings.add": "Додати",
    "settings.add_defaults": "Додати стандартні домени",
    "settings.scan_room": "Сканувати кімнату",
    "settings.clear_all": "Очистити все",
    "settings.textures_from_or_configured_by_blocked_players_will_be_hidden": "Текстури, надані або налаштовані заблокованими гравцями, буде приховано",
    "settings.id": "ID",
    "settings.nickname": "Псевдонім",
    "settings.no_blocked_players": "(Немає заблокованих гравців)",
    "settings.unblock": "Розблокувати",
    "settings.add_block": "Заблокувати",
    "settings.enter_membernumber": "Введіть номер учасника",
    "settings.from_room": "З кімнати >>>",
    "settings.room_untrusted_domain_scan": "Пошук недовірених доменів у кімнаті",
    "settings.this_feature_is_only_available_in_whitelist_mode": "Доступно лише в режимі довірених доменів",
    "settings.please_switch_to_whitelist_mode_first": "Спочатку ввімкніть режим довірених доменів",
    "settings.untrusted_texture_domains_from_all_players_in_the_current_room": "Недовірені домени текстур усіх гравців у кімнаті",
    "settings.not_in_a_room_only_your_own_textures_were_scanned": "Ви не в кімнаті; перевірено лише ваші текстури",
    "settings.no_untrusted_domains_found": "✔ Недовірених доменів не знайдено",
    "settings.all_texture_domains_in_the_current_room_are_already_whitelisted": "Усі домени текстур у кімнаті вже довірені",
    "settings.untrusted_domains_found": "Знайдено недовірених доменів: {0}",
    "settings.player": "Гравець",
    "settings.url": "URL",
    "settings.select_from_room": "Вибрати з кімнати",
    "settings.blocked": "Заблоковано",
    "settings.block": "Заблокувати",
    "settings.privacy_security_warning": "⚠ Попередження про приватність і безпеку ⚠",
    "settings.enable": "Увімкнути",
    "settings.custom_texture_settings": "Налаштування власних предметів",
    "settings.back": "Назад",
    "settings.exit": "Вихід",
    "textureListDom.edit": "Змінити",
    "textureListDom.image_unavailable_network_cors_or_size_limit": "Зображення недоступне (мережа, CORS або ліміт розміру)",
    "textureListDom.image_not_trusted_or_player_blocked": "Зображення недовірене або гравця заблоковано",
    "textureListDom.loading_image": "Завантаження зображення…",
    "textureListDom.no_image_set": "Зображення не задано",
    "textureListDom.slot": "Комірка {0}:",
    "textureListDom.empty": "(порожньо)",
    "textureListDom.empty_slot": "(порожня комірка)",
    "textureListDom.click_to_edit_alias": "Натисніть, щоб змінити псевдонім",
    "textureListDom.slot_2": "Комірка",
    "tutorial.what_is_custom_texture": "Що таке власні текстури?",
    "tutorial.overlay_custom_images_on_your_character": "Накладайте власні зображення на персонажа.",
    "tutorial.core_features": "Основні функції:",
    "tutorial.up_to_18_layers_with_independent_settings": "• До 18 шарів з окремими налаштуваннями",
    "tutorial.animated_gif_playback": "• Відтворення GIF-анімації",
    "tutorial.per_pose_texture_switching": "• Зміна текстур для кожної пози",
    "tutorial.hide_body_parts_clothing": "• Приховування частин тіла й одягу",
    "tutorial.domain_whitelist_security": "• Захист списком довірених доменів",
    "tutorial.click_next_to_continue": "Натисніть «Далі», щоб продовжити.",
    "tutorial.layers_global_settings": "Шари й загальні налаштування",
    "tutorial.each_layer_has_global_settings_as_defaults": "Кожен шар використовує загальні типові налаштування:",
    "tutorial.texture_url_the_image_url": "• URL текстури: адреса зображення",
    "tutorial.x_y_offset_image_position": "• Зміщення X/Y: положення зображення",
    "tutorial.scale_x_y_horizontal_vertical_scale": "• Масштаб X/Y: горизонтально й вертикально",
    "tutorial.rotation_360_to_360_degrees": "• Обертання: від -360 до 360 градусів",
    "tutorial.opacity_0_100": "• Непрозорість: 0–100%",
    "tutorial.mirror_flip_h_v": "• Віддзеркалення: горизонтальне / вертикальне",
    "tutorial.without_per_pose_settings_just_adjust_globals": "Без окремих налаштувань поз достатньо загальних.",
    "tutorial.per_pose_settings": "Налаштування для кожної пози",
    "tutorial.set_different_params_for_specific_poses": "Задавайте окремі параметри для потрібних поз.",
    "tutorial.two_toggles_at_the_bottom": "Унизу два перемикачі:",
    "tutorial.view_toggle": "Перемикач «Вигляд»:",
    "tutorial.global_edit_global_no_pose_change": "  Загальний = загальні налаштування без зміни пози",
    "tutorial.current_edit_preview_current_pose": "  Поточний = редагування й перегляд поточної пози",
    "tutorial.active_toggle": "Перемикач «Активно»:",
    "tutorial.on_use_pose_specific_config": "  Увімк. = окремі налаштування пози",
    "tutorial.off_fall_back_to_global_config": "  Вимк. = загальні налаштування",
    "tutorial.batch_configuration": "Пакетне налаштування",
    "tutorial.batch_config_for_multiple_poses": "Налаштування кількох поз одночасно:",
    "tutorial.1_click_batch_config_to_select_poses": "1. Відкрийте «Пакетне налаштування» й виберіть пози",
    "tutorial.2_multi_select_orange_selected": "2. Множинний вибір (помаранчевий = вибрано)",
    "tutorial.3_click_edit_selected_to_batch_edit": "3. Натисніть «Змінити вибране»",
    "tutorial.4_adjust_params_all_combos_sync": "4. Змініть параметри для всіх комбінацій",
    "tutorial.5_save_to_apply_to_all_selected": "5. Збережіть для застосування до всього вибраного",
    "tutorial.useful_same_image_across_poses_etc": "Зручно для одного зображення в різних позах.",
    "tutorial.hide_parts_that_occlude_your_textures": "Приховайте частини, що закривають ваші текстури.",
    "tutorial.8_categories": "8 категорій:",
    "tutorial.emoticon_chat_emotes": "• Емоції: значки емоцій у чаті",
    "tutorial.cosplay_hair_wings_animal_body": "• Косплей: волосся, крила, тіло тварини",
    "tutorial.face_eyes_eyebrows_mouth": "• Обличчя: очі, брови, рот",
    "tutorial.head_body_upper_body_lower": "• Голова / Верх тіла / Низ тіла",
    "tutorial.clothing_clothes_shoes_etc": "• Одяг: одяг, взуття тощо",
    "tutorial.restraints_all_restraint_items": "• Засоби зв’язування: усі такі предмети",
    "tutorial.hide_guard_keeps_outfit_when_textures_fail": "• Захист: початковий одяг залишається, доки текстура завантажується або недоступна",
    "tutorial.click_the_hide_icon_on_the_list_page": "Натисніть значок приховування на сторінці списку; «Деталі» біля категорії — для окремих груп.",
    "tutorial.security_whitelist": "Безпека й довірені домени",
    "tutorial.whitelist_mode_only_trusted_domains_load": "У цьому режимі завантажуються лише довірені домени.",
    "tutorial.ways_to_add_trusted_domains": "Способи додати довірені домени:",
    "tutorial.click_trust_in_the_edit_panel": "• Натисніть «Довіряти» в редакторі",
    "tutorial.add_manually_in_whitelist_page": "• Додайте вручну в списку довірених",
    "tutorial.scan_room_for_all_untrusted": "• «Сканувати кімнату» знаходить недовірені домени",
    "tutorial.untrusted_domain_warning": "Попередження про недовірений домен:",
    "tutorial.on_show_warning_image": "  Увімк. = показувати попереджувальне зображення",
    "tutorial.off_skip_silently": "  Вимк. = пропускати без сповіщення",
    "tutorial.adjust_in_extension_settings": "Налаштовується в параметрах розширення.",
    "tutorial.image_loading_proxy": "Проксі завантаження текстур",
    "tutorial.broken_cors_headers_stop_images_loading_as_textures": "Якщо в хостингу неправильні CORS-заголовки, зображення не завантажиться як текстура.",
    "tutorial.enable_the_proxy_in_image_controls": "Налаштування → Керування зображеннями → Проксі завантаження: вкажіть шаблон.",
    "tutorial.url_placeholder_is_replaced_with_the_encoded_address": "{url} замінюється URL-кодованою адресою зображення.",
    "tutorial.always_proxy_is_the_default": "Завжди через проксі (типово): без прямого відкату.",
    "tutorial.fallback_mode_tries_direct_first": "Лише після помилки: спочатку напряму, потім проксі.",
    "tutorial.the_proxy_hides_your_ip_from_the_image_host": "Проксі приховує вашу IP та дані браузера від хостингу.",
    "tutorial.the_proxy_must_return_access_control_allow_origin": "Проксі має повертати Access-Control-Allow-Origin, інакше завантаження не пройде.",
    "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct": "Порожньо = вимкнено; ресурси плагіна завжди напряму.",
    "tutorial.import_export": "Імпорт / Експорт",
    "tutorial.three_buttons_at_the_bottom": "Унизу три кнопки:",
    "tutorial.export_copy_configs_to_clipboard": "• Експорт: копіювати налаштування в буфер обміну",
    "tutorial.import_replace_replace_all": "• Імпорт (заміна): замінити все",
    "tutorial.import_append_add_after_current": "• Імпорт (додавання): додати після поточних шарів",
    "tutorial.config_includes_all_params_url_offset": "Налаштування містять усі параметри (URL, зміщення,",
    "tutorial.scale_rotation_opacity_mirror_etc": "масштаб, обертання, непрозорість, віддзеркалення тощо).",
    "tutorial.replace_includes_hide_settings_and_priorities": "Заміна включає налаштування приховування й пріоритети.",
    "tutorial.append_checks_the_18_layer_limit": "Додавання перевіряє ліміт у 18 шарів.",
    "tutorial.page": "Сторінка {0}/{1}",
    "tutorial.close_tutorial": "Закрити посібник",
    "tutorial.prev": "Назад",
    "tutorial.got_it": "Зрозуміло",
    "tutorial.next": "Далі",
    "gifPlayer.animated_image": "анімоване зображення",
    "gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th": "Не вдалося розібрати GIF/APNG/WebP (немає підтримки CORS або файл пошкоджено): {0}",
    "gifPlayer.texture_download_timeout": "Тайм-аут завантаження текстури (не завершено за {0} с у слоті завантаження): {1}",
    "utils.static_image": "статичне зображення",
    "utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a": "Не вдалося завантажити зображення (ймовірно, відсутній заголовок CORS / Access-Control-Allow-Origin): {0}",
    "editPanel.help_line_1": "Після ввімкнення",
    "editPanel.help_line_2": "тягніть в області перегляду,",
    "editPanel.help_line_3": "щоб змінювати розмір зображення",
    "editPanel.help_line_4": "Пов’язати масштаби X/Y",
    "editPanel.help_line_5": "для збереження пропорцій",
    "editPanel.help_line_6": "Затисніть і тягніть в області перегляду,",
    "editPanel.help_line_7": "щоб переміщувати вибрану текстуру",
    "editPanel.help_line_8": "Відпустіть, щоб зупинити рух",
    "editPanel.help_line_9": "Масштаб і обертання задаються в полях",
    "settings.help_line_1": "Додавання домену до списку довірених: {0}",
    "settings.help_line_2": "Після додавання завантаження текстур із цього домену буде дозволено",
    "settings.help_line_3": "Зважте на такі ризики:",
    "settings.help_line_4": "1. Переконайтеся, що довіряєте власнику домену",
    "settings.help_line_5": "2. Усі URL цього домену будуть доступні для завантаження",
    "settings.help_line_6": "3. Зловмисний домен може відстежувати вашу IP-адресу",
    "settings.help_line_7": "4. Зловмисний домен може розкрити особисті дані",
    "settings.help_line_8": "Додати цей домен до списку довірених?",
    "settings.help_line_9": "Режим без обмежень завантажує текстури з будь-яких HTTPS-адрес",
    "settings.help_line_10": "Зважте на такі ризики:",
    "settings.help_line_11": "1. Інші гравці можуть указати зловмисні URL текстур",
    "settings.help_line_12": "2. Ці URL можуть використовуватися для відстеження вашої IP-адреси",
    "settings.help_line_13": "3. Зловмисні URL можуть розкрити особисті дані",
    "settings.help_line_14": "4. Треті особи можуть записати вашу справжню IP-адресу",
    "settings.help_line_15": "Наполегливо рекомендуємо режим довірених доменів",
    "settings.help_line_16": "Увімкнути режим без обмежень?",
    "listView.help_line_1": "Додавання домену до списку довірених: {0}",
    "listView.help_line_2": "Після додавання завантаження текстур із цього домену буде дозволено",
    "listView.help_line_3": "Зважте на такі ризики:",
    "listView.help_line_4": "1. Переконайтеся, що довіряєте власнику домену",
    "listView.help_line_5": "2. Усі URL цього домену будуть доступні для завантаження",
    "listView.help_line_6": "3. Зловмисний домен може відстежувати вашу IP-адресу",
    "listView.help_line_7": "4. Зловмисний домен може розкрити особисті дані",
    "listView.help_line_8": "Додати цей домен до списку довірених?",
    "validation.invalid_type": "Неправильний тип налаштувань",
    "validation.invalid_format": "Неправильний формат налаштувань",
    "asset.custom_texture": "Власна текстура",
    "textureListDom.add_hint": "Натисніть, щоб додати текстуру до комірки",
    "textureListDom.delete_hint": "Натисніть «Видалити», щоб прибрати цей шар",
    "importExport.mode_append": "Додавання",
    "importExport.mode_replace": "Заміна",
    "refreshWidget.title": "Оновити текстури",
    "refreshWidget.button_title": "Оновити текстури",
    "refreshWidget.retry_all": "Повторити помилки",
    "refreshWidget.close": "Закрити",
    "refreshWidget.hide": "Сховати",
    "refreshWidget.hide_hint": "Віджет приховано. Увімкніть його в Налаштування → Керування відображенням.",
    "refreshWidget.empty": "У цій кімнаті немає власних текстур",
    "refreshWidget.summary": "Текстур: {0} · завантажується {1} · помилок {2}",
    "refreshWidget.ready": "Завантажено",
    "refreshWidget.loading": "Завантаження",
    "refreshWidget.failed": "Помилка",
    "refreshWidget.hidden": "Приховано",
    "refreshWidget.blocked": "Заблоковано",
    "refreshWidget.untrusted": "Домен не довірений",
    "refreshWidget.disabled": "Завантаження вимкнено",
    "refreshWidget.layer": "Шар {0}",
    "refreshWidget.usage": "використовується {0}×",
    "refreshWidget.retry_one": "Перезавантажити цю текстуру",
    "customTietie.title": "Власні обійми",
    "customTietie.create": "Створити групу!",
    "customTietie.join": "Долучитися!",
    "customTietie.join_title": "Групи обіймів у кімнаті",
    "customTietie.no_groups": "Немає груп, до яких можна долучитися",
    "customTietie.hint_root": "Надягніть предмет, потім створіть групу або долучіться. Зняли — вийшли.",
    "customTietie.hint_group": "Натисніть на учасника, щоб змінити позицію та порядок",
    "customTietie.leader": "Лідер",
    "customTietie.leader_tag": "(лідер)",
    "customTietie.escort": "Вести",
    "customTietie.escort_active": "Веде",
    "customTietie.escort_none": "Не задано",
    "customTietie.escort_set": "{0} тепер веде",
    "customTietie.escort_clear": "Ведучого скинуто",
    "customTietie.me_tag": "(я)",
    "customTietie.leave": "Вийти з групи",
    "customTietie.back": "Назад",
    "customTietie.default_group_name": "Група обіймів",
    "customTietie.announce_create": "{0} створив(ла) групу обіймів",
    "customTietie.announce_join": "{0} долучився(лася) до групи обіймів",
    "customTietie.announce_leave": "{0} вийшов(ла) з групи обіймів",
    "customTietie.err_full": "Група заповнена ({0})",
    "customTietie.err_gone": "Цієї групи більше немає",
    "customTietie.hint_edit": "Тягніть/крутіть колесо; синхронізація після підтвердження",
    "customTietie.scale": "Масштаб",
    "customTietie.order": "Порядок",
    "customTietie.pivot": "Точка прив'язки",
    "customTietie.pivot_feet": "Стопи",
    "customTietie.pivot_chest": "Груди",
    "customTietie.pivot_head": "Голова",
    "customTietie.mirror": "Віддзеркалення",
    "customTietie.rotation": "Обертання",
    "customTietie.back_list": "Підтвердити й назад",
    "customTietie.reset_position": "Скинути позицію",
    "customTietie.pull": "Запросити",
    "customTietie.pull_title": "Не в групі",
    "customTietie.pull_empty": "Нема кого запрошувати (спершу надягніть предмет)",
    "customTietie.announce_pull": "{0} додав(ла) {1} до групи обіймів",
    "customTietie.manage": "Керування",
    "customTietie.manage_title": "Керування учасниками",
    "customTietie.manage_hint": "Учасників поза кімнатою можна виключити",
    "customTietie.absent": "Не в кімнаті",
    "customTietie.kick": "Виключити",
    "customTietie.manage_empty": "Немає учасників поза кімнатою",
    "customTietie.err_present": "Цей учасник ще в кімнаті",
    "customTietie.announce_kick": "{0} виключив(ла) {1} з групи обіймів",
    "settings.player_load_scope": "Область завантаження текстур",
    "settings.player_load_scope_help": "Завантажувати текстури за рівнями стосунків: Немає < Я < Власник < Коханий < Білий список < Друзі < Усі; кожен рівень включає всі попередні, а текстури гравців поза областю не потрапляють до черги завантаження.",
    "settings.player_load_scope_none": "Немає",
    "settings.player_load_scope_self": "Я",
    "settings.player_load_scope_owner": "Власник",
    "settings.player_load_scope_lover": "Коханий",
    "settings.player_load_scope_whitelist": "Білий список",
    "settings.player_load_scope_friends": "Друзі",
    "settings.player_load_scope_all": "Усі",
    "refreshWidget.player_scope": "Область завантаження",
    "refreshWidget.skipped": "Поза областю (не завантажено)"
};

const messages$1 = { TW, CN, EN, DE, FR, RU, UA };

const MIRRORS = [
    { id: "cloudflare", origin: "https://shuang-custom-assets.pages.dev" },
    { id: "netlify", origin: "https://shuang-custom-assets.netlify.app" },
    { id: "github", origin: "https://awdrrawd.github.io/ShuangCustomAssets-Mirror" },
];
const ENTRY_BASE = (() => {
    try {
        return new URL("../", import.meta.url).href.replace(/\/$/, "");
    } catch (_) {
        return null;
    }
})();
const ASSET_BASES = [...new Set([ENTRY_BASE, ...MIRRORS.map(m => m.origin)].filter(Boolean))];

const HIDE_GROUPS = Object.freeze({
    emoticon: ["Emoticon"],
    cosplay: [
        "HairFront", "HairBack", "新前发_Luzi", "新后发_Luzi", "额外头发_Luzi",
        "新前发_Luzi_stack", "新后发_Luzi_stack",
        "TailStraps", "Luzi_TailStraps_0",
        "Wings", "Wings_笨笨蛋Luzi",
        "动物身体_Luzi", "额外身高_Luzi"
    ],
    facial: [
        "Eyes", "Eyes2", "Eyebrows", "Blush", "EyeShadow",
        "FacialHair", "Mouth", "左眼_Luzi", "右眼_Luzi"
    ],
    head: ["Head"],
    bodyUpper: ["BodyUpper", "Nipples", "ArmsLeft", "ArmsRight", "HandsLeft", "HandsRight"],
    bodyLower: ["BodyLower", "Pussy", "Height", "BodyStyle", "Pronouns", "外观工具"],
    clothing: [
        "Fluids", "BodyMarkings", "Decals", "Liquid2_Luzi", "身体痕迹_Luzi", "BodyMarkings2_Luzi",
        "Glasses", "Mask", "Hat", "FaceMarkings", "Mask_笨笨蛋Luzi", "Hat_笨笨蛋Luzi",
        "Cloth", "ClothLower", "ClothOuter", "ClothAccessory",
        "Suit", "SuitLower", "Corset", "Bra", "Panties",
        "Cloth_笨笨蛋Luzi", "Cloth_笨笨笨蛋Luzi2", "ClothLower_笨笨蛋Luzi", "ClothLower_笨笨笨蛋Luzi2",
        "Bra_笨笨蛋Luzi", "Panties_笨笨蛋Luzi", "Suit_笨笨蛋Luzi", "SuitLower_笨笨蛋Luzi",
        "ClothAccessory_笨笨蛋Luzi", "ClothAccessory_笨笨笨蛋Luzi2", "长袖子_Luzi",
        "HairAccessory1", "HairAccessory2", "HairAccessory3",
        "HairAccessory3_笨笨蛋Luzi", "Luzi_HairAccessory3_1", "Luzi_HairAccessory3_2",
        "Necklace", "Necklace_笨笨蛋Luzi",
        "Gloves", "Bracelet", "HandAccessoryLeft", "HandAccessoryRight", "Gloves_笨笨蛋Luzi",
        "Socks", "SocksLeft", "SocksRight", "Shoes", "AnkletLeft", "AnkletRight", "Garters", "Shoes_笨笨蛋Luzi",
        "Jewelry", "Luzi_Jewelry_0"
    ],
    restraints: [
        "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
        "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
        "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
        "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
        "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
        "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings", "ItemHandheld"
    ]
});
const ALL_HIDEABLE_GROUPS = Object.values(HIDE_GROUPS).flat();

const ASSET_NAME = "自定义贴图";
const DEFAULT_TEXTURE = {
    Alias: "",
    TextureURL: "",
    OffsetX: 1,
    OffsetY: 1,
    ScaleX: 100,
    ScaleY: 100,
    ScaleLocked: true,
    Rotation: 0,
    Visible: true,
    Opacity: 100,
    MirrorH: false,
    MirrorV: false,
    RemoveBackground: false,
    PoseSettings: {},
    TextureURLSource: 0,
    CurrentConfigurator: 0,
};
const DEFAULT_PROPS = {
    Textures: [],
    HideEmoticon: false,
    HideCosplay: false,
    HideFacial: false,
    HideHead: false,
    HideBodyUpper: false,
    HideBodyLower: false,
    HideClothing: false,
    HideItems: false,
    HideOnlyWhenReady: true,
    HideOverrides: {},
    HideBody: false
};
const POSE_CATEGORIES = {
    BodyUpper: {
        label: messages$1.CN["constants.arm_pose"],
        labelEn: messages$1.EN["constants.arm_pose"],
        poses: ["BaseUpper", "Yoked", "OverTheHead", "BackBoxTie", "BackElbowTouch", "BackCuffs"]
    },
    BodyLower: {
        label: messages$1.CN["constants.leg_pose"],
        labelEn: messages$1.EN["constants.leg_pose"],
        poses: ["BaseLower", "LegsClosed", "Kneel", "KneelingSpread", "Spread"]
    },
    BodyFull: {
        label: messages$1.CN["constants.full_body_pose"],
        labelEn: messages$1.EN["constants.full_body_pose"],
        poses: ["Hogtied", "AllFours"]
    }
};
Object.values(POSE_CATEGORIES).flatMap(c => c.poses);
const POSE_LABELS = {
    BaseUpper:      { cn: messages$1.CN["constants.arms_down"],   en: messages$1.EN["constants.arms_down"] },
    Yoked:          { cn: messages$1.CN["constants.yoked"],       en: messages$1.EN["constants.yoked"] },
    OverTheHead:    { cn: messages$1.CN["constants.over_the_head"],   en: messages$1.EN["constants.over_the_head"] },
    BackBoxTie:     { cn: messages$1.CN["constants.box_tie"],   en: messages$1.EN["constants.box_tie"] },
    BackElbowTouch: { cn: messages$1.CN["constants.elbow_touch"],   en: messages$1.EN["constants.elbow_touch"] },
    BackCuffs:      { cn: messages$1.CN["constants.back_cuffs"],   en: messages$1.EN["constants.back_cuffs"] },
    BaseLower:      { cn: messages$1.CN["constants.standing"],       en: messages$1.EN["constants.standing"] },
    LegsClosed:     { cn: messages$1.CN["constants.legs_closed"],   en: messages$1.EN["constants.legs_closed"] },
    Kneel:          { cn: messages$1.CN["constants.kneel"],       en: messages$1.EN["constants.kneel"] },
    KneelingSpread: { cn: messages$1.CN["constants.kneeling_spread"],   en: messages$1.EN["constants.kneeling_spread"] },
    Spread:         { cn: messages$1.CN["constants.spread"],       en: messages$1.EN["constants.spread"] },
    Hogtied:        { cn: messages$1.CN["constants.hogtied"],       en: messages$1.EN["constants.hogtied"] },
    AllFours:       { cn: messages$1.CN["constants.all_fours"],   en: messages$1.EN["constants.all_fours"] }
};
function trimTrailingNulls(textures) {
    if (!Array.isArray(textures)) return;
    while (textures.length > 0 && textures[textures.length - 1] === null) {
        textures.pop();
    }
}
function getPoseKey(drawPose) {
    if (!drawPose || drawPose.length === 0) return null;
    const fullPoses = POSE_CATEGORIES.BodyFull.poses;
    const upperPoses = POSE_CATEGORIES.BodyUpper.poses;
    const lowerPoses = POSE_CATEGORIES.BodyLower.poses;
    const fullPose = drawPose.find(p => fullPoses.includes(p));
    if (fullPose) return fullPose;
    const upperPose = drawPose.find(p => upperPoses.includes(p));
    const lowerPose = drawPose.find(p => lowerPoses.includes(p));
    if (upperPose && lowerPose) return `${upperPose}+${lowerPose}`;
    if (upperPose) return upperPose;
    if (lowerPose) return lowerPose;
    return null;
}
const POSE_BAR_Y = 930;
const POSE_TOGGLE_H = 40;
const POSE_BUTTON_Y = POSE_BAR_Y - POSE_TOGGLE_H / 2 + 10;
const POSE_EDIT_TOGGLE_X = 1450;
const POSE_EDIT_TOGGLE_W = 110;
const POSE_ACTIVE_TOGGLE_X = 1570;
const POSE_ACTIVE_TOGGLE_W = 110;
const POSE_SWITCH_X = POSE_ACTIVE_TOGGLE_X + POSE_ACTIVE_TOGGLE_W + 10;
const POSE_SWITCH_W = 100;
const POSE_PAGE_BTN_W = 150;
const POSE_PAGE_BTN_H = 40;
const POSE_PAGE_BTN_GAP = 20;
const POSE_PAGE_START_X = 1265;
const POSE_PAGE_COLS = 3;
const POSE_PAGE_START_Y = 435;
const POSE_PAGE_ROW_STEP = 50;
const POSE_PAGE_CATEGORY_GAP = 30;
const POSE_PAGE_LABEL_X = 1100;
const POSE_PAGE_LABEL_Y_OFFSET = 20;
const POSE_PAGE_BOTTOM_Y = 760;
const POSE_SPECIAL_BTN_X = 1265;
const POSE_SPECIAL_BTN_W = 200;
const POSE_CONFIRM_BTN_X = 1700;
const POSE_CONFIRM_BTN_W = 150;
const POSE_COMBO_LEFT_X = 1265;
const POSE_COMBO_RIGHT_X = 1700;
const POSE_COMBO_BTN_W = 60;
const POSE_COMBO_NAME_Y = 405;
const POSE_COMBO_DROPDOWN_ID = "ShuangPoseComboDropdown";
const POSE_COMBO_DROPDOWN_X = 1330;
const POSE_COMBO_DROPDOWN_Y = 385;
const POSE_COMBO_DROPDOWN_W = 360;
const POSE_COMBO_DROPDOWN_H = 40;
const POSE_COMBO_SAVE_X = 1700;
const POSE_COMBO_SAVE_Y = 900;
const TEXTURES_PER_PAGE = 6;
const MAX_TEXTURE_COUNT = 18;
const LAYER_NAMES = Array.from({ length: MAX_TEXTURE_COUNT }, (_, i) => `Layer${i + 1}`);
const ALL_ITEM_GROUPS = [
    "ItemAddon", "ItemArms", "ItemBoots", "ItemBreast", "ItemButt",
    "ItemDevices", "ItemEars", "ItemFeet", "ItemHands", "ItemHead",
    "ItemHood", "ItemLegs", "ItemMisc", "ItemMouth", "ItemMouth2",
    "ItemMouth3", "ItemNeck", "ItemNeckAccessories", "ItemNeckRestraints",
    "ItemNipples", "ItemNipplesPiercings", "ItemNose", "ItemPelvis",
    "ItemTorso", "ItemTorso2", "ItemVulva", "ItemVulvaPiercings",
    "ItemHandheld"
];
const TEXTURE_REFRESH_INTERVAL = 200;
const TEXTURE_DRAG_REFRESH_INTERVAL = 50;
const BADGE_IMAGE_URL = `${MIRRORS[0].origin}/SCA_logo.png`;
const UNTRUSTED_DOMAIN_IMAGE_URL = `${MIRRORS[0].origin}/SCA_untrusted_domain.png`;
const BADGE_ICON_URL = `${ASSET_BASES[0]}/SCA_logo.png`;
const SUPPORT_DISCORD_URL = "https://discord.gg/vdhWjMpm8C";
const DEV_MEMBERS = ["叶霜", "Likulisu"];
const HIDE_CATEGORIES = [
    {
        key: "HideEmoticon",
        label: messages$1.CN["constants.emoticon"],
        labelEn: messages$1.EN["constants.emoticon"],
        groups: HIDE_GROUPS.emoticon
    },
    {
        key: "HideCosplay",
        label: messages$1.CN["constants.cosplay"],
        labelEn: messages$1.EN["constants.cosplay"],
        groups: HIDE_GROUPS.cosplay
    },
    {
        key: "HideFacial",
        label: messages$1.CN["constants.face"],
        labelEn: messages$1.EN["constants.face"],
        groups: HIDE_GROUPS.facial
    },
    {
        key: "HideHead",
        label: messages$1.CN["constants.head"],
        labelEn: messages$1.EN["constants.head"],
        groups: HIDE_GROUPS.head
    },
    {
        key: "HideBodyUpper",
        label: messages$1.CN["constants.body_upper"],
        labelEn: messages$1.EN["constants.body_upper"],
        groups: HIDE_GROUPS.bodyUpper
    },
    {
        key: "HideBodyLower",
        label: messages$1.CN["constants.body_lower"],
        labelEn: messages$1.EN["constants.body_lower"],
        groups: HIDE_GROUPS.bodyLower
    },
    {
        key: "HideClothing",
        label: messages$1.CN["constants.clothing"],
        labelEn: messages$1.EN["constants.clothing"],
        groups: HIDE_GROUPS.clothing
    },
    {
        key: "HideItems",
        label: messages$1.CN["constants.restraints"],
        labelEn: messages$1.EN["constants.restraints"],
        groups: HIDE_GROUPS.restraints
    }
];
const FIELD_OFFSET_X = "CustomTextureOffsetX";
const FIELD_OFFSET_Y = "CustomTextureOffsetY";
const FIELD_SCALE_X = "CustomTextureScaleX";
const FIELD_SCALE_Y = "CustomTextureScaleY";
const FIELD_OPACITY = "CustomTextureOpacity";
const FIELD_ROTATION = "CustomTextureRotation";
const FIELD_PRIORITY = "CustomTexturePriority";
const FIELD_URL = "CustomTextureURLInput";
const STEPPER_BTN_W = 40;
const STEPPER_BTN_H = 40;
const STEPPER_MINUS_X = 1220;
const STEPPER_PLUS_X = 1380;
const STEPPER_INPUT_X = 1265;
const STEPPER_INPUT_W = 110;
const STEPPER_INPUT_H = 40;
const STEPPER_FIELDS = [
    { id: FIELD_OFFSET_X, y: 485, labelCn: messages$1.CN["constants.x_offset"],   labelEn: messages$1.EN["constants.x_offset"],   labelY: 505, prop: "OffsetX", def: 1,   min: null, max: null },
    { id: FIELD_OFFSET_Y, y: 535, labelCn: messages$1.CN["constants.y_offset"],   labelEn: messages$1.EN["constants.y_offset"],   labelY: 555, prop: "OffsetY", def: 1,   min: null, max: null },
    { id: FIELD_SCALE_X,  y: 635, labelCn: messages$1.CN["constants.scale_x"],  labelEn: messages$1.EN["constants.scale_x"],  labelY: 655, prop: "ScaleX",  def: 100, min: null, max: null },
    { id: FIELD_SCALE_Y,  y: 680, labelCn: messages$1.CN["constants.scale_y"],  labelEn: messages$1.EN["constants.scale_y"],  labelY: 700, prop: "ScaleY",  def: 100, min: null, max: null }
];
const BAR_FIELDS = [
    { id: FIELD_ROTATION, y: 730, labelCn: messages$1.CN["constants.rotation"],     labelEn: messages$1.EN["constants.rotation"],      labelY: 750, prop: "Rotation", def: 0,   min: -360, max: 360, bar: true },
    { id: FIELD_OPACITY,  y: 780, labelCn: messages$1.CN["constants.opacity"], labelEn: messages$1.EN["constants.opacity"],     labelY: 800, prop: "Opacity",   def: 100, min: 0,   max: 100, bar: true },
    { id: FIELD_PRIORITY, y: 830, labelCn: messages$1.CN["constants.layer_priority"], labelEn: messages$1.EN["constants.layer_priority"], labelY: 850, prop: null,       def: 50,  min: -99, max: 99,  bar: true }
];
const BAR_TRACK_X = 1445;
const BAR_TRACK_W = 220;
const BAR_TRACK_H = 8;
const BAR_HANDLE_SIZE = 35;
const MOVE_BTN_X = 1435;
const MOVE_BTN_Y = 510;
const MOVE_BTN_W = 100;
const MOVE_BTN_H = 40;
const SCALE_DRAG_BTN_X = MOVE_BTN_X;
const SCALE_DRAG_BTN_Y = 660;
const SCALE_DRAG_BTN_W = 100;
const SCALE_DRAG_BTN_H = 40;
const SCALE_DRAG_SENSITIVITY = 0.5;
const ASPECT_LOCK_BTN_X = SCALE_DRAG_BTN_X + SCALE_DRAG_BTN_W + 20;
const ASPECT_LOCK_BTN_Y = SCALE_DRAG_BTN_Y;
const ASPECT_LOCK_BTN_W = 100;
const ASPECT_LOCK_BTN_H = 40;
const MIRROR_ROW_Y = 585;
const MIRROR_ROW_LABEL_Y = 605;
const MIRROR_H_BTN_X = 1220;
const MIRROR_V_BTN_X = 1330;
const MIRROR_BTN_W = 90;
const MIRROR_BTN_H = 40;
const stepperPress = {
    fieldId: null,
    direction: 0,
    startTime: 0,
    lastUpdate: 0
};
const URL_BOX_X = 1220;
const URL_BOX_Y = 435;
const URL_BOX_W = 490;
const URL_BOX_H = 40;
const barDrag = {
    fieldId: null
};
const LOGIN_BADGE_TEXTURE = {
    TextureURL: BADGE_IMAGE_URL,
    OffsetX: 153,
    OffsetY: -200,
    ScaleX: 50,
    ScaleY: 50,
    Rotation: 0,
    Opacity: 100,
    Visible: true
};
const LOGIN_BADGE_ASSET_NAME = "自定义贴图";
const LOGIN_BADGE_GROUP = "ItemTorso";
const assetStrings = {
    CN: { SelectBase: messages$1.CN["listView.texture_manager"] },
    EN: { SelectBase: messages$1.EN["listView.texture_manager"] }
};

const NUMBER_FIELDS = {
    OffsetX: [-1e4, 10000], OffsetY: [-1e4, 10000],
    ScaleX: [0, 2000], ScaleY: [0, 2000], Rotation: [-360, 360], Opacity: [0, 100]
};
const BOOLEAN_FIELDS = ["Visible", "MirrorH", "MirrorV", "ScaleLocked", "RemoveBackground"];
const POSE_KEY_PATTERN = /^[A-Za-z]+(?:\+[A-Za-z]+)*$/;
const MAX_POSE_SETTINGS = 100;
const LEGACY_DROPPED_FIELDS = ["Scale"];
const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
function sanitizeRenderParams(raw, partial = false) {
    if (!isRecord(raw)) return partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {} };
    const result = partial ? {} : { ...DEFAULT_TEXTURE, PoseSettings: {} };
    if (typeof raw.TextureURL === "string") result.TextureURL = raw.TextureURL.trim().slice(0, 1000);
    for (const [key, [min, max]] of Object.entries(NUMBER_FIELDS)) {
        const source = raw[key] ?? ((key === "ScaleX" || key === "ScaleY") ? raw.Scale : undefined);
        if (source === undefined || source === null || source === "") continue;
        const number = Number(source);
        if (Number.isFinite(number)) result[key] = Math.max(min, Math.min(max, Math.trunc(number)));
    }
    for (const key of BOOLEAN_FIELDS) if (typeof raw[key] === "boolean") result[key] = raw[key];
    return result;
}
function sanitizeTexture(raw) {
    if (!isRecord(raw)) throw new Error("Invalid texture configuration");
    const result = sanitizeRenderParams(raw);
    result.Alias = typeof raw.Alias === "string" ? raw.Alias.slice(0, 200) : "";
    for (const key of ["TextureURLSource", "CurrentConfigurator"]) {
        result[key] = Number.isSafeInteger(raw[key]) && raw[key] > 0 ? raw[key] : 0;
    }
    if (isRecord(raw.PoseSettings)) {
        for (const [key, pose] of Object.entries(raw.PoseSettings).slice(0, MAX_POSE_SETTINGS)) {
            if (!POSE_KEY_PATTERN.test(key) || !isRecord(pose)) continue;
            result.PoseSettings[key] = { ...sanitizeRenderParams(pose, true), enabled: pose.enabled === true };
        }
    }
    return result;
}
function dropLegacyFields(target) {
    for (const key of LEGACY_DROPPED_FIELDS) delete target[key];
    return target;
}
function sanitizeTexturePreservingUnknown(raw) {
    const clean = sanitizeTexture(raw);
    const merged = dropLegacyFields({ ...raw, ...clean });
    if (!isRecord(raw.PoseSettings)) return merged;
    const poses = {};
    for (const [key, pose] of Object.entries(clean.PoseSettings)) {
        const rawPose = isRecord(raw.PoseSettings[key]) ? raw.PoseSettings[key] : null;
        poses[key] = rawPose ? dropLegacyFields({ ...rawPose, ...pose }) : pose;
    }
    for (const [key, pose] of Object.entries(raw.PoseSettings)) {
        if (Object.keys(poses).length >= MAX_POSE_SETTINGS) break;
        if (Object.hasOwn(poses, key) || !POSE_KEY_PATTERN.test(key) || !isRecord(pose)) continue;
        poses[key] = dropLegacyFields({ ...pose });
    }
    merged.PoseSettings = poses;
    return merged;
}

const state = {
    deleteMode: false,
    currentEditTexture: -1,
    tempTextureData: null,
    currentListPage: 0,
    currentView: "list",
    hideDetailCategory: 0,
    hideDetailPage: 0,
    originalHideOverrides: null,
    pendingDomainToAdd: null,
    tutorialPage: 0,
    originalEditTexture: null,
    tempPriority: 50,
    originalOverridePriority: undefined,
    freeTransform: false,
    transformGeometry: null,
    transformView: null,
    transformDragging: false,
    isDragMode: false,
    dragActive: false,
    dragMove: null,
    isScaleDragMode: false,
    scaleDrag: null,
    _lastTextureRefresh: 0,
    _pendingTextureRefresh: false,
    statusMessage: null,
    statusMessageExpiry: 0,
    _fieldsDirty: false,
    poseEditing: null,
    poseViewMode: false,
    lastPoseKey: null,
    poseSwitchMode: false,
    previewPoseMapping: null,
    poseSelectedList: [],
    poseComboList: [],
    poseComboIndex: 0,
    _pointerDown: false,
    _stepperListenerReady: false,
};
function resetDragState() {
    state.freeTransform = false;
    state.transformGeometry = null;
    state.transformView = null;
    state.transformDragging = false;
    state.isDragMode = false;
    state.dragActive = false;
    state.dragMove = null;
    state.isScaleDragMode = false;
    state.scaleDrag = null;
    barDrag.fieldId = null;
}
function showStatus(text, color = "#4CAF50", durationMs = 5000) {
    state.statusMessage = { text, color };
    state.statusMessageExpiry = Date.now() + durationMs;
}

const CUTOUT_ALGORITHM_VERSION = 1;
const MAX_CUTOUT_SIDE = 2048;
const MAX_CUTOUT_PIXELS = 4 * 1024 * 1024;
const UNSEEN = 0;
const QUEUED = 1;
const DONE = 2;
const BORDER_ALPHA_MIN = 8;
const DEFAULT_CUTOUT_TOLERANCE = 32;
const DEFAULT_CUTOUT_FEATHER = 1;
const MAX_CUTOUT_FEATHER = 8;
function clampBackgroundOptions(options = {}) {
    const tolerance = Number(options.tolerance);
    const feather = Number(options.feather);
    return {
        tolerance: Number.isFinite(tolerance)
            ? Math.max(0, Math.min(255, Math.round(tolerance)))
            : DEFAULT_CUTOUT_TOLERANCE,
        feather: Number.isFinite(feather)
            ? Math.max(0, Math.min(MAX_CUTOUT_FEATHER, Math.round(feather)))
            : DEFAULT_CUTOUT_FEATHER
    };
}
function sampleBorderColor(data, width, height) {
    if (!data || width <= 0 || height <= 0) return null;
    const buckets = new Map();
    let transparent = 0;
    const add = (index) => {
        const p = index * 4;
        if (data[p + 3] < BORDER_ALPHA_MIN) {
            transparent++;
            return;
        }
        const r = data[p], g = data[p + 1], b = data[p + 2];
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
        let bucket = buckets.get(key);
        if (!bucket) {
            bucket = [0, 0, 0, 0];
            buckets.set(key, bucket);
        }
        bucket[0] += r;
        bucket[1] += g;
        bucket[2] += b;
        bucket[3]++;
    };
    for (let x = 0; x < width; x++) {
        add(x);
        if (height > 1) add((height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
        add(y * width);
        if (width > 1) add(y * width + width - 1);
    }
    if (transparent > 0) return null;
    let best = null;
    for (const bucket of buckets.values()) {
        if (!best || bucket[3] > best[3]) best = bucket;
    }
    if (!best) return null;
    return [
        Math.round(best[0] / best[3]),
        Math.round(best[1] / best[3]),
        Math.round(best[2] / best[3])
    ];
}
function buildEdgeMask(data, width, height, tolerance) {
    const color = sampleBorderColor(data, width, height);
    if (!color) return { state: null, removed: 0, color: null };
    const [tr, tg, tb] = color;
    const len = width * height;
    const state = new Uint8Array(len);
    const stack = new Int32Array(len);
    let sp = 0;
    let removed = 0;
    const matches = (index) => {
        const p = index * 4;
        if (data[p + 3] === 0) return false;
        return Math.abs(data[p] - tr) <= tolerance
            && Math.abs(data[p + 1] - tg) <= tolerance
            && Math.abs(data[p + 2] - tb) <= tolerance;
    };
    const push = (index) => {
        if (state[index] === UNSEEN && matches(index)) {
            state[index] = QUEUED;
            stack[sp++] = index;
        }
    };
    for (let x = 0; x < width; x++) {
        push(x);
        if (height > 1) push((height - 1) * width + x);
    }
    for (let y = 1; y < height - 1; y++) {
        push(y * width);
        if (width > 1) push(y * width + width - 1);
    }
    while (sp > 0) {
        const seed = stack[--sp];
        if (state[seed] === DONE) continue;
        const y = (seed / width) | 0;
        const seedX = seed - y * width;
        const row = y * width;
        let left = seedX;
        while (left > 0 && state[row + left - 1] === UNSEEN && matches(row + left - 1)) left--;
        let right = seedX;
        while (right + 1 < width && state[row + right + 1] === UNSEEN && matches(row + right + 1)) right++;
        for (let i = left; i <= right; i++) {
            state[row + i] = DONE;
            removed++;
        }
        if (y > 0) for (let i = left; i <= right; i++) push(row - width + i);
        if (y + 1 < height) for (let i = left; i <= right; i++) push(row + width + i);
    }
    return { state, removed, color };
}
function blurMask(state, width, height, radius) {
    const len = width * height;
    const source = new Uint8Array(len);
    for (let i = 0; i < len; i++) source[i] = state[i] === DONE ? 255 : 0;
    const temp = new Uint8Array(len);
    const out = new Uint8Array(len);
    const span = radius * 2 + 1;
    const clampX = (x) => x < 0 ? 0 : x >= width ? width - 1 : x;
    const clampY = (y) => y < 0 ? 0 : y >= height ? height - 1 : y;
    for (let y = 0; y < height; y++) {
        const row = y * width;
        let sum = 0;
        for (let x = -radius; x <= radius; x++) sum += source[row + clampX(x)];
        for (let x = 0; x < width; x++) {
            temp[row + x] = Math.round(sum / span);
            sum += source[row + clampX(x + radius + 1)] - source[row + clampX(x - radius)];
        }
    }
    for (let x = 0; x < width; x++) {
        let sum = 0;
        for (let y = -radius; y <= radius; y++) sum += temp[clampY(y) * width + x];
        for (let y = 0; y < height; y++) {
            out[y * width + x] = Math.round(sum / span);
            sum += temp[clampY(y + radius + 1) * width + x] - temp[clampY(y - radius) * width + x];
        }
    }
    return out;
}
function removeBackgroundPixels(imageData, options = {}) {
    const data = imageData?.data;
    const width = imageData?.width;
    const height = imageData?.height;
    if (!data || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
        return { removed: 0, color: null };
    }
    const opts = clampBackgroundOptions(options);
    const { state, removed, color } = buildEdgeMask(data, width, height, opts.tolerance);
    if (!state || removed === 0) return { removed, color };
    const coverage = opts.feather > 0 ? blurMask(state, width, height, opts.feather) : null;
    for (let i = 0; i < width * height; i++) {
        const amount = coverage ? coverage[i] : (state[i] === DONE ? 255 : 0);
        if (amount === 0) continue;
        const p = i * 4;
        if (amount >= 255) {
            data[p] = 0;
            data[p + 1] = 0;
            data[p + 2] = 0;
            data[p + 3] = 0;
            continue;
        }
        const alpha = Math.round(data[p + 3] * (255 - amount) / 255);
        data[p + 3] = alpha;
        if (alpha === 0) {
            data[p] = 0;
            data[p + 1] = 0;
            data[p + 2] = 0;
        }
    }
    return { removed, color };
}

const HALO_DEFAULTS = Object.freeze({
    color: "#4DD0E1",
    width: 1,
    blur: 1,
    alpha: 0.5,
});
const HEX_COLOR = /^#([0-9a-fA-F]{6})$/;
function clamp$2(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}
function normalizeHaloStyle(raw = {}) {
    return {
        color: typeof raw.color === "string" && HEX_COLOR.test(raw.color) ? raw.color : HALO_DEFAULTS.color,
        width: Math.round(clamp$2(raw.width, 1, 12, HALO_DEFAULTS.width)),
        blur: Math.round(clamp$2(raw.blur, 0, 40, HALO_DEFAULTS.blur)),
        alpha: Math.round(clamp$2(raw.alpha, 0.1, 1, HALO_DEFAULTS.alpha) * 100) / 100,
    };
}

const SETTINGS_KEY = "ShuangCustomAssets";
function hostnameOf(origin) {
    try {
        return new URL(origin).hostname;
    } catch (_) {
        return null;
    }
}
const ALWAYS_ALLOWED_DOMAINS = [...new Set(ASSET_BASES.map(hostnameOf).filter(Boolean))];
const DEFAULT_ALLOWED_DOMAINS = [
    "github.io", "gitlab.io", "ibb.co", "imgbb.com", "imgchest.com",
    "imgur.com", "postimg.cc", "hd-r.icu",
    "catbox.moe", "litter.catbox.moe",
    "pub-*.r2.dev", "r2.cloudflarestorage.com",
    "cdn.discordapp.com", "media.discordapp.net",
    ...ALWAYS_ALLOWED_DOMAINS
];
const DEFAULTS = {
    settingsVersion: 2,
    urlLoadMode: "whitelist",
    pluginEnabled: true,
    imagesEnabled: true,
    refreshWidgetEnabled: true,
    playerLoadScope: "all",
    tietieHaloEnabled: true,
    tietieBodyClickEnabled: true,
    tietieGlobalHighlightEnabled: false,
    tietieHaloColor: HALO_DEFAULTS.color,
    tietieHaloWidth: HALO_DEFAULTS.width,
    tietieHaloBlur: HALO_DEFAULTS.blur,
    tietieHaloAlpha: HALO_DEFAULTS.alpha,
    allowedDomains: [...DEFAULT_ALLOWED_DOMAINS],
    domainWarningEnabled: true,
    animatedImageEnabled: true,
    backgroundRemovalTolerance: DEFAULT_CUTOUT_TOLERANCE,
    backgroundRemovalFeather: DEFAULT_CUTOUT_FEATHER,
    gifFrameRate: 100,
    gifFpsSyncGame: false,
    blockedPlayers: [],
    corsProxyTemplate: "",
    proxyMode: "always",
    imageLimitsEnabled: false,
    imageLimitMaxBytes: 20971520,
    imageLimitMaxFramePixels: 16777216,
    imageLimitMaxAnimationPixels: 33554432,
    imageLimitMaxAnimationFrames: 300,
    imageLimitTimeoutMs: 60000,
    textureDownloadConcurrency: 4,
};
function getSettings() {
    if (!Player.ExtensionSettings) Player.ExtensionSettings = {};
    const s = Player.ExtensionSettings[SETTINGS_KEY];
    if (!s) {
        Player.ExtensionSettings[SETTINGS_KEY] = { ...DEFAULTS, allowedDomains: [...DEFAULT_ALLOWED_DOMAINS] };
        return Player.ExtensionSettings[SETTINGS_KEY];
    }
    if ((s.settingsVersion ?? 1) < 2) {
        if (s.imageLimitTimeoutMs === 15000) s.imageLimitTimeoutMs = 60000;
        s.settingsVersion = 2;
    }
    for (const [k, v] of Object.entries(DEFAULTS)) {
        if (s[k] === undefined) s[k] = k === "allowedDomains" ? [...DEFAULT_ALLOWED_DOMAINS] : v;
    }
    return s;
}
function getHaloStyle() {
    const s = getSettings();
    return normalizeHaloStyle({
        color: s.tietieHaloColor,
        width: s.tietieHaloWidth,
        blur: s.tietieHaloBlur,
        alpha: s.tietieHaloAlpha,
    });
}

const SUPPORTED_LANGUAGES = Object.freeze(['TW', 'CN', 'EN', 'DE', 'FR', 'RU', 'UA']);
function getLanguage(raw = typeof TranslationLanguage === "undefined" ? "EN" : TranslationLanguage) {
    const code = String(raw ?? '').trim().replaceAll('_', '-').toUpperCase();
    if (/^ZH(?:-|$)/.test(code)) return /(?:TW|HK|MO|HANT)/.test(code) ? 'TW' : 'CN';
    const base = code.split('-')[0];
    if (base === 'UK' || base === 'UKR') return 'UA';
    return SUPPORTED_LANGUAGES.includes(base) ? base : 'EN';
}
function isChineseLang() {
    return ['CN', 'TW'].includes(getLanguage());
}
const labelKeys = new Map(Object.keys(messages$1.EN).map(key => [JSON.stringify([messages$1.CN[key], messages$1.EN[key]]), key]));
function L$1(cn, en) {
    const key = labelKeys.get(JSON.stringify([cn, en]));
    return key ? t$2(key) : isChineseLang() ? cn : en;
}
function t$2(key, values = []) {
    const table = messages$1[getLanguage()];
    const message = Object.hasOwn(table, key) ? table[key] : Object.hasOwn(messages$1.EN, key) ? messages$1.EN[key] : String(key);
    return message.replace(/\{(\d+)\}/g, (match, index) => values[index] === undefined ? match : String(values[index]));
}

const DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY = 4;
const MIN_TEXTURE_DOWNLOAD_CONCURRENCY = 1;
const MAX_TEXTURE_DOWNLOAD_CONCURRENCY = 16;
const DEFAULT_TEXTURE_DOWNLOAD_RETRIES = 3;
let maxConcurrent = DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
let activeCount = 0;
const waiting = [];
function normalizeTextureDownloadConcurrency(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
    return Math.max(
        MIN_TEXTURE_DOWNLOAD_CONCURRENCY,
        Math.min(MAX_TEXTURE_DOWNLOAD_CONCURRENCY, Math.round(num))
    );
}
function normalizeRetryCount(value) {
    if (value === undefined || value === null) return DEFAULT_TEXTURE_DOWNLOAD_RETRIES;
    const num = Number(value);
    if (!Number.isFinite(num)) return DEFAULT_TEXTURE_DOWNLOAD_RETRIES;
    return Math.max(0, Math.floor(num));
}
function setTextureDownloadConcurrency(value) {
    const next = normalizeTextureDownloadConcurrency(value);
    if (next !== maxConcurrent) {
        maxConcurrent = next;
        pump();
    }
    return maxConcurrent;
}
function syncTextureDownloadConcurrency() {
    let configured = DEFAULT_TEXTURE_DOWNLOAD_CONCURRENCY;
    try {
        configured = getSettings().textureDownloadConcurrency;
    } catch (_) {  }
    return setTextureDownloadConcurrency(configured);
}
function pump() {
    while (activeCount < maxConcurrent && waiting.length > 0) {
        const task = waiting.shift();
        if (task.finished) continue;
        activeCount++;
        task.active = true;
        try {
            task.onStart(task);
        } catch (_) {
            task.finish();
        }
    }
}
function enqueueTextureDownload(onStart, options = {}) {
    const maxRetries = normalizeRetryCount(options.maxRetries);
    const task = {
        active: false,
        finished: false,
        retries: 0,
        maxRetries,
        onStart,
        canRetry() {
            return !task.finished && task.retries < task.maxRetries;
        },
        retry() {
            if (!task.canRetry()) return false;
            task.retries++;
            if (task.active) {
                task.active = false;
                activeCount--;
                waiting.push(task);
                pump();
            } else {
                const index = waiting.indexOf(task);
                if (index >= 0) {
                    waiting.splice(index, 1);
                    waiting.push(task);
                }
            }
            return true;
        },
        finish() {
            if (task.finished) return;
            task.finished = true;
            if (task.active) {
                task.active = false;
                activeCount--;
                pump();
            } else {
                const index = waiting.indexOf(task);
                if (index >= 0) waiting.splice(index, 1);
            }
        },
    };
    waiting.push(task);
    pump();
    return task;
}
function runTextureDownload(taskFn, options = {}) {
    const retryOn = typeof options.retryOn === "function"
        ? options.retryOn
        : (error) => error?.code === "TEXTURE_DOWNLOAD_TIMEOUT";
    return new Promise((resolve, reject) => {
        enqueueTextureDownload((started) => {
            let pending;
            const onFailure = (error) => {
                if (started.finished) return;
                if (retryOn(error, started) && started.retry()) return;
                started.finish();
                reject(error);
            };
            try {
                pending = Promise.resolve(taskFn());
            } catch (error) {
                onFailure(error);
                return;
            }
            pending.then(
                value => {
                    if (started.finished) return;
                    started.finish();
                    resolve(value);
                },
                onFailure
            );
        }, options);
    });
}

const DEFAULT_MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_FRAME_PIXELS = 4096 * 4096;
const DEFAULT_MAX_ANIMATION_PIXELS = 32 * 1024 * 1024;
const DEFAULT_MAX_ANIMATION_FRAMES = 300;
const DEFAULT_IMAGE_TIMEOUT_MS = 60000;
function getImageTimeoutMs() { return cfg().timeoutMs; }
function cfg() {
    const s = getSettings();
    return {
        enabled: s.imageLimitsEnabled === true,
        maxImageBytes: s.imageLimitMaxBytes ?? DEFAULT_MAX_IMAGE_BYTES,
        maxFramePixels: s.imageLimitMaxFramePixels ?? DEFAULT_MAX_FRAME_PIXELS,
        maxAnimationPixels: s.imageLimitMaxAnimationPixels ?? DEFAULT_MAX_ANIMATION_PIXELS,
        maxAnimationFrames: s.imageLimitMaxAnimationFrames ?? DEFAULT_MAX_ANIMATION_FRAMES,
        timeoutMs: s.imageLimitTimeoutMs ?? DEFAULT_IMAGE_TIMEOUT_MS,
    };
}
function checkImageBudget(width, height, frames = 1) {
    const c = cfg();
    if (!c.enabled) return;
    if (![width, height, frames].every(n => Number.isSafeInteger(n) && n > 0)
        || width * height > c.maxFramePixels
        || frames > c.maxAnimationFrames
        || width * height * frames > c.maxAnimationPixels) {
        throw new Error("Image exceeds decoding limits");
    }
}
let downloadsEnabled = true;
let downloadGeneration = 0;
const downloads = new Set();
function setTextureDownloadsEnabled(enabled) {
    downloadsEnabled = enabled;
    if (!enabled) {
        downloadGeneration++;
        for (const controller of downloads) controller.abort();
    }
}
async function fetchImageAsset(url, options = {}) {
    const disabled = () => {
        const error = new Error("Texture loading disabled");
        error.name = "AbortError";
        return error;
    };
    if (!downloadsEnabled) throw disabled();
    const generation = downloadGeneration;
    syncTextureDownloadConcurrency();
    return runTextureDownload(async () => {
        if (!downloadsEnabled || generation !== downloadGeneration) throw disabled();
        const { enabled, maxImageBytes, timeoutMs } = cfg();
        const controller = new AbortController();
        downloads.add(controller);
        let timedOut = false;
        const timer = setTimeout(() => {
            timedOut = true;
            controller.abort();
        }, timeoutMs);
        try {
            const response = await fetch(url, { mode: "cors", credentials: "omit", signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            if (enabled && Number(response.headers.get("content-length")) > maxImageBytes) throw new Error("Image too large");
            const reader = response.body.getReader();
            const chunks = [];
            let length = 0;
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                length += value.byteLength;
                if (enabled && length > maxImageBytes) throw new Error("Image too large");
                chunks.push(value);
            }
            const bytes = new Uint8Array(length);
            let offset = 0;
            for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
            return { buffer: bytes.buffer, contentType: response.headers.get("Content-Type") || "" };
        } catch (error) {
            if (timedOut) {
                const timeoutError = new Error(`Texture download timed out after ${timeoutMs}ms`);
                timeoutError.name = "AbortError";
                timeoutError.code = "TEXTURE_DOWNLOAD_TIMEOUT";
                timeoutError.timeoutMs = timeoutMs;
                timeoutError.cause = error;
                throw timeoutError;
            }
            if (!downloadsEnabled || generation !== downloadGeneration) throw disabled();
            throw error;
        } finally {
            downloads.delete(controller);
            clearTimeout(timer);
            controller.abort();
        }
    }, options);
}
function inspectPng(buffer) {
    const view = new DataView(buffer);
    const width = view.getUint32(16), height = view.getUint32(20);
    let frames = 1;
    for (let offset = 8; offset + 12 <= buffer.byteLength;) {
        const size = view.getUint32(offset);
        if (offset + size + 12 > buffer.byteLength) throw new Error("Invalid PNG chunk");
        if (view.getUint32(offset + 4) === 0x6163544c) frames = view.getUint32(offset + 8);
        if (view.getUint32(offset + 4) === 0x6663544c) {
            if (size !== 26) throw new Error("Invalid PNG frame control");
            const frameWidth = view.getUint32(offset + 12), frameHeight = view.getUint32(offset + 16);
            checkImageBudget(frameWidth, frameHeight);
            if (view.getUint32(offset + 20) + frameWidth > width
                || view.getUint32(offset + 24) + frameHeight > height) throw new Error("Invalid PNG frame bounds");
        }
        offset += size + 12;
    }
    checkImageBudget(width, height, frames);
    return { width, height, frames };
}

const CLEANUP_INTERVAL_MS = 60 * 1000;
const STALE_ENTRY_TIMEOUT_MS = 5 * 60 * 1000;
const _prunableCaches = [];
let _timerStarted$1 = false;
function pruneAll() {
    const now = Date.now();
    for (const { cache, name } of _prunableCaches) {
        let pruned = 0;
        for (const [key, entry] of cache) {
            if (entry?.loaded && now - (entry.lastUsed || 0) > STALE_ENTRY_TIMEOUT_MS) {
                try { entry.dispose?.(); } catch {  }
                cache.delete(key);
                pruned++;
            }
        }
        if (pruned > 0) {
            console.log(`[ShuangAssets] 已释放 ${pruned} 个不再使用的${name}缓存（画面上已经看不到的图片）`);
        }
    }
}
function ensureTimerStarted$1() {
    if (_timerStarted$1) return;
    _timerStarted$1 = true;
    setInterval(pruneAll, CLEANUP_INTERVAL_MS);
}
function pruneCachesNow() {
    pruneAll();
}
function registerPrunableCache(cache, name) {
    _prunableCaches.push({ cache, name });
    ensureTimerStarted$1();
}

const PROXY_TEMPLATE_LIMIT = 500;
function normalizeProxyTemplate(value) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, PROXY_TEMPLATE_LIMIT);
}
function proxyTemplateError(template) {
    if (!template) return null;
    if (!template.includes("{url}") && !template.includes("{url_raw}")) return "missing_placeholder";
    const probe = template.replace(/\{url(_raw)?\}/g, (match, raw) => (
        raw ? "https://example.com/a.png" : "https%3A%2F%2Fexample.com%2Fa.png"
    ));
    let parsed;
    try { parsed = new URL(probe); } catch (_) { return "invalid_url"; }
    if (parsed.protocol !== "https:") return "not_https";
    return null;
}
function buildProxyUrl(template, url) {
    const tpl = normalizeProxyTemplate(template);
    if (!tpl || typeof url !== "string" || !url) return null;
    if (proxyTemplateError(tpl)) return null;
    return tpl.replace(/\{url(_raw)?\}/g, (match, raw) => (
        raw ? url : encodeURIComponent(url)
    ));
}
function normalizeProxyMode(value) {
    return value === "fallback" ? "fallback" : "always";
}

const _seeds = new Map();
registerPrunableCache(_seeds, t$2("utils.static_image"));
function revoke(entry) {
    try { URL.revokeObjectURL(entry.objectUrl); } catch (_) {  }
}
function seedStaticImage(url, buffer, contentType) {
    if (!url || !buffer) return null;
    releaseStaticImageSeed(url);
    let objectUrl;
    try {
        objectUrl = URL.createObjectURL(new Blob([buffer], { type: contentType || "application/octet-stream" }));
    } catch (_) {
        return null;
    }
    _seeds.set(url, {
        loaded: true,
        lastUsed: Date.now(),
        objectUrl,
        dispose() { revoke(this); },
    });
    return objectUrl;
}
function peekStaticImageSeed(url) {
    const entry = _seeds.get(url);
    if (!entry) return null;
    entry.lastUsed = Date.now();
    return entry.objectUrl;
}
function releaseStaticImageSeed(url) {
    const entry = _seeds.get(url);
    if (!entry) return false;
    _seeds.delete(url);
    revoke(entry);
    return true;
}

const NO_SPINNER_CLASS = "shuang-no-number-spinner";
let _noSpinnerStyleInjected = false;
function hideNumberInputSpinner(input) {
    if (!input) return;
    if (!_noSpinnerStyleInjected) {
        const style = document.createElement("style");
        style.textContent = `
            .${NO_SPINNER_CLASS}::-webkit-outer-spin-button,
            .${NO_SPINNER_CLASS}::-webkit-inner-spin-button {
                -webkit-appearance: none;
                margin: 0;
            }
            .${NO_SPINNER_CLASS} {
                -moz-appearance: textfield;
                appearance: textfield;
            }
        `;
        document.head.appendChild(style);
        _noSpinnerStyleInjected = true;
    }
    input.classList.add(NO_SPINNER_CLASS);
}
const Logger = {
    prefix: "[ShuangAssets]",
    debugEnabled: false,
    info(...args) {
        if (this.debugEnabled) console.log(this.prefix, ...args);
    },
    warn(...args) {
        console.warn(this.prefix, ...args);
    },
    error(...args) {
        console.error(this.prefix, ...args);
    }
};
const _corsImageCache = new Map();
registerPrunableCache(_corsImageCache, t$2("utils.static_image"));
function proxyUrlFor(url) {
    try {
        return buildProxyUrl(getSettings().corsProxyTemplate, url);
    } catch (_) {
        return null;
    }
}
function proxyAlwaysEnabled() {
    try {
        return normalizeProxyMode(getSettings().proxyMode) === "always";
    } catch (_) {
        return false;
    }
}
function getCorsImage(url, onReady, playerTexture = false, timeoutMs) {
    let entry = _corsImageCache.get(url);
    if (!entry) {
        const img = new Image();
        const proxyUrl = playerTexture ? proxyUrlFor(url) : null;
        const proxyFirst = Boolean(proxyUrl) && proxyAlwaysEnabled();
        const seedUrl = peekStaticImageSeed(url);
        entry = { img, loaded: false, failed: false, lastUsed: Date.now(), _waiters: new Set(), playerTexture, _timeout: null, proxied: proxyFirst, fromSeed: Boolean(seedUrl), _cancelDownload: null };
        const limit = timeoutMs ?? getImageTimeoutMs();
        let timer = null;
        let downloadTask = null;
        let activeProxyUrl = proxyUrl;
        const clearTimer = () => {
            clearTimeout(timer);
            timer = null;
            entry._timeout = null;
        };
        const releaseDownload = () => {
            if (!downloadTask) return;
            const task = downloadTask;
            downloadTask = null;
            task.finish();
        };
        const notifyWaiters = () => {
            entry._waiters.forEach((fn) => { try { fn(); } catch (err) { Logger.error("[ShuangAssets] 图片就绪回调执行失败", err); } });
            entry._waiters.clear();
        };
        const finishFailure = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            releaseDownload();
            entry.loaded = true;
            entry.failed = true;
            if (entry.fromSeed) {
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
            }
            entry.img.src = "";
            notifyWaiters();
            Logger.warn(t$2("utils.failed_to_load_image_the_host_likely_has_no_cors_access_control_a", [url]));
        };
        const attachImage = (image) => {
            image.crossOrigin = "anonymous";
            image.addEventListener("load", () => {
                if (entry.loaded || entry.failed || entry.img !== image) return;
                clearTimer();
                releaseDownload();
                entry.loaded = true;
                if (entry.fromSeed) {
                    entry.fromSeed = false;
                    releaseStaticImageSeed(url);
                }
                notifyWaiters();
            });
            image.addEventListener("error", () => {
                if (entry.loaded || entry.failed || entry.img !== image) return;
                onImageFailure();
            });
        };
        const armTimer = () => {
            clearTimer();
            timer = setTimeout(onTimeout, limit);
            entry._timeout = timer;
        };
        const onTimeout = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            if (!playerTexture || !downloadTask || !downloadTask.canRetry()) {
                finishFailure();
                return;
            }
            if (entry.fromSeed) {
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
            }
            if (!entry.proxied) {
                const proxied = activeProxyUrl || proxyUrlFor(url);
                if (proxied) {
                    activeProxyUrl = proxied;
                    entry.proxied = true;
                }
            }
            const oldImg = entry.img;
            const nextImg = new Image();
            attachImage(nextImg);
            entry.img = nextImg;
            oldImg.src = "";
            const task = downloadTask;
            if (!task.retry()) {
                downloadTask = null;
                task.finish();
                finishFailure();
            }
        };
        const onImageFailure = () => {
            if (entry.loaded || entry.failed) return;
            clearTimer();
            if (entry.fromSeed) {
                entry.fromSeed = false;
                releaseStaticImageSeed(url);
                armTimer();
                entry.img.src = entry.proxied && activeProxyUrl ? activeProxyUrl : url;
                return;
            }
            if (!entry.proxied && playerTexture) {
                const proxied = activeProxyUrl || proxyUrlFor(url);
                if (proxied) {
                    activeProxyUrl = proxied;
                    entry.proxied = true;
                    armTimer();
                    entry.img.src = proxied;
                    return;
                }
            }
            finishFailure();
        };
        const startRequest = () => {
            if (entry.loaded || entry.failed) return;
            armTimer();
            const requestUrl = entry.fromSeed
                ? seedUrl
                : (entry.proxied ? activeProxyUrl : url);
            entry.img.src = requestUrl;
        };
        attachImage(img);
        entry._cancelDownload = () => {
            clearTimer();
            releaseDownload();
        };
        if (playerTexture) {
            syncTextureDownloadConcurrency();
            const task = enqueueTextureDownload((startedTask) => {
                downloadTask = startedTask;
                startRequest();
                if (entry.loaded || entry.failed) releaseDownload();
            }, { maxRetries: DEFAULT_TEXTURE_DOWNLOAD_RETRIES });
            if (!task.finished && !downloadTask) downloadTask = task;
        } else {
            startRequest();
        }
        _corsImageCache.set(url, entry);
    } else {
        entry.playerTexture ||= playerTexture;
        entry.lastUsed = Date.now();
    }
    if (onReady && !entry.loaded && !entry.failed) {
        entry._waiters.add(onReady);
    }
    return entry;
}
function cancelTextureImageLoads() {
    const targets = [];
    for (const [url, entry] of _corsImageCache) {
        if (!entry.playerTexture || entry.loaded) continue;
        entry.loaded = true;
        entry.failed = true;
        targets.push([url, entry]);
    }
    for (const [url, entry] of targets) {
        entry._cancelDownload?.();
        clearTimeout(entry._timeout);
        entry._timeout = null;
        entry._waiters.clear();
        entry.img.src = "";
        _corsImageCache.delete(url);
    }
}
function resetCorsImage(url) {
    const entry = _corsImageCache.get(url);
    if (!entry) return false;
    entry._cancelDownload?.();
    entry.loaded = true;
    entry.failed = true;
    clearTimeout(entry._timeout);
    entry._timeout = null;
    entry._waiters.clear();
    entry.img.src = "";
    _corsImageCache.delete(url);
    return true;
}
function resetFailedCorsImages() {
    const targets = [];
    for (const url of [..._corsImageCache.keys()]) {
        const entry = _corsImageCache.get(url);
        if (!entry || (!entry.failed && entry.loaded)) continue;
        entry.loaded = true;
        entry.failed = true;
        targets.push(url);
    }
    for (const url of targets) resetCorsImage(url);
}

const DB_NAME = "ShuangCustomAssetsBackups";
const DB_VERSION = 1;
const STORE_NAME = "backups";
let dbPromise = null;
function openDatabase() {
    if (typeof indexedDB === "undefined") {
        return Promise.reject(new Error("IndexedDB unavailable"));
    }
    if (dbPromise) return dbPromise;
    const pending = new Promise((resolve, reject) => {
        let request;
        try {
            request = indexedDB.open(DB_NAME, DB_VERSION);
        } catch (error) {
            reject(error);
            return;
        }
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: "member" });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("Cannot open backup database"));
    });
    dbPromise = pending;
    pending.catch(() => { if (dbPromise === pending) dbPromise = null; });
    return pending;
}
function runTransaction(mode, operate) {
    return openDatabase().then(db => new Promise((resolve, reject) => {
        let request;
        let result;
        try {
            const tx = db.transaction(STORE_NAME, mode);
            request = operate(tx.objectStore(STORE_NAME));
            if (request) request.onsuccess = () => { result = request.result; };
            tx.oncomplete = () => resolve(result);
            tx.onerror = () => reject(tx.error || request?.error || new Error("Backup database error"));
            tx.onabort = () => reject(tx.error || new Error("Backup transaction aborted"));
        } catch (error) {
            reject(error);
        }
    }));
}
function readBackupRecord(member) {
    return runTransaction("readonly", store => store.get(member));
}
function writeBackupRecord(member, backup) {
    const record = {
        member,
        version: 1,
        appearance: backup?.appearance ?? [],
        crafts: backup?.crafts ?? {},
    };
    return runTransaction("readwrite", store => store.put(record)).then(() => record);
}

const CRAFT_SLOT_LIMIT = 200;
const LEGACY_CRAFT_KEY = "ShuangCustomAssetsCraft";
const BACKUP_TYPE = "ShuangCustomAssetsBackupFile";
const clone = value => JSON.parse(JSON.stringify(value));
const emptyBackup = () => ({ version: 1, appearance: [], crafts: {} });
let readyMember = null;
let assetsReady = false;
let loading = false;
let restoring = false;
let loginToken = 0;
let incoming = null;
let pendingAppearance = [];
let pendingCrafts = {};
let backupState = emptyBackup();
let restoreQueue = Promise.resolve();
let writeQueue = Promise.resolve();
function playerReady() {
    return typeof Player !== "undefined" && Number.isSafeInteger(Player?.MemberNumber)
        && Player.ExtensionSettings && Array.isArray(Player.Appearance) && Array.isArray(Player.Crafting);
}
function normalizeBackup(raw) {
    if (!isRecord(raw) || raw.version !== 1) return emptyBackup();
    return {
        version: 1,
        appearance: Array.isArray(raw.appearance) ? raw.appearance : [],
        crafts: isRecord(raw.crafts) ? raw.crafts : {},
    };
}
function readLegacyBackup() {
    const legacyAppearance = getSettings().appearanceBackup;
    const legacyCrafts = Player.ExtensionSettings[LEGACY_CRAFT_KEY];
    const backup = emptyBackup();
    let hasAppearance = false;
    let hasCrafts = false;
    if (legacyAppearance?.version === 1 && Array.isArray(legacyAppearance.appearance)) {
        backup.appearance = clone(legacyAppearance.appearance);
        hasAppearance = true;
    }
    if (legacyCrafts?.version === 1 && isRecord(legacyCrafts.crafts) && Object.keys(legacyCrafts.crafts).length > 0) {
        backup.crafts = clone(legacyCrafts.crafts);
        hasCrafts = true;
    }
    return { backup, hasAppearance, hasCrafts };
}
function clearLegacyBackups(legacy) {
    if (legacy.hasAppearance) {
        const settings = getSettings();
        const previous = settings.appearanceBackup;
        delete settings.appearanceBackup;
        try {
            if (typeof ServerPlayerExtensionSettingsSync === "function") ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
        } catch (error) {
            settings.appearanceBackup = previous;
            Logger.warn("Cannot clear legacy appearance backup", error);
        }
    }
    if (legacy.hasCrafts) {
        const previous = Player.ExtensionSettings[LEGACY_CRAFT_KEY];
        Player.ExtensionSettings[LEGACY_CRAFT_KEY] = { version: 1, crafts: {} };
        try {
            if (typeof ServerPlayerExtensionSettingsSync === "function") ServerPlayerExtensionSettingsSync(LEGACY_CRAFT_KEY);
        } catch (error) {
            if (previous === undefined) delete Player.ExtensionSettings[LEGACY_CRAFT_KEY];
            else Player.ExtensionSettings[LEGACY_CRAFT_KEY] = previous;
            Logger.warn("Cannot clear legacy Craft backup", error);
        }
    }
}
async function loadBackupForMember(member) {
    let stored = null;
    try {
        stored = await readBackupRecord(member);
    } catch (error) {
        Logger.warn("Cannot read backup database; using legacy settings backup if present", error);
        return readLegacyBackup().backup;
    }
    const legacy = readLegacyBackup();
    if (isRecord(stored) && stored.version === 1) {
        clearLegacyBackups(legacy);
        return normalizeBackup(stored);
    }
    if (!legacy.hasAppearance && !legacy.hasCrafts) return emptyBackup();
    try {
        await writeBackupRecord(member, legacy.backup);
    } catch (error) {
        Logger.warn("Cannot migrate legacy backup to IndexedDB", error);
        return legacy.backup;
    }
    clearLegacyBackups(legacy);
    return legacy.backup;
}
function persistBackup(member) {
    const record = clone(backupState);
    writeQueue = writeQueue.then(() => writeBackupRecord(member, record)).catch(error => {
        Logger.warn("Cannot save backup to IndexedDB", error);
    });
    return writeQueue;
}
async function exportPlayerBackup() {
    await restorePlayerData();
    backupAppearance();
    backupCrafts();
    await writeQueue;
    return { type: BACKUP_TYPE, ...clone(backupState) };
}
async function importPlayerBackup(raw) {
    if (!playerReady() || !assetsReady || loading || restoring) throw new Error("Player assets are not ready");
    if (!isRecord(raw) || raw.type !== BACKUP_TYPE || raw.version !== 1 ||
        !Array.isArray(raw.appearance) || !isRecord(raw.crafts)) throw new Error("Invalid texture backup");
    const backup = clone({ version: 1, appearance: raw.appearance, crafts: raw.crafts });
    const groups = new Set();
    const sanitizeProperties = property => {
        if (property === undefined) return;
        if (!isRecord(property)) throw new Error("Invalid backup properties");
        if (property.Textures === undefined) return;
        if (!Array.isArray(property.Textures) || property.Textures.length > MAX_TEXTURE_COUNT) throw new Error("Invalid backup textures");
        property.Textures = property.Textures.map(value => value === null ? null : sanitizeTexture(value));
    };
    for (const saved of backup.appearance) {
        if (!isRecord(saved) || saved.Name !== ASSET_NAME || typeof saved.Group !== 'string' ||
            groups.has(saved.Group) || !AssetGet(Player.AssetFamily, saved.Group, ASSET_NAME)) throw new Error("Invalid backup asset");
        groups.add(saved.Group);
        sanitizeProperties(saved.Property);
    }
    for (const [index, saved] of Object.entries(backup.crafts)) {
        if (!/^(0|[1-9][0-9]*)$/.test(index) || Number(index) >= CRAFT_SLOT_LIMIT || !isRecord(saved) || saved.Item !== ASSET_NAME) throw new Error("Invalid backup craft");
        sanitizeProperties(saved.ItemProperty);
    }
    await writeBackupRecord(Player.MemberNumber, backup);
    readyMember = null;
    await restorePlayerData();
}
function backupAppearance(committed = false) {
    if (!playerReady() || loading || restoring || readyMember !== Player.MemberNumber) return;
    if (!committed && state.currentEditTexture >= 0) return;
    try {
        const appearance = ServerAppearanceBundle(Player.Appearance).filter(item => item.Name === ASSET_NAME);
        const groups = new Set(appearance.map(item => item.Group));
        backupState.appearance = clone([
            ...appearance, ...pendingAppearance.filter(item => !groups.has(item.Group))
        ]);
        return persistBackup(readyMember);
    } catch (error) { Logger.warn("Cannot back up texture appearance", error); }
}
function buildCraftBackup() {
    const crafts = { ...pendingCrafts };
    Player.Crafting.forEach((craft, index) => {
        if (craft?.Item === ASSET_NAME) crafts[index] = clone(craft);
    });
    return { version: 1, crafts };
}
function countCustomTextureCrafts() {
    if (typeof Player === "undefined" || !Array.isArray(Player?.Crafting)) return 0;
    return Player.Crafting.reduce((count, craft) => count + (craft?.Item === ASSET_NAME ? 1 : 0), 0);
}
function backupCrafts() {
    if (!playerReady() || loading || restoring || readyMember !== Player.MemberNumber) return;
    try {
        backupState.crafts = buildCraftBackup().crafts;
        return persistBackup(readyMember);
    } catch (error) { Logger.warn("Cannot back up crafted textures", error); }
}
function restoreAppearance(backup) {
    pendingAppearance = [];
    let changed = false;
    for (const saved of Array.isArray(backup.appearance) ? backup.appearance : []) {
        if (saved?.Name !== ASSET_NAME || typeof saved.Group !== "string") continue;
        const asset = AssetGet(Player.AssetFamily, saved.Group, ASSET_NAME);
        const current = Player.Appearance.find(item => item.Asset?.Group?.Name === saved.Group);
        if (!asset || (current && current.Asset.Name !== ASSET_NAME)) {
            pendingAppearance.push(saved);
            continue;
        }
        if (current) {
            if (!current.Property?.Textures?.length && saved.Property?.Textures?.length) {
                current.Property = clone(saved.Property);
                changed = true;
            }
            continue;
        }
        const { Group, Name, ...properties } = clone(saved);
        Player.Appearance.push({ ...properties, Asset: asset });
        changed = true;
    }
    return changed;
}
function restoreCrafts(backup) {
    pendingCrafts = {};
    let changed = false;
    for (const [key, saved] of Object.entries(backup.crafts || {})) {
        const index = Number(key);
        if (!Number.isInteger(index) || index < 0 || index >= CRAFT_SLOT_LIMIT || saved?.Item !== ASSET_NAME) continue;
        const current = Player.Crafting[index];
        if (current) {
            if (current.Item !== ASSET_NAME || current.Name !== saved.Name) { pendingCrafts[key] = saved; continue; }
            if (current.ItemProperty?.Textures?.length || !saved.ItemProperty?.Textures?.length) continue;
        }
        const restored = clone(saved);
        if (typeof CraftingValidate === "function" && CraftingValidate(restored, null, false, true) === 0) {
            pendingCrafts[key] = saved;
            continue;
        }
        if (saved.ItemProperty?.Textures?.length && !restored.ItemProperty?.Textures?.length) {
            pendingCrafts[key] = saved;
            continue;
        }
        Player.Crafting[index] = restored;
        changed = true;
    }
    return changed;
}
async function restoreOnce() {
    if (!assetsReady || !playerReady() || loading || restoring) return;
    const member = Player.MemberNumber;
    if (readyMember === member) return;
    const token = loginToken;
    restoring = true;
    let restored = false;
    try {
        const backup = clone(await loadBackupForMember(member));
        if (!playerReady() || Player.MemberNumber !== member || token !== loginToken) return;
        if (incoming?.member === member) {
            for (const raw of incoming.appearance) {
                const saved = backup.appearance?.find(item => item.Group === raw.Group);
                if (!raw.Property?.Textures?.length && saved?.Property?.Textures?.length) raw.Property = clone(saved.Property);
            }
            for (const [key, raw] of Object.entries(incoming.crafts)) {
                const saved = backup.crafts?.[key];
                if (saved?.Name === raw.Name && !raw.ItemProperty?.Textures?.length && saved?.ItemProperty?.Textures?.length) raw.ItemProperty = clone(saved.ItemProperty);
            }
            const groups = new Set(incoming.appearance.map(item => item.Group));
            backup.appearance = [...incoming.appearance, ...(backup.appearance || []).filter(item => !groups.has(item.Group))];
            backup.crafts = { ...backup.crafts, ...incoming.crafts };
        }
        const appearanceChanged = restoreAppearance(backup);
        const craftsChanged = restoreCrafts(backup);
        backupState = clone(backup);
        if (appearanceChanged) {
            CharacterRefresh(Player, false, false);
            ServerPlayerAppearanceSync();
            if (typeof ChatRoomCharacterUpdate === "function") ChatRoomCharacterUpdate(Player);
        }
        if (craftsChanged) CraftingSaveServer();
        readyMember = member;
        incoming = null;
        restored = true;
    } catch (error) {
        Logger.warn("Cannot restore saved textures; backup retained", error);
    } finally {
        restoring = false;
    }
    if (restored) {
        backupAppearance();
        backupCrafts();
        await writeQueue;
    }
}
function restorePlayerData() {
    restoreQueue = restoreQueue.then(restoreOnce, restoreOnce).catch(error => {
        Logger.warn("Cannot restore saved textures; backup retained", error);
    });
    return restoreQueue;
}
function captureLogin(packet) {
    if (!packet || !Number.isSafeInteger(packet.MemberNumber)) return;
    loginToken++;
    readyMember = null;
    const appearance = (Array.isArray(packet.Appearance) ? packet.Appearance : []).filter(item => item?.Name === ASSET_NAME);
    const crafts = {};
    incoming = { member: packet.MemberNumber, appearance: clone(appearance), crafts };
    try {
        const decoded = CraftingDecompressServerData(packet.Crafting);
        decoded.forEach((item, index) => { if (item?.Item === ASSET_NAME) crafts[index] = clone(item); });
    } catch (error) { Logger.warn("Cannot decode login crafts; appearance backup is still available", error); }
}
function setupPersistence(HookManager) {
    HookManager.hookFunction("LoginResponse", 10, (args, next) => {
        try { captureLogin(args[0]); } catch (error) { Logger.warn("Cannot capture login texture data", error); }
        loading = true;
        try { return next(args); }
        finally { loading = false; restorePlayerData(); }
    });
    for (const [name, save] of [["ServerPlayerAppearanceSync", backupAppearance], ["CraftingSaveServer", backupCrafts]]) {
        HookManager.hookFunction(name, 0, (args, next) => { save(); return next(args); });
    }
}
function persistenceAssetsReady() {
    if (typeof CraftingAssetsPopulate === "function" && typeof CraftingAssets !== "undefined") {
        CraftingAssets = CraftingAssetsPopulate();
    }
    assetsReady = true;
    return restorePlayerData();
}

/**
 * @sugarch/bc-mod-hook-manager v0.3.4
 *
 * Copyright (c) 2025 SugarChain Studio
 * License: MIT
 * https://github.com/SugarChain-Studio/sugarch-utilities
 * @preserve
 */
let t$1 = class t{constructor(t){this.hookMng=t,this.workList=[];}run(t,o){let i,n=false;for(const s of this.workList)if("inject"===s.value)s.work(t,o);else if("next"===s.value)i=o(t),n=true;else if("override"===s.value)i=s.work(t,o),n=true;else if("flag"===s.value){if(!s.flag)break;s.once&&(s.flag=false);}else if("check"===s.value&&!s.work(t,o))break;return n?i:o(t)}next(){return this.workList.push({value:"next"}),this}inject(t){return this.workList.push({value:"inject",work:t}),this}inside(t,{once:o=false,priority:i=1}={}){const n={value:"flag",flag:false,once:o};return this.hookMng.hookFunction(t,i,(t,o)=>{n.flag=true;const i=o(t);return n.flag=false,i}),this.workList.push(n),this}when(t){return this.workList.push({value:"check",work:t}),this}override(t){return this.workList.push({value:"override",work:t}),this}};let o$1;let i$1 = class i{static info(t){o$1?.info(t);}static warn(t){o$1?.warn(t);}static error(t){o$1?.error(t);}};let n$1 = class n{constructor(t=false){this.done=t,this.list=[];}run(){for(this.done=true;this.list.length>0;)this.list.shift()();}push(t){this.done?t():this.list.push(t);}};const s$1=new n$1,r$1=new n$1,e=new n$1,h$1=new n$1;function l$1(){return null!=globalThis.Player&&"number"==typeof globalThis.Player.MemberNumber}const u$1=new class{constructor(){this.mMod=void 0;}get mod(){return this.mMod}push(t,o){t.push(o);}initWithMod(t){this.mMod=t,h$1.run(),r$1.run();const o=()=>e.run();l$1()?o():this.mod.hookFunction("LoginResponse",0,(t,i)=>{i(t),l$1()&&o();}),s$1.run();}afterInit(t){this.push(s$1,t);}afterPlayerLogin(t){this.push(e,t);}patchFunction(t,o){this.push(h$1,()=>this.mod.patchFunction(t,o));}invokeOriginal(t,...o){return this.mod?this.mod.callOriginal(t,o):globalThis[t]?.(...o)}hookFunction(t,o,i){this.push(r$1,()=>this.mod.hookFunction(t,o,i));}progressiveHook(o,i=1){const n=new t$1(this);return this.hookFunction(o,i,(t,o)=>n.run(t,o)),n}insideFlag(t,o=1){const i={inside:false,args:void 0};return this.hookFunction(t,o,(t,o)=>{i.inside=true,i.args=t;const n=o(t);return i.inside=false,n}),i}hookPlayerFunction(t,o,i){var n;n=()=>this.mod.hookFunction(t,o,i),l$1()?e.push(n):n();}globalFunction(t,o){"function"!=typeof o&&i$1.warn("globalFunction: param is not a function"),null==globalThis[t]?globalThis[t]=o:globalThis[t]!=o&&i$1.warn(`globalFunction: ${t} is already defined`);}randomGlobalFunction(t,o){const i=t=>t+Math.random().toString(16).substring(2);let n=i(t);for(;null!=globalThis[n];)n=i(t);return globalThis[n]=o,n}setLogger(t){!function(t){o$1=t;}(t);}};

/**
 * @sugarch/bc-asset-manager v1.4.1
 *
 * Copyright (c) 2026 SugarChain Studio
 * License: MIT
 * https://github.com/SugarChain-Studio/sugarch-utilities
 * @preserve
 */
class t{constructor(e,t){this.fulfilled=e,this.value=t;}then(e,t){ void 0!==this.value?e(this.value):t?t(this.value):console.error("Promise rejected without handler",this.value);}static resolve(e){return new t(true,e)}static reject(e){return new t(false,e)}}const r={},s={},n={},o=[],i=(e,t)=>s[e]?.[t];function a(){return r}function c(){return s}let u;function l(e){return !!(e&&e.Asset&&i(e.Asset.Group.Name,e.Asset.Name))}const m=new Set(["ItemTorso","ItemTorso2"]),f={ItemTorso:m,ItemTorso2:m},h={},p={};function E(e){return (f[e]&&Array.from(f[e])||[e]).map(e=>d(e))}function d(e){return {name:e,group:AssetGroupGet("Female3DCG",e),groupDef:AssetFemale3DCG.find(t=>t.Group===e)||n[e]}}function A(e){return h[e]}class g{static add(e){for(const[t,r]of Object.entries(e))for(const[e,s]of Object.entries(r))E(t).forEach(({name:t})=>{AssetFemale3DCGExtended[t]||(AssetFemale3DCGExtended[t]={}),AssetFemale3DCGExtended[t][e]||(AssetFemale3DCGExtended[t][e]=s);});}static get value(){return AssetFemale3DCGExtended}}const I={};class N{static add(e,t){return 0===Object.keys(I).length&&AssetFemale3DCG.forEach(e=>{I[e.Group]||(I[e.Group]={});for(const t of e.Asset){const r=$(t);I[e.Group][r.Name]=r;}}),I[e]||(I[e]={}),I[e][t.Name]=t,I}static get value(){return I}}function $(e){return "string"==typeof e?{Name:e}:e}
/**
 * @sugarch/bc-mod-i18n v0.0.4
 *
 * Copyright (c) 2026 SugarChain Studio
 * License: MIT
 * https://github.com/SugarChain-Studio/sugarch-utilities
 * @preserve
 */function L(e,t){const r="TW"!==TranslationLanguage?TranslationLanguage:"CN";let s=e(r);return void 0!==s?s:(s="CN"===r?e("CN"):e("EN")||e("CN"),void 0!==s?s:t)}function R(e,t){return L(t=>e[t],t)}function O(e,t,r){return L(r=>e[r]?.[t],r)}function G(e,t,r,s){return L(s=>e[s]?.[t]?.[r],s)}const v=new class{constructor(){this.translateEntry=R,this.translateString=O,this.translateGroupedEntries=G;}},C={};function D(e,t,r){for(const[s,n]of Object.entries(r)){C[s]||(C[s]={});for(const[r,o]of Object.entries(n))C[s][`${e}${t}${r}`]=o;}}let S=false;function T(e){return e&&e.__esModule&&Object.prototype.hasOwnProperty.call(e,"default")?e.default:e}var y,F,w,b;function M(){if(F)return y;F=1;const e="object"==typeof process&&process.env&&process.env.NODE_DEBUG&&/\bsemver\b/i.test(process.env.NODE_DEBUG)?(...e)=>console.error("SEMVER",...e):()=>{};return y=e}function P$1(){if(b)return w;b=1;const e=Number.MAX_SAFE_INTEGER||9007199254740991;return w={MAX_LENGTH:256,MAX_SAFE_COMPONENT_LENGTH:16,MAX_SAFE_BUILD_LENGTH:250,MAX_SAFE_INTEGER:e,RELEASE_TYPES:["major","premajor","minor","preminor","patch","prepatch","prerelease"],SEMVER_SPEC_VERSION:"2.0.0",FLAG_INCLUDE_PRERELEASE:1,FLAG_LOOSE:2}}var _,j,x,U,k,B,X,V,W,H,z,Z={exports:{}};function J(){return _||(_=1,function(e,t){const{MAX_SAFE_COMPONENT_LENGTH:r,MAX_SAFE_BUILD_LENGTH:s,MAX_LENGTH:n}=P$1(),o=M(),i=(t=e.exports={}).re=[],a=t.safeRe=[],c=t.src=[],u=t.safeSrc=[],l=t.t={};let m=0;const f="[a-zA-Z0-9-]",h=[["\\s",1],["\\d",n],[f,s]],p=(e,t,r)=>{const s=(e=>{for(const[t,r]of h)e=e.split(`${t}*`).join(`${t}{0,${r}}`).split(`${t}+`).join(`${t}{1,${r}}`);return e})(t),n=m++;o(e,n,t),l[e]=n,c[n]=t,u[n]=s,i[n]=new RegExp(t,r?"g":void 0),a[n]=new RegExp(s,r?"g":void 0);};p("NUMERICIDENTIFIER","0|[1-9]\\d*"),p("NUMERICIDENTIFIERLOOSE","\\d+"),p("NONNUMERICIDENTIFIER",`\\d*[a-zA-Z-]${f}*`),p("MAINVERSION",`(${c[l.NUMERICIDENTIFIER]})\\.(${c[l.NUMERICIDENTIFIER]})\\.(${c[l.NUMERICIDENTIFIER]})`),p("MAINVERSIONLOOSE",`(${c[l.NUMERICIDENTIFIERLOOSE]})\\.(${c[l.NUMERICIDENTIFIERLOOSE]})\\.(${c[l.NUMERICIDENTIFIERLOOSE]})`),p("PRERELEASEIDENTIFIER",`(?:${c[l.NONNUMERICIDENTIFIER]}|${c[l.NUMERICIDENTIFIER]})`),p("PRERELEASEIDENTIFIERLOOSE",`(?:${c[l.NONNUMERICIDENTIFIER]}|${c[l.NUMERICIDENTIFIERLOOSE]})`),p("PRERELEASE",`(?:-(${c[l.PRERELEASEIDENTIFIER]}(?:\\.${c[l.PRERELEASEIDENTIFIER]})*))`),p("PRERELEASELOOSE",`(?:-?(${c[l.PRERELEASEIDENTIFIERLOOSE]}(?:\\.${c[l.PRERELEASEIDENTIFIERLOOSE]})*))`),p("BUILDIDENTIFIER",`${f}+`),p("BUILD",`(?:\\+(${c[l.BUILDIDENTIFIER]}(?:\\.${c[l.BUILDIDENTIFIER]})*))`),p("FULLPLAIN",`v?${c[l.MAINVERSION]}${c[l.PRERELEASE]}?${c[l.BUILD]}?`),p("FULL",`^${c[l.FULLPLAIN]}$`),p("LOOSEPLAIN",`[v=\\s]*${c[l.MAINVERSIONLOOSE]}${c[l.PRERELEASELOOSE]}?${c[l.BUILD]}?`),p("LOOSE",`^${c[l.LOOSEPLAIN]}$`),p("GTLT","((?:<|>)?=?)"),p("XRANGEIDENTIFIERLOOSE",`${c[l.NUMERICIDENTIFIERLOOSE]}|x|X|\\*`),p("XRANGEIDENTIFIER",`${c[l.NUMERICIDENTIFIER]}|x|X|\\*`),p("XRANGEPLAIN",`[v=\\s]*(${c[l.XRANGEIDENTIFIER]})(?:\\.(${c[l.XRANGEIDENTIFIER]})(?:\\.(${c[l.XRANGEIDENTIFIER]})(?:${c[l.PRERELEASE]})?${c[l.BUILD]}?)?)?`),p("XRANGEPLAINLOOSE",`[v=\\s]*(${c[l.XRANGEIDENTIFIERLOOSE]})(?:\\.(${c[l.XRANGEIDENTIFIERLOOSE]})(?:\\.(${c[l.XRANGEIDENTIFIERLOOSE]})(?:${c[l.PRERELEASELOOSE]})?${c[l.BUILD]}?)?)?`),p("XRANGE",`^${c[l.GTLT]}\\s*${c[l.XRANGEPLAIN]}$`),p("XRANGELOOSE",`^${c[l.GTLT]}\\s*${c[l.XRANGEPLAINLOOSE]}$`),p("COERCEPLAIN",`(^|[^\\d])(\\d{1,${r}})(?:\\.(\\d{1,${r}}))?(?:\\.(\\d{1,${r}}))?`),p("COERCE",`${c[l.COERCEPLAIN]}(?:$|[^\\d])`),p("COERCEFULL",c[l.COERCEPLAIN]+`(?:${c[l.PRERELEASE]})?`+`(?:${c[l.BUILD]})?(?:$|[^\\d])`),p("COERCERTL",c[l.COERCE],true),p("COERCERTLFULL",c[l.COERCEFULL],true),p("LONETILDE","(?:~>?)"),p("TILDETRIM",`(\\s*)${c[l.LONETILDE]}\\s+`,true),t.tildeTrimReplace="$1~",p("TILDE",`^${c[l.LONETILDE]}${c[l.XRANGEPLAIN]}$`),p("TILDELOOSE",`^${c[l.LONETILDE]}${c[l.XRANGEPLAINLOOSE]}$`),p("LONECARET","(?:\\^)"),p("CARETTRIM",`(\\s*)${c[l.LONECARET]}\\s+`,true),t.caretTrimReplace="$1^",p("CARET",`^${c[l.LONECARET]}${c[l.XRANGEPLAIN]}$`),p("CARETLOOSE",`^${c[l.LONECARET]}${c[l.XRANGEPLAINLOOSE]}$`),p("COMPARATORLOOSE",`^${c[l.GTLT]}\\s*(${c[l.LOOSEPLAIN]})$|^$`),p("COMPARATOR",`^${c[l.GTLT]}\\s*(${c[l.FULLPLAIN]})$|^$`),p("COMPARATORTRIM",`(\\s*)${c[l.GTLT]}\\s*(${c[l.LOOSEPLAIN]}|${c[l.XRANGEPLAIN]})`,true),t.comparatorTrimReplace="$1$2$3",p("HYPHENRANGE",`^\\s*(${c[l.XRANGEPLAIN]})\\s+-\\s+(${c[l.XRANGEPLAIN]})\\s*$`),p("HYPHENRANGELOOSE",`^\\s*(${c[l.XRANGEPLAINLOOSE]})\\s+-\\s+(${c[l.XRANGEPLAINLOOSE]})\\s*$`),p("STAR","(<|>)?=?\\s*\\*"),p("GTE0","^\\s*>=\\s*0\\.0\\.0\\s*$"),p("GTE0PRE","^\\s*>=\\s*0\\.0\\.0-0\\s*$");}(Z,Z.exports)),Z.exports}function Y(){if(X)return B;X=1;const e=M(),{MAX_LENGTH:t,MAX_SAFE_INTEGER:r}=P$1(),{safeRe:s,t:n}=J(),o=function(){if(x)return j;x=1;const e=Object.freeze({loose:true}),t=Object.freeze({});return j=r=>r?"object"!=typeof r?e:r:t}(),{compareIdentifiers:i}=function(){if(k)return U;k=1;const e=/^[0-9]+$/,t=(t,r)=>{const s=e.test(t),n=e.test(r);return s&&n&&(t=+t,r=+r),t===r?0:s&&!n?-1:n&&!s?1:t<r?-1:1};return U={compareIdentifiers:t,rcompareIdentifiers:(e,r)=>t(r,e)},U}();class a{constructor(i,c){if(c=o(c),i instanceof a){if(i.loose===!!c.loose&&i.includePrerelease===!!c.includePrerelease)return i;i=i.version;}else if("string"!=typeof i)throw new TypeError(`Invalid version. Must be a string. Got type "${typeof i}".`);if(i.length>t)throw new TypeError(`version is longer than ${t} characters`);e("SemVer",i,c),this.options=c,this.loose=!!c.loose,this.includePrerelease=!!c.includePrerelease;const u=i.trim().match(c.loose?s[n.LOOSE]:s[n.FULL]);if(!u)throw new TypeError(`Invalid Version: ${i}`);if(this.raw=i,this.major=+u[1],this.minor=+u[2],this.patch=+u[3],this.major>r||this.major<0)throw new TypeError("Invalid major version");if(this.minor>r||this.minor<0)throw new TypeError("Invalid minor version");if(this.patch>r||this.patch<0)throw new TypeError("Invalid patch version");u[4]?this.prerelease=u[4].split(".").map(e=>{if(/^[0-9]+$/.test(e)){const t=+e;if(t>=0&&t<r)return t}return e}):this.prerelease=[],this.build=u[5]?u[5].split("."):[],this.format();}format(){return this.version=`${this.major}.${this.minor}.${this.patch}`,this.prerelease.length&&(this.version+=`-${this.prerelease.join(".")}`),this.version}toString(){return this.version}compare(t){if(e("SemVer.compare",this.version,this.options,t),!(t instanceof a)){if("string"==typeof t&&t===this.version)return 0;t=new a(t,this.options);}return t.version===this.version?0:this.compareMain(t)||this.comparePre(t)}compareMain(e){return e instanceof a||(e=new a(e,this.options)),i(this.major,e.major)||i(this.minor,e.minor)||i(this.patch,e.patch)}comparePre(t){if(t instanceof a||(t=new a(t,this.options)),this.prerelease.length&&!t.prerelease.length)return  -1;if(!this.prerelease.length&&t.prerelease.length)return 1;if(!this.prerelease.length&&!t.prerelease.length)return 0;let r=0;do{const s=this.prerelease[r],n=t.prerelease[r];if(e("prerelease compare",r,s,n),void 0===s&&void 0===n)return 0;if(void 0===n)return 1;if(void 0===s)return  -1;if(s!==n)return i(s,n)}while(++r)}compareBuild(t){t instanceof a||(t=new a(t,this.options));let r=0;do{const s=this.build[r],n=t.build[r];if(e("build compare",r,s,n),void 0===s&&void 0===n)return 0;if(void 0===n)return 1;if(void 0===s)return  -1;if(s!==n)return i(s,n)}while(++r)}inc(e,t,r){if(e.startsWith("pre")){if(!t&&false===r)throw new Error("invalid increment argument: identifier is empty");if(t){const e=`-${t}`.match(this.options.loose?s[n.PRERELEASELOOSE]:s[n.PRERELEASE]);if(!e||e[1]!==t)throw new Error(`invalid identifier: ${t}`)}}switch(e){case "premajor":this.prerelease.length=0,this.patch=0,this.minor=0,this.major++,this.inc("pre",t,r);break;case "preminor":this.prerelease.length=0,this.patch=0,this.minor++,this.inc("pre",t,r);break;case "prepatch":this.prerelease.length=0,this.inc("patch",t,r),this.inc("pre",t,r);break;case "prerelease":0===this.prerelease.length&&this.inc("patch",t,r),this.inc("pre",t,r);break;case "release":if(0===this.prerelease.length)throw new Error(`version ${this.raw} is not a prerelease`);this.prerelease.length=0;break;case "major":0===this.minor&&0===this.patch&&0!==this.prerelease.length||this.major++,this.minor=0,this.patch=0,this.prerelease=[];break;case "minor":0===this.patch&&0!==this.prerelease.length||this.minor++,this.patch=0,this.prerelease=[];break;case "patch":0===this.prerelease.length&&this.patch++,this.prerelease=[];break;case "pre":{const e=Number(r)?1:0;if(0===this.prerelease.length)this.prerelease=[e];else {let s=this.prerelease.length;for(;--s>=0;)"number"==typeof this.prerelease[s]&&(this.prerelease[s]++,s=-2);if(-1===s){if(t===this.prerelease.join(".")&&false===r)throw new Error("invalid increment argument: identifier already exists");this.prerelease.push(e);}}if(t){let s=[t,e];false===r&&(s=[t]),0===i(this.prerelease[0],t)?isNaN(this.prerelease[1])&&(this.prerelease=s):this.prerelease=s;}break}default:throw new Error(`invalid increment argument: ${e}`)}return this.raw=this.format(),this.build.length&&(this.raw+=`+${this.build.join(".")}`),this}}return B=a}var Q,q,K,ee,te=T(function(){if(z)return H;z=1;const e=function(){if(W)return V;W=1;const e=Y();return V=(t,r,s=false)=>{if(t instanceof e)return t;try{return new e(t,r)}catch(e){if(!s)return null;throw e}}}();return H=(t,r)=>{const s=e(t,r);return s?s.version:null}}());var re=function(){if(ee)return K;ee=1;const e=function(){if(q)return Q;q=1;const e=Y();return Q=(t,r,s)=>new e(t,s).compare(new e(r,s)),Q}();return K=(t,r,s)=>e(t,r,s)<0,K}(),se=T(re);
/**
 * @sugarch/bc-mod-utility v0.2.11
 *
 * Copyright (c) 2026 SugarChain Studio
 * License: MIT
 * https://github.com/SugarChain-Studio/sugarch-utilities
 * @preserve
 */
function ne(e){return globalThis[e]}let oe=class e{static _initStorage(){var e,t;ne(this._namespace)||(e=this._namespace,t={},globalThis[e]=t);}static get(e,t){this._initStorage();const r=ne(this._namespace);return e in r||(r[e]=t()),r[e]}static getMayOverride(e,t){this._initStorage();const r=ne(this._namespace);return r[e]=t(r[e]),r[e]}static getByVersion(e,t,r,s){if(this._initStorage(),!te(t))throw new Error(`Invalid version for ${e}: ${t}`);const n=ne(this._namespace),o=`${e}.__Version`,i=n[e],a=n[o];return i?a&&!se(a,t)||(n[e]=s(a,i),n[o]=t):(n[e]=r(i),n[o]=t),n[e]}static set(e,t){this._initStorage(),ne(this._namespace)[e]=t;}static has(e){return this._initStorage(),e in ne(this._namespace)}static delete(e){this._initStorage();const t=ne(this._namespace);return e in t&&delete t[e]}static setImplementation(t){const r=["get","set","has","delete"];for(const s of r){if("function"!=typeof t[s])throw new Error(`Implementation must provide a '${s}' function`);e[s]=t[s];}}static createNamespace(t){return {get:(r,s)=>e.get(`${t}.${r}`,s),getMayOverride:(r,s)=>e.getMayOverride(`${t}.${r}`,s),set:(r,s)=>e.set(`${t}.${r}`,s),has:r=>e.has(`${t}.${r}`),delete:r=>e.delete(`${t}.${r}`)}}};oe._namespace="__BC_LUZI_GLOBALS__";const ie=oe.createNamespace("OnceFlag");function ae(e,t){ie.get(e,()=>false)||(ie.set(e,true),t());}function ce(e){return new Promise(t=>setTimeout(t,e))}let ue=class{static get emptyImage(){return "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACXBIWXMAAC4jAAAuIwF4pT92AAAAG3RFWHRTb2Z0d2FyZQBDZWxzeXMgU3R1ZGlvIFRvb2zBp+F8AAAADUlEQVQI12P4//8/AwAI/AL+XJ/P2gAAAABJRU5ErkJggg=="}static assetPreviewIconPath(e){const t="Asset"in e?e.Asset:e;return `${AssetGetPreviewPath(t)}/${t.Name}.png`}static activityPreviewIconPath(e){return `Assets/Female3DCG/Activity/${("Activity"in e?e.Activity:e).Name}.png`}};class le{get globalFuncName(){return this._globalFuncName}constructor(e,t){this.functions=[],this._globalFuncName=`${e}_${Math.random().toString(16).substring(2)}`,this.functions.push((e,...r)=>t(...r)),globalThis[this._globalFuncName]=(...e)=>this.run(...e);}register(e){return this.functions.push(e),this}run(...e){let t;for(const r of this.functions)t=r(t,...e);return t}}function me(e,t,r){return oe.get(e,()=>{const s=new le(e,t);return r?.(s),s})}function fe(e){return v.translateEntry(e,e.CN)}function he(e,t){return e?e.CN?e:{...e,CN:t}:{CN:t}}function pe(e,t,r){const s={};for(const[n,o]of Object.entries(r))o[e]?.[t]&&(s[n]=o[e][t]);return s}function Ee(e,t,r){const s={};for(const[n,o]of Object.entries(r))o[e]?.[t]&&(s[n]=o[e][t]);return s}const de={},Ae={};class ge{static setAsset(e,t,r){Object.entries(r).forEach(([r,s])=>{const n=r;de[n]||(de[n]={}),de[n][e]||(de[n][e]={}),de[n][e][t]=s;});}static setGroup(e,t){Object.entries(t).forEach(([t,r])=>{const s=t;Ae[s]||(Ae[s]={}),Ae[s][e]=r;});}}function Ie(e,t){e.Description=t;}function Ne(){Object.values(a()).forEach(e=>Ie(e,function(e){return v.translateString(Ae,e,e.replace(/_.*?Luzi$/,""))}(e.Name))),Object.values(c()).map(e=>Object.values(e)).flat().forEach(e=>Ie(e,function(e,t){return v.translateGroupedEntries(de,e,t,t.replace(/_.*?Luzi$/,""))}(e.Group.Name,e.Name))),Object.entries(c()).map(([e,t])=>({group:A(e),asset:t})).filter(({group:e})=>!!e).map(({group:e,asset:t})=>Object.entries(t).map(([t,r])=>({asset:r,fromAsset:AssetGet("Female3DCG",e,t)}))).flat().filter(({fromAsset:e})=>!!e).forEach(({asset:e,fromAsset:t})=>Ie(e,t.Description));const e=TextAllScreenCache.get(AssetStringsPath),t=e=>{const t=p,r=new Set,s=AssetGroup.map(e=>e.Name).sort((e,t)=>t.length-e.length);Object.entries(e.cache).forEach(([n,o])=>{if(r.has(n))return;const i=s.find(e=>n.startsWith(e));if(!i)return;r.add(n);const a=t[i];if(!a)return;const c=n.slice(i.length);a.forEach(t=>{const r=t+c;e.cache[r]||(e.cache[r]=o);});});};e&&(e.loaded?t(e):e.rebuildListeners.push(e=>e&&t(e)));}let $e=false;const Le=new Map,Re=new Map;let Oe,Ge,ve;function Ce(e,t,r){const s=e.get(t);if(s){const n=r.noOverride?{...r.desc,...s.desc}:{...s.desc,...r.desc},o=r.noOverride?s.fallback:r.fallback;e.set(t,{desc:n,fallback:o,noOverride:r.noOverride});}else e.set(t,r);}function De(e,t,r,s=false){s&&Le.has(e)||Ce(Le,e,{desc:t,fallback:r,noOverride:s});}function Se(e,t,r,s=false){s&&Re.has(e)||Ce(Re,e,{desc:t,fallback:r,noOverride:s});}function Te(e){const t={};for(const[r,s]of Object.entries(e))for(const[e,n]of Object.entries(s))t[e]||(t[e]={}),t[e][r]=n;return Object.entries(t).reduce((e,[t,r])=>(e.push({key:t,value:r}),e),[])}function ye(e,t,{entries:r,noOverride:s}={}){const n=function(e){if(!e)return e=>({CN:e});const t={};for(const[r,s]of Object.entries(e))for(const[e,n]of Object.entries(s))t[e]||(t[e]={}),t[e][r]=n;return e=>t[e]||{CN:e}}(r),o=new Set;t.Layer?.filter(e=>!e.CopyLayerColor&&(e.AllowColorize??true)&&!e.HideColoring).forEach(({Name:r,ColorGroup:i})=>{r?De(`${e}${t.Name}${r}`,n(r),r,!!s):De(`${e}${t.Name}`,{CN:t.Name.replace(/_.*?Luzi$/,"")},t.Name,!!s),i&&o.add(i);}),o.forEach(r=>Se(`${e}${t.Name}${r}`,n(r),r,!!s));}function Fe(){me("LayerNameInject",()=>{},t=>u$1.patchFunction("ItemColorLoad",(()=>{const resolve=n=>n.split(".").reduce((o,k)=>o?.[k],globalThis);const original=globalThis.bcModSdk?.getPatchingInfo?.().get("ItemColorLoad")?.original;const source=String(original??resolve("ItemColorLoad")??"");const result={};for(const [key,value] of Object.entries({"ItemColorGroupNames = new TextCache(`Assets/ColorGroups.csv`);":`ItemColorGroupNames = new TextCache(\`Assets/ColorGroups.csv\`);${t.globalFuncName}(()=>ItemColorLayerNames, ()=>ItemColorGroupNames);`})){if(source.includes(key))result[key]=value;else console.debug("[ShuangAssets] bc-asset-manager 补丁锚点已失效，已跳过",key);}return result;})())).register((e,t,r)=>{Oe=t,Ge=r;}),u$1.hookFunction("ItemColorLoad",0,(e,t)=>{const r=t(e),s=Oe?.();var n;s&&s.cache&&(n=s,Le.forEach((e,t)=>{n.cache[t]&&e.noOverride||(n.cache[t]=v.translateEntry(e.desc,e.fallback));}));const o=Ge?.();return o&&o.cache&&function(e){Re.forEach((t,r)=>{e.cache[r]&&t.noOverride||(e.cache[r]=v.translateEntry(t.desc,t.fallback));});}(o),r});}class we{static info(e){ve?.info(e);}static warn(e){ve?.warn(e);}static error(e){ve?.error(e);}}let be=false;const Me=[];function Pe(e){be?e():Me.push(e);}const _e=[];let je=false;function xe(e){je?e():_e.push(e);}const Ue={};const ke={};function Be(e,t){const r=AssetGroupGet("Female3DCG",e);be&&r?t(r):(ke[e]||(ke[e]=[]),ke[e].push(t));}let Xe=false;const Ve=[];function We(e){Xe?e():Ve.push(e);}const He=new Set;function ze(t={start:"Start loading",end:"Loading completed, time usage: "}){const r=async()=>{we.info(t.start);const e=Date.now();for(!function(){for(;Me.length>0;)Me.shift()();}(),be=true,function(){for(;_e.length>0;)_e.shift()();}(),je=true,AssetGroup.forEach(e=>function(e){if(Ue[e.Name])for(;Ue[e.Name].length>0;)Ue[e.Name].shift()(e);}(e)),AssetGroup.forEach(e=>function(e){if(ke[e.Name])for(;ke[e.Name].length>0;)ke[e.Name].shift()(e);}(e)),CraftingAssets=CraftingAssetsPopulate(),Xe=true;Ve.length>0;)Ve.shift()();const r=Date.now();we.info(`${t.end} ${r-e}ms`);};AssetGroup.length>50?r():u$1.progressiveHook("AssetLoadAll",1).next().inject(()=>r());}function Ze(r,n,{extendedConfig:i,translation:a,dynamicName:u,preimage:l,noMirror:m,layerNames:f,assetStrings:h}={}){!function(e,t){const r=AssetGroupGet("Female3DCG",e);be&&r?t(r):(Ue[e]||(Ue[e]=[]),Ue[e].push(t));}(r,e=>{N.add(e.Name,n),i&&g.add(i);});const p=r;!function(e,t,r){const s=r=>{const n=t?[d(e)]:E(e),o=n.find(({group:e})=>!e);if(o)return He.has(o.name)?void console.error(`[AssetManager] Required group "${o.name}" not found`):(He.add(o.name),void Be(o.name,()=>s(r)));n.forEach(({group:e,groupDef:t})=>r(e,t));};be?s(r):Be(e,()=>s(r));}(r,!!m,(r,i)=>{const m=r.Name,E=$(n),d=AssetResolveCopyConfig.AssetDefinition(E,m,N.value);if(!d)return;const A=he(a,d.Name.replace(/_.*?Luzi$/,""));void 0!==c()[m]?.[E.Name]&&console.warn(`[AssetManager] Asset {${m}:${E.Name}} already existed!`),function(...[r,n,o,i]){u$1.invokeOriginal("AssetAdd",r,n,o,i);const a=r.Name,c=n.Name;s[a]||(s[a]={});const u=AssetGet("Female3DCG",a,c);return u?(s[a][c]=u,t.resolve(u)):t.reject(`Asset ${a}:${c} not found`)}(r,d,g.value,i).then(e=>{if(e.DynamicGroupName===e.Group.Name&&(e.DynamicGroupName=u||p),l){const t=AssetGet("Female3DCG",l.Name,d.Name);t&&(e.Description=t.Description,e.DynamicGroupName=t.DynamicGroupName,["ScriptDraw","BeforeDraw","AfterDraw"].filter(e=>t[`Dynamic${e}`]).forEach(e=>function(e,t,r,s){const n=`Assets${t}${r.Name}${s}`,o=`Assets${e}${r.Name}${s}`;globalThis[n]&&(globalThis[o]=globalThis[n]);}(m,l.Name,d,e)));}else e.Description=fe(A),function(e,t){o.push({name:e,asset:t});}(d.Name,e),ye(e.DynamicGroupName,d,{entries:f,noOverride:!f});h&&D(e.Group.Name,e.Name,h);}),ge.setAsset(m,d.Name,A);});}const Je={};const Ye={};function Qe(e,t,r){if(!e.DialogPrefix){const s=`${t}${r}`;if("modular"===e.Archetype)return {DialogPrefix:{Header:`${s}Select`,Module:`${s}Module`,Option:`${s}Option`,Chat:`${s}Set`}};if("typed"===e.Archetype)return {DialogPrefix:{Header:`${s}Select`,Option:s,Chat:`${s}Set`,Npc:s}}}return {}}function qe(s,{translation:o,dynamicName:i,preimage:a}={}){Pe(()=>{const c=he(o,s.Group.replace(/_.*?Luzi$/,""));((function(...[s,o]){const i=u$1.invokeOriginal("AssetGroupAdd",s,o);return r[i.Name]=i,n[i.Name]=o,t.resolve(i)}))("Female3DCG",s).then(e=>{e.Description=fe(c),i&&(e.DynamicGroupName=i);const t=(()=>{if(!a)return;const e=AssetFemale3DCGExtended[a.Name];if(!e)return;const t={};for(const[r,s]of Object.entries(e))t[r]={Archetype:s.Archetype,CopyConfig:{GroupName:a.Name,AssetName:r},...Qe(s,a.Name,r)};return {[s.Group]:t}})();s.Asset.forEach(e=>{const r=$(e);if(t&&a){const e=Ye[a.Name]?.[r.Name];e&&We(()=>{const n=AssetGet("Female3DCG",s.Group,r.Name);n&&AssetBuildExtended(n,e,t,null,false);});}Ze(s.Group,r,{dynamicName:i,preimage:a,extendedConfig:t});});}),ge.setGroup(s.Group,c);});}Pe(()=>{let t=false;u$1.hookFunction("AssetBuildExtended",0,(e,r)=>{if(t){const[t,r]=e;return Ye[t.Group.Name]??={},Ye[t.Group.Name][t.Name]=r,null}return r(e)}),t=true,u$1.invokeOriginal("ExtendedItemManualRegister"),t=false;});const Ke=new Set;function et(e,t,r,s){const n=()=>{const o=AssetFemale3DCG.find(e=>e.Group===t)||a()[t],i=AssetGroupGet("Female3DCG",t),c=AssetFemale3DCGExtended[t];if(!o||!i)return Ke.has(t)?void console.error(`[AssetManager] Group ${t} not found`):(Ke.add(t),void xe(n));var u,l;l=e,f[u=t]||(f[u]=new Set([u])),f[u].add(l),p[u]||(p[u]=new Set),p[u].add(l),h[l]=u;const m=he(r,e.replace(/_.*?Luzi$/,""));qe({...o,...s,Group:e,Default:false,Random:false},{translation:m,dynamicName:o.DynamicGroupName||o.Group,preimage:i}),AssetFemale3DCGExtended[e]=c;};xe(n);}function tt(){let t=false;u$1.hookFunction("DialogInventoryBuild",0,(e,r)=>{e[2]||(t="permissions"!==DialogMenuMode);const s=r(e);return "items"!==DialogMenuMode&&null!==DialogMenuMode||!u||e[0].IsPlayer()||u(e[0])||(DialogInventory=DialogInventory.filter(e=>!l(e))),s});const r=(t,r,s)=>{const n=h[s];return !!n&&u$1.invokeOriginal("InventoryAvailable",t,r,n)};u$1.hookFunction("DialogInventoryAdd",10,(e,s)=>{const n=s(e);if(!t)return n;t=false;const o=e[1].Asset.Group.Name,i=new Set(DialogInventory.map(e=>e.Asset.Name)),a=c()[o];return a?(Object.entries(a).filter(([e])=>!i.has(e)).filter(([t,s])=>s.Value>=0||r(e[0],t,o)).forEach(([t,r])=>DialogInventoryAdd(e[0],{Asset:r},false)),n):n});const s=[u$1.insideFlag("CharacterAppearanceValidate"),u$1.insideFlag("CraftingItemListBuild"),u$1.insideFlag("WardrobeFastLoad"),u$1.insideFlag("CraftingValidate")];u$1.hookFunction("InventoryAvailable",0,(...[e,t])=>s.some(e=>e.inside)&&!(!function(e,t){const r=i(e,t);return !!r&&r.Value>=0}(e[2],e[1])&&!r(...e))||t(e));}let rt,st=false;function nt(t){rt=t,st||(st=true,u$1.hookFunction("ValidationResolveRemoveDiff",1,(e,t)=>{const[r,s]=e;return s.C.IsPlayer()&&!s.fromModUser&&i(r.Asset.Group.Name,r.Asset.Name)?{item:r,valid:false}:t(e)}),u$1.hookFunction("ValidationResolveSwapDiff",1,(e,t)=>{const[r,s,n]=e;return n.C.IsPlayer()&&!n.fromModUser&&i(r.Asset.Group.Name,r.Asset.Name)?{item:r,valid:false}:t(e)}),u$1.hookFunction("ValidationResolveAppearanceDiff",1,(e,t)=>(rt&&(e[3].fromModUser=rt(e[3])),t(e))));}
/**
 * @sugarch/bc-image-mapping v2.2.1
 *
 * Copyright (c) 2026 SugarChain Studio
 * License: MIT
 * https://github.com/SugarChain-Studio/sugarch-utilities
 * @preserve
 */function ot(e,t){const r=new Set;let s=e;for(;t[s];){if(r.has(s))return console.warn(`Circular dependency detected during resolution: ${s}`),"";r.add(s),s=t[s];}return s}function it(e){const t={};for(const r of Object.keys(e)){const s=ot(r,e);if(!s)return console.warn(`Circular dependency detected during optimization: ${r}`),null;t[r]=s;}return t}class at{constructor(e,t){this.path=e,this.storage=t;}map(e){const t=Array.isArray(e)?e:[e],r={};for(const e of t)r[e]=this.path;return this.storage.addImgMapping(r),this}resolve(e){return this.storage.addImgMapping({[this.path]:e}),this}}const ct=new class{constructor(){this.basic={},this.custom={},this.customSrc={};}addImgMapping(e){const t={...this.customSrc,...e},r=it(t);r?(this.customSrc=t,this.custom=r):console.warn("Failed to add mappings due to circular dependencies.");}rebuildCustomMapping(){const e=it(this.customSrc);e?this.custom=e:console.warn("Failed to rebuild mappings due to circular dependencies.");}migrateTo(e){e.customSrc={...e.customSrc,...this.customSrc},e.basic={...e.basic,...this.basic},e.rebuildCustomMapping(),this.customSrc=e.customSrc,this.basic=e.basic,this.custom=e.custom;}setBasicImgMapping(e){this.basic={...e,...this.basic};}mapImgSrc(e){if("string"!=typeof e)return e;if(!e.endsWith(".png"))return e;if(e.startsWith("blob:"))return e;if(e.startsWith("data:"))return e;if(e.startsWith("http:"))return e;if(e.startsWith("https:"))return e;if(e.startsWith("@nomap/"))return e;const t=e.startsWith("./")?e.slice(2):e;let r=t;return this.custom[r]&&(r=this.custom[r]),this.basic[r]&&(r=this.basic[r]),r!==t?r:e}mapImg(e,t){let r=e;r.startsWith("data:image")||r.startsWith("http")||(this.custom[r]&&(r=this.custom[r]),this.basic[r]&&(r=this.basic[r]),r!==e&&t(r));}};class ut{constructor(){ae("ImgMappingOnce.GLDrawLoadImage.crossOrigin",()=>{u$1.patchFunction("GLDrawLoadImage",(()=>{const resolve=n=>n.split(".").reduce((o,k)=>o?.[k],globalThis);const original=globalThis.bcModSdk?.getPatchingInfo?.().get("GLDrawLoadImage")?.original;const source=String(original??resolve("GLDrawLoadImage")??"");const result={};for(const [key,value] of Object.entries({"\tImg.src = url;":'\tImg.crossOrigin = "Anonymous";\n\t\t\tImg.src = url;',"\ttmpImg.src = url;":'\ttmpImg.crossOrigin = "Anonymous";\n\t\t\ttmpImg.src = url;'})){if(source.includes(key))result[key]=value;else console.debug("[ShuangAssets] bc-asset-manager 补丁锚点已失效，已跳过",key);}return result;})());}),["DrawImageEx","DrawImageResize","GLDrawImage","DrawGetImage"].forEach(t=>{u$1.hookFunction(t,10,(e,t)=>(e[0]=ct.mapImgSrc(e[0]),t(e)));}),ae("ImgMappingOnce.nomap",()=>{["DrawImageEx","DrawImageResize","GLDrawImage","DrawGetImage"].forEach(t=>{u$1.hookFunction(t,0,(e,t)=>("string"==typeof e[0]&&e[0].startsWith("@nomap/")&&(e[0]=e[0].substring(7)),t(e)));});}),u$1.hookFunction("GLDrawLoadTextureAlphaMask",0,(e,t)=>(Array.isArray(e[5])&&(e[5]=e[5].map(e=>({...e,Url:ct.mapImgSrc(e.Url)}))),t(e))),(async()=>{await function(e,t=100){return (async()=>{for(;!e();)await ce(t);})()}(()=>void 0!==globalThis.ElementButton),u$1.hookFunction("ElementButton.CreateForAsset",0,(e,t)=>(ct.mapImg(ue.assetPreviewIconPath(e[1]),t=>{e[4]={...e[4],image:t};}),t(e))),u$1.hookFunction("ElementButton.CreateForActivity",0,(e,t)=>{const r=e[1],s=e[4]?.image??(r.Item?ue.assetPreviewIconPath(r.Item.Asset):`Assets/Female3DCG/Activity/${r.Activity.Name}.png`);return ct.mapImg(s,t=>{e[4]={...e[4],image:t};}),t(e)}),u$1.hookFunction("ElementButton.Create",0,(e,t)=>{if(e[0]?.startsWith("dialog-inventory")){const t=e[2];t?.icons&&(t.icons=t.icons.map(e=>{if("string"==typeof e&&e.endsWith("Padlock")){const t=`Assets/Female3DCG/ItemMisc/Preview/${e}.png`,r=ct.mapImgSrc(t);if(r!==t)return {name:e,iconSrc:r,tooltipText:InterfaceTextGet("PreviewIconPadlock").replace("AssetName",AssetGet("Female3DCG","ItemMisc",e)?.Description??e)}}return e}));}if(e[0]?.startsWith("dialog-expression-button-grid-Emoticon")){const t=e[2];t?.image&&(t.image=ct.mapImgSrc(t.image));}return t(e)});})();}get storage(){return ct}addImgMapping(e){ct.addImgMapping(e);}setBasicImgMapping(e){ct.setBasicImgMapping(e);}createVirtualPath(e){return new at(e,ct)}}const lt=oe.get("ImageMapping@2.2.1",()=>new ut);const mt=new class{addAsset(e,t,r,s,n=false){if(r){Ze(e,t,{extendedConfig:{[e]:{[t.Name]:r}},translation:s,noMirror:n});}else Ze(e,t,{translation:s,noMirror:n});}addAssetWithConfig(e,t,r){const s=(e,t,r)=>{const s=Array.isArray(e)?e:[e],n={[t.Name]:r.extended},o={translation:r.translation,noMirror:r.noMirror,layerNames:r.layerNames,...r.extended?{extendedConfig:Object.fromEntries(s.map(e=>[e,n]))}:{},assetStrings:r.assetStrings};for(const e of s)Ze(e,t,o);};if(function(e){return Array.isArray(e)&&(0===e.length||Array.isArray(e[0])&&3===e[0].length)}(e))for(const[t,r,n]of e)s(t,r,n);else if(t&&Array.isArray(t))for(const[r,n]of t)s(e,r,n);else t&&r&&s(e,t,r);}addGroupedAssetsWithConfig(e,t,r){for(const[s,n]of Object.entries(e))for(const e of n){const n=s;Ze(n,e,{translation:Ee(n,e.Name,t),layerNames:pe(n,e.Name,r)});}}addGroupedAssets(e,t,r){for(const[s,n]of Object.entries(e))for(const e of n){const n=s,o=t&&Ee(n,e.Name,t);Ze(n,e,{extendedConfig:r&&r[n]?.[e.Name]&&{[n]:{[e.Name]:r[n][e.Name]}},translation:o});}}addGroupedConfig(e){!function(e){e&&g.add(e);}(e);}modifyAsset(e,t,r){!function(e,t,r){"string"==typeof e&&(e=[e]);for(const s of e){const e=n=>{const o=AssetGet("Female3DCG",n.Name,t);if(o)r(n,o);else {if(Je[s]||(Je[s]=new Set),Je[s].has(t))return void console.error(`[AssetManager] Asset ${s}:${t} not found`);Je[s].add(t),Be(s,e);}};Be(s,e);}}(e,t,r);}supplyExtended(t,r,s,n){!function(t,r,s,n){We(()=>{const o=Array.isArray(t)?t:[t];for(const t of o){const o=AssetGet("Female3DCG",t,r);o?g.value[t]?.[r]?console.warn(`[AssetManager] Asset {${t}:${r}} already has extended config!`):(g.add({[t]:{[r]:s}}),u$1.invokeOriginal("AssetBuildExtended",o,s,g.value),D(o.Group.Name,o.Name,n)):console.error(`[AssetManager] Asset {${t}:${r}} not found`);}});}(t,r,s,n);}modifyAssetLayers(e,t){!function(e,t){We(()=>{Asset.filter(e).forEach(e=>{e.Layer.forEach(r=>t(e,r));});});}(e,t);}modifyGroup(e,t){!function(e,t){Be(e,e=>t(e));}(e,t);}addCustomAssetString(e){!function(e){for(const[t,r]of Object.entries(e)){C[t]||(C[t]={});for(const[e,s]of Object.entries(r))C[t][e]=s,e.includes("ItemTorso2")?C[t][e.replace("ItemTorso2","ItemTorso")]=s:e.includes("ItemTorso")&&(C[t][e.replace("ItemTorso","ItemTorso2")]=s);}}(e);}addImageMapping(e){lt.addImgMapping(e);}get imageMapping(){return lt}addGroup(e,t){qe(e,{translation:t});}addCopyGroup(e,t,r,s){et(e,t,r,s);}addLayerNames(e,t,r){ye(e,t,{entries:r});}addLayerNamesRaw(e,t,r){!function(e,t,r){for(const{key:s,value:n}of Te(r))De(`${e}${t}${s}`,n,s);}(e,t,r);}addColorGroupNamesRaw(e,t,r){!function(e,t,r){for(const{key:s,value:n}of Te(r))Se(`${e}${t}${s}`,n,s);}(e,t,r);}assetIsCustomed(e){return void 0!==c()[e.Group.Name]?.[e.Name]}assetNameIsStrictCustomed(e){return void 0!==(t=e,o.find(e=>e.name===t)?.asset);var t;}afterLoad(e){We(e);}init(t){!function(){if(S)return;S=true;const t=e=>v.translateString(C,e);u$1.progressiveHook("AssetTextGet").override((e,r)=>t(e[0])||r(e)),u$1.progressiveHook("ChatRoomPublishCustomAction").inject(e=>{const[r,s,n]=e,o=t(r);o&&n.push({Tag:`MISSING TEXT IN "Interface.csv": ${r}`,Text:o});}).next();}(),function(){if($e)return;$e=true;const t=TextAllScreenCache.get(AssetStringsPath);t&&t.loaded&&("EN"===TranslationLanguage||"Bloated"!==t.get("Bloated"))&&Ne(),u$1.progressiveHook("AssetBuildDescription").next().inject(Ne),u$1.progressiveHook("TranslationAssetProcess").next().inject(Ne),me("CustomDialogInject",()=>{},t=>u$1.patchFunction("ChatRoomPublishAction",{"ChatRoomCharacterItemUpdate(":`${t.globalFuncName}(dictionary, PrevItem, NextItem);\nChatRoomCharacterItemUpdate(`})).register((e,t,r,s)=>{for(const[e,n]of [["PrevAsset",r],["NextAsset",s]])l(n)&&t.text(e,n.Craft?`${n.Craft.Name} (${n.Asset.Description})`:n.Asset.Description);});}(),Fe(),tt(),t(),ze();}enableValidation(e){nt(e);}enableFromModUserValidation(e){nt(e);}enableCustomAssetUseValidation(e){!function(e){u=e;}(e);}setLogger(e){!function(e){ve=e;}(e);}typeBodyGroupNames(){return this}};

const ModInfo = {
    name: "ShuangCustomAssets",
    fullName: "Shuang自定义道具扩展",
    version: "0.2.233",
    author: "Shuang",
    description: "支持动态贴图等自定义道具",
    repository: "https://github.com/yourname/ShuangCustomAssets"
};

const registeredAssets = new Map();
function registerAsset(name, registerFn) {
    if (registeredAssets.has(name)) {
        Logger.warn(`道具 "${name}" 已注册，跳过重复注册`);
        return;
    }
    registeredAssets.set(name, registerFn);
}
function registerAssets(assets) {
    for (const [name, registerFn] of assets) {
        registerAsset(name, registerFn);
    }
}
function initAssets() {
    for (const [name, registerFn] of registeredAssets) {
        try {
            registerFn(mt);
        } catch (e) {
            Logger.error(`道具 "${name}" 初始化失败:`, e);
        }
    }
}

var lib$1 = {};

var gif = {};

var lib = {};

var hasRequiredLib$1;
function requireLib$1 () {
	if (hasRequiredLib$1) return lib;
	hasRequiredLib$1 = 1;
	Object.defineProperty(lib, "__esModule", {
	  value: true
	});
	lib.loop = lib.conditional = lib.parse = void 0;
	var parse = function parse(stream, schema) {
	  var result = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : {};
	  var parent = arguments.length > 3 && arguments[3] !== undefined ? arguments[3] : result;
	  if (Array.isArray(schema)) {
	    schema.forEach(function (partSchema) {
	      return parse(stream, partSchema, result, parent);
	    });
	  } else if (typeof schema === 'function') {
	    schema(stream, result, parent, parse);
	  } else {
	    var key = Object.keys(schema)[0];
	    if (Array.isArray(schema[key])) {
	      parent[key] = {};
	      parse(stream, schema[key], result, parent[key]);
	    } else {
	      parent[key] = schema[key](stream, result, parent, parse);
	    }
	  }
	  return result;
	};
	lib.parse = parse;
	var conditional = function conditional(schema, conditionFunc) {
	  return function (stream, result, parent, parse) {
	    if (conditionFunc(stream, result, parent)) {
	      parse(stream, schema, result, parent);
	    }
	  };
	};
	lib.conditional = conditional;
	var loop = function loop(schema, continueFunc) {
	  return function (stream, result, parent, parse) {
	    var arr = [];
	    var lastStreamPos = stream.pos;
	    while (continueFunc(stream, result, parent)) {
	      var newParent = {};
	      parse(stream, schema, result, newParent);
	      if (stream.pos === lastStreamPos) {
	        break;
	      }
	      lastStreamPos = stream.pos;
	      arr.push(newParent);
	    }
	    return arr;
	  };
	};
	lib.loop = loop;
	return lib;
}

var uint8 = {};

var hasRequiredUint8;
function requireUint8 () {
	if (hasRequiredUint8) return uint8;
	hasRequiredUint8 = 1;
	Object.defineProperty(uint8, "__esModule", {
	  value: true
	});
	uint8.readBits = uint8.readArray = uint8.readUnsigned = uint8.readString = uint8.peekBytes = uint8.readBytes = uint8.peekByte = uint8.readByte = uint8.buildStream = void 0;
	var buildStream = function buildStream(uint8Data) {
	  return {
	    data: uint8Data,
	    pos: 0
	  };
	};
	uint8.buildStream = buildStream;
	var readByte = function readByte() {
	  return function (stream) {
	    return stream.data[stream.pos++];
	  };
	};
	uint8.readByte = readByte;
	var peekByte = function peekByte() {
	  var offset = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 0;
	  return function (stream) {
	    return stream.data[stream.pos + offset];
	  };
	};
	uint8.peekByte = peekByte;
	var readBytes = function readBytes(length) {
	  return function (stream) {
	    return stream.data.subarray(stream.pos, stream.pos += length);
	  };
	};
	uint8.readBytes = readBytes;
	var peekBytes = function peekBytes(length) {
	  return function (stream) {
	    return stream.data.subarray(stream.pos, stream.pos + length);
	  };
	};
	uint8.peekBytes = peekBytes;
	var readString = function readString(length) {
	  return function (stream) {
	    return Array.from(readBytes(length)(stream)).map(function (value) {
	      return String.fromCharCode(value);
	    }).join('');
	  };
	};
	uint8.readString = readString;
	var readUnsigned = function readUnsigned(littleEndian) {
	  return function (stream) {
	    var bytes = readBytes(2)(stream);
	    return littleEndian ? (bytes[1] << 8) + bytes[0] : (bytes[0] << 8) + bytes[1];
	  };
	};
	uint8.readUnsigned = readUnsigned;
	var readArray = function readArray(byteSize, totalOrFunc) {
	  return function (stream, result, parent) {
	    var total = typeof totalOrFunc === 'function' ? totalOrFunc(stream, result, parent) : totalOrFunc;
	    var parser = readBytes(byteSize);
	    var arr = new Array(total);
	    for (var i = 0; i < total; i++) {
	      arr[i] = parser(stream);
	    }
	    return arr;
	  };
	};
	uint8.readArray = readArray;
	var subBitsTotal = function subBitsTotal(bits, startIndex, length) {
	  var result = 0;
	  for (var i = 0; i < length; i++) {
	    result += bits[startIndex + i] && Math.pow(2, length - i - 1);
	  }
	  return result;
	};
	var readBits = function readBits(schema) {
	  return function (stream) {
	    var _byte = readByte()(stream);
	    var bits = new Array(8);
	    for (var i = 0; i < 8; i++) {
	      bits[7 - i] = !!(_byte & 1 << i);
	    }
	    return Object.keys(schema).reduce(function (res, key) {
	      var def = schema[key];
	      if (def.length) {
	        res[key] = subBitsTotal(bits, def.index, def.length);
	      } else {
	        res[key] = bits[def.index];
	      }
	      return res;
	    }, {});
	  };
	};
	uint8.readBits = readBits;
	return uint8;
}

var hasRequiredGif;
function requireGif () {
	if (hasRequiredGif) return gif;
	hasRequiredGif = 1;
	(function (exports) {
		Object.defineProperty(exports, "__esModule", {
		  value: true
		});
		exports["default"] = void 0;
		var _ = requireLib$1();
		var _uint = requireUint8();
		var subBlocksSchema = {
		  blocks: function blocks(stream) {
		    var terminator = 0x00;
		    var chunks = [];
		    var streamSize = stream.data.length;
		    var total = 0;
		    for (var size = (0, _uint.readByte)()(stream); size !== terminator; size = (0, _uint.readByte)()(stream)) {
		      if (!size) break;
		      if (stream.pos + size >= streamSize) {
		        var availableSize = streamSize - stream.pos;
		        chunks.push((0, _uint.readBytes)(availableSize)(stream));
		        total += availableSize;
		        break;
		      }
		      chunks.push((0, _uint.readBytes)(size)(stream));
		      total += size;
		    }
		    var result = new Uint8Array(total);
		    var offset = 0;
		    for (var i = 0; i < chunks.length; i++) {
		      result.set(chunks[i], offset);
		      offset += chunks[i].length;
		    }
		    return result;
		  }
		};
		var gceSchema = (0, _.conditional)({
		  gce: [{
		    codes: (0, _uint.readBytes)(2)
		  }, {
		    byteSize: (0, _uint.readByte)()
		  }, {
		    extras: (0, _uint.readBits)({
		      future: {
		        index: 0,
		        length: 3
		      },
		      disposal: {
		        index: 3,
		        length: 3
		      },
		      userInput: {
		        index: 6
		      },
		      transparentColorGiven: {
		        index: 7
		      }
		    })
		  }, {
		    delay: (0, _uint.readUnsigned)(true)
		  }, {
		    transparentColorIndex: (0, _uint.readByte)()
		  }, {
		    terminator: (0, _uint.readByte)()
		  }]
		}, function (stream) {
		  var codes = (0, _uint.peekBytes)(2)(stream);
		  return codes[0] === 0x21 && codes[1] === 0xf9;
		});
		var imageSchema = (0, _.conditional)({
		  image: [{
		    code: (0, _uint.readByte)()
		  }, {
		    descriptor: [{
		      left: (0, _uint.readUnsigned)(true)
		    }, {
		      top: (0, _uint.readUnsigned)(true)
		    }, {
		      width: (0, _uint.readUnsigned)(true)
		    }, {
		      height: (0, _uint.readUnsigned)(true)
		    }, {
		      lct: (0, _uint.readBits)({
		        exists: {
		          index: 0
		        },
		        interlaced: {
		          index: 1
		        },
		        sort: {
		          index: 2
		        },
		        future: {
		          index: 3,
		          length: 2
		        },
		        size: {
		          index: 5,
		          length: 3
		        }
		      })
		    }]
		  }, (0, _.conditional)({
		    lct: (0, _uint.readArray)(3, function (stream, result, parent) {
		      return Math.pow(2, parent.descriptor.lct.size + 1);
		    })
		  }, function (stream, result, parent) {
		    return parent.descriptor.lct.exists;
		  }), {
		    data: [{
		      minCodeSize: (0, _uint.readByte)()
		    }, subBlocksSchema]
		  }]
		}, function (stream) {
		  return (0, _uint.peekByte)()(stream) === 0x2c;
		});
		var textSchema = (0, _.conditional)({
		  text: [{
		    codes: (0, _uint.readBytes)(2)
		  }, {
		    blockSize: (0, _uint.readByte)()
		  }, {
		    preData: function preData(stream, result, parent) {
		      return (0, _uint.readBytes)(parent.text.blockSize)(stream);
		    }
		  }, subBlocksSchema]
		}, function (stream) {
		  var codes = (0, _uint.peekBytes)(2)(stream);
		  return codes[0] === 0x21 && codes[1] === 0x01;
		});
		var applicationSchema = (0, _.conditional)({
		  application: [{
		    codes: (0, _uint.readBytes)(2)
		  }, {
		    blockSize: (0, _uint.readByte)()
		  }, {
		    id: function id(stream, result, parent) {
		      return (0, _uint.readString)(parent.blockSize)(stream);
		    }
		  }, subBlocksSchema]
		}, function (stream) {
		  var codes = (0, _uint.peekBytes)(2)(stream);
		  return codes[0] === 0x21 && codes[1] === 0xff;
		});
		var commentSchema = (0, _.conditional)({
		  comment: [{
		    codes: (0, _uint.readBytes)(2)
		  }, subBlocksSchema]
		}, function (stream) {
		  var codes = (0, _uint.peekBytes)(2)(stream);
		  return codes[0] === 0x21 && codes[1] === 0xfe;
		});
		var schema = [{
		  header: [{
		    signature: (0, _uint.readString)(3)
		  }, {
		    version: (0, _uint.readString)(3)
		  }]
		}, {
		  lsd: [{
		    width: (0, _uint.readUnsigned)(true)
		  }, {
		    height: (0, _uint.readUnsigned)(true)
		  }, {
		    gct: (0, _uint.readBits)({
		      exists: {
		        index: 0
		      },
		      resolution: {
		        index: 1,
		        length: 3
		      },
		      sort: {
		        index: 4
		      },
		      size: {
		        index: 5,
		        length: 3
		      }
		    })
		  }, {
		    backgroundColorIndex: (0, _uint.readByte)()
		  }, {
		    pixelAspectRatio: (0, _uint.readByte)()
		  }]
		}, (0, _.conditional)({
		  gct: (0, _uint.readArray)(3, function (stream, result) {
		    return Math.pow(2, result.lsd.gct.size + 1);
		  })
		}, function (stream, result) {
		  return result.lsd.gct.exists;
		}),
		{
		  frames: (0, _.loop)([gceSchema, applicationSchema, commentSchema, imageSchema, textSchema], function (stream) {
		    var nextCode = (0, _uint.peekByte)()(stream);
		    return nextCode === 0x21 || nextCode === 0x2c;
		  })
		}];
		var _default = schema;
		exports["default"] = _default;
	} (gif));
	return gif;
}

var deinterlace = {};

var hasRequiredDeinterlace;
function requireDeinterlace () {
	if (hasRequiredDeinterlace) return deinterlace;
	hasRequiredDeinterlace = 1;
	Object.defineProperty(deinterlace, "__esModule", {
	  value: true
	});
	deinterlace.deinterlace = void 0;
	var deinterlace$1 = function deinterlace(pixels, width) {
	  var newPixels = new Array(pixels.length);
	  var rows = pixels.length / width;
	  var cpRow = function cpRow(toRow, fromRow) {
	    var fromPixels = pixels.slice(fromRow * width, (fromRow + 1) * width);
	    newPixels.splice.apply(newPixels, [toRow * width, width].concat(fromPixels));
	  };
	  var offsets = [0, 4, 2, 1];
	  var steps = [8, 8, 4, 2];
	  var fromRow = 0;
	  for (var pass = 0; pass < 4; pass++) {
	    for (var toRow = offsets[pass]; toRow < rows; toRow += steps[pass]) {
	      cpRow(toRow, fromRow);
	      fromRow++;
	    }
	  }
	  return newPixels;
	};
	deinterlace.deinterlace = deinterlace$1;
	return deinterlace;
}

var lzw = {};

var hasRequiredLzw;
function requireLzw () {
	if (hasRequiredLzw) return lzw;
	hasRequiredLzw = 1;
	Object.defineProperty(lzw, "__esModule", {
	  value: true
	});
	lzw.lzw = void 0;
	var lzw$1 = function lzw(minCodeSize, data, pixelCount) {
	  var MAX_STACK_SIZE = 4096;
	  var nullCode = -1;
	  var npix = pixelCount;
	  var available, clear, code_mask, code_size, end_of_information, in_code, old_code, bits, code, i, datum, data_size, first, top, bi, pi;
	  var dstPixels = new Array(pixelCount);
	  var prefix = new Array(MAX_STACK_SIZE);
	  var suffix = new Array(MAX_STACK_SIZE);
	  var pixelStack = new Array(MAX_STACK_SIZE + 1);
	  data_size = minCodeSize;
	  clear = 1 << data_size;
	  end_of_information = clear + 1;
	  available = clear + 2;
	  old_code = nullCode;
	  code_size = data_size + 1;
	  code_mask = (1 << code_size) - 1;
	  for (code = 0; code < clear; code++) {
	    prefix[code] = 0;
	    suffix[code] = code;
	  }
	  var datum, bits, first, top, pi, bi;
	  datum = bits = first = top = pi = bi = 0;
	  for (i = 0; i < npix;) {
	    if (top === 0) {
	      if (bits < code_size) {
	        datum += data[bi] << bits;
	        bits += 8;
	        bi++;
	        continue;
	      }
	      code = datum & code_mask;
	      datum >>= code_size;
	      bits -= code_size;
	      if (code > available || code == end_of_information) {
	        break;
	      }
	      if (code == clear) {
	        code_size = data_size + 1;
	        code_mask = (1 << code_size) - 1;
	        available = clear + 2;
	        old_code = nullCode;
	        continue;
	      }
	      if (old_code == nullCode) {
	        pixelStack[top++] = suffix[code];
	        old_code = code;
	        first = code;
	        continue;
	      }
	      in_code = code;
	      if (code == available) {
	        pixelStack[top++] = first;
	        code = old_code;
	      }
	      while (code > clear) {
	        pixelStack[top++] = suffix[code];
	        code = prefix[code];
	      }
	      first = suffix[code] & 0xff;
	      pixelStack[top++] = first;
	      if (available < MAX_STACK_SIZE) {
	        prefix[available] = old_code;
	        suffix[available] = first;
	        available++;
	        if ((available & code_mask) === 0 && available < MAX_STACK_SIZE) {
	          code_size++;
	          code_mask += available;
	        }
	      }
	      old_code = in_code;
	    }
	    top--;
	    dstPixels[pi++] = pixelStack[top];
	    i++;
	  }
	  for (i = pi; i < npix; i++) {
	    dstPixels[i] = 0;
	  }
	  return dstPixels;
	};
	lzw.lzw = lzw$1;
	return lzw;
}

var hasRequiredLib;
function requireLib () {
	if (hasRequiredLib) return lib$1;
	hasRequiredLib = 1;
	Object.defineProperty(lib$1, "__esModule", {
	  value: true
	});
	lib$1.decompressFrames = lib$1.decompressFrame = lib$1.parseGIF = void 0;
	var _gif = _interopRequireDefault(requireGif());
	var _jsBinarySchemaParser = requireLib$1();
	var _uint = requireUint8();
	var _deinterlace = requireDeinterlace();
	var _lzw = requireLzw();
	function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { "default": obj }; }
	var parseGIF = function parseGIF(arrayBuffer) {
	  var byteData = new Uint8Array(arrayBuffer);
	  return (0, _jsBinarySchemaParser.parse)((0, _uint.buildStream)(byteData), _gif["default"]);
	};
	lib$1.parseGIF = parseGIF;
	var generatePatch = function generatePatch(image) {
	  var totalPixels = image.pixels.length;
	  var patchData = new Uint8ClampedArray(totalPixels * 4);
	  for (var i = 0; i < totalPixels; i++) {
	    var pos = i * 4;
	    var colorIndex = image.pixels[i];
	    var color = image.colorTable[colorIndex] || [0, 0, 0];
	    patchData[pos] = color[0];
	    patchData[pos + 1] = color[1];
	    patchData[pos + 2] = color[2];
	    patchData[pos + 3] = colorIndex !== image.transparentIndex ? 255 : 0;
	  }
	  return patchData;
	};
	var decompressFrame = function decompressFrame(frame, gct, buildImagePatch) {
	  if (!frame.image) {
	    console.warn('gif frame does not have associated image.');
	    return;
	  }
	  var image = frame.image;
	  var totalPixels = image.descriptor.width * image.descriptor.height;
	  var pixels = (0, _lzw.lzw)(image.data.minCodeSize, image.data.blocks, totalPixels);
	  if (image.descriptor.lct.interlaced) {
	    pixels = (0, _deinterlace.deinterlace)(pixels, image.descriptor.width);
	  }
	  var resultImage = {
	    pixels: pixels,
	    dims: {
	      top: frame.image.descriptor.top,
	      left: frame.image.descriptor.left,
	      width: frame.image.descriptor.width,
	      height: frame.image.descriptor.height
	    }
	  };
	  if (image.descriptor.lct && image.descriptor.lct.exists) {
	    resultImage.colorTable = image.lct;
	  } else {
	    resultImage.colorTable = gct;
	  }
	  if (frame.gce) {
	    resultImage.delay = (frame.gce.delay || 10) * 10;
	    resultImage.disposalType = frame.gce.extras.disposal;
	    if (frame.gce.extras.transparentColorGiven) {
	      resultImage.transparentIndex = frame.gce.transparentColorIndex;
	    }
	  }
	  if (buildImagePatch) {
	    resultImage.patch = generatePatch(resultImage);
	  }
	  return resultImage;
	};
	lib$1.decompressFrame = decompressFrame;
	var decompressFrames = function decompressFrames(parsedGif, buildImagePatches) {
	  return parsedGif.frames.filter(function (f) {
	    return f.image;
	  }).map(function (f) {
	    return decompressFrame(f, parsedGif.gct, buildImagePatches);
	  });
	};
	lib$1.decompressFrames = decompressFrames;
	return lib$1;
}

var libExports = requireLib();

function commonjsRequire(path) {
	throw new Error('Could not dynamically require "' + path + '". Please configure the dynamicRequireTargets or/and ignoreDynamicRequires option of @rollup/plugin-commonjs appropriately for this require call to work.');
}

var UPNG$1 = {exports: {}};

var common = {};

var hasRequiredCommon;
function requireCommon () {
	if (hasRequiredCommon) return common;
	hasRequiredCommon = 1;
	(function (exports) {
		var TYPED_OK =  (typeof Uint8Array !== 'undefined') &&
		                (typeof Uint16Array !== 'undefined') &&
		                (typeof Int32Array !== 'undefined');
		function _has(obj, key) {
		  return Object.prototype.hasOwnProperty.call(obj, key);
		}
		exports.assign = function (obj ) {
		  var sources = Array.prototype.slice.call(arguments, 1);
		  while (sources.length) {
		    var source = sources.shift();
		    if (!source) { continue; }
		    if (typeof source !== 'object') {
		      throw new TypeError(source + 'must be non-object');
		    }
		    for (var p in source) {
		      if (_has(source, p)) {
		        obj[p] = source[p];
		      }
		    }
		  }
		  return obj;
		};
		exports.shrinkBuf = function (buf, size) {
		  if (buf.length === size) { return buf; }
		  if (buf.subarray) { return buf.subarray(0, size); }
		  buf.length = size;
		  return buf;
		};
		var fnTyped = {
		  arraySet: function (dest, src, src_offs, len, dest_offs) {
		    if (src.subarray && dest.subarray) {
		      dest.set(src.subarray(src_offs, src_offs + len), dest_offs);
		      return;
		    }
		    for (var i = 0; i < len; i++) {
		      dest[dest_offs + i] = src[src_offs + i];
		    }
		  },
		  flattenChunks: function (chunks) {
		    var i, l, len, pos, chunk, result;
		    len = 0;
		    for (i = 0, l = chunks.length; i < l; i++) {
		      len += chunks[i].length;
		    }
		    result = new Uint8Array(len);
		    pos = 0;
		    for (i = 0, l = chunks.length; i < l; i++) {
		      chunk = chunks[i];
		      result.set(chunk, pos);
		      pos += chunk.length;
		    }
		    return result;
		  }
		};
		var fnUntyped = {
		  arraySet: function (dest, src, src_offs, len, dest_offs) {
		    for (var i = 0; i < len; i++) {
		      dest[dest_offs + i] = src[src_offs + i];
		    }
		  },
		  flattenChunks: function (chunks) {
		    return [].concat.apply([], chunks);
		  }
		};
		exports.setTyped = function (on) {
		  if (on) {
		    exports.Buf8  = Uint8Array;
		    exports.Buf16 = Uint16Array;
		    exports.Buf32 = Int32Array;
		    exports.assign(exports, fnTyped);
		  } else {
		    exports.Buf8  = Array;
		    exports.Buf16 = Array;
		    exports.Buf32 = Array;
		    exports.assign(exports, fnUntyped);
		  }
		};
		exports.setTyped(TYPED_OK);
	} (common));
	return common;
}

var deflate$1 = {};

var deflate = {};

var trees = {};

var hasRequiredTrees;
function requireTrees () {
	if (hasRequiredTrees) return trees;
	hasRequiredTrees = 1;
	var utils = requireCommon();
	var Z_FIXED               = 4;
	var Z_BINARY              = 0;
	var Z_TEXT                = 1;
	var Z_UNKNOWN             = 2;
	function zero(buf) { var len = buf.length; while (--len >= 0) { buf[len] = 0; } }
	var STORED_BLOCK = 0;
	var STATIC_TREES = 1;
	var DYN_TREES    = 2;
	var MIN_MATCH    = 3;
	var MAX_MATCH    = 258;
	var LENGTH_CODES  = 29;
	var LITERALS      = 256;
	var L_CODES       = LITERALS + 1 + LENGTH_CODES;
	var D_CODES       = 30;
	var BL_CODES      = 19;
	var HEAP_SIZE     = 2 * L_CODES + 1;
	var MAX_BITS      = 15;
	var Buf_size      = 16;
	var MAX_BL_BITS = 7;
	var END_BLOCK   = 256;
	var REP_3_6     = 16;
	var REPZ_3_10   = 17;
	var REPZ_11_138 = 18;
	var extra_lbits =
	  [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
	var extra_dbits =
	  [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
	var extra_blbits =
	  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,3,7];
	var bl_order =
	  [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
	var DIST_CODE_LEN = 512;
	var static_ltree  = new Array((L_CODES + 2) * 2);
	zero(static_ltree);
	var static_dtree  = new Array(D_CODES * 2);
	zero(static_dtree);
	var _dist_code    = new Array(DIST_CODE_LEN);
	zero(_dist_code);
	var _length_code  = new Array(MAX_MATCH - MIN_MATCH + 1);
	zero(_length_code);
	var base_length   = new Array(LENGTH_CODES);
	zero(base_length);
	var base_dist     = new Array(D_CODES);
	zero(base_dist);
	function StaticTreeDesc(static_tree, extra_bits, extra_base, elems, max_length) {
	  this.static_tree  = static_tree;
	  this.extra_bits   = extra_bits;
	  this.extra_base   = extra_base;
	  this.elems        = elems;
	  this.max_length   = max_length;
	  this.has_stree    = static_tree && static_tree.length;
	}
	var static_l_desc;
	var static_d_desc;
	var static_bl_desc;
	function TreeDesc(dyn_tree, stat_desc) {
	  this.dyn_tree = dyn_tree;
	  this.max_code = 0;
	  this.stat_desc = stat_desc;
	}
	function d_code(dist) {
	  return dist < 256 ? _dist_code[dist] : _dist_code[256 + (dist >>> 7)];
	}
	function put_short(s, w) {
	  s.pending_buf[s.pending++] = (w) & 0xff;
	  s.pending_buf[s.pending++] = (w >>> 8) & 0xff;
	}
	function send_bits(s, value, length) {
	  if (s.bi_valid > (Buf_size - length)) {
	    s.bi_buf |= (value << s.bi_valid) & 0xffff;
	    put_short(s, s.bi_buf);
	    s.bi_buf = value >> (Buf_size - s.bi_valid);
	    s.bi_valid += length - Buf_size;
	  } else {
	    s.bi_buf |= (value << s.bi_valid) & 0xffff;
	    s.bi_valid += length;
	  }
	}
	function send_code(s, c, tree) {
	  send_bits(s, tree[c * 2], tree[c * 2 + 1]);
	}
	function bi_reverse(code, len) {
	  var res = 0;
	  do {
	    res |= code & 1;
	    code >>>= 1;
	    res <<= 1;
	  } while (--len > 0);
	  return res >>> 1;
	}
	function bi_flush(s) {
	  if (s.bi_valid === 16) {
	    put_short(s, s.bi_buf);
	    s.bi_buf = 0;
	    s.bi_valid = 0;
	  } else if (s.bi_valid >= 8) {
	    s.pending_buf[s.pending++] = s.bi_buf & 0xff;
	    s.bi_buf >>= 8;
	    s.bi_valid -= 8;
	  }
	}
	function gen_bitlen(s, desc)
	{
	  var tree            = desc.dyn_tree;
	  var max_code        = desc.max_code;
	  var stree           = desc.stat_desc.static_tree;
	  var has_stree       = desc.stat_desc.has_stree;
	  var extra           = desc.stat_desc.extra_bits;
	  var base            = desc.stat_desc.extra_base;
	  var max_length      = desc.stat_desc.max_length;
	  var h;
	  var n, m;
	  var bits;
	  var xbits;
	  var f;
	  var overflow = 0;
	  for (bits = 0; bits <= MAX_BITS; bits++) {
	    s.bl_count[bits] = 0;
	  }
	  tree[s.heap[s.heap_max] * 2 + 1] = 0;
	  for (h = s.heap_max + 1; h < HEAP_SIZE; h++) {
	    n = s.heap[h];
	    bits = tree[tree[n * 2 + 1] * 2 + 1] + 1;
	    if (bits > max_length) {
	      bits = max_length;
	      overflow++;
	    }
	    tree[n * 2 + 1] = bits;
	    if (n > max_code) { continue; }
	    s.bl_count[bits]++;
	    xbits = 0;
	    if (n >= base) {
	      xbits = extra[n - base];
	    }
	    f = tree[n * 2];
	    s.opt_len += f * (bits + xbits);
	    if (has_stree) {
	      s.static_len += f * (stree[n * 2 + 1] + xbits);
	    }
	  }
	  if (overflow === 0) { return; }
	  do {
	    bits = max_length - 1;
	    while (s.bl_count[bits] === 0) { bits--; }
	    s.bl_count[bits]--;
	    s.bl_count[bits + 1] += 2;
	    s.bl_count[max_length]--;
	    overflow -= 2;
	  } while (overflow > 0);
	  for (bits = max_length; bits !== 0; bits--) {
	    n = s.bl_count[bits];
	    while (n !== 0) {
	      m = s.heap[--h];
	      if (m > max_code) { continue; }
	      if (tree[m * 2 + 1] !== bits) {
	        s.opt_len += (bits - tree[m * 2 + 1]) * tree[m * 2];
	        tree[m * 2 + 1] = bits;
	      }
	      n--;
	    }
	  }
	}
	function gen_codes(tree, max_code, bl_count)
	{
	  var next_code = new Array(MAX_BITS + 1);
	  var code = 0;
	  var bits;
	  var n;
	  for (bits = 1; bits <= MAX_BITS; bits++) {
	    next_code[bits] = code = (code + bl_count[bits - 1]) << 1;
	  }
	  for (n = 0;  n <= max_code; n++) {
	    var len = tree[n * 2 + 1];
	    if (len === 0) { continue; }
	    tree[n * 2] = bi_reverse(next_code[len]++, len);
	  }
	}
	function tr_static_init() {
	  var n;
	  var bits;
	  var length;
	  var code;
	  var dist;
	  var bl_count = new Array(MAX_BITS + 1);
	  length = 0;
	  for (code = 0; code < LENGTH_CODES - 1; code++) {
	    base_length[code] = length;
	    for (n = 0; n < (1 << extra_lbits[code]); n++) {
	      _length_code[length++] = code;
	    }
	  }
	  _length_code[length - 1] = code;
	  dist = 0;
	  for (code = 0; code < 16; code++) {
	    base_dist[code] = dist;
	    for (n = 0; n < (1 << extra_dbits[code]); n++) {
	      _dist_code[dist++] = code;
	    }
	  }
	  dist >>= 7;
	  for (; code < D_CODES; code++) {
	    base_dist[code] = dist << 7;
	    for (n = 0; n < (1 << (extra_dbits[code] - 7)); n++) {
	      _dist_code[256 + dist++] = code;
	    }
	  }
	  for (bits = 0; bits <= MAX_BITS; bits++) {
	    bl_count[bits] = 0;
	  }
	  n = 0;
	  while (n <= 143) {
	    static_ltree[n * 2 + 1] = 8;
	    n++;
	    bl_count[8]++;
	  }
	  while (n <= 255) {
	    static_ltree[n * 2 + 1] = 9;
	    n++;
	    bl_count[9]++;
	  }
	  while (n <= 279) {
	    static_ltree[n * 2 + 1] = 7;
	    n++;
	    bl_count[7]++;
	  }
	  while (n <= 287) {
	    static_ltree[n * 2 + 1] = 8;
	    n++;
	    bl_count[8]++;
	  }
	  gen_codes(static_ltree, L_CODES + 1, bl_count);
	  for (n = 0; n < D_CODES; n++) {
	    static_dtree[n * 2 + 1] = 5;
	    static_dtree[n * 2] = bi_reverse(n, 5);
	  }
	  static_l_desc = new StaticTreeDesc(static_ltree, extra_lbits, LITERALS + 1, L_CODES, MAX_BITS);
	  static_d_desc = new StaticTreeDesc(static_dtree, extra_dbits, 0,          D_CODES, MAX_BITS);
	  static_bl_desc = new StaticTreeDesc(new Array(0), extra_blbits, 0,         BL_CODES, MAX_BL_BITS);
	}
	function init_block(s) {
	  var n;
	  for (n = 0; n < L_CODES;  n++) { s.dyn_ltree[n * 2] = 0; }
	  for (n = 0; n < D_CODES;  n++) { s.dyn_dtree[n * 2] = 0; }
	  for (n = 0; n < BL_CODES; n++) { s.bl_tree[n * 2] = 0; }
	  s.dyn_ltree[END_BLOCK * 2] = 1;
	  s.opt_len = s.static_len = 0;
	  s.last_lit = s.matches = 0;
	}
	function bi_windup(s)
	{
	  if (s.bi_valid > 8) {
	    put_short(s, s.bi_buf);
	  } else if (s.bi_valid > 0) {
	    s.pending_buf[s.pending++] = s.bi_buf;
	  }
	  s.bi_buf = 0;
	  s.bi_valid = 0;
	}
	function copy_block(s, buf, len, header)
	{
	  bi_windup(s);
	  {
	    put_short(s, len);
	    put_short(s, ~len);
	  }
	  utils.arraySet(s.pending_buf, s.window, buf, len, s.pending);
	  s.pending += len;
	}
	function smaller(tree, n, m, depth) {
	  var _n2 = n * 2;
	  var _m2 = m * 2;
	  return (tree[_n2] < tree[_m2] ||
	         (tree[_n2] === tree[_m2] && depth[n] <= depth[m]));
	}
	function pqdownheap(s, tree, k)
	{
	  var v = s.heap[k];
	  var j = k << 1;
	  while (j <= s.heap_len) {
	    if (j < s.heap_len &&
	      smaller(tree, s.heap[j + 1], s.heap[j], s.depth)) {
	      j++;
	    }
	    if (smaller(tree, v, s.heap[j], s.depth)) { break; }
	    s.heap[k] = s.heap[j];
	    k = j;
	    j <<= 1;
	  }
	  s.heap[k] = v;
	}
	function compress_block(s, ltree, dtree)
	{
	  var dist;
	  var lc;
	  var lx = 0;
	  var code;
	  var extra;
	  if (s.last_lit !== 0) {
	    do {
	      dist = (s.pending_buf[s.d_buf + lx * 2] << 8) | (s.pending_buf[s.d_buf + lx * 2 + 1]);
	      lc = s.pending_buf[s.l_buf + lx];
	      lx++;
	      if (dist === 0) {
	        send_code(s, lc, ltree);
	      } else {
	        code = _length_code[lc];
	        send_code(s, code + LITERALS + 1, ltree);
	        extra = extra_lbits[code];
	        if (extra !== 0) {
	          lc -= base_length[code];
	          send_bits(s, lc, extra);
	        }
	        dist--;
	        code = d_code(dist);
	        send_code(s, code, dtree);
	        extra = extra_dbits[code];
	        if (extra !== 0) {
	          dist -= base_dist[code];
	          send_bits(s, dist, extra);
	        }
	      }
	    } while (lx < s.last_lit);
	  }
	  send_code(s, END_BLOCK, ltree);
	}
	function build_tree(s, desc)
	{
	  var tree     = desc.dyn_tree;
	  var stree    = desc.stat_desc.static_tree;
	  var has_stree = desc.stat_desc.has_stree;
	  var elems    = desc.stat_desc.elems;
	  var n, m;
	  var max_code = -1;
	  var node;
	  s.heap_len = 0;
	  s.heap_max = HEAP_SIZE;
	  for (n = 0; n < elems; n++) {
	    if (tree[n * 2] !== 0) {
	      s.heap[++s.heap_len] = max_code = n;
	      s.depth[n] = 0;
	    } else {
	      tree[n * 2 + 1] = 0;
	    }
	  }
	  while (s.heap_len < 2) {
	    node = s.heap[++s.heap_len] = (max_code < 2 ? ++max_code : 0);
	    tree[node * 2] = 1;
	    s.depth[node] = 0;
	    s.opt_len--;
	    if (has_stree) {
	      s.static_len -= stree[node * 2 + 1];
	    }
	  }
	  desc.max_code = max_code;
	  for (n = (s.heap_len >> 1); n >= 1; n--) { pqdownheap(s, tree, n); }
	  node = elems;
	  do {
	    n = s.heap[1];
	    s.heap[1] = s.heap[s.heap_len--];
	    pqdownheap(s, tree, 1);
	    m = s.heap[1];
	    s.heap[--s.heap_max] = n;
	    s.heap[--s.heap_max] = m;
	    tree[node * 2] = tree[n * 2] + tree[m * 2];
	    s.depth[node] = (s.depth[n] >= s.depth[m] ? s.depth[n] : s.depth[m]) + 1;
	    tree[n * 2 + 1] = tree[m * 2 + 1] = node;
	    s.heap[1] = node++;
	    pqdownheap(s, tree, 1);
	  } while (s.heap_len >= 2);
	  s.heap[--s.heap_max] = s.heap[1];
	  gen_bitlen(s, desc);
	  gen_codes(tree, max_code, s.bl_count);
	}
	function scan_tree(s, tree, max_code)
	{
	  var n;
	  var prevlen = -1;
	  var curlen;
	  var nextlen = tree[0 * 2 + 1];
	  var count = 0;
	  var max_count = 7;
	  var min_count = 4;
	  if (nextlen === 0) {
	    max_count = 138;
	    min_count = 3;
	  }
	  tree[(max_code + 1) * 2 + 1] = 0xffff;
	  for (n = 0; n <= max_code; n++) {
	    curlen = nextlen;
	    nextlen = tree[(n + 1) * 2 + 1];
	    if (++count < max_count && curlen === nextlen) {
	      continue;
	    } else if (count < min_count) {
	      s.bl_tree[curlen * 2] += count;
	    } else if (curlen !== 0) {
	      if (curlen !== prevlen) { s.bl_tree[curlen * 2]++; }
	      s.bl_tree[REP_3_6 * 2]++;
	    } else if (count <= 10) {
	      s.bl_tree[REPZ_3_10 * 2]++;
	    } else {
	      s.bl_tree[REPZ_11_138 * 2]++;
	    }
	    count = 0;
	    prevlen = curlen;
	    if (nextlen === 0) {
	      max_count = 138;
	      min_count = 3;
	    } else if (curlen === nextlen) {
	      max_count = 6;
	      min_count = 3;
	    } else {
	      max_count = 7;
	      min_count = 4;
	    }
	  }
	}
	function send_tree(s, tree, max_code)
	{
	  var n;
	  var prevlen = -1;
	  var curlen;
	  var nextlen = tree[0 * 2 + 1];
	  var count = 0;
	  var max_count = 7;
	  var min_count = 4;
	  if (nextlen === 0) {
	    max_count = 138;
	    min_count = 3;
	  }
	  for (n = 0; n <= max_code; n++) {
	    curlen = nextlen;
	    nextlen = tree[(n + 1) * 2 + 1];
	    if (++count < max_count && curlen === nextlen) {
	      continue;
	    } else if (count < min_count) {
	      do { send_code(s, curlen, s.bl_tree); } while (--count !== 0);
	    } else if (curlen !== 0) {
	      if (curlen !== prevlen) {
	        send_code(s, curlen, s.bl_tree);
	        count--;
	      }
	      send_code(s, REP_3_6, s.bl_tree);
	      send_bits(s, count - 3, 2);
	    } else if (count <= 10) {
	      send_code(s, REPZ_3_10, s.bl_tree);
	      send_bits(s, count - 3, 3);
	    } else {
	      send_code(s, REPZ_11_138, s.bl_tree);
	      send_bits(s, count - 11, 7);
	    }
	    count = 0;
	    prevlen = curlen;
	    if (nextlen === 0) {
	      max_count = 138;
	      min_count = 3;
	    } else if (curlen === nextlen) {
	      max_count = 6;
	      min_count = 3;
	    } else {
	      max_count = 7;
	      min_count = 4;
	    }
	  }
	}
	function build_bl_tree(s) {
	  var max_blindex;
	  scan_tree(s, s.dyn_ltree, s.l_desc.max_code);
	  scan_tree(s, s.dyn_dtree, s.d_desc.max_code);
	  build_tree(s, s.bl_desc);
	  for (max_blindex = BL_CODES - 1; max_blindex >= 3; max_blindex--) {
	    if (s.bl_tree[bl_order[max_blindex] * 2 + 1] !== 0) {
	      break;
	    }
	  }
	  s.opt_len += 3 * (max_blindex + 1) + 5 + 5 + 4;
	  return max_blindex;
	}
	function send_all_trees(s, lcodes, dcodes, blcodes)
	{
	  var rank;
	  send_bits(s, lcodes - 257, 5);
	  send_bits(s, dcodes - 1,   5);
	  send_bits(s, blcodes - 4,  4);
	  for (rank = 0; rank < blcodes; rank++) {
	    send_bits(s, s.bl_tree[bl_order[rank] * 2 + 1], 3);
	  }
	  send_tree(s, s.dyn_ltree, lcodes - 1);
	  send_tree(s, s.dyn_dtree, dcodes - 1);
	}
	function detect_data_type(s) {
	  var black_mask = 0xf3ffc07f;
	  var n;
	  for (n = 0; n <= 31; n++, black_mask >>>= 1) {
	    if ((black_mask & 1) && (s.dyn_ltree[n * 2] !== 0)) {
	      return Z_BINARY;
	    }
	  }
	  if (s.dyn_ltree[9 * 2] !== 0 || s.dyn_ltree[10 * 2] !== 0 ||
	      s.dyn_ltree[13 * 2] !== 0) {
	    return Z_TEXT;
	  }
	  for (n = 32; n < LITERALS; n++) {
	    if (s.dyn_ltree[n * 2] !== 0) {
	      return Z_TEXT;
	    }
	  }
	  return Z_BINARY;
	}
	var static_init_done = false;
	function _tr_init(s)
	{
	  if (!static_init_done) {
	    tr_static_init();
	    static_init_done = true;
	  }
	  s.l_desc  = new TreeDesc(s.dyn_ltree, static_l_desc);
	  s.d_desc  = new TreeDesc(s.dyn_dtree, static_d_desc);
	  s.bl_desc = new TreeDesc(s.bl_tree, static_bl_desc);
	  s.bi_buf = 0;
	  s.bi_valid = 0;
	  init_block(s);
	}
	function _tr_stored_block(s, buf, stored_len, last)
	{
	  send_bits(s, (STORED_BLOCK << 1) + (last ? 1 : 0), 3);
	  copy_block(s, buf, stored_len);
	}
	function _tr_align(s) {
	  send_bits(s, STATIC_TREES << 1, 3);
	  send_code(s, END_BLOCK, static_ltree);
	  bi_flush(s);
	}
	function _tr_flush_block(s, buf, stored_len, last)
	{
	  var opt_lenb, static_lenb;
	  var max_blindex = 0;
	  if (s.level > 0) {
	    if (s.strm.data_type === Z_UNKNOWN) {
	      s.strm.data_type = detect_data_type(s);
	    }
	    build_tree(s, s.l_desc);
	    build_tree(s, s.d_desc);
	    max_blindex = build_bl_tree(s);
	    opt_lenb = (s.opt_len + 3 + 7) >>> 3;
	    static_lenb = (s.static_len + 3 + 7) >>> 3;
	    if (static_lenb <= opt_lenb) { opt_lenb = static_lenb; }
	  } else {
	    opt_lenb = static_lenb = stored_len + 5;
	  }
	  if ((stored_len + 4 <= opt_lenb) && (buf !== -1)) {
	    _tr_stored_block(s, buf, stored_len, last);
	  } else if (s.strategy === Z_FIXED || static_lenb === opt_lenb) {
	    send_bits(s, (STATIC_TREES << 1) + (last ? 1 : 0), 3);
	    compress_block(s, static_ltree, static_dtree);
	  } else {
	    send_bits(s, (DYN_TREES << 1) + (last ? 1 : 0), 3);
	    send_all_trees(s, s.l_desc.max_code + 1, s.d_desc.max_code + 1, max_blindex + 1);
	    compress_block(s, s.dyn_ltree, s.dyn_dtree);
	  }
	  init_block(s);
	  if (last) {
	    bi_windup(s);
	  }
	}
	function _tr_tally(s, dist, lc)
	{
	  s.pending_buf[s.d_buf + s.last_lit * 2]     = (dist >>> 8) & 0xff;
	  s.pending_buf[s.d_buf + s.last_lit * 2 + 1] = dist & 0xff;
	  s.pending_buf[s.l_buf + s.last_lit] = lc & 0xff;
	  s.last_lit++;
	  if (dist === 0) {
	    s.dyn_ltree[lc * 2]++;
	  } else {
	    s.matches++;
	    dist--;
	    s.dyn_ltree[(_length_code[lc] + LITERALS + 1) * 2]++;
	    s.dyn_dtree[d_code(dist) * 2]++;
	  }
	  return (s.last_lit === s.lit_bufsize - 1);
	}
	trees._tr_init  = _tr_init;
	trees._tr_stored_block = _tr_stored_block;
	trees._tr_flush_block  = _tr_flush_block;
	trees._tr_tally = _tr_tally;
	trees._tr_align = _tr_align;
	return trees;
}

var adler32_1;
var hasRequiredAdler32;
function requireAdler32 () {
	if (hasRequiredAdler32) return adler32_1;
	hasRequiredAdler32 = 1;
	function adler32(adler, buf, len, pos) {
	  var s1 = (adler & 0xffff) |0,
	      s2 = ((adler >>> 16) & 0xffff) |0,
	      n = 0;
	  while (len !== 0) {
	    n = len > 2000 ? 2000 : len;
	    len -= n;
	    do {
	      s1 = (s1 + buf[pos++]) |0;
	      s2 = (s2 + s1) |0;
	    } while (--n);
	    s1 %= 65521;
	    s2 %= 65521;
	  }
	  return (s1 | (s2 << 16)) |0;
	}
	adler32_1 = adler32;
	return adler32_1;
}

var crc32_1;
var hasRequiredCrc32;
function requireCrc32 () {
	if (hasRequiredCrc32) return crc32_1;
	hasRequiredCrc32 = 1;
	function makeTable() {
	  var c, table = [];
	  for (var n = 0; n < 256; n++) {
	    c = n;
	    for (var k = 0; k < 8; k++) {
	      c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
	    }
	    table[n] = c;
	  }
	  return table;
	}
	var crcTable = makeTable();
	function crc32(crc, buf, len, pos) {
	  var t = crcTable,
	      end = pos + len;
	  crc ^= -1;
	  for (var i = pos; i < end; i++) {
	    crc = (crc >>> 8) ^ t[(crc ^ buf[i]) & 0xFF];
	  }
	  return (crc ^ (-1));
	}
	crc32_1 = crc32;
	return crc32_1;
}

var messages;
var hasRequiredMessages;
function requireMessages () {
	if (hasRequiredMessages) return messages;
	hasRequiredMessages = 1;
	messages = {
	  2:      'need dictionary',
	  1:      'stream end',
	  0:      '',
	  '-1':   'file error',
	  '-2':   'stream error',
	  '-3':   'data error',
	  '-4':   'insufficient memory',
	  '-5':   'buffer error',
	  '-6':   'incompatible version'
	};
	return messages;
}

var hasRequiredDeflate$1;
function requireDeflate$1 () {
	if (hasRequiredDeflate$1) return deflate;
	hasRequiredDeflate$1 = 1;
	var utils   = requireCommon();
	var trees   = requireTrees();
	var adler32 = requireAdler32();
	var crc32   = requireCrc32();
	var msg     = requireMessages();
	var Z_NO_FLUSH      = 0;
	var Z_PARTIAL_FLUSH = 1;
	var Z_FULL_FLUSH    = 3;
	var Z_FINISH        = 4;
	var Z_BLOCK         = 5;
	var Z_OK            = 0;
	var Z_STREAM_END    = 1;
	var Z_STREAM_ERROR  = -2;
	var Z_DATA_ERROR    = -3;
	var Z_BUF_ERROR     = -5;
	var Z_DEFAULT_COMPRESSION = -1;
	var Z_FILTERED            = 1;
	var Z_HUFFMAN_ONLY        = 2;
	var Z_RLE                 = 3;
	var Z_FIXED               = 4;
	var Z_DEFAULT_STRATEGY    = 0;
	var Z_UNKNOWN             = 2;
	var Z_DEFLATED  = 8;
	var MAX_MEM_LEVEL = 9;
	var MAX_WBITS = 15;
	var DEF_MEM_LEVEL = 8;
	var LENGTH_CODES  = 29;
	var LITERALS      = 256;
	var L_CODES       = LITERALS + 1 + LENGTH_CODES;
	var D_CODES       = 30;
	var BL_CODES      = 19;
	var HEAP_SIZE     = 2 * L_CODES + 1;
	var MAX_BITS  = 15;
	var MIN_MATCH = 3;
	var MAX_MATCH = 258;
	var MIN_LOOKAHEAD = (MAX_MATCH + MIN_MATCH + 1);
	var PRESET_DICT = 0x20;
	var INIT_STATE = 42;
	var EXTRA_STATE = 69;
	var NAME_STATE = 73;
	var COMMENT_STATE = 91;
	var HCRC_STATE = 103;
	var BUSY_STATE = 113;
	var FINISH_STATE = 666;
	var BS_NEED_MORE      = 1;
	var BS_BLOCK_DONE     = 2;
	var BS_FINISH_STARTED = 3;
	var BS_FINISH_DONE    = 4;
	var OS_CODE = 0x03;
	function err(strm, errorCode) {
	  strm.msg = msg[errorCode];
	  return errorCode;
	}
	function rank(f) {
	  return ((f) << 1) - ((f) > 4 ? 9 : 0);
	}
	function zero(buf) { var len = buf.length; while (--len >= 0) { buf[len] = 0; } }
	function flush_pending(strm) {
	  var s = strm.state;
	  var len = s.pending;
	  if (len > strm.avail_out) {
	    len = strm.avail_out;
	  }
	  if (len === 0) { return; }
	  utils.arraySet(strm.output, s.pending_buf, s.pending_out, len, strm.next_out);
	  strm.next_out += len;
	  s.pending_out += len;
	  strm.total_out += len;
	  strm.avail_out -= len;
	  s.pending -= len;
	  if (s.pending === 0) {
	    s.pending_out = 0;
	  }
	}
	function flush_block_only(s, last) {
	  trees._tr_flush_block(s, (s.block_start >= 0 ? s.block_start : -1), s.strstart - s.block_start, last);
	  s.block_start = s.strstart;
	  flush_pending(s.strm);
	}
	function put_byte(s, b) {
	  s.pending_buf[s.pending++] = b;
	}
	function putShortMSB(s, b) {
	  s.pending_buf[s.pending++] = (b >>> 8) & 0xff;
	  s.pending_buf[s.pending++] = b & 0xff;
	}
	function read_buf(strm, buf, start, size) {
	  var len = strm.avail_in;
	  if (len > size) { len = size; }
	  if (len === 0) { return 0; }
	  strm.avail_in -= len;
	  utils.arraySet(buf, strm.input, strm.next_in, len, start);
	  if (strm.state.wrap === 1) {
	    strm.adler = adler32(strm.adler, buf, len, start);
	  }
	  else if (strm.state.wrap === 2) {
	    strm.adler = crc32(strm.adler, buf, len, start);
	  }
	  strm.next_in += len;
	  strm.total_in += len;
	  return len;
	}
	function longest_match(s, cur_match) {
	  var chain_length = s.max_chain_length;
	  var scan = s.strstart;
	  var match;
	  var len;
	  var best_len = s.prev_length;
	  var nice_match = s.nice_match;
	  var limit = (s.strstart > (s.w_size - MIN_LOOKAHEAD)) ?
	      s.strstart - (s.w_size - MIN_LOOKAHEAD) : 0;
	  var _win = s.window;
	  var wmask = s.w_mask;
	  var prev  = s.prev;
	  var strend = s.strstart + MAX_MATCH;
	  var scan_end1  = _win[scan + best_len - 1];
	  var scan_end   = _win[scan + best_len];
	  if (s.prev_length >= s.good_match) {
	    chain_length >>= 2;
	  }
	  if (nice_match > s.lookahead) { nice_match = s.lookahead; }
	  do {
	    match = cur_match;
	    if (_win[match + best_len]     !== scan_end  ||
	        _win[match + best_len - 1] !== scan_end1 ||
	        _win[match]                !== _win[scan] ||
	        _win[++match]              !== _win[scan + 1]) {
	      continue;
	    }
	    scan += 2;
	    match++;
	    do {
	    } while (_win[++scan] === _win[++match] && _win[++scan] === _win[++match] &&
	             _win[++scan] === _win[++match] && _win[++scan] === _win[++match] &&
	             _win[++scan] === _win[++match] && _win[++scan] === _win[++match] &&
	             _win[++scan] === _win[++match] && _win[++scan] === _win[++match] &&
	             scan < strend);
	    len = MAX_MATCH - (strend - scan);
	    scan = strend - MAX_MATCH;
	    if (len > best_len) {
	      s.match_start = cur_match;
	      best_len = len;
	      if (len >= nice_match) {
	        break;
	      }
	      scan_end1  = _win[scan + best_len - 1];
	      scan_end   = _win[scan + best_len];
	    }
	  } while ((cur_match = prev[cur_match & wmask]) > limit && --chain_length !== 0);
	  if (best_len <= s.lookahead) {
	    return best_len;
	  }
	  return s.lookahead;
	}
	function fill_window(s) {
	  var _w_size = s.w_size;
	  var p, n, m, more, str;
	  do {
	    more = s.window_size - s.lookahead - s.strstart;
	    if (s.strstart >= _w_size + (_w_size - MIN_LOOKAHEAD)) {
	      utils.arraySet(s.window, s.window, _w_size, _w_size, 0);
	      s.match_start -= _w_size;
	      s.strstart -= _w_size;
	      s.block_start -= _w_size;
	      n = s.hash_size;
	      p = n;
	      do {
	        m = s.head[--p];
	        s.head[p] = (m >= _w_size ? m - _w_size : 0);
	      } while (--n);
	      n = _w_size;
	      p = n;
	      do {
	        m = s.prev[--p];
	        s.prev[p] = (m >= _w_size ? m - _w_size : 0);
	      } while (--n);
	      more += _w_size;
	    }
	    if (s.strm.avail_in === 0) {
	      break;
	    }
	    n = read_buf(s.strm, s.window, s.strstart + s.lookahead, more);
	    s.lookahead += n;
	    if (s.lookahead + s.insert >= MIN_MATCH) {
	      str = s.strstart - s.insert;
	      s.ins_h = s.window[str];
	      s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[str + 1]) & s.hash_mask;
	      while (s.insert) {
	        s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[str + MIN_MATCH - 1]) & s.hash_mask;
	        s.prev[str & s.w_mask] = s.head[s.ins_h];
	        s.head[s.ins_h] = str;
	        str++;
	        s.insert--;
	        if (s.lookahead + s.insert < MIN_MATCH) {
	          break;
	        }
	      }
	    }
	  } while (s.lookahead < MIN_LOOKAHEAD && s.strm.avail_in !== 0);
	}
	function deflate_stored(s, flush) {
	  var max_block_size = 0xffff;
	  if (max_block_size > s.pending_buf_size - 5) {
	    max_block_size = s.pending_buf_size - 5;
	  }
	  for (;;) {
	    if (s.lookahead <= 1) {
	      fill_window(s);
	      if (s.lookahead === 0 && flush === Z_NO_FLUSH) {
	        return BS_NEED_MORE;
	      }
	      if (s.lookahead === 0) {
	        break;
	      }
	    }
	    s.strstart += s.lookahead;
	    s.lookahead = 0;
	    var max_start = s.block_start + max_block_size;
	    if (s.strstart === 0 || s.strstart >= max_start) {
	      s.lookahead = s.strstart - max_start;
	      s.strstart = max_start;
	      flush_block_only(s, false);
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    }
	    if (s.strstart - s.block_start >= (s.w_size - MIN_LOOKAHEAD)) {
	      flush_block_only(s, false);
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    }
	  }
	  s.insert = 0;
	  if (flush === Z_FINISH) {
	    flush_block_only(s, true);
	    if (s.strm.avail_out === 0) {
	      return BS_FINISH_STARTED;
	    }
	    return BS_FINISH_DONE;
	  }
	  if (s.strstart > s.block_start) {
	    flush_block_only(s, false);
	    if (s.strm.avail_out === 0) {
	      return BS_NEED_MORE;
	    }
	  }
	  return BS_NEED_MORE;
	}
	function deflate_fast(s, flush) {
	  var hash_head;
	  var bflush;
	  for (;;) {
	    if (s.lookahead < MIN_LOOKAHEAD) {
	      fill_window(s);
	      if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH) {
	        return BS_NEED_MORE;
	      }
	      if (s.lookahead === 0) {
	        break;
	      }
	    }
	    hash_head = 0;
	    if (s.lookahead >= MIN_MATCH) {
	      s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
	      hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
	      s.head[s.ins_h] = s.strstart;
	    }
	    if (hash_head !== 0 && ((s.strstart - hash_head) <= (s.w_size - MIN_LOOKAHEAD))) {
	      s.match_length = longest_match(s, hash_head);
	    }
	    if (s.match_length >= MIN_MATCH) {
	      bflush = trees._tr_tally(s, s.strstart - s.match_start, s.match_length - MIN_MATCH);
	      s.lookahead -= s.match_length;
	      if (s.match_length <= s.max_lazy_match && s.lookahead >= MIN_MATCH) {
	        s.match_length--;
	        do {
	          s.strstart++;
	          s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
	          hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
	          s.head[s.ins_h] = s.strstart;
	        } while (--s.match_length !== 0);
	        s.strstart++;
	      } else
	      {
	        s.strstart += s.match_length;
	        s.match_length = 0;
	        s.ins_h = s.window[s.strstart];
	        s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[s.strstart + 1]) & s.hash_mask;
	      }
	    } else {
	      bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
	      s.lookahead--;
	      s.strstart++;
	    }
	    if (bflush) {
	      flush_block_only(s, false);
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    }
	  }
	  s.insert = ((s.strstart < (MIN_MATCH - 1)) ? s.strstart : MIN_MATCH - 1);
	  if (flush === Z_FINISH) {
	    flush_block_only(s, true);
	    if (s.strm.avail_out === 0) {
	      return BS_FINISH_STARTED;
	    }
	    return BS_FINISH_DONE;
	  }
	  if (s.last_lit) {
	    flush_block_only(s, false);
	    if (s.strm.avail_out === 0) {
	      return BS_NEED_MORE;
	    }
	  }
	  return BS_BLOCK_DONE;
	}
	function deflate_slow(s, flush) {
	  var hash_head;
	  var bflush;
	  var max_insert;
	  for (;;) {
	    if (s.lookahead < MIN_LOOKAHEAD) {
	      fill_window(s);
	      if (s.lookahead < MIN_LOOKAHEAD && flush === Z_NO_FLUSH) {
	        return BS_NEED_MORE;
	      }
	      if (s.lookahead === 0) { break; }
	    }
	    hash_head = 0;
	    if (s.lookahead >= MIN_MATCH) {
	      s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
	      hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
	      s.head[s.ins_h] = s.strstart;
	    }
	    s.prev_length = s.match_length;
	    s.prev_match = s.match_start;
	    s.match_length = MIN_MATCH - 1;
	    if (hash_head !== 0 && s.prev_length < s.max_lazy_match &&
	        s.strstart - hash_head <= (s.w_size - MIN_LOOKAHEAD)) {
	      s.match_length = longest_match(s, hash_head);
	      if (s.match_length <= 5 &&
	         (s.strategy === Z_FILTERED || (s.match_length === MIN_MATCH && s.strstart - s.match_start > 4096))) {
	        s.match_length = MIN_MATCH - 1;
	      }
	    }
	    if (s.prev_length >= MIN_MATCH && s.match_length <= s.prev_length) {
	      max_insert = s.strstart + s.lookahead - MIN_MATCH;
	      bflush = trees._tr_tally(s, s.strstart - 1 - s.prev_match, s.prev_length - MIN_MATCH);
	      s.lookahead -= s.prev_length - 1;
	      s.prev_length -= 2;
	      do {
	        if (++s.strstart <= max_insert) {
	          s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[s.strstart + MIN_MATCH - 1]) & s.hash_mask;
	          hash_head = s.prev[s.strstart & s.w_mask] = s.head[s.ins_h];
	          s.head[s.ins_h] = s.strstart;
	        }
	      } while (--s.prev_length !== 0);
	      s.match_available = 0;
	      s.match_length = MIN_MATCH - 1;
	      s.strstart++;
	      if (bflush) {
	        flush_block_only(s, false);
	        if (s.strm.avail_out === 0) {
	          return BS_NEED_MORE;
	        }
	      }
	    } else if (s.match_available) {
	      bflush = trees._tr_tally(s, 0, s.window[s.strstart - 1]);
	      if (bflush) {
	        flush_block_only(s, false);
	      }
	      s.strstart++;
	      s.lookahead--;
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    } else {
	      s.match_available = 1;
	      s.strstart++;
	      s.lookahead--;
	    }
	  }
	  if (s.match_available) {
	    bflush = trees._tr_tally(s, 0, s.window[s.strstart - 1]);
	    s.match_available = 0;
	  }
	  s.insert = s.strstart < MIN_MATCH - 1 ? s.strstart : MIN_MATCH - 1;
	  if (flush === Z_FINISH) {
	    flush_block_only(s, true);
	    if (s.strm.avail_out === 0) {
	      return BS_FINISH_STARTED;
	    }
	    return BS_FINISH_DONE;
	  }
	  if (s.last_lit) {
	    flush_block_only(s, false);
	    if (s.strm.avail_out === 0) {
	      return BS_NEED_MORE;
	    }
	  }
	  return BS_BLOCK_DONE;
	}
	function deflate_rle(s, flush) {
	  var bflush;
	  var prev;
	  var scan, strend;
	  var _win = s.window;
	  for (;;) {
	    if (s.lookahead <= MAX_MATCH) {
	      fill_window(s);
	      if (s.lookahead <= MAX_MATCH && flush === Z_NO_FLUSH) {
	        return BS_NEED_MORE;
	      }
	      if (s.lookahead === 0) { break; }
	    }
	    s.match_length = 0;
	    if (s.lookahead >= MIN_MATCH && s.strstart > 0) {
	      scan = s.strstart - 1;
	      prev = _win[scan];
	      if (prev === _win[++scan] && prev === _win[++scan] && prev === _win[++scan]) {
	        strend = s.strstart + MAX_MATCH;
	        do {
	        } while (prev === _win[++scan] && prev === _win[++scan] &&
	                 prev === _win[++scan] && prev === _win[++scan] &&
	                 prev === _win[++scan] && prev === _win[++scan] &&
	                 prev === _win[++scan] && prev === _win[++scan] &&
	                 scan < strend);
	        s.match_length = MAX_MATCH - (strend - scan);
	        if (s.match_length > s.lookahead) {
	          s.match_length = s.lookahead;
	        }
	      }
	    }
	    if (s.match_length >= MIN_MATCH) {
	      bflush = trees._tr_tally(s, 1, s.match_length - MIN_MATCH);
	      s.lookahead -= s.match_length;
	      s.strstart += s.match_length;
	      s.match_length = 0;
	    } else {
	      bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
	      s.lookahead--;
	      s.strstart++;
	    }
	    if (bflush) {
	      flush_block_only(s, false);
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    }
	  }
	  s.insert = 0;
	  if (flush === Z_FINISH) {
	    flush_block_only(s, true);
	    if (s.strm.avail_out === 0) {
	      return BS_FINISH_STARTED;
	    }
	    return BS_FINISH_DONE;
	  }
	  if (s.last_lit) {
	    flush_block_only(s, false);
	    if (s.strm.avail_out === 0) {
	      return BS_NEED_MORE;
	    }
	  }
	  return BS_BLOCK_DONE;
	}
	function deflate_huff(s, flush) {
	  var bflush;
	  for (;;) {
	    if (s.lookahead === 0) {
	      fill_window(s);
	      if (s.lookahead === 0) {
	        if (flush === Z_NO_FLUSH) {
	          return BS_NEED_MORE;
	        }
	        break;
	      }
	    }
	    s.match_length = 0;
	    bflush = trees._tr_tally(s, 0, s.window[s.strstart]);
	    s.lookahead--;
	    s.strstart++;
	    if (bflush) {
	      flush_block_only(s, false);
	      if (s.strm.avail_out === 0) {
	        return BS_NEED_MORE;
	      }
	    }
	  }
	  s.insert = 0;
	  if (flush === Z_FINISH) {
	    flush_block_only(s, true);
	    if (s.strm.avail_out === 0) {
	      return BS_FINISH_STARTED;
	    }
	    return BS_FINISH_DONE;
	  }
	  if (s.last_lit) {
	    flush_block_only(s, false);
	    if (s.strm.avail_out === 0) {
	      return BS_NEED_MORE;
	    }
	  }
	  return BS_BLOCK_DONE;
	}
	function Config(good_length, max_lazy, nice_length, max_chain, func) {
	  this.good_length = good_length;
	  this.max_lazy = max_lazy;
	  this.nice_length = nice_length;
	  this.max_chain = max_chain;
	  this.func = func;
	}
	var configuration_table;
	configuration_table = [
	  new Config(0, 0, 0, 0, deflate_stored),
	  new Config(4, 4, 8, 4, deflate_fast),
	  new Config(4, 5, 16, 8, deflate_fast),
	  new Config(4, 6, 32, 32, deflate_fast),
	  new Config(4, 4, 16, 16, deflate_slow),
	  new Config(8, 16, 32, 32, deflate_slow),
	  new Config(8, 16, 128, 128, deflate_slow),
	  new Config(8, 32, 128, 256, deflate_slow),
	  new Config(32, 128, 258, 1024, deflate_slow),
	  new Config(32, 258, 258, 4096, deflate_slow)
	];
	function lm_init(s) {
	  s.window_size = 2 * s.w_size;
	  zero(s.head);
	  s.max_lazy_match = configuration_table[s.level].max_lazy;
	  s.good_match = configuration_table[s.level].good_length;
	  s.nice_match = configuration_table[s.level].nice_length;
	  s.max_chain_length = configuration_table[s.level].max_chain;
	  s.strstart = 0;
	  s.block_start = 0;
	  s.lookahead = 0;
	  s.insert = 0;
	  s.match_length = s.prev_length = MIN_MATCH - 1;
	  s.match_available = 0;
	  s.ins_h = 0;
	}
	function DeflateState() {
	  this.strm = null;
	  this.status = 0;
	  this.pending_buf = null;
	  this.pending_buf_size = 0;
	  this.pending_out = 0;
	  this.pending = 0;
	  this.wrap = 0;
	  this.gzhead = null;
	  this.gzindex = 0;
	  this.method = Z_DEFLATED;
	  this.last_flush = -1;
	  this.w_size = 0;
	  this.w_bits = 0;
	  this.w_mask = 0;
	  this.window = null;
	  this.window_size = 0;
	  this.prev = null;
	  this.head = null;
	  this.ins_h = 0;
	  this.hash_size = 0;
	  this.hash_bits = 0;
	  this.hash_mask = 0;
	  this.hash_shift = 0;
	  this.block_start = 0;
	  this.match_length = 0;
	  this.prev_match = 0;
	  this.match_available = 0;
	  this.strstart = 0;
	  this.match_start = 0;
	  this.lookahead = 0;
	  this.prev_length = 0;
	  this.max_chain_length = 0;
	  this.max_lazy_match = 0;
	  this.level = 0;
	  this.strategy = 0;
	  this.good_match = 0;
	  this.nice_match = 0;
	  this.dyn_ltree  = new utils.Buf16(HEAP_SIZE * 2);
	  this.dyn_dtree  = new utils.Buf16((2 * D_CODES + 1) * 2);
	  this.bl_tree    = new utils.Buf16((2 * BL_CODES + 1) * 2);
	  zero(this.dyn_ltree);
	  zero(this.dyn_dtree);
	  zero(this.bl_tree);
	  this.l_desc   = null;
	  this.d_desc   = null;
	  this.bl_desc  = null;
	  this.bl_count = new utils.Buf16(MAX_BITS + 1);
	  this.heap = new utils.Buf16(2 * L_CODES + 1);
	  zero(this.heap);
	  this.heap_len = 0;
	  this.heap_max = 0;
	  this.depth = new utils.Buf16(2 * L_CODES + 1);
	  zero(this.depth);
	  this.l_buf = 0;
	  this.lit_bufsize = 0;
	  this.last_lit = 0;
	  this.d_buf = 0;
	  this.opt_len = 0;
	  this.static_len = 0;
	  this.matches = 0;
	  this.insert = 0;
	  this.bi_buf = 0;
	  this.bi_valid = 0;
	}
	function deflateResetKeep(strm) {
	  var s;
	  if (!strm || !strm.state) {
	    return err(strm, Z_STREAM_ERROR);
	  }
	  strm.total_in = strm.total_out = 0;
	  strm.data_type = Z_UNKNOWN;
	  s = strm.state;
	  s.pending = 0;
	  s.pending_out = 0;
	  if (s.wrap < 0) {
	    s.wrap = -s.wrap;
	  }
	  s.status = (s.wrap ? INIT_STATE : BUSY_STATE);
	  strm.adler = (s.wrap === 2) ?
	    0
	  :
	    1;
	  s.last_flush = Z_NO_FLUSH;
	  trees._tr_init(s);
	  return Z_OK;
	}
	function deflateReset(strm) {
	  var ret = deflateResetKeep(strm);
	  if (ret === Z_OK) {
	    lm_init(strm.state);
	  }
	  return ret;
	}
	function deflateSetHeader(strm, head) {
	  if (!strm || !strm.state) { return Z_STREAM_ERROR; }
	  if (strm.state.wrap !== 2) { return Z_STREAM_ERROR; }
	  strm.state.gzhead = head;
	  return Z_OK;
	}
	function deflateInit2(strm, level, method, windowBits, memLevel, strategy) {
	  if (!strm) {
	    return Z_STREAM_ERROR;
	  }
	  var wrap = 1;
	  if (level === Z_DEFAULT_COMPRESSION) {
	    level = 6;
	  }
	  if (windowBits < 0) {
	    wrap = 0;
	    windowBits = -windowBits;
	  }
	  else if (windowBits > 15) {
	    wrap = 2;
	    windowBits -= 16;
	  }
	  if (memLevel < 1 || memLevel > MAX_MEM_LEVEL || method !== Z_DEFLATED ||
	    windowBits < 8 || windowBits > 15 || level < 0 || level > 9 ||
	    strategy < 0 || strategy > Z_FIXED) {
	    return err(strm, Z_STREAM_ERROR);
	  }
	  if (windowBits === 8) {
	    windowBits = 9;
	  }
	  var s = new DeflateState();
	  strm.state = s;
	  s.strm = strm;
	  s.wrap = wrap;
	  s.gzhead = null;
	  s.w_bits = windowBits;
	  s.w_size = 1 << s.w_bits;
	  s.w_mask = s.w_size - 1;
	  s.hash_bits = memLevel + 7;
	  s.hash_size = 1 << s.hash_bits;
	  s.hash_mask = s.hash_size - 1;
	  s.hash_shift = ~~((s.hash_bits + MIN_MATCH - 1) / MIN_MATCH);
	  s.window = new utils.Buf8(s.w_size * 2);
	  s.head = new utils.Buf16(s.hash_size);
	  s.prev = new utils.Buf16(s.w_size);
	  s.lit_bufsize = 1 << (memLevel + 6);
	  s.pending_buf_size = s.lit_bufsize * 4;
	  s.pending_buf = new utils.Buf8(s.pending_buf_size);
	  s.d_buf = 1 * s.lit_bufsize;
	  s.l_buf = (1 + 2) * s.lit_bufsize;
	  s.level = level;
	  s.strategy = strategy;
	  s.method = method;
	  return deflateReset(strm);
	}
	function deflateInit(strm, level) {
	  return deflateInit2(strm, level, Z_DEFLATED, MAX_WBITS, DEF_MEM_LEVEL, Z_DEFAULT_STRATEGY);
	}
	function deflate$1(strm, flush) {
	  var old_flush, s;
	  var beg, val;
	  if (!strm || !strm.state ||
	    flush > Z_BLOCK || flush < 0) {
	    return strm ? err(strm, Z_STREAM_ERROR) : Z_STREAM_ERROR;
	  }
	  s = strm.state;
	  if (!strm.output ||
	      (!strm.input && strm.avail_in !== 0) ||
	      (s.status === FINISH_STATE && flush !== Z_FINISH)) {
	    return err(strm, (strm.avail_out === 0) ? Z_BUF_ERROR : Z_STREAM_ERROR);
	  }
	  s.strm = strm;
	  old_flush = s.last_flush;
	  s.last_flush = flush;
	  if (s.status === INIT_STATE) {
	    if (s.wrap === 2) {
	      strm.adler = 0;
	      put_byte(s, 31);
	      put_byte(s, 139);
	      put_byte(s, 8);
	      if (!s.gzhead) {
	        put_byte(s, 0);
	        put_byte(s, 0);
	        put_byte(s, 0);
	        put_byte(s, 0);
	        put_byte(s, 0);
	        put_byte(s, s.level === 9 ? 2 :
	                    (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ?
	                     4 : 0));
	        put_byte(s, OS_CODE);
	        s.status = BUSY_STATE;
	      }
	      else {
	        put_byte(s, (s.gzhead.text ? 1 : 0) +
	                    (s.gzhead.hcrc ? 2 : 0) +
	                    (!s.gzhead.extra ? 0 : 4) +
	                    (!s.gzhead.name ? 0 : 8) +
	                    (!s.gzhead.comment ? 0 : 16)
	        );
	        put_byte(s, s.gzhead.time & 0xff);
	        put_byte(s, (s.gzhead.time >> 8) & 0xff);
	        put_byte(s, (s.gzhead.time >> 16) & 0xff);
	        put_byte(s, (s.gzhead.time >> 24) & 0xff);
	        put_byte(s, s.level === 9 ? 2 :
	                    (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2 ?
	                     4 : 0));
	        put_byte(s, s.gzhead.os & 0xff);
	        if (s.gzhead.extra && s.gzhead.extra.length) {
	          put_byte(s, s.gzhead.extra.length & 0xff);
	          put_byte(s, (s.gzhead.extra.length >> 8) & 0xff);
	        }
	        if (s.gzhead.hcrc) {
	          strm.adler = crc32(strm.adler, s.pending_buf, s.pending, 0);
	        }
	        s.gzindex = 0;
	        s.status = EXTRA_STATE;
	      }
	    }
	    else
	    {
	      var header = (Z_DEFLATED + ((s.w_bits - 8) << 4)) << 8;
	      var level_flags = -1;
	      if (s.strategy >= Z_HUFFMAN_ONLY || s.level < 2) {
	        level_flags = 0;
	      } else if (s.level < 6) {
	        level_flags = 1;
	      } else if (s.level === 6) {
	        level_flags = 2;
	      } else {
	        level_flags = 3;
	      }
	      header |= (level_flags << 6);
	      if (s.strstart !== 0) { header |= PRESET_DICT; }
	      header += 31 - (header % 31);
	      s.status = BUSY_STATE;
	      putShortMSB(s, header);
	      if (s.strstart !== 0) {
	        putShortMSB(s, strm.adler >>> 16);
	        putShortMSB(s, strm.adler & 0xffff);
	      }
	      strm.adler = 1;
	    }
	  }
	  if (s.status === EXTRA_STATE) {
	    if (s.gzhead.extra) {
	      beg = s.pending;
	      while (s.gzindex < (s.gzhead.extra.length & 0xffff)) {
	        if (s.pending === s.pending_buf_size) {
	          if (s.gzhead.hcrc && s.pending > beg) {
	            strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	          }
	          flush_pending(strm);
	          beg = s.pending;
	          if (s.pending === s.pending_buf_size) {
	            break;
	          }
	        }
	        put_byte(s, s.gzhead.extra[s.gzindex] & 0xff);
	        s.gzindex++;
	      }
	      if (s.gzhead.hcrc && s.pending > beg) {
	        strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	      }
	      if (s.gzindex === s.gzhead.extra.length) {
	        s.gzindex = 0;
	        s.status = NAME_STATE;
	      }
	    }
	    else {
	      s.status = NAME_STATE;
	    }
	  }
	  if (s.status === NAME_STATE) {
	    if (s.gzhead.name) {
	      beg = s.pending;
	      do {
	        if (s.pending === s.pending_buf_size) {
	          if (s.gzhead.hcrc && s.pending > beg) {
	            strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	          }
	          flush_pending(strm);
	          beg = s.pending;
	          if (s.pending === s.pending_buf_size) {
	            val = 1;
	            break;
	          }
	        }
	        if (s.gzindex < s.gzhead.name.length) {
	          val = s.gzhead.name.charCodeAt(s.gzindex++) & 0xff;
	        } else {
	          val = 0;
	        }
	        put_byte(s, val);
	      } while (val !== 0);
	      if (s.gzhead.hcrc && s.pending > beg) {
	        strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	      }
	      if (val === 0) {
	        s.gzindex = 0;
	        s.status = COMMENT_STATE;
	      }
	    }
	    else {
	      s.status = COMMENT_STATE;
	    }
	  }
	  if (s.status === COMMENT_STATE) {
	    if (s.gzhead.comment) {
	      beg = s.pending;
	      do {
	        if (s.pending === s.pending_buf_size) {
	          if (s.gzhead.hcrc && s.pending > beg) {
	            strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	          }
	          flush_pending(strm);
	          beg = s.pending;
	          if (s.pending === s.pending_buf_size) {
	            val = 1;
	            break;
	          }
	        }
	        if (s.gzindex < s.gzhead.comment.length) {
	          val = s.gzhead.comment.charCodeAt(s.gzindex++) & 0xff;
	        } else {
	          val = 0;
	        }
	        put_byte(s, val);
	      } while (val !== 0);
	      if (s.gzhead.hcrc && s.pending > beg) {
	        strm.adler = crc32(strm.adler, s.pending_buf, s.pending - beg, beg);
	      }
	      if (val === 0) {
	        s.status = HCRC_STATE;
	      }
	    }
	    else {
	      s.status = HCRC_STATE;
	    }
	  }
	  if (s.status === HCRC_STATE) {
	    if (s.gzhead.hcrc) {
	      if (s.pending + 2 > s.pending_buf_size) {
	        flush_pending(strm);
	      }
	      if (s.pending + 2 <= s.pending_buf_size) {
	        put_byte(s, strm.adler & 0xff);
	        put_byte(s, (strm.adler >> 8) & 0xff);
	        strm.adler = 0;
	        s.status = BUSY_STATE;
	      }
	    }
	    else {
	      s.status = BUSY_STATE;
	    }
	  }
	  if (s.pending !== 0) {
	    flush_pending(strm);
	    if (strm.avail_out === 0) {
	      s.last_flush = -1;
	      return Z_OK;
	    }
	  } else if (strm.avail_in === 0 && rank(flush) <= rank(old_flush) &&
	    flush !== Z_FINISH) {
	    return err(strm, Z_BUF_ERROR);
	  }
	  if (s.status === FINISH_STATE && strm.avail_in !== 0) {
	    return err(strm, Z_BUF_ERROR);
	  }
	  if (strm.avail_in !== 0 || s.lookahead !== 0 ||
	    (flush !== Z_NO_FLUSH && s.status !== FINISH_STATE)) {
	    var bstate = (s.strategy === Z_HUFFMAN_ONLY) ? deflate_huff(s, flush) :
	      (s.strategy === Z_RLE ? deflate_rle(s, flush) :
	        configuration_table[s.level].func(s, flush));
	    if (bstate === BS_FINISH_STARTED || bstate === BS_FINISH_DONE) {
	      s.status = FINISH_STATE;
	    }
	    if (bstate === BS_NEED_MORE || bstate === BS_FINISH_STARTED) {
	      if (strm.avail_out === 0) {
	        s.last_flush = -1;
	      }
	      return Z_OK;
	    }
	    if (bstate === BS_BLOCK_DONE) {
	      if (flush === Z_PARTIAL_FLUSH) {
	        trees._tr_align(s);
	      }
	      else if (flush !== Z_BLOCK) {
	        trees._tr_stored_block(s, 0, 0, false);
	        if (flush === Z_FULL_FLUSH) {
	          zero(s.head);
	          if (s.lookahead === 0) {
	            s.strstart = 0;
	            s.block_start = 0;
	            s.insert = 0;
	          }
	        }
	      }
	      flush_pending(strm);
	      if (strm.avail_out === 0) {
	        s.last_flush = -1;
	        return Z_OK;
	      }
	    }
	  }
	  if (flush !== Z_FINISH) { return Z_OK; }
	  if (s.wrap <= 0) { return Z_STREAM_END; }
	  if (s.wrap === 2) {
	    put_byte(s, strm.adler & 0xff);
	    put_byte(s, (strm.adler >> 8) & 0xff);
	    put_byte(s, (strm.adler >> 16) & 0xff);
	    put_byte(s, (strm.adler >> 24) & 0xff);
	    put_byte(s, strm.total_in & 0xff);
	    put_byte(s, (strm.total_in >> 8) & 0xff);
	    put_byte(s, (strm.total_in >> 16) & 0xff);
	    put_byte(s, (strm.total_in >> 24) & 0xff);
	  }
	  else
	  {
	    putShortMSB(s, strm.adler >>> 16);
	    putShortMSB(s, strm.adler & 0xffff);
	  }
	  flush_pending(strm);
	  if (s.wrap > 0) { s.wrap = -s.wrap; }
	  return s.pending !== 0 ? Z_OK : Z_STREAM_END;
	}
	function deflateEnd(strm) {
	  var status;
	  if (!strm || !strm.state) {
	    return Z_STREAM_ERROR;
	  }
	  status = strm.state.status;
	  if (status !== INIT_STATE &&
	    status !== EXTRA_STATE &&
	    status !== NAME_STATE &&
	    status !== COMMENT_STATE &&
	    status !== HCRC_STATE &&
	    status !== BUSY_STATE &&
	    status !== FINISH_STATE
	  ) {
	    return err(strm, Z_STREAM_ERROR);
	  }
	  strm.state = null;
	  return status === BUSY_STATE ? err(strm, Z_DATA_ERROR) : Z_OK;
	}
	function deflateSetDictionary(strm, dictionary) {
	  var dictLength = dictionary.length;
	  var s;
	  var str, n;
	  var wrap;
	  var avail;
	  var next;
	  var input;
	  var tmpDict;
	  if (!strm || !strm.state) {
	    return Z_STREAM_ERROR;
	  }
	  s = strm.state;
	  wrap = s.wrap;
	  if (wrap === 2 || (wrap === 1 && s.status !== INIT_STATE) || s.lookahead) {
	    return Z_STREAM_ERROR;
	  }
	  if (wrap === 1) {
	    strm.adler = adler32(strm.adler, dictionary, dictLength, 0);
	  }
	  s.wrap = 0;
	  if (dictLength >= s.w_size) {
	    if (wrap === 0) {
	      zero(s.head);
	      s.strstart = 0;
	      s.block_start = 0;
	      s.insert = 0;
	    }
	    tmpDict = new utils.Buf8(s.w_size);
	    utils.arraySet(tmpDict, dictionary, dictLength - s.w_size, s.w_size, 0);
	    dictionary = tmpDict;
	    dictLength = s.w_size;
	  }
	  avail = strm.avail_in;
	  next = strm.next_in;
	  input = strm.input;
	  strm.avail_in = dictLength;
	  strm.next_in = 0;
	  strm.input = dictionary;
	  fill_window(s);
	  while (s.lookahead >= MIN_MATCH) {
	    str = s.strstart;
	    n = s.lookahead - (MIN_MATCH - 1);
	    do {
	      s.ins_h = ((s.ins_h << s.hash_shift) ^ s.window[str + MIN_MATCH - 1]) & s.hash_mask;
	      s.prev[str & s.w_mask] = s.head[s.ins_h];
	      s.head[s.ins_h] = str;
	      str++;
	    } while (--n);
	    s.strstart = str;
	    s.lookahead = MIN_MATCH - 1;
	    fill_window(s);
	  }
	  s.strstart += s.lookahead;
	  s.block_start = s.strstart;
	  s.insert = s.lookahead;
	  s.lookahead = 0;
	  s.match_length = s.prev_length = MIN_MATCH - 1;
	  s.match_available = 0;
	  strm.next_in = next;
	  strm.input = input;
	  strm.avail_in = avail;
	  s.wrap = wrap;
	  return Z_OK;
	}
	deflate.deflateInit = deflateInit;
	deflate.deflateInit2 = deflateInit2;
	deflate.deflateReset = deflateReset;
	deflate.deflateResetKeep = deflateResetKeep;
	deflate.deflateSetHeader = deflateSetHeader;
	deflate.deflate = deflate$1;
	deflate.deflateEnd = deflateEnd;
	deflate.deflateSetDictionary = deflateSetDictionary;
	deflate.deflateInfo = 'pako deflate (from Nodeca project)';
	return deflate;
}

var strings = {};

var hasRequiredStrings;
function requireStrings () {
	if (hasRequiredStrings) return strings;
	hasRequiredStrings = 1;
	var utils = requireCommon();
	var STR_APPLY_OK = true;
	var STR_APPLY_UIA_OK = true;
	try { String.fromCharCode.apply(null, [ 0 ]); } catch (__) { STR_APPLY_OK = false; }
	try { String.fromCharCode.apply(null, new Uint8Array(1)); } catch (__) { STR_APPLY_UIA_OK = false; }
	var _utf8len = new utils.Buf8(256);
	for (var q = 0; q < 256; q++) {
	  _utf8len[q] = (q >= 252 ? 6 : q >= 248 ? 5 : q >= 240 ? 4 : q >= 224 ? 3 : q >= 192 ? 2 : 1);
	}
	_utf8len[254] = _utf8len[254] = 1;
	strings.string2buf = function (str) {
	  var buf, c, c2, m_pos, i, str_len = str.length, buf_len = 0;
	  for (m_pos = 0; m_pos < str_len; m_pos++) {
	    c = str.charCodeAt(m_pos);
	    if ((c & 0xfc00) === 0xd800 && (m_pos + 1 < str_len)) {
	      c2 = str.charCodeAt(m_pos + 1);
	      if ((c2 & 0xfc00) === 0xdc00) {
	        c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
	        m_pos++;
	      }
	    }
	    buf_len += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
	  }
	  buf = new utils.Buf8(buf_len);
	  for (i = 0, m_pos = 0; i < buf_len; m_pos++) {
	    c = str.charCodeAt(m_pos);
	    if ((c & 0xfc00) === 0xd800 && (m_pos + 1 < str_len)) {
	      c2 = str.charCodeAt(m_pos + 1);
	      if ((c2 & 0xfc00) === 0xdc00) {
	        c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
	        m_pos++;
	      }
	    }
	    if (c < 0x80) {
	      buf[i++] = c;
	    } else if (c < 0x800) {
	      buf[i++] = 0xC0 | (c >>> 6);
	      buf[i++] = 0x80 | (c & 0x3f);
	    } else if (c < 0x10000) {
	      buf[i++] = 0xE0 | (c >>> 12);
	      buf[i++] = 0x80 | (c >>> 6 & 0x3f);
	      buf[i++] = 0x80 | (c & 0x3f);
	    } else {
	      buf[i++] = 0xf0 | (c >>> 18);
	      buf[i++] = 0x80 | (c >>> 12 & 0x3f);
	      buf[i++] = 0x80 | (c >>> 6 & 0x3f);
	      buf[i++] = 0x80 | (c & 0x3f);
	    }
	  }
	  return buf;
	};
	function buf2binstring(buf, len) {
	  if (len < 65534) {
	    if ((buf.subarray && STR_APPLY_UIA_OK) || (!buf.subarray && STR_APPLY_OK)) {
	      return String.fromCharCode.apply(null, utils.shrinkBuf(buf, len));
	    }
	  }
	  var result = '';
	  for (var i = 0; i < len; i++) {
	    result += String.fromCharCode(buf[i]);
	  }
	  return result;
	}
	strings.buf2binstring = function (buf) {
	  return buf2binstring(buf, buf.length);
	};
	strings.binstring2buf = function (str) {
	  var buf = new utils.Buf8(str.length);
	  for (var i = 0, len = buf.length; i < len; i++) {
	    buf[i] = str.charCodeAt(i);
	  }
	  return buf;
	};
	strings.buf2string = function (buf, max) {
	  var i, out, c, c_len;
	  var len = max || buf.length;
	  var utf16buf = new Array(len * 2);
	  for (out = 0, i = 0; i < len;) {
	    c = buf[i++];
	    if (c < 0x80) { utf16buf[out++] = c; continue; }
	    c_len = _utf8len[c];
	    if (c_len > 4) { utf16buf[out++] = 0xfffd; i += c_len - 1; continue; }
	    c &= c_len === 2 ? 0x1f : c_len === 3 ? 0x0f : 0x07;
	    while (c_len > 1 && i < len) {
	      c = (c << 6) | (buf[i++] & 0x3f);
	      c_len--;
	    }
	    if (c_len > 1) { utf16buf[out++] = 0xfffd; continue; }
	    if (c < 0x10000) {
	      utf16buf[out++] = c;
	    } else {
	      c -= 0x10000;
	      utf16buf[out++] = 0xd800 | ((c >> 10) & 0x3ff);
	      utf16buf[out++] = 0xdc00 | (c & 0x3ff);
	    }
	  }
	  return buf2binstring(utf16buf, out);
	};
	strings.utf8border = function (buf, max) {
	  var pos;
	  max = max || buf.length;
	  if (max > buf.length) { max = buf.length; }
	  pos = max - 1;
	  while (pos >= 0 && (buf[pos] & 0xC0) === 0x80) { pos--; }
	  if (pos < 0) { return max; }
	  if (pos === 0) { return max; }
	  return (pos + _utf8len[buf[pos]] > max) ? pos : max;
	};
	return strings;
}

var zstream;
var hasRequiredZstream;
function requireZstream () {
	if (hasRequiredZstream) return zstream;
	hasRequiredZstream = 1;
	function ZStream() {
	  this.input = null;
	  this.next_in = 0;
	  this.avail_in = 0;
	  this.total_in = 0;
	  this.output = null;
	  this.next_out = 0;
	  this.avail_out = 0;
	  this.total_out = 0;
	  this.msg = '';
	  this.state = null;
	  this.data_type = 2;
	  this.adler = 0;
	}
	zstream = ZStream;
	return zstream;
}

var hasRequiredDeflate;
function requireDeflate () {
	if (hasRequiredDeflate) return deflate$1;
	hasRequiredDeflate = 1;
	var zlib_deflate = requireDeflate$1();
	var utils        = requireCommon();
	var strings      = requireStrings();
	var msg          = requireMessages();
	var ZStream      = requireZstream();
	var toString = Object.prototype.toString;
	var Z_NO_FLUSH      = 0;
	var Z_FINISH        = 4;
	var Z_OK            = 0;
	var Z_STREAM_END    = 1;
	var Z_SYNC_FLUSH    = 2;
	var Z_DEFAULT_COMPRESSION = -1;
	var Z_DEFAULT_STRATEGY    = 0;
	var Z_DEFLATED  = 8;
	function Deflate(options) {
	  if (!(this instanceof Deflate)) return new Deflate(options);
	  this.options = utils.assign({
	    level: Z_DEFAULT_COMPRESSION,
	    method: Z_DEFLATED,
	    chunkSize: 16384,
	    windowBits: 15,
	    memLevel: 8,
	    strategy: Z_DEFAULT_STRATEGY,
	    to: ''
	  }, options || {});
	  var opt = this.options;
	  if (opt.raw && (opt.windowBits > 0)) {
	    opt.windowBits = -opt.windowBits;
	  }
	  else if (opt.gzip && (opt.windowBits > 0) && (opt.windowBits < 16)) {
	    opt.windowBits += 16;
	  }
	  this.err    = 0;
	  this.msg    = '';
	  this.ended  = false;
	  this.chunks = [];
	  this.strm = new ZStream();
	  this.strm.avail_out = 0;
	  var status = zlib_deflate.deflateInit2(
	    this.strm,
	    opt.level,
	    opt.method,
	    opt.windowBits,
	    opt.memLevel,
	    opt.strategy
	  );
	  if (status !== Z_OK) {
	    throw new Error(msg[status]);
	  }
	  if (opt.header) {
	    zlib_deflate.deflateSetHeader(this.strm, opt.header);
	  }
	  if (opt.dictionary) {
	    var dict;
	    if (typeof opt.dictionary === 'string') {
	      dict = strings.string2buf(opt.dictionary);
	    } else if (toString.call(opt.dictionary) === '[object ArrayBuffer]') {
	      dict = new Uint8Array(opt.dictionary);
	    } else {
	      dict = opt.dictionary;
	    }
	    status = zlib_deflate.deflateSetDictionary(this.strm, dict);
	    if (status !== Z_OK) {
	      throw new Error(msg[status]);
	    }
	    this._dict_set = true;
	  }
	}
	Deflate.prototype.push = function (data, mode) {
	  var strm = this.strm;
	  var chunkSize = this.options.chunkSize;
	  var status, _mode;
	  if (this.ended) { return false; }
	  _mode = (mode === ~~mode) ? mode : ((mode === true) ? Z_FINISH : Z_NO_FLUSH);
	  if (typeof data === 'string') {
	    strm.input = strings.string2buf(data);
	  } else if (toString.call(data) === '[object ArrayBuffer]') {
	    strm.input = new Uint8Array(data);
	  } else {
	    strm.input = data;
	  }
	  strm.next_in = 0;
	  strm.avail_in = strm.input.length;
	  do {
	    if (strm.avail_out === 0) {
	      strm.output = new utils.Buf8(chunkSize);
	      strm.next_out = 0;
	      strm.avail_out = chunkSize;
	    }
	    status = zlib_deflate.deflate(strm, _mode);
	    if (status !== Z_STREAM_END && status !== Z_OK) {
	      this.onEnd(status);
	      this.ended = true;
	      return false;
	    }
	    if (strm.avail_out === 0 || (strm.avail_in === 0 && (_mode === Z_FINISH || _mode === Z_SYNC_FLUSH))) {
	      if (this.options.to === 'string') {
	        this.onData(strings.buf2binstring(utils.shrinkBuf(strm.output, strm.next_out)));
	      } else {
	        this.onData(utils.shrinkBuf(strm.output, strm.next_out));
	      }
	    }
	  } while ((strm.avail_in > 0 || strm.avail_out === 0) && status !== Z_STREAM_END);
	  if (_mode === Z_FINISH) {
	    status = zlib_deflate.deflateEnd(this.strm);
	    this.onEnd(status);
	    this.ended = true;
	    return status === Z_OK;
	  }
	  if (_mode === Z_SYNC_FLUSH) {
	    this.onEnd(Z_OK);
	    strm.avail_out = 0;
	    return true;
	  }
	  return true;
	};
	Deflate.prototype.onData = function (chunk) {
	  this.chunks.push(chunk);
	};
	Deflate.prototype.onEnd = function (status) {
	  if (status === Z_OK) {
	    if (this.options.to === 'string') {
	      this.result = this.chunks.join('');
	    } else {
	      this.result = utils.flattenChunks(this.chunks);
	    }
	  }
	  this.chunks = [];
	  this.err = status;
	  this.msg = this.strm.msg;
	};
	function deflate(input, options) {
	  var deflator = new Deflate(options);
	  deflator.push(input, true);
	  if (deflator.err) { throw deflator.msg || msg[deflator.err]; }
	  return deflator.result;
	}
	function deflateRaw(input, options) {
	  options = options || {};
	  options.raw = true;
	  return deflate(input, options);
	}
	function gzip(input, options) {
	  options = options || {};
	  options.gzip = true;
	  return deflate(input, options);
	}
	deflate$1.Deflate = Deflate;
	deflate$1.deflate = deflate;
	deflate$1.deflateRaw = deflateRaw;
	deflate$1.gzip = gzip;
	return deflate$1;
}

var inflate$1 = {};

var inflate = {};

var inffast;
var hasRequiredInffast;
function requireInffast () {
	if (hasRequiredInffast) return inffast;
	hasRequiredInffast = 1;
	var BAD = 30;
	var TYPE = 12;
	inffast = function inflate_fast(strm, start) {
	  var state;
	  var _in;
	  var last;
	  var _out;
	  var beg;
	  var end;
	  var dmax;
	  var wsize;
	  var whave;
	  var wnext;
	  var s_window;
	  var hold;
	  var bits;
	  var lcode;
	  var dcode;
	  var lmask;
	  var dmask;
	  var here;
	  var op;
	  var len;
	  var dist;
	  var from;
	  var from_source;
	  var input, output;
	  state = strm.state;
	  _in = strm.next_in;
	  input = strm.input;
	  last = _in + (strm.avail_in - 5);
	  _out = strm.next_out;
	  output = strm.output;
	  beg = _out - (start - strm.avail_out);
	  end = _out + (strm.avail_out - 257);
	  dmax = state.dmax;
	  wsize = state.wsize;
	  whave = state.whave;
	  wnext = state.wnext;
	  s_window = state.window;
	  hold = state.hold;
	  bits = state.bits;
	  lcode = state.lencode;
	  dcode = state.distcode;
	  lmask = (1 << state.lenbits) - 1;
	  dmask = (1 << state.distbits) - 1;
	  top:
	  do {
	    if (bits < 15) {
	      hold += input[_in++] << bits;
	      bits += 8;
	      hold += input[_in++] << bits;
	      bits += 8;
	    }
	    here = lcode[hold & lmask];
	    dolen:
	    for (;;) {
	      op = here >>> 24;
	      hold >>>= op;
	      bits -= op;
	      op = (here >>> 16) & 0xff;
	      if (op === 0) {
	        output[_out++] = here & 0xffff;
	      }
	      else if (op & 16) {
	        len = here & 0xffff;
	        op &= 15;
	        if (op) {
	          if (bits < op) {
	            hold += input[_in++] << bits;
	            bits += 8;
	          }
	          len += hold & ((1 << op) - 1);
	          hold >>>= op;
	          bits -= op;
	        }
	        if (bits < 15) {
	          hold += input[_in++] << bits;
	          bits += 8;
	          hold += input[_in++] << bits;
	          bits += 8;
	        }
	        here = dcode[hold & dmask];
	        dodist:
	        for (;;) {
	          op = here >>> 24;
	          hold >>>= op;
	          bits -= op;
	          op = (here >>> 16) & 0xff;
	          if (op & 16) {
	            dist = here & 0xffff;
	            op &= 15;
	            if (bits < op) {
	              hold += input[_in++] << bits;
	              bits += 8;
	              if (bits < op) {
	                hold += input[_in++] << bits;
	                bits += 8;
	              }
	            }
	            dist += hold & ((1 << op) - 1);
	            if (dist > dmax) {
	              strm.msg = 'invalid distance too far back';
	              state.mode = BAD;
	              break top;
	            }
	            hold >>>= op;
	            bits -= op;
	            op = _out - beg;
	            if (dist > op) {
	              op = dist - op;
	              if (op > whave) {
	                if (state.sane) {
	                  strm.msg = 'invalid distance too far back';
	                  state.mode = BAD;
	                  break top;
	                }
	              }
	              from = 0;
	              from_source = s_window;
	              if (wnext === 0) {
	                from += wsize - op;
	                if (op < len) {
	                  len -= op;
	                  do {
	                    output[_out++] = s_window[from++];
	                  } while (--op);
	                  from = _out - dist;
	                  from_source = output;
	                }
	              }
	              else if (wnext < op) {
	                from += wsize + wnext - op;
	                op -= wnext;
	                if (op < len) {
	                  len -= op;
	                  do {
	                    output[_out++] = s_window[from++];
	                  } while (--op);
	                  from = 0;
	                  if (wnext < len) {
	                    op = wnext;
	                    len -= op;
	                    do {
	                      output[_out++] = s_window[from++];
	                    } while (--op);
	                    from = _out - dist;
	                    from_source = output;
	                  }
	                }
	              }
	              else {
	                from += wnext - op;
	                if (op < len) {
	                  len -= op;
	                  do {
	                    output[_out++] = s_window[from++];
	                  } while (--op);
	                  from = _out - dist;
	                  from_source = output;
	                }
	              }
	              while (len > 2) {
	                output[_out++] = from_source[from++];
	                output[_out++] = from_source[from++];
	                output[_out++] = from_source[from++];
	                len -= 3;
	              }
	              if (len) {
	                output[_out++] = from_source[from++];
	                if (len > 1) {
	                  output[_out++] = from_source[from++];
	                }
	              }
	            }
	            else {
	              from = _out - dist;
	              do {
	                output[_out++] = output[from++];
	                output[_out++] = output[from++];
	                output[_out++] = output[from++];
	                len -= 3;
	              } while (len > 2);
	              if (len) {
	                output[_out++] = output[from++];
	                if (len > 1) {
	                  output[_out++] = output[from++];
	                }
	              }
	            }
	          }
	          else if ((op & 64) === 0) {
	            here = dcode[(here & 0xffff) + (hold & ((1 << op) - 1))];
	            continue dodist;
	          }
	          else {
	            strm.msg = 'invalid distance code';
	            state.mode = BAD;
	            break top;
	          }
	          break;
	        }
	      }
	      else if ((op & 64) === 0) {
	        here = lcode[(here & 0xffff) + (hold & ((1 << op) - 1))];
	        continue dolen;
	      }
	      else if (op & 32) {
	        state.mode = TYPE;
	        break top;
	      }
	      else {
	        strm.msg = 'invalid literal/length code';
	        state.mode = BAD;
	        break top;
	      }
	      break;
	    }
	  } while (_in < last && _out < end);
	  len = bits >> 3;
	  _in -= len;
	  bits -= len << 3;
	  hold &= (1 << bits) - 1;
	  strm.next_in = _in;
	  strm.next_out = _out;
	  strm.avail_in = (_in < last ? 5 + (last - _in) : 5 - (_in - last));
	  strm.avail_out = (_out < end ? 257 + (end - _out) : 257 - (_out - end));
	  state.hold = hold;
	  state.bits = bits;
	  return;
	};
	return inffast;
}

var inftrees;
var hasRequiredInftrees;
function requireInftrees () {
	if (hasRequiredInftrees) return inftrees;
	hasRequiredInftrees = 1;
	var utils = requireCommon();
	var MAXBITS = 15;
	var ENOUGH_LENS = 852;
	var ENOUGH_DISTS = 592;
	var CODES = 0;
	var LENS = 1;
	var DISTS = 2;
	var lbase = [
	  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31,
	  35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0
	];
	var lext = [
	  16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 18, 18, 18, 18,
	  19, 19, 19, 19, 20, 20, 20, 20, 21, 21, 21, 21, 16, 72, 78
	];
	var dbase = [
	  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193,
	  257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145,
	  8193, 12289, 16385, 24577, 0, 0
	];
	var dext = [
	  16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 22,
	  23, 23, 24, 24, 25, 25, 26, 26, 27, 27,
	  28, 28, 29, 29, 64, 64
	];
	inftrees = function inflate_table(type, lens, lens_index, codes, table, table_index, work, opts)
	{
	  var bits = opts.bits;
	  var len = 0;
	  var sym = 0;
	  var min = 0, max = 0;
	  var root = 0;
	  var curr = 0;
	  var drop = 0;
	  var left = 0;
	  var used = 0;
	  var huff = 0;
	  var incr;
	  var fill;
	  var low;
	  var mask;
	  var next;
	  var base = null;
	  var base_index = 0;
	  var end;
	  var count = new utils.Buf16(MAXBITS + 1);
	  var offs = new utils.Buf16(MAXBITS + 1);
	  var extra = null;
	  var extra_index = 0;
	  var here_bits, here_op, here_val;
	  for (len = 0; len <= MAXBITS; len++) {
	    count[len] = 0;
	  }
	  for (sym = 0; sym < codes; sym++) {
	    count[lens[lens_index + sym]]++;
	  }
	  root = bits;
	  for (max = MAXBITS; max >= 1; max--) {
	    if (count[max] !== 0) { break; }
	  }
	  if (root > max) {
	    root = max;
	  }
	  if (max === 0) {
	    table[table_index++] = (1 << 24) | (64 << 16) | 0;
	    table[table_index++] = (1 << 24) | (64 << 16) | 0;
	    opts.bits = 1;
	    return 0;
	  }
	  for (min = 1; min < max; min++) {
	    if (count[min] !== 0) { break; }
	  }
	  if (root < min) {
	    root = min;
	  }
	  left = 1;
	  for (len = 1; len <= MAXBITS; len++) {
	    left <<= 1;
	    left -= count[len];
	    if (left < 0) {
	      return -1;
	    }
	  }
	  if (left > 0 && (type === CODES || max !== 1)) {
	    return -1;
	  }
	  offs[1] = 0;
	  for (len = 1; len < MAXBITS; len++) {
	    offs[len + 1] = offs[len] + count[len];
	  }
	  for (sym = 0; sym < codes; sym++) {
	    if (lens[lens_index + sym] !== 0) {
	      work[offs[lens[lens_index + sym]]++] = sym;
	    }
	  }
	  if (type === CODES) {
	    base = extra = work;
	    end = 19;
	  } else if (type === LENS) {
	    base = lbase;
	    base_index -= 257;
	    extra = lext;
	    extra_index -= 257;
	    end = 256;
	  } else {
	    base = dbase;
	    extra = dext;
	    end = -1;
	  }
	  huff = 0;
	  sym = 0;
	  len = min;
	  next = table_index;
	  curr = root;
	  drop = 0;
	  low = -1;
	  used = 1 << root;
	  mask = used - 1;
	  if ((type === LENS && used > ENOUGH_LENS) ||
	    (type === DISTS && used > ENOUGH_DISTS)) {
	    return 1;
	  }
	  for (;;) {
	    here_bits = len - drop;
	    if (work[sym] < end) {
	      here_op = 0;
	      here_val = work[sym];
	    }
	    else if (work[sym] > end) {
	      here_op = extra[extra_index + work[sym]];
	      here_val = base[base_index + work[sym]];
	    }
	    else {
	      here_op = 32 + 64;
	      here_val = 0;
	    }
	    incr = 1 << (len - drop);
	    fill = 1 << curr;
	    min = fill;
	    do {
	      fill -= incr;
	      table[next + (huff >> drop) + fill] = (here_bits << 24) | (here_op << 16) | here_val |0;
	    } while (fill !== 0);
	    incr = 1 << (len - 1);
	    while (huff & incr) {
	      incr >>= 1;
	    }
	    if (incr !== 0) {
	      huff &= incr - 1;
	      huff += incr;
	    } else {
	      huff = 0;
	    }
	    sym++;
	    if (--count[len] === 0) {
	      if (len === max) { break; }
	      len = lens[lens_index + work[sym]];
	    }
	    if (len > root && (huff & mask) !== low) {
	      if (drop === 0) {
	        drop = root;
	      }
	      next += min;
	      curr = len - drop;
	      left = 1 << curr;
	      while (curr + drop < max) {
	        left -= count[curr + drop];
	        if (left <= 0) { break; }
	        curr++;
	        left <<= 1;
	      }
	      used += 1 << curr;
	      if ((type === LENS && used > ENOUGH_LENS) ||
	        (type === DISTS && used > ENOUGH_DISTS)) {
	        return 1;
	      }
	      low = huff & mask;
	      table[low] = (root << 24) | (curr << 16) | (next - table_index) |0;
	    }
	  }
	  if (huff !== 0) {
	    table[next + huff] = ((len - drop) << 24) | (64 << 16) |0;
	  }
	  opts.bits = root;
	  return 0;
	};
	return inftrees;
}

var hasRequiredInflate$1;
function requireInflate$1 () {
	if (hasRequiredInflate$1) return inflate;
	hasRequiredInflate$1 = 1;
	var utils         = requireCommon();
	var adler32       = requireAdler32();
	var crc32         = requireCrc32();
	var inflate_fast  = requireInffast();
	var inflate_table = requireInftrees();
	var CODES = 0;
	var LENS = 1;
	var DISTS = 2;
	var Z_FINISH        = 4;
	var Z_BLOCK         = 5;
	var Z_TREES         = 6;
	var Z_OK            = 0;
	var Z_STREAM_END    = 1;
	var Z_NEED_DICT     = 2;
	var Z_STREAM_ERROR  = -2;
	var Z_DATA_ERROR    = -3;
	var Z_MEM_ERROR     = -4;
	var Z_BUF_ERROR     = -5;
	var Z_DEFLATED  = 8;
	var    HEAD = 1;
	var    FLAGS = 2;
	var    TIME = 3;
	var    OS = 4;
	var    EXLEN = 5;
	var    EXTRA = 6;
	var    NAME = 7;
	var    COMMENT = 8;
	var    HCRC = 9;
	var    DICTID = 10;
	var    DICT = 11;
	var        TYPE = 12;
	var        TYPEDO = 13;
	var        STORED = 14;
	var        COPY_ = 15;
	var        COPY = 16;
	var        TABLE = 17;
	var        LENLENS = 18;
	var        CODELENS = 19;
	var            LEN_ = 20;
	var            LEN = 21;
	var            LENEXT = 22;
	var            DIST = 23;
	var            DISTEXT = 24;
	var            MATCH = 25;
	var            LIT = 26;
	var    CHECK = 27;
	var    LENGTH = 28;
	var    DONE = 29;
	var    BAD = 30;
	var    MEM = 31;
	var    SYNC = 32;
	var ENOUGH_LENS = 852;
	var ENOUGH_DISTS = 592;
	var MAX_WBITS = 15;
	var DEF_WBITS = MAX_WBITS;
	function zswap32(q) {
	  return  (((q >>> 24) & 0xff) +
	          ((q >>> 8) & 0xff00) +
	          ((q & 0xff00) << 8) +
	          ((q & 0xff) << 24));
	}
	function InflateState() {
	  this.mode = 0;
	  this.last = false;
	  this.wrap = 0;
	  this.havedict = false;
	  this.flags = 0;
	  this.dmax = 0;
	  this.check = 0;
	  this.total = 0;
	  this.head = null;
	  this.wbits = 0;
	  this.wsize = 0;
	  this.whave = 0;
	  this.wnext = 0;
	  this.window = null;
	  this.hold = 0;
	  this.bits = 0;
	  this.length = 0;
	  this.offset = 0;
	  this.extra = 0;
	  this.lencode = null;
	  this.distcode = null;
	  this.lenbits = 0;
	  this.distbits = 0;
	  this.ncode = 0;
	  this.nlen = 0;
	  this.ndist = 0;
	  this.have = 0;
	  this.next = null;
	  this.lens = new utils.Buf16(320);
	  this.work = new utils.Buf16(288);
	  this.lendyn = null;
	  this.distdyn = null;
	  this.sane = 0;
	  this.back = 0;
	  this.was = 0;
	}
	function inflateResetKeep(strm) {
	  var state;
	  if (!strm || !strm.state) { return Z_STREAM_ERROR; }
	  state = strm.state;
	  strm.total_in = strm.total_out = state.total = 0;
	  strm.msg = '';
	  if (state.wrap) {
	    strm.adler = state.wrap & 1;
	  }
	  state.mode = HEAD;
	  state.last = 0;
	  state.havedict = 0;
	  state.dmax = 32768;
	  state.head = null;
	  state.hold = 0;
	  state.bits = 0;
	  state.lencode = state.lendyn = new utils.Buf32(ENOUGH_LENS);
	  state.distcode = state.distdyn = new utils.Buf32(ENOUGH_DISTS);
	  state.sane = 1;
	  state.back = -1;
	  return Z_OK;
	}
	function inflateReset(strm) {
	  var state;
	  if (!strm || !strm.state) { return Z_STREAM_ERROR; }
	  state = strm.state;
	  state.wsize = 0;
	  state.whave = 0;
	  state.wnext = 0;
	  return inflateResetKeep(strm);
	}
	function inflateReset2(strm, windowBits) {
	  var wrap;
	  var state;
	  if (!strm || !strm.state) { return Z_STREAM_ERROR; }
	  state = strm.state;
	  if (windowBits < 0) {
	    wrap = 0;
	    windowBits = -windowBits;
	  }
	  else {
	    wrap = (windowBits >> 4) + 1;
	    if (windowBits < 48) {
	      windowBits &= 15;
	    }
	  }
	  if (windowBits && (windowBits < 8 || windowBits > 15)) {
	    return Z_STREAM_ERROR;
	  }
	  if (state.window !== null && state.wbits !== windowBits) {
	    state.window = null;
	  }
	  state.wrap = wrap;
	  state.wbits = windowBits;
	  return inflateReset(strm);
	}
	function inflateInit2(strm, windowBits) {
	  var ret;
	  var state;
	  if (!strm) { return Z_STREAM_ERROR; }
	  state = new InflateState();
	  strm.state = state;
	  state.window = null;
	  ret = inflateReset2(strm, windowBits);
	  if (ret !== Z_OK) {
	    strm.state = null;
	  }
	  return ret;
	}
	function inflateInit(strm) {
	  return inflateInit2(strm, DEF_WBITS);
	}
	var virgin = true;
	var lenfix, distfix;
	function fixedtables(state) {
	  if (virgin) {
	    var sym;
	    lenfix = new utils.Buf32(512);
	    distfix = new utils.Buf32(32);
	    sym = 0;
	    while (sym < 144) { state.lens[sym++] = 8; }
	    while (sym < 256) { state.lens[sym++] = 9; }
	    while (sym < 280) { state.lens[sym++] = 7; }
	    while (sym < 288) { state.lens[sym++] = 8; }
	    inflate_table(LENS,  state.lens, 0, 288, lenfix,   0, state.work, { bits: 9 });
	    sym = 0;
	    while (sym < 32) { state.lens[sym++] = 5; }
	    inflate_table(DISTS, state.lens, 0, 32,   distfix, 0, state.work, { bits: 5 });
	    virgin = false;
	  }
	  state.lencode = lenfix;
	  state.lenbits = 9;
	  state.distcode = distfix;
	  state.distbits = 5;
	}
	function updatewindow(strm, src, end, copy) {
	  var dist;
	  var state = strm.state;
	  if (state.window === null) {
	    state.wsize = 1 << state.wbits;
	    state.wnext = 0;
	    state.whave = 0;
	    state.window = new utils.Buf8(state.wsize);
	  }
	  if (copy >= state.wsize) {
	    utils.arraySet(state.window, src, end - state.wsize, state.wsize, 0);
	    state.wnext = 0;
	    state.whave = state.wsize;
	  }
	  else {
	    dist = state.wsize - state.wnext;
	    if (dist > copy) {
	      dist = copy;
	    }
	    utils.arraySet(state.window, src, end - copy, dist, state.wnext);
	    copy -= dist;
	    if (copy) {
	      utils.arraySet(state.window, src, end - copy, copy, 0);
	      state.wnext = copy;
	      state.whave = state.wsize;
	    }
	    else {
	      state.wnext += dist;
	      if (state.wnext === state.wsize) { state.wnext = 0; }
	      if (state.whave < state.wsize) { state.whave += dist; }
	    }
	  }
	  return 0;
	}
	function inflate$1(strm, flush) {
	  var state;
	  var input, output;
	  var next;
	  var put;
	  var have, left;
	  var hold;
	  var bits;
	  var _in, _out;
	  var copy;
	  var from;
	  var from_source;
	  var here = 0;
	  var here_bits, here_op, here_val;
	  var last_bits, last_op, last_val;
	  var len;
	  var ret;
	  var hbuf = new utils.Buf8(4);
	  var opts;
	  var n;
	  var order =
	    [ 16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15 ];
	  if (!strm || !strm.state || !strm.output ||
	      (!strm.input && strm.avail_in !== 0)) {
	    return Z_STREAM_ERROR;
	  }
	  state = strm.state;
	  if (state.mode === TYPE) { state.mode = TYPEDO; }
	  put = strm.next_out;
	  output = strm.output;
	  left = strm.avail_out;
	  next = strm.next_in;
	  input = strm.input;
	  have = strm.avail_in;
	  hold = state.hold;
	  bits = state.bits;
	  _in = have;
	  _out = left;
	  ret = Z_OK;
	  inf_leave:
	  for (;;) {
	    switch (state.mode) {
	      case HEAD:
	        if (state.wrap === 0) {
	          state.mode = TYPEDO;
	          break;
	        }
	        while (bits < 16) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if ((state.wrap & 2) && hold === 0x8b1f) {
	          state.check = 0;
	          hbuf[0] = hold & 0xff;
	          hbuf[1] = (hold >>> 8) & 0xff;
	          state.check = crc32(state.check, hbuf, 2, 0);
	          hold = 0;
	          bits = 0;
	          state.mode = FLAGS;
	          break;
	        }
	        state.flags = 0;
	        if (state.head) {
	          state.head.done = false;
	        }
	        if (!(state.wrap & 1) ||
	          (((hold & 0xff) << 8) + (hold >> 8)) % 31) {
	          strm.msg = 'incorrect header check';
	          state.mode = BAD;
	          break;
	        }
	        if ((hold & 0x0f) !== Z_DEFLATED) {
	          strm.msg = 'unknown compression method';
	          state.mode = BAD;
	          break;
	        }
	        hold >>>= 4;
	        bits -= 4;
	        len = (hold & 0x0f) + 8;
	        if (state.wbits === 0) {
	          state.wbits = len;
	        }
	        else if (len > state.wbits) {
	          strm.msg = 'invalid window size';
	          state.mode = BAD;
	          break;
	        }
	        state.dmax = 1 << len;
	        strm.adler = state.check = 1;
	        state.mode = hold & 0x200 ? DICTID : TYPE;
	        hold = 0;
	        bits = 0;
	        break;
	      case FLAGS:
	        while (bits < 16) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        state.flags = hold;
	        if ((state.flags & 0xff) !== Z_DEFLATED) {
	          strm.msg = 'unknown compression method';
	          state.mode = BAD;
	          break;
	        }
	        if (state.flags & 0xe000) {
	          strm.msg = 'unknown header flags set';
	          state.mode = BAD;
	          break;
	        }
	        if (state.head) {
	          state.head.text = ((hold >> 8) & 1);
	        }
	        if (state.flags & 0x0200) {
	          hbuf[0] = hold & 0xff;
	          hbuf[1] = (hold >>> 8) & 0xff;
	          state.check = crc32(state.check, hbuf, 2, 0);
	        }
	        hold = 0;
	        bits = 0;
	        state.mode = TIME;
	      case TIME:
	        while (bits < 32) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if (state.head) {
	          state.head.time = hold;
	        }
	        if (state.flags & 0x0200) {
	          hbuf[0] = hold & 0xff;
	          hbuf[1] = (hold >>> 8) & 0xff;
	          hbuf[2] = (hold >>> 16) & 0xff;
	          hbuf[3] = (hold >>> 24) & 0xff;
	          state.check = crc32(state.check, hbuf, 4, 0);
	        }
	        hold = 0;
	        bits = 0;
	        state.mode = OS;
	      case OS:
	        while (bits < 16) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if (state.head) {
	          state.head.xflags = (hold & 0xff);
	          state.head.os = (hold >> 8);
	        }
	        if (state.flags & 0x0200) {
	          hbuf[0] = hold & 0xff;
	          hbuf[1] = (hold >>> 8) & 0xff;
	          state.check = crc32(state.check, hbuf, 2, 0);
	        }
	        hold = 0;
	        bits = 0;
	        state.mode = EXLEN;
	      case EXLEN:
	        if (state.flags & 0x0400) {
	          while (bits < 16) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          state.length = hold;
	          if (state.head) {
	            state.head.extra_len = hold;
	          }
	          if (state.flags & 0x0200) {
	            hbuf[0] = hold & 0xff;
	            hbuf[1] = (hold >>> 8) & 0xff;
	            state.check = crc32(state.check, hbuf, 2, 0);
	          }
	          hold = 0;
	          bits = 0;
	        }
	        else if (state.head) {
	          state.head.extra = null;
	        }
	        state.mode = EXTRA;
	      case EXTRA:
	        if (state.flags & 0x0400) {
	          copy = state.length;
	          if (copy > have) { copy = have; }
	          if (copy) {
	            if (state.head) {
	              len = state.head.extra_len - state.length;
	              if (!state.head.extra) {
	                state.head.extra = new Array(state.head.extra_len);
	              }
	              utils.arraySet(
	                state.head.extra,
	                input,
	                next,
	                copy,
	                len
	              );
	            }
	            if (state.flags & 0x0200) {
	              state.check = crc32(state.check, input, copy, next);
	            }
	            have -= copy;
	            next += copy;
	            state.length -= copy;
	          }
	          if (state.length) { break inf_leave; }
	        }
	        state.length = 0;
	        state.mode = NAME;
	      case NAME:
	        if (state.flags & 0x0800) {
	          if (have === 0) { break inf_leave; }
	          copy = 0;
	          do {
	            len = input[next + copy++];
	            if (state.head && len &&
	                (state.length < 65536 )) {
	              state.head.name += String.fromCharCode(len);
	            }
	          } while (len && copy < have);
	          if (state.flags & 0x0200) {
	            state.check = crc32(state.check, input, copy, next);
	          }
	          have -= copy;
	          next += copy;
	          if (len) { break inf_leave; }
	        }
	        else if (state.head) {
	          state.head.name = null;
	        }
	        state.length = 0;
	        state.mode = COMMENT;
	      case COMMENT:
	        if (state.flags & 0x1000) {
	          if (have === 0) { break inf_leave; }
	          copy = 0;
	          do {
	            len = input[next + copy++];
	            if (state.head && len &&
	                (state.length < 65536 )) {
	              state.head.comment += String.fromCharCode(len);
	            }
	          } while (len && copy < have);
	          if (state.flags & 0x0200) {
	            state.check = crc32(state.check, input, copy, next);
	          }
	          have -= copy;
	          next += copy;
	          if (len) { break inf_leave; }
	        }
	        else if (state.head) {
	          state.head.comment = null;
	        }
	        state.mode = HCRC;
	      case HCRC:
	        if (state.flags & 0x0200) {
	          while (bits < 16) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          if (hold !== (state.check & 0xffff)) {
	            strm.msg = 'header crc mismatch';
	            state.mode = BAD;
	            break;
	          }
	          hold = 0;
	          bits = 0;
	        }
	        if (state.head) {
	          state.head.hcrc = ((state.flags >> 9) & 1);
	          state.head.done = true;
	        }
	        strm.adler = state.check = 0;
	        state.mode = TYPE;
	        break;
	      case DICTID:
	        while (bits < 32) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        strm.adler = state.check = zswap32(hold);
	        hold = 0;
	        bits = 0;
	        state.mode = DICT;
	      case DICT:
	        if (state.havedict === 0) {
	          strm.next_out = put;
	          strm.avail_out = left;
	          strm.next_in = next;
	          strm.avail_in = have;
	          state.hold = hold;
	          state.bits = bits;
	          return Z_NEED_DICT;
	        }
	        strm.adler = state.check = 1;
	        state.mode = TYPE;
	      case TYPE:
	        if (flush === Z_BLOCK || flush === Z_TREES) { break inf_leave; }
	      case TYPEDO:
	        if (state.last) {
	          hold >>>= bits & 7;
	          bits -= bits & 7;
	          state.mode = CHECK;
	          break;
	        }
	        while (bits < 3) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        state.last = (hold & 0x01);
	        hold >>>= 1;
	        bits -= 1;
	        switch ((hold & 0x03)) {
	          case 0:
	            state.mode = STORED;
	            break;
	          case 1:
	            fixedtables(state);
	            state.mode = LEN_;
	            if (flush === Z_TREES) {
	              hold >>>= 2;
	              bits -= 2;
	              break inf_leave;
	            }
	            break;
	          case 2:
	            state.mode = TABLE;
	            break;
	          case 3:
	            strm.msg = 'invalid block type';
	            state.mode = BAD;
	        }
	        hold >>>= 2;
	        bits -= 2;
	        break;
	      case STORED:
	        hold >>>= bits & 7;
	        bits -= bits & 7;
	        while (bits < 32) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if ((hold & 0xffff) !== ((hold >>> 16) ^ 0xffff)) {
	          strm.msg = 'invalid stored block lengths';
	          state.mode = BAD;
	          break;
	        }
	        state.length = hold & 0xffff;
	        hold = 0;
	        bits = 0;
	        state.mode = COPY_;
	        if (flush === Z_TREES) { break inf_leave; }
	      case COPY_:
	        state.mode = COPY;
	      case COPY:
	        copy = state.length;
	        if (copy) {
	          if (copy > have) { copy = have; }
	          if (copy > left) { copy = left; }
	          if (copy === 0) { break inf_leave; }
	          utils.arraySet(output, input, next, copy, put);
	          have -= copy;
	          next += copy;
	          left -= copy;
	          put += copy;
	          state.length -= copy;
	          break;
	        }
	        state.mode = TYPE;
	        break;
	      case TABLE:
	        while (bits < 14) {
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        state.nlen = (hold & 0x1f) + 257;
	        hold >>>= 5;
	        bits -= 5;
	        state.ndist = (hold & 0x1f) + 1;
	        hold >>>= 5;
	        bits -= 5;
	        state.ncode = (hold & 0x0f) + 4;
	        hold >>>= 4;
	        bits -= 4;
	        if (state.nlen > 286 || state.ndist > 30) {
	          strm.msg = 'too many length or distance symbols';
	          state.mode = BAD;
	          break;
	        }
	        state.have = 0;
	        state.mode = LENLENS;
	      case LENLENS:
	        while (state.have < state.ncode) {
	          while (bits < 3) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          state.lens[order[state.have++]] = (hold & 0x07);
	          hold >>>= 3;
	          bits -= 3;
	        }
	        while (state.have < 19) {
	          state.lens[order[state.have++]] = 0;
	        }
	        state.lencode = state.lendyn;
	        state.lenbits = 7;
	        opts = { bits: state.lenbits };
	        ret = inflate_table(CODES, state.lens, 0, 19, state.lencode, 0, state.work, opts);
	        state.lenbits = opts.bits;
	        if (ret) {
	          strm.msg = 'invalid code lengths set';
	          state.mode = BAD;
	          break;
	        }
	        state.have = 0;
	        state.mode = CODELENS;
	      case CODELENS:
	        while (state.have < state.nlen + state.ndist) {
	          for (;;) {
	            here = state.lencode[hold & ((1 << state.lenbits) - 1)];
	            here_bits = here >>> 24;
	            here_op = (here >>> 16) & 0xff;
	            here_val = here & 0xffff;
	            if ((here_bits) <= bits) { break; }
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          if (here_val < 16) {
	            hold >>>= here_bits;
	            bits -= here_bits;
	            state.lens[state.have++] = here_val;
	          }
	          else {
	            if (here_val === 16) {
	              n = here_bits + 2;
	              while (bits < n) {
	                if (have === 0) { break inf_leave; }
	                have--;
	                hold += input[next++] << bits;
	                bits += 8;
	              }
	              hold >>>= here_bits;
	              bits -= here_bits;
	              if (state.have === 0) {
	                strm.msg = 'invalid bit length repeat';
	                state.mode = BAD;
	                break;
	              }
	              len = state.lens[state.have - 1];
	              copy = 3 + (hold & 0x03);
	              hold >>>= 2;
	              bits -= 2;
	            }
	            else if (here_val === 17) {
	              n = here_bits + 3;
	              while (bits < n) {
	                if (have === 0) { break inf_leave; }
	                have--;
	                hold += input[next++] << bits;
	                bits += 8;
	              }
	              hold >>>= here_bits;
	              bits -= here_bits;
	              len = 0;
	              copy = 3 + (hold & 0x07);
	              hold >>>= 3;
	              bits -= 3;
	            }
	            else {
	              n = here_bits + 7;
	              while (bits < n) {
	                if (have === 0) { break inf_leave; }
	                have--;
	                hold += input[next++] << bits;
	                bits += 8;
	              }
	              hold >>>= here_bits;
	              bits -= here_bits;
	              len = 0;
	              copy = 11 + (hold & 0x7f);
	              hold >>>= 7;
	              bits -= 7;
	            }
	            if (state.have + copy > state.nlen + state.ndist) {
	              strm.msg = 'invalid bit length repeat';
	              state.mode = BAD;
	              break;
	            }
	            while (copy--) {
	              state.lens[state.have++] = len;
	            }
	          }
	        }
	        if (state.mode === BAD) { break; }
	        if (state.lens[256] === 0) {
	          strm.msg = 'invalid code -- missing end-of-block';
	          state.mode = BAD;
	          break;
	        }
	        state.lenbits = 9;
	        opts = { bits: state.lenbits };
	        ret = inflate_table(LENS, state.lens, 0, state.nlen, state.lencode, 0, state.work, opts);
	        state.lenbits = opts.bits;
	        if (ret) {
	          strm.msg = 'invalid literal/lengths set';
	          state.mode = BAD;
	          break;
	        }
	        state.distbits = 6;
	        state.distcode = state.distdyn;
	        opts = { bits: state.distbits };
	        ret = inflate_table(DISTS, state.lens, state.nlen, state.ndist, state.distcode, 0, state.work, opts);
	        state.distbits = opts.bits;
	        if (ret) {
	          strm.msg = 'invalid distances set';
	          state.mode = BAD;
	          break;
	        }
	        state.mode = LEN_;
	        if (flush === Z_TREES) { break inf_leave; }
	      case LEN_:
	        state.mode = LEN;
	      case LEN:
	        if (have >= 6 && left >= 258) {
	          strm.next_out = put;
	          strm.avail_out = left;
	          strm.next_in = next;
	          strm.avail_in = have;
	          state.hold = hold;
	          state.bits = bits;
	          inflate_fast(strm, _out);
	          put = strm.next_out;
	          output = strm.output;
	          left = strm.avail_out;
	          next = strm.next_in;
	          input = strm.input;
	          have = strm.avail_in;
	          hold = state.hold;
	          bits = state.bits;
	          if (state.mode === TYPE) {
	            state.back = -1;
	          }
	          break;
	        }
	        state.back = 0;
	        for (;;) {
	          here = state.lencode[hold & ((1 << state.lenbits) - 1)];
	          here_bits = here >>> 24;
	          here_op = (here >>> 16) & 0xff;
	          here_val = here & 0xffff;
	          if (here_bits <= bits) { break; }
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if (here_op && (here_op & 0xf0) === 0) {
	          last_bits = here_bits;
	          last_op = here_op;
	          last_val = here_val;
	          for (;;) {
	            here = state.lencode[last_val +
	                    ((hold & ((1 << (last_bits + last_op)) - 1)) >> last_bits)];
	            here_bits = here >>> 24;
	            here_op = (here >>> 16) & 0xff;
	            here_val = here & 0xffff;
	            if ((last_bits + here_bits) <= bits) { break; }
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          hold >>>= last_bits;
	          bits -= last_bits;
	          state.back += last_bits;
	        }
	        hold >>>= here_bits;
	        bits -= here_bits;
	        state.back += here_bits;
	        state.length = here_val;
	        if (here_op === 0) {
	          state.mode = LIT;
	          break;
	        }
	        if (here_op & 32) {
	          state.back = -1;
	          state.mode = TYPE;
	          break;
	        }
	        if (here_op & 64) {
	          strm.msg = 'invalid literal/length code';
	          state.mode = BAD;
	          break;
	        }
	        state.extra = here_op & 15;
	        state.mode = LENEXT;
	      case LENEXT:
	        if (state.extra) {
	          n = state.extra;
	          while (bits < n) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          state.length += hold & ((1 << state.extra) - 1);
	          hold >>>= state.extra;
	          bits -= state.extra;
	          state.back += state.extra;
	        }
	        state.was = state.length;
	        state.mode = DIST;
	      case DIST:
	        for (;;) {
	          here = state.distcode[hold & ((1 << state.distbits) - 1)];
	          here_bits = here >>> 24;
	          here_op = (here >>> 16) & 0xff;
	          here_val = here & 0xffff;
	          if ((here_bits) <= bits) { break; }
	          if (have === 0) { break inf_leave; }
	          have--;
	          hold += input[next++] << bits;
	          bits += 8;
	        }
	        if ((here_op & 0xf0) === 0) {
	          last_bits = here_bits;
	          last_op = here_op;
	          last_val = here_val;
	          for (;;) {
	            here = state.distcode[last_val +
	                    ((hold & ((1 << (last_bits + last_op)) - 1)) >> last_bits)];
	            here_bits = here >>> 24;
	            here_op = (here >>> 16) & 0xff;
	            here_val = here & 0xffff;
	            if ((last_bits + here_bits) <= bits) { break; }
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          hold >>>= last_bits;
	          bits -= last_bits;
	          state.back += last_bits;
	        }
	        hold >>>= here_bits;
	        bits -= here_bits;
	        state.back += here_bits;
	        if (here_op & 64) {
	          strm.msg = 'invalid distance code';
	          state.mode = BAD;
	          break;
	        }
	        state.offset = here_val;
	        state.extra = (here_op) & 15;
	        state.mode = DISTEXT;
	      case DISTEXT:
	        if (state.extra) {
	          n = state.extra;
	          while (bits < n) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          state.offset += hold & ((1 << state.extra) - 1);
	          hold >>>= state.extra;
	          bits -= state.extra;
	          state.back += state.extra;
	        }
	        if (state.offset > state.dmax) {
	          strm.msg = 'invalid distance too far back';
	          state.mode = BAD;
	          break;
	        }
	        state.mode = MATCH;
	      case MATCH:
	        if (left === 0) { break inf_leave; }
	        copy = _out - left;
	        if (state.offset > copy) {
	          copy = state.offset - copy;
	          if (copy > state.whave) {
	            if (state.sane) {
	              strm.msg = 'invalid distance too far back';
	              state.mode = BAD;
	              break;
	            }
	          }
	          if (copy > state.wnext) {
	            copy -= state.wnext;
	            from = state.wsize - copy;
	          }
	          else {
	            from = state.wnext - copy;
	          }
	          if (copy > state.length) { copy = state.length; }
	          from_source = state.window;
	        }
	        else {
	          from_source = output;
	          from = put - state.offset;
	          copy = state.length;
	        }
	        if (copy > left) { copy = left; }
	        left -= copy;
	        state.length -= copy;
	        do {
	          output[put++] = from_source[from++];
	        } while (--copy);
	        if (state.length === 0) { state.mode = LEN; }
	        break;
	      case LIT:
	        if (left === 0) { break inf_leave; }
	        output[put++] = state.length;
	        left--;
	        state.mode = LEN;
	        break;
	      case CHECK:
	        if (state.wrap) {
	          while (bits < 32) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold |= input[next++] << bits;
	            bits += 8;
	          }
	          _out -= left;
	          strm.total_out += _out;
	          state.total += _out;
	          if (_out) {
	            strm.adler = state.check =
	                (state.flags ? crc32(state.check, output, _out, put - _out) : adler32(state.check, output, _out, put - _out));
	          }
	          _out = left;
	          if ((state.flags ? hold : zswap32(hold)) !== state.check) {
	            strm.msg = 'incorrect data check';
	            state.mode = BAD;
	            break;
	          }
	          hold = 0;
	          bits = 0;
	        }
	        state.mode = LENGTH;
	      case LENGTH:
	        if (state.wrap && state.flags) {
	          while (bits < 32) {
	            if (have === 0) { break inf_leave; }
	            have--;
	            hold += input[next++] << bits;
	            bits += 8;
	          }
	          if (hold !== (state.total & 0xffffffff)) {
	            strm.msg = 'incorrect length check';
	            state.mode = BAD;
	            break;
	          }
	          hold = 0;
	          bits = 0;
	        }
	        state.mode = DONE;
	      case DONE:
	        ret = Z_STREAM_END;
	        break inf_leave;
	      case BAD:
	        ret = Z_DATA_ERROR;
	        break inf_leave;
	      case MEM:
	        return Z_MEM_ERROR;
	      case SYNC:
	      default:
	        return Z_STREAM_ERROR;
	    }
	  }
	  strm.next_out = put;
	  strm.avail_out = left;
	  strm.next_in = next;
	  strm.avail_in = have;
	  state.hold = hold;
	  state.bits = bits;
	  if (state.wsize || (_out !== strm.avail_out && state.mode < BAD &&
	                      (state.mode < CHECK || flush !== Z_FINISH))) {
	    if (updatewindow(strm, strm.output, strm.next_out, _out - strm.avail_out)) ;
	  }
	  _in -= strm.avail_in;
	  _out -= strm.avail_out;
	  strm.total_in += _in;
	  strm.total_out += _out;
	  state.total += _out;
	  if (state.wrap && _out) {
	    strm.adler = state.check =
	      (state.flags ? crc32(state.check, output, _out, strm.next_out - _out) : adler32(state.check, output, _out, strm.next_out - _out));
	  }
	  strm.data_type = state.bits + (state.last ? 64 : 0) +
	                    (state.mode === TYPE ? 128 : 0) +
	                    (state.mode === LEN_ || state.mode === COPY_ ? 256 : 0);
	  if (((_in === 0 && _out === 0) || flush === Z_FINISH) && ret === Z_OK) {
	    ret = Z_BUF_ERROR;
	  }
	  return ret;
	}
	function inflateEnd(strm) {
	  if (!strm || !strm.state ) {
	    return Z_STREAM_ERROR;
	  }
	  var state = strm.state;
	  if (state.window) {
	    state.window = null;
	  }
	  strm.state = null;
	  return Z_OK;
	}
	function inflateGetHeader(strm, head) {
	  var state;
	  if (!strm || !strm.state) { return Z_STREAM_ERROR; }
	  state = strm.state;
	  if ((state.wrap & 2) === 0) { return Z_STREAM_ERROR; }
	  state.head = head;
	  head.done = false;
	  return Z_OK;
	}
	function inflateSetDictionary(strm, dictionary) {
	  var dictLength = dictionary.length;
	  var state;
	  var dictid;
	  var ret;
	  if (!strm  || !strm.state ) { return Z_STREAM_ERROR; }
	  state = strm.state;
	  if (state.wrap !== 0 && state.mode !== DICT) {
	    return Z_STREAM_ERROR;
	  }
	  if (state.mode === DICT) {
	    dictid = 1;
	    dictid = adler32(dictid, dictionary, dictLength, 0);
	    if (dictid !== state.check) {
	      return Z_DATA_ERROR;
	    }
	  }
	  ret = updatewindow(strm, dictionary, dictLength, dictLength);
	  if (ret) {
	    state.mode = MEM;
	    return Z_MEM_ERROR;
	  }
	  state.havedict = 1;
	  return Z_OK;
	}
	inflate.inflateReset = inflateReset;
	inflate.inflateReset2 = inflateReset2;
	inflate.inflateResetKeep = inflateResetKeep;
	inflate.inflateInit = inflateInit;
	inflate.inflateInit2 = inflateInit2;
	inflate.inflate = inflate$1;
	inflate.inflateEnd = inflateEnd;
	inflate.inflateGetHeader = inflateGetHeader;
	inflate.inflateSetDictionary = inflateSetDictionary;
	inflate.inflateInfo = 'pako inflate (from Nodeca project)';
	return inflate;
}

var constants;
var hasRequiredConstants;
function requireConstants () {
	if (hasRequiredConstants) return constants;
	hasRequiredConstants = 1;
	constants = {
	  Z_NO_FLUSH:         0,
	  Z_PARTIAL_FLUSH:    1,
	  Z_SYNC_FLUSH:       2,
	  Z_FULL_FLUSH:       3,
	  Z_FINISH:           4,
	  Z_BLOCK:            5,
	  Z_TREES:            6,
	  Z_OK:               0,
	  Z_STREAM_END:       1,
	  Z_NEED_DICT:        2,
	  Z_ERRNO:           -1,
	  Z_STREAM_ERROR:    -2,
	  Z_DATA_ERROR:      -3,
	  Z_BUF_ERROR:       -5,
	  Z_NO_COMPRESSION:         0,
	  Z_BEST_SPEED:             1,
	  Z_BEST_COMPRESSION:       9,
	  Z_DEFAULT_COMPRESSION:   -1,
	  Z_FILTERED:               1,
	  Z_HUFFMAN_ONLY:           2,
	  Z_RLE:                    3,
	  Z_FIXED:                  4,
	  Z_DEFAULT_STRATEGY:       0,
	  Z_BINARY:                 0,
	  Z_TEXT:                   1,
	  Z_UNKNOWN:                2,
	  Z_DEFLATED:               8
	};
	return constants;
}

var gzheader;
var hasRequiredGzheader;
function requireGzheader () {
	if (hasRequiredGzheader) return gzheader;
	hasRequiredGzheader = 1;
	function GZheader() {
	  this.text       = 0;
	  this.time       = 0;
	  this.xflags     = 0;
	  this.os         = 0;
	  this.extra      = null;
	  this.extra_len  = 0;
	  this.name       = '';
	  this.comment    = '';
	  this.hcrc       = 0;
	  this.done       = false;
	}
	gzheader = GZheader;
	return gzheader;
}

var hasRequiredInflate;
function requireInflate () {
	if (hasRequiredInflate) return inflate$1;
	hasRequiredInflate = 1;
	var zlib_inflate = requireInflate$1();
	var utils        = requireCommon();
	var strings      = requireStrings();
	var c            = requireConstants();
	var msg          = requireMessages();
	var ZStream      = requireZstream();
	var GZheader     = requireGzheader();
	var toString = Object.prototype.toString;
	function Inflate(options) {
	  if (!(this instanceof Inflate)) return new Inflate(options);
	  this.options = utils.assign({
	    chunkSize: 16384,
	    windowBits: 0,
	    to: ''
	  }, options || {});
	  var opt = this.options;
	  if (opt.raw && (opt.windowBits >= 0) && (opt.windowBits < 16)) {
	    opt.windowBits = -opt.windowBits;
	    if (opt.windowBits === 0) { opt.windowBits = -15; }
	  }
	  if ((opt.windowBits >= 0) && (opt.windowBits < 16) &&
	      !(options && options.windowBits)) {
	    opt.windowBits += 32;
	  }
	  if ((opt.windowBits > 15) && (opt.windowBits < 48)) {
	    if ((opt.windowBits & 15) === 0) {
	      opt.windowBits |= 15;
	    }
	  }
	  this.err    = 0;
	  this.msg    = '';
	  this.ended  = false;
	  this.chunks = [];
	  this.strm   = new ZStream();
	  this.strm.avail_out = 0;
	  var status  = zlib_inflate.inflateInit2(
	    this.strm,
	    opt.windowBits
	  );
	  if (status !== c.Z_OK) {
	    throw new Error(msg[status]);
	  }
	  this.header = new GZheader();
	  zlib_inflate.inflateGetHeader(this.strm, this.header);
	  if (opt.dictionary) {
	    if (typeof opt.dictionary === 'string') {
	      opt.dictionary = strings.string2buf(opt.dictionary);
	    } else if (toString.call(opt.dictionary) === '[object ArrayBuffer]') {
	      opt.dictionary = new Uint8Array(opt.dictionary);
	    }
	    if (opt.raw) {
	      status = zlib_inflate.inflateSetDictionary(this.strm, opt.dictionary);
	      if (status !== c.Z_OK) {
	        throw new Error(msg[status]);
	      }
	    }
	  }
	}
	Inflate.prototype.push = function (data, mode) {
	  var strm = this.strm;
	  var chunkSize = this.options.chunkSize;
	  var dictionary = this.options.dictionary;
	  var status, _mode;
	  var next_out_utf8, tail, utf8str;
	  var allowBufError = false;
	  if (this.ended) { return false; }
	  _mode = (mode === ~~mode) ? mode : ((mode === true) ? c.Z_FINISH : c.Z_NO_FLUSH);
	  if (typeof data === 'string') {
	    strm.input = strings.binstring2buf(data);
	  } else if (toString.call(data) === '[object ArrayBuffer]') {
	    strm.input = new Uint8Array(data);
	  } else {
	    strm.input = data;
	  }
	  strm.next_in = 0;
	  strm.avail_in = strm.input.length;
	  do {
	    if (strm.avail_out === 0) {
	      strm.output = new utils.Buf8(chunkSize);
	      strm.next_out = 0;
	      strm.avail_out = chunkSize;
	    }
	    status = zlib_inflate.inflate(strm, c.Z_NO_FLUSH);
	    if (status === c.Z_NEED_DICT && dictionary) {
	      status = zlib_inflate.inflateSetDictionary(this.strm, dictionary);
	    }
	    if (status === c.Z_BUF_ERROR && allowBufError === true) {
	      status = c.Z_OK;
	      allowBufError = false;
	    }
	    if (status !== c.Z_STREAM_END && status !== c.Z_OK) {
	      this.onEnd(status);
	      this.ended = true;
	      return false;
	    }
	    if (strm.next_out) {
	      if (strm.avail_out === 0 || status === c.Z_STREAM_END || (strm.avail_in === 0 && (_mode === c.Z_FINISH || _mode === c.Z_SYNC_FLUSH))) {
	        if (this.options.to === 'string') {
	          next_out_utf8 = strings.utf8border(strm.output, strm.next_out);
	          tail = strm.next_out - next_out_utf8;
	          utf8str = strings.buf2string(strm.output, next_out_utf8);
	          strm.next_out = tail;
	          strm.avail_out = chunkSize - tail;
	          if (tail) { utils.arraySet(strm.output, strm.output, next_out_utf8, tail, 0); }
	          this.onData(utf8str);
	        } else {
	          this.onData(utils.shrinkBuf(strm.output, strm.next_out));
	        }
	      }
	    }
	    if (strm.avail_in === 0 && strm.avail_out === 0) {
	      allowBufError = true;
	    }
	  } while ((strm.avail_in > 0 || strm.avail_out === 0) && status !== c.Z_STREAM_END);
	  if (status === c.Z_STREAM_END) {
	    _mode = c.Z_FINISH;
	  }
	  if (_mode === c.Z_FINISH) {
	    status = zlib_inflate.inflateEnd(this.strm);
	    this.onEnd(status);
	    this.ended = true;
	    return status === c.Z_OK;
	  }
	  if (_mode === c.Z_SYNC_FLUSH) {
	    this.onEnd(c.Z_OK);
	    strm.avail_out = 0;
	    return true;
	  }
	  return true;
	};
	Inflate.prototype.onData = function (chunk) {
	  this.chunks.push(chunk);
	};
	Inflate.prototype.onEnd = function (status) {
	  if (status === c.Z_OK) {
	    if (this.options.to === 'string') {
	      this.result = this.chunks.join('');
	    } else {
	      this.result = utils.flattenChunks(this.chunks);
	    }
	  }
	  this.chunks = [];
	  this.err = status;
	  this.msg = this.strm.msg;
	};
	function inflate(input, options) {
	  var inflator = new Inflate(options);
	  inflator.push(input, true);
	  if (inflator.err) { throw inflator.msg || msg[inflator.err]; }
	  return inflator.result;
	}
	function inflateRaw(input, options) {
	  options = options || {};
	  options.raw = true;
	  return inflate(input, options);
	}
	inflate$1.Inflate = Inflate;
	inflate$1.inflate = inflate;
	inflate$1.inflateRaw = inflateRaw;
	inflate$1.ungzip  = inflate;
	return inflate$1;
}

var pako_1;
var hasRequiredPako;
function requirePako () {
	if (hasRequiredPako) return pako_1;
	hasRequiredPako = 1;
	var assign    = requireCommon().assign;
	var deflate   = requireDeflate();
	var inflate   = requireInflate();
	var constants = requireConstants();
	var pako = {};
	assign(pako, deflate, inflate, constants);
	pako_1 = pako;
	return pako_1;
}

var hasRequiredUPNG;
function requireUPNG () {
	if (hasRequiredUPNG) return UPNG$1.exports;
	hasRequiredUPNG = 1;
	(function (module) {
(function(){
		var UPNG = {};
		var pako;
		{module.exports = UPNG;}
		if (typeof commonjsRequire == "function") {pako = requirePako();}  else {pako = window.pako;}
		(function(UPNG, pako){
		UPNG.toRGBA8 = function(out)
		{
			var w = out.width, h = out.height;
			if(out.tabs.acTL==null) return [UPNG.toRGBA8.decodeImage(out.data, w, h, out).buffer];
			var frms = [];
			if(out.frames[0].data==null) out.frames[0].data = out.data;
			var img, empty = new Uint8Array(w*h*4);
			for(var i=0; i<out.frames.length; i++)
			{
				var frm = out.frames[i];
				var fx=frm.rect.x, fy=frm.rect.y, fw = frm.rect.width, fh = frm.rect.height;
				var fdata = UPNG.toRGBA8.decodeImage(frm.data, fw,fh, out);
				if(i==0) img = fdata;
				else if(frm.blend  ==0) UPNG._copyTile(fdata, fw, fh, img, w, h, fx, fy, 0);
				else if(frm.blend  ==1) UPNG._copyTile(fdata, fw, fh, img, w, h, fx, fy, 1);
				frms.push(img.buffer);  img = img.slice(0);
				if     (frm.dispose==0) ;
				else if(frm.dispose==1) UPNG._copyTile(empty, fw, fh, img, w, h, fx, fy, 0);
				else if(frm.dispose==2) {
					var pi = i-1;
					while(out.frames[pi].dispose==2) pi--;
					img = new Uint8Array(frms[pi]).slice(0);
				}
			}
			return frms;
		};
		UPNG.toRGBA8.decodeImage = function(data, w, h, out)
		{
			var area = w*h, bpp = UPNG.decode._getBPP(out);
			var bpl = Math.ceil(w*bpp/8);
			var bf = new Uint8Array(area*4), bf32 = new Uint32Array(bf.buffer);
			var ctype = out.ctype, depth = out.depth;
			var rs = UPNG._bin.readUshort;
			if     (ctype==6) {
				var qarea = area<<2;
				if(depth== 8) for(var i=0; i<qarea;i++) {  bf[i] = data[i];   }
				if(depth==16) for(var i=0; i<qarea;i++) {  bf[i] = data[i<<1];  }
			}
			else if(ctype==2) {
				var ts=out.tabs["tRNS"], tr=-1, tg=-1, tb=-1;
				if(ts) {  tr=ts[0];  tg=ts[1];  tb=ts[2];  }
				if(depth== 8) for(var i=0; i<area; i++) {  var qi=i<<2, ti=i*3;  bf[qi] = data[ti];  bf[qi+1] = data[ti+1];  bf[qi+2] = data[ti+2];  bf[qi+3] = 255;
					if(tr!=-1 && data[ti]   ==tr && data[ti+1]   ==tg && data[ti+2]   ==tb) bf[qi+3] = 0;  }
				if(depth==16) for(var i=0; i<area; i++) {  var qi=i<<2, ti=i*6;  bf[qi] = data[ti];  bf[qi+1] = data[ti+2];  bf[qi+2] = data[ti+4];  bf[qi+3] = 255;
					if(tr!=-1 && rs(data,ti)==tr && rs(data,ti+2)==tg && rs(data,ti+4)==tb) bf[qi+3] = 0;  }
			}
			else if(ctype==3) {
				var p=out.tabs["PLTE"], ap=out.tabs["tRNS"], tl=ap?ap.length:0;
				if(depth==1) for(var y=0; y<h; y++) {  var s0 = y*bpl, t0 = y*w;
					for(var i=0; i<w; i++) { var qi=(t0+i)<<2, j=((data[s0+(i>>3)]>>(7-((i&7)<<0)))& 1), cj=3*j;  bf[qi]=p[cj];  bf[qi+1]=p[cj+1];  bf[qi+2]=p[cj+2];  bf[qi+3]=(j<tl)?ap[j]:255;  }
				}
				if(depth==2) for(var y=0; y<h; y++) {  var s0 = y*bpl, t0 = y*w;
					for(var i=0; i<w; i++) { var qi=(t0+i)<<2, j=((data[s0+(i>>2)]>>(6-((i&3)<<1)))& 3), cj=3*j;  bf[qi]=p[cj];  bf[qi+1]=p[cj+1];  bf[qi+2]=p[cj+2];  bf[qi+3]=(j<tl)?ap[j]:255;  }
				}
				if(depth==4) for(var y=0; y<h; y++) {  var s0 = y*bpl, t0 = y*w;
					for(var i=0; i<w; i++) { var qi=(t0+i)<<2, j=((data[s0+(i>>1)]>>(4-((i&1)<<2)))&15), cj=3*j;  bf[qi]=p[cj];  bf[qi+1]=p[cj+1];  bf[qi+2]=p[cj+2];  bf[qi+3]=(j<tl)?ap[j]:255;  }
				}
				if(depth==8) for(var i=0; i<area; i++ ) {  var qi=i<<2, j=data[i]                      , cj=3*j;  bf[qi]=p[cj];  bf[qi+1]=p[cj+1];  bf[qi+2]=p[cj+2];  bf[qi+3]=(j<tl)?ap[j]:255;  }
			}
			else if(ctype==4) {
				if(depth== 8)  for(var i=0; i<area; i++) {  var qi=i<<2, di=i<<1, gr=data[di];  bf[qi]=gr;  bf[qi+1]=gr;  bf[qi+2]=gr;  bf[qi+3]=data[di+1];  }
				if(depth==16)  for(var i=0; i<area; i++) {  var qi=i<<2, di=i<<2, gr=data[di];  bf[qi]=gr;  bf[qi+1]=gr;  bf[qi+2]=gr;  bf[qi+3]=data[di+2];  }
			}
			else if(ctype==0) {
				var tr = out.tabs["tRNS"] ? out.tabs["tRNS"] : -1;
				if(depth== 1) for(var i=0; i<area; i++) {  var gr=255*((data[i>>3]>>(7 -((i&7)   )))& 1), al=(gr==tr*255)?0:255;  bf32[i]=(al<<24)|(gr<<16)|(gr<<8)|gr;  }
				if(depth== 2) for(var i=0; i<area; i++) {  var gr= 85*((data[i>>2]>>(6 -((i&3)<<1)))& 3), al=(gr==tr* 85)?0:255;  bf32[i]=(al<<24)|(gr<<16)|(gr<<8)|gr;  }
				if(depth== 4) for(var i=0; i<area; i++) {  var gr= 17*((data[i>>1]>>(4 -((i&1)<<2)))&15), al=(gr==tr* 17)?0:255;  bf32[i]=(al<<24)|(gr<<16)|(gr<<8)|gr;  }
				if(depth== 8) for(var i=0; i<area; i++) {  var gr=data[i  ] , al=(gr           ==tr)?0:255;  bf32[i]=(al<<24)|(gr<<16)|(gr<<8)|gr;  }
				if(depth==16) for(var i=0; i<area; i++) {  var gr=data[i<<1], al=(rs(data,i<<1)==tr)?0:255;  bf32[i]=(al<<24)|(gr<<16)|(gr<<8)|gr;  }
			}
			return bf;
		};
		UPNG.decode = function(buff)
		{
			var data = new Uint8Array(buff), offset = 8, bin = UPNG._bin, rUs = bin.readUshort, rUi = bin.readUint;
			var out = {tabs:{}, frames:[]};
			var dd = new Uint8Array(data.length), doff = 0;
			var fd, foff = 0;
			var mgck = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
			for(var i=0; i<8; i++) if(data[i]!=mgck[i]) throw "The input is not a PNG file!";
			while(offset<data.length)
			{
				var len  = bin.readUint(data, offset);  offset += 4;
				var type = bin.readASCII(data, offset, 4);  offset += 4;
				if     (type=="IHDR")  {  UPNG.decode._IHDR(data, offset, out);  }
				else if(type=="IDAT") {
					for(var i=0; i<len; i++) dd[doff+i] = data[offset+i];
					doff += len;
				}
				else if(type=="acTL")  {
					out.tabs[type] = {  num_frames:rUi(data, offset), num_plays:rUi(data, offset+4)  };
					fd = new Uint8Array(data.length);
				}
				else if(type=="fcTL")  {
					if(foff!=0) {  var fr = out.frames[out.frames.length-1];
						fr.data = UPNG.decode._decompress(out, fd.slice(0,foff), fr.rect.width, fr.rect.height);  foff=0;
					}
					var rct = {x:rUi(data, offset+12),y:rUi(data, offset+16),width:rUi(data, offset+4),height:rUi(data, offset+8)};
					var del = rUs(data, offset+22);  del = rUs(data, offset+20) / (del==0?100:del);
					var frm = {rect:rct, delay:Math.round(del*1000), dispose:data[offset+24], blend:data[offset+25]};
					out.frames.push(frm);
				}
				else if(type=="fdAT") {
					for(var i=0; i<len-4; i++) fd[foff+i] = data[offset+i+4];
					foff += len-4;
				}
				else if(type=="pHYs") {
					out.tabs[type] = [bin.readUint(data, offset), bin.readUint(data, offset+4), data[offset+8]];
				}
				else if(type=="cHRM") {
					out.tabs[type] = [];
					for(var i=0; i<8; i++) out.tabs[type].push(bin.readUint(data, offset+i*4));
				}
				else if(type=="tEXt") {
					if(out.tabs[type]==null) out.tabs[type] = {};
					var nz = bin.nextZero(data, offset);
					var keyw = bin.readASCII(data, offset, nz-offset);
					var text = bin.readASCII(data, nz+1, offset+len-nz-1);
					out.tabs[type][keyw] = text;
				}
				else if(type=="iTXt") {
					if(out.tabs[type]==null) out.tabs[type] = {};
					var nz = 0, off = offset;
					nz = bin.nextZero(data, off);
					var keyw = bin.readASCII(data, off, nz-off);  off = nz + 1;
					data[off]; data[off+1];  off+=2;
					nz = bin.nextZero(data, off);
					bin.readASCII(data, off, nz-off);  off = nz + 1;
					nz = bin.nextZero(data, off);
					bin.readUTF8(data, off, nz-off);  off = nz + 1;
					var text  = bin.readUTF8(data, off, len-(off-offset));
					out.tabs[type][keyw] = text;
				}
				else if(type=="PLTE") {
					out.tabs[type] = bin.readBytes(data, offset, len);
				}
				else if(type=="hIST") {
					var pl = out.tabs["PLTE"].length/3;
					out.tabs[type] = [];  for(var i=0; i<pl; i++) out.tabs[type].push(rUs(data, offset+i*2));
				}
				else if(type=="tRNS") {
					if     (out.ctype==3) out.tabs[type] = bin.readBytes(data, offset, len);
					else if(out.ctype==0) out.tabs[type] = rUs(data, offset);
					else if(out.ctype==2) out.tabs[type] = [ rUs(data,offset),rUs(data,offset+2),rUs(data,offset+4) ];
				}
				else if(type=="gAMA") out.tabs[type] = bin.readUint(data, offset)/100000;
				else if(type=="sRGB") out.tabs[type] = data[offset];
				else if(type=="bKGD")
				{
					if     (out.ctype==0 || out.ctype==4) out.tabs[type] = [rUs(data, offset)];
					else if(out.ctype==2 || out.ctype==6) out.tabs[type] = [rUs(data, offset), rUs(data, offset+2), rUs(data, offset+4)];
					else if(out.ctype==3) out.tabs[type] = data[offset];
				}
				else if(type=="IEND") {
					if(foff!=0) {  var fr = out.frames[out.frames.length-1];
						fr.data = UPNG.decode._decompress(out, fd.slice(0,foff), fr.rect.width, fr.rect.height);  foff=0;
					}
					out.data = UPNG.decode._decompress(out, dd, out.width, out.height);  break;
				}
				offset += len;
				bin.readUint(data, offset);  offset += 4;
			}
			delete out.compress;  delete out.interlace;  delete out.filter;
			return out;
		};
		UPNG.decode._decompress = function(out, dd, w, h) {
			if(out.compress ==0) dd = UPNG.decode._inflate(dd);
			if     (out.interlace==0) dd = UPNG.decode._filterZero(dd, out, 0, w, h);
			else if(out.interlace==1) dd = UPNG.decode._readInterlace(dd, out);
			return dd;
		};
		UPNG.decode._inflate = function(data) {  return pako["inflate"](data);  };
		UPNG.decode._readInterlace = function(data, out)
		{
			var w = out.width, h = out.height;
			var bpp = UPNG.decode._getBPP(out), cbpp = bpp>>3, bpl = Math.ceil(w*bpp/8);
			var img = new Uint8Array( h * bpl );
			var di = 0;
			var starting_row  = [ 0, 0, 4, 0, 2, 0, 1 ];
			var starting_col  = [ 0, 4, 0, 2, 0, 1, 0 ];
			var row_increment = [ 8, 8, 8, 4, 4, 2, 2 ];
			var col_increment = [ 8, 8, 4, 4, 2, 2, 1 ];
			var pass=0;
			while(pass<7)
			{
				var ri = row_increment[pass], ci = col_increment[pass];
				var sw = 0, sh = 0;
				var cr = starting_row[pass];  while(cr<h) {  cr+=ri;  sh++;  }
				var cc = starting_col[pass];  while(cc<w) {  cc+=ci;  sw++;  }
				var bpll = Math.ceil(sw*bpp/8);
				UPNG.decode._filterZero(data, out, di, sw, sh);
				var y=0, row = starting_row[pass];
				while(row<h)
				{
					var col = starting_col[pass];
					var cdi = (di+y*bpll)<<3;
					while(col<w)
					{
						if(bpp==1) {
							var val = data[cdi>>3];  val = (val>>(7-(cdi&7)))&1;
							img[row*bpl + (col>>3)] |= (val << (7-((col&3)<<0)));
						}
						if(bpp==2) {
							var val = data[cdi>>3];  val = (val>>(6-(cdi&7)))&3;
							img[row*bpl + (col>>2)] |= (val << (6-((col&3)<<1)));
						}
						if(bpp==4) {
							var val = data[cdi>>3];  val = (val>>(4-(cdi&7)))&15;
							img[row*bpl + (col>>1)] |= (val << (4-((col&1)<<2)));
						}
						if(bpp>=8) {
							var ii = row*bpl+col*cbpp;
							for(var j=0; j<cbpp; j++) img[ii+j] = data[(cdi>>3)+j];
						}
						cdi+=bpp;  col+=ci;
					}
					y++;  row += ri;
				}
				if(sw*sh!=0) di += sh * (1 + bpll);
				pass = pass + 1;
			}
			return img;
		};
		UPNG.decode._getBPP = function(out) {
			var noc = [1,null,3,1,2,null,4][out.ctype];
			return noc * out.depth;
		};
		UPNG.decode._filterZero = function(data, out, off, w, h)
		{
			var bpp = UPNG.decode._getBPP(out), bpl = Math.ceil(w*bpp/8), paeth = UPNG.decode._paeth;
			bpp = Math.ceil(bpp/8);
			for(var y=0; y<h; y++)  {
				var i = off+y*bpl, di = i+y+1;
				var type = data[di-1];
				if     (type==0) for(var x=  0; x<bpl; x++) data[i+x] = data[di+x];
				else if(type==1) {
					for(var x=  0; x<bpp; x++) data[i+x] = data[di+x];
					for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x] + data[i+x-bpp])&255;
				}
				else if(y==0) {
					for(var x=  0; x<bpp; x++) data[i+x] = data[di+x];
					if(type==2) for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x])&255;
					if(type==3) for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x] + (data[i+x-bpp]>>1) )&255;
					if(type==4) for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x] + paeth(data[i+x-bpp], 0, 0) )&255;
				}
				else {
					if(type==2) { for(var x=  0; x<bpl; x++) data[i+x] = (data[di+x] + data[i+x-bpl])&255;  }
					if(type==3) { for(var x=  0; x<bpp; x++) data[i+x] = (data[di+x] + (data[i+x-bpl]>>1))&255;
					              for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x] + ((data[i+x-bpl]+data[i+x-bpp])>>1) )&255;  }
					if(type==4) { for(var x=  0; x<bpp; x++) data[i+x] = (data[di+x] + paeth(0, data[i+x-bpl], 0))&255;
								  for(var x=bpp; x<bpl; x++) data[i+x] = (data[di+x] + paeth(data[i+x-bpp], data[i+x-bpl], data[i+x-bpp-bpl]) )&255;  }
				}
			}
			return data;
		};
		UPNG.decode._paeth = function(a,b,c)
		{
			var p = a+b-c, pa = Math.abs(p-a), pb = Math.abs(p-b), pc = Math.abs(p-c);
			if (pa <= pb && pa <= pc)  return a;
			else if (pb <= pc)  return b;
			return c;
		};
		UPNG.decode._IHDR = function(data, offset, out)
		{
			var bin = UPNG._bin;
			out.width  = bin.readUint(data, offset);  offset += 4;
			out.height = bin.readUint(data, offset);  offset += 4;
			out.depth     = data[offset];  offset++;
			out.ctype     = data[offset];  offset++;
			out.compress  = data[offset];  offset++;
			out.filter    = data[offset];  offset++;
			out.interlace = data[offset];  offset++;
		};
		UPNG._bin = {
			nextZero   : function(data,p)  {  while(data[p]!=0) p++;  return p;  },
			readUshort : function(buff,p)  {  return (buff[p]<< 8) | buff[p+1];  },
			writeUshort: function(buff,p,n){  buff[p] = (n>>8)&255;  buff[p+1] = n&255;  },
			readUint   : function(buff,p)  {  return (buff[p]*(256*256*256)) + ((buff[p+1]<<16) | (buff[p+2]<< 8) | buff[p+3]);  },
			writeUint  : function(buff,p,n){  buff[p]=(n>>24)&255;  buff[p+1]=(n>>16)&255;  buff[p+2]=(n>>8)&255;  buff[p+3]=n&255;  },
			readASCII  : function(buff,p,l){  var s = "";  for(var i=0; i<l; i++) s += String.fromCharCode(buff[p+i]);  return s;    },
			writeASCII : function(data,p,s){  for(var i=0; i<s.length; i++) data[p+i] = s.charCodeAt(i);  },
			readBytes  : function(buff,p,l){  var arr = [];   for(var i=0; i<l; i++) arr.push(buff[p+i]);   return arr;  },
			pad : function(n) { return n.length < 2 ? "0" + n : n; },
			readUTF8 : function(buff, p, l) {
				var s = "", ns;
				for(var i=0; i<l; i++) s += "%" + UPNG._bin.pad(buff[p+i].toString(16));
				try {  ns = decodeURIComponent(s); }
				catch(e) {  return UPNG._bin.readASCII(buff, p, l);  }
				return  ns;
			}
		};
		UPNG._copyTile = function(sb, sw, sh, tb, tw, th, xoff, yoff, mode)
		{
			var w = Math.min(sw,tw), h = Math.min(sh,th);
			var si=0, ti=0;
			for(var y=0; y<h; y++)
				for(var x=0; x<w; x++)
				{
					if(xoff>=0 && yoff>=0) {  si = (y*sw+x)<<2;  ti = (( yoff+y)*tw+xoff+x)<<2;  }
					else                   {  si = ((-yoff+y)*sw-xoff+x)<<2;  ti = (y*tw+x)<<2;  }
					if     (mode==0) {  tb[ti] = sb[si];  tb[ti+1] = sb[si+1];  tb[ti+2] = sb[si+2];  tb[ti+3] = sb[si+3];  }
					else if(mode==1) {
						var fa = sb[si+3]*(1/255), fr=sb[si]*fa, fg=sb[si+1]*fa, fb=sb[si+2]*fa;
						var ba = tb[ti+3]*(1/255), br=tb[ti]*ba, bg=tb[ti+1]*ba, bb=tb[ti+2]*ba;
						var ifa=1-fa, oa = fa+ba*ifa, ioa = (oa==0?0:1/oa);
						tb[ti+3] = 255*oa;
						tb[ti+0] = (fr+br*ifa)*ioa;
						tb[ti+1] = (fg+bg*ifa)*ioa;
						tb[ti+2] = (fb+bb*ifa)*ioa;
					}
					else if(mode==2){
						var fa = sb[si+3], fr=sb[si], fg=sb[si+1], fb=sb[si+2];
						var ba = tb[ti+3], br=tb[ti], bg=tb[ti+1], bb=tb[ti+2];
						if(fa==ba && fr==br && fg==bg && fb==bb) {  tb[ti]=0;  tb[ti+1]=0;  tb[ti+2]=0;  tb[ti+3]=0;  }
						else {  tb[ti]=fr;  tb[ti+1]=fg;  tb[ti+2]=fb;  tb[ti+3]=fa;  }
					}
					else if(mode==3){
						var fa = sb[si+3], fr=sb[si], fg=sb[si+1], fb=sb[si+2];
						var ba = tb[ti+3], br=tb[ti], bg=tb[ti+1], bb=tb[ti+2];
						if(fa==ba && fr==br && fg==bg && fb==bb) continue;
						if(fa<220 && ba>20) return false;
					}
				}
			return true;
		};
		UPNG.encode = function(bufs, w, h, ps, dels, forbidPlte)
		{
			if(ps==null) ps=0;
			if(forbidPlte==null) forbidPlte = false;
			var data = new Uint8Array(bufs[0].byteLength*bufs.length+100);
			var wr=[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
			for(var i=0; i<8; i++) data[i]=wr[i];
			var offset = 8,  bin = UPNG._bin, crc = UPNG.crc.crc, wUi = bin.writeUint, wUs = bin.writeUshort, wAs = bin.writeASCII;
			var nimg = UPNG.encode.compressPNG(bufs, w, h, ps, forbidPlte);
			wUi(data,offset, 13);     offset+=4;
			wAs(data,offset,"IHDR");  offset+=4;
			wUi(data,offset,w);  offset+=4;
			wUi(data,offset,h);  offset+=4;
			data[offset] = nimg.depth;  offset++;
			data[offset] = nimg.ctype;  offset++;
			data[offset] = 0;  offset++;
			data[offset] = 0;  offset++;
			data[offset] = 0;  offset++;
			wUi(data,offset,crc(data,offset-17,17));  offset+=4;
			wUi(data,offset, 1);      offset+=4;
			wAs(data,offset,"sRGB");  offset+=4;
			data[offset] = 1;  offset++;
			wUi(data,offset,crc(data,offset-5,5));  offset+=4;
			var anim = bufs.length>1;
			if(anim) {
				wUi(data,offset, 8);      offset+=4;
				wAs(data,offset,"acTL");  offset+=4;
				wUi(data,offset, bufs.length);      offset+=4;
				wUi(data,offset, 0);      offset+=4;
				wUi(data,offset,crc(data,offset-12,12));  offset+=4;
			}
			if(nimg.ctype==3) {
				var dl = nimg.plte.length;
				wUi(data,offset, dl*3);  offset+=4;
				wAs(data,offset,"PLTE");  offset+=4;
				for(var i=0; i<dl; i++){
					var ti=i*3, c=nimg.plte[i], r=(c)&255, g=(c>>8)&255, b=(c>>16)&255;
					data[offset+ti+0]=r;  data[offset+ti+1]=g;  data[offset+ti+2]=b;
				}
				offset+=dl*3;
				wUi(data,offset,crc(data,offset-dl*3-4,dl*3+4));  offset+=4;
				if(nimg.gotAlpha) {
					wUi(data,offset, dl);  offset+=4;
					wAs(data,offset,"tRNS");  offset+=4;
					for(var i=0; i<dl; i++)  data[offset+i]=(nimg.plte[i]>>24)&255;
					offset+=dl;
					wUi(data,offset,crc(data,offset-dl-4,dl+4));  offset+=4;
				}
			}
			var fi = 0;
			for(var j=0; j<nimg.frames.length; j++)
			{
				var fr = nimg.frames[j];
				if(anim) {
					wUi(data,offset, 26);     offset+=4;
					wAs(data,offset,"fcTL");  offset+=4;
					wUi(data, offset, fi++);   offset+=4;
					wUi(data, offset, fr.rect.width );   offset+=4;
					wUi(data, offset, fr.rect.height);   offset+=4;
					wUi(data, offset, fr.rect.x);   offset+=4;
					wUi(data, offset, fr.rect.y);   offset+=4;
					wUs(data, offset, dels[j]);   offset+=2;
					wUs(data, offset,  1000);   offset+=2;
					data[offset] = fr.dispose;  offset++;
					data[offset] = fr.blend  ;  offset++;
					wUi(data,offset,crc(data,offset-30,30));  offset+=4;
				}
				var imgd = fr.cimg, dl = imgd.length;
				wUi(data,offset, dl+(j==0?0:4));     offset+=4;
				var ioff = offset;
				wAs(data,offset,(j==0)?"IDAT":"fdAT");  offset+=4;
				if(j!=0) {  wUi(data, offset, fi++);  offset+=4;  }
				for(var i=0; i<dl; i++) data[offset+i] = imgd[i];
				offset += dl;
				wUi(data,offset,crc(data,ioff,offset-ioff));  offset+=4;
			}
			wUi(data,offset, 0);     offset+=4;
			wAs(data,offset,"IEND");  offset+=4;
			wUi(data,offset,crc(data,offset-4,4));  offset+=4;
			return data.buffer.slice(0,offset);
		};
		UPNG.encode.compressPNG = function(bufs, w, h, ps, forbidPlte)
		{
			var out = UPNG.encode.compress(bufs, w, h, ps, false, forbidPlte);
			for(var i=0; i<bufs.length; i++) {
				var frm = out.frames[i]; frm.rect.width; var nh=frm.rect.height, bpl=frm.bpl, bpp=frm.bpp;
				var fdata = new Uint8Array(nh*bpl+nh);
				frm.cimg = UPNG.encode._filterZero(frm.img,nh,bpp,bpl,fdata);
			}
			return out;
		};
		UPNG.encode.compress = function(bufs, w, h, ps, forGIF, forbidPlte)
		{
			if(forbidPlte==null) forbidPlte = false;
			var ctype = 6, depth = 8, bpp = 4, alphaAnd=255;
			for(var j=0; j<bufs.length; j++)  {
				var img = new Uint8Array(bufs[j]), ilen = img.length;
				for(var i=0; i<ilen; i+=4) alphaAnd &= img[i+3];
			}
			var gotAlpha = (alphaAnd)!=255;
			var cmap={}, plte=[];  if(bufs.length!=0) {  cmap[0]=0;  plte.push(0);  if(ps!=0) ps--;  }
			if(ps!=0) {
				var qres = UPNG.quantize(bufs, ps, forGIF);  bufs = qres.bufs;
				for(var i=0; i<qres.plte.length; i++) {  var c=qres.plte[i].est.rgba;  if(cmap[c]==null) {  cmap[c]=plte.length;  plte.push(c);  }     }
			}
			else {
				for(var j=0; j<bufs.length; j++)  {
					var img32 = new Uint32Array(bufs[j]), ilen = img32.length;
					for(var i=0; i<ilen; i++) {
						var c = img32[i];
						if((i<w || (c!=img32[i-1] && c!=img32[i-w])) && cmap[c]==null) {  cmap[c]=plte.length;  plte.push(c);  if(plte.length>=300) break;  }
					}
				}
			}
			var brute = gotAlpha ? forGIF : false;
			var cc=plte.length;
			if(cc<=256 && forbidPlte==false) {
				if(cc<= 2) depth=1;  else if(cc<= 4) depth=2;  else if(cc<=16) depth=4;  else depth=8;
				if(forGIF) depth=8;
				gotAlpha = true;
			}
			var frms = [];
			for(var j=0; j<bufs.length; j++)
			{
				var cimg = new Uint8Array(bufs[j]), cimg32 = new Uint32Array(cimg.buffer);
				var nx=0, ny=0, nw=w, nh=h, blend=0;
				if(j!=0 && !brute) {
					var tlim = (forGIF || j==1 || frms[frms.length-2].dispose==2)?1:2, tstp = 0, tarea = 1e9;
					for(var it=0; it<tlim; it++)
					{
						var pimg = new Uint8Array(bufs[j-1-it]), p32 = new Uint32Array(bufs[j-1-it]);
						var mix=w,miy=h,max=-1,may=-1;
						for(var y=0; y<h; y++) for(var x=0; x<w; x++) {
							var i = y*w+x;
							if(cimg32[i]!=p32[i]) {
								if(x<mix) mix=x;  if(x>max) max=x;
								if(y<miy) miy=y;  if(y>may) may=y;
							}
						}
						var sarea = (max==-1) ? 1 : (max-mix+1)*(may-miy+1);
						if(sarea<tarea) {
							tarea = sarea;  tstp = it;
							if(max==-1) {  nx=ny=0;  nw=nh=1;  }
							else {  nx = mix; ny = miy; nw = max-mix+1; nh = may-miy+1;  }
						}
					}
					var pimg = new Uint8Array(bufs[j-1-tstp]);
					if(tstp==1) frms[frms.length-1].dispose = 2;
					var nimg = new Uint8Array(nw*nh*4); new Uint32Array(nimg.buffer);
					UPNG.   _copyTile(pimg,w,h, nimg,nw,nh, -nx,-ny, 0);
					if(UPNG._copyTile(cimg,w,h, nimg,nw,nh, -nx,-ny, 3)) {
						UPNG._copyTile(cimg,w,h, nimg,nw,nh, -nx,-ny, 2);  blend = 1;
					}
					else {
						UPNG._copyTile(cimg,w,h, nimg,nw,nh, -nx,-ny, 0);  blend = 0;
					}
					cimg = nimg;  cimg32 = new Uint32Array(cimg.buffer);
				}
				var bpl = 4*nw;
				if(cc<=256 && forbidPlte==false) {
					bpl = Math.ceil(depth*nw/8);
					var nimg = new Uint8Array(bpl*nh);
					for(var y=0; y<nh; y++) {  var i=y*bpl, ii=y*nw;
						if     (depth==8) for(var x=0; x<nw; x++) nimg[i+(x)   ]   =  (cmap[cimg32[ii+x]]             );
						else if(depth==4) for(var x=0; x<nw; x++) nimg[i+(x>>1)]  |=  (cmap[cimg32[ii+x]]<<(4-(x&1)*4));
						else if(depth==2) for(var x=0; x<nw; x++) nimg[i+(x>>2)]  |=  (cmap[cimg32[ii+x]]<<(6-(x&3)*2));
						else if(depth==1) for(var x=0; x<nw; x++) nimg[i+(x>>3)]  |=  (cmap[cimg32[ii+x]]<<(7-(x&7)*1));
					}
					cimg=nimg;  ctype=3;  bpp=1;
				}
				else if(gotAlpha==false && bufs.length==1) {
					var nimg = new Uint8Array(nw*nh*3), area=nw*nh;
					for(var i=0; i<area; i++) { var ti=i*3, qi=i*4;  nimg[ti]=cimg[qi];  nimg[ti+1]=cimg[qi+1];  nimg[ti+2]=cimg[qi+2];  }
					cimg=nimg;  ctype=2;  bpp=3;  bpl=3*nw;
				}
				frms.push({rect:{x:nx,y:ny,width:nw,height:nh}, img:cimg, bpl:bpl, bpp:bpp, blend:blend, dispose:brute?1:0});
			}
			return {ctype:ctype, depth:depth, plte:plte, gotAlpha:gotAlpha, frames:frms  };
		};
		UPNG.encode._filterZero = function(img,h,bpp,bpl,data)
		{
			var fls = [];
			for(var t=0; t<5; t++) {  if(h*bpl>500000 && (t==2 || t==3 || t==4)) continue;
				for(var y=0; y<h; y++) UPNG.encode._filterLine(data, img, y, bpl, bpp, t);
				fls.push(pako["deflate"](data));  if(bpp==1) break;
			}
			var ti, tsize=1e9;
			for(var i=0; i<fls.length; i++) if(fls[i].length<tsize) {  ti=i;  tsize=fls[i].length;  }
			return fls[ti];
		};
		UPNG.encode._filterLine = function(data, img, y, bpl, bpp, type)
		{
			var i = y*bpl, di = i+y, paeth = UPNG.decode._paeth;
			data[di]=type;  di++;
			if(type==0) for(var x=0; x<bpl; x++) data[di+x] = img[i+x];
			else if(type==1) {
				for(var x=  0; x<bpp; x++) data[di+x] =  img[i+x];
				for(var x=bpp; x<bpl; x++) data[di+x] = (img[i+x]-img[i+x-bpp]+256)&255;
			}
			else if(y==0) {
				for(var x=  0; x<bpp; x++) data[di+x] = img[i+x];
				if(type==2) for(var x=bpp; x<bpl; x++) data[di+x] = img[i+x];
				if(type==3) for(var x=bpp; x<bpl; x++) data[di+x] = (img[i+x] - (img[i+x-bpp]>>1) +256)&255;
				if(type==4) for(var x=bpp; x<bpl; x++) data[di+x] = (img[i+x] - paeth(img[i+x-bpp], 0, 0) +256)&255;
			}
			else {
				if(type==2) { for(var x=  0; x<bpl; x++) data[di+x] = (img[i+x]+256 - img[i+x-bpl])&255;  }
				if(type==3) { for(var x=  0; x<bpp; x++) data[di+x] = (img[i+x]+256 - (img[i+x-bpl]>>1))&255;
							  for(var x=bpp; x<bpl; x++) data[di+x] = (img[i+x]+256 - ((img[i+x-bpl]+img[i+x-bpp])>>1))&255;  }
				if(type==4) { for(var x=  0; x<bpp; x++) data[di+x] = (img[i+x]+256 - paeth(0, img[i+x-bpl], 0))&255;
							  for(var x=bpp; x<bpl; x++) data[di+x] = (img[i+x]+256 - paeth(img[i+x-bpp], img[i+x-bpl], img[i+x-bpp-bpl]))&255;  }
			}
		};
		UPNG.crc = {
			table : ( function() {
			   var tab = new Uint32Array(256);
			   for (var n=0; n<256; n++) {
					var c = n;
					for (var k=0; k<8; k++) {
						if (c & 1)  c = 0xedb88320 ^ (c >>> 1);
						else        c = c >>> 1;
					}
					tab[n] = c;  }
				return tab;  })(),
			update : function(c, buf, off, len) {
				for (var i=0; i<len; i++)  c = UPNG.crc.table[(c ^ buf[off+i]) & 0xff] ^ (c >>> 8);
				return c;
			},
			crc : function(b,o,l)  {  return UPNG.crc.update(0xffffffff,b,o,l) ^ 0xffffffff;  }
		};
		UPNG.quantize = function(bufs, ps, roundAlpha)
		{
			var imgs = [], totl = 0;
			for(var i=0; i<bufs.length; i++) {  imgs.push(UPNG.encode.alphaMul(new Uint8Array(bufs[i]), roundAlpha));  totl+=bufs[i].byteLength;  }
			var nimg = new Uint8Array(totl), nimg32 = new Uint32Array(nimg.buffer), noff=0;
			for(var i=0; i<imgs.length; i++) {
				var img = imgs[i], il = img.length;
				for(var j=0; j<il; j++) nimg[noff+j] = img[j];
				noff += il;
			}
			var root = {i0:0, i1:nimg.length, bst:null, est:null, tdst:0, left:null, right:null };
			root.bst = UPNG.quantize.stats(  nimg,root.i0, root.i1  );  root.est = UPNG.quantize.estats( root.bst );
			var leafs = [root];
			while(leafs.length<ps)
			{
				var maxL = 0, mi=0;
				for(var i=0; i<leafs.length; i++) if(leafs[i].est.L > maxL) {  maxL=leafs[i].est.L;  mi=i;  }
				if(maxL<1e-3) break;
				var node = leafs[mi];
				var s0 = UPNG.quantize.splitPixels(nimg,nimg32, node.i0, node.i1, node.est.e, node.est.eMq255);
				var ln = {i0:node.i0, i1:s0, bst:null, est:null, tdst:0, left:null, right:null };  ln.bst = UPNG.quantize.stats( nimg, ln.i0, ln.i1 );
				ln.est = UPNG.quantize.estats( ln.bst );
				var rn = {i0:s0, i1:node.i1, bst:null, est:null, tdst:0, left:null, right:null };  rn.bst = {R:[], m:[], N:node.bst.N-ln.bst.N};
				for(var i=0; i<16; i++) rn.bst.R[i] = node.bst.R[i]-ln.bst.R[i];
				for(var i=0; i< 4; i++) rn.bst.m[i] = node.bst.m[i]-ln.bst.m[i];
				rn.est = UPNG.quantize.estats( rn.bst );
				node.left = ln;  node.right = rn;
				leafs[mi]=ln;  leafs.push(rn);
			}
			leafs.sort(function(a,b) {  return b.bst.N-a.bst.N;  });
			for(var ii=0; ii<imgs.length; ii++) {
				var planeDst = UPNG.quantize.planeDst;
				var sb = new Uint8Array(imgs[ii].buffer), tb = new Uint32Array(imgs[ii].buffer), len = sb.length;
				for(var i=0; i<len; i+=4) {
					var r=sb[i]*(1/255), g=sb[i+1]*(1/255), b=sb[i+2]*(1/255), a=sb[i+3]*(1/255);
					var nd = root;
					while(nd.left) nd = (planeDst(nd.est,r,g,b,a)<=0) ? nd.left : nd.right;
					tb[i>>2] = nd.est.rgba;
				}
				imgs[ii]=tb.buffer;
			}
			return {  bufs:imgs, plte:leafs  };
		};
		UPNG.quantize.getNearest = function(nd, r,g,b,a)
		{
			if(nd.left==null) {  nd.tdst = UPNG.quantize.dist(nd.est.q,r,g,b,a);  return nd;  }
			var planeDst = UPNG.quantize.planeDst(nd.est,r,g,b,a);
			var node0 = nd.left, node1 = nd.right;
			if(planeDst>0) {  node0=nd.right;  node1=nd.left;  }
			var ln = UPNG.quantize.getNearest(node0, r,g,b,a);
			if(ln.tdst<=planeDst*planeDst) return ln;
			var rn = UPNG.quantize.getNearest(node1, r,g,b,a);
			return rn.tdst<ln.tdst ? rn : ln;
		};
		UPNG.quantize.planeDst = function(est, r,g,b,a) {  var e = est.e;  return e[0]*r + e[1]*g + e[2]*b + e[3]*a - est.eMq;  };
		UPNG.quantize.dist     = function(q,   r,g,b,a) {  var d0=r-q[0], d1=g-q[1], d2=b-q[2], d3=a-q[3];  return d0*d0+d1*d1+d2*d2+d3*d3;  };
		UPNG.quantize.splitPixels = function(nimg, nimg32, i0, i1, e, eMq)
		{
			var vecDot = UPNG.quantize.vecDot;
			i1-=4;
			while(i0<i1)
			{
				while(vecDot(nimg, i0, e)<=eMq) i0+=4;
				while(vecDot(nimg, i1, e)> eMq) i1-=4;
				if(i0>=i1) break;
				var t = nimg32[i0>>2];  nimg32[i0>>2] = nimg32[i1>>2];  nimg32[i1>>2]=t;
				i0+=4;  i1-=4;
			}
			while(vecDot(nimg, i0, e)>eMq) i0-=4;
			return i0+4;
		};
		UPNG.quantize.vecDot = function(nimg, i, e)
		{
			return nimg[i]*e[0] + nimg[i+1]*e[1] + nimg[i+2]*e[2] + nimg[i+3]*e[3];
		};
		UPNG.quantize.stats = function(nimg, i0, i1){
			var R = [0,0,0,0,  0,0,0,0,  0,0,0,0,  0,0,0,0];
			var m = [0,0,0,0];
			var N = (i1-i0)>>2;
			for(var i=i0; i<i1; i+=4)
			{
				var r = nimg[i]*(1/255), g = nimg[i+1]*(1/255), b = nimg[i+2]*(1/255), a = nimg[i+3]*(1/255);
				m[0]+=r;  m[1]+=g;  m[2]+=b;  m[3]+=a;
				R[ 0] += r*r;  R[ 1] += r*g;  R[ 2] += r*b;  R[ 3] += r*a;
				               R[ 5] += g*g;  R[ 6] += g*b;  R[ 7] += g*a;
				                              R[10] += b*b;  R[11] += b*a;
				                                             R[15] += a*a;
			}
			R[4]=R[1];  R[8]=R[2];  R[12]=R[3];  R[9]=R[6];  R[13]=R[7];  R[14]=R[11];
			return {R:R, m:m, N:N};
		};
		UPNG.quantize.estats = function(stats){
			var R = stats.R, m = stats.m, N = stats.N;
			var m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], iN = (N==0 ? 0 : 1/N);
			var Rj = [
				R[ 0] - m0*m0*iN,  R[ 1] - m0*m1*iN,  R[ 2] - m0*m2*iN,  R[ 3] - m0*m3*iN,
				R[ 4] - m1*m0*iN,  R[ 5] - m1*m1*iN,  R[ 6] - m1*m2*iN,  R[ 7] - m1*m3*iN,
				R[ 8] - m2*m0*iN,  R[ 9] - m2*m1*iN,  R[10] - m2*m2*iN,  R[11] - m2*m3*iN,
				R[12] - m3*m0*iN,  R[13] - m3*m1*iN,  R[14] - m3*m2*iN,  R[15] - m3*m3*iN
			];
			var A = Rj, M = UPNG.M4;
			var b = [0.5,0.5,0.5,0.5], mi = 0, tmi = 0;
			if(N!=0)
			for(var i=0; i<10; i++) {
				b = M.multVec(A, b);  tmi = Math.sqrt(M.dot(b,b));  b = M.sml(1/tmi,  b);
				if(Math.abs(tmi-mi)<1e-9) break;  mi = tmi;
			}
			var q = [m0*iN, m1*iN, m2*iN, m3*iN];
			var eMq255 = M.dot(M.sml(255,q),b);
			var ia = (q[3]<0.001) ? 0 : 1/q[3];
			return {  Cov:Rj, q:q, e:b, L:mi,  eMq255:eMq255, eMq : M.dot(b,q),
						rgba: (((Math.round(255*q[3])<<24) | (Math.round(255*q[2]*ia)<<16) |  (Math.round(255*q[1]*ia)<<8) | (Math.round(255*q[0]*ia)<<0))>>>0)  };
		};
		UPNG.M4 = {
			multVec : function(m,v) {
					return [
						m[ 0]*v[0] + m[ 1]*v[1] + m[ 2]*v[2] + m[ 3]*v[3],
						m[ 4]*v[0] + m[ 5]*v[1] + m[ 6]*v[2] + m[ 7]*v[3],
						m[ 8]*v[0] + m[ 9]*v[1] + m[10]*v[2] + m[11]*v[3],
						m[12]*v[0] + m[13]*v[1] + m[14]*v[2] + m[15]*v[3]
					];
			},
			dot : function(x,y) {  return  x[0]*y[0]+x[1]*y[1]+x[2]*y[2]+x[3]*y[3];  },
			sml : function(a,y) {  return [a*y[0],a*y[1],a*y[2],a*y[3]];  }
		};
		UPNG.encode.alphaMul = function(img, roundA) {
			var nimg = new Uint8Array(img.length), area = img.length>>2;
			for(var i=0; i<area; i++) {
				var qi=i<<2, ia=img[qi+3];
				if(roundA) ia = ((ia<128))?0:255;
				var a = ia*(1/255);
				nimg[qi+0] = img[qi+0]*a;  nimg[qi+1] = img[qi+1]*a;  nimg[qi+2] = img[qi+2]*a;  nimg[qi+3] = ia;
			}
			return nimg;
		};
		})(UPNG, pako);
		})();
	} (UPNG$1));
	return UPNG$1.exports;
}

var UPNGExports = requireUPNG();
var UPNG = /*@__PURE__*/getDefaultExportFromCjs(UPNGExports);

const _gifCache = new Map();
registerPrunableCache(_gifCache, t$2("gifPlayer.animated_image"));
const MAX_CACHE_PIXELS = 64 * 1024 * 1024;
const STREAM_FRAME_CACHE = 4;
const STREAM_PREFETCH = 3;
const STREAM_DECODED_BUDGET = STREAM_FRAME_CACHE + 1;
const STREAM_RETRY_MS = 16;
function planAnimationStorage(width, height, frameCount, reserved = 0) {
    const full = width * height * frameCount;
    const stream = width * height * Math.min(STREAM_DECODED_BUDGET, frameCount);
    if (reserved + full <= MAX_CACHE_PIXELS) return { mode: "full", pixels: full };
    if (reserved + stream <= MAX_CACHE_PIXELS) return { mode: "stream", pixels: stream };
    return { mode: "fail", pixels: full };
}
function cacheLimitError() {
    const error = new Error("Animation cache limit exceeded");
    error.code = "ANIMATION_CACHE_LIMIT";
    return error;
}
function reservedPixels(entry) {
    let reserved = 0;
    for (const value of _gifCache.values()) if (value !== entry) reserved += value.pixelBudget || 0;
    return reserved;
}
function reserveFrames(entry, width, height, count) {
    checkImageBudget(width, height, count);
    const pixels = width * height * count;
    if (reservedPixels(entry) + pixels > MAX_CACHE_PIXELS) throw cacheLimitError();
    entry.pixelBudget = pixels;
}
function notifyReady(entry) {
    entry._waiters.forEach((fn) => {
        try { fn(); } catch (err) { Logger.error("[ShuangAssets] 动图就绪回调执行失败", err); }
    });
    entry._waiters.clear();
}
function fetchImageAssetWithProxy(url) {
    let proxied = null;
    try { proxied = buildProxyUrl(getSettings().corsProxyTemplate, url); } catch (_) {  }
    let always = false;
    try { always = normalizeProxyMode(getSettings().proxyMode) === "always"; } catch (_) {  }
    if (proxied && always) return fetchImageAsset(proxied);
    if (!proxied) return fetchImageAsset(url);
    return fetchImageAsset(url, { maxRetries: 0 }).catch((err) => {
        if (err?.message === "Image too large") throw err;
        return fetchImageAsset(proxied, { maxRetries: Math.max(0, DEFAULT_TEXTURE_DOWNLOAD_RETRIES - 1) });
    });
}
function seedStaticFallback(url, entry, buffer, contentType) {
    if (entry.failed && !entry.error) seedStaticImage(url, buffer, contentType);
}
const MAX_CONCURRENT_DECODES = 4;
const COMPOSE_CHUNK_SIZE = 6;
let _activeDecodes = 0;
const _decodeQueue = [];
function _pumpDecodeQueue() {
    while (_activeDecodes < MAX_CONCURRENT_DECODES && _decodeQueue.length > 0) {
        const task = _decodeQueue.shift();
        _activeDecodes++;
        task().finally(() => {
            _activeDecodes--;
            _pumpDecodeQueue();
        });
    }
}
function scheduleDecodeTask(task) {
    return new Promise((resolve, reject) => {
        _decodeQueue.push(() => task().then(resolve, reject));
        _pumpDecodeQueue();
    });
}
function _yieldToMainThread() {
    return new Promise((resolve) => setTimeout(resolve, 0));
}
async function decodeApng(buffer, entry) {
    const info = inspectPng(buffer);
    if (info.frames <= 1) { entry.failed = true; return; }
    reserveFrames(entry, info.width, info.height, info.frames);
    const png = UPNG.decode(buffer);
    entry.width = png.width;
    entry.height = png.height;
    const frameCount = png.tabs && png.tabs.acTL ? png.frames.length : 1;
    entry.isAnimated = frameCount > 1;
    if (!entry.isAnimated) {
        entry.failed = true;
        return;
    }
    const rgbaFrames = UPNG.toRGBA8(png);
    for (let i = 0; i < rgbaFrames.length; i++) {
        const frameCanvas = document.createElement("canvas");
        frameCanvas.width = entry.width || 1;
        frameCanvas.height = entry.height || 1;
        const ctx = frameCanvas.getContext("2d");
        const imageData = new ImageData(
            new Uint8ClampedArray(rgbaFrames[i]),
            entry.width,
            entry.height
        );
        ctx.putImageData(imageData, 0, 0);
        const rawDelay = png.frames[i].delay;
        const delay = rawDelay > 10 ? rawDelay : 100;
        entry.frames.push({ canvas: frameCanvas, delay });
        entry.totalDuration += delay;
        if ((i + 1) % COMPOSE_CHUNK_SIZE === 0 && i + 1 < rgbaFrames.length) {
            await _yieldToMainThread();
        }
    }
}
function videoFrameDelayMs(duration) {
    const delay = duration ? duration / 1000 : 0;
    return delay > 10 ? delay : 100;
}
function createFrameCanvas(entry, image) {
    const canvas = document.createElement("canvas");
    canvas.width = entry.width || 1;
    canvas.height = entry.height || 1;
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas;
}
function readWebpFrameDelays(buffer, frameCount) {
    if (buffer.byteLength < 12) throw new Error("Invalid WebP");
    const view = new DataView(buffer);
    const bytes = new Uint8Array(buffer);
    const delays = [];
    for (let offset = 12; offset + 8 <= buffer.byteLength;) {
        const size = view.getUint32(offset + 4, true);
        const next = offset + 8 + size + (size & 1);
        if (next > buffer.byteLength) throw new Error("Invalid WebP chunk bounds");
        if (bytes[offset] === 0x41 && bytes[offset + 1] === 0x4e && bytes[offset + 2] === 0x4d && bytes[offset + 3] === 0x46) {
            if (size < 16) throw new Error("Invalid WebP animation frame");
            const delay = view.getUint32(offset + 20, true) & 0xffffff;
            delays.push(delay > 10 ? delay : 100);
        }
        offset = next;
    }
    if (delays.length !== frameCount) throw new Error("WebP animation frame table mismatch");
    return delays;
}
function storeStreamFrame(entry, index, canvas) {
    const slot = entry?.frames?.[index];
    if (!slot) return;
    slot.canvas = canvas;
    const order = entry._frameOrder;
    const existing = order.indexOf(index);
    if (existing >= 0) order.splice(existing, 1);
    order.push(index);
    while (order.length > STREAM_FRAME_CACHE) {
        const victim = order.find((i) => i !== 0);
        if (victim === undefined) break;
        order.splice(order.indexOf(victim), 1);
        entry.frames[victim].canvas = null;
    }
}
function decodeStreamFrame(entry, index) {
    const decoder = entry._decoder;
    if (!decoder || entry._destroyed || entry.frames[index]?.canvas) return Promise.resolve();
    return decoder.decode({ frameIndex: index }).then(({ image }) => {
        try {
            if (entry._destroyed) return;
            storeStreamFrame(entry, index, createFrameCanvas(entry, image));
        } finally { image.close(); }
    });
}
function requestStreamFrame(entry, index) {
    if (!entry?.streaming || entry._destroyed || entry._streamFailed || !entry._decoder) return;
    if (index < 0 || index >= entry.frames.length) return;
    if (entry.frames[index]?.canvas || entry._inflight.has(index)) return;
    entry._inflight.add(index);
    entry._decodeChain = entry._decodeChain
        .then(() => decodeStreamFrame(entry, index))
        .catch((err) => {
            if (entry._destroyed) return;
            entry._streamFailed = true;
            Logger.warn("[ShuangAssets] 串流动图帧解码失败，改用第 0 帧", err);
        })
        .finally(() => { entry._inflight.delete(index); });
}
function resolveAnimatedFrame(entry, index) {
    const frames = entry?.frames || [];
    if (!entry?.streaming) return { canvas: frames[index]?.canvas || null, index, pending: false };
    if (entry._destroyed || entry._streamFailed) {
        const fallback = entry._fallbackCanvas || frames[0]?.canvas || null;
        return { canvas: fallback, index: fallback ? (entry._fallbackIndex ?? 0) : -1, pending: false };
    }
    const cached = frames[index]?.canvas;
    const first = cached ? index + 1 : index;
    for (let step = 0; step < STREAM_PREFETCH; step++) {
        requestStreamFrame(entry, (first + step) % frames.length);
    }
    if (cached) {
        entry._fallbackCanvas = cached;
        entry._fallbackIndex = index;
        return { canvas: cached, index, pending: false };
    }
    const fallback = entry._fallbackCanvas || frames[0]?.canvas || null;
    return { canvas: fallback, index: fallback ? (entry._fallbackIndex ?? 0) : -1, pending: true };
}
function disposeStreamingEntry(entry) {
    entry._destroyed = true;
    try { entry._decoder?.close(); } catch {  }
    entry._decoder = null;
    entry._decodeChain = Promise.resolve();
    entry._inflight?.clear();
    entry._fallbackCanvas = null;
    entry._fallbackIndex = 0;
    for (const frame of entry.frames || []) frame.canvas = null;
    entry.frames = [];
    entry.pixelBudget = 0;
}
async function decodeAnimatedWebp(buffer, entry) {
    if (typeof ImageDecoder === "undefined") {
        entry.failed = true;
        return;
    }
    const decoder = new ImageDecoder({ data: buffer, type: "image/webp" });
    let keepDecoder = false;
    try {
        await decoder.tracks.ready;
        const track = decoder.tracks.selectedTrack;
        if (!track || !track.animated || track.frameCount <= 1) {
            entry.failed = true;
            return;
        }
        const frameCount = track.frameCount;
        checkImageBudget(1, 1, frameCount);
        const { image: first } = await decoder.decode({ frameIndex: 0 });
        let firstCanvas, firstDelay;
        try {
            entry.width = first.displayWidth;
            entry.height = first.displayHeight;
            firstDelay = videoFrameDelayMs(first.duration);
            firstCanvas = createFrameCanvas(entry, first);
        } finally { first.close(); }
        checkImageBudget(entry.width, entry.height, frameCount);
        const plan = planAnimationStorage(entry.width, entry.height, frameCount, reservedPixels(entry));
        if (plan.mode === "fail") throw cacheLimitError();
        if (plan.mode === "stream") {
            const delays = readWebpFrameDelays(buffer, frameCount);
            delays[0] = firstDelay;
            entry.frames = delays.map((delay) => ({ canvas: null, delay }));
            entry.frames[0].canvas = firstCanvas;
            entry.totalDuration = delays.reduce((sum, delay) => sum + delay, 0);
            entry.isAnimated = true;
            entry.streaming = true;
            entry.pixelBudget = plan.pixels;
            entry._decoder = decoder;
            entry._frameOrder = [0];
            entry._inflight = new Set();
            entry._decodeChain = Promise.resolve();
            entry._destroyed = false;
            entry._streamFailed = false;
            entry._fallbackCanvas = firstCanvas;
            entry._fallbackIndex = 0;
            entry.dispose = () => disposeStreamingEntry(entry);
            keepDecoder = true;
            return;
        }
        entry.pixelBudget = plan.pixels;
        entry.frames.push({ canvas: firstCanvas, delay: firstDelay });
        entry.totalDuration = firstDelay;
        for (let i = 1; i < frameCount; i++) {
            const { image } = await decoder.decode({ frameIndex: i });
            const delay = videoFrameDelayMs(image.duration);
            const canvas = createFrameCanvas(entry, image);
            image.close();
            entry.frames.push({ canvas, delay });
            entry.totalDuration += delay;
            if ((i + 1) % COMPOSE_CHUNK_SIZE === 0 && i + 1 < frameCount) {
                await _yieldToMainThread();
            }
        }
        entry.isAnimated = true;
    } finally {
        if (!keepDecoder) decoder.close();
    }
}
function getAnimatedImage(url, onReady, animated = true) {
    if (!animated) return { loaded: true, failed: true, isAnimated: false, frames: [] };
    let entry = _gifCache.get(url);
    if (entry) {
        entry.lastUsed = Date.now();
        if (onReady && !entry.loaded) entry._waiters.add(onReady);
        return entry;
    }
    entry = {
        loaded: false,
        failed: false,
        isAnimated: false,
        frames: [],
        totalDuration: 0,
        width: 0,
        height: 0,
        lastUsed: Date.now(),
        _waiters: new Set()
    };
    _gifCache.set(url, entry);
    if (onReady) entry._waiters.add(onReady);
    scheduleDecodeTask(() => {
        if (_gifCache.get(url) !== entry) return Promise.resolve();
        return fetchImageAssetWithProxy(url).then(async ({ buffer, contentType }) => {
                if (_gifCache.get(url) !== entry) return;
                const header = new Uint8Array(buffer, 0, Math.min(12, buffer.byteLength));
                const isGifHeader = header[0] === 0x47 && header[1] === 0x49 && header[2] === 0x46;
                const isPngHeader = header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
                const isWebpHeader = header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46
                    && header[8] === 0x57 && header[9] === 0x45 && header[10] === 0x42 && header[11] === 0x50;
                if (isPngHeader) {
                    await decodeApng(buffer, entry);
                    seedStaticFallback(url, entry, buffer, contentType);
                    entry.loaded = true;
                    notifyReady(entry);
                    return;
                }
                if (isWebpHeader) {
                    await decodeAnimatedWebp(buffer, entry);
                    seedStaticFallback(url, entry, buffer, contentType);
                    entry.loaded = true;
                    notifyReady(entry);
                    return;
                }
                if (!isGifHeader) {
                    entry.failed = true;
                    seedStaticFallback(url, entry, buffer, contentType);
                    entry.loaded = true;
                    notifyReady(entry);
                    return;
                }
                const gif = libExports.parseGIF(buffer);
                for (const frame of gif.frames) {
                    if (!frame.image) continue;
                    const { width, height, left, top } = frame.image.descriptor;
                    checkImageBudget(width, height);
                    if (left + width > gif.lsd.width || top + height > gif.lsd.height) throw new Error("Invalid GIF frame bounds");
                }
                reserveFrames(entry, gif.lsd.width, gif.lsd.height, gif.frames.filter(frame => frame.image).length);
                const rawFrames = libExports.decompressFrames(gif, true);
                entry.width = gif.lsd.width;
                entry.height = gif.lsd.height;
                entry.isAnimated = rawFrames.length > 1;
                const composeCanvas = document.createElement("canvas");
                composeCanvas.width = entry.width || 1;
                composeCanvas.height = entry.height || 1;
                const composeCtx = composeCanvas.getContext("2d");
                const patchCanvas = document.createElement("canvas");
                const patchCtx = patchCanvas.getContext("2d");
                let lastDisposalType = null;
                let lastDims = null;
                let disposalRestoreFromIdx = null;
                for (let currIdx = 0; currIdx < rawFrames.length; currIdx++) {
                    const frame = rawFrames[currIdx];
                    const { dims } = frame;
                    if (currIdx > 0) {
                        if (lastDisposalType === 3) {
                            if (disposalRestoreFromIdx !== null) {
                                composeCtx.clearRect(0, 0, entry.width, entry.height);
                                composeCtx.drawImage(entry.frames[disposalRestoreFromIdx].canvas, 0, 0);
                            } else if (lastDims) {
                                composeCtx.clearRect(lastDims.left, lastDims.top, lastDims.width, lastDims.height);
                            }
                        } else {
                            disposalRestoreFromIdx = currIdx - 1;
                        }
                        if (lastDisposalType === 2 && lastDims) {
                            composeCtx.clearRect(lastDims.left, lastDims.top, lastDims.width, lastDims.height);
                        }
                    }
                    patchCanvas.width = dims.width || 1;
                    patchCanvas.height = dims.height || 1;
                    const patchImageData = patchCtx.createImageData(patchCanvas.width, patchCanvas.height);
                    patchImageData.data.set(frame.patch);
                    patchCtx.putImageData(patchImageData, 0, 0);
                    composeCtx.drawImage(patchCanvas, dims.left, dims.top);
                    const frameCanvas = document.createElement("canvas");
                    frameCanvas.width = entry.width || 1;
                    frameCanvas.height = entry.height || 1;
                    frameCanvas.getContext("2d").drawImage(composeCanvas, 0, 0);
                    const delay = frame.delay > 10 ? frame.delay : 100;
                    entry.frames.push({ canvas: frameCanvas, delay });
                    entry.totalDuration += delay;
                    lastDisposalType = frame.disposalType;
                    lastDims = dims;
                    if ((currIdx + 1) % COMPOSE_CHUNK_SIZE === 0 && currIdx + 1 < rawFrames.length) {
                        await _yieldToMainThread();
                    }
                }
                entry.loaded = true;
                notifyReady(entry);
            })
            .catch((err) => {
                if (_gifCache.get(url) !== entry) return;
                if (err?.name === "AbortError") {
                    if (err?.message === "Texture loading disabled") {
                        _gifCache.delete(url);
                        entry.loaded = true;
                        entry.failed = true;
                        notifyReady(entry);
                        return;
                    }
                    entry.failed = true;
                    entry.error = true;
                    entry.frames = [];
                    entry.pixelBudget = 0;
                    entry.loaded = true;
                    notifyReady(entry);
                    if (err?.code === "TEXTURE_DOWNLOAD_TIMEOUT") {
                        const seconds = Math.max(1, Math.round((err.timeoutMs || 0) / 1000));
                        Logger.warn(t$2("gifPlayer.texture_download_timeout", [seconds, url]), err);
                    } else {
                        Logger.warn(t$2("gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th", [url]), err);
                    }
                    return;
                }
                entry.failed = true;
                entry.error = true;
                entry.frames = [];
                entry.pixelBudget = 0;
                entry.loaded = true;
                notifyReady(entry);
                Logger.warn(t$2("gifPlayer.failed_to_parse_gif_apng_webp_the_host_may_not_support_cors_or_th", [url]), err);
            });
    });
    return entry;
}
function resetAnimatedImage(url) {
    const entry = _gifCache.get(url);
    if (!entry) return false;
    entry._waiters.clear();
    entry.loaded = true;
    try { entry.dispose?.(); } catch {  }
    _gifCache.delete(url);
    return true;
}
function resetFailedAnimatedImages() {
    for (const url of [..._gifCache.keys()]) {
        if (_gifCache.get(url)?.error) resetAnimatedImage(url);
    }
}
function getGifFrameState(entry, elapsedMs) {
    if (!entry.loaded || entry.failed || entry.frames.length === 0 || entry.totalDuration <= 0) {
        return { index: -1, remainingMs: 0 };
    }
    let t = elapsedMs % entry.totalDuration;
    for (let i = 0; i < entry.frames.length; i++) {
        const delay = entry.frames[i].delay;
        if (t < delay) return { index: i, remainingMs: delay - t };
        t -= delay;
    }
    const lastFrame = entry.frames[entry.frames.length - 1];
    return { index: entry.frames.length - 1, remainingMs: lastFrame.delay };
}

const PLAYER_LOAD_MODES = Object.freeze(["none", "self", "owner", "lover", "whitelist", "friends", "all"]);
const DEFAULT_PLAYER_LOAD_MODE = "all";
const MODE_LEVEL = Object.freeze({
    none: 0,
    self: 1,
    owner: 2,
    lover: 3,
    whitelist: 4,
    friends: 5,
    all: 6,
});
function normalizePlayerLoadMode(mode) {
    return PLAYER_LOAD_MODES.includes(mode) ? mode : DEFAULT_PLAYER_LOAD_MODE;
}
function hasId(list, id) {
    return Array.isArray(list) && list.includes(id);
}
function callBool(target, method, args = []) {
    try {
        const fn = target?.[method];
        return typeof fn === "function" && Boolean(fn.apply(target, args));
    } catch (_) {
        return false;
    }
}
function callIds(target, method, args = []) {
    try {
        const fn = target?.[method];
        const result = typeof fn === "function" ? fn.apply(target, args) : null;
        return Array.isArray(result) ? result : null;
    } catch (_) {
        return null;
    }
}
function isOwnerRelation(character, player, targetId, selfId) {
    if (callBool(character, "IsOwner")) return true;
    if (callBool(character, "IsOwnedByPlayer")) return true;
    if (callBool(player, "IsOwnedByMemberNumber", [targetId])) return true;
    if (callBool(character, "IsOwnedByMemberNumber", [selfId])) return true;
    return false;
}
function isLoverRelation(character, player, targetId, selfId) {
    if (callBool(character, "IsLoverOfPlayer")) return true;
    if (callBool(character, "IsLoverOfMemberNumber", [selfId])) return true;
    if (callBool(player, "IsLoverOfMemberNumber", [targetId])) return true;
    if (hasId(callIds(player, "GetLoversNumbers", [true]), targetId)) return true;
    if (hasId(callIds(character, "GetLoversNumbers", [true]), selfId)) return true;
    return false;
}
function isWhitelistRelation(character, player, targetId) {
    if (callBool(player, "HasOnWhitelist", [character])) return true;
    if (callBool(character, "IsWhitelisted")) return true;
    if (hasId(player?.WhiteList, targetId)) return true;
    if (hasId(player?.Whitelist, targetId)) return true;
    return false;
}
function isFriendRelation(character, player, targetId) {
    if (callBool(player, "HasOnFriendlist", [character])) return true;
    if (callBool(character, "IsFriend")) return true;
    return hasId(player?.FriendList, targetId);
}
function isCharacterInLoadScope(mode, character, player) {
    const normalized = normalizePlayerLoadMode(mode);
    if (normalized === "all") return true;
    if (normalized === "none" || !character) return false;
    const level = MODE_LEVEL[normalized];
    const targetId = Number(character.MemberNumber);
    const selfId = Number(player?.MemberNumber);
    const validTarget = Number.isFinite(targetId) && targetId > 0;
    const validSelf = Number.isFinite(selfId) && selfId > 0;
    if (level >= MODE_LEVEL.self && ((player && character === player) || (validTarget && validSelf && targetId === selfId))) {
        return true;
    }
    if (!validTarget) return false;
    if (level >= MODE_LEVEL.friends && isFriendRelation(character, player, targetId)) return true;
    if (level >= MODE_LEVEL.whitelist && isWhitelistRelation(character, player, targetId)) return true;
    if (level >= MODE_LEVEL.lover && isLoverRelation(character, player, targetId, validSelf ? selfId : NaN)) return true;
    if (level >= MODE_LEVEL.owner && isOwnerRelation(character, player, targetId, validSelf ? selfId : NaN)) return true;
    return false;
}

const TAG_CONTENT = "SCA_INFO";
const TAG_KEY = "SCA_INFO";
const tagsByMember = new Map();
function tagOf(C) {
    if (!C) return null;
    if (C === Player) return C[TAG_KEY] || { version: ModInfo.version };
    return tagsByMember.get(C.MemberNumber) || C[TAG_KEY] || null;
}
function hasScaTag(C) {
    return !!tagOf(C);
}
function isScaUser(memberNumber) {
    if (Player?.MemberNumber === memberNumber) return hasScaTag(Player);
    return typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)
        && hasScaTag(ChatRoomCharacter.find(C => C.MemberNumber === memberNumber));
}
function forgetTag(memberNumber) {
    tagsByMember.delete(memberNumber);
    if (typeof ChatRoomCharacter === "undefined" || !Array.isArray(ChatRoomCharacter)) return;
    const C = ChatRoomCharacter.find(c => c.MemberNumber === memberNumber);
    if (C && C !== Player) delete C[TAG_KEY];
}
const ICON_X = 320;
const ICON_Y = 0;
const ICON_SIZE = 40;
function sendTag(target) {
    if (typeof ServerSend !== "function") return;
    if (!Player?.MemberNumber) return;
    if (!Player[TAG_KEY]) Player[TAG_KEY] = { version: ModInfo.version };
    const msg = {
        Content: TAG_CONTENT,
        Type: "Hidden",
        Dictionary: [{ Type: TAG_CONTENT, Content: { version: ModInfo.version } }]
    };
    if (typeof target === "number") msg.Target = target;
    ServerSend("ChatRoomChat", msg);
}
function setupModTagHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    if (Player?.MemberNumber) Player[TAG_KEY] = { version: ModInfo.version };
    if (typeof HookManager.afterPlayerLogin === "function") {
        HookManager.afterPlayerLogin(() => {
            Player[TAG_KEY] = { version: ModInfo.version };
        });
    }
    if (typeof ChatRoomSync === "function") {
        HookManager.hookFunction("ChatRoomSync", 0, (args, next) => {
            tagsByMember.clear();
            const ret = next(args);
            try { sendTag(); } catch (e) { Logger.error("[ShuangAssets] 广播 mod 状态失败", e); }
            return ret;
        });
    }
    if (typeof ChatRoomSyncMemberLeave === "function") {
        HookManager.hookFunction("ChatRoomSyncMemberLeave", 0, (args, next) => {
            const member = args[0]?.SourceMemberNumber;
            if (typeof member === "number") forgetTag(member);
            return next(args);
        });
    }
    if (typeof ChatRoomSyncMemberJoin === "function") {
        HookManager.hookFunction("ChatRoomSyncMemberJoin", 0, (args, next) => {
            const ret = next(args);
            try {
                const source = args[0]?.SourceMemberNumber;
                if (typeof source === "number") { forgetTag(source); sendTag(source); }
            } catch (e) { Logger.error("[ShuangAssets] 定向发送 mod 状态失败", e); }
            return ret;
        });
    }
    if (typeof ChatRoomMessage === "function") {
        HookManager.hookFunction("ChatRoomMessage", 0, (args, next) => {
            const data = args[0];
            try {
                if (data?.Type === "Hidden" && data?.Content === TAG_CONTENT) {
                    const sender = data.Sender;
                    const payload = Array.isArray(data.Dictionary)
                        ? data.Dictionary.find(d => d?.Type === TAG_CONTENT)?.Content
                        : undefined;
                    if (typeof sender === "number" && payload) {
                        tagsByMember.set(sender, payload);
                        if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) {
                            const C = ChatRoomCharacter.find(c => c.MemberNumber === sender);
                            if (C) C[TAG_KEY] = payload;
                        }
                    }
                }
            } catch (e) { Logger.error("[ShuangAssets] 接收 mod 状态失败", e); }
            return next(args);
        });
    }
    if (typeof ChatRoomDrawCharacterStatusIcons === "function") {
        HookManager.hookFunction("ChatRoomDrawCharacterStatusIcons", 10, (args, next) => {
            next(args);
            try {
                const [C, CharX, CharY, Zoom] = args;
                if (typeof ChatRoomHideIconState !== "undefined" && ChatRoomHideIconState !== 0) return;
                const tag = tagOf(C);
                if (!tag) return;
                const iconX = CharX + ICON_X * Zoom;
                const iconY = CharY + ICON_Y * Zoom;
                const iconW = ICON_SIZE * Zoom;
                const iconH = ICON_SIZE * Zoom;
                DrawImageResize(BADGE_ICON_URL, iconX, iconY, iconW, iconH);
                if (typeof MouseIn === "function" && typeof MainCanvas !== "undefined"
                    && MouseIn(iconX, iconY, iconW, iconH) && Array.isArray(DrawHoverElements)) {
                    const ver = tag.version ?? ModInfo.version;
                    DrawHoverElements.push(() => {
                        const boxW = 120 * Zoom;
                        const boxH = 24 * Zoom;
                        const boxX = iconX + (iconW - boxW) / 2;
                        const boxY = iconY + iconH + 3 * Zoom;
                        MainCanvas.save();
                        MainCanvas.fillStyle = "rgba(0,0,0,0.8)";
                        MainCanvas.fillRect(boxX, boxY, boxW, boxH);
                        MainCanvas.textAlign = "center";
                        MainCanvas.textBaseline = "middle";
                        MainCanvas.font = `${Math.round(13 * Zoom)}px Arial`;
                        MainCanvas.fillStyle = "#FFF";
                        MainCanvas.fillText(`SCA v${ver}`, boxX + boxW / 2, boxY + boxH / 2);
                        MainCanvas.restore();
                    });
                }
            } catch (e) { Logger.error("[ShuangAssets] 绘制 mod 图标失败", e); }
        });
    }
}

function refreshCharacterAppearance(C) {
    if (!C) return;
    try {
        if (typeof CharacterAppearanceBuildCanvas === "function") {
            CharacterAppearanceBuildCanvas(C);
            C.MustDraw = false;
        } else if (typeof CharacterRefresh === "function") {
            CharacterRefresh(C, false, false);
        }
    } catch (err) {
        Logger.error("[ShuangAssets] 角色外观重绘失败", err);
    }
}
const _pendingOneShot = new Set();
function queueOneShotRefresh(C) {
    if (!C || _pendingOneShot.has(C)) return;
    _pendingOneShot.add(C);
    setTimeout(() => {
        _pendingOneShot.delete(C);
        refreshCharacterAppearance(C);
    }, 0);
}
const _pendingDelayed = new Set();
function queueDelayedRefresh(C, delayMs = 16) {
    if (!C || _pendingDelayed.has(C)) return;
    _pendingDelayed.add(C);
    setTimeout(() => {
        _pendingDelayed.delete(C);
        refreshCharacterAppearance(C);
    }, Math.max(0, delayMs));
}
const _pendingLayerRefresh = new Set();
const _textureRenderEpochs = new Map();
function invalidateTextureRenderCache(url) {
    if (!url) return;
    _textureRenderEpochs.set(url, (_textureRenderEpochs.get(url) || 0) + 1);
}
function getTextureRenderEpoch(url) {
    return _textureRenderEpochs.get(url) || 0;
}
function queueLayerRefresh(C) {
    if (!C || _pendingLayerRefresh.has(C)) return;
    _pendingLayerRefresh.add(C);
    setTimeout(() => {
        _pendingLayerRefresh.delete(C);
        try {
            if (typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
        } catch (err) {
            Logger.error("[ShuangAssets] 角色外观图层重算失败", err);
        }
    }, 0);
}

const MAX_CUTOUT_CACHE_BYTES = 48 * 1024 * 1024;
const _cutoutCache = new Map();
let _registered = false;
let _generation = 0;
function ensureRegistered() {
    if (_registered) return;
    _registered = true;
    registerPrunableCache(_cutoutCache, "背景移除");
}
function getBackgroundRemovalOptions() {
    const settings = getSettings();
    return clampBackgroundOptions({
        tolerance: Number.isFinite(settings.backgroundRemovalTolerance)
            ? settings.backgroundRemovalTolerance
            : DEFAULT_CUTOUT_TOLERANCE,
        feather: Number.isFinite(settings.backgroundRemovalFeather)
            ? settings.backgroundRemovalFeather
            : DEFAULT_CUTOUT_FEATHER
    });
}
function cacheKey(url, options) {
    return `${CUTOUT_ALGORITHM_VERSION}\u0000${url}\u0000${options.tolerance}\u0000${options.feather}`;
}
function notify(entry) {
    if (entry._waiters.size === 0) return;
    for (const character of entry._waiters) queueOneShotRefresh(character);
    entry._waiters.clear();
}
function failEntry(entry, error) {
    if (_cutoutCache.get(entry.key) !== entry) return;
    entry.loaded = true;
    entry.failed = true;
    entry.canvas = null;
    entry.bytes = 0;
    notify(entry);
    Logger.warn(`[ShuangAssets] 背景移除失败，已回退原图: ${entry.url}`, error ?? "");
}
function enforceCacheBudget(keep) {
    let total = 0;
    const ready = [];
    for (const entry of _cutoutCache.values()) {
        if (!entry.loaded || !entry.canvas) continue;
        total += entry.bytes;
        ready.push(entry);
    }
    if (total <= MAX_CUTOUT_CACHE_BYTES) return;
    ready.sort((a, b) => a.lastUsed - b.lastUsed);
    for (const entry of ready) {
        if (total <= MAX_CUTOUT_CACHE_BYTES) break;
        if (entry === keep) continue;
        _cutoutCache.delete(entry.key);
        total -= entry.bytes;
    }
}
function processEntry(entry) {
    if (entry.loaded || _cutoutCache.get(entry.key) !== entry) return;
    if (typeof document === "undefined") return failEntry(entry, new Error("document unavailable"));
    const source = getCorsImage(entry.url, undefined, true);
    if (source.failed) return failEntry(entry, new Error("source image failed"));
    if (!source.loaded) return;
    if (!source.img.complete || source.img.naturalWidth <= 0) {
        return failEntry(entry, new Error("source image has no pixels"));
    }
    const sourceWidth = source.img.naturalWidth;
    const sourceHeight = source.img.naturalHeight;
    const scale = Math.min(
        1,
        MAX_CUTOUT_SIDE / sourceWidth,
        MAX_CUTOUT_SIDE / sourceHeight,
        Math.sqrt(MAX_CUTOUT_PIXELS / (sourceWidth * sourceHeight))
    );
    const width = Math.max(1, Math.round(sourceWidth * scale));
    const height = Math.max(1, Math.round(sourceHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return failEntry(entry, new Error("2d context unavailable"));
    let imageData;
    try {
        ctx.drawImage(source.img, 0, 0, width, height);
        imageData = ctx.getImageData(0, 0, width, height);
    } catch (error) {
        return failEntry(entry, error);
    }
    let result;
    try {
        result = removeBackgroundPixels(imageData, entry.options);
        ctx.putImageData(imageData, 0, 0);
    } catch (error) {
        return failEntry(entry, error);
    }
    if (_cutoutCache.get(entry.key) !== entry) return;
    entry.canvas = canvas;
    entry.loaded = true;
    entry.failed = false;
    entry.bytes = width * height * 4;
    entry.version = ++_generation;
    entry.lastUsed = Date.now();
    notify(entry);
    enforceCacheBudget(entry);
    if (result.removed > 0) {
        Logger.info(`[ShuangAssets] 背景移除完成: ${result.removed} 像素 (${width}x${height})`);
    }
}
function scheduleEntry(entry) {
    if (entry.loaded || entry._scheduled) return;
    entry._scheduled = true;
    setTimeout(() => {
        entry._scheduled = false;
        processEntry(entry);
    }, 0);
}
function startEntry(entry) {
    if (entry._started) return;
    entry._started = true;
    const source = getCorsImage(entry.url, () => scheduleEntry(entry), true);
    if (source.failed) failEntry(entry, new Error("source image failed"));
    else if (source.loaded) scheduleEntry(entry);
}
function getCutoutCanvas(url, character = null) {
    ensureRegistered();
    const options = getBackgroundRemovalOptions();
    const key = cacheKey(url, options);
    let entry = _cutoutCache.get(key);
    if (!entry) {
        entry = {
            url,
            key,
            options: { ...options },
            canvas: null,
            loaded: false,
            failed: false,
            lastUsed: Date.now(),
            bytes: 0,
            version: 0,
            _started: false,
            _scheduled: false,
            _waiters: new Set()
        };
        _cutoutCache.set(key, entry);
        startEntry(entry);
    }
    entry.lastUsed = Date.now();
    if (character && !entry.loaded) entry._waiters.add(character);
    return entry;
}
function resetCutout(url) {
    let removed = 0;
    for (const [key, entry] of _cutoutCache) {
        if (entry.url !== url) continue;
        _cutoutCache.delete(key);
        removed++;
    }
    return removed;
}
function clearCutoutCache() {
    _cutoutCache.clear();
}

let probe = null;
let probeCtx = null;
function readPixel(source, x, y) {
    if (!source || typeof document === "undefined") return null;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    try {
        probe ??= document.createElement("canvas");
        if (probe.width !== 1 || probe.height !== 1) {
            probe.width = 1;
            probe.height = 1;
            probeCtx = null;
        }
        probeCtx ??= probe.getContext("2d", { willReadFrequently: true });
        if (!probeCtx) return null;
        probeCtx.clearRect(0, 0, 1, 1);
        probeCtx.drawImage(source, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1);
        return probeCtx.getImageData(0, 0, 1, 1).data;
    } catch (_) {
        return null;
    }
}

const SPRITE_W$1 = 500;
const SPRITE_H$1 = 1000;
const SPRITE_CX = SPRITE_W$1 / 2;
const SPRITE_CY = SPRITE_H$1;
const BOX_CENTER_PY = SPRITE_H$1 / 2;
function frameOf(anchor, member) {
    const zoom = anchor.Zoom * member.zoom;
    const frameX = anchor.X + member.dx * anchor.Zoom;
    const frameY = anchor.Y + member.dy * anchor.Zoom;
    return {
        X: frameX - (member.px - SPRITE_CX) * zoom,
        Y: frameY - (member.py - SPRITE_CY) * zoom,
        Zoom: zoom,
    };
}
function frameCenterX(frame) {
    return frame.X + SPRITE_CX * frame.Zoom;
}
function normalizeAngle(value) {
    const n = Number(value) || 0;
    const wrapped = ((Math.round(n) % 360) + 360) % 360;
    return wrapped > 180 ? wrapped - 360 : wrapped;
}
function rotationCenterOf(frame) {
    return { x: frame.X + SPRITE_CX * frame.Zoom, y: frame.Y + BOX_CENTER_PY * frame.Zoom };
}
function rotatePoint(x, y, pivot, degrees) {
    if (!degrees) return { x, y };
    const rad = degrees * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dx = x - pivot.x;
    const dy = y - pivot.y;
    return {
        x: pivot.x + dx * cos - dy * sin,
        y: pivot.y + dx * sin + dy * cos,
    };
}
function memberQuad(frame, member) {
    const w = SPRITE_W$1 * frame.Zoom;
    const h = SPRITE_H$1 * frame.Zoom;
    const center = rotationCenterOf(frame);
    const rotation = Number(member?.rotation) || 0;
    return [
        [frame.X, frame.Y],
        [frame.X + w, frame.Y],
        [frame.X + w, frame.Y + h],
        [frame.X, frame.Y + h],
    ].map(([x, y]) => rotatePoint(x, y, center, rotation));
}
function memberCenter(frame) {
    return rotationCenterOf(frame);
}
function memberLocalPoint(frame, member, x, y) {
    return rotatePoint(x, y, rotationCenterOf(frame), -(Number(member?.rotation) || 0));
}
function rotationHandle(frame, member) {
    const w = SPRITE_W$1 * frame.Zoom;
    const center = rotationCenterOf(frame);
    const point = rotatePoint(
        frame.X + w / 2,
        frame.Y - 28,
        center,
        Number(member?.rotation) || 0,
    );
    return { ...point, r: 11 };
}
function geometryQuad(geo) {
    const pivot = { x: geo.pivotX, y: geo.pivotY };
    return [
        [geo.x, geo.y],
        [geo.x + geo.w, geo.y],
        [geo.x + geo.w, geo.y + geo.h],
        [geo.x, geo.y + geo.h],
    ].map(([x, y]) => rotatePoint(x, y, pivot, geo.rotation || 0));
}
function geometryLocalPoint(geo, x, y) {
    return rotatePoint(x, y, { x: geo.pivotX, y: geo.pivotY }, -(geo.rotation || 0));
}
function geometryCenter(geo) {
    return rotatePoint(
        geo.x + geo.w / 2,
        geo.y + geo.h / 2,
        { x: geo.pivotX, y: geo.pivotY },
        geo.rotation || 0,
    );
}
function geometryHandle(geo) {
    const point = rotatePoint(
        geo.x + geo.w / 2,
        geo.y - 28,
        { x: geo.pivotX, y: geo.pivotY },
        geo.rotation || 0,
    );
    return { ...point, r: 11 };
}
function slotCenterX(charX, charCount, viewWidth = 1000) {
    const space = charCount >= 2 ? viewWidth / Math.min(charCount, 5) : viewWidth / 2;
    return charX + space / 2;
}
function equalButtonLayout(totalWidth, count, gap = 14) {
    if (!Number.isFinite(count) || count <= 0) return { btnW: 0, step: 0 };
    const btnW = (totalWidth - gap * (count - 1)) / count;
    return { btnW, step: btnW + gap };
}

const SPRITE_W = 500;
const SPRITE_H = 1000;
function insideGeometry(geo, x, y) {
    const p = geometryLocalPoint(geo, x, y);
    return p.x >= geo.x && p.x <= geo.x + geo.w && p.y >= geo.y && p.y <= geo.y + geo.h;
}
function insideSlot(slot, x, y) {
    return x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h;
}
function screenToSource(body, x, y) {
    const g = body.geometry;
    const p = geometryLocalPoint(g, x, y);
    let u = (p.x - g.x) / g.w;
    let v = (p.y - g.y) / g.h;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    if (body.mirror) u = 1 - u;
    if (body.invert) v = 1 - v;
    const s = body.source;
    return { px: s.x + u * s.w, py: s.y + v * s.h };
}
function resolveVisualTarget(x, y, slots, bodies, alphaAt) {
    const slotById = new Map(slots.map(s => [s.id, s]));
    for (let i = bodies.length - 1; i >= 0; i--) {
        const body = bodies[i];
        const slot = slotById.get(body.id);
        if (!slot || !insideGeometry(body.geometry, x, y)) continue;
        if (alphaAt(body, x, y)) return { id: body.id, via: "pixel", body, slot };
    }
    const own = slots.find(s => insideSlot(s, x, y));
    if (!own) return null;
    const body = bodies.find(b => b.id === own.id && b.displaced);
    return body ? { id: own.id, via: "slot", body, slot: own } : null;
}
function nativeSlotAt(x, y, slots) {
    return slots.find(s => insideSlot(s, x, y)) ?? null;
}
function bodyAwayFromSlot(geometry, slot, tolerance = 2) {
    return !!geometry && !!slot
        && (Math.abs(geometry.x - slot.x) > tolerance || Math.abs(geometry.y - slot.y) > tolerance);
}
function shouldRedirectClick(target, nativeSlot) {
    return !!target && target.via === "pixel" && target.id !== (nativeSlot?.id ?? null);
}
function bodyLocalClick(body, x, y) {
    const g = body.geometry;
    const p = geometryLocalPoint(g, x, y);
    let lx = ((p.x - g.x) / g.w) * SPRITE_W;
    let ly = ((p.y - g.y) / g.h) * SPRITE_H;
    lx = Math.min(SPRITE_W, Math.max(0, lx));
    ly = Math.min(SPRITE_H, Math.max(0, ly));
    if (body.mirror) lx = SPRITE_W - lx;
    if (body.invert) ly = SPRITE_H - ly;
    return { x: lx, y: ly };
}
function bodyDrawMatrix(body) {
    const g = body.geometry;
    const sx = g.w / body.source.w * (body.mirror ? -1 : 1);
    const sy = g.h / body.source.h * (body.invert ? -1 : 1);
    const cx = g.x + g.w / 2;
    const cy = g.y + g.h / 2;
    const rad = ((g.rotation || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const ox = cx - (body.source.x + body.source.w / 2) * sx;
    const oy = cy - (body.source.y + body.source.h / 2) * sy;
    const a = sx * cos;
    const b = sx * sin;
    const c = -sy * sin;
    const d = sy * cos;
    const e = g.pivotX + (ox - g.pivotX) * cos - (oy - g.pivotY) * sin;
    const f = g.pivotY + (ox - g.pivotX) * sin + (oy - g.pivotY) * cos;
    return [a, b, c, d, e, f];
}
function bodyTransformNode(id, { previewNodes, frameModel, inRoomDraw }) {
    if (previewNodes) return previewNodes.get(id) ?? null;
    if (inRoomDraw) return frameModel?.byMember?.get(id) ?? null;
    return null;
}

const HALO_SAMPLES = 16;
function composeHalo(buffer, body, style, view = {}) {
    if (!buffer) return null;
    const width = Math.max(1, Number(style?.width) || 4);
    const color = style?.color || "#4DD0E1";
    const m = bodyDrawMatrix(body);
    const { source } = body;
    const w = source.w, h = source.h;
    const corners = [[source.x, source.y], [source.x + w, source.y], [source.x + w, source.y + h], [source.x, source.y + h]]
        .map(([px, py]) => [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]]);
    const pad = width + 2;
    const bx = Math.max(0, Math.floor(Math.min(...corners.map(c => c[0])) - pad));
    const by = Math.max(0, Math.floor(Math.min(...corners.map(c => c[1])) - pad));
    const vw = view.width ?? 2000;
    const vh = view.height ?? 1000;
    const bw = Math.min(vw, Math.ceil(Math.max(...corners.map(c => c[0])) + pad)) - bx;
    const bh = Math.min(vh, Math.ceil(Math.max(...corners.map(c => c[1])) + pad)) - by;
    if (bw <= 0 || bh <= 0) return null;
    if (buffer.width < bw) buffer.width = bw;
    if (buffer.height < bh) buffer.height = bh;
    const off = buffer.getContext("2d");
    if (!off) return null;
    off.setTransform(1, 0, 0, 1, 0, 0);
    off.globalCompositeOperation = "source-over";
    off.globalAlpha = 1;
    off.clearRect(0, 0, buffer.width, buffer.height);
    const blit = (dx, dy) => {
        off.setTransform(m[0], m[1], m[2], m[3], m[4] - bx + dx, m[5] - by + dy);
        off.drawImage(source.canvas, source.x, source.y, w, h, source.x, source.y, w, h);
        off.setTransform(1, 0, 0, 1, 0, 0);
    };
    off.globalCompositeOperation = "lighter";
    for (let i = 0; i < HALO_SAMPLES; i++) {
        const angle = (i / HALO_SAMPLES) * Math.PI * 2;
        blit(Math.cos(angle) * width, Math.sin(angle) * width);
    }
    off.globalCompositeOperation = "destination-out";
    blit(0, 0);
    off.globalCompositeOperation = "source-in";
    off.fillStyle = color;
    off.fillRect(0, 0, bw, bh);
    off.globalCompositeOperation = "source-over";
    return { canvas: buffer, bx, by, bw, bh };
}

function saveSettings$1() {
    if (typeof ServerPlayerExtensionSettingsSync === "function") {
        ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
    }
}
const STYLE_KEY_TO_PROP = {
    tietieHaloColor: "color",
    tietieHaloWidth: "width",
    tietieHaloBlur: "blur",
    tietieHaloAlpha: "alpha",
};
const PREVIEW_W = 360;
const PREVIEW_H = 480;
let previewHaloBuffer = null;
let previewPlaceholder = null;
let previewObserver = null;
let previewBoundsCanvas = null;
let previewBoundsCache = null;
let saveTimer = 0;
function row(label, control, help = "") {
    return `<div class="sca-setting-row"><div><span>${t$2(label)}</span>${help ? `<p class="sca-card-desc">${t$2(help)}</p>` : ""}</div><div class="sca-row">${control}</div></div>`;
}
function range(settingKey, min, max, step, value, text) {
    const id = `scaHalo${settingKey.replace("tietieHalo", "")}Value`;
    return `<input class="sca-input" type="range" min="${min}" max="${max}" step="${step}" value="${value}" style="width:220px"
        oninput="ShuangSettings.haloStyle('${settingKey}', this.value, false)"
        onchange="ShuangSettings.haloStyle('${settingKey}', this.value, true)">
        <span id="${id}" style="color:var(--sca-muted);min-width:58px;text-align:right">${text}</span>`;
}
function renderHaloStylePage() {
    const style = getHaloStyle();
    const enabled = getSettings().tietieHaloEnabled !== false;
    return `<div class="sca-page active sca-flex" style="height:100%">
        <div class="sca-title">${t$2("settings.tietie_halo_style")}</div>
        <div class="sca-subtitle">${t$2("settings.tietie_halo_style_help")}</div>
        <div style="display:flex;gap:20px;flex:1;min-height:0">
            <div style="flex:0 0 360px;display:flex;flex-direction:column;gap:8px;min-height:0">
                <div id="scaHaloPreviewWrap" style="position:relative;flex:1;min-height:0;border:1px solid var(--sca-card-border);border-radius:10px;overflow:hidden;background:#1b1d22">
                    <canvas id="scaHaloPreview" style="display:block;width:100%;height:100%"></canvas>
                </div>
                <p class="sca-card-desc" style="margin:0">${t$2("settings.tietie_halo_preview")}</p>
            </div>
            <div style="flex:1;min-width:0;overflow-y:auto;padding-right:6px">
                <div class="sca-card">
                    ${row("settings.tietie_halo", `<button class="sca-btn ${enabled ? "primary" : ""}" aria-pressed="${enabled}" onclick="ShuangSettings.toggle('tietieHaloEnabled')">${t$2(enabled ? "settings.on" : "settings.off")}</button>`, "settings.tietie_halo_help")}
                </div>
                <div class="sca-card">
                    ${row("settings.tietie_halo_color", `<input type="color" value="${style.color}" style="width:64px;height:38px;padding:2px;border:1px solid var(--sca-input-border);border-radius:6px;background:var(--sca-input-bg);cursor:pointer"
                        oninput="ShuangSettings.haloStyle('tietieHaloColor', this.value, false)"
                        onchange="ShuangSettings.haloStyle('tietieHaloColor', this.value, true)">
                        <span id="scaHaloColorValue" style="color:var(--sca-muted);min-width:70px">${style.color}</span>`)}
                    ${row("settings.tietie_halo_width", range("tietieHaloWidth", 1, 12, 1, style.width, `${style.width} px`))}
                    ${row("settings.tietie_halo_blur", range("tietieHaloBlur", 0, 40, 1, style.blur, `${style.blur} px`))}
                    ${row("settings.tietie_halo_alpha", range("tietieHaloAlpha", 0.1, 1, 0.05, style.alpha, `${Math.round(style.alpha * 100)}%`))}
                </div>
                <button class="sca-btn" onclick="ShuangSettings.resetHaloStyle()">${t$2("settings.tietie_halo_reset")}</button>
            </div>
        </div>
    </div>`;
}
function initHaloStylePage() {
    drawHaloPreview();
    const wrap = document.getElementById("scaHaloPreviewWrap");
    if (previewObserver) previewObserver.disconnect();
    previewObserver = null;
    if (!wrap || typeof ResizeObserver !== "function") return;
    previewObserver = new ResizeObserver(() => {
        if (wrap.isConnected) drawHaloPreview();
    });
    previewObserver.observe(wrap);
}
function setHaloStyle(settingKey, value, commit) {
    const prop = STYLE_KEY_TO_PROP[settingKey];
    if (!prop) return;
    const s = getSettings();
    const raw = {
        color: s.tietieHaloColor,
        width: s.tietieHaloWidth,
        blur: s.tietieHaloBlur,
        alpha: s.tietieHaloAlpha,
    };
    raw[prop] = value;
    const next = normalizeHaloStyle(raw);
    s.tietieHaloColor = next.color;
    s.tietieHaloWidth = next.width;
    s.tietieHaloBlur = next.blur;
    s.tietieHaloAlpha = next.alpha;
    updateLabels(next);
    drawHaloPreview();
    if (commit) {
        clearTimeout(saveTimer);
        saveTimer = 0;
        saveSettings$1();
    } else {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveSettings$1, 300);
    }
}
function resetHaloStyle() {
    const s = getSettings();
    s.tietieHaloColor = HALO_DEFAULTS.color;
    s.tietieHaloWidth = HALO_DEFAULTS.width;
    s.tietieHaloBlur = HALO_DEFAULTS.blur;
    s.tietieHaloAlpha = HALO_DEFAULTS.alpha;
    clearTimeout(saveTimer);
    saveTimer = 0;
    saveSettings$1();
}
function updateLabels(style) {
    const set = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };
    set("scaHaloColorValue", style.color);
    set("scaHaloWidthValue", `${style.width} px`);
    set("scaHaloBlurValue", `${style.blur} px`);
    set("scaHaloAlphaValue", `${Math.round(style.alpha * 100)}%`);
}
function previewCharacterCanvas() {
    try {
        if (typeof Player === "undefined" || !Player) return null;
        if (!Player.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(Player);
        return Player.Canvas || Player.CanvasBlink || null;
    } catch (_) {
        return null;
    }
}
function placeholderCharacterCanvas() {
    if (previewPlaceholder) return previewPlaceholder;
    const canvas = document.createElement("canvas");
    canvas.width = 500;
    canvas.height = 1000;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#c7ccd4";
    ctx.beginPath();
    ctx.arc(250, 170, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect?.(150, 285, 200, 390, 60);
    if (ctx.roundRect) ctx.fill();
    else ctx.fillRect(150, 285, 200, 390);
    ctx.fillRect(180, 660, 58, 320);
    ctx.fillRect(262, 660, 58, 320);
    ctx.fillRect(92, 305, 56, 330);
    ctx.fillRect(352, 305, 56, 330);
    previewPlaceholder = canvas;
    return canvas;
}
function characterBounds(source) {
    if (previewBoundsCache?.canvas === source) return previewBoundsCache.rect;
    const full = { x: 0, y: 0, w: source.width, h: source.height };
    try {
        const step = 4;
        const w = Math.max(1, Math.ceil(source.width / step));
        const h = Math.max(1, Math.ceil(source.height / step));
        previewBoundsCanvas ??= document.createElement("canvas");
        previewBoundsCanvas.width = w;
        previewBoundsCanvas.height = h;
        const probe = previewBoundsCanvas.getContext("2d", { willReadFrequently: true });
        if (!probe) return full;
        probe.clearRect(0, 0, w, h);
        probe.drawImage(source, 0, 0, source.width, source.height, 0, 0, w, h);
        const data = probe.getImageData(0, 0, w, h).data;
        let minX = w, minY = h, maxX = -1, maxY = -1;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                if (data[(y * w + x) * 4 + 3] <= 8) continue;
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
            }
        }
        if (maxX < minX || maxY < minY) return full;
        const x = Math.min(source.width - 1, minX * step);
        const y = Math.min(source.height - 1, minY * step);
        const rect = {
            x,
            y,
            w: Math.max(1, Math.min(source.width - x, (maxX + 1) * step - x)),
            h: Math.max(1, Math.min(source.height - y, (maxY + 1) * step - y)),
        };
        previewBoundsCache = { canvas: source, rect };
        return rect;
    } catch (_) {
        return full;
    }
}
function drawHaloPreview() {
    const wrap = document.getElementById("scaHaloPreviewWrap");
    const canvas = document.getElementById("scaHaloPreview");
    if (!wrap || !canvas || typeof canvas.getContext !== "function") return;
    const cssW = Math.max(240, Math.round(wrap.clientWidth || PREVIEW_W));
    const cssH = Math.max(300, Math.round(wrap.clientHeight || PREVIEW_H));
    const dpr = Math.min(2, typeof devicePixelRatio === "number" && devicePixelRatio > 0 ? devicePixelRatio : 1);
    const pxW = Math.round(cssW * dpr);
    const pxH = Math.round(cssH * dpr);
    if (canvas.width !== pxW) canvas.width = pxW;
    if (canvas.height !== pxH) canvas.height = pxH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const style = getHaloStyle();
    const source = previewCharacterCanvas() || placeholderCharacterCanvas();
    if (!source || !source.width || !source.height) return;
    const rect = characterBounds(source);
    const nameSize = Math.max(14, Math.round(cssH * 0.036));
    const marginTop = 14;
    const marginBottom = nameSize + 30;
    const maxW = Math.max(100, cssW - 32);
    const maxH = Math.max(120, cssH - marginTop - marginBottom);
    const scale = Math.min(maxW / rect.w, maxH / rect.h);
    const dw = Math.max(1, rect.w * scale);
    const dh = Math.max(1, rect.h * scale);
    const dx = (cssW - dw) / 2;
    const dy = marginTop + (maxH - dh) / 2;
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, dx, dy, dw, dh);
    const body = {
        geometry: { x: dx, y: dy, w: dw, h: dh, pivotX: dx + dw / 2, pivotY: dy + dh / 2, rotation: 0 },
        source: { canvas: source, x: rect.x, y: rect.y, w: rect.w, h: rect.h },
        mirror: false,
        invert: false,
    };
    previewHaloBuffer ??= document.createElement("canvas");
    const halo = composeHalo(previewHaloBuffer, body, style, { width: cssW, height: cssH });
    if (!halo) return;
    ctx.save();
    ctx.globalAlpha = style.alpha;
    ctx.shadowColor = style.color;
    ctx.shadowBlur = style.blur;
    ctx.drawImage(halo.canvas, 0, 0, halo.bw, halo.bh, halo.bx, halo.by, halo.bw, halo.bh);
    ctx.restore();
    drawPreviewName(ctx, {
        x: dx + dw / 2,
        y: Math.min(cssH - 6, dy + dh + nameSize * 1.15),
        size: nameSize,
        style,
    });
}
function drawPreviewName(ctx, { x, y, size, style }) {
    const name = previewCharacterName();
    if (!name) return;
    const glow = Math.max(3, Math.min(5, Number(style.width) || 1));
    ctx.save();
    ctx.font = `bold ${size}px Arial, "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = glow * 2;
    ctx.strokeStyle = style.color;
    ctx.strokeText(name, x, y);
    ctx.lineWidth = Math.max(1, Math.round(glow * 0.4));
    ctx.strokeStyle = "Black";
    ctx.strokeText(name, x, y);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(name, x, y);
    ctx.restore();
}
function previewCharacterName() {
    try {
        if (typeof Player === "undefined" || !Player) return "";
        if (typeof CharacterNickname === "function") {
            const nickname = CharacterNickname(Player);
            if (nickname) return nickname;
        }
        return Player.Nickname || Player.Name || "";
    } catch (_) {
        return "";
    }
}

const CONTAINER_ID = "ShuangSettingsContainer";
let settingsPage = "main";
let _pageHistory = [];
let _scanResults = null;
let _scanPendingDomain = null;
function saveSettings() {
    if (typeof ServerPlayerExtensionSettingsSync === "function")
        ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
}
function getDomainWarningEnabled() {
    return getSettings().domainWarningEnabled !== false;
}
function getPluginEnabled() { return getSettings().pluginEnabled !== false; }
function getImageLoadingEnabled() { return getPluginEnabled() && getSettings().imagesEnabled !== false; }
const REFRESH_WIDGET_EVENT = "SCA_refresh_widget_changed";
function getRefreshWidgetEnabled() { return getSettings().refreshWidgetEnabled !== false; }
const PLAYER_LOAD_SCOPE_EVENT = "SCA_player_load_scope_changed";
function getPlayerLoadMode() { return normalizePlayerLoadMode(getSettings().playerLoadScope); }
function isCharacterTextureLoadAllowed(character) {
    return isCharacterInLoadScope(getPlayerLoadMode(), character, typeof Player !== "undefined" ? Player : null);
}
function setPlayerLoadMode(mode) {
    const next = normalizePlayerLoadMode(mode);
    const s = getSettings();
    if (normalizePlayerLoadMode(s.playerLoadScope) === next) return next;
    s.playerLoadScope = next;
    saveSettings();
    _refreshRoomCharacters();
    if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        window.dispatchEvent(new CustomEvent(PLAYER_LOAD_SCOPE_EVENT, { detail: next }));
    }
    return next;
}
function setupSettingsHooks(hooks) {
    for (const [name, paramsIndex] of [["ValidationResolveRemoveDiff", 1], ["ValidationResolveSwapDiff", 2]]) {
        hooks.hookFunction(name, 1, (args, next) => {
            const previous = args[0], params = args[paramsIndex];
            if (previous?.Asset?.Name === ASSET_NAME && params?.C?.IsPlayer() &&
                !params.fromSelf && params.sourceMemberNumber !== 0 && !isScaUser(params.sourceMemberNumber)) {
                return { item: previous, valid: false };
            }
            return next(args);
        });
    }
    hooks.hookFunction("ValidationResolveAppearanceDiff", 10, (args, next) => {
        const [, previous, incoming, params] = args;
        if (!getPluginEnabled() && params?.C?.MemberNumber === Player.MemberNumber &&
            !params.fromSelf && incoming?.Asset?.Name === ASSET_NAME &&
            (previous?.Asset !== incoming.Asset ||
                ['Property', 'Craft', 'Color', 'Difficulty'].some(key => JSON.stringify(previous?.[key]) !== JSON.stringify(incoming[key])))) return { item: previous, valid: false };
        return next(args);
    });
}
function isPlayerBlocked(member) { return (getSettings().blockedPlayers || []).includes(member); }
function togglePlayerBlocked(member) {
    if (!Number.isSafeInteger(member) || member <= 0 || member === Player.MemberNumber) return;
    const settings = getSettings();
    settings.blockedPlayers = isPlayerBlocked(member) ? settings.blockedPlayers.filter(id => id !== member) : [...(settings.blockedPlayers || []), member];
    saveSettings();
    _refreshRoomCharacters();
}
function getAnimatedImageEnabled() {
    return getSettings().animatedImageEnabled !== false;
}
function getGifFrameRate() {
    const s = getSettings();
    if (s.gifFpsSyncGame) {
        const fps = (Player?.GraphicsSettings?.MaxFPS ?? 60) || 60;
        return Math.max(16, Math.round(1000 / fps));
    }
    return (typeof s.gifFrameRate === "number" && s.gifFrameRate >= 33) ? s.gifFrameRate : 100;
}
function extractDomain(url) {
    try { return new URL(url).hostname; } catch { return null; }
}
function isDomainInWhitelist(url) {
    const domain = extractDomain(url);
    if (!domain) return false;
    const settings = getSettings();
    const allowed = [...(settings.allowedDomains || []), ...ALWAYS_ALLOWED_DOMAINS];
    return allowed.some(d => {
        if (d.includes("*")) {
            const p = new RegExp("^" + d.replace(/\./g, "\\.").replace(/\*/g, "[^/]+") + "$");
            return p.test(domain);
        }
        return domain === d || domain.endsWith("." + d);
    });
}
function isUrlAllowed(url) {
    if (!getImageLoadingEnabled()) return false;
    if (typeof url !== "string" || !url.startsWith("https://")) return false;
    const s = getSettings();
    if (s.urlLoadMode === "unrestricted") return true;
    return isDomainInWhitelist(url);
}
function addDomainToWhitelist(domain) {
    if (!domain) return false;
    domain = domain.toLowerCase().trim();
    if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(domain)) return false;
    const s = getSettings();
    if (!s.allowedDomains) s.allowedDomains = [];
    if (s.allowedDomains.includes(domain)) return false;
    s.allowedDomains.push(domain);
    saveSettings();
    return true;
}
let _styleInjected = false;
function _injectStyle() {
    if (_styleInjected) return;
    _styleInjected = true;
    const s = document.createElement("style");
    s.id = "ShuangSettingsStyle";
    s.textContent = `
#${CONTAINER_ID} {
    /* 亮色（默认）：面板背景透明，保持原有外观 */
    --sca-fg:#1a1a1a; --sca-muted:#888; --sca-line:#eee; --sca-bg:transparent;
    --sca-card-bg:#fafafa; --sca-card-border:#e8e8e8; --sca-card-border-hover:#d0d0d0;
    --sca-btn-bg:#fff; --sca-btn-fg:#333; --sca-btn-border:#ccc;
    --sca-input-bg:#fff; --sca-input-fg:#333; --sca-input-border:#ccc;
    --sca-th-bg:#fafafa; --sca-th-fg:#666; --sca-th-line:#e0e0e0;
    --sca-td-even:#f8f8f8; --sca-td-odd:#fff; --sca-td-hover:#eef6ff;
    background:var(--sca-bg); color:var(--sca-fg); box-sizing:border-box; user-select:none; -webkit-user-select:none; touch-action:none;
}
#${CONTAINER_ID}.sca-dark {
    /* 暗色：检测到暗背景时切换（见 _applyTheme） */
    --sca-fg:#e8e8e8; --sca-muted:#a0a6ae; --sca-line:#3a3d44; --sca-bg:#23252b;
    --sca-card-bg:#2c2f36; --sca-card-border:#3a3d44; --sca-card-border-hover:#4a4e57;
    --sca-btn-bg:#33363d; --sca-btn-fg:#e8e8e8; --sca-btn-border:#4a4e57;
    --sca-input-bg:#2c2f36; --sca-input-fg:#e8e8e8; --sca-input-border:#4a4e57;
    --sca-th-bg:#2c2f36; --sca-th-fg:#a0a6ae; --sca-th-line:#3a3d44;
    --sca-td-even:#282b31; --sca-td-odd:#23252b; --sca-td-hover:#31343c;
}
#${CONTAINER_ID} * { box-sizing:border-box; touch-action:none; }
#${CONTAINER_ID} input, #${CONTAINER_ID} textarea { user-select:text; -webkit-user-select:text; }
#${CONTAINER_ID} img { -webkit-user-drag:none; }
#${CONTAINER_ID} .sca-setting-row { display:flex; align-items:center; justify-content:space-between; gap:24px; padding:12px 0; border-bottom:1px solid var(--sca-line); }
#${CONTAINER_ID} .sca-setting-row > :last-child { flex-shrink:0; }
#${CONTAINER_ID} .sca-setting-row p { margin:5px 0 0; }
#${CONTAINER_ID} .sca-anchor { scroll-margin-top:12px; }
#${CONTAINER_ID} .sca-tabs { display:flex; gap:10px; flex-wrap:wrap; padding:12px 0; border-bottom:1px solid var(--sca-line); }
#${CONTAINER_ID} .sca-page { display:none; }
#${CONTAINER_ID} .sca-page.active { display:block; }
#${CONTAINER_ID} .sca-table-wrap { flex:1; min-height:200px; overflow-y:auto; }
#${CONTAINER_ID} .sca-table-wrap table { width:100%; border-collapse:collapse; }
#${CONTAINER_ID} .sca-table-wrap th { text-align:left; padding:10px 14px; color:var(--sca-th-fg); font-weight:normal; font-size:14px; border-bottom:2px solid var(--sca-th-line); background:var(--sca-th-bg); position:sticky; top:0; z-index:1; }
#${CONTAINER_ID} .sca-table-wrap td { padding:10px 14px; font-size:15px; color:var(--sca-fg); }
#${CONTAINER_ID} .sca-table-wrap tr:nth-child(even) td { background:var(--sca-td-even); }
#${CONTAINER_ID} .sca-table-wrap tr:nth-child(odd) td { background:var(--sca-td-odd); }
#${CONTAINER_ID} .sca-table-wrap tr:hover td { background:var(--sca-td-hover); }
#${CONTAINER_ID} .sca-bottom { flex-shrink:0; padding-top:12px; border-top:1px solid var(--sca-line); margin-top:10px; }
#${CONTAINER_ID} .sca-card { background:var(--sca-card-bg); border:1px solid var(--sca-card-border); border-radius:8px; padding:16px; margin-bottom:12px; }
#${CONTAINER_ID} .sca-card:hover { border-color:var(--sca-card-border-hover); }
#${CONTAINER_ID} .sca-card.active { border-color:#4caf50; background:#f1faf1; }
#${CONTAINER_ID}.sca-dark .sca-card.active { background:#1f2e22; }
#${CONTAINER_ID} .sca-card-title { font-size:16px; font-weight:600; margin-bottom:4px; color:var(--sca-fg); }
#${CONTAINER_ID} .sca-card-desc { font-size:13px; color:var(--sca-muted); }
#${CONTAINER_ID} .sca-tag { display:inline-block; padding:2px 10px; border-radius:10px; font-size:12px; font-weight:600; margin-left:8px; }
#${CONTAINER_ID} .sca-tag.green { background:#e8f5e9; color:#2e7d32; }
#${CONTAINER_ID} .sca-tag.orange { background:#fff3e0; color:#e65100; }
#${CONTAINER_ID} .sca-btn { display:inline-flex; align-items:center; justify-content:center; padding:9px 22px; border:1px solid var(--sca-btn-border); border-radius:6px; cursor:pointer; font-size:15px; user-select:none; transition:all 0.12s; background:var(--sca-btn-bg); color:var(--sca-btn-fg); }
#${CONTAINER_ID} .sca-btn:hover { filter:brightness(0.92); transform:translateY(-1px); box-shadow:0 2px 6px rgba(0,0,0,0.1); }
#${CONTAINER_ID} .sca-btn:active { filter:brightness(0.8); transform:translateY(0); }
#${CONTAINER_ID} .sca-btn:disabled { opacity:0.4; cursor:default; filter:none; transform:none; box-shadow:none; }
#${CONTAINER_ID} .sca-btn.danger { background:#e53935; color:#fff; border-color:#c62828; }
#${CONTAINER_ID} .sca-btn.primary { background:#4caf50; color:#fff; border-color:#388e3c; }
#${CONTAINER_ID} .sca-btn.small { padding:6px 14px; font-size:13px; border-radius:4px; }
#${CONTAINER_ID} .sca-input { padding:9px 12px; border:1px solid var(--sca-input-border); border-radius:6px; font-size:15px; outline:none; background:var(--sca-input-bg); color:var(--sca-input-fg); }
#${CONTAINER_ID} .sca-input:focus { border-color:#4caf50; box-shadow:0 0 0 3px rgba(76,175,80,0.15); }
#${CONTAINER_ID} .sca-row { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
#${CONTAINER_ID} .sca-about { border:1px solid var(--sca-card-border); border-radius:10px; overflow:hidden; background:var(--sca-card-bg); }
#${CONTAINER_ID} .sca-about-head { padding:16px 20px; border-bottom:1px solid var(--sca-line); background:var(--sca-th-bg); }
#${CONTAINER_ID} .sca-about-name { font-size:17px; font-weight:600; letter-spacing:0.2px; color:var(--sca-fg); }
#${CONTAINER_ID} .sca-about-sub { margin-top:4px; font-size:12px; color:var(--sca-muted); }
#${CONTAINER_ID} .sca-about-body { padding:18px 20px 20px; }
#${CONTAINER_ID} .sca-about-label { margin:18px 0 10px; font-size:11px; font-weight:600; letter-spacing:0.1em; text-transform:uppercase; color:var(--sca-muted); }
#${CONTAINER_ID} .sca-about-label:first-child { margin-top:0; }
#${CONTAINER_ID} .sca-credit-list { display:flex; flex-wrap:wrap; gap:10px; }
#${CONTAINER_ID} .sca-credit { display:flex; align-items:center; gap:10px; min-width:160px; padding:8px 16px 8px 8px; border:1px solid var(--sca-card-border); border-radius:8px; background:var(--sca-card-bg); }
#${CONTAINER_ID} .sca-credit-avatar { display:flex; align-items:center; justify-content:center; width:34px; height:34px; border-radius:50%; font-size:15px; color:#fff; background:#6d7f95; }
#${CONTAINER_ID} .sca-credit-name { font-size:14px; color:var(--sca-fg); }
#${CONTAINER_ID} .sca-contact { display:flex; align-items:center; gap:12px; flex-wrap:wrap; }
#${CONTAINER_ID} .sca-contact-url { font-family:Consolas,monospace; font-size:12px; color:var(--sca-muted); }
#${CONTAINER_ID} .sca-about-foot { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; padding:11px 20px; border-top:1px solid var(--sca-line); font-size:11px; color:var(--sca-muted); background:var(--sca-th-bg); }
#${CONTAINER_ID} .sca-about-foot a { color:var(--sca-muted); text-decoration:none; border-bottom:1px dotted var(--sca-card-border); }
#${CONTAINER_ID} .sca-about-foot a:hover { color:var(--sca-fg); }
#${CONTAINER_ID} .sca-label { color:var(--sca-fg); }
#${CONTAINER_ID} .sca-title { font-size:22px; font-weight:700; margin-bottom:4px; color:var(--sca-fg); letter-spacing:-0.3px; }
#${CONTAINER_ID} .sca-subtitle { font-size:14px; color:var(--sca-muted); margin-bottom:14px; }
#${CONTAINER_ID} .sca-section-title { font-size:17px; font-weight:600; margin:16px 0 10px; color:var(--sca-fg); }
#${CONTAINER_ID} .sca-page.active.sca-flex { display:flex; flex-direction:column; height:100%; }
`;
    document.head.appendChild(s);
}
const DRAG_SCROLL_THRESHOLD_MOUSE = 4;
const DRAG_SCROLL_THRESHOLD_TOUCH = 10;
function findScrollableAncestor(target, boundary) {
    let scroller = target;
    while (scroller && scroller !== boundary) {
        if (scroller.scrollHeight > scroller.clientHeight && /auto|scroll/.test(getComputedStyle(scroller).overflowY)) return scroller;
        scroller = scroller.parentElement;
    }
    return null;
}
function findTouch(list, id) {
    if (!list) return null;
    for (const touch of list) if (touch.identifier === id) return touch;
    return null;
}
function enableSettingsDragScroll(container) {
    let drag = null, touchDrag = null, suppressClick = false;
    container.addEventListener("pointerdown", event => {
        suppressClick = false;
        drag = null;
        if (event.pointerType === "touch" || event.button !== 0 ||
            event.target.closest('button,input,select,textarea,a,[contenteditable="true"],[onclick]')) return;
        const scroller = findScrollableAncestor(event.target, container);
        if (!scroller) return;
        drag = { scroller, pointer: event.pointerId, y: event.clientY, top: scroller.scrollTop };
    });
    container.addEventListener("pointermove", event => {
        if (!drag || drag.pointer !== event.pointerId) return;
        if (!(event.buttons & 1)) { drag = null; return; }
        const delta = event.clientY - drag.y;
        if (!suppressClick && Math.abs(delta) < DRAG_SCROLL_THRESHOLD_MOUSE) return;
        if (!suppressClick) container.setPointerCapture(event.pointerId);
        suppressClick = true;
        drag.scroller.scrollTop = drag.top - delta;
        event.preventDefault();
    });
    const finish = event => {
        if (drag?.pointer !== event.pointerId) return;
        drag = null;
        if (container.hasPointerCapture(event.pointerId)) container.releasePointerCapture(event.pointerId);
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) container.addEventListener(name, finish);
    container.addEventListener("touchstart", event => {
        suppressClick = false;
        touchDrag = null;
        if (event.touches.length !== 1) return;
        if (event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
        const scroller = findScrollableAncestor(event.target, container);
        if (!scroller) return;
        const touch = event.touches[0];
        touchDrag = { scroller, id: touch.identifier, y: touch.clientY, top: scroller.scrollTop };
    }, { passive: true });
    container.addEventListener("touchmove", event => {
        if (!touchDrag) return;
        const touch = findTouch(event.changedTouches, touchDrag.id);
        if (!touch) return;
        const delta = touch.clientY - touchDrag.y;
        if (!suppressClick && Math.abs(delta) < DRAG_SCROLL_THRESHOLD_TOUCH) return;
        suppressClick = true;
        touchDrag.scroller.scrollTop = touchDrag.top - delta;
        event.preventDefault();
        event.stopPropagation();
    }, { passive: false });
    for (const name of ["touchend", "touchcancel"]) {
        container.addEventListener(name, event => {
            if (touchDrag && findTouch(event.changedTouches, touchDrag.id)) touchDrag = null;
        }, { passive: true });
    }
    container.addEventListener("click", event => {
        if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false; }
    }, true);
}
function _getContainer() {
    let el = document.getElementById(CONTAINER_ID);
    if (!el) {
        _injectStyle();
        el = document.createElement("div");
        el.id = CONTAINER_ID;
        el.style.cssText = "position:fixed;overflow:hidden;z-index:1000;font-family:Arial,'Microsoft YaHei',sans-serif";
        enableSettingsDragScroll(el);
        document.body.appendChild(el);
    }
    return el;
}
function _removeContainer() {
    const el = document.getElementById(CONTAINER_ID);
    if (el) el.remove();
}
function _posContainer() {
    const el = document.getElementById(CONTAINER_ID);
    if (!el) return;
    const sx = MainCanvas.canvas.clientWidth / MainCanvasWidth;
    const sy = MainCanvas.canvas.clientHeight / MainCanvasHeight;
    el.style.left = (MainCanvas.canvas.offsetLeft + 180 * sx) + "px";
    el.style.top = (MainCanvas.canvas.offsetTop + 75 * sy) + "px";
    el.style.width = ((MainCanvasWidth - 420) * sx) + "px";
    el.style.height = ((MainCanvasHeight - 115) * sy) + "px";
}
let _lastThemeCheck = 0;
function _applyTheme() {
    const el = document.getElementById(CONTAINER_ID);
    if (!el) return;
    const now = Date.now();
    if (now - _lastThemeCheck < 500) return;
    _lastThemeCheck = now;
    let dark = false;
    try {
        const canvas = MainCanvas?.canvas;
        const px = canvas ? readPixel(canvas, 1000, 460) : null;
        if (px) {
            const lum = 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2];
            dark = lum < 128;
        }
    } catch (_) { dark = false; }
    el.classList.toggle("sca-dark", dark);
}
function _navigateTo(page) {
    _pageHistory.push(settingsPage);
    settingsPage = page;
    _renderCurrentPage();
}
function _goBack() {
    if (_pageHistory.length > 0) {
        settingsPage = _pageHistory.pop();
    } else {
        settingsPage = "main";
    }
    _renderCurrentPage();
}
function settingRow(label, control, help = "") {
    return `<div class="sca-setting-row"><div><span>${t$2(label)}</span>${help ? `<p class="sca-card-desc">${t$2(help)}</p>` : ""}</div><div class="sca-row">${control}</div></div>`;
}
function escapeAttr(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
function aboutCard() {
    const credits = DEV_MEMBERS
        .map(name => `<div class="sca-credit"><span class="sca-credit-avatar">${name.slice(0, 1)}</span><span class="sca-credit-name">${name}</span></div>`)
        .join('');
    return `<div class="sca-about">
        <div class="sca-about-head">
            <div class="sca-about-name">ShuangCustomAssets</div>
            <div class="sca-about-sub">v${ModInfo.version} · ${t$2('settings.about_tagline')}</div>
        </div>
        <div class="sca-about-body">
            <div class="sca-about-label">${t$2('settings.credits')}</div>
            <div class="sca-credit-list">${credits}</div>
            <div class="sca-about-label">${t$2('settings.contact')}</div>
            <div class="sca-contact">
                <a class="sca-btn primary" href="${SUPPORT_DISCORD_URL}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">${t$2('settings.join_discord')}</a>
                <span class="sca-contact-url">${SUPPORT_DISCORD_URL.replace(/^https?:\/\//, '')}</span>
            </div>
            <p class="sca-card-desc" style="margin:10px 0 0">${t$2('settings.contact_help')}</p>
        </div>
        <div class="sca-about-foot">
            <span>MIT License</span>
            <a href="https://gitgud.io/yeshuang26/shuangcustomassets" target="_blank" rel="noopener noreferrer">gitgud.io/yeshuang26/shuangcustomassets</a>
        </div>
    </div>`;
}
function settingsToggle(key, label, help = "") {
    const enabled = key === "gifFpsSyncGame" ? !!getSettings()[key] : getSettings()[key] !== false;
    return settingRow(label, `<button class="sca-btn ${enabled ? 'primary' : ''}" aria-pressed="${enabled}" onclick="ShuangSettings.toggle('${key}')">${t$2(enabled ? 'settings.on' : 'settings.off')}</button>`, help);
}
let craftCountUpdated = 0;
function updateCraftCountDisplay() {
    const el = document.querySelector('[data-sca-craft-count]');
    if (!el || Date.now() - craftCountUpdated < 500) return;
    craftCountUpdated = Date.now();
    el.innerHTML = craftCountRow('settings.custom_texture_count');
}
function craftCountRow(label) {
    const count = countCustomTextureCrafts();
    const color = count > CRAFT_SLOT_LIMIT ? '#d84343' : count >= CRAFT_SLOT_LIMIT * .8 ? '#c57b12' : '#4caf50';
    const percent = Math.min(100, count / CRAFT_SLOT_LIMIT * 100);
    return `<div style="display:flex;justify-content:space-between;gap:6px;font-size:13px"><span>${t$2(label)}</span><span style="color:${color}">${t$2('settings.custom_texture_count_value', [count])}</span></div><div role="progressbar" aria-label="${t$2(label)}" aria-valuemin="0" aria-valuemax="${CRAFT_SLOT_LIMIT}" aria-valuenow="${Math.min(count, CRAFT_SLOT_LIMIT)}" aria-valuetext="${percent.toFixed(1)}%" style="height:7px;margin-top:6px;background:var(--sca-line);border-radius:4px;overflow:hidden"><div style="width:${percent}%;height:100%;background:${color}"></div></div>`;
}
function _renderMainPage() {
    const s = getSettings();
    const playerLoadScope = getPlayerLoadMode();
    const playerLoadScopeButtons = PLAYER_LOAD_MODES
        .map(mode => `<button class="sca-btn ${playerLoadScope === mode ? 'primary' : ''}" aria-pressed="${playerLoadScope === mode}" onclick="ShuangSettings.setPlayerLoadScope('${mode}')">${t$2('settings.player_load_scope_' + mode)}</button>`)
        .join('');
    const proxyError = proxyTemplateError(s.corsProxyTemplate || "");
    const proxyMode = normalizeProxyMode(s.proxyMode);
    const proxyReady = Boolean(s.corsProxyTemplate) && !proxyError;
    const section = (id, label, content) => `<section id="sca-section-${id}" class="sca-anchor"><h2 class="sca-section-title">${t$2(label)}</h2><div class="sca-card">${content}</div></section>`;
    const nav = (page, label, detail) => settingRow(label, `<button class="sca-btn" onclick="ShuangSettings.nav('${page}')">${detail}</button>`);
    const sections = [['main', 'settings.main_controls'], ['display', 'settings.display_management'], ['tietie', 'settings.tietie_section'], ['images', 'settings.image_options'], ['cache', 'settings.cache_management'], ['about', 'settings.about']];
    _getContainer().innerHTML = `<div class="sca-page active sca-flex" style="padding:4px 16px 12px">
        <div class="sca-title">${t$2('settings.custom_texture_settings')} - v${ModInfo.version}</div>
        <nav class="sca-tabs">${sections.map(([id, label]) => `<button class="sca-btn" onclick="ShuangSettings.jump('${id}')">${t$2(label)}</button>`).join('')}<span data-sca-craft-count title="${t$2('settings.custom_texture_count_help')}" style="display:block;align-self:center;width:200px;flex:0 0 200px;padding:8px 10px;border:1px solid var(--sca-btn-border);border-radius:6px;background:var(--sca-card-bg);white-space:nowrap"></span></nav>
        <div data-sca-scroll style="overflow-y:auto;min-height:0;flex:1;padding-right:12px">
        ${section('main', 'settings.main_controls', settingsToggle('pluginEnabled', 'settings.plugin_enabled', 'settings.plugin_help'))}
        ${section('display', 'settings.display_management', settingsToggle('imagesEnabled', 'settings.images_enabled', 'settings.images_help') + settingRow('settings.player_load_scope', `<div class="sca-row">${playerLoadScopeButtons}</div>`, 'settings.player_load_scope_help') + settingsToggle('refreshWidgetEnabled', 'settings.refresh_widget_enabled', 'settings.refresh_widget_help') + nav('modeSelect', 'settings.load_mode_settings', t$2(s.urlLoadMode === 'whitelist' ? 'settings.whitelist' : 'settings.unrestricted')) + nav('whitelist', 'settings.domain_whitelist', t$2('settings.domains', [s.allowedDomains?.length || 0])) + nav('blocked', 'settings.blocked_players', t$2('settings.players', [s.blockedPlayers?.length || 0])))}
        ${section('tietie', 'settings.tietie_section', settingsToggle('tietieHaloEnabled', 'settings.tietie_halo', 'settings.tietie_halo_help') + nav('haloStyle', 'settings.tietie_halo_style', t$2('settings.tietie_halo_style_open')) + settingsToggle('tietieBodyClickEnabled', 'settings.tietie_body_click', 'settings.tietie_body_click_help') + settingsToggle('tietieGlobalHighlightEnabled', 'settings.tietie_global_highlight', 'settings.tietie_global_highlight_help'))}
        ${section('images', 'settings.image_options',
            settingsToggle('domainWarningEnabled', 'settings.untrusted_domain_warning')
            + settingsToggle('animatedImageEnabled', 'settings.enable_animated_images')
            + settingRow('settings.gif_frame_rate', `<input aria-label="fps" class="sca-input" type="number" min="2" max="30" value="${Math.round(1000 / getGifFrameRate())}" style="width:85px" onchange="ShuangSettings.setFps(this.value)" ${s.gifFpsSyncGame ? 'disabled' : ''}> fps`)
            + settingsToggle('gifFpsSyncGame', 'settings.sync_game_fps')
            + settingRow('settings.download_concurrency', `<input class="sca-input" type="number" min="${MIN_TEXTURE_DOWNLOAD_CONCURRENCY}" max="${MAX_TEXTURE_DOWNLOAD_CONCURRENCY}" step="1" value="${normalizeTextureDownloadConcurrency(s.textureDownloadConcurrency)}" style="width:85px" onchange="ShuangSettings.setImageLimit('textureDownloadConcurrency', this.value)"> <span style="font-size:13px;color:var(--sca-muted)">${t$2('settings.download_concurrency_unit')}</span>`, 'settings.download_concurrency_help')
            + '<div style="border-top:1px solid var(--sca-line);margin-top:12px;padding-top:12px">'
            + `<div class="sca-card-title" style="font-size:15px;margin-bottom:2px">${t$2('settings.background_removal')}</div>`
            + `<p class="sca-card-desc" style="margin:0 0 4px">${t$2('settings.background_removal_help')}</p>`
            + settingRow('settings.background_removal_tolerance', `<input class="sca-input" type="number" min="0" max="255" step="1" value="${s.backgroundRemovalTolerance}" style="width:85px" onchange="ShuangSettings.setBackgroundRemoval('backgroundRemovalTolerance', this.value)">`)
            + settingRow('settings.background_removal_feather', `<input class="sca-input" type="number" min="0" max="8" step="1" value="${s.backgroundRemovalFeather}" style="width:85px" onchange="ShuangSettings.setBackgroundRemoval('backgroundRemovalFeather', this.value)">`)
            + '</div>'
            + '<div style="border-top:1px solid var(--sca-line);margin-top:12px;padding-top:12px">'
            + settingsToggle('imageLimitsEnabled', 'settings.image_limits_enabled', 'settings.image_limits_help')
            + `<div style="${s.imageLimitsEnabled ? '' : 'opacity:0.4;pointer-events:none'}">`
            + settingRow('settings.image_limit_max_file_size', `<input class="sca-input" type="number" min="1" max="100" value="${Math.round((s.imageLimitMaxBytes ?? 20971520) / 1048576)}" style="width:85px" onchange="ShuangSettings.setImageLimit('imageLimitMaxBytes', this.value * 1048576)"> <span style="font-size:13px;color:var(--sca-muted)">${t$2('settings.image_limit_mb')}</span>`)
            + settingRow('settings.image_limit_max_frame_pixels', `<input class="sca-input" type="number" min="1" max="100" value="${Math.round((s.imageLimitMaxFramePixels ?? 16777216) / 1048576)}" style="width:85px" onchange="ShuangSettings.setImageLimit('imageLimitMaxFramePixels', this.value * 1048576)"> <span style="font-size:13px;color:var(--sca-muted)">${t$2('settings.image_limit_mpx')}</span>`)
            + settingRow('settings.image_limit_max_animation_pixels', `<input class="sca-input" type="number" min="1" max="200" value="${Math.round((s.imageLimitMaxAnimationPixels ?? 33554432) / 1048576)}" style="width:85px" onchange="ShuangSettings.setImageLimit('imageLimitMaxAnimationPixels', this.value * 1048576)"> <span style="font-size:13px;color:var(--sca-muted)">${t$2('settings.image_limit_mpx')}</span>`)
            + settingRow('settings.image_limit_max_animation_frames', `<input class="sca-input" type="number" min="1" max="2000" value="${s.imageLimitMaxAnimationFrames ?? 300}" style="width:85px" onchange="ShuangSettings.setImageLimit('imageLimitMaxAnimationFrames', this.value)">`)
            + settingRow('settings.image_limit_timeout', `<input class="sca-input" type="number" min="5" max="120" value="${Math.round((s.imageLimitTimeoutMs ?? 60000) / 1000)}" style="width:85px" onchange="ShuangSettings.setImageLimit('imageLimitTimeoutMs', this.value * 1000)"> <span style="font-size:13px;color:var(--sca-muted)">${t$2('settings.image_limit_seconds')}</span>`)
            + '</div></div>'
            + '<div style="border-top:1px solid var(--sca-line);margin-top:12px;padding-top:12px">'
            + `<div class="sca-card-title" style="font-size:15px;margin-bottom:2px">${t$2('settings.cors_proxy')}</div>`
            + `<p class="sca-card-desc" style="margin:0 0 6px">${t$2('settings.cors_proxy_help')}</p>`
            + `<input class="sca-input" type="text" value="${escapeAttr(s.corsProxyTemplate || '')}" placeholder="https://proxy.example.com/?url={url}" style="width:100%;box-sizing:border-box" onchange="ShuangSettings.setCorsProxy(this.value)">`
            + (proxyError ? `<p class="sca-card-desc" style="margin:6px 0 0;color:#d84343">${t$2('settings.cors_proxy_invalid')}</p>` : '')
            + settingRow('settings.proxy_mode', `<div style="${proxyReady ? '' : 'opacity:0.4;pointer-events:none'}"><button class="sca-btn ${proxyMode === 'always' ? 'primary' : ''}" aria-pressed="${proxyMode === 'always'}" onclick="ShuangSettings.setProxyMode('always')">${t$2('settings.proxy_mode_always')}</button><button class="sca-btn ${proxyMode === 'fallback' ? 'primary' : ''}" aria-pressed="${proxyMode === 'fallback'}" onclick="ShuangSettings.setProxyMode('fallback')">${t$2('settings.proxy_mode_fallback')}</button></div>`, 'settings.proxy_mode_help')
            + '</div>'
        )}
        ${section('cache', 'settings.cache_management', settingRow('settings.backup_export', `<button class="sca-btn" onclick="ShuangSettings.exportBackup()">${t$2('settings.backup_export')}</button>`, 'settings.backup_help') + settingRow('settings.backup_import', `<button class="sca-btn" onclick="document.getElementById('ShuangBackupFile').click()">${t$2('settings.backup_import')}</button><input id="ShuangBackupFile" type="file" accept=".json,application/json" hidden onchange="ShuangSettings.importBackup(this)">`) + '<p data-sca-backup-status role="status" class="sca-card-desc"></p>')}
        <section id="sca-section-about" class="sca-anchor"><h2 class="sca-section-title">${t$2('settings.about')}</h2>${aboutCard()}</section>
        </div></div>`;
    craftCountUpdated = 0;
    updateCraftCountDisplay();
}
function _renderModeSelectPage() {
    const s = getSettings();
    const isWhitelist = s.urlLoadMode === "whitelist";
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.select_load_mode")}</div>
            <div class="sca-subtitle">${t$2("settings.choose_whitelist_or_unrestricted_mode")}</div>

            <div class="sca-card ${isWhitelist ? 'active' : ''}" onclick="ShuangSettings.setMode('whitelist')" style="cursor:pointer">
                <div class="sca-card-title">${t$2("settings.whitelist_mode")} ${isWhitelist ? `<span class="sca-tag green">${t$2("settings.current")}</span>` : ""}</div>
                <div class="sca-card-desc">${t$2("settings.only_load_textures_from_trusted_domains_recommended")}</div>
            </div>

            <div class="sca-card ${!isWhitelist ? 'active' : ''}" onclick="ShuangSettings.nav('unrestrictedConfirm')" style="cursor:pointer">
                <div class="sca-card-title">${t$2("settings.unrestricted_mode")} ${!isWhitelist ? `<span class="sca-tag orange">${t$2("settings.current")}</span>` : ""}</div>
                <div class="sca-card-desc">${t$2("settings.load_any_https_texture_url_privacy_risk")}</div>
            </div>

            ${isWhitelist ? "" : `
            <div style="margin-top:16px;padding:12px;background:#fff3e0;border-radius:8px;border:1px solid #ffcc02">
                <span style="color:#e65100;font-size:14px">⚠️ ${t$2("settings.in_unrestricted_mode_all_https_textures_will_load_this_may_includ")}</span>
            </div>
            `}
        </div>
    `;
}
function _renderWhitelistPage() {
    const s = getSettings();
    const domains = s.allowedDomains || [];
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.domain_whitelist")}</div>
            <div class="sca-subtitle">${t$2("settings.only_texture_urls_from_these_domains_will_load")}</div>

            <div class="sca-table-wrap" style="flex:1;min-height:200px">
                <table class="sca-table">
                    <thead><tr><th style="width:40px">#</th><th>${t$2("settings.domain")}</th><th style="width:100px">${t$2("settings.action")}</th></tr></thead>
                    <tbody>
                        ${domains.length === 0 ? `
                            <tr><td colspan="3" style="text-align:center;color:var(--sca-muted);padding:30px">${t$2("settings.no_domains_add_one")}</td></tr>
                        ` : domains.map((d, i) => `
                            <tr>
                                <td style="color:var(--sca-muted)">${i + 1}</td>
                                <td>${d}</td>
                                <td><button class="sca-btn danger small" onclick="ShuangSettings.removeDomain(${i})">${t$2("settings.delete")}</button></td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>

            <div class="sca-bottom">
                <div class="sca-row">
                    <span class="sca-label">${t$2("settings.add_domain")}</span>
                    <input class="sca-input" id="ShuangDomainInput" type="text" placeholder="${t$2("settings.example_com")}" style="width:250px" onkeydown="if(event.key==='Enter')ShuangSettings.addDomain()">
                    <button class="sca-btn primary" onclick="ShuangSettings.addDomain()">${t$2("settings.add")}</button>
                    <button class="sca-btn" onclick="ShuangSettings.addDefaultDomains()" style="background:#e3f2fd;border-color:#90caf9">${t$2("settings.add_defaults")}</button>
                    <button class="sca-btn" onclick="ShuangSettings.scanRoom()" style="background:#fff3e0;border-color:#ffb74d">${t$2("settings.scan_room")}</button>
                    <button class="sca-btn danger" onclick="ShuangSettings.clearDomains()">${t$2("settings.clear_all")}</button>
                </div>
            </div>
        </div>
    `;
    const input = document.getElementById("ShuangDomainInput");
    if (input) setTimeout(() => input.focus(), 50);
}
function _renderBlockedPage() {
    const s = getSettings();
    const blocked = s.blockedPlayers || [];
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.blocked_players")}</div>
            <div class="sca-subtitle">${t$2("settings.textures_from_or_configured_by_blocked_players_will_be_hidden")}</div>

            <div class="sca-table-wrap" style="flex:1;min-height:200px">
                <table class="sca-table">
                    <thead><tr><th style="width:100px">${t$2("settings.id")}</th><th>${t$2("settings.nickname")}</th><th style="width:120px">${t$2("settings.action")}</th></tr></thead>
                    <tbody id="ShuangBlockedTableBody">
                        ${blocked.length === 0 ? `
                            <tr><td colspan="3" style="text-align:center;color:var(--sca-muted);padding:30px">${t$2("settings.no_blocked_players")}</td></tr>
                        ` : blocked.map((mn, i) => {
                            const name = _getPlayerName(mn);
                            return `<tr>
                                <td>#${mn}</td>
                                <td>${name || "-"}</td>
                                <td><button class="sca-btn danger small" onclick="ShuangSettings.unblock(${i})">${t$2("settings.unblock")}</button></td>
                            </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>

            <div class="sca-bottom">
                <div class="sca-section-title" style="margin-top:0">${t$2("settings.add_block")}</div>
                <div class="sca-row">
                    <span class="sca-label">MemberNumber:</span>
                    <input class="sca-input" id="ShuangBlockedNewInput" type="text" placeholder="${t$2("settings.enter_membernumber")}" style="width:200px">
                    <button class="sca-btn primary" onclick="ShuangSettings.addBlocked()">${t$2("settings.add")}</button>
                    <button class="sca-btn" onclick="ShuangSettings.nav('roomPick')">${t$2("settings.from_room")}</button>
                </div>
            </div>
        </div>
    `;
    const inp = document.getElementById("ShuangBlockedNewInput");
    if (inp) {
        inp.onkeydown = (e) => {
            if (e.key === "Enter") ShuangSettings.addBlocked();
        };
        setTimeout(() => inp.focus(), 50);
    }
}
function collectUntrustedUrls() {
    const results = [];
    const chars = [];
    if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) {
        chars.push(...ChatRoomCharacter);
    }
    if (typeof Player !== "undefined" && Player && chars.indexOf(Player) === -1) {
        chars.push(Player);
    }
    for (const C of chars) {
        if (!C || !C.Appearance) continue;
        const name = (typeof CharacterNickname === "function" ? CharacterNickname(C) : "")
            || C.Nickname || C.Name || "Unknown";
        for (const item of C.Appearance) {
            if (!item?.Asset || item.Asset.Name !== ASSET_NAME) continue;
            const textures = item?.Property?.Textures;
            if (!Array.isArray(textures)) continue;
            for (const texture of textures.slice(0, MAX_TEXTURE_COUNT)) {
                if (!texture) continue;
                _addIfUntrusted(results, name, texture.TextureURL);
                if (texture.PoseSettings && typeof texture.PoseSettings === "object") {
                    for (const ps of Object.values(texture.PoseSettings)) {
                        if (ps && typeof ps === "object") {
                            _addIfUntrusted(results, name, ps.TextureURL);
                        }
                    }
                }
            }
        }
    }
    const seen = new Set();
    return results.filter(r => {
        const key = r.name + "|" + r.url;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}
function _addIfUntrusted(results, name, url) {
    if (!url || typeof url !== "string") return;
    if (isDomainInWhitelist(url)) return;
    const domain = extractDomain(url);
    if (!domain) return;
    results.push({ name, url, domain });
}
function _getScanResults() {
    if (_scanResults === null) {
        _scanResults = collectUntrustedUrls();
    }
    return _scanResults;
}
function _refreshScanResults() {
    _scanResults = collectUntrustedUrls();
}
function _renderScanPage() {
    const s = getSettings();
    const inRoom = typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter) && ChatRoomCharacter.length > 0;
    const results = _getScanResults();
    if (s.urlLoadMode !== "whitelist") {
        _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.room_untrusted_domain_scan")}</div>
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--sca-muted)">
                <div style="font-size:16px">${t$2("settings.this_feature_is_only_available_in_whitelist_mode")}</div>
                <div style="font-size:14px">${t$2("settings.please_switch_to_whitelist_mode_first")}</div>
            </div>
        </div>`;
        return;
    }
    if (_scanPendingDomain) {
        _renderScanConfirmPage();
        return;
    }
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.room_untrusted_domain_scan")}</div>
            <div class="sca-subtitle">${inRoom
                ? t$2("settings.untrusted_texture_domains_from_all_players_in_the_current_room")
                : t$2("settings.not_in_a_room_only_your_own_textures_were_scanned")}</div>

            ${results.length === 0 ? `
            <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px">
                <div style="font-size:18px;color:#4caf50">${t$2("settings.no_untrusted_domains_found")}</div>
                <div style="font-size:14px;color:var(--sca-muted)">${t$2("settings.all_texture_domains_in_the_current_room_are_already_whitelisted")}</div>
            </div>
            ` : `
            <div style="font-size:14px;color:#e65100;margin-bottom:8px">${t$2("settings.untrusted_domains_found", [results.length])}</div>
            <div class="sca-table-wrap" style="flex:1;min-height:200px">
                <table class="sca-table">
                    <thead><tr>
                        <th style="width:36px">#</th>
                        <th style="width:160px">${t$2("settings.player")}</th>
                        <th style="width:240px">${t$2("settings.domain")}</th>
                        <th>${t$2("settings.url")}</th>
                        <th style="width:90px">${t$2("settings.action")}</th>
                    </tr></thead>
                    <tbody>
                        ${results.map((r, i) => `
                        <tr>
                            <td style="color:var(--sca-muted)">${i + 1}</td>
                            <td style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${r.name}">${r.name}</td>
                            <td style="max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${r.domain}">${r.domain}</td>
                            <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--sca-muted);font-size:13px" title="${r.url}">${r.url}</td>
                            <td><button class="sca-btn primary small" onclick="ShuangSettings.trustDomain(&quot;${r.domain.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}&quot;)">${t$2("editPanel.trust")}</button></td>
                        </tr>`).join("")}
                    </tbody>
                </table>
            </div>
            `}
        </div>
    `;
}
function _renderScanConfirmPage() {
    const domain = _scanPendingDomain;
    const lines = [t$2("settings.help_line_1", [domain]), "", t$2("settings.help_line_2"), "", t$2("settings.help_line_3"), t$2("settings.help_line_4"), t$2("settings.help_line_5"), t$2("settings.help_line_6"), t$2("settings.help_line_7"), "", t$2("settings.help_line_8")];
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title" style="color:#e53935">${t$2("listView.confirm_trusted_domain")}</div>
            <div style="flex:1;min-height:0;overflow-y:auto;padding:12px;background:#fff8f8;border:1px solid #ffcdd2;border-radius:8px;margin:8px 0">
                ${lines.map(line => line ? `<div style="font-size:15px;color:#333;padding:3px 0">${line}</div>` : `<div style="height:8px"></div>`).join("")}
            </div>
            <div class="sca-row" style="justify-content:center;gap:16px;padding-top:12px;border-top:1px solid var(--sca-line)">
                <button class="sca-btn primary" onclick="ShuangSettings.confirmTrustDomain()" style="min-width:160px;font-size:17px;padding:12px 30px;background:#4caf50;border-color:#43a047">
                    ${t$2("listView.add")}
                </button>
                <button class="sca-btn secondary" onclick="ShuangSettings.cancelTrustDomain()" style="min-width:160px;font-size:17px;padding:12px 30px">
                    ${t$2("listView.cancel")}
                </button>
            </div>
        </div>
    `;
}
function _renderRoomPickPage() {
    const chars = (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter))
        ? ChatRoomCharacter : [];
    if (Player && chars.indexOf(Player) === -1) chars.push(Player);
    const blocked = getSettings().blockedPlayers || [];
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title">${t$2("settings.select_from_room")}</div>

            <div class="sca-table-wrap" style="flex:1;min-height:200px">
                <table class="sca-table">
                    <thead><tr><th style="width:100px">${t$2("settings.id")}</th><th>${t$2("settings.nickname")}</th><th style="width:120px">${t$2("settings.action")}</th></tr></thead>
                    <tbody>
                        ${chars.filter(c => c.MemberNumber).map(c => {
                            const mn = c.MemberNumber;
                            const name = (typeof CharacterNickname === "function" ? CharacterNickname(c) : "") || c.Nickname || c.Name || "";
                            const isBlocked = blocked.indexOf(mn) !== -1;
                            return `<tr>
                                <td>#${mn}</td>
                                <td>${name || "-"}</td>
                                <td>${isBlocked
                                    ? `<span style="color:var(--sca-muted);font-size:14px">${t$2("settings.blocked")}</span>`
                                    : `<button class="sca-btn danger small" onclick="ShuangSettings.blockFromRoom(${mn})">${t$2("settings.block")}</button>`
                                }</td>
                            </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}
function _renderUnrestrictedConfirmPage() {
    const lines = [t$2("settings.help_line_9"), "", t$2("settings.help_line_10"), t$2("settings.help_line_11"), t$2("settings.help_line_12"), t$2("settings.help_line_13"), t$2("settings.help_line_14"), "", t$2("settings.help_line_15"), "", t$2("settings.help_line_16")];
    _getContainer().innerHTML = `
        <div class="sca-page active sca-flex" style="height:100%">
            <div class="sca-title" style="color:#e53935">${t$2("settings.privacy_security_warning")}</div>
            <div style="flex:1;min-height:0;overflow-y:auto;padding:12px;background:#fff8f8;border:1px solid #ffcdd2;border-radius:8px;margin:8px 0">
                ${lines.map(line => line ? `<div style="font-size:15px;color:#333;padding:3px 0">${line}</div>` : `<div style="height:8px"></div>`).join("")}
            </div>
            <div class="sca-row" style="justify-content:center;gap:16px;padding-top:12px;border-top:1px solid var(--sca-line)">
                <button class="sca-btn danger" onclick="ShuangSettings.confirmUnrestricted()" style="min-width:160px;font-size:17px;padding:12px 30px">
                    ${t$2("settings.enable")}
                </button>
                <button class="sca-btn secondary" onclick="ShuangSettings.cancelUnrestricted()" style="min-width:160px;font-size:17px;padding:12px 30px">
                    ${t$2("listView.cancel")}
                </button>
            </div>
        </div>
    `;
}
function backupStatus(success) {
    const el = document.querySelector('[data-sca-backup-status]');
    if (el) el.textContent = t$2(success ? 'settings.backup_imported' : 'settings.backup_failed');
}
window.ShuangSettings = {
    jump: id => document.getElementById('sca-section-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    exportBackup: async () => {
        try {
            const url = URL.createObjectURL(new Blob([JSON.stringify(await exportPlayerBackup(), null, 2)], { type: 'application/json' }));
            const link = document.createElement('a');
            link.href = url; link.download = 'shuang-texture-backup.json'; link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) { Logger.warn('Cannot export backup', error); backupStatus(false); }
    },
    importBackup: async input => {
        const file = input.files?.[0], member = Player.MemberNumber;
        if (!file) return;
        try {
            const data = JSON.parse(await file.text());
            if (Player.MemberNumber !== member) return;
            await importPlayerBackup(data);
            backupStatus(true);
            craftCountUpdated = 0; updateCraftCountDisplay();
        } catch (error) { Logger.warn('Cannot import backup', error); backupStatus(false); }
        finally { input.value = ''; }
    },
    nav: (page) => _navigateTo(page),
    back: () => _goBack(),
    haloStyle: (key, value, commit) => setHaloStyle(key, value, commit),
    resetHaloStyle: () => {
        resetHaloStyle();
        _renderCurrentPage();
    },
    toggle: (key) => {
        const s = getSettings();
        s[key] = key === "gifFpsSyncGame" ? !s[key] : s[key] === false;
        if (key === "imagesEnabled" || key === "pluginEnabled") {
            setTextureDownloadsEnabled(getImageLoadingEnabled());
            if (!getImageLoadingEnabled()) cancelTextureImageLoads();
        }
        saveSettings();
        if (key === "refreshWidgetEnabled" && typeof window !== "undefined" && window.dispatchEvent) {
            window.dispatchEvent(new CustomEvent(REFRESH_WIDGET_EVENT));
        }
        _refreshRoomCharacters();
        const scroll = document.querySelector('[data-sca-scroll]')?.scrollTop || 0;
        _renderCurrentPage();
        const body = document.querySelector('[data-sca-scroll]');
        if (body) body.scrollTop = scroll;
    },
    setPlayerLoadScope: (mode) => {
        setPlayerLoadMode(mode);
        const scroll = document.querySelector('[data-sca-scroll]')?.scrollTop || 0;
        _renderCurrentPage();
        const body = document.querySelector('[data-sca-scroll]');
        if (body) body.scrollTop = scroll;
    },
    setImageLimit: (key, val) => {
        const s = getSettings();
        if (key === "textureDownloadConcurrency") {
            const next = normalizeTextureDownloadConcurrency(val);
            s.textureDownloadConcurrency = next;
            setTextureDownloadConcurrency(next);
            saveSettings();
            _renderCurrentPage();
            return;
        }
        const num = Number(val);
        if (!Number.isFinite(num) || num <= 0) return;
        s[key] = num;
        saveSettings();
        _renderCurrentPage();
    },
    setCorsProxy: (val) => {
        const s = getSettings();
        const next = normalizeProxyTemplate(val);
        if (s.corsProxyTemplate === next) return;
        s.corsProxyTemplate = next;
        saveSettings();
        resetFailedCorsImages();
        resetFailedAnimatedImages();
        _refreshRoomCharacters();
        const scroll = document.querySelector('[data-sca-scroll]')?.scrollTop || 0;
        _renderCurrentPage();
        const body = document.querySelector('[data-sca-scroll]');
        if (body) body.scrollTop = scroll;
    },
    setProxyMode: (mode) => {
        const s = getSettings();
        const next = normalizeProxyMode(mode);
        if (normalizeProxyMode(s.proxyMode) === next) return;
        s.proxyMode = next;
        saveSettings();
        resetFailedCorsImages();
        resetFailedAnimatedImages();
        _refreshRoomCharacters();
        const scroll = document.querySelector('[data-sca-scroll]')?.scrollTop || 0;
        _renderCurrentPage();
        const body = document.querySelector('[data-sca-scroll]');
        if (body) body.scrollTop = scroll;
    },
    setBackgroundRemoval: (key, val) => {
        if (key !== "backgroundRemovalTolerance" && key !== "backgroundRemovalFeather") return;
        const s = getSettings();
        const num = Number(val);
        if (!Number.isFinite(num)) return;
        const clamped = key === "backgroundRemovalTolerance"
            ? Math.max(0, Math.min(255, Math.round(num)))
            : Math.max(0, Math.min(8, Math.round(num)));
        if (s[key] === clamped) return;
        s[key] = clamped;
        clearCutoutCache();
        saveSettings();
        _refreshRoomCharacters();
        const scroll = document.querySelector('[data-sca-scroll]')?.scrollTop || 0;
        _renderCurrentPage();
        const body = document.querySelector('[data-sca-scroll]');
        if (body) body.scrollTop = scroll;
    },
    setFps: (val) => {
        const p = parseInt(val);
        if (isNaN(p)) return;
        const c = Math.max(2, Math.min(30, p));
        const ms = Math.round(1000 / c);
        const s = getSettings();
        if (s.gifFrameRate !== ms) { s.gifFrameRate = ms; saveSettings(); }
    },
    setMode: (mode) => {
        const s = getSettings();
        s.urlLoadMode = mode;
        saveSettings();
        _renderModeSelectPage();
    },
    unblock: (index) => {
        const s = getSettings();
        const b = s.blockedPlayers || [];
        b.splice(index, 1);
        s.blockedPlayers = b;
        saveSettings();
        _refreshRoomCharacters();
        _renderBlockedPage();
    },
    addBlocked: () => {
        const inp = document.getElementById("ShuangBlockedNewInput");
        if (!inp) return;
        const val = parseInt(inp.value, 10);
        if (Number.isFinite(val) && val > 0) {
            const s = getSettings();
            const b = s.blockedPlayers || [];
            if (b.indexOf(val) === -1) {
                b.push(val);
                s.blockedPlayers = b;
                saveSettings();
                _refreshRoomCharacters();
            }
            inp.value = "";
            _renderBlockedPage();
        }
    },
    blockFromRoom: (mn) => {
        const s = getSettings();
        const b = s.blockedPlayers || [];
        if (b.indexOf(mn) === -1) {
            b.push(mn);
            s.blockedPlayers = b;
            saveSettings();
            _refreshRoomCharacters();
        }
        _renderRoomPickPage();
    },
    addDomain: () => {
        const inp = document.getElementById("ShuangDomainInput");
        if (!inp || !inp.value.trim()) return;
        addDomainToWhitelist(inp.value.trim());
        inp.value = "";
        _renderWhitelistPage();
    },
    removeDomain: (index) => {
        const s = getSettings();
        s.allowedDomains.splice(index, 1);
        saveSettings();
        _renderWhitelistPage();
    },
    clearDomains: () => {
        const s = getSettings();
        s.allowedDomains = [];
        saveSettings();
        _renderWhitelistPage();
    },
    addDefaultDomains: () => {
        const s = getSettings();
        for (const d of DEFAULT_ALLOWED_DOMAINS) {
            if (!s.allowedDomains.includes(d)) s.allowedDomains.push(d);
        }
        saveSettings();
        _renderWhitelistPage();
    },
    scanRoom: () => {
        _scanResults = null;
        _scanPendingDomain = null;
        _navigateTo("scan");
    },
    trustDomain: (domain) => {
        _scanPendingDomain = domain;
        _renderScanPage();
    },
    confirmTrustDomain: () => {
        const domain = _scanPendingDomain;
        if (!domain) return;
        const success = addDomainToWhitelist(domain);
        if (success) Logger.info(`从房间扫描添加可信域名: ${domain}`);
        _scanPendingDomain = null;
        _refreshScanResults();
        _renderScanPage();
    },
    cancelTrustDomain: () => {
        _scanPendingDomain = null;
        _renderScanPage();
    },
    confirmUnrestricted: () => {
        const s = getSettings();
        s.urlLoadMode = "unrestricted";
        saveSettings();
        Logger.info("已切换到不限制模式");
        _pageHistory = [];
        settingsPage = "main";
        _renderCurrentPage();
    },
    cancelUnrestricted: () => {
        _goBack();
    }
};
function _renderCurrentPage() {
    const container = _getContainer();
    switch (settingsPage) {
        case "main": _renderMainPage(); break;
        case "modeSelect": _renderModeSelectPage(); break;
        case "whitelist": _renderWhitelistPage(); break;
        case "scan": _renderScanPage(); break;
        case "blocked": _renderBlockedPage(); break;
        case "roomPick": _renderRoomPickPage(); break;
        case "haloStyle": container.innerHTML = renderHaloStylePage(); initHaloStylePage(); break;
        case "unrestrictedConfirm": _renderUnrestrictedConfirmPage(); break;
        default: container.innerHTML = ""; break;
    }
    _posContainer();
}
function _refreshRoomCharacters() {
    try {
        const chars = (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter))
            ? [...ChatRoomCharacter] : [];
        if (Player && chars.indexOf(Player) === -1) chars.push(Player);
        const current = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
        if (current && !chars.includes(current)) chars.push(current);
        for (const C of chars) {
            if (typeof CharacterRefresh === "function") CharacterRefresh(C, false, false);
        }
    } catch (_) {}
}
function _getPlayerName(mn) {
    try {
        if (typeof CharacterNickname === "function") {
            const chars = (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter))
                ? ChatRoomCharacter : [];
            for (const C of chars) {
                if (C.MemberNumber === mn) return CharacterNickname(C) || C.Name || "";
            }
            if (Player && Player.MemberNumber === mn) return CharacterNickname(Player) || Player.Name || "";
        }
        if (Player && Player.MemberNumber === mn) return Player.Nickname || Player.Name || "";
    } catch (_) {}
    return "";
}
function initSettings() {
    if (typeof PreferenceRegisterExtensionSetting !== "function") {
        setTimeout(initSettings, 1000);
        return;
    }
    PreferenceRegisterExtensionSetting({
        Identifier: SETTINGS_KEY,
        ButtonText: t$2("settings.custom_texture_settings"),
        Image: BADGE_ICON_URL,
        load: () => {
            settingsPage = "main";
            _pageHistory = [];
            _getContainer();
            _renderCurrentPage();
        },
        run: () => {
            MainCanvas.textAlign = "center";
            if (settingsPage !== "main") {
                DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png",
                    t$2("settings.back"));
            } else {
                DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png",
                    t$2("settings.exit"));
            }
            _posContainer();
            _applyTheme();
            if (settingsPage === "main") updateCraftCountDisplay();
            MainCanvas.textAlign = "center";
        },
        click: () => {
            if (MouseIn(1815, 75, 90, 90)) {
                if (settingsPage !== "main") {
                    _goBack();
                } else {
                    PreferenceSubscreenExtensionsClear();
                }
            }
        },
        exit: () => {
            _removeContainer();
            settingsPage = "main";
            _pageHistory = [];
            return true;
        },
        unload: () => {
            _removeContainer();
            settingsPage = "main";
            _pageHistory = [];
        },
    });
    Logger.info("扩展设置已注册");
}

const GIF_POLL_INTERVAL_DEFAULT_MS = 100;
const STALE_CHARACTER_TIMEOUT_MS = 5 * 60 * 1000;
const _knownAnimatedCharacters = new Map();
let _timerStarted = false;
function isCurrentlyVisible(C) {
    if (typeof DrawLastCharacters === "undefined" || !Array.isArray(DrawLastCharacters)) {
        return true;
    }
    return DrawLastCharacters.includes(C);
}
function kickAllKnownAnimated() {
    if (_knownAnimatedCharacters.size === 0) return;
    for (const [C, entry] of _knownAnimatedCharacters) {
        entry.nextDue = Infinity;
        refreshCharacterAppearance(C);
    }
}
function kickDueAnimated() {
    if (_knownAnimatedCharacters.size === 0) return;
    const now = Date.now();
    for (const [C, entry] of _knownAnimatedCharacters) {
        if (now < entry.nextDue) continue;
        if (!isCurrentlyVisible(C)) continue;
        entry.nextDue = Infinity;
        refreshCharacterAppearance(C);
    }
}
function forgetCharacter(C) {
    if (C) _knownAnimatedCharacters.delete(C);
}
function pruneStaleCharacters() {
    const now = Date.now();
    for (const [C, entry] of _knownAnimatedCharacters) {
        if (now - entry.lastSeen > STALE_CHARACTER_TIMEOUT_MS) {
            _knownAnimatedCharacters.delete(C);
        }
    }
}
function ensureTimerStarted() {
    if (_timerStarted) return;
    _timerStarted = true;
    const tick = () => {
        pruneStaleCharacters();
        kickDueAnimated();
        setTimeout(tick, getGifFrameRate());
    };
    setTimeout(tick, GIF_POLL_INTERVAL_DEFAULT_MS);
    if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState !== "visible") return;
            kickAllKnownAnimated();
        });
    }
}
function setupGifAnimationHooks(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    try {
        HookManager.hookFunction("CommonSetScreen", 0, (args, next) => {
            const ret = next(args);
            setTimeout(() => kickAllKnownAnimated(), 0);
            pruneCachesNow();
            return ret;
        });
    } catch (err) {
        Logger.error("[ShuangAssets] 注册画面切换动图钩子失败", err);
    }
    if (typeof HookManager.afterPlayerLogin === "function") {
        try {
            HookManager.afterPlayerLogin(() => setTimeout(() => kickAllKnownAnimated(), 0));
        } catch (err) {
            Logger.error("[ShuangAssets] 注册登入动图钩子失败", err);
        }
    }
    try {
        HookManager.hookFunction("ChatRoomSyncItem", 0, (args, next) => {
            try {
                const data = args[0];
                const target = data?.Item?.Target;
                if (
                    typeof target === "number"
                    && typeof ChatRoomCharacter !== "undefined"
                    && Array.isArray(ChatRoomCharacter)
                ) {
                    const C = ChatRoomCharacter.find((c) => c.MemberNumber === target);
                    if (C) forgetCharacter(C);
                }
            } catch (err) {
                Logger.error("[ShuangAssets] 处理道具同步事件失败", err);
            }
            return next(args);
        });
    } catch (err) {
        Logger.error("[ShuangAssets] 注册道具同步动图钩子失败", err);
    }
}
function notifyGifFrame(C, layerIndex, frameIndex, nextDueAt) {
    if (!C || frameIndex < 0) return;
    ensureTimerStarted();
    const now = Date.now();
    const due = typeof nextDueAt === "number" ? nextDueAt : now;
    let entry = _knownAnimatedCharacters.get(C);
    if (!entry) {
        entry = { lastSeen: now, nextDue: due };
        _knownAnimatedCharacters.set(C, entry);
    } else {
        entry.lastSeen = now;
        entry.nextDue = Math.min(entry.nextDue, due);
    }
}

function chooseFixedAssetUrl(filename, bases, getImage) {
    let lastUrl = `${bases[0]}/${filename}`;
    for (const base of bases) {
        const url = `${base}/${filename}`;
        lastUrl = url;
        const entry = getImage(url);
        if (entry.failed) continue;
        if (entry.loaded) return { url, settled: true };
        return { url, settled: false };
    }
    return { url: lastUrl, settled: true };
}
function createFixedAssetResolver(bases, getImage, cache = new Map()) {
    return function resolve(filename) {
        if (cache.has(filename)) return cache.get(filename);
        const { url, settled } = chooseFixedAssetUrl(filename, bases, getImage);
        if (settled) cache.set(filename, url);
        return url;
    };
}

const _resolvedAssetUrls = new Map();
const FIXED_ASSET_TIMEOUT_MS = 5000;
const getFixedAssetImage = url => getCorsImage(url, undefined, false, FIXED_ASSET_TIMEOUT_MS);
const resolveFixedAsset = createFixedAssetResolver(ASSET_BASES, getFixedAssetImage, _resolvedAssetUrls);
function resolveFixedAssetUrl(filename) {
    return resolveFixedAsset(filename);
}

function resolvePoseParams(texture, drawPose) {
    const base = sanitizeRenderParams(texture);
    const poseKey = getPoseKey(drawPose);
    if (!poseKey) return base;
    const ps = texture.PoseSettings?.[poseKey];
    if (!ps || ps.enabled !== true) return base;
    return { ...base, ...sanitizeRenderParams(ps, true) };
}
function resolveTextureImageUrl(url) {
    if (typeof url !== "string") return "";
    for (const { origin } of MIRRORS) {
        const prefix = origin + "/";
        if (url.startsWith(prefix)) {
            return resolveFixedAssetUrl(url.substring(prefix.length));
        }
    }
    return url;
}
function getBlockedPlayers() {
    try {
        const s = Player?.ExtensionSettings?.ShuangCustomAssets;
        return Array.isArray(s?.blockedPlayers) ? s.blockedPlayers : [];
    } catch (_) {
        return [];
    }
}
function isTextureBlocked(texture, character, blockedPlayers = getBlockedPlayers()) {
    if (!blockedPlayers.length) return false;
    const texSource = texture?.TextureURLSource || 0;
    const texConfig = texture?.CurrentConfigurator || 0;
    return blockedPlayers.includes(character?.MemberNumber) ||
        (texSource > 0 && blockedPlayers.includes(texSource)) ||
        (texConfig > 0 && blockedPlayers.includes(texConfig));
}
function getTextureStatus(texture, drawPose) {
    const params = resolvePoseParams(texture, drawPose);
    if (!params.TextureURL || params.Visible === false) return "none";
    if (!isUrlAllowed(params.TextureURL)) return "failed";
    const imageUrl = resolveTextureImageUrl(params.TextureURL);
    const animation = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());
    if (animation.error) return "failed";
    if (!animation.loaded) return "loading";
    if (!animation.failed) {
        if (animation.isAnimated) return animation.frames.length > 0 ? "ready" : "failed";
        return animation.frames[0] ? "ready" : "failed";
    }
    const image = getCorsImage(imageUrl, undefined, true);
    if (image.failed) return "failed";
    if (!image.loaded || !image.img.complete || image.img.naturalWidth <= 0) return "loading";
    if (params.RemoveBackground === true) {
        const cutout = getCutoutCanvas(imageUrl);
        if (!cutout.loaded) return "loading";
    }
    return "ready";
}
function allTexturesReadyForHide(item, character) {
    if (!character) return true;
    const textures = item?.Property?.Textures;
    if (!Array.isArray(textures)) return true;
    const blockedPlayers = getBlockedPlayers();
    const loadAllowed = isCharacterTextureLoadAllowed(character);
    for (const texture of textures.slice(0, MAX_TEXTURE_COUNT)) {
        if (!texture) continue;
        const params = resolvePoseParams(texture, character.DrawPose);
        if (!params.TextureURL || params.Visible === false) continue;
        if (!loadAllowed) return false;
        const status = getTextureStatus(texture, character.DrawPose);
        if (isTextureBlocked(texture, character, blockedPlayers)) return false;
        if (status !== "ready") return false;
    }
    return true;
}

const HIDEABLE_GROUP_SET = new Set(ALL_HIDEABLE_GROUPS);
function sanitizeHideOverrides(raw) {
    const result = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
    for (const group of HIDEABLE_GROUP_SET) {
        if (Object.hasOwn(raw, group) && typeof raw[group] === "boolean") result[group] = raw[group];
    }
    return result;
}
function isGroupHiddenByCategory(item, group, currentGroup = item?.Asset?.Group?.Name) {
    for (const cat of HIDE_CATEGORIES) {
        if (item?.Property?.[cat.key] !== true) continue;
        if (!cat.groups.includes(group)) continue;
        if (cat.key === "HideItems" && group === currentGroup) continue;
        return true;
    }
    return false;
}
function hasCategoryOverrides(item, category) {
    const overrides = item?.Property?.HideOverrides;
    if (!overrides || typeof overrides !== "object" || Array.isArray(overrides)) return false;
    const currentGroup = item.Asset?.Group?.Name;
    return category.groups.some(group =>
        !(category.key === "HideItems" && group === currentGroup) &&
        typeof overrides[group] === "boolean");
}
function isGroupHidden(item, group, currentGroup = item?.Asset?.Group?.Name) {
    const override = item?.Property?.HideOverrides?.[group];
    if (override === true) return true;
    if (override === false) return false;
    return isGroupHiddenByCategory(item, group, currentGroup);
}
function toggleGroupHidden(item, group) {
    if (!item?.Property || !HIDEABLE_GROUP_SET.has(group)) return false;
    const currentGroup = item.Asset?.Group?.Name;
    if (group === currentGroup) return false;
    const baseHidden = isGroupHiddenByCategory(item, group, currentGroup);
    const overrides = sanitizeHideOverrides(item.Property.HideOverrides);
    const hidden = isGroupHidden(item, group, currentGroup);
    if (hidden) {
        if (baseHidden) overrides[group] = false;
        else delete overrides[group];
    } else if (baseHidden) {
        delete overrides[group];
    } else {
        overrides[group] = true;
    }
    item.Property.HideOverrides = overrides;
    return !hidden;
}
function updateHideArray(item, character) {
    if (!item || !item.Property) return false;
    const hide = [];
    const currentGroup = item.Asset?.Group?.Name;
    const guardOn = item.Property.HideOnlyWhenReady !== false;
    const allowHiding = !guardOn || !character || allTexturesReadyForHide(item, character);
    if (allowHiding) {
        for (const cat of HIDE_CATEGORIES) {
            if (item.Property[cat.key] === true) {
                for (const g of cat.groups) {
                    if (cat.key === "HideItems" && g === currentGroup) continue;
                    hide.push(g);
                }
            }
        }
        const overrides = item.Property.HideOverrides;
        if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
            for (const [group, hidden] of Object.entries(overrides)) {
                if (!HIDEABLE_GROUP_SET.has(group) || group === currentGroup) continue;
                if (hidden === true) {
                    if (!hide.includes(group)) hide.push(group);
                } else if (hidden === false) {
                    const index = hide.indexOf(group);
                    if (index !== -1) hide.splice(index, 1);
                }
            }
        }
    }
    const oldHide = item.Property.Hide || [];
    const newHideStr = [...hide].sort().join(",");
    const oldHideStr = [...oldHide].sort().join(",");
    const needsRefresh = newHideStr !== oldHideStr;
    if (hide.length > 0) {
        item.Property.Hide = hide;
    } else {
        delete item.Property.Hide;
    }
    return needsRefresh;
}

const BEACON_CONTENT = "SCA-itemedit";
const MISSING_TAG = `MISSING TEXT IN "Interface.csv": ${BEACON_CONTENT}`;
function nameOf(mn, carried) {
    try {
        const chars = (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter))
            ? ChatRoomCharacter : [];
        const C = chars.find(c => c?.MemberNumber === mn)
            || (Player?.MemberNumber === mn ? Player : null);
        if (C) {
            const nn = typeof CharacterNickname === "function" ? CharacterNickname(C) : "";
            return nn || C.Nickname || C.Name || carried || `#${mn}`;
        }
    } catch (_) {}
    return `#${mn}`;
}
function buildText(kind, srcName, tgtName, isSelf) {
    if (kind === "tietie") {
        return isSelf
            ? t$2("itemEditBeacon.adjusted_their_own_tietie", [srcName])
            : t$2("itemEditBeacon.adjusted_s_tietie", [srcName, tgtName]);
    }
    if (isSelf) {
        return t$2("itemEditBeacon.edited_their_own_custom_texture", [srcName]);
    }
    return t$2("itemEditBeacon.edited_s_custom_texture", [srcName, tgtName]);
}
function sendItemEditBeacon(targetChar, kind = "texture") {
    try {
        if (typeof ServerSend !== "function") return;
        if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return;
        const srcMN = Player?.MemberNumber;
        const tgtMN = targetChar?.MemberNumber;
        if (typeof srcMN !== "number" || typeof tgtMN !== "number") return;
        const srcName = nameOf(srcMN);
        const tgtName = nameOf(tgtMN);
        const fallback = buildText(kind, srcName, tgtName, srcMN === tgtMN);
        ServerSend("ChatRoomChat", {
            Type: "Action",
            Content: BEACON_CONTENT,
            Dictionary: [
                { Tag: MISSING_TAG, Text: fallback },
                { Type: BEACON_CONTENT, Source: srcMN, Target: tgtMN, Kind: kind },
            ],
        });
    } catch (e) {
        Logger.error("[ShuangAssets] 发送编辑动作信标失败", e);
    }
}
function setupItemEditBeacon(HookManager) {
    if (!HookManager || typeof HookManager.hookFunction !== "function") return;
    if (typeof ChatRoomMessage !== "function") return;
    HookManager.hookFunction("ChatRoomMessage", 0, (args, next) => {
        try {
            const data = args[0];
            if (data?.Type === "Action" && data?.Content === BEACON_CONTENT && Array.isArray(data.Dictionary)) {
                const payload = data.Dictionary.find(d => d?.Type === BEACON_CONTENT);
                const missing = data.Dictionary.find(d => d?.Tag === MISSING_TAG);
                if (payload && missing) {
                    const srcName = nameOf(payload.Source);
                    const tgtName = nameOf(payload.Target);
                    const kind = payload.Kind === "tietie" ? "tietie" : "texture";
                    missing.Text = buildText(kind, srcName, tgtName, payload.Source === payload.Target);
                }
            }
        } catch (e) { Logger.error("[ShuangAssets] 本地化编辑动作信标失败", e); }
        return next(args);
    });
}

const TIETIE_ASSET_NAME = "自定义贴贴";
const TIETIE_GROUP = "ItemMisc";
const TIETIE_PROPERTY_KEY = "SCTGroup";
const TIETIE_MAX_MEMBERS = 20;
const TIETIE_DEFAULT_PIVOT = Object.freeze({ px: 250, py: 1000 });
const TIETIE_MSG_GROUP = "SCT_Group";
const TIETIE_MSG_SYNC = "SCT_GroupSync";
const TIETIE_MSG_LEAVE = "SCT_Leave";
const TIETIE_PANEL = Object.freeze({ x: 1120, y: 330, w: 760, h: 560 });
function clampNumber(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
}

const snapshotStore = new Map();
const lastBroadcast = new Map();
const BEACON_DEBOUNCE_MS = 3000;
const CRAFT_PROPERTY_KEYS = new Map([
    [ASSET_NAME, Object.freeze(Object.keys(DEFAULT_PROPS))],
    [TIETIE_ASSET_NAME, Object.freeze([TIETIE_PROPERTY_KEY])],
]);
function overlayCraftingProperties(item) {
    const keys = CRAFT_PROPERTY_KEYS.get(item?.Asset?.Name);
    if (!keys || typeof CraftingSelectedItem !== "object" || !CraftingSelectedItem) return false;
    const property = (CraftingSelectedItem.ItemProperty ??= {});
    for (const key of keys) {
        const value = item.Property?.[key];
        if (value !== undefined) property[key] = JSON.parse(JSON.stringify(value));
    }
    delete property.TypeRecord;
    return true;
}
function isOnCraftingPreview(item) {
    try {
        return typeof CraftingPreview !== "undefined"
            && Array.isArray(CraftingPreview?.Appearance)
            && CraftingPreview.Appearance.includes(item);
    } catch (_) {
        return false;
    }
}
function syncCraftingSlot(item) {
    if (typeof CraftingUpdateFromItem === "function") {
        try { CraftingUpdateFromItem(item); }
        catch (error) { Logger.warn("[ShuangAssets] 制作页回写失败", error); }
    }
    return overlayCraftingProperties(item);
}
function itemKeyOf(item) {
    const g = item?.Asset?.Group?.Name || "";
    const n = item?.Asset?.Name || "";
    return `${g}:${n}`;
}
function recordItemBaseline(item) {
    if (!item) return;
    snapshotStore.set(itemKeyOf(item), JSON.stringify(item.Property ?? {}));
}
function syncItemToServer(item, owner = null, { beacon = true } = {}) {
    if (typeof CurrentScreen !== "undefined" && CurrentScreen === "Crafting"
        && isOnCraftingPreview(item) && syncCraftingSlot(item)) return;
    const C = owner ?? CharacterGetCurrent();
    if (!C || typeof ChatRoomCharacterItemUpdate !== "function") return;
    const key = itemKeyOf(item);
    const snap = JSON.stringify(item.Property ?? {});
    const prev = snapshotStore.get(key);
    if (beacon && prev !== undefined && prev !== snap) {
        const now = Date.now();
        const last = lastBroadcast.get(key) || 0;
        if (now - last >= BEACON_DEBOUNCE_MS) {
            const kind = item.Asset?.Name === TIETIE_ASSET_NAME ? "tietie" : "texture";
            sendItemEditBeacon(C, kind);
            lastBroadcast.set(key, now);
        }
    }
    snapshotStore.set(key, snap);
    ChatRoomCharacterItemUpdate(C, item.Asset.Group.Name);
    if (C.IsPlayer()) {
        backupAppearance(true);
        if (typeof ChatRoomCharacterUpdate === "function") {
            ChatRoomCharacterUpdate(C);
        }
        if (typeof ServerPlayerAppearanceSync === "function") {
            ServerPlayerAppearanceSync();
        }
    }
    Logger.info(`[ShuangAssets] 已同步道具到服务器`);
}

const HANDLES = [[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
const MIN_HANDLE_EXTENT = 32;
const VIEW_MAX_AGE_MS = 250;
let svg, target, drag$2, scopedCharacter, textureDraw;
function active() {
    return state.freeTransform && state.currentEditTexture >= 0 && !state.poseSwitchMode &&
        (!state.poseEditing || (state.poseViewMode && state.tempTextureData?.PoseSettings?.[state.poseEditing]?.enabled)) &&
        typeof CharacterGetCurrent === "function" && CharacterGetCurrent() && DialogFocusItem &&
        (!DialogFocusItem.Property?.LockedBy || DialogCanUnlock(CharacterGetCurrent(), DialogFocusItem));
}
function selected(C, item, layer) {
    return active() && C === CharacterGetCurrent() && item === DialogFocusItem && layer === state.currentEditTexture;
}
function hasCurrentView() {
    return active() && state.transformView && Date.now()-state.transformView.time <= VIEW_MAX_AGE_MS;
}
function clearTextureGeometry(C, item, layer) {
    if (selected(C, item, layer)) state.transformGeometry = null;
}
function captureTextureGeometry(C, item, layer, geometry) {
    if (selected(C, item, layer)) state.transformGeometry = { ...geometry, item, layer, C };
}
function drawCapturedTexture(C, item, layer, geometry, canvas, drawX, drawY, draw) {
    captureTextureGeometry(C, item, layer, geometry);
    const previous = textureDraw;
    textureDraw = selected(C, item, layer) ? { canvas, drawX, drawY, geometry:state.transformGeometry } : null;
    try { return draw(); } finally { textureDraw = previous; }
}
function imageMatrix(source, x, y, options = {}, m = { a:1,b:0,c:0,d:1,e:0,f:0 }) {
    const [u,v,w,h] = options.SourcePos || [0,0,source.width,source.height];
    const width = options.Width ?? w, height = options.Height ?? h, zoom = options.Zoom ?? 1;
    const sx = zoom * (options.Mirror ? -1 : 1) * width / w;
    const sy = zoom * (options.Invert ? -1 : 1) * height / h;
    const tx = x + (options.Mirror ? width : 0) - u * sx;
    const ty = y + (options.Invert ? height : 0) - v * sy;
    return { a:m.a*sx, b:m.b*sx, c:m.c*sy, d:m.d*sy,
        e:m.a*tx+m.c*ty+m.e, f:m.b*tx+m.d*ty+m.f };
}
function mapPoint(m, x, y) { return { x:m.a*x+m.c*y+m.e, y:m.b*x+m.d*y+m.f }; }
function unmapPoint(m, x, y) {
    const det = m.a*m.d-m.b*m.c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-10) return null;
    return { x:(m.d*(x-m.e)-m.c*(y-m.f))/det, y:(m.a*(y-m.f)-m.b*(x-m.e))/det };
}
function geometryPoint(g, hx, hy) {
    const rad = g.rotation*Math.PI/180, dx = hx*g.width/2, dy = hy*g.height/2;
    return { x:g.centerX+dx*Math.cos(rad)-dy*Math.sin(rad), y:g.centerY+dx*Math.sin(rad)+dy*Math.cos(rad) };
}
function setupTransformCapture(hooks) {
    hooks.hookFunction("GLDraw2DCanvas", 0, (args, next) => {
        if (textureDraw && args[1] === textureDraw.canvas) {
            const dx = args[2] - textureDraw.drawX + (args[4] || 0);
            const dy = args[3] - textureDraw.drawY;
            const g = textureDraw.geometry;
            state.transformGeometry = { ...g, anchorX:g.anchorX+dx, anchorY:g.anchorY+dy,
                centerX:g.centerX+dx, centerY:g.centerY+dy };
        }
        return next(args);
    });
    hooks.hookFunction("DrawCharacter", 0, (args, next) => {
        const previous = scopedCharacter;
        scopedCharacter = active() && args[0] === CharacterGetCurrent() && args[1] < 1000 ? args[0] : null;
        try { return next(args); } finally { scopedCharacter = previous; }
    });
    hooks.hookFunction("DrawImageEx", 0, (args, next) => {
        const [source, canvas, x, y, options] = args;
        if (scopedCharacter && canvas === MainCanvas && (source === scopedCharacter.Canvas || source === scopedCharacter.CanvasBlink)) {
            state.transformView = { matrix:imageMatrix(source,x,y,options,canvas.getTransform()), time:Date.now() };
        }
        return next(args);
    });
    hooks.hookFunction("DrawProcess", 0, (args, next) => {
        const result = next(args);
        if (!hasCurrentView()) hideTransformOverlay();
        return result;
    });
}
const clamp$1 = (n, min, max) => Math.max(min, Math.min(max, n));
function transformValues(g, initial, start, point, handle) {
    const dx = point.x-start.x, dy = point.y-start.y;
    if (handle === 'move') return { OffsetX:clamp$1(Math.round(initial.OffsetX+dx),-1e4,10000), OffsetY:clamp$1(Math.round(initial.OffsetY+dy),-1e4,10000) };
    if (handle === 'rotate') {
        const a = Math.atan2(start.y-g.centerY,start.x-g.centerX), b = Math.atan2(point.y-g.centerY,point.x-g.centerX);
        const delta = Math.atan2(Math.sin(b-a),Math.cos(b-a));
        return { Rotation:Math.round(((initial.Rotation+delta*180/Math.PI+180)%360+360)%360-180) };
    }
    const [hx,hy] = HANDLES[Number(handle)], rad = g.rotation*Math.PI/180;
    const lx = dx*Math.cos(rad)+dy*Math.sin(rad), ly = -dx*Math.sin(rad)+dy*Math.cos(rad);
    let w = g.width+(hx ? 2*hx*lx : 0), h = g.height+(hy ? 2*hy*ly : 0);
    if (initial.ScaleLocked !== false) {
        const factor = hx && hy ? 1+2*(hx*lx*g.width+hy*ly*g.height)/(g.width*g.width+g.height*g.height)
            : hx ? w/g.width : h/g.height;
        const minFactor = Math.max((g.minimumWidth || MIN_HANDLE_EXTENT)/g.width, (g.minimumHeight || MIN_HANDLE_EXTENT)/g.height);
        const maxFactor = Math.min(8192/g.width,8192/g.height,20*g.sourceWidth/g.width,20*g.sourceHeight/g.height);
        const bounded = clamp$1(factor, Math.min(minFactor,maxFactor), maxFactor);
        w = g.width*bounded; h = g.height*bounded;
    }
    const minX = Math.max(1,Math.ceil((g.minimumWidth || MIN_HANDLE_EXTENT)/g.sourceWidth*100));
    const minY = Math.max(1,Math.ceil((g.minimumHeight || MIN_HANDLE_EXTENT)/g.sourceHeight*100));
    const sx = Math.round(clamp$1(w/g.sourceWidth*100,Math.min(minX,2000),Math.min(2000,819200/g.sourceWidth)));
    const sy = Math.round(clamp$1(h/g.sourceHeight*100,Math.min(minY,2000),Math.min(2000,819200/g.sourceHeight)));
    return { ScaleX:sx, ScaleY:sy,
        OffsetX:clamp$1(g.centerX-g.anchorX-Math.round(g.sourceWidth*sx/100)/2,-1e4,10000),
        OffsetY:clamp$1(g.centerY-g.anchorY-Math.round(g.sourceHeight*sy/100)/2,-1e4,10000) };
}
function eventPoint(event, matrix) {
    const canvas = MainCanvas.canvas, rect = canvas.getBoundingClientRect();
    return unmapPoint(matrix,(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height);
}
function minimumGeometry(g, matrix) {
    const rect = MainCanvas.canvas.getBoundingClientRect(), rad = g.rotation*Math.PI/180;
    const cssLength = (x,y) => Math.hypot((matrix.a*x+matrix.c*y)*rect.width/MainCanvas.canvas.width,
        (matrix.b*x+matrix.d*y)*rect.height/MainCanvas.canvas.height);
    return { ...g, minimumWidth:Math.min(8192,20*g.sourceWidth,MIN_HANDLE_EXTENT/cssLength(Math.cos(rad),Math.sin(rad))),
        minimumHeight:Math.min(8192,20*g.sourceHeight,MIN_HANDLE_EXTENT/cssLength(-Math.sin(rad),Math.cos(rad))) };
}
function startDrag(event) {
    const handle = event.target.getAttribute('data-handle');
    if (handle === null || event.button !== 0 || !active() || !target || !state.transformGeometry || !state.transformView) return;
    const g = state.transformGeometry, matrix = state.transformView.matrix, start = eventPoint(event,matrix);
    if (!start) return;
    event.preventDefault(); event.stopPropagation();
    const sized = minimumGeometry(g,matrix);
    drag$2 = { g:sized, matrix, start, handle, target, pointer:event.pointerId, pose:state.poseEditing,
        initial:{ ...g.params, ScaleLocked:target.ScaleLocked } };
    state.transformDragging = true;
    svg.setPointerCapture(event.pointerId);
}
function moveDrag(event) {
    if (!drag$2 || drag$2.pointer !== event.pointerId) return;
    if (!active() || target !== drag$2.target || drag$2.g.item !== DialogFocusItem || drag$2.pose !== state.poseEditing) { finishDrag(); return; }
    const point = eventPoint(event,drag$2.matrix);
    if (!point) return;
    Object.assign(target,transformValues(drag$2.g,drag$2.initial,drag$2.start,point,drag$2.handle));
    state._fieldsDirty = true;
    event.preventDefault(); event.stopPropagation();
}
function finishDrag() {
    const pointer = drag$2?.pointer;
    drag$2 = null;
    state.transformDragging = false;
    state._lastTextureRefresh = 0;
    if (pointer !== undefined && svg?.hasPointerCapture(pointer)) svg.releasePointerCapture(pointer);
}
function hideTransformOverlay() {
    finishDrag();
    if (svg) svg.style.display = 'none';
}
function createOverlay() {
    svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.id = 'sca-free-transform';
    svg.style.cssText = 'position:fixed;z-index:999;pointer-events:none;touch-action:none;user-select:none;overflow:hidden';
    svg.innerHTML = '<defs><clipPath id="sca-transform-clip"><rect /></clipPath></defs><g clip-path="url(#sca-transform-clip)">' +
        '<polygon data-handle="move" fill="rgba(150,60,255,.03)" stroke="#b360ff" stroke-width="2" style="pointer-events:auto;cursor:move"/>' +
        '<line stroke="#b360ff" stroke-width="2"/>' +
        '<circle data-handle="rotate" r="9" fill="#b360ff" stroke="white" style="pointer-events:auto;cursor:grab"/>' +
        HANDLES.map((_,i)=>`<rect data-handle="${i}" width="12" height="12" fill="#b360ff" stroke="white" style="pointer-events:auto;cursor:crosshair"/>`).join('')+'</g>';
    svg.addEventListener('pointerdown',startDrag);
    svg.addEventListener('pointermove',moveDrag);
    svg.addEventListener('pointerup',event=>{ moveDrag(event); finishDrag(); event.stopPropagation(); });
    for (const name of ['pointercancel','lostpointercapture']) svg.addEventListener(name,finishDrag);
    for (const name of ['mousedown','mouseup','click','touchstart','touchend']) svg.addEventListener(name,event=>event.stopPropagation());
    window.addEventListener('blur',hideTransformOverlay);
    document.body.appendChild(svg);
}
function attributes(node, values) { for (const [key,value] of Object.entries(values)) node.setAttribute(key,String(value)); }
function updateTransformOverlay(editTarget) {
    target = editTarget;
    const g = state.transformGeometry, view = state.transformView;
    if (!hasCurrentView() || !g || g.item !== DialogFocusItem || g.layer !== state.currentEditTexture) { hideTransformOverlay(); return; }
    const sized = minimumGeometry(g,view.matrix);
    if (g.width < sized.minimumWidth-1 || g.height < sized.minimumHeight-1) {
        const recover = { ...sized, width:Math.max(g.width,1), height:Math.max(g.height,1) };
        Object.assign(target,transformValues(recover,{...g.params,ScaleLocked:target.ScaleLocked},{x:0,y:0},{x:0,y:0},'4'));
        state._fieldsDirty = true;
        hideTransformOverlay();
        return;
    }
    if (!svg) createOverlay();
    const canvas = MainCanvas.canvas, rect = canvas.getBoundingClientRect(), m = view.matrix;
    Object.assign(svg.style,{display:'block',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
    attributes(svg,{preserveAspectRatio:"none",viewBox:`0 0 ${canvas.width} ${canvas.height}`});
    attributes(svg.querySelector('clipPath rect'),{width:canvas.width/2,height:canvas.height});
    const points = HANDLES.map(([hx,hy])=>{ const p=geometryPoint(g,hx,hy); return mapPoint(m,p.x,p.y); });
    const center = mapPoint(m,g.centerX,g.centerY), top = points[1];
    const distance = Math.hypot(top.x-center.x,top.y-center.y) || 1;
    const rotate = {x:top.x+32*(top.x-center.x)/distance,y:top.y+32*(top.y-center.y)/distance};
    attributes(svg.querySelector('polygon'),{points:[0,2,4,6].map(i=>`${points[i].x},${points[i].y}`).join(' ')});
    attributes(svg.querySelector('line'),{x1:top.x,y1:top.y,x2:rotate.x,y2:rotate.y});
    attributes(svg.querySelector('circle'),{cx:rotate.x,cy:rotate.y});
    svg.querySelectorAll('rect[data-handle]').forEach((node,i)=>attributes(node,{x:points[i].x-6,y:points[i].y-6}));
}

function getEditTarget() {
    if (state.poseEditing && state.tempTextureData?.PoseSettings?.[state.poseEditing]) {
        return state.tempTextureData.PoseSettings[state.poseEditing];
    }
    return state.tempTextureData;
}
function refreshEditInputs() {
    if (!getEditTarget()) return;
    state._fieldsDirty = true;
}
function inheritGlobalFields() {
    const g = state.tempTextureData;
    return {
        enabled: false,
        TextureURL: g?.TextureURL || "",
        OffsetX: g?.OffsetX ?? 1,
        OffsetY: g?.OffsetY ?? 1,
        ScaleX: g?.ScaleX ?? 100,
        ScaleY: g?.ScaleY ?? 100,
        ScaleLocked: g?.ScaleLocked !== false,
        Rotation: g?.Rotation ?? 0,
        Opacity: g?.Opacity ?? 100,
        MirrorH: g?.MirrorH === true,
        MirrorV: g?.MirrorV === true,
        RemoveBackground: g?.RemoveBackground === true
    };
}
function clearPreviewPose() {
    const C = CharacterGetCurrent();
    if (!C) return;
    state.previewPoseMapping = null;
    CharacterLoadCanvas(C);
}
function derivePoseEditing(poseKey) {
    if (!state.poseViewMode) {
        state.poseEditing = null;
        return;
    }
    const ps = state.tempTextureData?.PoseSettings?.[poseKey];
    state.poseEditing = (ps && ps.enabled === true) ? poseKey : null;
}
function switchPose(newPoseKey) {
    if (!newPoseKey) {
        state.poseEditing = null;
        refreshEditInputs();
        return;
    }
    if (state.poseViewMode) {
        const parts = newPoseKey.split("+");
        const poseName = parts[0] || newPoseKey;
        setPreviewPose(poseName);
    }
    derivePoseEditing(newPoseKey);
    refreshEditInputs();
}
function drawPoseBar() {
    const C = CharacterGetCurrent();
    const poseKey = getPoseKey(C?.DrawPose);
    if (poseKey) {
        DrawText(t$2("editPanel.view"), POSE_EDIT_TOGGLE_X + POSE_EDIT_TOGGLE_W / 2, POSE_BAR_Y - 28, "White", "Black");
        DrawButton(POSE_EDIT_TOGGLE_X, POSE_BUTTON_Y,
            POSE_EDIT_TOGGLE_W, POSE_TOGGLE_H,
            state.poseViewMode ? t$2("editPanel.pose_view") : t$2("editPanel.global_view"),
            state.poseViewMode ? "#4CAF50" : "White", null,
            t$2("editPanel.switch_view_global_or_current_pose"), false);
        DrawText(t$2("editPanel.active"), POSE_ACTIVE_TOGGLE_X + POSE_ACTIVE_TOGGLE_W / 2, POSE_BAR_Y - 28, "White", "Black");
        const ps = state.tempTextureData?.PoseSettings?.[poseKey];
        const isActive = ps?.enabled === true;
        DrawButton(POSE_ACTIVE_TOGGLE_X, POSE_BUTTON_Y,
            POSE_ACTIVE_TOGGLE_W, POSE_TOGGLE_H,
            isActive ? t$2("editPanel.unique") : t$2("editPanel.global"),
            isActive ? "#4CAF50" : "White", null,
            t$2("editPanel.switch_config_source_for_current_pose"), false);
    }
    DrawButton(POSE_SWITCH_X, POSE_BUTTON_Y,
        POSE_SWITCH_W, POSE_TOGGLE_H,
        t$2("editPanel.batch"), "White", null,
        t$2("editPanel.open_pose_selection_page_for_batch_configuration"), false);
}
function handlePoseBarClick() {
    const C = CharacterGetCurrent();
    const poseKey = getPoseKey(C?.DrawPose);
    if (MouseIn(POSE_SWITCH_X, POSE_BUTTON_Y,
            POSE_SWITCH_W, POSE_TOGGLE_H)) {
        state.poseSwitchMode = "select";
        return true;
    }
    if (poseKey) {
        if (MouseIn(POSE_EDIT_TOGGLE_X, POSE_BUTTON_Y,
                POSE_EDIT_TOGGLE_W, POSE_TOGGLE_H)) {
            state.poseViewMode = !state.poseViewMode;
            if (state.poseViewMode) {
                const parts = poseKey.split("+");
                setPreviewPose(parts[0] || poseKey);
                derivePoseEditing(poseKey);
            } else {
                clearPreviewPose();
                state.poseEditing = null;
            }
            refreshEditInputs();
            return true;
        }
        if (MouseIn(POSE_ACTIVE_TOGGLE_X, POSE_BUTTON_Y,
                POSE_ACTIVE_TOGGLE_W, POSE_TOGGLE_H)) {
            if (!state.tempTextureData) return true;
            if (!state.tempTextureData.PoseSettings) {
                state.tempTextureData.PoseSettings = {};
            }
            let ps = state.tempTextureData.PoseSettings[poseKey];
            if (!ps) {
                ps = inheritGlobalFields();
                ps.enabled = true;
                state.tempTextureData.PoseSettings[poseKey] = ps;
            } else {
                ps.enabled = !(ps.enabled === true);
            }
            if (state.poseViewMode) {
                derivePoseEditing(poseKey);
            }
            state._fieldsDirty = true;
            return true;
        }
    }
    return false;
}
function drawPoseSwitchPage() {
    const C = CharacterGetCurrent();
    if (!C) return;
    DrawText(t$2("editPanel.switch_pose"), 1500, 360, "White", "Gray");
    DrawText(t$2("editPanel.select_poses_for_batch_configuration"),
        1505, 405, "Yellow", "Black");
    let rowY = POSE_PAGE_START_Y;
    for (const [catKey, cat] of Object.entries(POSE_CATEGORIES)) {
        const categoryFirstRowY = rowY;
        DrawText(L$1(cat.label, cat.labelEn), POSE_PAGE_LABEL_X,
            categoryFirstRowY + POSE_PAGE_LABEL_Y_OFFSET, "White", "Gray");
        for (let i = 0; i < cat.poses.length; i++) {
            const poseName = cat.poses[i];
            const col = i % POSE_PAGE_COLS;
            const row = Math.floor(i / POSE_PAGE_COLS);
            const btnX = POSE_PAGE_START_X + col * (POSE_PAGE_BTN_W + POSE_PAGE_BTN_GAP);
            const btnY = categoryFirstRowY + row * POSE_PAGE_ROW_STEP;
            const isSelected = state.poseSelectedList.includes(poseName);
            const label = POSE_LABELS[poseName];
            const btnText = label ? L$1(label.cn, label.en) : poseName;
            const bgColor = isSelected ? "#FF9800" : "White";
            DrawButton(btnX, btnY, POSE_PAGE_BTN_W, POSE_PAGE_BTN_H,
                btnText, bgColor, null, null, false);
        }
        const rowCount = Math.ceil(cat.poses.length / POSE_PAGE_COLS);
        rowY = categoryFirstRowY + rowCount * POSE_PAGE_ROW_STEP + POSE_PAGE_CATEGORY_GAP;
    }
    const upperPoses = POSE_CATEGORIES.BodyUpper.poses;
    const lowerPoses = POSE_CATEGORIES.BodyLower.poses;
    const hasUpper = state.poseSelectedList.some(p => upperPoses.includes(p));
    const hasLower = state.poseSelectedList.some(p => lowerPoses.includes(p));
    const hasFull = state.poseSelectedList.some(p => POSE_CATEGORIES.BodyFull.poses.includes(p));
    const canEnter = (hasUpper && hasLower) || hasFull;
    DrawButton(POSE_SPECIAL_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_SPECIAL_BTN_W, POSE_PAGE_BTN_H,
        t$2("editPanel.edit_selected"), canEnter ? "White" : "Gray", null,
        t$2("editPanel.set_unified_config_for_selected_pose_combinations_requires_both_u"), false);
    DrawButton(POSE_CONFIRM_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_CONFIRM_BTN_W, POSE_PAGE_BTN_H,
        t$2("editPanel.confirm"), "White", null,
        t$2("editPanel.back_to_edit_panel"), false);
}
function handlePoseSwitchClick() {
    const C = CharacterGetCurrent();
    if (!C) return false;
    if (MouseIn(POSE_SPECIAL_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_SPECIAL_BTN_W, POSE_PAGE_BTN_H)) {
        const upperPoses = POSE_CATEGORIES.BodyUpper.poses;
        const lowerPoses = POSE_CATEGORIES.BodyLower.poses;
        const hasUpper = state.poseSelectedList.some(p => upperPoses.includes(p));
        const hasLower = state.poseSelectedList.some(p => lowerPoses.includes(p));
        const hasFull = state.poseSelectedList.some(p => POSE_CATEGORIES.BodyFull.poses.includes(p));
        if ((hasUpper && hasLower) || hasFull) {
            enterSpecialConfig();
        } else {
            showStatus(
                t$2("editPanel.need_to_select_both_upper_and_lower_poses"),
                "#FF6B6B", 3000
            );
        }
        return true;
    }
    if (MouseIn(POSE_CONFIRM_BTN_X, POSE_PAGE_BOTTOM_Y, POSE_CONFIRM_BTN_W, POSE_PAGE_BTN_H)) {
        state.poseSwitchMode = false;
        state.poseSelectedList = [];
        return true;
    }
    let rowY = POSE_PAGE_START_Y;
    for (const [catKey, cat] of Object.entries(POSE_CATEGORIES)) {
        const categoryFirstRowY = rowY;
        for (let i = 0; i < cat.poses.length; i++) {
            const poseName = cat.poses[i];
            const col = i % POSE_PAGE_COLS;
            const row = Math.floor(i / POSE_PAGE_COLS);
            const btnX = POSE_PAGE_START_X + col * (POSE_PAGE_BTN_W + POSE_PAGE_BTN_GAP);
            const btnY = categoryFirstRowY + row * POSE_PAGE_ROW_STEP;
            if (MouseIn(btnX, btnY, POSE_PAGE_BTN_W, POSE_PAGE_BTN_H)) {
                const idx = state.poseSelectedList.indexOf(poseName);
                if (idx >= 0) {
                    state.poseSelectedList.splice(idx, 1);
                } else {
                    state.poseSelectedList.push(poseName);
                }
                return true;
            }
        }
        const rowCount = Math.ceil(cat.poses.length / POSE_PAGE_COLS);
        rowY = categoryFirstRowY + rowCount * POSE_PAGE_ROW_STEP + POSE_PAGE_CATEGORY_GAP;
    }
    return false;
}
function enterSpecialConfig() {
    const upperPoses = POSE_CATEGORIES.BodyUpper.poses;
    const lowerPoses = POSE_CATEGORIES.BodyLower.poses;
    const fullPoses = POSE_CATEGORIES.BodyFull.poses;
    const selectedUpper = state.poseSelectedList.filter(p => upperPoses.includes(p));
    const selectedLower = state.poseSelectedList.filter(p => lowerPoses.includes(p));
    const selectedFull = state.poseSelectedList.filter(p => fullPoses.includes(p));
    const combos = [];
    for (const up of selectedUpper) {
        for (const lo of selectedLower) {
            combos.push(`${up}+${lo}`);
        }
    }
    for (const fp of selectedFull) {
        combos.push(fp);
    }
    state.poseComboList = combos;
    state.poseComboIndex = 0;
    state.poseSwitchMode = "special";
    if (!state.tempTextureData.PoseSettings) {
        state.tempTextureData.PoseSettings = {};
    }
    for (const comboKey of combos) {
        if (!state.tempTextureData.PoseSettings[comboKey]) {
            const cfg = inheritGlobalFields();
            cfg.enabled = true;
            state.tempTextureData.PoseSettings[comboKey] = cfg;
        } else {
            state.tempTextureData.PoseSettings[comboKey].enabled = true;
        }
    }
    state.poseEditing = combos[0];
    setPreviewPoseCombo(combos[0]);
    createComboDropdown();
    refreshEditInputs();
}
function setPreviewPoseCombo(poseKey) {
    const poseNames = poseKey.split("+");
    for (const name of poseNames) {
        setPreviewPose(name);
    }
}
function createComboDropdown() {
    let sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (!sel) {
        sel = document.createElement("select");
        sel.id = POSE_COMBO_DROPDOWN_ID;
        sel.style.position = "fixed";
        sel.style.zIndex = "100";
        sel.style.fontSize = "14px";
        sel.addEventListener("change", () => {
            const idx = parseInt(sel.value, 10);
            if (Number.isFinite(idx) && idx >= 0 && idx < state.poseComboList.length) {
                state.poseComboIndex = idx;
                state.poseEditing = state.poseComboList[idx];
                setPreviewPoseCombo(state.poseEditing);
                refreshEditInputs();
            }
        });
        document.body.appendChild(sel);
    }
    sel.innerHTML = "";
    for (let i = 0; i < state.poseComboList.length; i++) {
        const comboKey = state.poseComboList[i];
        const labels = comboKey.split("+").map(p => {
            const label = POSE_LABELS[p];
            return label ? L$1(label.cn, label.en) : p;
        });
        const opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = `(${i + 1}/${state.poseComboList.length}) ${labels.join(" + ")}`;
        sel.appendChild(opt);
    }
    sel.value = String(state.poseComboIndex);
    positionComboDropdown();
}
function positionComboDropdown() {
    const sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (!sel) return;
    sel.value = String(state.poseComboIndex);
    const canvas = MainCanvas?.canvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / (MainCanvas?.width || 2000);
    const scaleY = rect.height / (MainCanvas?.height || 1000);
    sel.style.left = `${rect.left + POSE_COMBO_DROPDOWN_X * scaleX}px`;
    sel.style.top = `${rect.top + POSE_COMBO_DROPDOWN_Y * scaleY}px`;
    sel.style.width = `${POSE_COMBO_DROPDOWN_W * scaleX}px`;
    sel.style.height = `${POSE_COMBO_DROPDOWN_H * scaleY}px`;
    sel.style.display = state.poseSwitchMode === "special" ? "block" : "none";
}
function removeComboDropdown() {
    const sel = document.getElementById(POSE_COMBO_DROPDOWN_ID);
    if (sel) sel.remove();
}
function drawComboSelector() {
    DrawButton(POSE_COMBO_LEFT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
        POSE_COMBO_BTN_W, POSE_TOGGLE_H,
        "\u25C0", "White", null, t$2("editPanel.previous_combo"), false);
    DrawButton(POSE_COMBO_RIGHT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
        POSE_COMBO_BTN_W, POSE_TOGGLE_H,
        "\u25B6", "White", null, t$2("editPanel.next_combo"), false);
    positionComboDropdown();
    DrawButton(POSE_COMBO_SAVE_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
        POSE_CONFIRM_BTN_W, POSE_TOGGLE_H,
        t$2("editPanel.save_back"), "White", null,
        t$2("editPanel.save_config_and_return_to_pose_selection"), false);
}
function handlePoseSpecialConfigClick(item, textureIndex, data) {
    if (MouseIn(POSE_COMBO_LEFT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_BTN_W, POSE_TOGGLE_H)) {
        state.poseComboIndex = (state.poseComboIndex - 1 + state.poseComboList.length) % state.poseComboList.length;
        state.poseEditing = state.poseComboList[state.poseComboIndex];
        setPreviewPoseCombo(state.poseEditing);
        refreshEditInputs();
        return true;
    }
    if (MouseIn(POSE_COMBO_RIGHT_X, POSE_COMBO_NAME_Y - POSE_TOGGLE_H / 2,
            POSE_COMBO_BTN_W, POSE_TOGGLE_H)) {
        state.poseComboIndex = (state.poseComboIndex + 1) % state.poseComboList.length;
        state.poseEditing = state.poseComboList[state.poseComboIndex];
        setPreviewPoseCombo(state.poseEditing);
        refreshEditInputs();
        return true;
    }
    if (MouseIn(POSE_COMBO_SAVE_X, POSE_COMBO_SAVE_Y - POSE_TOGGLE_H / 2,
            POSE_CONFIRM_BTN_W, POSE_TOGGLE_H)) {
        for (const comboKey of state.poseComboList) {
            if (state.tempTextureData?.PoseSettings?.[comboKey]) {
                state.tempTextureData.PoseSettings[comboKey].enabled = true;
            }
        }
        removeComboDropdown();
        state.poseSwitchMode = "select";
        state.poseEditing = null;
        refreshEditInputs();
        return true;
    }
    return false;
}
function setupStepperListeners() {
    if (state._stepperListenerReady) return;
    state._stepperListenerReady = true;
    const begin = () => {
        state._pointerDown = true;
        updateDragMove();
        updateScaleDrag();
        tryStartBarDrag();
    };
    const finish = event => {
        if (event.type !== "blur") {
            updateDragMove();
            updateScaleDrag();
        }
        state._pointerDown = false;
        state.dragMove = null;
        state.scaleDrag = null;
        state.dragActive = false;
        stepperPress.fieldId = null;
        state._lastTextureRefresh = 0;
        if (event.type === "blur") barDrag.fieldId = null;
    };
    document.addEventListener("mousedown", begin);
    document.addEventListener("touchstart", begin, { passive: true });
    for (const type of ["mouseup", "touchend", "touchcancel"]) document.addEventListener(type, finish);
    window.addEventListener("blur", finish);
}
function tryStartBarDrag() {
    if (state.currentEditTexture < 0 || state.poseSwitchMode === "select") return;
    for (const field of BAR_FIELDS) {
        const barTop = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
        if (MouseIn(BAR_TRACK_X - BAR_HANDLE_SIZE / 2, barTop, BAR_TRACK_W + BAR_HANDLE_SIZE, BAR_HANDLE_SIZE)) {
            setFieldValue(field, barValueFromMouseX(field, MouseX));
            barDrag.fieldId = field.id;
            return;
        }
    }
}
function getFieldValue(field) {
    if (field.prop === null) return state.tempPriority;
    const target = getEditTarget();
    const v = target ? target[field.prop] : undefined;
    return typeof v === "number" && !isNaN(v) ? v : field.def;
}
function setFieldValue(field, value) {
    if (isNaN(value)) value = field.def;
    if (field.min !== null) value = Math.max(field.min, value);
    if (field.max !== null) value = Math.min(field.max, value);
    if (field.prop === null) {
        if (state.tempPriority !== value) {
            state.tempPriority = value;
            state._fieldsDirty = true;
        }
    } else {
        const target = getEditTarget();
        if (target) {
            if (target[field.prop] !== value) {
                target[field.prop] = value;
                state._fieldsDirty = true;
            }
            if (target.ScaleLocked !== false) {
                if (field.prop === "ScaleX" && target.ScaleY !== value) {
                    target.ScaleY = value;
                    state._fieldsDirty = true;
                } else if (field.prop === "ScaleY" && target.ScaleX !== value) {
                    target.ScaleX = value;
                    state._fieldsDirty = true;
                }
            }
        }
    }
}
function applyStepperChange(field, delta) {
    setFieldValue(field, getFieldValue(field) + delta);
}
function createEditPanelDomInputs() {
    if (state._editInputsReady) return;
    state._editInputsReady = true;
    const urlInput = ElementCreateInput(FIELD_URL, "text", "", "https://");
    urlInput.addEventListener("input", () => {
        const target = getEditTarget();
        if (!target) return;
        target.TextureURL = urlInput.value.trim();
        state._fieldsDirty = true;
    });
    for (const field of [...STEPPER_FIELDS, ...BAR_FIELDS]) {
        const input = ElementCreateInput(field.id, "number", String(field.def), "");
        if (field.min !== null) input.min = String(field.min);
        if (field.max !== null) input.max = String(field.max);
        input.step = "1";
        hideNumberInputSpinner(input);
        input.addEventListener("input", () => {
            const parsed = parseInt(input.value, 10);
            if (!Number.isFinite(parsed)) return;
            setFieldValue(field, parsed);
        });
        input.addEventListener("change", () => {
            input.value = String(getFieldValue(field));
        });
    }
}
function positionEditPanelInputs() {
    const showing = state.currentEditTexture >= 0 && state.poseSwitchMode !== "select";
    const urlInput = document.getElementById(FIELD_URL);
    if (urlInput) {
        if (showing) {
            ElementPosition(FIELD_URL, URL_BOX_X + URL_BOX_W / 2, URL_BOX_Y + URL_BOX_H / 2, URL_BOX_W, URL_BOX_H);
            if (document.activeElement !== urlInput) {
                const val = getEditTarget()?.TextureURL || "";
                if (urlInput.value !== val) urlInput.value = val;
            }
        } else {
            ElementPosition(FIELD_URL, -999, -999, 0, 0);
        }
    }
    for (const field of [...STEPPER_FIELDS, ...BAR_FIELDS]) {
        const input = document.getElementById(field.id);
        if (!input) continue;
        if (showing) {
            ElementPosition(field.id, STEPPER_INPUT_X + STEPPER_INPUT_W / 2, field.y + STEPPER_INPUT_H / 2,
                STEPPER_INPUT_W, STEPPER_INPUT_H);
            if (document.activeElement !== input) {
                const val = String(getFieldValue(field));
                if (input.value !== val) input.value = val;
            }
        } else {
            ElementPosition(field.id, -999, -999, 0, 0);
        }
    }
    positionComboDropdown();
}
function removeEditPanelInputs() {
    if (!state._editInputsReady) return;
    state._editInputsReady = false;
    const ids = [FIELD_URL, ...STEPPER_FIELDS.map(f => f.id), ...BAR_FIELDS.map(f => f.id)];
    for (const id of ids) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }
    removeComboDropdown();
}
function drawBarField(field) {
    const value = getFieldValue(field);
    const ratio = (value - field.min) / (field.max - field.min);
    const trackY = field.y + STEPPER_INPUT_H / 2 - BAR_TRACK_H / 2;
    MainCanvas.fillStyle = "#999999";
    MainCanvas.fillRect(BAR_TRACK_X, trackY, BAR_TRACK_W, BAR_TRACK_H);
    if (field.min < 0 && field.max > 0) {
        const zeroRatio = (0 - field.min) / (field.max - field.min);
        const zeroX = BAR_TRACK_X + zeroRatio * BAR_TRACK_W;
        MainCanvas.fillStyle = "#000000";
        MainCanvas.fillRect(zeroX - 1, trackY - 4, 2, BAR_TRACK_H + 8);
    }
    const handleX = BAR_TRACK_X + ratio * BAR_TRACK_W - BAR_HANDLE_SIZE / 2;
    const handleY = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
    DrawImageResize(new URL("../SCA_slider.png", import.meta.url).href, handleX, handleY, BAR_HANDLE_SIZE, BAR_HANDLE_SIZE);
}
function barValueFromMouseX(field, mouseX) {
    const ratio = Math.max(0, Math.min(1, (mouseX - BAR_TRACK_X) / BAR_TRACK_W));
    return Math.round(field.min + ratio * (field.max - field.min));
}
function handleBarFieldClick(field) {
    const barTop = field.y + STEPPER_INPUT_H / 2 - BAR_HANDLE_SIZE / 2;
    if (MouseIn(BAR_TRACK_X - BAR_HANDLE_SIZE / 2, barTop, BAR_TRACK_W + BAR_HANDLE_SIZE, BAR_HANDLE_SIZE)) {
        setFieldValue(field, barValueFromMouseX(field, MouseX));
        barDrag.fieldId = field.id;
        return true;
    }
    return false;
}
function updateBarDrag() {
    if (!barDrag.fieldId) return;
    if (!state._pointerDown) {
        barDrag.fieldId = null;
        return;
    }
    const field = BAR_FIELDS.find(f => f.id === barDrag.fieldId);
    if (!field) {
        barDrag.fieldId = null;
        return;
    }
    setFieldValue(field, barValueFromMouseX(field, MouseX));
}
function drawAspectLockButton() {
    const target = getEditTarget();
    const locked = target?.ScaleLocked !== false;
    DrawButton(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H,
        t$2("editPanel.lock"), locked ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H)) {
        const hintX = 1820;
        const hintY = ASPECT_LOCK_BTN_Y + ASPECT_LOCK_BTN_H / 2;
        const lines = [t$2("editPanel.help_line_4"), t$2("editPanel.help_line_5")];
        for (let i = 0; i < lines.length; i++) {
            DrawText(lines[i], hintX, hintY - 15 + i * 30, "Yellow", "Black");
        }
    }
}
function handleAspectLockButtonClick() {
    if (!MouseIn(ASPECT_LOCK_BTN_X, ASPECT_LOCK_BTN_Y, ASPECT_LOCK_BTN_W, ASPECT_LOCK_BTN_H)) return false;
    const target = getEditTarget();
    if (!target) return true;
    const newLocked = !(target.ScaleLocked !== false);
    target.ScaleLocked = newLocked;
    if (newLocked && target.ScaleX !== target.ScaleY) {
        target.ScaleY = target.ScaleX;
        state._fieldsDirty = true;
    }
    return true;
}
function drawMirrorRow$1() {
    DrawText(t$2("editPanel.mirror"), 1100, MIRROR_ROW_LABEL_Y, "White", "Gray");
    const target = getEditTarget();
    const mirrorH = target?.MirrorH === true;
    const mirrorV = target?.MirrorV === true;
    DrawButton(MIRROR_H_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H,
        t$2("editPanel.h_flip"), mirrorH ? "#4CAF50" : "White", null,
        t$2("editPanel.flip_the_image_horizontally"), false);
    DrawButton(MIRROR_V_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H,
        t$2("editPanel.v_flip"), mirrorV ? "#4CAF50" : "White", null,
        t$2("editPanel.flip_the_image_vertically"), false);
}
function drawRemoveBackgroundButton() {
    const enabled = getEditTarget()?.RemoveBackground === true;
    DrawButton(1435, 560, 170, 40, t$2("editPanel.remove_background"),
        enabled ? "#4CAF50" : "White", null, t$2("editPanel.remove_background_help"), false);
}
function handleRemoveBackgroundClick() {
    if (!MouseIn(1435, 560, 170, 40)) return false;
    const target = getEditTarget();
    if (!target) return true;
    target.RemoveBackground = target.RemoveBackground !== true;
    state._fieldsDirty = true;
    if (target.RemoveBackground && target.TextureURL) {
        const animation = getAnimatedImage(resolveTextureImageUrl(target.TextureURL), undefined, true);
        if (animation.loaded && animation.isAnimated) {
            showStatus(t$2("editPanel.remove_background_animated_unsupported"), "#FF9800");
        }
    }
    return true;
}
function handleMirrorRowClick() {
    const target = getEditTarget();
    if (!target) return false;
    if (MouseIn(MIRROR_H_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H)) {
        target.MirrorH = !(target.MirrorH === true);
        state._fieldsDirty = true;
        return true;
    }
    if (MouseIn(MIRROR_V_BTN_X, MIRROR_ROW_Y, MIRROR_BTN_W, MIRROR_BTN_H)) {
        target.MirrorV = !(target.MirrorV === true);
        state._fieldsDirty = true;
        return true;
    }
    return false;
}
function drawMoveButton() {
    DrawButton(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H,
        t$2("editPanel.move"), state.isDragMode ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H)) {
        const hintX = 1770;
        const hintY = MOVE_BTN_Y + MOVE_BTN_H / 2;
        const lines = [t$2("editPanel.help_line_6"), t$2("editPanel.help_line_7"), t$2("editPanel.help_line_8"), t$2("editPanel.help_line_9")];
        for (let i = 0; i < lines.length; i++) {
            DrawText(lines[i], hintX, hintY - 22 + i * 30, "Yellow", "Black");
        }
    }
}
function handleMoveButtonClick() {
    if (!MouseIn(MOVE_BTN_X, MOVE_BTN_Y, MOVE_BTN_W, MOVE_BTN_H)) return false;
    state.freeTransform = false;
    hideTransformOverlay();
    state.isDragMode = !state.isDragMode;
    if (state.isDragMode) state.isScaleDragMode = false;
    state.scaleDrag = null;
    state.dragActive = false;
    state.dragMove = null;
    return true;
}
function drawScaleDragButton() {
    DrawButton(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H,
        t$2("editPanel.drag"), state.isScaleDragMode ? "#4CAF50" : "White", null, null, false);
    if (MouseIn(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H)) {
        const lines = [t$2("editPanel.help_line_1"), t$2("editPanel.help_line_2"), t$2("editPanel.help_line_3")];
        lines.forEach((line, i) => DrawText(line, 1820, SCALE_DRAG_BTN_Y - 2 + i * 30, "Yellow", "Black"));
    }
}
function handleScaleDragButtonClick() {
    if (!MouseIn(SCALE_DRAG_BTN_X, SCALE_DRAG_BTN_Y, SCALE_DRAG_BTN_W, SCALE_DRAG_BTN_H)) return false;
    state.freeTransform = false;
    hideTransformOverlay();
    state.isScaleDragMode = !state.isScaleDragMode;
    state.scaleDrag = null;
    if (state.isScaleDragMode) {
        state.isDragMode = false;
        state.dragActive = false;
        state.dragMove = null;
    }
    return true;
}
function canDragPreview(target, item) {
    return state._pointerDown && target && item && state.poseSwitchMode !== "select" &&
        MouseX >= 0 && MouseX <= 1000 && MouseY >= 0 && MouseY <= 1000 &&
        (!item.Property?.LockedBy || DialogCanUnlock(CharacterGetCurrent(), item));
}
function updateScaleDrag() {
    const target = getEditTarget(), item = DialogFocusItem;
    if (!state.isScaleDragMode || !canDragPreview(target, item)) {
        state.scaleDrag = null;
        return;
    }
    const drag = state.scaleDrag;
    if (!drag) {
        state.scaleDrag = { target, item, x: MouseX, y: MouseY,
            sx: Number.isFinite(Number(target.ScaleX)) ? Number(target.ScaleX) : 100,
            sy: Number.isFinite(Number(target.ScaleY)) ? Number(target.ScaleY) : 100 };
        return;
    }
    if (drag.target !== target || drag.item !== item) { state.scaleDrag = null; return; }
    const dx = (MouseX - drag.x) * SCALE_DRAG_SENSITIVITY;
    const dy = (MouseY - drag.y) * SCALE_DRAG_SENSITIVITY;
    const x = Math.max(0, Math.min(2000, Math.round(drag.sx + dx)));
    const y = target.ScaleLocked !== false ? x : Math.max(0, Math.min(2000, Math.round(drag.sy + dy)));
    if (target.ScaleX !== x || target.ScaleY !== y) {
        target.ScaleX = x; target.ScaleY = y;
        state._fieldsDirty = true;
    }
}
function updateDragMove() {
    const target = getEditTarget(), item = DialogFocusItem;
    if (!state.isDragMode || !canDragPreview(target, item)) {
        state.dragActive = false;
        state.dragMove = null;
        return;
    }
    const drag = state.dragMove;
    if (!drag) {
        state.dragMove = { target, item, x: MouseX, y: MouseY, offsetX: Number(target.OffsetX) || 0, offsetY: Number(target.OffsetY) || 0 };
        state.dragActive = true;
        return;
    }
    if (drag.target !== target || drag.item !== item) {
        state.dragMove = null;
        state.scaleDrag = null;
        state.dragActive = false;
        return;
    }
    const x = Math.max(-1e4, Math.min(10000, Math.round(drag.offsetX + MouseX - drag.x)));
    const y = Math.max(-1e4, Math.min(10000, Math.round(drag.offsetY + MouseY - drag.y)));
    if (target.OffsetX !== x || target.OffsetY !== y) {
        target.OffsetX = x;
        target.OffsetY = y;
        state._fieldsDirty = true;
    }
}
function updateSteppers() {
    if (!state._pointerDown) {
        stepperPress.fieldId = null;
        return;
    }
    let activeField = null;
    let activeDirection = 0;
    for (const field of [...STEPPER_FIELDS, ...BAR_FIELDS]) {
        if (MouseIn(STEPPER_MINUS_X, field.y, STEPPER_BTN_W, STEPPER_BTN_H)) {
            activeField = field;
            activeDirection = -1;
            break;
        }
        if (MouseIn(STEPPER_PLUS_X, field.y, STEPPER_BTN_W, STEPPER_BTN_H)) {
            activeField = field;
            activeDirection = 1;
            break;
        }
    }
    if (!activeField) {
        stepperPress.fieldId = null;
        return;
    }
    const now = Date.now();
    if (stepperPress.fieldId !== activeField.id || stepperPress.direction !== activeDirection) {
        stepperPress.fieldId = activeField.id;
        stepperPress.direction = activeDirection;
        stepperPress.startTime = now;
        stepperPress.lastUpdate = now;
        applyStepperChange(activeField, activeDirection);
        return;
    }
    const elapsed = now - stepperPress.startTime;
    const interval = Math.max(40, 150 - elapsed * 0.035);
    const stepMultiplier = Math.min(50, 1 + Math.floor(elapsed / 300));
    if (now - stepperPress.lastUpdate >= interval) {
        applyStepperChange(activeField, activeDirection * stepMultiplier);
        stepperPress.lastUpdate = now;
    }
}
function drawStepperButton(x, y, icon) {
    DrawButton(x, y, STEPPER_BTN_W, STEPPER_BTN_H, "", "White", null, null);
    DrawImageResize(icon, x + 2, y + 2, STEPPER_BTN_W - 4, STEPPER_BTN_H - 4);
}
const POSE_HOOK_NAME = "SCA_PosePreview";
function registerPoseHook() {
    const C = CharacterGetCurrent();
    if (!C) return;
    state.previewPoseMapping = null;
    C.RegisterHook("BeforeSortLayers", POSE_HOOK_NAME, () => {
        if (state.previewPoseMapping) {
            C.DrawPoseMapping = { ...state.previewPoseMapping };
        }
    });
}
function unregisterPoseHook() {
    const C = CharacterGetCurrent();
    if (!C) return;
    C.UnregisterHook("BeforeSortLayers", POSE_HOOK_NAME);
    state.previewPoseMapping = null;
    CharacterLoadCanvas(C);
}
function setPreviewPose(poseName) {
    const C = CharacterGetCurrent();
    if (!C) return;
    const newPose = PoseRecord[poseName];
    if (!newPose) return;
    if (newPose.Category === "BodyFull") {
        state.previewPoseMapping = { [newPose.Category]: newPose.Name };
    } else {
        const current = state.previewPoseMapping || C.ActivePoseMapping || {};
        const baseMapping = { ...current };
        for (const [category, name] of Object.entries(baseMapping)) {
            const pose = PoseRecord[name];
            if (!pose || !pose.AllowMenu || pose.Category === "BodyFull") {
                delete baseMapping[category];
            }
        }
        if (!baseMapping.BodyUpper) baseMapping.BodyUpper = "BaseUpper";
        if (!baseMapping.BodyLower) baseMapping.BodyLower = "BaseLower";
        baseMapping[newPose.Category] = newPose.Name;
        state.previewPoseMapping = baseMapping;
    }
    CharacterLoadCanvas(C);
}
function createEditInputs(texture) {
    state._fieldsDirty = false;
    state.poseEditing = null;
    state.poseViewMode = true;
    state.lastPoseKey = null;
    state.poseSwitchMode = false;
    state.poseSelectedList = [];
    state.poseComboList = [];
    state.poseComboIndex = 0;
    registerPoseHook();
    const item = DialogFocusItem;
    const layerName = LAYER_NAMES[state.currentEditTexture];
    const op = item?.Property?.OverridePriority;
    let priorityValue = 50;
    if (typeof op === "number") {
        priorityValue = op;
    } else if (op && typeof op[layerName] === "number") {
        priorityValue = op[layerName];
    }
    state.tempPriority = priorityValue;
    state.originalOverridePriority = op !== undefined ? JSON.parse(JSON.stringify(op)) : undefined;
}
function drawTextureEditPanel(item, textureIndex, data) {
    if (state.poseSwitchMode === "select") {
        drawPoseSwitchPage();
        return;
    }
    setupStepperListeners();
    updateSteppers();
    updateDragMove();
    updateScaleDrag();
    updateBarDrag();
    if (!state.poseSwitchMode) {
        const C = CharacterGetCurrent();
        const currentPoseKey = getPoseKey(C?.DrawPose);
        if (state.lastPoseKey !== currentPoseKey) {
            state.lastPoseKey = currentPoseKey;
            switchPose(currentPoseKey);
        }
    }
    if (state.tempTextureData) {
        if (state._fieldsDirty) {
            state._fieldsDirty = false;
            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];
            const previousUrl = item.Property.Textures[textureIndex]?.TextureURL || "";
            const newUrl = state.tempTextureData.TextureURL || "";
            const urlChanged = previousUrl !== newUrl;
            const renderData = JSON.parse(JSON.stringify(state.tempTextureData));
            if (!state.poseViewMode && renderData.PoseSettings) {
                for (const key of Object.keys(renderData.PoseSettings)) {
                    renderData.PoseSettings[key].enabled = false;
                }
            }
            item.Property.Textures[textureIndex] = renderData;
            const layerName = LAYER_NAMES[textureIndex];
            if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
                item.Property.OverridePriority = {};
            }
            item.Property.OverridePriority[layerName] = state.tempPriority;
            state._pendingTextureRefresh = true;
            if (urlChanged && isUrlAllowed(newUrl)) {
                const entry = getCorsImage(newUrl, undefined, true);
                if (!entry.loaded) {
                    const C = CharacterGetCurrent();
                    getCorsImage(newUrl, () => {
                        if (entry.failed) return;
                        Logger.info(`[ShuangAssets] 图片加载完成: ${newUrl.substring(0, 50)}...`);
                        if (C) CharacterRefresh(C, false, false);
                    }, true);
                }
            }
            if (state.poseSwitchMode === "special" && state.poseComboList.length > 1 && state.poseEditing) {
                const srcConfig = state.tempTextureData?.PoseSettings?.[state.poseEditing];
                if (srcConfig) {
                    for (const comboKey of state.poseComboList) {
                        if (comboKey !== state.poseEditing && state.tempTextureData.PoseSettings?.[comboKey]) {
                            const destEnabled = state.tempTextureData.PoseSettings[comboKey].enabled;
                            Object.assign(state.tempTextureData.PoseSettings[comboKey], srcConfig);
                            state.tempTextureData.PoseSettings[comboKey].enabled = destEnabled;
                        }
                    }
                }
            }
        }
        if (state._pendingTextureRefresh) {
            const now = Date.now();
            const isDragging = state.transformDragging || state.dragActive || !!state.scaleDrag || !!barDrag.fieldId;
            const interval = isDragging ? TEXTURE_DRAG_REFRESH_INTERVAL : TEXTURE_REFRESH_INTERVAL;
            if (now - state._lastTextureRefresh >= interval) {
                const C = CharacterGetCurrent();
                if (C) CharacterRefresh(C, false, false);
                state._lastTextureRefresh = now;
                state._pendingTextureRefresh = false;
            }
        }
    }
    if (state.poseSwitchMode === "special") {
        drawComboSelector();
    } else {
        drawPoseBar();
    }
    if (state.poseSwitchMode === "special") {
        DrawText(t$2("editPanel.batch_edit"), 1500, 360, "White", "Gray");
    } else {
        DrawText(t$2("editPanel.edit_layer", [textureIndex + 1]), 1500, 360, "White", "Gray");
        DrawText(t$2("editPanel.auto_previews_on_change_press_to_return"), 1505, 405, "Yellow", "Black");
    }
    DrawText(t$2("editPanel.image"), 1100, 455, "White", "Gray");
    const currentUrl = getEditTarget()?.TextureURL || "";
    if (currentUrl && !isDomainInWhitelist(currentUrl)) {
        const domain = extractDomain(currentUrl);
        if (domain) {
            DrawButton(1730, 435, 100, 40, t$2("editPanel.trust"), "#6F1F1F", null,
                t$2("editPanel.add_this_image_s_domain_to_the_trusted_whitelist"), false);
        }
    }
    drawMoveButton();
    drawScaleDragButton();
    DrawButton(1555, 510, 150, 40, t$2("editPanel.free_transform"), state.freeTransform ? "#4CAF50" : "White", null, null, false);
    updateTransformOverlay(getEditTarget());
    for (const field of STEPPER_FIELDS) {
        DrawText(L$1(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
    }
    drawAspectLockButton();
    for (const field of BAR_FIELDS) {
        DrawText(L$1(field.labelCn, field.labelEn), 1100, field.labelY, "White", "Gray");
        drawStepperButton(STEPPER_MINUS_X, field.y, "Icons/Minus.png");
        drawStepperButton(STEPPER_PLUS_X, field.y, "Icons/Plus.png");
        drawBarField(field);
    }
    drawMirrorRow$1();
    drawRemoveBackgroundButton();
    if (!state.poseSwitchMode) {
        DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
            t$2("editPanel.save_this_layer_back_to_list"));
        DrawButton(1885, 245, 90, 90, "", "White", "Icons/Trash.png",
            t$2("editPanel.delete_this_layer"), false);
    }
}
function handleTextureEditClick(item, textureIndex, data) {
    if (state.poseSwitchMode === "select") {
        handlePoseSwitchClick();
        return;
    }
    if (state.poseSwitchMode === "special") {
        if (handlePoseSpecialConfigClick()) {
            return;
        }
    }
    if (!state.poseSwitchMode) {
        if (handlePoseBarClick()) {
            return;
        }
    }
    const currentUrl = getEditTarget()?.TextureURL || "";
    if (currentUrl && !isDomainInWhitelist(currentUrl)) {
        const domain = extractDomain(currentUrl);
        if (domain && MouseIn(1730, 435, 100, 40)) {
            state.pendingDomainToAdd = domain;
            state.currentView = "addDomainConfirm";
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.originalOverridePriority = undefined;
            state._pendingTextureRefresh = false;
            state.poseEditing = null;
            state.poseSwitchMode = false;
            state.poseSelectedList = [];
            state.poseComboList = [];
            state.poseComboIndex = 0;
            unregisterPoseHook();
            resetDragState();
            return;
        }
    }
    if (MouseIn(1555, 510, 150, 40)) {
        if (item.Property?.LockedBy && !DialogCanUnlock(CharacterGetCurrent(), item)) return;
        const enable = !state.freeTransform;
        resetDragState();
        state.freeTransform = enable;
        state._pendingTextureRefresh = true;
        if (!enable) hideTransformOverlay();
        return;
    }
    if (handleScaleDragButtonClick()) return;
    if (handleMoveButtonClick()) {
        return;
    }
    if (handleAspectLockButtonClick()) {
        return;
    }
    for (const field of BAR_FIELDS) {
        if (handleBarFieldClick(field)) {
            return;
        }
    }
    if (handleMirrorRowClick()) {
        return;
    }
    if (handleRemoveBackgroundClick()) {
        return;
    }
    if (!state.poseSwitchMode && MouseIn(1885, 245, 90, 90)) {
        item.Property.Textures[textureIndex] = null;
        trimTrailingNulls(item.Property.Textures);
        state.currentEditTexture = -1;
        state.tempTextureData = null;
        state.originalOverridePriority = undefined;
        state._pendingTextureRefresh = false;
        state.currentListPage = 0;
        state.poseEditing = null;
        state.poseSwitchMode = false;
        state.poseSelectedList = [];
        state.poseComboList = [];
        state.poseComboIndex = 0;
        unregisterPoseHook();
        resetDragState();
        syncItemToServer(item);
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }
    if (!state.poseSwitchMode && MouseIn(1885, 135, 90, 90)) {
        const toIntOr = (val, fallback) => {
            const n = parseInt(val, 10);
            return Number.isFinite(n) ? n : fallback;
        };
        const finalTexture = JSON.parse(JSON.stringify(state.tempTextureData));
        finalTexture.TextureURL = String(state.tempTextureData?.TextureURL?.trim() || "");
        finalTexture.OffsetX = toIntOr(state.tempTextureData?.OffsetX, 0);
        finalTexture.OffsetY = toIntOr(state.tempTextureData?.OffsetY, 0);
        finalTexture.ScaleX = toIntOr(state.tempTextureData?.ScaleX, 100);
        finalTexture.ScaleY = toIntOr(state.tempTextureData?.ScaleY, 100);
        finalTexture.ScaleLocked = state.tempTextureData?.ScaleLocked !== false;
        finalTexture.Rotation = Math.max(-360, Math.min(360, toIntOr(state.tempTextureData?.Rotation, 0)));
        finalTexture.Opacity = Math.max(0, Math.min(100, toIntOr(state.tempTextureData?.Opacity, 100)));
        finalTexture.MirrorH = state.tempTextureData?.MirrorH === true;
        finalTexture.MirrorV = state.tempTextureData?.MirrorV === true;
        finalTexture.RemoveBackground = state.tempTextureData?.RemoveBackground === true;
        const existing = item.Property.Textures[textureIndex];
        finalTexture.Visible = (existing && existing.Visible !== undefined) ? existing.Visible : true;
        const mn = typeof Player?.MemberNumber === "number" ? Player.MemberNumber : 0;
        if (finalTexture.TextureURL !== (state.originalEditTexture?.TextureURL || "")) {
            finalTexture.TextureURLSource = mn;
        } else if (existing) {
            finalTexture.TextureURLSource = existing.TextureURLSource || 0;
        }
        finalTexture.CurrentConfigurator = mn;
        if (!item.Property) item.Property = { Textures: [] };
        if (!item.Property.Textures) item.Property.Textures = [];
        item.Property.Textures[textureIndex] = finalTexture;
        const layerName = LAYER_NAMES[textureIndex];
        if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
            item.Property.OverridePriority = {};
        }
        item.Property.OverridePriority[layerName] = state.tempPriority;
        syncItemToServer(item);
        state.currentEditTexture = -1;
        state.tempTextureData = null;
        state.originalOverridePriority = undefined;
        state._pendingTextureRefresh = false;
        state.currentListPage = Math.floor(textureIndex / TEXTURES_PER_PAGE);
        state.poseEditing = null;
        state.poseSwitchMode = false;
        state.poseSelectedList = [];
        state.poseComboList = [];
        state.poseComboIndex = 0;
        unregisterPoseHook();
        resetDragState();
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }
}

function slotActions(texture, deleting) {
    if (deleting) return texture ? ["delete"] : [];
    if (!texture) return ["add"];
    return ["visible", "edit", texture.TextureURL && !isDomainInWhitelist(texture.TextureURL) ? "trust" : "preview"];
}
function textureStatus(texture, character) {
    if (!texture) return { state: "empty" };
    const url = resolvePoseParams(texture, character?.DrawPose).TextureURL;
    if (!url) return { state: "empty" };
    if (!getImageLoadingEnabled()) return { state: "disabled", url };
    if (isTextureBlocked(texture, character) || !isUrlAllowed(url)) return { state: "blocked", url };
    const animation = getAnimatedImage(url, undefined, getAnimatedImageEnabled());
    if (!animation.loaded) return { state: "loading", url };
    if (animation.error) return { state: "failed", url };
    if (!animation.failed) return { state: "ready", url, image: animation.frames[0]?.canvas };
    const image = getCorsImage(url, undefined, true);
    return { state: image.failed ? "failed" : image.loaded ? "ready" : "loading", url, image: image.img };
}
const ROW = { x: 1200, y: 450, width: 400, height: 40, spacing: 60, gap: 10, actionsX: 1620 };
function slotLayout(item) {
    const start = state.currentListPage * TEXTURES_PER_PAGE;
    return Array.from({ length: Math.min(TEXTURES_PER_PAGE, MAX_TEXTURE_COUNT - start) }, (_, row) => {
        const index = start + row;
        const texture = item.Property?.Textures?.[index];
        const y = ROW.y + row * ROW.spacing;
        let x = ROW.actionsX;
        const actions = slotActions(texture, state.deleteMode).map(action => {
            const width = action === "preview" ? ROW.height : 100;
            const rect = { action, x, y, width, height: ROW.height };
            x += width + ROW.gap;
            return rect;
        });
        return { index, texture, y, actions };
    });
}
function actionLabel(action, texture) {
    return {
        add: t$2("settings.add"), edit: t$2("textureListDom.edit"), trust: t$2("editPanel.trust"),
        delete: t$2("settings.delete"), visible: texture?.Visible === false ? t$2("listView.hidden") : t$2("listView.shown")
    }[action];
}
function statusHint(status) {
    if (status.state === "disabled") return t$2("settings.images_disabled");
    return status.state === "failed" ? t$2("textureListDom.image_unavailable_network_cors_or_size_limit")
        : status.state === "blocked" ? t$2("textureListDom.image_not_trusted_or_player_blocked")
            : status.state === "loading" ? t$2("textureListDom.loading_image") : t$2("textureListDom.no_image_set");
}
function drawPreview(status) {
    const image = status.image;
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!(width > 0 && height > 0)) return;
    const area = { x: 1150, y: 25, width: 700, height: 400 };
    const scale = Math.min(area.width / width, area.height / height);
    const w = width * scale, h = height * scale;
    const x = area.x + (area.width - w) / 2, y = area.y + (area.height - h) / 2;
    MainCanvas.save();
    MainCanvas.fillStyle = "#333333";
    MainCanvas.fillRect(area.x, area.y, area.width, area.height);
    MainCanvas.strokeStyle = "White";
    MainCanvas.strokeRect(area.x, area.y, area.width, area.height);
    MainCanvas.drawImage(image, x, y, w, h);
    MainCanvas.restore();
}
function drawAction(rect, texture, status, locked) {
    const { action, x, y, width, height } = rect;
    if (action === "preview") {
        const ready = status.state === "ready" && status.image;
        DrawButton(x, y, width, height, "", "White", null, ready ? null : statusHint(status));
        DrawImageResize(status.state === "failed" ? "Icons/Small/Warning.png" : "Icons/Explore.png",
            x + 2, y + 2, width - 4, height - 4);
        if (ready && MouseIn(x, y, width, height)) DrawHoverElements.push(() => drawPreview(status));
        return;
    }
    const color = action === "delete" ? "#f7aaaa"
        : action === "visible" ? (texture.Visible === false ? "#666666" : "#4CAF50") : "White";
    DrawButton(x, y, width, height, actionLabel(action, texture), color, null, null, locked);
}
function drawTextureSlots(item, locked = false) {
    for (const row of slotLayout(item)) {
        const { index, texture, y } = row;
        const status = textureStatus(texture, CharacterGetCurrent());
        DrawText(t$2("textureListDom.slot", [String(index + 1).padStart(2, "\u2007")]), 1100, y + ROW.height / 2, "White", "Gray");
        const label = texture ? texture.Alias || status.url || t$2("textureListDom.empty") : t$2("textureListDom.empty_slot");
        const hint = state.deleteMode ? t$2("textureListDom.delete_hint") : texture
            ? t$2("textureListDom.click_to_edit_alias") : t$2("textureListDom.add_hint");
        DrawButton(ROW.x, y, ROW.width, ROW.height, "", "White", null, hint, locked || state.deleteMode);
        DrawTextFit(shortSlotLabel(label), ROW.x + ROW.width / 2, y + ROW.height / 2, ROW.width - 12, "Black");
        for (const rect of row.actions) drawAction(rect, texture, status, locked);
    }
}
function shortSlotLabel(label) {
    const maxWidth = ROW.width - 24;
    if (MainCanvas.measureText(label).width <= maxWidth) return label;
    let prefix = label;
    while (prefix && MainCanvas.measureText(prefix + "...").width > maxWidth) prefix = prefix.slice(0, -1);
    return prefix + "...";
}
function clickTextureSlots(item, onAction) {
    for (const row of slotLayout(item)) {
        if (MouseIn(ROW.x, row.y, ROW.width, ROW.height)) {
            if (!state.deleteMode) onAction(row.texture ? "alias" : "add", row.index);
            return true;
        }
        for (const rect of row.actions) {
            if (!MouseIn(rect.x, rect.y, rect.width, rect.height)) continue;
            if (rect.action !== "preview") onAction(rect.action, row.index);
            return true;
        }
    }
    return false;
}

const FONT_SIZE = 30;
const LINE_HEIGHT$1 = 32;
const PADDING = 12;
const CJK_RE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/;
function currentFont() {
    try {
        if (typeof CommonGetFont === "function") return CommonGetFont(FONT_SIZE);
    } catch (_) {}
    return `${FONT_SIZE}px Arial`;
}
function charWidth(ch, font) {
    try {
        if (typeof MainCanvas !== "undefined" && MainCanvas?.measureText) {
            MainCanvas.font = font;
            return MainCanvas.measureText(ch).width;
        }
    } catch (_) {}
    return CJK_RE.test(ch) ? FONT_SIZE : FONT_SIZE / 2;
}
function wrapText(text, maxWidth, font) {
    const lines = [];
    let line = "";
    let lineWidth = 0;
    for (const ch of String(text)) {
        if (ch === "\n") {
            lines.push(line);
            line = "";
            lineWidth = 0;
            continue;
        }
        const width = charWidth(ch, font);
        if (line && lineWidth + width > maxWidth) {
            const space = line.lastIndexOf(" ");
            if (space > 0) {
                lines.push(line.slice(0, space));
                line = line.slice(space + 1) + ch;
                lineWidth = measure(line, font);
            } else {
                lines.push(line);
                line = ch;
                lineWidth = width;
            }
        } else {
            line += ch;
            lineWidth += width;
        }
    }
    if (line) lines.push(line);
    return lines.length > 0 ? lines : [""];
}
function measure(text, font) {
    let width = 0;
    for (const ch of String(text)) width += charWidth(ch, font);
    return width;
}
function drawHoverTooltip(text, width = 760) {
    if (!text) return;
    const boxWidth = Math.max(240, Math.min(width, 900));
    const font = currentFont();
    const lines = wrapText(text, boxWidth - PADDING * 2, font);
    const boxHeight = lines.length * LINE_HEIGHT$1 + PADDING * 2;
    const mouseX = typeof MouseX === "number" ? MouseX : 1000;
    const mouseY = typeof MouseY === "number" ? MouseY : 500;
    const left = Math.max(20, Math.min(mouseX + 18, 1980 - boxWidth));
    const top = Math.max(20, Math.min(mouseY + 18, 980 - boxHeight));
    DrawRect(left - 3, top - 3, boxWidth + 6, boxHeight + 6, "#fff942");
    DrawRect(left, top, boxWidth, boxHeight, "#1b1b1b");
    for (let i = 0; i < lines.length; i++) {
        DrawText(lines[i], left + boxWidth / 2, top + PADDING + FONT_SIZE + i * LINE_HEIGHT$1, "White");
    }
}

function exportConfig(item) {
    const textures = item.Property?.Textures || [];
    const usedCount = textures.filter(t => t != null).length;
    const overridePriority = (item.Property?.OverridePriority && typeof item.Property.OverridePriority === "object")
        ? item.Property.OverridePriority
        : {};
    const config = {
        type: "ShuangCustomAssets",
        version: 7,
        textures: textures,
        overridePriority: overridePriority,
    };
    for (const cat of HIDE_CATEGORIES) {
        config[cat.key.charAt(0).toLowerCase() + cat.key.slice(1)] = item.Property?.[cat.key] === true;
    }
    config.hideOnlyWhenReady = item.Property?.HideOnlyWhenReady !== false;
    config.hideOverrides = sanitizeHideOverrides(item.Property?.HideOverrides);
    const json = JSON.stringify(config, null, 2);
    Promise.resolve().then(() => navigator.clipboard.writeText(json)).then(() => {
        Logger.info("配置已复制到剪贴板");
        showStatus(t$2("importExport.copied_to_clipboard_layers", [usedCount]), "#4CAF50");
    }).catch(err => {
        Logger.warn(t$2("importExport.clipboard_copy_failed_downloading_instead", [err?.message ?? err]));
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "shuang-custom-assets-config.json";
        a.click();
        URL.revokeObjectURL(url);
        showStatus(t$2("importExport.clipboard_unavailable_downloaded_config_file"), "#FF9800");
    });
}
function sanitizePriorityMap(raw, layerCount) {
    const result = {};
    if (!raw || typeof raw !== "object") return result;
    for (const key in raw) {
        const idx = LAYER_NAMES.indexOf(key);
        if (idx === -1 || idx >= layerCount) continue;
        const val = parseInt(raw[key]);
        if (isNaN(val)) continue;
        result[key] = Math.max(-99, Math.min(99, val));
    }
    return result;
}
function importConfig(item, mode) {
    const targetCharacter = CharacterGetCurrent();
    return Promise.resolve().then(() => navigator.clipboard.readText()).then(text => {
        if (DialogFocusItem !== item || CharacterGetCurrent() !== targetCharacter) return;
        try {
            const config = JSON.parse(text);
            if (config.type !== "ShuangCustomAssets") {
                throw new Error(t$2("validation.invalid_type"));
            }
            if (!Array.isArray(config.textures)) {
                throw new Error(t$2("validation.invalid_format"));
            }
            const validTextures = config.textures.map(t => {
                if (t == null) return null;
                const cleaned = sanitizeTexture(t);
                cleaned.TextureURLSource = typeof Player?.MemberNumber === "number" ? Player.MemberNumber : 0;
                cleaned.CurrentConfigurator = cleaned.TextureURLSource;
                return cleaned;
            });
            const existingCount = (item.Property?.Textures || []).filter(Boolean).length;
            const importCount = validTextures.filter(Boolean).length;
            if ((mode === "append" && existingCount + importCount > MAX_TEXTURE_COUNT)
                || (mode !== "append" && validTextures.length > MAX_TEXTURE_COUNT)) {
                throw new Error(t$2("importExport.texture_limit_exceeded"));
            }
            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            if (!item.Property.Textures) item.Property.Textures = [];
            if (mode === "append") {
                const nonNullImports = [];
                for (let i = 0; i < validTextures.length; i++) {
                    if (validTextures[i] != null) {
                        nonNullImports.push({ texture: validTextures[i], sourceIdx: i });
                    }
                }
                const existing = item.Property.Textures;
                const targetMappings = [];
                let importIdx = 0;
                for (let i = 0; i < existing.length && importIdx < nonNullImports.length; i++) {
                    if (existing[i] == null) {
                        existing[i] = nonNullImports[importIdx].texture;
                        targetMappings.push({ source: nonNullImports[importIdx].sourceIdx, target: i });
                        importIdx++;
                    }
                }
                while (importIdx < nonNullImports.length) {
                    if (existing.length >= MAX_TEXTURE_COUNT) {
                        throw new Error(t$2("importExport.texture_limit_exceeded"));
                    }
                    existing.push(nonNullImports[importIdx].texture);
                    targetMappings.push({ source: nonNullImports[importIdx].sourceIdx, target: existing.length - 1 });
                    importIdx++;
                }
                const importedPriority = sanitizePriorityMap(config.overridePriority, MAX_TEXTURE_COUNT);
                if (Object.keys(importedPriority).length > 0) {
                    if (typeof item.Property.OverridePriority !== "object" || item.Property.OverridePriority === null) {
                        item.Property.OverridePriority = {};
                    }
                    for (const mapping of targetMappings) {
                        const sourceKey = LAYER_NAMES[mapping.source];
                        const targetKey = LAYER_NAMES[mapping.target];
                        if (sourceKey && targetKey && importedPriority[sourceKey] !== undefined) {
                            item.Property.OverridePriority[targetKey] = importedPriority[sourceKey];
                        }
                    }
                }
            } else {
                if (validTextures.length > MAX_TEXTURE_COUNT) {
                    throw new Error(t$2("importExport.texture_limit_exceeded"));
                }
                item.Property.Textures = validTextures;
                trimTrailingNulls(item.Property.Textures);
                for (const cat of HIDE_CATEGORIES) {
                    item.Property[cat.key] = config[cat.key.charAt(0).toLowerCase() + cat.key.slice(1)] === true;
                }
                item.Property.HideOnlyWhenReady = config.hideOnlyWhenReady !== false;
                item.Property.HideOverrides = sanitizeHideOverrides(config.hideOverrides);
                if (config.hideBody === true) {
                    item.Property.HideHead = true;
                    item.Property.HideBodyUpper = true;
                    item.Property.HideBodyLower = true;
                }
                const importedPriority = sanitizePriorityMap(config.overridePriority, MAX_TEXTURE_COUNT);
                if (Object.keys(importedPriority).length > 0) {
                    item.Property.OverridePriority = importedPriority;
                } else {
                    delete item.Property.OverridePriority;
                }
            }
            updateHideArray(item, CharacterGetCurrent());
            const count = item.Property.Textures.filter(t => t != null).length;
            const modeText = mode === "append" ? "追加" : "覆盖";
            const localizedMode = t$2(mode === "append" ? "importExport.mode_append" : "importExport.mode_replace");
            Logger.info(`${modeText}导入成功:`, count, "个图层");
            showStatus(t$2("importExport.import_ok_layers", [localizedMode, count]), "#4CAF50");
            syncItemToServer(item);
            const C = CharacterGetCurrent();
            if (C) CharacterRefresh(C, false, false);
        } catch (err) {
            Logger.warn(t$2("importExport.import_failed", [err.message]));
            showStatus(t$2("importExport.import_failed_2", [err.message]), "#E53935");
        }
    }).catch(err => {
        Logger.warn(t$2("importExport.cannot_read_clipboard", [err?.message ?? err]));
        showStatus(t$2("importExport.cannot_read_clipboard_make_sure_the_config_json_is_copied"), "#E53935");
    });
}

const HIDE_GUARD_Y = 450;
const HIDE_ROWS_START_Y = 505;
const HIDE_ROW_HEIGHT = 55;
const HIDE_DETAIL_BTN = { x: 1730, w: 140, h: 40 };
function drawAddDomainConfirm() {
    DrawText(t$2("listView.confirm_trusted_domain"), 1500, 370, "Red", "Gray");
    let y = 440;
    const lines = [{t: t$2("listView.help_line_1", [state.pendingDomainToAdd]), c: "Cyan"}, {t: "", c: "White"}, {t: t$2("listView.help_line_2"), c: "White"}, {t: "", c: "White"}, {t: t$2("listView.help_line_3"), c: "White"}, {t: t$2("listView.help_line_4"), c: "White"}, {t: t$2("listView.help_line_5"), c: "White"}, {t: t$2("listView.help_line_6"), c: "White"}, {t: t$2("listView.help_line_7"), c: "White"}, {t: "", c: "White"}, {t: t$2("listView.help_line_8"), c: "Red"}];
    for (const line of lines) {
        DrawText(line.t, 1500, y, line.c, "Black");
        y += 35;
    }
    y += 10;
    DrawButton(1250, y, 200, 50, t$2("listView.add"), "#4CAF50", null);
    DrawButton(1500, y, 200, 50, t$2("listView.cancel"), "#9E9E9E", null);
}
function handleAddDomainConfirmClick(item, data) {
    const baseY = 440 + 35 * 11 + 10;
    if (MouseIn(1250, baseY, 200, 50)) {
        if (state.pendingDomainToAdd) {
            const success = addDomainToWhitelist(state.pendingDomainToAdd);
            if (success) {
                Logger.info(`已添加可信域名: ${state.pendingDomainToAdd}`);
                showStatus(t$2("listView.trusted_domain_added", [state.pendingDomainToAdd]), "#4CAF50");
            }
        }
        state.pendingDomainToAdd = null;
        state.currentView = "list";
        const C = CharacterGetCurrent();
        if (C) CharacterRefresh(C, false, false);
        return;
    }
    if (MouseIn(1500, baseY, 200, 50)) {
        state.pendingDomainToAdd = null;
        state.currentView = "list";
        return;
    }
}
function drawHideSettings(item) {
    DrawText(t$2("listView.hide_settings"), 1500, 360, "White", "Gray");
    DrawText(t$2("listView.choose_which_part_categories_to_hide"), 1505, 410, "#fff942", "Gray");
    const guardOn = item.Property?.HideOnlyWhenReady !== false;
    DrawText(t$2("listView.hide_guard"), 1100, HIDE_GUARD_Y + 20, "White");
    DrawButton(1620, HIDE_GUARD_Y, 100, 40, guardOn ? t$2("settings.on") : t$2("settings.off"),
        guardOn ? "#4CAF50" : "#666666", null, "", false);
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const y = HIDE_ROWS_START_Y + i * HIDE_ROW_HEIGHT;
        const isHidden = item.Property?.[cat.key] === true;
        const hasOverrides = hasCategoryOverrides(item, cat);
        const catLabel = L$1(cat.label, cat.labelEn);
        DrawText(catLabel, 1100, y + 20, "White");
        DrawButton(1200, y, 400, 40, t$2("listView.parts", [cat.groups.length]), "White", null,
            t$2("listView.this_category_covers_groups", [cat.groups.length]), false);
        const toggleLabel = hasOverrides ? t$2("listView.partial") : isHidden ? t$2("listView.hidden") : t$2("listView.shown");
        const toggleColor = hasOverrides ? "#FFB74D" : isHidden ? "#666666" : "#4CAF50";
        DrawButton(1620, y, 100, 40, toggleLabel, toggleColor,
            null, t$2("listView.toggle_hiding", [catLabel]), false);
        DrawButton(HIDE_DETAIL_BTN.x, y, HIDE_DETAIL_BTN.w, HIDE_DETAIL_BTN.h,
            t$2("listView.detailed_adjustment"), "White", null,
            t$2("listView.detailed_adjustment_help"), false);
    }
    DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
        t$2("listView.confirm_back_to_list"));
    if (MouseIn(1000, HIDE_GUARD_Y, 870, 40)) {
        drawHoverTooltip(t$2("listView.hide_guard_help"), 900);
    }
}
function handleHideSettingsClick(item) {
    if (MouseIn(1620, HIDE_GUARD_Y, 100, 40)) {
        if (!item.Property) item.Property = { ...DEFAULT_PROPS };
        item.Property.HideOnlyWhenReady = item.Property.HideOnlyWhenReady === false;
        const C = CharacterGetCurrent();
        updateHideArray(item, C);
        Logger.info(`贴图异常保护切换为: ${item.Property.HideOnlyWhenReady}`);
        syncItemToServer(item);
        if (C) CharacterRefresh(C, false, false);
        return;
    }
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const y = HIDE_ROWS_START_Y + i * HIDE_ROW_HEIGHT;
        if (MouseIn(1620, y, 100, 40)) {
            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            item.Property[cat.key] = !(item.Property[cat.key] === true);
            const C = CharacterGetCurrent();
            updateHideArray(item, C);
            Logger.info(`${cat.label} 切换为: ${item.Property[cat.key]}`);
            syncItemToServer(item);
            if (C) CharacterRefresh(C, false, false);
            return;
        }
        if (MouseIn(HIDE_DETAIL_BTN.x, y, HIDE_DETAIL_BTN.w, HIDE_DETAIL_BTN.h)) {
            state.currentView = "hideDetail";
            state.hideDetailCategory = i;
            state.hideDetailPage = 0;
            state.originalHideOverrides = JSON.parse(JSON.stringify(item.Property?.HideOverrides || {}));
            return;
        }
    }
    if (MouseIn(1885, 135, 90, 90)) {
        state.currentView = "list";
        return;
    }
}
function drawTextureListMain(item, data, locked = false) {
    const textures = item.Property?.Textures || [];
    DrawText(t$2("listView.texture_manager"), 1500, 360, "White", "Gray");
    const usedSlots = Math.min(MAX_TEXTURE_COUNT, textures.filter(t => t != null).length);
    DrawText(t$2("listView.slots_used", [usedSlots, MAX_TEXTURE_COUNT]), 1505, 410, "#ebfe58", "Gray");
    DrawButton(1665, 25, 90, 90, "", "White", "Icons/Naked.png",
        t$2("listView.hide_settings_hide_body_parts_clothing"));
    DrawButton(1775, 135, 90, 90, "", "White", "Icons/Question.png",
        t$2("listView.tutorial"));
    const member = CharacterGetCurrent()?.MemberNumber;
    if (Number.isSafeInteger(member) && member > 0 && member !== Player.MemberNumber) {
        DrawButton(1665, 135, 90, 90, "", "White", isPlayerBlocked(member) ? "Icons/Private.png" : "Icons/Public.png",
            t$2(isPlayerBlocked(member) ? "settings.unblock_images" : "settings.block_images"));
    }
    const startY = 450;
    const itemHeight = 60;
    const totalPages = Math.max(1, Math.ceil(MAX_TEXTURE_COUNT / TEXTURES_PER_PAGE));
    if (state.currentListPage >= totalPages) state.currentListPage = totalPages - 1;
    if (state.currentListPage < 0) state.currentListPage = 0;
    drawTextureSlots(item, locked);
    DrawButton(1885, 245, 90, 90, "", state.deleteMode ? "#f7aaaa" : "White", "Icons/Trash.png",
        state.deleteMode ? t$2("listView.finish_deleting") : t$2("listView.delete_mode_click_a_slot_s_delete_button"));
    const btnY = startY + TEXTURES_PER_PAGE * itemHeight;
    const hasPages = totalPages > 1;
    if (hasPages) {
        DrawButton(1885, 810, 90, 90, "", "White", "Icons/Down.png",
            t$2("listView.next_page"), !hasPages);
    }
    DrawButton(1885, 135, 90, 90, "", "White", "Icons/Accept.png",
        t$2("listView.confirm_exit_save_and_close"));
    const ioBtnY = btnY + 120;
    DrawButton(1170, ioBtnY, 200, 50, t$2("listView.export"), "#4CAF50", null,
        t$2("listView.copy_current_config_to_clipboard"), false);
    DrawButton(1390, ioBtnY, 200, 50, t$2("listView.import_replace"), "#28639A", null,
        t$2("listView.replace_all_layers_with_clipboard_config"), false);
    DrawButton(1610, ioBtnY, 200, 50, t$2("listView.import_append"), "#28639A", null,
        t$2("listView.append_clipboard_config_after_current_layers"), false);
    if (state.statusMessage && Date.now() < state.statusMessageExpiry) {
        DrawText(state.statusMessage.text, 1505, 890, state.statusMessage.color, "Black");
    }
}
function handleTextureListClick(item, data) {
    if (clickTextureSlots(item, (action, index) => handleSlotAction(item, data, action, index))) return;
    if (MouseIn(1665, 25, 90, 90)) {
        state.currentView = "hide";
        return;
    }
    if (MouseIn(1775, 135, 90, 90)) {
        state.currentView = "tutorial";
        state.tutorialPage = 0;
        return;
    }
    const startY = 450;
    const itemHeight = 60;
    const totalPages = Math.max(1, Math.ceil(MAX_TEXTURE_COUNT / TEXTURES_PER_PAGE));
    if (state.currentListPage >= totalPages) state.currentListPage = totalPages - 1;
    if (state.currentListPage < 0) state.currentListPage = 0;
    if (MouseIn(1885, 235, 90, 90)) {
        state.deleteMode = !state.deleteMode;
        return;
    }
    const hasPages = totalPages > 1;
    if (hasPages && MouseIn(1885, 810, 90, 90)) {
        state.currentListPage = (state.currentListPage + 1) % totalPages;
        return;
    }
    if (MouseIn(1885, 135, 90, 90)) {
        const C = CharacterGetCurrent();
        if (item) {
            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];
            updateHideArray(item, C);
            Logger.info("保存贴图数据:", JSON.stringify(item.Property.Textures));
            Logger.info(`隐藏分类 - ${HIDE_CATEGORIES.map(c => `${c.label}: ${item.Property[c.key]}`).join(', ')}`);
            syncItemToServer(item);
            if (C) CharacterRefresh(C, false, false);
            Logger.info("贴图设置已保存并同步");
        }
        if (typeof DialogLeaveFocusItem === "function") DialogLeaveFocusItem();
        return;
    }
    const btnY = startY + TEXTURES_PER_PAGE * itemHeight;
    const ioBtnY = btnY + 120;
    if (MouseIn(1170, ioBtnY, 200, 50)) {
        exportConfig(item);
        return;
    }
    if (MouseIn(1390, ioBtnY, 200, 50)) {
        importConfig(item, "overwrite");
        return;
    }
    if (MouseIn(1610, ioBtnY, 200, 50)) {
        const usedSlots = (item.Property?.Textures || []).filter(t => t != null).length;
        if (usedSlots >= MAX_TEXTURE_COUNT) {
            showStatus(t$2("listView.texture_limit_reached_max", [MAX_TEXTURE_COUNT]), "#E53935");
            return;
        }
        importConfig(item, "append");
        return;
    }
}
function handlePlayerBlockClick() {
    const member = CharacterGetCurrent()?.MemberNumber;
    if (state.currentView !== "list" || state.currentEditTexture >= 0 || !MouseIn(1665, 135, 90, 90) || member === Player.MemberNumber || !Number.isSafeInteger(member) || member <= 0) return false;
    togglePlayerBlocked(member);
    return true;
}
function returnToListFromSubview() {
    if (state.currentView === "hideDetail" && state.originalHideOverrides !== null) {
        const item = DialogFocusItem;
        if (item?.Property) {
            item.Property.HideOverrides = JSON.parse(JSON.stringify(state.originalHideOverrides));
            const C = CharacterGetCurrent();
            updateHideArray(item, C);
            if (C) CharacterRefresh(C, false, false);
        }
        state.originalHideOverrides = null;
    }
    if (state.currentEditTexture >= 0) {
        const item = DialogFocusItem;
        if (item) {
            if (!item.Property) item.Property = { Textures: [] };
            if (!item.Property.Textures) item.Property.Textures = [];
            if (state.originalEditTexture) {
                item.Property.Textures[state.currentEditTexture] = JSON.parse(JSON.stringify(state.originalEditTexture));
            } else {
                item.Property.Textures[state.currentEditTexture] = null;
                trimTrailingNulls(item.Property.Textures);
            }
            if (state.originalOverridePriority !== undefined) {
                item.Property.OverridePriority = JSON.parse(JSON.stringify(state.originalOverridePriority));
            } else {
                delete item.Property.OverridePriority;
            }
            state._fieldsDirty = false;
            state._pendingTextureRefresh = false;
            syncItemToServer(item);
            const C = CharacterGetCurrent();
            if (C) CharacterRefresh(C, false, false);
        }
    }
    state.currentEditTexture = -1;
    state.tempTextureData = null;
    state.originalEditTexture = null;
    state.originalOverridePriority = undefined;
    state.pendingDomainToAdd = null;
    state.poseSwitchMode = false;
    unregisterPoseHook();
    resetDragState();
    state.currentView = "list";
}
function handleSlotAction(item, data, action, index) {
    if (DialogFocusItem !== item || state.currentView !== "list" || state.currentEditTexture >= 0) return;
    const C = CharacterGetCurrent();
    if (item.Property?.LockedBy && (!C || !DialogCanUnlock(C, item))) return;
    if (!item.Property) item.Property = { ...DEFAULT_PROPS, Textures: [] };
    const textures = item.Property.Textures ||= [];
    const texture = textures[index];
    if (action === "delete" && state.deleteMode && texture) {
        textures[index] = null;
        trimTrailingNulls(textures);
        if (item.Property.OverridePriority) delete item.Property.OverridePriority[LAYER_NAMES[index]];
    } else if (state.deleteMode) return;
    else if (action === "alias" && texture) {
        const alias = prompt(t$2("listView.enter_layer_alias_leave_empty_to_clear"), texture.Alias || "");
        if (alias === null) return;
        texture.Alias = alias.trim().slice(0, 200);
    } else if (action === "visible" && texture) {
        texture.Visible = texture.Visible === false;
        texture.CurrentConfigurator = Player.MemberNumber || 0;
    } else if (action === "edit" || action === "add") {
        const value = texture || JSON.parse(JSON.stringify(DEFAULT_TEXTURE));
        state.originalEditTexture = texture ? JSON.parse(JSON.stringify(texture)) : null;
        textures[index] = value;
        state.currentEditTexture = index;
        state.tempTextureData = JSON.parse(JSON.stringify(value));
        data.PersistentData ||= {};
        data.PersistentData._originalTexture = JSON.parse(JSON.stringify(value));
        createEditInputs();
        resetDragState();
        return;
    } else if (action === "trust" && texture) {
        state.pendingDomainToAdd = extractDomain(texture.TextureURL);
        state.currentView = "addDomainConfirm";
        return;
    } else return;
    syncItemToServer(item);
    if (C) CharacterRefresh(C, false, false);
}

const TUTORIAL_PAGES = [
    {
        title: "tutorial.what_is_custom_texture",
        lines: [
            { key: "tutorial.overlay_custom_images_on_your_character" },
            {},
            { key: "tutorial.core_features" },
            { key: "tutorial.up_to_18_layers_with_independent_settings" },
            { key: "tutorial.animated_gif_playback" },
            { key: "tutorial.per_pose_texture_switching" },
            { key: "tutorial.hide_body_parts_clothing" },
            { key: "tutorial.domain_whitelist_security" },
            {},
            { key: "tutorial.click_next_to_continue", color: "Gray" },
        ]
    },
    {
        title: "tutorial.layers_global_settings",
        lines: [
            { key: "tutorial.each_layer_has_global_settings_as_defaults" },
            {},
            { key: "tutorial.texture_url_the_image_url" },
            { key: "tutorial.x_y_offset_image_position" },
            { key: "tutorial.scale_x_y_horizontal_vertical_scale" },
            { key: "tutorial.rotation_360_to_360_degrees" },
            { key: "tutorial.opacity_0_100" },
            { key: "tutorial.mirror_flip_h_v" },
            {},
            { key: "tutorial.without_per_pose_settings_just_adjust_globals", color: "Gray" },
        ]
    },
    {
        title: "tutorial.per_pose_settings",
        lines: [
            { key: "tutorial.set_different_params_for_specific_poses" },
            {},
            { key: "tutorial.two_toggles_at_the_bottom" },
            { key: "tutorial.view_toggle" },
            { key: "tutorial.global_edit_global_no_pose_change" },
            { key: "tutorial.current_edit_preview_current_pose" },
            { key: "tutorial.active_toggle" },
            { key: "tutorial.on_use_pose_specific_config" },
            { key: "tutorial.off_fall_back_to_global_config" },
        ]
    },
    {
        title: "tutorial.batch_configuration",
        lines: [
            { key: "tutorial.batch_config_for_multiple_poses" },
            {},
            { key: "tutorial.1_click_batch_config_to_select_poses" },
            { key: "tutorial.2_multi_select_orange_selected" },
            { key: "tutorial.3_click_edit_selected_to_batch_edit" },
            { key: "tutorial.4_adjust_params_all_combos_sync" },
            { key: "tutorial.5_save_to_apply_to_all_selected" },
            {},
            { key: "tutorial.useful_same_image_across_poses_etc", color: "Gray" },
        ]
    },
    {
        title: "listView.hide_settings",
        lines: [
            { key: "tutorial.hide_parts_that_occlude_your_textures" },
            {},
            { key: "tutorial.8_categories" },
            { key: "tutorial.emoticon_chat_emotes" },
            { key: "tutorial.cosplay_hair_wings_animal_body" },
            { key: "tutorial.face_eyes_eyebrows_mouth" },
            { key: "tutorial.head_body_upper_body_lower" },
            { key: "tutorial.clothing_clothes_shoes_etc" },
            { key: "tutorial.restraints_all_restraint_items" },
            { key: "tutorial.hide_guard_keeps_outfit_when_textures_fail" },
            { key: "tutorial.click_the_hide_icon_on_the_list_page", color: "Gray" },
        ]
    },
    {
        title: "tutorial.security_whitelist",
        lines: [
            { key: "tutorial.whitelist_mode_only_trusted_domains_load" },
            {},
            { key: "tutorial.ways_to_add_trusted_domains" },
            { key: "tutorial.click_trust_in_the_edit_panel" },
            { key: "tutorial.add_manually_in_whitelist_page" },
            { key: "tutorial.scan_room_for_all_untrusted" },
            { key: "tutorial.untrusted_domain_warning" },
            { key: "tutorial.on_show_warning_image" },
            { key: "tutorial.off_skip_silently" },
            { key: "tutorial.adjust_in_extension_settings", color: "Gray" },
        ]
    },
    {
        title: "tutorial.image_loading_proxy",
        lines: [
            { key: "tutorial.broken_cors_headers_stop_images_loading_as_textures" },
            { key: "tutorial.enable_the_proxy_in_image_controls" },
            { key: "tutorial.url_placeholder_is_replaced_with_the_encoded_address" },
            {},
            { key: "tutorial.always_proxy_is_the_default" },
            { key: "tutorial.fallback_mode_tries_direct_first" },
            { key: "tutorial.the_proxy_hides_your_ip_from_the_image_host" },
            { key: "tutorial.the_proxy_must_return_access_control_allow_origin" },
            {},
            { key: "tutorial.empty_disables_the_proxy_plugin_assets_stay_direct", color: "Gray" },
        ]
    },
    {
        title: "tutorial.import_export",
        lines: [
            { key: "tutorial.three_buttons_at_the_bottom" },
            {},
            { key: "tutorial.export_copy_configs_to_clipboard" },
            { key: "tutorial.import_replace_replace_all" },
            { key: "tutorial.import_append_add_after_current" },
            { key: "tutorial.config_includes_all_params_url_offset" },
            { key: "tutorial.scale_rotation_opacity_mirror_etc" },
            { key: "tutorial.replace_includes_hide_settings_and_priorities" },
            {},
            { key: "tutorial.append_checks_the_18_layer_limit", color: "Gray" },
        ]
    },
];

const TITLE_Y$1 = 360;
const SUBTITLE_Y = 410;
const CONTENT_START_Y = 470;
const LINE_HEIGHT = 38;
const CLOSE_BTN = { x: 1885, y: 25, w: 90, h: 90 };
const PREV_BTN$1 = { x: 1250, y: 900, w: 150, h: 50 };
const NEXT_BTN$1 = { x: 1600, y: 900, w: 150, h: 50 };
function drawTutorial() {
    const totalPages = TUTORIAL_PAGES.length;
    if (state.tutorialPage >= totalPages) state.tutorialPage = totalPages - 1;
    if (state.tutorialPage < 0) state.tutorialPage = 0;
    const page = TUTORIAL_PAGES[state.tutorialPage];
    DrawText(t$2(page.title), 1500, TITLE_Y$1, "White", "Gray");
    DrawText(t$2("tutorial.page", [state.tutorialPage + 1, totalPages]),
        1505, SUBTITLE_Y, "#ebfe58", "Gray");
    let y = CONTENT_START_Y;
    for (const line of page.lines) {
        const text = line.key ? t$2(line.key) : "";
        if (text) {
            const color = line.color || "White";
            DrawText(text, 1500, y, color, "Gray");
        }
        y += LINE_HEIGHT;
    }
    DrawButton(CLOSE_BTN.x, CLOSE_BTN.y, CLOSE_BTN.w, CLOSE_BTN.h, "", "White", "Icons/Exit.png",
        t$2("tutorial.close_tutorial"));
    const hasPrev = state.tutorialPage > 0;
    const isLastPage = state.tutorialPage >= totalPages - 1;
    if (hasPrev) {
        DrawButton(PREV_BTN$1.x, PREV_BTN$1.y, PREV_BTN$1.w, PREV_BTN$1.h,
            t$2("tutorial.prev"), "#555555", null, "", false);
    }
    DrawButton(NEXT_BTN$1.x, NEXT_BTN$1.y, NEXT_BTN$1.w, NEXT_BTN$1.h,
        isLastPage ? t$2("tutorial.got_it") : t$2("tutorial.next"),
        "#555555", null, "", false);
}
function handleTutorialClick() {
    if (MouseIn(CLOSE_BTN.x, CLOSE_BTN.y, CLOSE_BTN.w, CLOSE_BTN.h)) {
        state.currentView = "list";
        state.tutorialPage = 0;
        return;
    }
    const totalPages = TUTORIAL_PAGES.length;
    if (state.tutorialPage > 0 && MouseIn(PREV_BTN$1.x, PREV_BTN$1.y, PREV_BTN$1.w, PREV_BTN$1.h)) {
        state.tutorialPage--;
        return;
    }
    if (MouseIn(NEXT_BTN$1.x, NEXT_BTN$1.y, NEXT_BTN$1.w, NEXT_BTN$1.h)) {
        if (state.tutorialPage < totalPages - 1) {
            state.tutorialPage++;
        } else {
            state.currentView = "list";
            state.tutorialPage = 0;
        }
        return;
    }
}

const GROUP_LABELS = Object.freeze({
    Emoticon: { cn: "表情", en: "Emoticon" },
    HairFront: { cn: "前发", en: "Front Hair" },
    HairBack: { cn: "后发", en: "Back Hair" },
    "新前发_Luzi": { cn: "前发（覆盖）", en: "Front Hair (Over)" },
    "新后发_Luzi": { cn: "后发（覆盖）", en: "Back Hair (Over)" },
    "额外头发_Luzi": { cn: "额外头发", en: "Extra Hair" },
    "新前发_Luzi_stack": { cn: "前发（叠加）", en: "Front Hair (Stacked)" },
    "新后发_Luzi_stack": { cn: "后发（叠加）", en: "Back Hair (Stacked)" },
    TailStraps: { cn: "穿戴式尾巴", en: "Wearable Tail" },
    "Luzi_TailStraps_0": { cn: "穿戴式尾巴（Luzi）", en: "Wearable Tail (Luzi)" },
    Wings: { cn: "翅膀", en: "Wings" },
    "Wings_笨笨蛋Luzi": { cn: "翅膀（Luzi）", en: "Wings (Luzi)" },
    "动物身体_Luzi": { cn: "替用身体", en: "Alternate Body" },
    "额外身高_Luzi": { cn: "身高调整", en: "Height Adjustment" },
    Eyes: { cn: "左眼", en: "Left Eye" },
    Eyes2: { cn: "右眼", en: "Right Eye" },
    Eyebrows: { cn: "眉毛", en: "Eyebrows" },
    Blush: { cn: "腮红", en: "Blush" },
    EyeShadow: { cn: "眼影", en: "Eye Shadow" },
    FacialHair: { cn: "胡须", en: "Facial Hair" },
    Mouth: { cn: "嘴部", en: "Mouth" },
    "左眼_Luzi": { cn: "左眼（覆盖）", en: "Left Eye (Over)" },
    "右眼_Luzi": { cn: "右眼（覆盖）", en: "Right Eye (Over)" },
    Head: { cn: "头部", en: "Head" },
    BodyUpper: { cn: "上半身", en: "Upper Body" },
    Nipples: { cn: "乳头", en: "Nipples" },
    ArmsLeft: { cn: "左手手臂", en: "Left Arm" },
    ArmsRight: { cn: "右手手臂", en: "Right Arm" },
    HandsLeft: { cn: "左手", en: "Left Hand" },
    HandsRight: { cn: "右手", en: "Right Hand" },
    BodyLower: { cn: "下半身", en: "Lower Body" },
    Pussy: { cn: "私处", en: "Genitals" },
    Height: { cn: "身高", en: "Height" },
    BodyStyle: { cn: "体型", en: "Body Style" },
    Pronouns: { cn: "人称代词", en: "Pronouns" },
    "外观工具": { cn: "外观工具", en: "Appearance Tool" },
    Fluids: { cn: "体液", en: "Fluids" },
    BodyMarkings: { cn: "身体印记", en: "Body Markings" },
    Decals: { cn: "贴纸", en: "Decals" },
    "Liquid2_Luzi": { cn: "液体 2", en: "Liquid 2" },
    "身体痕迹_Luzi": { cn: "鞭痕", en: "Whip Marks" },
    "BodyMarkings2_Luzi": { cn: "身体印记 2", en: "Body Markings 2" },
    Glasses: { cn: "眼镜", en: "Glasses" },
    Mask: { cn: "面具", en: "Mask" },
    Hat: { cn: "帽子", en: "Hat" },
    FaceMarkings: { cn: "面部涂画", en: "Face Markings" },
    "Mask_笨笨蛋Luzi": { cn: "面具（Luzi）", en: "Mask (Luzi)" },
    "Hat_笨笨蛋Luzi": { cn: "帽子（Luzi）", en: "Hat (Luzi)" },
    Cloth: { cn: "上衣", en: "Top" },
    ClothLower: { cn: "下装", en: "Bottoms" },
    ClothOuter: { cn: "外套", en: "Outerwear" },
    ClothAccessory: { cn: "服饰配件", en: "Clothing Accessory" },
    Suit: { cn: "套装（上身）", en: "Suit (Upper)" },
    SuitLower: { cn: "套装（下身）", en: "Suit (Lower)" },
    Corset: { cn: "束腰", en: "Corset" },
    Bra: { cn: "文胸", en: "Bra" },
    Panties: { cn: "内裤", en: "Panties" },
    "Cloth_笨笨蛋Luzi": { cn: "上衣（Luzi）", en: "Top (Luzi)" },
    "Cloth_笨笨笨蛋Luzi2": { cn: "上衣 2（Luzi）", en: "Top 2 (Luzi)" },
    "ClothLower_笨笨蛋Luzi": { cn: "下装（Luzi）", en: "Bottoms (Luzi)" },
    "ClothLower_笨笨笨蛋Luzi2": { cn: "下装 2（Luzi）", en: "Bottoms 2 (Luzi)" },
    "Bra_笨笨蛋Luzi": { cn: "文胸（Luzi）", en: "Bra (Luzi)" },
    "Panties_笨笨蛋Luzi": { cn: "内裤（Luzi）", en: "Panties (Luzi)" },
    "Suit_笨笨蛋Luzi": { cn: "套装（上身，Luzi）", en: "Suit (Upper, Luzi)" },
    "SuitLower_笨笨蛋Luzi": { cn: "套装（下身，Luzi）", en: "Suit (Lower, Luzi)" },
    "ClothAccessory_笨笨蛋Luzi": { cn: "服饰配件（Luzi）", en: "Clothing Accessory (Luzi)" },
    "ClothAccessory_笨笨笨蛋Luzi2": { cn: "服饰配件 2（Luzi）", en: "Clothing Accessory 2 (Luzi)" },
    "长袖子_Luzi": { cn: "长袖子", en: "Long Sleeves" },
    HairAccessory1: { cn: "发饰（全部）", en: "Hair Accessory (All)" },
    HairAccessory2: { cn: "耳朵", en: "Ears" },
    HairAccessory3: { cn: "发饰", en: "Hair Accessory" },
    "HairAccessory3_笨笨蛋Luzi": { cn: "发饰（Luzi）", en: "Hair Accessory (Luzi)" },
    "Luzi_HairAccessory3_1": { cn: "发饰 1（Luzi）", en: "Hair Accessory 1 (Luzi)" },
    "Luzi_HairAccessory3_2": { cn: "发饰 2（Luzi）", en: "Hair Accessory 2 (Luzi)" },
    Necklace: { cn: "项链", en: "Necklace" },
    "Necklace_笨笨蛋Luzi": { cn: "项链（Luzi）", en: "Necklace (Luzi)" },
    Gloves: { cn: "手套", en: "Gloves" },
    Bracelet: { cn: "手饰", en: "Bracelet" },
    HandAccessoryLeft: { cn: "左手饰品", en: "Left Hand Accessory" },
    HandAccessoryRight: { cn: "右手饰品", en: "Right Hand Accessory" },
    "Gloves_笨笨蛋Luzi": { cn: "手套（Luzi）", en: "Gloves (Luzi)" },
    Socks: { cn: "袜子", en: "Socks" },
    SocksLeft: { cn: "左腿袜", en: "Left Sock" },
    SocksRight: { cn: "右腿袜", en: "Right Sock" },
    Shoes: { cn: "鞋子", en: "Shoes" },
    AnkletLeft: { cn: "左脚脚链", en: "Left Anklet" },
    AnkletRight: { cn: "右脚脚链", en: "Right Anklet" },
    Garters: { cn: "吊袜带", en: "Garters" },
    "Shoes_笨笨蛋Luzi": { cn: "鞋子（Luzi）", en: "Shoes (Luzi)" },
    Jewelry: { cn: "珠宝", en: "Jewelry" },
    "Luzi_Jewelry_0": { cn: "珠宝（Luzi）", en: "Jewelry (Luzi)" },
    ItemAddon: { cn: "附加拘束", en: "Add-On Restraints" },
    ItemArms: { cn: "手臂拘束", en: "Arm Restraints" },
    ItemBoots: { cn: "靴子拘束", en: "Boot Restraints" },
    ItemBreast: { cn: "胸部拘束", en: "Breast Restraints" },
    ItemButt: { cn: "臀部拘束", en: "Butt Restraints" },
    ItemDevices: { cn: "拘束装置", en: "Devices" },
    ItemEars: { cn: "耳朵拘束", en: "Ear Restraints" },
    ItemFeet: { cn: "脚踝拘束", en: "Ankle Restraints" },
    ItemHands: { cn: "手部拘束", en: "Hand Restraints" },
    ItemHead: { cn: "头部拘束", en: "Head Restraints" },
    ItemHood: { cn: "头罩", en: "Hood" },
    ItemLegs: { cn: "腿部拘束", en: "Leg Restraints" },
    ItemMisc: { cn: "杂项拘束", en: "Misc Restraints" },
    ItemMouth: { cn: "嘴部拘束", en: "Mouth Restraints" },
    ItemMouth2: { cn: "嘴部拘束 2", en: "Mouth Restraints 2" },
    ItemMouth3: { cn: "嘴部拘束 3", en: "Mouth Restraints 3" },
    ItemNeck: { cn: "项圈", en: "Collars" },
    ItemNeckAccessories: { cn: "颈部配饰", en: "Neck Accessories" },
    ItemNeckRestraints: { cn: "颈部束缚", en: "Neck Restraints" },
    ItemNipples: { cn: "乳夹", en: "Nipple Clamps" },
    ItemNipplesPiercings: { cn: "乳头穿刺", en: "Nipple Piercings" },
    ItemNose: { cn: "鼻子拘束", en: "Nose Restraints" },
    ItemPelvis: { cn: "骨盆拘束", en: "Pelvis Restraints" },
    ItemTorso: { cn: "躯干拘束", en: "Torso Restraints" },
    ItemTorso2: { cn: "躯干拘束 2", en: "Torso Restraints 2" },
    ItemVulva: { cn: "私处拘束", en: "Genital Restraints" },
    ItemVulvaPiercings: { cn: "私处穿刺", en: "Genital Piercings" },
    ItemHandheld: { cn: "手持物", en: "Handheld Items" }
});
function buildTranslationMap(dictionary) {
    if (!Array.isArray(dictionary)) return null;
    const map = new Map();
    for (let i = 0; i + 1 < dictionary.length; i += 2) {
        const source = dictionary[i];
        if (typeof source !== "string" || !source) continue;
        if (!map.has(source)) map.set(source, dictionary[i + 1]);
    }
    return map;
}
function translateWithMap(text, map) {
    if (!text || !map) return text;
    const key = String(text).trim();
    if (!key) return text;
    const hit = map.get(key);
    return hit ? hit : text;
}
function isMissingDescription(description) {
    return !description || String(description).startsWith("MISSING");
}
function resolveGroupLabel(group, description, language, translate) {
    const tr = typeof translate === "function" ? translate : (text) => text;
    const known = GROUP_LABELS[group];
    if (known && language === "CN") return known.cn;
    if (known && language === "EN") return known.en;
    const fallback = isMissingDescription(description) ? "" : String(description);
    if (fallback) {
        const translated = tr(fallback);
        return translated || fallback;
    }
    const byName = tr(group);
    if (byName && byName !== group) return byName;
    return known ? known.en : group;
}

const PAGE_SIZE = 16;
const TAB = { x: 1000, y: 430, w: 220, h: 40, stepX: 230, stepY: 46, cols: 4 };
const LIST_Y = 545;
const ROW_H = 45;
const COLUMNS = [
    { labelX: 1075, labelW: 250, toggleX: 1210 },
    { labelX: 1575, labelW: 250, toggleX: 1710 }
];
const TOGGLE_W = 100;
const TOGGLE_H = 40;
const RESET_BTN = { x: 1000, y: 915, w: 180, h: 45 };
const PREV_BTN = { x: 1200, y: 915, w: 150, h: 45 };
const NEXT_BTN = { x: 1650, y: 915, w: 150, h: 45 };
const CONFIRM_BTN = { x: 1665, y: 135, w: 200, h: 90 };
const BACK_BTN = { x: 1885, y: 25, w: 90, h: 90 };
function getCategoryGroups(item) {
    const index = Math.min(Math.max(state.hideDetailCategory, 0), HIDE_CATEGORIES.length - 1);
    const category = HIDE_CATEGORIES[index];
    const currentGroup = item?.Asset?.Group?.Name;
    const groups = category.groups.filter(group =>
        !(category.key === "HideItems" && group === currentGroup));
    return { category, groups };
}
function getPageCount(groups) {
    return Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
}
let _dictLanguage = null;
let _dictMap = null;
function activeDictionaryMap() {
    const raw = typeof TranslationLanguage === "string" ? TranslationLanguage : "";
    const mapped = getLanguage();
    const languages = [...new Set([raw, mapped].filter(Boolean))];
    if (!languages.length) return null;
    const cacheKey = languages.join("|");
    if (_dictLanguage === cacheKey && _dictMap) return _dictMap;
    try {
        if (typeof TranslationCache !== "object" || !TranslationCache) return null;
        let dict = null;
        for (const language of languages) {
            const exact = `Assets/Female3DCG_${language}.txt`;
            if (Array.isArray(TranslationCache[exact])) {
                dict = TranslationCache[exact];
                break;
            }
            const key = Object.keys(TranslationCache).find(name =>
                name.includes(`Female3DCG_${language}`) && Array.isArray(TranslationCache[name]));
            if (key) {
                dict = TranslationCache[key];
                break;
            }
        }
        if (dict) {
            _dictLanguage = cacheKey;
            _dictMap = buildTranslationMap(dict);
        }
        return _dictMap;
    } catch (_) {
        return null;
    }
}
function translateText(text) {
    if (!text) return text;
    return translateWithMap(text, activeDictionaryMap());
}
function groupLabel(group) {
    const language = getLanguage();
    try {
        const info = typeof AssetGroupGet === "function" ? AssetGroupGet("Female3DCG", group) : null;
        return resolveGroupLabel(group, info?.Description, language, translateText);
    } catch (_) {
        return resolveGroupLabel(group, "", language, translateText);
    }
}
function categoryLabel(category) {
    return L$1(category.label, category.labelEn);
}
function localizeItemLabel(item) {
    if (item?.Craft?.Name) return item.Craft.Name;
    const asset = item?.Asset;
    const description = asset?.Description;
    if (description && !String(description).startsWith("MISSING")) {
        const translated = translateText(description);
        if (translated && translated !== description) return translated;
        return description;
    }
    return translateText(asset?.Name || "");
}
function getWornItemName(character, group) {
    const names = [];
    for (const item of character?.Appearance || []) {
        if (item?.Asset?.Group?.Name !== group) continue;
        const name = localizeItemLabel(item);
        if (name && !names.includes(name)) names.push(name);
    }
    return names.join(" / ");
}
function preview(item) {
    const C = CharacterGetCurrent();
    updateHideArray(item, C);
    if (C) CharacterRefresh(C, false, false);
}
function confirmAndSync(item) {
    const C = CharacterGetCurrent();
    updateHideArray(item, C);
    syncItemToServer(item);
    state.originalHideOverrides = null;
    state.currentView = "hide";
    if (C) CharacterRefresh(C, false, false);
}
function cancelAndReturn(item) {
    if (state.originalHideOverrides !== null) {
        item.Property.HideOverrides = JSON.parse(JSON.stringify(state.originalHideOverrides));
    }
    state.originalHideOverrides = null;
    state.currentView = "hide";
    const C = CharacterGetCurrent();
    updateHideArray(item, C);
    if (C) CharacterRefresh(C, false, false);
}
function drawHideDetail(item) {
    const { groups } = getCategoryGroups(item);
    const totalPages = getPageCount(groups);
    if (state.hideDetailPage >= totalPages) state.hideDetailPage = totalPages - 1;
    if (state.hideDetailPage < 0) state.hideDetailPage = 0;
    DrawText(t$2("listView.detailed_hide"), 1500, 360, "White", "Gray");
    DrawText(t$2("listView.detailed_hide_hint"), 1505, 410, "#fff942", "Gray");
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const cat = HIDE_CATEGORIES[i];
        const row = Math.floor(i / TAB.cols);
        const col = i % TAB.cols;
        const x = TAB.x + col * TAB.stepX;
        const y = TAB.y + row * TAB.stepY;
        const active = i === state.hideDetailCategory;
        DrawButton(x, y, TAB.w, TAB.h, categoryLabel(cat),
            active ? "#4CAF50" : "#666666", null, categoryLabel(cat), false);
    }
    const character = CharacterGetCurrent();
    const pageStart = state.hideDetailPage * PAGE_SIZE;
    const visible = groups.slice(pageStart, pageStart + PAGE_SIZE);
    let hoverText = "";
    for (let i = 0; i < visible.length; i++) {
        const group = visible[i];
        const col = i % COLUMNS.length;
        const row = Math.floor(i / COLUMNS.length);
        const layout = COLUMNS[col];
        const y = LIST_Y + row * ROW_H;
        const hidden = isGroupHidden(item, group);
        const label = groupLabel(group);
        const worn = getWornItemName(character, group);
        const empty = !worn;
        const labelText = empty ? `${label} · ${t$2("listView.none")}` : label;
        DrawTextFit(labelText, layout.labelX, y + 24, layout.labelW, empty ? "#8a8a8a" : "White", "Gray");
        DrawButton(layout.toggleX, y, TOGGLE_W, TOGGLE_H,
            hidden ? t$2("listView.hidden") : t$2("listView.shown"),
            hidden ? "#666666" : "#4CAF50", null, "", false);
        const rowX = layout.labelX - layout.labelW / 2;
        const rowW = layout.toggleX + TOGGLE_W - rowX;
        if (MouseIn(rowX, y, rowW, ROW_H)) {
            hoverText = empty ? t$2("listView.none") : t$2("listView.equipped_item", [worn]);
        }
    }
    DrawButton(RESET_BTN.x, RESET_BTN.y, RESET_BTN.w, RESET_BTN.h,
        t$2("listView.clear_category_overrides"), "#9E9E9E", null,
        t$2("listView.clear_category_overrides"), false);
    DrawButton(PREV_BTN.x, PREV_BTN.y, PREV_BTN.w, PREV_BTN.h,
        t$2("tutorial.prev"), "#555555", null, "", state.hideDetailPage <= 0);
    DrawButton(NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h,
        t$2("tutorial.next"), "#555555", null, "", state.hideDetailPage >= totalPages - 1);
    DrawText(t$2("tutorial.page", [state.hideDetailPage + 1, totalPages]), 1500, 942, "White", "Black");
    DrawButton(CONFIRM_BTN.x, CONFIRM_BTN.y, CONFIRM_BTN.w, CONFIRM_BTN.h,
        t$2("listView.confirm_and_sync"), "#4CAF50", null,
        t$2("listView.confirm_and_sync"), false);
    DrawButton(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h, "", "White",
        "Icons/Exit.png", t$2("listView.back_and_discard"));
    if (hoverText) drawHoverTooltip(hoverText, 650);
}
function handleHideDetailClick(item) {
    if (!item) return;
    if (MouseIn(BACK_BTN.x, BACK_BTN.y, BACK_BTN.w, BACK_BTN.h)) {
        cancelAndReturn(item);
        return;
    }
    if (MouseIn(CONFIRM_BTN.x, CONFIRM_BTN.y, CONFIRM_BTN.w, CONFIRM_BTN.h)) {
        confirmAndSync(item);
        return;
    }
    for (let i = 0; i < HIDE_CATEGORIES.length; i++) {
        const row = Math.floor(i / TAB.cols);
        const col = i % TAB.cols;
        const x = TAB.x + col * TAB.stepX;
        const y = TAB.y + row * TAB.stepY;
        if (MouseIn(x, y, TAB.w, TAB.h)) {
            state.hideDetailCategory = i;
            state.hideDetailPage = 0;
            return;
        }
    }
    const { category, groups } = getCategoryGroups(item);
    const totalPages = getPageCount(groups);
    if (state.hideDetailPage >= totalPages) state.hideDetailPage = totalPages - 1;
    if (state.hideDetailPage < 0) state.hideDetailPage = 0;
    if (MouseIn(PREV_BTN.x, PREV_BTN.y, PREV_BTN.w, PREV_BTN.h) && state.hideDetailPage > 0) {
        state.hideDetailPage--;
        return;
    }
    if (MouseIn(NEXT_BTN.x, NEXT_BTN.y, NEXT_BTN.w, NEXT_BTN.h) && state.hideDetailPage < totalPages - 1) {
        state.hideDetailPage++;
        return;
    }
    if (MouseIn(RESET_BTN.x, RESET_BTN.y, RESET_BTN.w, RESET_BTN.h)) {
        const overrides = item.Property.HideOverrides;
        if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
            const next = { ...overrides };
            for (const group of category.groups) delete next[group];
            item.Property.HideOverrides = next;
            preview(item);
        }
        return;
    }
    const visible = groups.slice(state.hideDetailPage * PAGE_SIZE,
        state.hideDetailPage * PAGE_SIZE + PAGE_SIZE);
    for (let i = 0; i < visible.length; i++) {
        const col = i % COLUMNS.length;
        const row = Math.floor(i / COLUMNS.length);
        const layout = COLUMNS[col];
        const y = LIST_Y + row * ROW_H;
        if (MouseIn(layout.toggleX, y, TOGGLE_W, TOGGLE_H)) {
            const group = visible[i];
            const hidden = toggleGroupHidden(item, group);
            Logger.info(`详细调整 - ${group}: ${hidden}`);
            preview(item);
            return;
        }
    }
}

function renderTexture(data, originalFunction, drawData) {
    const { X, Y, drawCanvas, drawCanvasBlink, C, A, CA, L } = drawData;
    const item = CA;
    const layerIndex = LAYER_NAMES.indexOf(L);
    clearTextureGeometry(C, item, layerIndex);
    if (layerIndex === 0 && item?.Property) {
        if (updateHideArray(item, C)) queueLayerRefresh(C);
        if (data.PersistentData && !data.PersistentData._cacheMigrated) {
            for (const key in data.PersistentData) {
                if (!key.startsWith("_")) {
                    delete data.PersistentData[key];
                }
            }
            data.PersistentData._cacheMigrated = true;
        }
    }
    if (layerIndex === -1) return;
    if (!getImageLoadingEnabled()) return;
    if (!isCharacterTextureLoadAllowed(C)) return;
    const textures = item?.Property?.Textures;
    if (!textures || layerIndex >= textures.length) return;
    const texture = textures[layerIndex];
    if (!texture) return;
    const params = resolvePoseParams(texture, C.DrawPose);
    if (!params.TextureURL) return;
    if (params.Visible === false) return;
    if (isTextureBlocked(texture, C, getBlockedPlayers())) return;
    const warnEnabled = getDomainWarningEnabled();
    let imageUrl, offsetX, offsetY, scaleX, scaleY, rotation, displayOpacity, mirrorH, mirrorV;
    if (isUrlAllowed(params.TextureURL)) {
        imageUrl = params.TextureURL;
        offsetX = params.OffsetX || 0;
        offsetY = params.OffsetY || 0;
        scaleX = (params.ScaleX ?? 100) / 100;
        scaleY = (params.ScaleY ?? 100) / 100;
        rotation = params.Rotation || 0;
        displayOpacity = Math.max(0, Math.min(100, params.Opacity ?? 100)) / 100;
        mirrorH = params.MirrorH === true;
        mirrorV = params.MirrorV === true;
    } else if (warnEnabled && !isDomainInWhitelist(params.TextureURL)) {
        imageUrl = UNTRUSTED_DOMAIN_IMAGE_URL;
        offsetX = 167;
        offsetY = -256;
        scaleX = scaleY = 50 / 100;
        rotation = 0;
        displayOpacity = 1.0;
        mirrorH = false;
        mirrorV = false;
    } else {
        return;
    }
    imageUrl = resolveTextureImageUrl(imageUrl);
    const gifEntry = getAnimatedImage(imageUrl, undefined, getAnimatedImageEnabled());
    if (gifEntry.error) return;
    let img, sourceWidth, sourceHeight, gifFrameIndex = -1, cutoutToken = "";
    if (!gifEntry.loaded) {
        getAnimatedImage(imageUrl, () => queueOneShotRefresh(C), getAnimatedImageEnabled());
        return;
    } else if (!gifEntry.failed && gifEntry.isAnimated) {
        if (getAnimatedImageEnabled()) {
            const layerGifStartKey = `_gifStart_${layerIndex}`;
            if (!data.PersistentData) data.PersistentData = {};
            if (data.PersistentData[layerGifStartKey] == null) {
                data.PersistentData[layerGifStartKey] = Date.now();
            }
            const elapsed = Date.now() - data.PersistentData[layerGifStartKey];
            const gifFrameState = getGifFrameState(gifEntry, elapsed);
            if (gifFrameState.index < 0) return;
            const frame = resolveAnimatedFrame(gifEntry, gifFrameState.index);
            if (!frame.canvas) return;
            gifFrameIndex = frame.index;
            img = frame.canvas;
            if (frame.pending) queueDelayedRefresh(C, STREAM_RETRY_MS);
            notifyGifFrame(C, layerIndex, gifFrameIndex, Date.now() + gifFrameState.remainingMs);
        } else {
            const frame = resolveAnimatedFrame(gifEntry, 0);
            if (!frame.canvas) return;
            gifFrameIndex = 0;
            img = frame.canvas;
        }
        sourceWidth = gifEntry.width;
        sourceHeight = gifEntry.height;
    } else if (!gifEntry.failed && !gifEntry.isAnimated) {
        const onlyFrame = gifEntry.frames[0];
        if (!onlyFrame) return;
        img = onlyFrame.canvas;
        sourceWidth = gifEntry.width;
        sourceHeight = gifEntry.height;
    } else {
        const imgEntry = getCorsImage(imageUrl, undefined, true);
        if (imgEntry.failed) return;
        if (!imgEntry.img.complete || imgEntry.img.naturalWidth <= 0) {
            getCorsImage(imageUrl, () => queueOneShotRefresh(C));
            return;
        }
        img = imgEntry.img;
        sourceWidth = img.naturalWidth;
        sourceHeight = img.naturalHeight;
        if (params.RemoveBackground === true) {
            const cutout = getCutoutCanvas(imageUrl, C);
            cutoutToken = cutout.loaded ? (cutout.failed ? "failed" : `v${cutout.version}`) : "pending";
            if (cutout.loaded && !cutout.failed && cutout.canvas) img = cutout.canvas;
        }
    }
    const width = Math.round(sourceWidth * scaleX);
    const height = Math.round(sourceHeight * scaleY);
    const geometry = isUrlAllowed(params.TextureURL) ? {
        anchorX: X, anchorY: Y, sourceWidth, sourceHeight, width, height,
        centerX: X + offsetX + width / 2, centerY: Y + offsetY + height / 2,
        rotation, params
    } : null;
    if (width <= 0 || height <= 0) {
        if (geometry) captureTextureGeometry(C, item, layerIndex, geometry);
        return;
    }
    if (width > 8192 || height > 8192) return;
    const rad = rotation * Math.PI / 180;
    const cos = Math.abs(Math.cos(rad));
    const sin = Math.abs(Math.sin(rad));
    const bboxWidth = Math.round(width * cos + height * sin);
    const bboxHeight = Math.round(width * sin + height * cos);
    if (bboxWidth * bboxHeight > 16777216) return;
    const layerCanvasKey = `_canvas_${layerIndex}`;
    const layerParamsKey = `_params_${layerIndex}`;
    const currentParams = `${getTextureRenderEpoch(imageUrl)}_${imageUrl}_${gifFrameIndex}_${width}_${height}_${rotation}_${displayOpacity}_${mirrorH ? 1 : 0}_${mirrorV ? 1 : 0}_${cutoutToken}`;
    let tempCanvas = data.PersistentData?.[layerCanvasKey];
    const paramsChanged = data.PersistentData?.[layerParamsKey] !== currentParams;
    if (!tempCanvas || (gifEntry.isAnimated && paramsChanged)) {
        tempCanvas = AnimationGenerateTempCanvas(C, A, bboxWidth, bboxHeight);
        if (!data.PersistentData) data.PersistentData = {};
        data.PersistentData[layerCanvasKey] = tempCanvas;
        data.PersistentData[layerParamsKey] = null;
    }
    if (data.PersistentData[layerParamsKey] !== currentParams) {
        if (tempCanvas.width !== bboxWidth || tempCanvas.height !== bboxHeight) {
            tempCanvas.width = bboxWidth;
            tempCanvas.height = bboxHeight;
        }
        const ctx = tempCanvas.getContext("2d");
        ctx.clearRect(0, 0, bboxWidth, bboxHeight);
        ctx.save();
        ctx.globalAlpha = displayOpacity;
        ctx.translate(bboxWidth / 2, bboxHeight / 2);
        ctx.rotate(rad);
        ctx.scale(mirrorH ? -1 : 1, mirrorV ? -1 : 1);
        ctx.drawImage(img, -width / 2, -height / 2, width, height);
        ctx.restore();
        data.PersistentData[layerParamsKey] = currentParams;
    }
    const drawX = X + offsetX - (bboxWidth - width) / 2;
    const drawY = Y + offsetY - (bboxHeight - height) / 2;
    if (geometry) drawCapturedTexture(C, item, layerIndex, geometry,
        tempCanvas, drawX, drawY, () => drawCanvas(tempCanvas, drawX, drawY));
    else drawCanvas(tempCanvas, drawX, drawY);
    drawCanvasBlink(tempCanvas, drawX, drawY);
}

function setupLoginBadge(HookManager) {
    HookManager.progressiveHook("LoginDoNextThankYou")
        .next()
        .inject((args, next) => {
            if (CurrentScreen !== "Login") return next(args);
            if (typeof LoginCharacter === "undefined" || !LoginCharacter) return next(args);
            const existing = LoginCharacter.Appearance.find(
                a => a.Asset.Group.Name === LOGIN_BADGE_GROUP && a.Asset.Name === LOGIN_BADGE_ASSET_NAME
            );
            if (!existing) {
                InventoryWear(LoginCharacter, LOGIN_BADGE_ASSET_NAME, LOGIN_BADGE_GROUP);
                const item = LoginCharacter.Appearance.find(
                    a => a.Asset.Group.Name === LOGIN_BADGE_GROUP && a.Asset.Name === LOGIN_BADGE_ASSET_NAME
                );
                if (item) {
                    if (!item.Property) item.Property = {};
                    item.Property.Textures = [{ ...LOGIN_BADGE_TEXTURE }];
                    for (const cat of HIDE_CATEGORIES) {
                        item.Property[cat.key] = false;
                    }
                    item.Property.HideOnlyWhenReady = true;
                    item.Property.HideOverrides = {};
                    item.Property.Hide = [];
                }
                CharacterRefresh(LoginCharacter);
            }
            next(args);
        });
}

function shouldExemptTextureBlock({
    originalResult, C, groupName, dialogFocusItem, textureGroups, assetName,
}) {
    if (!originalResult) return originalResult;
    if (!C.IsPlayer() && C.IsEnclose()) return originalResult;
    if (!C?.Appearance || !textureGroups.has(groupName)) return originalResult;
    const hasTexture = C.Appearance.some(
        i => i.Asset?.Group?.Name === groupName && i.Asset?.Name === assetName
    );
    if (!hasTexture) return originalResult;
    const isCurrentFocus = C.FocusGroup?.Name === groupName ||
        (dialogFocusItem?.Asset?.Name === assetName && dialogFocusItem?.Asset?.Group?.Name === groupName);
    return isCurrentFocus ? false : originalResult;
}

window.ShuangCustomAssets ??= {};
window.ShuangCustomAssets.mapImgSrc = (src) => mt.imageMapping.storage.mapImgSrc(src);
const TEXTURE_GROUPS = new Set(ALL_ITEM_GROUPS);
function setupDialogHooks(HookManager) {
    setupTransformCapture(HookManager);
    if (typeof DrawAssetGroupZone === "function") {
        HookManager.hookFunction("DrawAssetGroupZone", 0, (args, next) => {
            if (DialogFocusItem?.Asset?.Name === ASSET_NAME) return;
            return next(args);
        });
    }
    if (typeof DialogClickedInZone === "function") {
        HookManager.hookFunction("DialogClickedInZone", 0, (args, next) => {
            if (DialogFocusItem?.Asset?.Name === ASSET_NAME && state.currentEditTexture >= 0) {
                return false;
            }
            return next(args);
        });
    }
    if (typeof DialogLeaveFocusItem === "function") {
        HookManager.hookFunction("DialogLeaveFocusItem", 0, (args, next) => {
            const item = DialogFocusItem;
            const inSubview = state.currentEditTexture >= 0 || state.currentView !== "list";
            if (item?.Asset?.Name === ASSET_NAME && inSubview) {
                if (state.poseSwitchMode) {
                    state.poseSwitchMode = false;
                    return;
                }
                returnToListFromSubview();
                return;
            }
            return next(args);
        });
    }
    if (typeof InventoryGroupIsBlockedForCharacter === "function") {
        HookManager.hookFunction("InventoryGroupIsBlockedForCharacter", 0, (args, next) => {
            return shouldExemptTextureBlock({
                originalResult: next(args),
                C: args[0],
                groupName: args[1],
                dialogFocusItem: DialogFocusItem,
                textureGroups: TEXTURE_GROUPS,
                assetName: ASSET_NAME,
            });
        });
    }
    if (typeof DialogMenuMapping !== "undefined" && DialogMenuMapping.crafted) {
        HookManager.hookFunction("DialogMenuMapping.crafted._ReloadIcon", 0, (args, next) => {
            const result = next(args);
            try {
                const [, icon, properties] = args;
                const { C, focusGroup } = properties;
                const item = InventoryGet(C, focusGroup.Name);
                if (item?.Asset && icon?.id) {
                    const img = document.getElementById(`${icon.id}-image`);
                    if (img) {
                        const rawSrc = `./Assets/Female3DCG/${item.Asset.DynamicGroupName}/Preview/${item.Asset.Name}.png`;
                        img.src = window.ShuangCustomAssets.mapImgSrc(rawSrc);
                    }
                }
            } catch (e) {
                console.error("[ShuangCustomAssets] _ReloadIcon patch failed:", e);
            }
            return result;
        });
    }
}

function isItemLockedForPlayer(item) {
    if (!item?.Property?.LockedBy) return false;
    const C = CharacterGetCurrent();
    if (!C) return false;
    return !DialogCanUnlock(C, item);
}
const asset$1 = {
    Name: ASSET_NAME,
    Random: false,
    Left: 125,
    Top: 225,
    ParentGroup: {},
    Priority: 50,
    PoseMapping: {},
    DynamicGroupName: "ItemMisc",
    AllowColorize: false,
    Extended: true,
    AllowLock: true,
    AllowTighten: true,
    DrawLocks: false,
    Difficulty: 2,
    Layer: LAYER_NAMES.map(name => ({ Name: name, AllowColorize: false }))
};
const translation$1 = {
    CN: messages$1.CN["asset.custom_texture"],
    EN: messages$1.EN["asset.custom_texture"]
};
const layerNames = {
    CN: Object.fromEntries(LAYER_NAMES.map((name, i) => [name, `图层${i + 1}`])),
    EN: Object.fromEntries(LAYER_NAMES.map(name => [name, name]))
};
const extended$1 = {
    Archetype: "noarch",
    DrawImages: false,
    ChangeWhenLocked: false,
    BaselineProperty: {
        Textures: [],
        HideEmoticon: false,
        HideCosplay: false,
        HideFacial: false,
        HideHead: false,
        HideBodyUpper: false,
        HideBodyLower: false,
        HideClothing: false,
        HideItems: false,
        HideOnlyWhenReady: true,
        HideOverrides: {},
        HideBody: false
    },
    ScriptHooks: {
        Load: (data, originalFunction) => {
            originalFunction();
            const item = DialogFocusItem;
            if (!item) return;
            if (!item.Property) item.Property = { ...DEFAULT_PROPS };
            if (!item.Property.Textures) item.Property.Textures = [];
            if (item.Property.HideBody === true) {
                item.Property.HideHead = true;
                item.Property.HideBodyUpper = true;
                item.Property.HideBodyLower = true;
                item.Property.HideBody = false;
            }
            for (const cat of HIDE_CATEGORIES) {
                if (item.Property[cat.key] === undefined) item.Property[cat.key] = false;
            }
            if (typeof item.Property.HideOnlyWhenReady !== "boolean") item.Property.HideOnlyWhenReady = true;
            item.Property.HideOverrides = sanitizeHideOverrides(item.Property.HideOverrides);
            updateHideArray(item);
            item.Property.Textures = item.Property.Textures.map(texture => {
                try { return texture == null ? null : sanitizeTexturePreservingUnknown(texture); } catch { return null; }
            });
            state.deleteMode = false;
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.originalEditTexture = null;
            state.originalOverridePriority = undefined;
            state.currentListPage = 0;
            state.currentView = "list";
            state.hideDetailCategory = 0;
            state.hideDetailPage = 0;
            state.originalHideOverrides = null;
            state._pendingTextureRefresh = false;
            resetDragState();
            recordItemBaseline(item);
        },
        Draw: (data, originalFunction) => {
            originalFunction();
            const item = DialogFocusItem;
            if (!item) return;
            createEditPanelDomInputs();
            positionEditPanelInputs();
            if (state.currentView === "addDomainConfirm") {
                drawAddDomainConfirm();
            } else if (state.currentView === "tutorial") {
                drawTutorial();
            } else if (state.currentEditTexture >= 0) {
                drawTextureEditPanel(item, state.currentEditTexture);
            } else if (state.currentView === "hide") {
                drawHideSettings(item);
            } else if (state.currentView === "hideDetail") {
                drawHideDetail(item);
            } else {
                drawTextureListMain(item, data, isItemLockedForPlayer(item));
            }
            if (isItemLockedForPlayer(item)) {
                DrawText(t$2("customTexture.locked"), 1500, 95, "#FF4444", "Black");
            }
            DrawButton(1775, 25, 90, 90, "", "White", "Icons/DialogPermissionMode.png",
                t$2("customTexture.go_to_settings"));
        },
        Click: (data, originalFunction) => {
            const item = DialogFocusItem;
            if (item?.Asset?.Name === ASSET_NAME && handlePlayerBlockClick()) return;
            if (item?.Asset?.Name === ASSET_NAME && MouseIn(1775, 25, 90, 90)) {
                returnToListFromSubview();
                if (typeof DialogLeave === "function") {
                    DialogLeave();
                }
                PreferenceSubscreenExtensionsOpen("ShuangCustomAssets");
                return;
            }
            originalFunction();
            if (!item) return;
            const isLocked = isItemLockedForPlayer(item);
            const isPaginationClick = state.currentView === "list"
                && state.currentEditTexture < 0
                && MouseIn(1885, 810, 90, 90);
            if (isLocked && !isPaginationClick) {
                DialogExtendedMessage = t$2("customTexture.this_item_is_locked_players_without_permission_cannot_modify_conf");
                return;
            }
            if (state.currentView === "addDomainConfirm") {
                handleAddDomainConfirmClick();
            } else if (state.currentView === "tutorial") {
                handleTutorialClick();
            } else if (state.currentEditTexture >= 0) {
                handleTextureEditClick(item, state.currentEditTexture);
            } else if (state.currentView === "hide") {
                handleHideSettingsClick(item);
            } else if (state.currentView === "hideDetail") {
                handleHideDetailClick(item);
            } else {
                handleTextureListClick(item, data);
            }
        },
        Exit: (data) => {
            returnToListFromSubview();
            state.deleteMode = false;
            state.currentEditTexture = -1;
            state.tempTextureData = null;
            state.originalEditTexture = null;
            state.originalOverridePriority = undefined;
            state.currentListPage = 0;
            state.currentView = "list";
            state.hideDetailCategory = 0;
            state.hideDetailPage = 0;
            state.originalHideOverrides = null;
            state.tutorialPage = 0;
            state.poseSwitchMode = false;
            state.poseSelectedList = [];
            state.poseComboList = [];
            state.poseComboIndex = 0;
            state.poseViewMode = false;
            resetDragState();
            unregisterPoseHook();
            removeEditPanelInputs();
        },
        AfterDraw: (data, originalFunction, drawData) => {
            renderTexture(data, originalFunction, drawData);
        }
    }
};
function register$1(AssetManager) {
    AssetManager.addAssetWithConfig(ALL_ITEM_GROUPS, asset$1, {
        layerNames,
        extended: extended$1,
        translation: translation$1,
        assetStrings,
        noMirror: true
    });
    const previewMappings = {};
    for (const group of ALL_ITEM_GROUPS) {
        previewMappings[`Assets/Female3DCG/${group}/Preview/${asset$1.Name}.png`] = BADGE_ICON_URL;
    }
    AssetManager.addImageMapping(previewMappings);
    const allAllowHide = ALL_HIDEABLE_GROUPS;
    AssetManager.afterLoad(() => {
        for (const group of ALL_ITEM_GROUPS) {
            const assetObj = AssetGet("Female3DCG", group, asset$1.Name);
            if (assetObj) {
                assetObj.AllowHide = allAllowHide;
                if (Array.isArray(assetObj.Layer)) {
                    for (const layer of assetObj.Layer) layer.HasImage = false;
                }
                assetObj.Block = [];
                assetObj.AllowLock = true;
                assetObj.AllowTighten = true;
                if (assetObj.Wear === undefined) assetObj.Wear = true;
                if (assetObj.Enable === undefined) assetObj.Enable = true;
            }
        }
        if (typeof CraftingAssetsPopulate === "function") {
            CraftingAssets = CraftingAssetsPopulate();
        }
    });
}

function defaultMember(id, seq, order) {
    return {
        id, seq, dx: 0, dy: 0, zoom: 1, order,
        px: TIETIE_DEFAULT_PIVOT.px, py: TIETIE_DEFAULT_PIVOT.py,
        rotation: 0,
        mirror: false, invert: false,
    };
}
function createSnapshot(myId, name) {
    return {
        gid: `g-${myId}-${Math.random().toString(36).slice(2, 8)}`,
        v: 1,
        ts: Date.now(),
        by: myId,
        name: typeof name === "string" && name ? name.slice(0, 32) : "Cuddle group",
        leader: myId,
        lead: 0,
        nextSeq: 1,
        members: [defaultMember(myId, 0, 0)],
        defaults: { dx: 0, dy: 0, zoom: 1 },
    };
}
function sanitizeMember(raw, index) {
    const id = Number(raw?.id);
    if (!Number.isInteger(id) || id <= 0) return null;
    return {
        id,
        seq: Number.isFinite(Number(raw?.seq)) ? Math.max(0, Math.trunc(Number(raw.seq))) : index,
        dx: clampNumber(raw?.dx, -5e3, 5000, 0),
        dy: clampNumber(raw?.dy, -5e3, 5000, 0),
        zoom: clampNumber(raw?.zoom, 0.1, 5, 1),
        order: Number.isFinite(Number(raw?.order)) ? Math.trunc(Number(raw.order)) : index,
        px: clampNumber(raw?.px, 0, 500, TIETIE_DEFAULT_PIVOT.px),
        py: clampNumber(raw?.py, 0, 1000, TIETIE_DEFAULT_PIVOT.py),
        rotation: clampNumber(raw?.rotation, -180, 180, 0),
        mirror: raw?.mirror === true,
        invert: raw?.invert === true,
    };
}
function parseSnapshot(raw) {
    let data;
    if (typeof raw === "string") {
        if (raw.length === 0 || raw.length > 6000) return null;
        try { data = JSON.parse(raw); } catch { return null; }
    } else if (raw && typeof raw === "object") {
        data = raw;
    } else {
        return null;
    }
    if (!data || typeof data !== "object" || typeof data.gid !== "string" || !data.gid) return null;
    const list = Array.isArray(data.members) ? data.members : [];
    const members = [];
    const seen = new Set();
    for (const raw of list) {
        const member = sanitizeMember(raw, members.length);
        if (!member || seen.has(member.id)) continue;
        seen.add(member.id);
        members.push(member);
        if (members.length >= TIETIE_MAX_MEMBERS) break;
    }
    if (members.length === 0) return null;
    const rank = new Map([...members]
        .sort((a, b) => a.order - b.order || a.id - b.id)
        .map((m, i) => [m.id, i]));
    for (const m of members) m.order = rank.get(m.id);
    const ids = new Set(members.map(m => m.id));
    const leader = Number.isInteger(Number(data.leader)) && ids.has(Number(data.leader))
        ? Number(data.leader) : members[0].id;
    const lead = Number.isInteger(Number(data.lead)) && ids.has(Number(data.lead))
        ? Number(data.lead) : 0;
    return {
        gid: data.gid,
        v: Math.max(0, Math.trunc(Number(data.v) || 0)),
        ts: Math.max(0, Math.trunc(Number(data.ts) || 0)),
        by: Math.max(0, Math.trunc(Number(data.by) || 0)),
        name: typeof data.name === "string" ? data.name.slice(0, 32) : "Cuddle group",
        leader,
        lead,
        nextSeq: Math.max(members.length, Math.trunc(Number(data.nextSeq) || members.length)),
        members,
        defaults: {
            dx: clampNumber(data?.defaults?.dx, -5e3, 5000, 0),
            dy: clampNumber(data?.defaults?.dy, -5e3, 5000, 0),
            zoom: clampNumber(data?.defaults?.zoom, 0.1, 5, 1),
        },
    };
}
function serializeSnapshot(snap) {
    return JSON.stringify(snap);
}
function findMember(snap, id) {
    return snap?.members?.find(m => m.id === id) ?? null;
}
function latestSnapshot(list) {
    let best = null;
    for (const snap of list) {
        if (!best) { best = snap; continue; }
        if (snap.v > best.v || (snap.v === best.v && snap.by > best.by)) best = snap;
    }
    return best;
}
function withMember(snap, id, byId) {
    if (!snap || findMember(snap, id) || snap.members.length >= TIETIE_MAX_MEMBERS) return null;
    const seq = snap.nextSeq ?? snap.members.length;
    const order = Math.max(...snap.members.map(m => m.order), -1) + 1;
    return {
        ...snap,
        v: snap.v + 1,
        ts: Date.now(),
        by: byId,
        nextSeq: seq + 1,
        members: [...snap.members, defaultMember(id, seq, order)],
    };
}
function isNewerSnapshot(a, b) {
    if (!a) return false;
    if (!b) return true;
    return a.v > b.v || (a.v === b.v && a.by > b.by);
}
function removeMember(snap, id, byId = id, presentIds = null) {
    if (!snap || !findMember(snap, id)) return null;
    const members = snap.members.filter(m => m.id !== id);
    if (members.length === 0) return null;
    let leader = snap.leader;
    if (!members.some(m => m.id === leader)) {
        const present = presentIds
            ? members.filter(m => typeof presentIds.has === "function"
                ? presentIds.has(m.id)
                : Array.isArray(presentIds) && presentIds.includes(m.id))
            : [];
        const pool = present.length ? present : members;
        leader = pool.reduce((a, b) => (b.seq < a.seq ? b : a)).id;
    }
    const lead = members.some(m => m.id === Number(snap.lead)) ? Number(snap.lead) : 0;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, leader, lead, members };
}
function withoutMember(snap, id, byId = id, presentIds = null) {
    return removeMember(snap, id, byId, presentIds);
}
function leaderOf(snap, presentIds) {
    const present = snap.members.filter(m => presentIds.has(m.id));
    if (present.length === 0) return snap.leader;
    if (present.some(m => m.id === snap.leader)) return snap.leader;
    return present.reduce((a, b) => (b.seq < a.seq ? b : a)).id;
}
function escortOf(snap) {
    const id = Number(snap?.lead) || 0;
    return id ? findMember(snap, id) : null;
}
function setEscort(snap, id, byId) {
    if (!snap) return null;
    const next = Number(id) || 0;
    if (next !== 0 && !findMember(snap, next)) return null;
    if ((Number(snap.lead) || 0) === next) return null;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, lead: next };
}
function updateMember(snap, id, patch, byId) {
    if (!snap) return null;
    const idx = snap.members.findIndex(m => m.id === id);
    if (idx < 0) return null;
    const merged = sanitizeMember({ ...snap.members[idx], ...patch, id }, idx);
    if (!merged) return null;
    const members = [...snap.members];
    members[idx] = merged;
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId, members };
}
function moveMember(snap, id, delta, byId) {
    if (!snap || !delta) return null;
    const sorted = [...snap.members].sort((a, b) => a.order - b.order || a.id - b.id);
    const idx = sorted.findIndex(m => m.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= sorted.length) return null;
    [sorted[idx], sorted[target]] = [sorted[target], sorted[idx]];
    const members = sorted.map((m, i) => ({ ...m, order: i }));
    return { ...snap, v: snap.v + 1, ts: Date.now(), by: byId ?? id, members };
}

function snapshotOfCharacter(C) {
    const item = C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME);
    const snap = parseSnapshot(item?.Property?.[TIETIE_PROPERTY_KEY]);
    if (!snap) return null;
    return findMember(snap, Number(C.MemberNumber)) ? snap : null;
}
function scanRoomGroups() {
    const byGid = new Map();
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    for (const C of list) {
        const snap = snapshotOfCharacter(C);
        if (!snap) continue;
        const prev = byGid.get(snap.gid);
        const better = !prev || snap.v > prev.snap.v
            || (snap.v === prev.snap.v && snap.by > prev.snap.by);
        if (better) byGid.set(snap.gid, { snap, ownerId: Number(C.MemberNumber) });
    }
    return [...byGid.values()];
}
function readOwnSnapshot(item) {
    return parseSnapshot(item?.Property?.[TIETIE_PROPERTY_KEY]);
}
function broadcastSnapshot(target, source = null) {
    if (typeof ServerSend !== "function") return;
    const snap = readOwnSnapshot(source ?? ownItem());
    if (!snap) return;
    const msg = {
        Content: TIETIE_MSG_GROUP,
        Type: "Hidden",
        Dictionary: [snap],
    };
    if (typeof target === "number") msg.Target = target;
    try { ServerSend("ChatRoomChat", msg); } catch (e) { Logger.warn("[Tietie] 广播失败:", e); }
}
function requestGroupSync() {
    if (typeof ServerSend !== "function") return;
    const snap = readOwnSnapshot(ownItem());
    if (!snap) return;
    try {
        ServerSend("ChatRoomChat", {
            Content: TIETIE_MSG_SYNC,
            Type: "Hidden",
            Dictionary: [{ gid: snap.gid }],
        });
    } catch (e) { Logger.warn("[Tietie] 请求同步失败:", e); }
}
function tietieItemOn(C) {
    return C?.Appearance?.find(i => i?.Asset?.Name === TIETIE_ASSET_NAME
        && i.Asset?.Group?.Name === TIETIE_GROUP) ?? null;
}
function writeSnapshotKey(target, snap) {
    if (!target) return;
    target.Property ??= {};
    if (snap) target.Property[TIETIE_PROPERTY_KEY] = serializeSnapshot(snap);
    else delete target.Property[TIETIE_PROPERTY_KEY];
}
function copySnapshotKey(from, to) {
    if (!from || !to || from === to) return;
    to.Property ??= {};
    if (from.Property && Object.prototype.hasOwnProperty.call(from.Property, TIETIE_PROPERTY_KEY)) {
        to.Property[TIETIE_PROPERTY_KEY] = from.Property[TIETIE_PROPERTY_KEY];
    } else {
        delete to.Property[TIETIE_PROPERTY_KEY];
    }
}
function writeOwnSnapshot(item, snap, { broadcast = false, owner = null, beacon = false } = {}) {
    if (!item) return false;
    const C = owner ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    const live = tietieItemOn(C);
    const target = live ?? item;
    writeSnapshotKey(item, snap);
    writeSnapshotKey(target, snap);
    try { syncItemToServer(target, owner, { beacon }); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    if (broadcast) broadcastSnapshot(undefined, target);
    return true;
}
function writeOwnSnapshotLocal(item, snap) {
    if (!item) return false;
    writeSnapshotKey(item, snap);
    const live = tietieItemOn(typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    writeSnapshotKey(live, snap);
    return true;
}
function commitOwnSnapshot(item, owner = null) {
    if (!item) return false;
    const C = owner ?? (typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null);
    const live = tietieItemOn(C);
    const target = live ?? item;
    copySnapshotKey(item, target);
    try { syncItemToServer(target, C, { beacon: true }); } catch (e) { Logger.error("[Tietie] 同步道具失败:", e); }
    broadcastSnapshot(undefined, target);
    return true;
}
function announce(text) {
    if (!text || typeof ServerSend !== "function") return;
    const dict = typeof CommonGenerateUniqueID === "function"
        ? [{ Tag: "MsgId", MsgId: CommonGenerateUniqueID() }] : [];
    try { ServerSend("ChatRoomChat", { Type: "Emote", Content: text, Dictionary: dict }); }
    catch (e) { Logger.warn("[Tietie] 播报失败:", e); }
}
function ownItem() {
    const focus = typeof DialogFocusItem !== "undefined" ? DialogFocusItem : null;
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    const live = tietieItemOn(C);
    if (live && (!focus || focus?.Asset?.Name !== TIETIE_ASSET_NAME || !C.Appearance?.includes(focus))) {
        return live;
    }
    if (focus?.Asset?.Name === TIETIE_ASSET_NAME) return focus;
    return live;
}
function playerItem() {
    const C = typeof Player !== "undefined" ? Player : null;
    return tietieItemOn(C);
}
function characterInGroup(C, gid) {
    const own = snapshotOfCharacter(C);
    return !!own && own.gid === gid;
}
let roomGraceUntil = 0;
const INVALID_GRACE_MS = 1500;
const invalidSince = new Map();
function beginTietieRoomGrace(ms = 5000) {
    roomGraceUntil = Date.now() + ms;
}
function isTietieRoomGraceActive() {
    return Date.now() < roomGraceUntil;
}
const LEFT_KEY = "SCA_tietie_left";
function noteTietieRemoved(C, item) {
    const me = Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0);
    if (!me || Number(C?.MemberNumber) !== me) return;
    const snap = readOwnSnapshot(item);
    if (!snap) return;
    try {
        localStorage.setItem(LEFT_KEY, JSON.stringify({ member: me, gid: snap.gid, at: Date.now() }));
    } catch {  }
    if (typeof ServerSend === "function") {
        try {
            ServerSend("ChatRoomChat", {
                Content: TIETIE_MSG_LEAVE,
                Type: "Hidden",
                Dictionary: [{ gid: snap.gid, id: me }],
            });
        } catch {  }
    }
}
function clearTietieLeftMarker() {
    try { localStorage.removeItem(LEFT_KEY); } catch {  }
}
function leftGidFor(me) {
    try {
        const marker = JSON.parse(localStorage.getItem(LEFT_KEY) || "null");
        return marker && Number(marker.member) === me ? marker.gid : null;
    } catch { return null; }
}
function pruneLostMembers(snap) {
    if (!snap) return null;
    if (typeof ServerPlayerIsInChatRoom === "function" && !ServerPlayerIsInChatRoom()) return snap;
    const list = typeof ChatRoomCharacter === "undefined" ? null : ChatRoomCharacter;
    if (!Array.isArray(list)) return snap;
    const now = Date.now();
    const roomGrace = now < roomGraceUntil;
    const members = snap.members.filter((m) => {
        const C = list.find(c => Number(c.MemberNumber) === m.id);
        if (!C) { invalidSince.delete(m.id); return true; }
        if (characterInGroup(C, snap.gid)) { invalidSince.delete(m.id); return true; }
        if (roomGrace) return true;
        if (m.id === snap.leader) return false;
        const since = invalidSince.get(m.id) ?? now;
        invalidSince.set(m.id, since);
        return now - since < INVALID_GRACE_MS;
    });
    if (members.length === snap.members.length) return snap;
    if (members.length === 0) return null;
    const leader = members.some(m => m.id === snap.leader) ? snap.leader : members[0].id;
    const lead = members.some(m => m.id === Number(snap.lead)) ? Number(snap.lead) : 0;
    return {
        ...snap,
        v: snap.v + 1,
        ts: Date.now(),
        by: Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0) || snap.by,
        leader,
        lead,
        members,
    };
}
function prunePlayerSnapshot() {
    const item = playerItem();
    if (!item) return false;
    const mine = readOwnSnapshot(item);
    const pruned = pruneLostMembers(mine);
    if (pruned === mine) return false;
    writeOwnSnapshot(item, pruned, { owner: typeof Player !== "undefined" ? Player : null });
    if (pruned) broadcastSnapshot(undefined, item);
    const removed = pruned ? mine.members.length - pruned.members.length : mine.members.length;
    Logger.info(`[Tietie] 已移除 ${removed} 名已摘道具的成员`);
    return true;
}
function adoptLatestRoomSnapshot(item, { preferLeader = false } = {}) {
    const target = item ?? playerItem();
    if (!target) return false;
    const me = Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0);
    if (!Number.isInteger(me) || me <= 0) return false;
    const mine = readOwnSnapshot(target);
    if (mine && !findMember(mine, me)) return false;
    const roomGroups = scanRoomGroups();
    if (mine) {
        const newest = latestSnapshot(roomGroups
            .filter(g => g.snap.gid === mine.gid)
            .map(g => g.snap));
        if (newest && !findMember(newest, me) && isNewerSnapshot(newest, mine)) {
            writeOwnSnapshot(target, null, { owner: typeof Player !== "undefined" ? Player : null });
            Logger.info("[Tietie] 已被移出组，清空本地快照");
            return true;
        }
    }
    const soloMine = !!mine && mine.members.length === 1 && !!findMember(mine, me);
    const leftGid = mine ? null : leftGidFor(me);
    const groups = roomGroups.filter(g => findMember(g.snap, me) && g.snap.gid !== leftGid);
    let best = null;
    let leaderPicked = false;
    if (preferLeader) {
        const leaderSnaps = groups
            .filter(g => Number(g.ownerId) === Number(g.snap.leader))
            .filter(g => !mine || g.snap.gid === mine.gid)
            .map(g => g.snap);
        best = latestSnapshot(leaderSnaps);
        leaderPicked = !!best;
    }
    if (!best) best = latestSnapshot(groups.map(g => g.snap));
    if (!best) return false;
    if (leaderPicked && mine && best.v === mine.v && best.ts === mine.ts && best.by === mine.by) return false;
    if (mine && mine.gid !== best.gid) {
        if (preferLeader) return false;
        if (!soloMine || best.members.length < 2) return false;
        if ((Number(best.ts) || 0) < (Number(mine.ts) || 0)) return false;
    } else if (mine && !leaderPicked
        && !(best.v > mine.v || (best.v === mine.v && best.by > mine.by))) {
        return false;
    }
    const adopted = leaderPicked
        ? { ...best, v: Math.max(best.v, mine?.v ?? 0) + 1, ts: Date.now(), by: me }
        : best;
    writeOwnSnapshot(target, adopted, { owner: typeof Player !== "undefined" ? Player : null });
    Logger.info(`[Tietie] 采纳房间内${leaderPicked ? "组长" : "较新"}快照 v${adopted.v}${mine ? `（本地 v${mine.v}）` : ""}`);
    return true;
}

let managedListIds = new Set();
let managedHolderId = 0;
let absentLeadId = 0;
let absentLeadSince = 0;
const LEAD_GRACE_MS = 15_000;
let pendingLeadId = 0;
let pendingLeadUntil = 0;
const PENDING_LEAD_MS = 8_000;
let syncing = false;
const debugEvents = [];
function noteLeashEvent(type, data = {}) {
    debugEvents.push({ at: Date.now(), type, ...data });
    if (debugEvents.length > 40) debugEvents.shift();
}
function playerId$1() {
    return Number(globalThis.Player?.MemberNumber) || 0;
}
function roomMemberIds() {
    const list = globalThis.ChatRoomCharacter;
    if (!Array.isArray(list)) return new Set();
    return new Set(list.map(C => Number(C?.MemberNumber)).filter(Number.isInteger));
}
function leashList() {
    const list = globalThis.ChatRoomLeashList;
    return Array.isArray(list) ? list : null;
}
function refreshLeash() {
    if (typeof globalThis.CharacterRefreshLeash === "function" && globalThis.Player) {
        try { globalThis.CharacterRefreshLeash(globalThis.Player); }
        catch (e) { Logger.warn("[Tietie] 刷新牵引状态失败:", e); }
    }
}
function clearHolder() {
    if (managedHolderId && globalThis.ChatRoomLeashPlayer === managedHolderId) {
        globalThis.ChatRoomLeashPlayer = null;
        refreshLeash();
    }
    managedHolderId = 0;
}
function setHolder(id) {
    if (globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing === false) {
        clearHolder();
        return;
    }
    const current = Number(globalThis.ChatRoomLeashPlayer) || 0;
    if (current === id) return;
    if (current && current !== managedHolderId) return;
    managedHolderId = id;
    globalThis.ChatRoomLeashPlayer = id;
    refreshLeash();
    if (globalThis.ChatRoomLeashPlayer !== id) managedHolderId = 0;
}
function removeManagedFromList(keep = new Set()) {
    const list = leashList();
    if (!list) { managedListIds.clear(); return; }
    for (const id of [...managedListIds]) {
        if (keep.has(id)) continue;
        const idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1);
        managedListIds.delete(id);
    }
}
function syncTietieLeash() {
    if (syncing || !globalThis.ChatRoomData) return;
    syncing = true;
    try {
        syncTietieLeashInner();
    } finally {
        syncing = false;
    }
}
function syncTietieLeashInner() {
    const me = playerId$1();
    const own = readOwnSnapshot(playerItem());
    let snap = own;
    try {
        const best = latestSnapshot(scanRoomGroups()
            .filter(g => findMember(g.snap, me))
            .map(g => g.snap));
        if (best && (!own || best.v > own.v || (best.v === own.v && best.by > own.by))) snap = best;
    } catch (e) { Logger.warn("[Tietie] 扫描带队快照失败:", e); }
    if (!me || !snap || !findMember(snap, me)) {
        clearHolder();
        removeManagedFromList();
        return;
    }
    const lead = Number(snap.lead) || 0;
    const leadMember = lead ? findMember(snap, lead) : null;
    const present = roomMemberIds();
    const leadPresent = !!leadMember && present.has(lead);
    if (leadMember && lead !== me) {
        if (leadPresent) {
            absentLeadId = 0;
            absentLeadSince = 0;
            setHolder(lead);
        } else if (managedHolderId === lead) {
            if (absentLeadId !== lead) {
                absentLeadId = lead;
                absentLeadSince = Date.now();
            }
            if (Date.now() - absentLeadSince < LEAD_GRACE_MS) setHolder(lead);
            else clearHolder();
        } else {
            clearHolder();
        }
    } else {
        absentLeadId = 0;
        absentLeadSince = 0;
        clearHolder();
    }
    const wanted = new Set();
    if (leadMember && lead === me) {
        for (const m of snap.members) {
            if (m.id !== me) wanted.add(m.id);
        }
    }
    removeManagedFromList(wanted);
    const list = leashList();
    if (!list) return;
    for (const id of wanted) {
        if (list.includes(id)) continue;
        list.push(id);
        managedListIds.add(id);
    }
}
function debugTietieLeash() {
    const snap = readOwnSnapshot(playerItem());
    const me = playerId$1();
    const present = [...roomMemberIds()];
    const lead = Number(snap?.lead) || 0;
    return {
        room: globalThis.ChatRoomData?.Name ?? null,
        me,
        gid: snap?.gid ?? null,
        members: snap?.members?.map(m => m.id) ?? [],
        lead,
        leadPresent: !!lead && present.includes(lead),
        present,
        list: Array.isArray(globalThis.ChatRoomLeashList) ? [...globalThis.ChatRoomLeashList] : null,
        managedList: [...managedListIds],
        holder: globalThis.ChatRoomLeashPlayer,
        managedHolder: managedHolderId,
        pendingLead: pendingLeadId,
        allowLeashing: globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing,
        events: [...debugEvents],
    };
}
function setupTietieLeash(hooks) {
    if (typeof globalThis.ChatRoomAttemptLeave === "function") {
        hooks.hookFunction("ChatRoomAttemptLeave", 0, (args, next) => {
            const ret = next(args);
            if (!globalThis.ChatRoomData && managedHolderId
                && globalThis.ChatRoomLeashPlayer === managedHolderId) {
                globalThis.ChatRoomLeashPlayer = null;
                managedHolderId = 0;
            }
            return ret;
        });
    }
    if (typeof globalThis.ChatRoomCanLeave === "function") {
        hooks.hookFunction("ChatRoomCanLeave", 0, (args, next) => {
            if (!managedHolderId || globalThis.ChatRoomLeashPlayer !== managedHolderId) return next(args);
            const holder = globalThis.ChatRoomLeashPlayer;
            globalThis.ChatRoomLeashPlayer = null;
            try { return next(args); }
            finally { globalThis.ChatRoomLeashPlayer = holder; }
        });
    }
    hooks.hookFunction("ChatRoomCanBeLeashedBy", 0, (args, next) => {
        const [source, C] = args;
        const snap = snapshotOfCharacter(C);
        if (!snap) return next(args);
        if (Number(source) === 0) return next(args);
        const sourceId = Number(source);
        if (pendingLeadId && sourceId === pendingLeadId && Date.now() < pendingLeadUntil) {
            return next(args);
        }
        const lead = Number(snap.lead) || 0;
        if (!lead || sourceId !== lead) return false;
        return next(args);
    });
    const events = [
        "ChatRoomSync",
        "ChatRoomSyncMemberJoin",
        "ChatRoomSyncMemberLeave",
        "ChatRoomSyncItem",
        "ChatRoomCharacterUpdate",
        "ChatRoomSyncCharacter",
    ];
    for (const event of events) {
        if (typeof globalThis[event] !== "function") continue;
        hooks.hookFunction(event, 20, (args, next) => {
            const ret = next(args);
            try { syncTietieLeash(); }
            catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
            return ret;
        });
    }
    if (typeof globalThis.ChatRoomPingLeashedPlayers === "function") {
        hooks.hookFunction("ChatRoomPingLeashedPlayers", 0, (args, next) => {
            try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 进房同步带队失败:", e); }
            const before = leashList();
            if (before?.length) noteLeashEvent("ping", { room: globalThis.ChatRoomData?.Name ?? null, list: [...before] });
            const ret = next(args);
            const after = leashList();
            if (after?.length) Logger.info(`[Tietie] 发送 leash beep -> ${after.join(",")}`);
            return ret;
        });
    }
    if (typeof globalThis.ServerAccountBeep === "function") {
        hooks.hookFunction("ServerAccountBeep", 0, (args, next) => {
            const data = args?.[0];
            if (data?.BeepType === "Leash") {
                const sender = Number(data.MemberNumber) || 0;
                const me = playerId$1();
                const snap = readOwnSnapshot(playerItem());
                const lead = Number(snap?.lead) || 0;
                const member = !!snap && !!findMember(snap, me) && !!findMember(snap, sender);
                const accepted = !!sender && sender !== me && member
                    && (!lead || lead === sender)
                    && globalThis.Player?.OnlineSharedSettings?.AllowPlayerLeashing !== false;
                noteLeashEvent("beep", {
                    sender, room: data.ChatRoomName ?? null, lead, member, accepted,
                    holder: globalThis.ChatRoomLeashPlayer,
                });
                Logger.info(`[Tietie] 收到 leash beep #${sender} room=${data.ChatRoomName} holder=${globalThis.ChatRoomLeashPlayer}`);
                if (accepted) {
                    pendingLeadId = sender;
                    pendingLeadUntil = Date.now() + PENDING_LEAD_MS;
                    globalThis.ChatRoomLeashPlayer = sender;
                    managedHolderId = sender;
                    noteLeashEvent("beep-accept", { sender });
                    try {
                        const mine = readOwnSnapshot(playerItem());
                        if (mine && Number(mine.lead) !== sender) {
                            const next = {
                                ...mine,
                                v: (Number(mine.v) || 0) + 1,
                                ts: Date.now(),
                                by: me,
                                lead: sender,
                            };
                            writeOwnSnapshot(playerItem(), next, { owner: globalThis.Player, broadcast: true });
                            noteLeashEvent("beep-lead", { sender, v: next.v });
                        }
                    } catch (e) { Logger.warn("[Tietie] 采纳带队 beep 失败:", e); }
                }
            }
            return next(args);
        });
    }
}

const P = TIETIE_PANEL;
const ROWS_PER_PAGE = 5;
const MEMBER_ROWS_PER_PAGE = 10;
const CX = P.x + P.w / 2;
const TITLE_Y = P.y + 30;
const SUB_Y = P.y + 80;
const CONTENT_Y = P.y + 120;
const FOOTER_Y = P.y + P.h - 70;
const MESSAGE_Y = P.y + P.h - 110;
const PIVOTS = [
    { key: "pivot_feet", px: 250, py: 1000 },
    { key: "pivot_chest", px: 250, py: 600 },
    { key: "pivot_head", px: 250, py: 260 },
];
const ui = { view: "root", groups: [], candidates: [], message: "", page: 0, groupPage: 0, selected: null };
let pendingEdit = null;
function markPendingEdit(item) {
    if (!item) return;
    const owner = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    pendingEdit = { item, owner };
}
function commitPendingEdit() {
    const pending = pendingEdit;
    if (!pending) return;
    pendingEdit = null;
    try { commitOwnSnapshot(pending.item, pending.owner); }
    catch (e) { Logger.warn("[Tietie] 提交编辑失败:", e); }
}
function resetTietieUi() {
    commitPendingEdit();
    ui.view = "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.groupPage = 0;
    ui.selected = null;
}
function openTietieDialog(item) {
    commitPendingEdit();
    adoptLatestRoomSnapshot(playerItem());
    prunePlayerSnapshot();
    const beforePrune = readOwnSnapshot(item);
    const afterPrune = pruneLostMembers(beforePrune);
    if (afterPrune !== beforePrune) writeOwnSnapshot(item, afterPrune, { broadcast: true });
    const own = readOwnSnapshot(item);
    ui.view = own && findMember(own, myId()) ? "group" : "root";
    ui.groups = [];
    ui.candidates = [];
    ui.message = "";
    ui.page = 0;
    ui.groupPage = 0;
    ui.selected = null;
    if (own) requestGroupSync();
}
function tietieFocusMemberId() {
    return ui.view === "edit" && Number.isInteger(ui.selected) ? ui.selected : 0;
}
function getTietieEditState() {
    if (ui.view !== "edit") return null;
    const item = ownItem();
    const own = readOwnSnapshot(item);
    if (!item || !own || !findMember(own, ui.selected)) return null;
    return { item, selected: ui.selected };
}
function applyTietieMemberPatch(patch) {
    const state = getTietieEditState();
    if (!state) return false;
    const own = readOwnSnapshot(state.item);
    const next = updateMember(own, state.selected, patch, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(state.item, next);
    markPendingEdit(state.item);
    return true;
}
function handleTietieWheelRows(x, y, delta) {
    if (ui.view !== "edit") return false;
    if (x < P.x + 16 || x > P.x + P.w - 16) return false;
    const step = delta < 0 ? 1 : -1;
    for (let row = 0; row <= 6; row++) {
        if (Math.abs(y - rowY(row)) > 24) continue;
        if (row === 3) return moveSelected(ownItem(), step);
        if (row === 4 || row === 5) return false;
        const state = getTietieEditState();
        if (!state) return false;
        const m = findMember(readOwnSnapshot(state.item), state.selected);
        if (!m) return false;
        if (row === 0) return applyTietieMemberPatch({ dx: m.dx + step * 10 });
        if (row === 1) return applyTietieMemberPatch({ dy: m.dy + step * 10 });
        if (row === 6) return applyTietieMemberPatch({ rotation: normalizeAngle(m.rotation + step * 5) });
        return applyTietieMemberPatch({ zoom: Math.round((m.zoom + step * 0.1) * 100) / 100 });
    }
    return false;
}
function myId() {
    const C = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    return Number(C?.MemberNumber) || 0;
}
function playerId() {
    return Number(typeof Player !== "undefined" ? Player?.MemberNumber : 0) || 0;
}
function memberName(id) {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    const C = list.find(c => Number(c.MemberNumber) === id);
    return C ? (C.Nickname || C.Name || `#${id}`) : `#${id}`;
}
function clickButton(x, y, w, h) {
    return typeof MouseIn === "function" && MouseIn(x, y, w, h);
}
function roomCharacterIds() {
    const list = typeof ChatRoomCharacter === "undefined" ? null : ChatRoomCharacter;
    if (!Array.isArray(list)) return new Set();
    return new Set(list
        .map(C => Number(C?.MemberNumber))
        .filter(Number.isInteger));
}
function absentMembers(own) {
    if (!own || !Array.isArray(ChatRoomCharacter)) return [];
    const present = roomCharacterIds();
    return own.members
        .filter(m => !present.has(Number(m.id)))
        .sort((a, b) => a.order - b.order || a.id - b.id);
}
function orderedMembers(own) {
    return [...own.members].sort((a, b) => a.order - b.order || a.id - b.id);
}
const PANEL_BG = "rgba(12, 16, 26, 0.78)";
const PANEL_BORDER = "rgba(255, 255, 255, 0.16)";
const CARD_BG = "rgba(255, 255, 255, 0.07)";
const CARD_HOVER = "rgba(77, 208, 225, 0.24)";
const CARD_BORDER = "rgba(255, 255, 255, 0.10)";
const NEUTRAL = "rgba(255, 255, 255, 0.12)";
const NEUTRAL_HOVER = "rgba(255, 255, 255, 0.24)";
const ACCENT = "#4DD0E1";
const ACCENT_HOVER = "#80DEEA";
const GOLD = "#FFC857";
const PINK = "#F06292";
const PINK_HOVER = "#F48FB1";
const DARK_TEXT = "#10222A";
function fillRoundRect(x, y, w, h, r, fill, stroke = null) {
    const ctx = MainCanvas;
    const rr = Math.min(r, w / 2, h / 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
    ctx.restore();
}
function drawTextAt(text, x, y, color, size, align = "left", maxWidth = 0, outline = null) {
    const ctx = MainCanvas;
    ctx.save();
    ctx.font = CommonGetFont(String(size));
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    if (outline) { ctx.fillStyle = outline; ctx.fillText(text, x + 1, y + 1, maxWidth || undefined); }
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth || undefined);
    ctx.restore();
}
function drawCard(x, y, w, h) {
    const over = MouseIn(x, y, w, h);
    fillRoundRect(x, y, w, h, 9, over ? CARD_HOVER : CARD_BG, over ? ACCENT : CARD_BORDER);
}
function drawPillButton(x, y, w, h, label, base, hover, textColor = DARK_TEXT, active = false, fontSize = null) {
    const over = MouseIn(x, y, w, h);
    const fill = active ? ACCENT : over ? hover : base;
    fillRoundRect(x, y, w, h, h / 2, fill, "rgba(0, 0, 0, 0.35)");
    const color = active ? DARK_TEXT : textColor;
    if (fontSize) drawTextAt(label, x + w / 2, y + h / 2 + 1, color, fontSize, "center", w - 24);
    else DrawTextFit(label, x + w / 2, y + h / 2 + 1, w - 24, color);
}
function drawTag(label, x, y, color) {
    const w = label.length > 2 ? 76 : 58;
    fillRoundRect(x, y + 6, w, 20, 10, color);
    drawTextAt(label, x + w / 2, y + 17, "#161006", 16, "center", w - 10);
    return w + 6;
}
function drawCountBadge(text) {
    const x = P.x + P.w - 138;
    const y = P.y + 16;
    fillRoundRect(x, y, 108, 32, 16, "rgba(77, 208, 225, 0.16)", "rgba(77, 208, 225, 0.60)");
    DrawTextFit(text, x + 54, y + 17, 88, ACCENT);
}
function drawPanel() {
    fillRoundRect(P.x, P.y, P.w, P.h, 20, PANEL_BG, PANEL_BORDER);
    fillRoundRect(P.x + 14, P.y + 18, 4, P.h - 36, 2, "rgba(77, 208, 225, 0.35)");
}
function refreshGroupList() {
    const own = readOwnSnapshot(ownItem());
    ui.groups = scanRoomGroups().filter(g => {
        if (!findMember(g.snap, myId())) return true;
        if (!own || own.gid !== g.snap.gid) return true;
        return !findMember(own, myId());
    });
}
const LABEL_X = P.x + 180;
const MINUS_X = P.x + 290;
const VALUE_X = P.x + 470;
const PLUS_X = P.x + 570;
const STEP_W = 80;
const VALUE_W = 160;
const rowY = (i) => CONTENT_Y + i * 50;
const groupRowY = (i) => CONTENT_Y + i * 36;
function drawTietieDialog(item) {
    const own = readOwnSnapshot(item);
    if ((ui.view === "group" || ui.view === "edit" || ui.view === "manage")
        && !(own && findMember(own, myId()))) {
        commitPendingEdit();
        ui.view = "root";
    }
    if (ui.view === "edit" && !(own && findMember(own, ui.selected))) {
        commitPendingEdit();
        ui.view = "group";
    }
    drawPanel();
    if (ui.view === "join") drawJoinView();
    else if (ui.view === "pull") drawPullView();
    else if (ui.view === "manage") drawManageView(own);
    else if (ui.view === "edit") drawEditView(own);
    else if (ui.view === "group") drawGroupView(own);
    else drawRootView();
    if (ui.message) DrawTextFit(ui.message, CX, MESSAGE_Y, P.w - 80, "Pink", "Black");
}
function drawRootView() {
    DrawTextFit(t$2("customTietie.title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    drawPillButton(P.x + 60, CONTENT_Y, 300, 80, t$2("customTietie.create"), ACCENT, ACCENT_HOVER, DARK_TEXT);
    drawPillButton(P.x + 400, CONTENT_Y, 300, 80, t$2("customTietie.join"), GOLD, "#FFD98A", "#231800");
    DrawTextFit(t$2("customTietie.hint_root"), CX, CONTENT_Y + 170, P.w - 80, "rgba(205, 215, 225, 0.9)", "Black");
}
function drawJoinView() {
    DrawTextFit(t$2("customTietie.join_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    if (ui.groups.length === 0) {
        DrawTextFit(t$2("customTietie.no_groups"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    const view = paginate(ui.groups, ui.page, ROWS_PER_PAGE);
    view.items.forEach(drawJoinRow);
    drawPager(view.pages, view.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t$2("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawJoinRow(g, i) {
    const m = g.snap;
    const x = P.x + 30;
    const y = CONTENT_Y + i * 54;
    const w = P.w - 60;
    drawCard(x, y, w, 48);
    drawTextAt(m.name, x + 16, y + 24, "#FFFFFF", 26, "left", 260);
    drawTextAt(`${t$2("customTietie.leader")} ${memberName(m.leader)}`,
        x + 300, y + 24, "rgba(205, 215, 225, 0.8)", 20, "left", 260);
    drawTextAt(`${m.members.length}/${TIETIE_MAX_MEMBERS}`, x + w - 16, y + 24, ACCENT, 24, "right");
}
function paginate(list, page, perPage) {
    const pages = Math.max(1, Math.ceil(list.length / perPage));
    const current = Math.min(Math.max(0, page), pages - 1);
    return { pages, page: current, items: list.slice(current * perPage, current * perPage + perPage) };
}
function drawPagerArrows(pages, page) {
    if (page > 0) drawPillButton(P.x + P.w - 180, FOOTER_Y, 56, 56, "◀", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    if (page < pages - 1) drawPillButton(P.x + P.w - 100, FOOTER_Y, 56, 56, "▶", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawPager(pages, page) {
    if (pages <= 1) return;
    DrawTextFit(`${page + 1}/${pages}`, CX, FOOTER_Y + 28, 120, "rgba(205, 215, 225, 0.9)", "Black");
    drawPagerArrows(pages, page);
}
function clickPager(pages, page) {
    if (page > 0 && clickButton(P.x + P.w - 180, FOOTER_Y, 56, 56)) return page - 1;
    if (page < pages - 1 && clickButton(P.x + P.w - 100, FOOTER_Y, 56, 56)) return page + 1;
    return null;
}
const GROUP_ESCORT_Y = TITLE_Y + 34;
const GROUP_HINT_Y = GROUP_ESCORT_Y + 28;
function drawGroupView(own) {
    if (!own) { drawRootView(); return; }
    drawTextAt(own.name, CX, TITLE_Y, "#FFFFFF", 27, "center", P.w - 300, "Black");
    drawCountBadge(`${own.members.length}/${TIETIE_MAX_MEMBERS}`);
    const escort = escortOf(own);
    drawTextAt(`${t$2("customTietie.escort")}: ${escort ? memberName(escort.id) : t$2("customTietie.escort_none")}`,
        CX, GROUP_ESCORT_Y, escort ? ACCENT : "rgba(205, 215, 225, 0.9)", 21, "center", P.w - 120, "Black");
    drawTextAt(t$2("customTietie.hint_group"), CX, GROUP_HINT_Y, "rgba(205, 215, 225, 0.9)", 19, "center", P.w - 120, "Black");
    const view = paginate(orderedMembers(own), ui.groupPage, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => drawMemberRow(m, i, view.page * MEMBER_ROWS_PER_PAGE + i + 1, own));
    drawPillButton(P.x + 30, FOOTER_Y, 140, 56, t$2("customTietie.manage"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    drawPillButton(CX - 202, FOOTER_Y, 180, 56, t$2("customTietie.leave"), PINK, PINK_HOVER, "#2A0713");
    drawPillButton(CX + 22, FOOTER_Y, 130, 56, t$2("customTietie.pull"), ACCENT, ACCENT_HOVER, DARK_TEXT);
    if (view.pages > 1) {
        DrawTextFit(`${view.page + 1}/${view.pages}`, P.x + P.w - 204, FOOTER_Y + 29, 38, "rgba(205, 215, 225, 0.9)", "Black");
        drawPagerArrows(view.pages, view.page);
    }
}
function drawMemberRow(m, row, number, own) {
    const x = P.x + 30;
    const y = groupRowY(row);
    const w = P.w - 60;
    const leader = m.id === own.leader;
    drawCard(x, y, w, 32);
    fillRoundRect(x + 6, y + 5, 22, 22, 11, leader ? GOLD : "rgba(255, 255, 255, 0.14)");
    DrawTextFit(String(number), x + 17, y + 17, 18, leader ? "#231800" : "#FFFFFF");
    drawTextAt(memberName(m.id), x + 38, y + 17, "#FFFFFF", 24, "left", 240);
    drawTextAt(`#${m.id}`, x + 286, y + 17, "rgba(205, 215, 225, 0.70)", 19, "left", 100);
    let tagX = x + 400;
    if (leader) tagX += drawTag(t$2("customTietie.leader"), tagX, y, GOLD);
    if (m.id === playerId()) drawTag(t$2("customTietie.me_tag").replace(/[（）()]/g, ""), tagX, y, "#FF8AA8");
    if (roomCharacterIds().has(m.id) || Number(own.lead) === m.id) {
        const active = Number(own.lead) === m.id;
        drawPillButton(x + w - 96, y, 96, 32,
            active ? t$2("customTietie.escort_active") : t$2("customTietie.escort"),
            active ? ACCENT : NEUTRAL, active ? ACCENT_HOVER : NEUTRAL_HOVER,
            active ? DARK_TEXT : "#FFFFFF", false, 20);
    }
}
function drawManageView(own) {
    if (!own) { drawRootView(); return; }
    DrawTextFit(t$2("customTietie.manage_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    DrawTextFit(t$2("customTietie.manage_hint"), CX, SUB_Y, P.w - 80, "rgba(205, 215, 225, 0.9)", "Black");
    const absent = paginate(absentMembers(own), ui.page, MEMBER_ROWS_PER_PAGE);
    if (absent.items.length === 0) {
        DrawTextFit(t$2("customTietie.manage_empty"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    absent.items.forEach(drawAbsentRow);
    drawPager(absent.pages, absent.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t$2("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawAbsentRow(m, i) {
    const x = P.x + 30;
    const y = groupRowY(i);
    const w = P.w - 60;
    drawCard(x, y, w, 32);
    drawTextAt(memberName(m.id), x + 16, y + 16, "#FFFFFF", 23, "left", 220);
    drawTextAt(`#${m.id}`, x + 250, y + 16, "rgba(205, 215, 225, 0.70)", 18, "left", 100);
    drawTextAt(t$2("customTietie.absent"), x + 360, y + 16, "rgba(255, 154, 168, 0.95)", 19, "left", 160);
    drawPillButton(P.x + P.w - 160, y, 140, 32,
        t$2("customTietie.kick"), PINK, PINK_HOVER, "#2A0713");
}
function refreshCandidates() {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    ui.candidates = list.filter((C) => {
        const id = Number(C.MemberNumber);
        if (!Number.isInteger(id) || id === myId()) return false;
        const wears = C?.Appearance?.some(i => i?.Asset?.Name === TIETIE_ASSET_NAME);
        return wears && !snapshotOfCharacter(C);
    });
}
function drawPullView() {
    DrawTextFit(t$2("customTietie.pull_title"), CX, TITLE_Y, P.w - 40, "White", "Black");
    if (ui.candidates.length === 0) {
        DrawTextFit(t$2("customTietie.pull_empty"), CX, CONTENT_Y + 30, P.w - 80, "Gray", "Black");
    }
    const view = paginate(ui.candidates, ui.page, ROWS_PER_PAGE);
    view.items.forEach(drawCandidateRow);
    drawPager(view.pages, view.page);
    drawPillButton(P.x + 40, FOOTER_Y, 180, 56, t$2("customTietie.back"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawCandidateRow(C, i) {
    const x = P.x + 30;
    const y = CONTENT_Y + i * 54;
    const w = P.w - 60;
    drawCard(x, y, w, 48);
    drawTextAt(C.Nickname || C.Name || `#${C.MemberNumber}`, x + 16, y + 24, "#FFFFFF", 26, "left", 280);
    drawTextAt(`#${C.MemberNumber}`, x + 320, y + 24, "rgba(205, 215, 225, 0.70)", 20, "left", 140);
    drawTextAt(t$2("customTietie.pull"), x + w - 16, y + 24, ACCENT, 22, "right");
}
function drawEditView(own) {
    const m = own && findMember(own, ui.selected);
    if (!m) { drawGroupView(own); return; }
    DrawTextFit(`${memberName(m.id)}  #${m.id}`, CX, TITLE_Y, P.w - 40, "White", "Black");
    DrawTextFit(t$2("customTietie.hint_edit"), CX, SUB_Y, P.w - 80, "Gray", "Black");
    drawNumberRow(0, "X", m.dx);
    drawNumberRow(1, "Y", m.dy);
    drawNumberRow(2, t$2("customTietie.scale"), Number(m.zoom.toFixed(2)));
    drawOrderRow(3, own, m);
    drawPivotRow(4, m);
    drawMirrorRow(5, m);
    drawNumberRow(6, t$2("customTietie.rotation"), `${Math.round(Number(m.rotation) || 0)}°`);
    drawPillButton(CX - 220, FOOTER_Y, 200, 56, t$2("customTietie.reset_position"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    drawPillButton(CX, FOOTER_Y, 220, 56, t$2("customTietie.back_list"), NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawRowHover(row) {
    const y = rowY(row) - 24;
    if (MouseIn(P.x + 20, y, P.w - 40, 48)) {
        fillRoundRect(P.x + 20, y, P.w - 40, 48, 12, "rgba(255, 255, 255, 0.06)");
    }
}
function drawNumberRow(row, label, value) {
    drawRowHover(row);
    DrawTextFit(label, LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "−", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    DrawTextFit(String(value), VALUE_X, rowY(row), VALUE_W, "White", "Black");
    drawPillButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "+", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function drawOrderRow(row, own, m) {
    const n = own.members.length;
    drawRowHover(row);
    DrawTextFit(t$2("customTietie.order"), LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, STEP_W, 40, "▲", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
    DrawTextFit(`${m.order + 1}/${n}`, VALUE_X, rowY(row), VALUE_W, "White", "Black");
    drawPillButton(PLUS_X, rowY(row) - 20, STEP_W, 40, "▼", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF");
}
function pivotButtonLayout() {
    return equalButtonLayout((PLUS_X + STEP_W) - MINUS_X, PIVOTS.length);
}
function drawPivotRow(row, m) {
    drawRowHover(row);
    DrawTextFit(t$2("customTietie.pivot"), LABEL_X, rowY(row), 140, "White", "Black");
    const { btnW, step } = pivotButtonLayout();
    PIVOTS.forEach((p, i) => {
        const active = m.px === p.px && m.py === p.py;
        drawPillButton(MINUS_X + i * step, rowY(row) - 20, btnW, 40, t$2(`customTietie.${p.key}`),
            NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", active);
    });
}
function drawMirrorRow(row, m) {
    drawRowHover(row);
    DrawTextFit(t$2("customTietie.mirror"), LABEL_X, rowY(row), 140, "White", "Black");
    drawPillButton(MINUS_X, rowY(row) - 20, 104, 40, "⇔", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", m.mirror);
    drawPillButton(MINUS_X + 128, rowY(row) - 20, 104, 40, "⇕", NEUTRAL, NEUTRAL_HOVER, "#FFFFFF", m.invert);
}
function handleTietieExitButton() {
    if (typeof MouseIn !== "function" || !MouseIn(1885, 25, 90, 90)) return false;
    if (ui.view === "join") {
        ui.view = "root";
        ui.message = "";
        return true;
    }
    if (ui.view === "pull" || ui.view === "edit" || ui.view === "manage") {
        if (ui.view === "edit") commitPendingEdit();
        ui.view = "group";
        ui.message = "";
        return true;
    }
    return false;
}
function clickTietieDialog(item) {
    if (ui.view === "join") return clickJoinView(item);
    if (ui.view === "pull") return clickPullView(item);
    if (ui.view === "manage") return clickManageView(item);
    if (ui.view === "edit") return clickEditView(item);
    if (ui.view === "group") return clickGroupView(item);
    return clickRootView(item);
}
function clickRootView(item) {
    if (clickButton(P.x + 60, CONTENT_Y, 300, 80)) return createGroup(item);
    if (clickButton(P.x + 400, CONTENT_Y, 300, 80)) { refreshGroupList(); ui.view = "join"; ui.page = 0; return; }
}
function clickJoinView(item) {
    const view = paginate(ui.groups, ui.page, ROWS_PER_PAGE);
    view.items.forEach((g, i) => {
        if (clickButton(P.x + 30, CONTENT_Y + i * 54, P.w - 60, 48)) joinGroup(item, g.snap.gid);
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "root"; ui.message = ""; }
}
function clickGroupView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) return;
    const view = paginate(orderedMembers(own), ui.groupPage, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => {
        const rowX = P.x + 30;
        const rowY = groupRowY(i);
        if ((roomCharacterIds().has(m.id) || Number(own.lead) === m.id)
            && clickButton(rowX + P.w - 60 - 96, rowY, 96, 32)) {
            toggleEscort(item, m.id);
            return;
        }
        if (clickButton(rowX, rowY, P.w - 60, 32)) {
            ui.selected = m.id;
            ui.view = "edit";
        }
    });
    if (clickButton(P.x + 30, FOOTER_Y, 140, 56)) { ui.page = 0; ui.view = "manage"; ui.message = ""; return; }
    if (clickButton(CX - 202, FOOTER_Y, 180, 56)) { leaveGroup(item); return; }
    if (clickButton(CX + 22, FOOTER_Y, 130, 56)) {
        ui.page = 0;
        refreshCandidates();
        ui.view = "pull";
        ui.message = "";
        return;
    }
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) ui.groupPage = nextPage;
}
function clickManageView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    if (!own) { ui.view = "root"; return; }
    const view = paginate(absentMembers(own), ui.page, MEMBER_ROWS_PER_PAGE);
    view.items.forEach((m, i) => {
        if (clickButton(P.x + P.w - 160, groupRowY(i), 140, 32)) kickAbsentMember(item, m.id);
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "group"; ui.message = ""; }
}
function kickAbsentMember(item, targetId) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !findMember(own, targetId)) return;
    const present = roomCharacterIds();
    if (present.has(Number(targetId))) {
        ui.message = t$2("customTietie.err_present");
        return;
    }
    const next = removeMember(own, targetId, playerId(), present);
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t$2("customTietie.announce_kick", [memberName(playerId()), memberName(targetId)]));
    ui.message = "";
    if (!next) ui.view = "root";
}
function clickPullView(item) {
    const view = paginate(ui.candidates, ui.page, ROWS_PER_PAGE);
    view.items.forEach((C, i) => {
        if (clickButton(P.x + 30, CONTENT_Y + i * 54, P.w - 60, 48)) pullMember(item, Number(C.MemberNumber));
    });
    const nextPage = clickPager(view.pages, view.page);
    if (nextPage !== null) { ui.page = nextPage; return; }
    if (clickButton(P.x + 40, FOOTER_Y, 180, 56)) { ui.view = "group"; ui.message = ""; }
}
function pullMember(item, targetId) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !Number.isInteger(targetId)) return;
    const next = withMember(own, targetId, playerId());
    if (!next) { ui.message = t$2("customTietie.err_full", [TIETIE_MAX_MEMBERS]); return; }
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t$2("customTietie.announce_pull", [memberName(myId()), memberName(targetId)]));
    refreshCandidates();
    ui.message = "";
}
function clickEditView(item) {
    const own = readOwnSnapshot(ownItem() ?? item);
    const m = own && findMember(own, ui.selected);
    if (!m) { ui.view = "group"; return; }
    if (clickButton(CX - 220, FOOTER_Y, 200, 56)) { resetSelectedFrame(item); return; }
    if (clickButton(CX, FOOTER_Y, 220, 56)) { commitPendingEdit(); ui.view = "group"; return; }
    if (clickButton(MINUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx - 10 });
    if (clickButton(PLUS_X, rowY(0) - 20, STEP_W, 40)) patchSelected(item, { dx: m.dx + 10 });
    if (clickButton(MINUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy - 10 });
    if (clickButton(PLUS_X, rowY(1) - 20, STEP_W, 40)) patchSelected(item, { dy: m.dy + 10 });
    if (clickButton(MINUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom - 0.1 });
    if (clickButton(PLUS_X, rowY(2) - 20, STEP_W, 40)) patchSelected(item, { zoom: m.zoom + 0.1 });
    if (clickButton(MINUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, -1);
    if (clickButton(PLUS_X, rowY(3) - 20, STEP_W, 40)) moveSelected(item, 1);
    const { btnW, step } = pivotButtonLayout();
    PIVOTS.forEach((p, i) => {
        if (clickButton(MINUS_X + i * step, rowY(4) - 20, btnW, 40)) patchSelected(item, { px: p.px, py: p.py });
    });
    if (clickButton(MINUS_X, rowY(5) - 20, 104, 40)) patchSelected(item, { mirror: !m.mirror });
    if (clickButton(MINUS_X + 128, rowY(5) - 20, 104, 40)) patchSelected(item, { invert: !m.invert });
    if (clickButton(MINUS_X, rowY(6) - 20, STEP_W, 40)) rotateSelected(item, -1);
    if (clickButton(PLUS_X, rowY(6) - 20, STEP_W, 40)) rotateSelected(item, 1);
}
function createGroup(item) {
    const mine = ownItem() ?? item;
    if (!mine) return;
    clearTietieLeftMarker();
    writeOwnSnapshot(mine, createSnapshot(myId(), t$2("customTietie.default_group_name")), { broadcast: true });
    syncTietieLeash();
    announce(t$2("customTietie.announce_create", [memberName(myId())]));
    ui.groupPage = 0;
    ui.view = "group";
    ui.message = "";
}
function joinGroup(item, gid) {
    const mine = ownItem() ?? item;
    const target = latestSnapshot(ui.groups.filter(g => g.snap.gid === gid).map(g => g.snap));
    if (!target) { ui.message = t$2("customTietie.err_gone"); return; }
    const existing = findMember(target, myId());
    const next = existing
        ? { ...target, v: target.v + 1, ts: Date.now(), by: playerId() }
        : withMember(target, myId(), playerId());
    if (!next) { ui.message = t$2("customTietie.err_full", [TIETIE_MAX_MEMBERS]); return; }
    clearTietieLeftMarker();
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t$2("customTietie.announce_join", [memberName(myId())]));
    ui.groupPage = 0;
    ui.view = "group";
    ui.message = "";
}
function leaveGroup(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) { ui.view = "root"; return; }
    const next = withoutMember(own, myId());
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    announce(t$2("customTietie.announce_leave", [memberName(myId())]));
    ui.view = "root";
    ui.message = "";
}
function toggleEscort(item, id) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own || !findMember(own, id)) return;
    const next = setEscort(own, Number(own.lead) === id ? 0 : id, playerId());
    if (!next) return;
    writeOwnSnapshot(mine, next, { broadcast: true });
    syncTietieLeash();
    ui.message = Number(next.lead) === id
        ? t$2("customTietie.escort_set", [memberName(id)])
        : t$2("customTietie.escort_clear");
}
function resetSelectedFrame(item) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    const m = own && findMember(own, ui.selected);
    if (!m) return false;
    const next = updateMember(own, ui.selected, {
        dx: 0,
        dy: 0,
        zoom: 1,
        px: TIETIE_DEFAULT_PIVOT.px,
        py: TIETIE_DEFAULT_PIVOT.py,
        rotation: 0,
        mirror: false,
        invert: false,
    }, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(mine, next);
    markPendingEdit(mine);
    return true;
}
function rotateSelected(item, direction) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    const m = own && findMember(own, ui.selected);
    if (!m) return false;
    patchSelected(item, { rotation: normalizeAngle((Number(m.rotation) || 0) + direction * 15) });
    return true;
}
function patchSelected(item, patch) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return;
    const next = updateMember(own, ui.selected, patch, playerId());
    if (next) {
        writeOwnSnapshotLocal(mine, next);
        markPendingEdit(mine);
    }
}
function moveSelected(item, delta) {
    const mine = ownItem() ?? item;
    const own = readOwnSnapshot(mine);
    if (!own) return false;
    const next = moveMember(own, ui.selected, delta, playerId());
    if (!next) return false;
    writeOwnSnapshotLocal(mine, next);
    markPendingEdit(mine);
    return true;
}

function collectMembers({ snap, characters, grace = false }) {
    if (!snap?.gid || !Array.isArray(snap.members)) return [];
    const members = [];
    const seen = new Set();
    for (const character of characters ?? []) {
        const id = Number(character?.id);
        if (!Number.isInteger(id) || seen.has(id)) continue;
        const gid = typeof character.gid === "string" && character.gid ? character.gid : null;
        if (gid !== null && gid !== snap.gid) continue;
        if (gid === null && !grace) continue;
        const member = snap.members.find((m) => Number(m?.id) === id);
        if (!member) continue;
        seen.add(id);
        members.push(member);
    }
    return members;
}

const ANCHOR_TTL_MS = 400;
const naturalByGid = new Map();
const frameTransformByGid = new Map();
let crossPagePlans = new Map();
let suppressRoomNames = false;
let inRoomCharacterViewDraw = false;
const bodyGeometries = new Map();
let roomSlots = [];
let roomBodies = [];
let frameModel = null;
let roomCharacters$1 = [];
let previewNodes = null;
let previewCharacters = null;
let previewActive = false;
let previewDrawLock = false;
let previewShiftLock = null;
let previewIds = new Set();
let previewNames = new Set();
let wardrobeHidden = false;
let nameCapture = null;
let nameQueue = null;
let nameQueueActive = false;
function syncWardrobePreviewVisibility() {
    if (typeof document === "undefined") return;
    const want = previewActive
        && typeof DialogFocusItem !== "undefined"
        && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME;
    if (want === wardrobeHidden) return;
    wardrobeHidden = want;
    const ids = ["wardrobe-main-canvas", "wardrobe-side-canvas", "wardrobe-slot-grid"];
    for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        el.style.visibility = want ? "hidden" : "";
        el.style.pointerEvents = want ? "none" : "";
    }
    for (const el of document.querySelectorAll('[id^="wardrobe-slot-"]')) {
        el.style.visibility = want ? "hidden" : "";
        el.style.pointerEvents = want ? "none" : "";
    }
    if (!want && typeof WardrobeInvalidateCanvasCache === "function") {
        try { WardrobeInvalidateCanvasCache(); } catch {  }
    }
}
function sameOrder(a, b) {
    return a.order - b.order || a.id - b.id;
}
function buildFrameModel() {
    const groups = new Map();
    const byMember = new Map();
    const grace = isTietieRoomGraceActive();
    const characters = roomCharacters$1.map(C => ({
        id: Number(C.MemberNumber),
        gid: snapshotOfCharacter(C)?.gid ?? null,
    }));
    for (const { snap } of scanRoomGroups()) {
        const nodes = collectMembers({ snap, characters, grace });
        if (nodes.length < 2) continue;
        const present = new Set(nodes.map(m => m.id));
        const leaderId = leaderOf(snap, present);
        groups.set(snap.gid, { leaderId, members: nodes });
        for (const member of nodes) byMember.set(member.id, { gid: snap.gid, member, leaderId });
    }
    for (const [gid, naturals] of naturalByGid) {
        const group = groups.get(gid);
        if (!group) { naturalByGid.delete(gid); continue; }
        const present = new Set(group.members.map(m => m.id));
        for (const id of naturals.keys()) if (!present.has(id)) naturals.delete(id);
    }
    return { groups, byMember };
}
function reorder(list, model) {
    let out = [...list];
    for (const gid of [...model.groups.keys()].sort()) {
        const block = out.filter(c => model.byMember.get(Number(c.MemberNumber))?.gid === gid);
        if (block.length < 2) continue;
        block.sort((a, b) => sameOrder(
            model.byMember.get(Number(a.MemberNumber)).member,
            model.byMember.get(Number(b.MemberNumber)).member
        ));
        const anchorIdx = out.indexOf(block[0]);
        if (anchorIdx < 0) continue;
        const rest = out.filter(c => !block.includes(c));
        const insertAt = out.slice(0, anchorIdx).filter(c => !block.includes(c)).length;
        out = [...rest.slice(0, insertAt), ...block, ...rest.slice(insertAt)];
    }
    return out;
}
let drawingCharacter = null;
function roomCharacterOfBody(source) {
    const temp = typeof TempCanvas !== "undefined" ? TempCanvas?.canvas : null;
    if (drawingCharacter && (source === temp
        || drawingCharacter.Canvas === source || drawingCharacter.CanvasBlink === source)) {
        return drawingCharacter;
    }
    return roomCharacters$1.find(C => C.Canvas === source || C.CanvasBlink === source) ?? null;
}
function isPreviewCharacterCanvas(source) {
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    for (const C of list) {
        if (!previewIds.has(Number(C.MemberNumber))) continue;
        if (C.Canvas === source || C.CanvasBlink === source) return true;
    }
    const selected = typeof CharacterAppearanceSelection !== "undefined" ? CharacterAppearanceSelection : null;
    if (selected && previewIds.has(Number(selected.MemberNumber))
        && (selected.Canvas === source || selected.CanvasBlink === source)) return true;
    return false;
}
function nodeOfCanvas(source) {
    const list = previewCharacters ?? roomCharacters$1;
    for (const C of list) {
        if (C.Canvas !== source && C.CanvasBlink !== source) continue;
        return bodyTransformNode(Number(C.MemberNumber), { previewNodes, frameModel, inRoomDraw: inRoomCharacterViewDraw });
    }
    return null;
}
function applyFrame(C, args) {
    const node = frameModel?.byMember.get(Number(C?.MemberNumber));
    const group = frameModel?.groups.get(node?.gid);
    if (!node || !group) return;
    const now = Date.now();
    let naturals = naturalByGid.get(node.gid);
    if (!naturals) {
        naturals = new Map();
        naturalByGid.set(node.gid, naturals);
    }
    naturals.set(Number(C.MemberNumber), { X: args[1], Y: args[2], Zoom: args[3], at: now });
    const recent = [...naturals.entries()].filter(([, p]) => now - p.at <= ANCHOR_TTL_MS);
    if (!recent.length) return;
    const firstY = Math.min(...recent.map(([, p]) => p.Y));
    const slotCount = typeof ChatRoomCharacterViewCharacterCount === "number"
        ? ChatRoomCharacterViewCharacterCount
        : 1;
    const viewWidth = typeof ChatRoomCharacterViewWidth === "number"
        ? ChatRoomCharacterViewWidth
        : 1000;
    const firstRow = recent.filter(([, p]) => Math.abs(p.Y - firstY) <= 1);
    const anchorRow = firstRow.length ? firstRow : recent;
    const anchor = {
        X: anchorRow.reduce((s, [, p]) => s + slotCenterX(p.X, slotCount, viewWidth), 0)
            / anchorRow.length,
        Y: firstY,
        Zoom: anchorRow.reduce((s, [, p]) => s + p.Zoom, 0) / anchorRow.length,
    };
    const frames = group.members.map(member => frameOf(anchor, member));
    const centerX = frames.reduce((s, f) => s + frameCenterX(f), 0) / frames.length;
    const shiftX = anchor.X - centerX;
    frameTransformByGid.set(node.gid, { anchor, shiftX });
    const frame = frameOf(anchor, node.member);
    args[1] = frame.X + shiftX;
    args[2] = frame.Y;
    args[3] = frame.Zoom;
}
function buildCrossPagePlans() {
    crossPagePlans = new Map();
    if (!frameModel?.groups.size || !Array.isArray(ChatRoomCharacterDrawlist)) return;
    if (typeof ChatRoomPlayerIsInDrawFocus === "function" && ChatRoomPlayerIsInDrawFocus()) return;
    if (typeof CurrentCharacter !== "undefined" && CurrentCharacter) return;
    if (typeof DialogFocusItem !== "undefined" && DialogFocusItem) return;
    const total = typeof ChatRoomCharacterViewCharacterCountTotal === "number"
        ? ChatRoomCharacterViewCharacterCountTotal
        : 0;
    if (total <= 10) return;
    const visible = new Set(ChatRoomCharacterDrawlist.map(C => Number(C.MemberNumber)));
    for (const [gid, group] of frameModel.groups) {
        const visibleMembers = group.members.filter(m => visible.has(m.id)).sort(sameOrder);
        if (!visibleMembers.length) continue;
        const missing = group.members.filter(m => !visible.has(m.id)).sort(sameOrder);
        if (!missing.length) continue;
        const first = visibleMembers[0];
        const last = visibleMembers[visibleMembers.length - 1];
        const before = missing.filter(m => sameOrder(m, first) < 0);
        const after = missing.filter(m => sameOrder(m, last) > 0);
        if (!before.length && !after.length) continue;
        crossPagePlans.set(gid, { before, after, firstId: first.id, lastId: last.id });
    }
}
function drawCrossPageMembers(gid, members) {
    if (!members?.length || typeof DrawCharacter !== "function") return;
    const transform = frameTransformByGid.get(gid);
    if (!transform) return;
    const prevSuppress = suppressRoomNames;
    suppressRoomNames = true;
    try {
        for (const member of members) {
            const C = roomCharacters$1.find(c => Number(c.MemberNumber) === member.id);
            if (!C) continue;
            try {
                if (!C.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(C);
                if (!C.Canvas) continue;
                const frame = frameOf(transform.anchor, member);
                DrawCharacter(C, frame.X + transform.shiftX, frame.Y, frame.Zoom);
            } catch (e) {
                Logger.warn("[Tietie] 跨页补画失败:", e);
            }
        }
    } finally {
        suppressRoomNames = prevSuppress;
    }
}
function bindCharacterViewDraw() {
    const views = globalThis.ChatRoomViews;
    const view = views?.Character;
    const draw = globalThis.ChatRoomCharacterViewDraw;
    if (!view || typeof draw !== "function") return;
    if (view.Draw !== draw) view.Draw = draw;
    const click = globalThis.ChatRoomCharacterViewClick;
    if (typeof click === "function" && view.Click !== click) view.Click = click;
    const active = globalThis.ChatRoomActiveView;
    if (active && active === view) {
        if (active.Draw !== draw) active.Draw = draw;
        if (typeof click === "function" && active.Click !== click) active.Click = click;
    }
}
const haloEnabled = () => getSettings().tietieHaloEnabled !== false;
const bodyClickEnabled = () => getSettings().tietieBodyClickEnabled !== false;
const globalHighlightEnabled = () => getSettings().tietieGlobalHighlightEnabled === true;
function roomPointerActive() {
    if (typeof CurrentScreen === "undefined" || CurrentScreen !== "ChatRoom") return false;
    if (typeof CurrentCharacter !== "undefined" && CurrentCharacter) return false;
    if (!Number.isFinite(MouseX) || !Number.isFinite(MouseY)) return false;
    const split = typeof ChatRoomMapViewSplitPosition === "number" ? ChatRoomMapViewSplitPosition : 2000;
    return MouseX >= 0 && MouseX <= split;
}
function bodyAlphaAt(body, x, y) {
    const pos = screenToSource(body, x, y);
    if (!pos) return false;
    const px = readPixel(body.source.canvas, pos.px, pos.py);
    return px ? px[3] > 8 : true;
}
function resolveRoomTarget(x, y) {
    return resolveVisualTarget(x, y, roomSlots, roomBodies, bodyAlphaAt);
}
let hoverCache = { x: NaN, y: NaN, at: 0, hit: null};
function hoveredRoomTarget() {
    if (!(frameModel?.groups.size || globalHighlightEnabled()) || !roomSlots.length || !roomPointerActive()) return null;
    const now = Date.now();
    if (hoverCache.x !== MouseX || hoverCache.y !== MouseY || now - hoverCache.at > 100) {
        hoverCache = { x: MouseX, y: MouseY, at: now, hit: resolveRoomTarget(MouseX, MouseY) };
    }
    return hoverCache.hit;
}
const HALO_CACHE_TTL_MS = 500;
let haloCanvas = null;
let haloCache = null;
function haloMatches(entry, body, style) {
    const s = entry?.sig;
    if (!s) return false;
    const g = body.geometry;
    const src = body.source;
    return s.id === body.id && s.canvas === src.canvas
        && s.sx === src.x && s.sy === src.y && s.sw === src.w && s.sh === src.h
        && s.gx === g.x && s.gy === g.y && s.gw === g.w && s.gh === g.h
        && s.rotation === (g.rotation || 0)
        && s.mirror === !!body.mirror && s.invert === !!body.invert
        && s.width === style.width && s.color === style.color
        && s.viewW === (MainCanvasWidth ?? 2000) && s.viewH === (MainCanvasHeight ?? 1000);
}
function haloSignature(body, style) {
    const g = body.geometry;
    const src = body.source;
    return {
        id: body.id,
        canvas: src.canvas,
        sx: src.x, sy: src.y, sw: src.w, sh: src.h,
        gx: g.x, gy: g.y, gw: g.w, gh: g.h,
        rotation: g.rotation || 0,
        mirror: !!body.mirror, invert: !!body.invert,
        width: style.width, color: style.color,
        viewW: MainCanvasWidth ?? 2000, viewH: MainCanvasHeight ?? 1000,
    };
}
function drawHighlightedName(item, style) {
    const glow = Math.max(2, Math.min(4, Number(style.width) || 1));
    const d = glow / 2;
    const offsets = [
        [-glow, 0], [glow, 0], [0, -glow], [0, glow],
        [-d, -d], [d, -d], [-d, d], [d, d],
    ];
    for (const [dx, dy] of offsets) DrawText(item.text, item.x + dx, item.y + dy, style.color, style.color);
    DrawText(item.text, item.x, item.y, item.color, "Black");
}
function drawRoomHalo() {
    if (!haloEnabled()) return;
    const hit = hoveredRoomTarget();
    if (!hit || typeof document === "undefined" || !hit.body.displaced) return;
    const style = getHaloStyle();
    haloCanvas ??= document.createElement("canvas");
    let entry = haloCache;
    if (!haloMatches(entry, hit.body, style) || Date.now() - entry.at > HALO_CACHE_TTL_MS) {
        const halo = composeHalo(haloCanvas, hit.body, style, {
            width: MainCanvasWidth ?? 2000,
            height: MainCanvasHeight ?? 1000,
        });
        entry = haloCache = halo
            ? { ...halo, sig: haloSignature(hit.body, style), at: Date.now() }
            : null;
    }
    if (!entry) return;
    const ctx = MainCanvas;
    ctx.save();
    ctx.globalAlpha = style.alpha;
    ctx.shadowColor = style.color;
    ctx.shadowBlur = style.blur;
    ctx.drawImage(entry.canvas, 0, 0, entry.bw, entry.bh, entry.bx, entry.by, entry.bw, entry.bh);
    ctx.restore();
}
function setupTietieRender(hooks) {
    hooks.hookFunction("ChatRoomUpdateDisplay", 10, (args, next) => {
        bindCharacterViewDraw();
        if (typeof ChatRoomCharacterViewIsActive !== "function" || !ChatRoomCharacterViewIsActive()) {
            return next(args);
        }
        roomCharacters$1 = Array.isArray(ChatRoomCharacter) ? ChatRoomCharacter : [];
        frameTransformByGid.clear();
        bodyGeometries.clear();
        frameModel = buildFrameModel();
        if (!frameModel.groups.size) return next(args);
        const old = ChatRoomCharacter;
        let ret;
        try {
            ChatRoomCharacter = reorder(old, frameModel);
            ret = next(args);
        } finally {
            ChatRoomCharacter = old;
            if (Array.isArray(ChatRoomCharacterDrawlist)) {
                const visible = new Set(ChatRoomCharacterDrawlist.map(C => Number(C.MemberNumber)));
                for (const naturals of naturalByGid.values()) {
                    for (const id of naturals.keys()) if (!visible.has(id)) naturals.delete(id);
                }
            }
        }
        return ret;
    });
    hooks.progressiveHook("DrawCharacter", 1).inside("ChatRoomCharacterViewLoopCharacters")
        .inject((args) => {
            if (suppressRoomNames || !inRoomCharacterViewDraw) return;
            try {
                applyFrame(args[0], args);
                const C = args[0];
                const node = frameModel?.byMember.get(Number(C?.MemberNumber));
                const plan = node ? crossPagePlans.get(node.gid) : null;
                if (plan && Number(C.MemberNumber) === plan.firstId && plan.before.length) {
                    drawCrossPageMembers(node.gid, plan.before);
                }
            } catch (e) { Logger.warn("[Tietie] 定位失败:", e); }
        });
    hooks.hookFunction("DrawCharacter", 1001, (args, next) => {
        const prev = drawingCharacter;
        drawingCharacter = args[0];
        try { return next(args); } finally { drawingCharacter = prev; }
    });
    hooks.hookFunction("DrawCharacter", 1000, (args, next) => {
        if (previewActive && !previewDrawLock
            && CurrentScreen === "Appearance"
            && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME) {
            if (typeof CharacterAppearanceSelection !== "undefined" && args[0] === CharacterAppearanceSelection) return;
            const id = Number(args[0]?.MemberNumber);
            if (Number.isInteger(id) && previewIds.has(id)) return;
        }
        const C = args[0];
        const node = frameModel?.byMember.get(Number(C?.MemberNumber));
        if (!previewDrawLock && CurrentScreen === "ChatRoom" && inRoomCharacterViewDraw && node) {
            if (suppressRoomNames) return next(args);
            const plan = crossPagePlans.get(node.gid);
            const memberId = Number(C.MemberNumber);
            const natural = { X: args[1], Y: args[2], Zoom: args[3] };
            const capture = { C, drawArgs: args, name: null };
            nameCapture = capture;
            let ret;
            try { ret = next(args); }
            finally { nameCapture = null; }
            if (capture.name) {
                const { text, color, offsetY } = capture.name;
                const draw = {
                    id: memberId,
                    text,
                    x: natural.X + 255 * natural.Zoom,
                    y: natural.Y + 980 * natural.Zoom + offsetY,
                    color,
                };
                if (nameQueueActive && nameQueue) nameQueue.push(draw);
                else DrawText(draw.text, draw.x, draw.y, draw.color, "Black");
            }
            if (plan && memberId === plan.lastId && plan.after.length) {
                drawCrossPageMembers(node.gid, plan.after);
            }
            return ret;
        }
        return next(args);
    });
    if (typeof globalThis.ChatRoomCharacterViewDraw === "function") {
        hooks.hookFunction("ChatRoomCharacterViewDraw", 1000, (args, next) => {
            const prevQueue = nameQueue;
            const prevActive = nameQueueActive;
            nameQueue = [];
            nameQueueActive = true;
            roomSlots = [];
            roomBodies = [];
            let ret;
            const prevInRoomDraw = inRoomCharacterViewDraw;
            inRoomCharacterViewDraw = true;
            try {
                buildCrossPagePlans();
                ret = next(args);
            } finally {
                inRoomCharacterViewDraw = prevInRoomDraw;
                nameQueueActive = prevActive;
                const pending = nameQueue;
                nameQueue = prevQueue;
                const hover = haloEnabled() ? hoveredRoomTarget() : null;
                const highlightStyle = hover?.body?.displaced ? getHaloStyle() : null;
                for (const item of pending) {
                    if (highlightStyle && item.id === hover.id) continue;
                    DrawText(item.text, item.x, item.y, item.color, "Black");
                }
                if (highlightStyle) {
                    for (const item of pending) {
                        if (item.id === hover.id) drawHighlightedName(item, highlightStyle);
                    }
                }
            }
            try { drawRoomHalo(); } catch (e) { Logger.warn("[Tietie] 悬停光圈失败:", e); }
            return ret;
        });
    }
    if (typeof globalThis.ChatRoomCharacterViewLoopCharacters === "function") {
        hooks.hookFunction("ChatRoomCharacterViewLoopCharacters", 1000, (args, next) => {
            const cb = args[0];
            if (!inRoomCharacterViewDraw || typeof cb !== "function") return next(args);
            args[0] = (idx, charX, charY, space, zoom) => {
                const id = Number(ChatRoomCharacterDrawlist?.[idx]?.MemberNumber);
                if (Number.isFinite(id)) roomSlots.push({ id, x: charX, y: charY, w: space, h: 1000 * zoom, zoom });
                return cb(idx, charX, charY, space, zoom);
            };
            return next(args);
        });
    }
    if (typeof globalThis.ChatRoomCharacterViewClick === "function") {
        hooks.hookFunction("ChatRoomCharacterViewClick", 1000, (args, next) => {
            if (!bodyClickEnabled()) return next(args);
            try {
                const scaGroups = !!frameModel?.groups.size;
                const hit = (scaGroups || globalHighlightEnabled()) && roomPointerActive()
                    ? resolveRoomTarget(MouseX, MouseY) : null;
                if (hit && shouldRedirectClick(hit, nativeSlotAt(MouseX, MouseY, roomSlots))
                    && (hit.body.displaced || (!hit.body.offSlot && scaGroups))) {
                    if (typeof OnlineGameClick === "function" && OnlineGameClick()) return;
                    const C = ChatRoomCharacterDrawlist?.find(c => Number(c.MemberNumber) === hit.id);
                    if (C && typeof ChatRoomCharacterViewClickCharacter === "function") {
                        const local = bodyLocalClick(hit.body, MouseX, MouseY);
                        const { slot } = hit;
                        return ChatRoomCharacterViewClickCharacter(C, slot.x, slot.y, slot.zoom, local.x, local.y);
                    }
                }
            } catch (e) { Logger.warn("[Tietie] 身体点击转发失败:", e); }
            return next(args);
        });
    }
    if (typeof globalThis.DialogDraw === "function") {
        hooks.hookFunction("DialogDraw", 1000, (args, next) => {
            if (CurrentScreen === "ChatRoom" && CurrentCharacter
                && typeof DrawGetBackgroundURL === "function"
                && typeof DrawRoomBackground === "function") {
                try {
                    const backgroundURL = DrawGetBackgroundURL(false);
                    if (backgroundURL) {
                        const opts = {
                            inverted: Player.GraphicsSettings.InvertRoom && Player.IsInverted(),
                            blur: Player.GetBlurLevel(),
                            darken: DrawGetDarkFactor(),
                            tints: Player.GetTints(),
                            sizeMode: ChatRoomData?.Custom?.SizeMode,
                        };
                        DrawRoomBackground(
                            backgroundURL,
                            RectMakeRect(0, 0, MainCanvasWidth, MainCanvasHeight),
                            opts
                        );
                    }
                } catch (e) {
                    Logger.warn("[Tietie] 对话框背景重绘失败:", e);
                }
            }
            return next(args);
        });
    }
    hooks.hookFunction("DrawImageEx", 1000, (args, next) => {
        const [source, destCanvas] = args;
        if (previewActive && !previewDrawLock
            && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
            && (isPreviewCharacterCanvas(source)
                || (typeof TempCanvas !== "undefined" && source === TempCanvas?.canvas))) {
            return;
        }
        if (destCanvas !== MainCanvas) return next(args);
        if (!previewNodes && !(frameModel && inRoomCharacterViewDraw)) return next(args);
        const node = nodeOfCanvas(source);
        const roomChar = inRoomCharacterViewDraw && !previewNodes && (frameModel?.groups.size || globalHighlightEnabled())
            ? roomCharacterOfBody(source) : null;
        if (!node && !roomChar) return next(args);
        const opts = { ...(args[4] ?? {}) };
        if (node?.member.mirror) opts.Mirror = true;
        if (node?.member.invert) opts.Invert = true;
        if (node) args[4] = opts;
        const rotation = Number(node?.member.rotation) || 0;
        const sourcePos = opts.SourcePos;
        const sw = sourcePos?.[2] ?? (Number(source.width) || 500);
        const sh = sourcePos?.[3] ?? (Number(source.height) || 1000);
        const dw = Number.isFinite(opts.Width) ? opts.Width : sw;
        const dh = Number.isFinite(opts.Height) ? opts.Height : sh;
        const pivot = { x: args[2] + dw / 2, y: args[3] + dh / 2 };
        const geometry = {
            x: args[2], y: args[3], w: dw, h: dh,
            pivotX: pivot.x, pivotY: pivot.y, rotation,
        };
        if (node) bodyGeometries.set(Number(node.member.id), geometry);
        if (roomChar) {
            const bodyId = Number(roomChar.MemberNumber);
            const scaMember = !!node;
            const offSlot = scaMember ? false : bodyAwayFromSlot(geometry, roomSlots.find(s => s.id === bodyId));
            roomBodies.push({
                id: bodyId,
                source: {
                    canvas: source === (typeof TempCanvas !== "undefined" ? TempCanvas?.canvas : null)
                        ? (roomChar.Canvas ?? source) : source,
                    x: sourcePos?.[0] ?? 0, y: sourcePos?.[1] ?? 0, w: sw, h: sh,
                },
                geometry,
                mirror: !!opts.Mirror,
                invert: !!opts.Invert,
                displaced: scaMember || (offSlot && globalHighlightEnabled()),
                offSlot,
            });
        }
        if (!node) return next(args);
        if (!rotation) return next(args);
        const ctx = MainCanvas;
        ctx.save();
        ctx.translate(pivot.x, pivot.y);
        ctx.rotate(rotation * Math.PI / 180);
        ctx.translate(-pivot.x, -pivot.y);
        try {
            return next(args);
        } finally {
            ctx.restore();
        }
    });
    for (const name of ["DrawArousalMeter", "DrawAssetGroupZone"]) {
        if (typeof globalThis[name] !== "function") continue;
        hooks.hookFunction(name, 1000, (args, next) => {
            if (previewActive && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME) return;
            return next(args);
        });
    }
    if (typeof globalThis.DrawText === "function") {
        hooks.hookFunction("DrawText", 1000, (args, next) => {
            if (suppressRoomNames) return;
            if (nameCapture?.C) {
                const nickname = typeof CharacterNickname === "function"
                    ? CharacterNickname(nameCapture.C)
                    : (nameCapture.C.Nickname || nameCapture.C.Name);
                if (nickname && String(args[0]) === nickname) {
                    const shifted = nameCapture.drawArgs;
                    nameCapture.name = {
                        text: String(args[0]),
                        color: args[3],
                        offsetY: args[2] - shifted[2] - 980 * shifted[3],
                    };
                    return;
                }
            }
            if (previewActive && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
                && previewNames.has(String(args[0]))) return;
            return next(args);
        });
    }
}
function appearanceAnchor(selected) {
    return selected.IsPlayer?.()
        ? { X: 660, Y: 90, Zoom: 0.95 }
        : { X: 660, Y: 0, Zoom: 1 };
}
function collectPreviewMembers(snap, selected) {
    const ownerId = Number(selected.MemberNumber);
    if (!findMember(snap, ownerId)) return [];
    const list = typeof ChatRoomCharacter === "undefined" ? [] : ChatRoomCharacter;
    const present = [];
    for (const member of snap.members) {
        const C = member.id === ownerId ? selected : list.find(c => Number(c.MemberNumber) === member.id);
        if (C && characterInGroup(C, snap.gid)) present.push({ member, C });
    }
    return present;
}
function buildPreviewLayout(item) {
    const snap = readOwnSnapshot(item);
    const selected = typeof CharacterGetCurrent === "function" ? CharacterGetCurrent() : null;
    if (!snap || !selected) return null;
    const present = collectPreviewMembers(snap, selected);
    const anchor = appearanceAnchor(selected);
    if (present.length < 2) return { snap, selected, present, anchor, anchorZoom: anchor.Zoom, frames: null };
    const ordered = [...present].sort((a, b) => a.member.order - b.member.order || a.member.id - b.member.id);
    const frames = new Map(ordered.map(p => [p.member.id, frameOf(anchor, p.member)]));
    const centerX = [...frames.values()].reduce((s, f) => s + f.X, 0) / frames.size;
    const shiftX = previewShiftLock ?? (anchor.X - centerX);
    const shifted = new Map([...frames].map(([id, f]) => [id, { X: f.X + shiftX, Y: f.Y, Zoom: f.Zoom }]));
    return { snap, selected, present, anchor, anchorZoom: anchor.Zoom, shiftX, frames: shifted, ordered };
}
function updatePreviewSets(layout) {
    const present = previewActive ? layout?.present ?? [] : [];
    previewIds = new Set(present.map(p => Number(p.C.MemberNumber)));
    previewNames = new Set(present.map(p => p.C.Nickname || p.C.Name).filter(Boolean));
}
function refreshTietiePreviewActive(item) {
    const layout = buildPreviewLayout(item);
    previewActive = !!layout?.frames;
    updatePreviewSets(layout);
    syncWardrobePreviewVisibility();
    return previewActive;
}
function setTietiePreviewActive(active) {
    previewActive = false;
    if (!previewActive) {
        previewShiftLock = null;
        previewIds = new Set();
        previewNames = new Set();
    }
    syncWardrobePreviewVisibility();
}
function setTietiePreviewShiftLock(shiftX) {
    previewShiftLock = typeof shiftX === "number" ? shiftX : null;
}
function getTietiePreviewFrame(item, memberId) {
    const layout = buildPreviewLayout(item);
    const frame = layout?.frames?.get(memberId);
    const entry = layout?.present.find(p => p.member.id === memberId);
    if (!frame || !entry) return null;
    return {
        frame, member: entry.member, character: entry.C,
        geometry: bodyGeometries.get(memberId) ?? null,
        anchorZoom: layout.anchorZoom, count: layout.present.length, shiftX: layout.shiftX,
    };
}
function drawSelectionBox(frame, member = null, geometry = null) {
    const quad = geometry ? geometryQuad(geometry) : memberQuad(frame, member);
    const ctx = MainCanvas;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(quad[0].x, quad[0].y);
    for (let i = 1; i < quad.length; i++) ctx.lineTo(quad[i].x, quad[i].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(77, 208, 225, 0.06)";
    ctx.fill();
    ctx.strokeStyle = "#4DD0E1";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#4DD0E1";
    const s = 12;
    for (const p of quad) ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    const handle = geometry ? geometryHandle(geometry) : rotationHandle(frame, member);
    const topMid = {
        x: (quad[0].x + quad[1].x) / 2,
        y: (quad[0].y + quad[1].y) / 2,
    };
    ctx.strokeStyle = "#4DD0E1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(topMid.x, topMid.y);
    ctx.lineTo(handle.x, handle.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(handle.x, handle.y, handle.r, 0, Math.PI * 2);
    ctx.fillStyle = "#4DD0E1";
    ctx.fill();
    ctx.strokeStyle = "#10222A";
    ctx.stroke();
    ctx.fillStyle = "#10222A";
    ctx.font = CommonGetFont(16);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("↻", handle.x, handle.y + 1);
    ctx.restore();
}
function drawTietiePreview(item, focusId = 0) {
    bodyGeometries.clear();
    const layout = buildPreviewLayout(item);
    const wasActive = previewActive;
    previewActive = !!layout?.frames;
    updatePreviewSets(layout);
    syncWardrobePreviewVisibility();
    if (!previewActive) {
        if (wasActive) {
            const C = layout?.present?.[0]?.C ?? layout?.selected;
            const anchor = layout?.anchor;
            if (C && anchor) {
                previewDrawLock = true;
                try { drawPreviewCharacter(C, anchor); }
                finally { previewDrawLock = false; }
            }
        }
        return;
    }
    const { snap, present, frames, ordered } = layout;
    const presentIds = new Set(present.map(p => p.member.id));
    const leaderId = leaderOf(snap, presentIds);
    previewNodes = new Map();
    previewCharacters = present.map(p => p.C);
    for (const { member, C } of present) {
        previewNodes.set(Number(C.MemberNumber), { gid: snap.gid, member, leaderId });
    }
    previewDrawLock = true;
    try {
        for (const p of ordered) drawPreviewCharacter(p.C, frames.get(p.member.id));
        if (focusId) {
            const focus = frames.get(focusId);
            const focusMember = present.find(p => p.member.id === focusId)?.member ?? null;
            if (focus) drawSelectionBox(focus, focusMember, bodyGeometries.get(focusId) ?? null);
        }
    } finally {
        previewDrawLock = false;
        previewNodes = null;
        previewCharacters = null;
    }
}
function drawPreviewCharacter(C, frame) {
    try {
        if (!C?.Canvas && typeof CharacterLoadCanvas === "function") CharacterLoadCanvas(C);
        if (C?.Canvas) DrawCharacter(C, frame.X, frame.Y, frame.Zoom);
    } catch (e) {
        Logger.warn("[Tietie] 预览绘制失败:", e);
    }
}
function debugTietieRoom() {
    const ids = (list) => Array.isArray(list)
        ? list.map(C => Number(C?.MemberNumber)).filter(Number.isFinite)
        : [];
    const memberInfo = (m) => ({
        id: m.id, order: m.order, dx: m.dx, dy: m.dy, zoom: m.zoom, px: m.px, py: m.py,
        rotation: m.rotation,
    });
    return {
        screen: typeof CurrentScreen === "undefined" ? null : CurrentScreen,
        activeCharacters: typeof ChatRoomActiveView !== "undefined"
            && typeof ChatRoomViews !== "undefined"
            && ChatRoomActiveView === ChatRoomViews?.Character,
        counts: {
            view: typeof ChatRoomCharacterViewCharacterCount === "number" ? ChatRoomCharacterViewCharacterCount : null,
            total: typeof ChatRoomCharacterViewCharacterCountTotal === "number" ? ChatRoomCharacterViewCharacterCountTotal : null,
            page: typeof ChatRoomCharacterViewOffset === "number" ? ChatRoomCharacterViewOffset : null,
        },
        drawlist: ids(ChatRoomCharacterDrawlist),
        room: ids(roomCharacters$1),
        drawLast: typeof DrawLastCharacters === "undefined" ? null : ids(DrawLastCharacters),
        currentCharacter: typeof CurrentCharacter === "undefined"
            ? null
            : Number(CurrentCharacter?.MemberNumber) || null,
        dialogFocusItem: typeof DialogFocusItem === "undefined"
            ? null
            : DialogFocusItem?.Asset?.Name ?? null,
        groups: frameModel?.groups
            ? [...frameModel.groups].map(([gid, group]) => ({
                gid,
                leaderId: group.leaderId,
                members: group.members.map(memberInfo),
            }))
            : [],
        transforms: [...frameTransformByGid].map(([gid, t]) => ({
            gid, anchor: t.anchor, shiftX: t.shiftX,
        })),
        naturals: [...naturalByGid].map(([gid, map]) => ({
            gid,
            members: [...map].map(([id, p]) => ({
                id, X: p.X, Y: p.Y, Zoom: p.Zoom, age: Date.now() - p.at,
            })),
        })),
        plans: [...crossPagePlans].map(([gid, p]) => ({
            gid,
            firstId: p.firstId,
            lastId: p.lastId,
            before: p.before.map(m => m.id),
            after: p.after.map(m => m.id),
        })),
    };
}

const HANDLE_HIT = 22;
const CLICK_SUPPRESS_MS = 350;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
let drag$1 = null;
let suppressClickUntil = 0;
let cursorOwned = false;
function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
}
function insideMember(info, x, y) {
    if (info.geometry) {
        const g = info.geometry;
        const point = geometryLocalPoint(g, x, y);
        return point.x >= g.x && point.x <= g.x + g.w
            && point.y >= g.y && point.y <= g.y + g.h;
    }
    const point = memberLocalPoint(info.frame, info.member, x, y);
    const w = 500 * info.frame.Zoom;
    const h = 1000 * info.frame.Zoom;
    return point.x >= info.frame.X && point.x <= info.frame.X + w
        && point.y >= info.frame.Y && point.y <= info.frame.Y + h;
}
function overPanel(x, y) {
    return x >= TIETIE_PANEL.x && x <= TIETIE_PANEL.x + TIETIE_PANEL.w
        && y >= TIETIE_PANEL.y && y <= TIETIE_PANEL.y + TIETIE_PANEL.h;
}
function cornerAt(info, x, y) {
    const quad = info.geometry ? geometryQuad(info.geometry) : memberQuad(info.frame, info.member);
    const names = ["nw", "ne", "se", "sw"];
    const idx = quad.findIndex(p => Math.abs(x - p.x) <= HANDLE_HIT && Math.abs(y - p.y) <= HANDLE_HIT);
    return idx >= 0 ? names[idx] : null;
}
function rotationAt(info, x, y) {
    const handle = info.geometry ? geometryHandle(info.geometry) : rotationHandle(info.frame, info.member);
    return distance(x, y, handle.x, handle.y) <= handle.r + 5;
}
function setCursor(value) {
    const canvas = MainCanvas?.canvas;
    if (!canvas) return;
    if (value) {
        canvas.style.cursor = value;
        cursorOwned = true;
    } else if (cursorOwned) {
        canvas.style.cursor = "";
        cursorOwned = false;
    }
}
function consumeTietieDragClick() {
    const active = Date.now() < suppressClickUntil;
    suppressClickUntil = 0;
    return active;
}
function cancelTietieInteraction() {
    drag$1 = null;
    suppressClickUntil = 0;
    setTietiePreviewShiftLock(null);
    setCursor(null);
}
function editTarget() {
    const state = getTietieEditState();
    if (!state) return null;
    const info = getTietiePreviewFrame(state.item, state.selected);
    if (!info) return null;
    return { state, info };
}
function onDown() {
    if (drag$1 || overPanel(MouseX, MouseY)) return;
    const target = editTarget();
    if (!target) return;
    const { state, info } = target;
    const rotate = rotationAt(info, MouseX, MouseY);
    const corner = rotate ? null : cornerAt(info, MouseX, MouseY);
    if (!rotate && !corner && !insideMember(info, MouseX, MouseY)) return;
    const member = info.member;
    const pivot = info.geometry
        ? { x: info.geometry.pivotX, y: info.geometry.pivotY }
        : rotationCenterOf(info.frame);
    const center = info.geometry ? geometryCenter(info.geometry) : memberCenter(info.frame);
    drag$1 = {
        mode: rotate ? "rotate" : corner ? "scale" : "move",
        state,
        startX: MouseX,
        startY: MouseY,
        startDx: member.dx,
        startDy: member.dy,
        startZoom: member.zoom,
        startRotation: Number(member.rotation) || 0,
        pivotX: pivot.x,
        pivotY: pivot.y,
        startAngle: Math.atan2(MouseY - pivot.y, MouseX - pivot.x),
        anchorZoom: info.anchorZoom || 1,
        centerX: center.x,
        centerY: center.y,
        startDist: distance(MouseX, MouseY, center.x, center.y),
        moved: false,
    };
    setTietiePreviewShiftLock(info.shiftX);
    setCursor(rotate || !corner ? "grabbing" : "nwse-resize");
}
function onMove() {
    if (!drag$1) {
        updateCursor();
        return;
    }
    const dxPix = MouseX - drag$1.startX;
    const dyPix = MouseY - drag$1.startY;
    if (Math.abs(dxPix) > 2 || Math.abs(dyPix) > 2) drag$1.moved = true;
    if (!drag$1.moved) return;
    if (drag$1.mode === "rotate") {
        let delta = Math.atan2(MouseY - drag$1.pivotY, MouseX - drag$1.pivotX) - drag$1.startAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        applyTietieMemberPatch({
            rotation: normalizeAngle(drag$1.startRotation + delta * 180 / Math.PI),
        });
    } else if (drag$1.mode === "move") {
        const dx = Math.round(drag$1.startDx + dxPix / drag$1.anchorZoom);
        const dy = Math.round(drag$1.startDy + dyPix / drag$1.anchorZoom);
        applyTietieMemberPatch({ dx, dy });
    } else {
        const dist = distance(MouseX, MouseY, drag$1.centerX, drag$1.centerY);
        const ratio = drag$1.startDist > 0 ? dist / drag$1.startDist : 1;
        const zoom = Math.round(clamp(drag$1.startZoom * ratio, 0.1, 5) * 100) / 100;
        applyTietieMemberPatch({ zoom });
    }
}
function onUp() {
    if (!drag$1) return;
    const moved = drag$1.moved;
    drag$1 = null;
    setTietiePreviewShiftLock(null);
    setCursor(null);
    if (moved) suppressClickUntil = Date.now() + CLICK_SUPPRESS_MS;
}
function onWheel(event) {
    const state = getTietieEditState();
    if (!state) return;
    const delta = Number(event?.deltaY) || 0;
    if (!delta) return;
    if (overPanel(MouseX, MouseY)) {
        handleTietieWheelRows(MouseX, MouseY, delta);
        return;
    }
    const info = getTietiePreviewFrame(state.item, state.selected);
    if (info && insideMember(info, MouseX, MouseY)) {
        const step = delta < 0 ? 1 : -1;
        const zoom = Math.round(clamp(info.member.zoom + step * 0.1, 0.1, 5) * 100) / 100;
        applyTietieMemberPatch({ zoom });
        return;
    }
    handleTietieWheelRows(MouseX, MouseY, delta);
}
function updateCursor() {
    if (overPanel(MouseX, MouseY)) {
        setCursor(null);
        return;
    }
    const target = editTarget();
    if (!target) {
        setCursor(null);
        return;
    }
    if (rotationAt(target.info, MouseX, MouseY)) setCursor("grab");
    else if (cornerAt(target.info, MouseX, MouseY)) setCursor("nwse-resize");
    else if (insideMember(target.info, MouseX, MouseY)) setCursor("move");
    else setCursor(null);
}
function setupTietieInteraction(hooks) {
    const handlers = {
        CommonMouseDown: onDown,
        CommonMouseMove: onMove,
        CommonMouseUp: onUp,
        CommonMouseWheel: onWheel,
    };
    for (const [name, handler] of Object.entries(handlers)) {
        if (typeof globalThis[name] !== "function") continue;
        hooks.hookFunction(name, 1000, (args, next) => {
            try { handler(args[0]); }
            catch (e) { Logger.warn(`[Tietie] ${name} 交互失败:`, e); }
            return next(args);
        });
    }
}

function isNewer(a, b) {
    if (!b) return true;
    return a.v > b.v || (a.v === b.v && a.by > b.by);
}
function onSnapshotMessage(data) {
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!Number.isInteger(sender) || !me) return;
    const payload = Array.isArray(data?.Dictionary) ? data.Dictionary[0] : null;
    const snap = parseSnapshot(payload);
    if (!snap || !findMember(snap, me)) return;
    if (sender !== me) {
        scheduleRoomAdopt();
        return;
    }
    const mineItem = playerItem();
    if (!mineItem) return;
    const mine = readOwnSnapshot(mineItem);
    const soloMine = !!mine && mine.members.length === 1 && !!findMember(mine, me);
    if (mine && mine.gid !== snap.gid) {
        if (!soloMine || snap.members.length < 2) return;
        if ((Number(snap.ts) || 0) < (Number(mine.ts) || 0)) return;
    } else if (mine && !isNewer(snap, mine)) return;
    writeOwnSnapshot(mineItem, snap, { owner: Player });
    try { syncTietieLeash(); } catch {  }
    Logger.info(`[Tietie] 采纳自己的组快照 v${snap.v}`);
}
function onSyncMessage(data) {
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!Number.isInteger(sender) || !me || sender === me) return;
    const wantGid = data?.Dictionary?.[0]?.gid;
    const mine = readOwnSnapshot(ownItem());
    if (!mine || (wantGid && mine.gid !== wantGid)) return;
    broadcastSnapshot(sender);
}
let lastAdoptAt = 0;
function scheduleRoomAdopt() {
    const now = Date.now();
    if (now - lastAdoptAt < 800) return;
    lastAdoptAt = now;
    setTimeout(() => {
        try { adoptLatestRoomSnapshot(playerItem()); } catch (e) { Logger.warn("[Tietie] 采纳房间快照失败:", e); }
        try { prunePlayerSnapshot(); } catch (e) { Logger.warn("[Tietie] 清理失联成员失败:", e); }
        try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
    }, 80);
}
function onLeaveMessage(data) {
    const payload = Array.isArray(data?.Dictionary) ? data.Dictionary[0] : null;
    const gid = typeof payload?.gid === "string" ? payload.gid : null;
    const leaver = Number(payload?.id);
    const sender = Number(data?.Sender);
    const me = Number(Player?.MemberNumber);
    if (!gid || !Number.isInteger(leaver) || leaver !== sender || !me || leaver === me) return;
    const mineItem = playerItem();
    const mine = readOwnSnapshot(mineItem);
    if (!mine || mine.gid !== gid || !findMember(mine, leaver)) return;
    const next = withoutMember(mine, leaver);
    if (!next) return;
    writeOwnSnapshot(mineItem, next, { owner: Player });
    broadcastSnapshot(undefined, mineItem);
    try { syncTietieLeash(); } catch {  }
    Logger.info(`[Tietie] 成员 #${leaver} 已摘道具，立即更新组`);
}
let rejoinHealPending = false;
let rejoinHealDeadline = 0;
const REJOIN_HEAL_TIMEOUT_MS = 20000;
function beginRejoinHeal() {
    rejoinHealPending = true;
    rejoinHealDeadline = Date.now() + REJOIN_HEAL_TIMEOUT_MS;
}
function runRejoinHeal() {
    if (!rejoinHealPending) return false;
    const item = playerItem();
    if (!item) {
        if (Date.now() > rejoinHealDeadline) rejoinHealPending = false;
        return false;
    }
    rejoinHealPending = false;
    try { adoptLatestRoomSnapshot(item, { preferLeader: true }); } catch (e) { Logger.warn("[Tietie] 采纳房间快照失败:", e); }
    try { prunePlayerSnapshot(); } catch (e) { Logger.warn("[Tietie] 清理失联成员失败:", e); }
    try { syncTietieLeash(); } catch (e) { Logger.warn("[Tietie] 同步带队失败:", e); }
    return true;
}
function setupTietieNet(hooks) {
    hooks.hookFunction("ChatRoomMessage", 0, (args, next) => {
        const data = args[0];
        try {
            if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_GROUP) onSnapshotMessage(data);
            else if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_SYNC) onSyncMessage(data);
            else if (data?.Type === "Hidden" && data.Content === TIETIE_MSG_LEAVE) onLeaveMessage(data);
        } catch (e) { Logger.warn("[Tietie] 处理即时消息失败:", e); }
        return next(args);
    });
    setInterval(() => {
        try {
            if (Number(Player?.MemberNumber) > 0) {
                runRejoinHeal();
                prunePlayerSnapshot();
            }
        } catch (e) { Logger.warn("[Tietie] 定时清理失败:", e); }
    }, 1000);
    hooks.hookFunction("ChatRoomSync", 10, (args, next) => {
        const ret = next(args);
        beginTietieRoomGrace();
        beginRejoinHeal();
        setTimeout(() => {
            try { requestGroupSync(); } catch (e) { Logger.warn("[Tietie] 同步请求失败:", e); }
            runRejoinHeal();
        }, 800);
        return ret;
    });
    for (const event of ["ChatRoomSyncItem", "ChatRoomCharacterUpdate", "ChatRoomSyncCharacter"]) {
        if (typeof globalThis[event] !== "function") continue;
        hooks.hookFunction(event, 10, (args, next) => {
            const ret = next(args);
            scheduleRoomAdopt();
            return ret;
        });
    }
    hooks.hookFunction("ChatRoomSyncMemberJoin", 10, (args, next) => {
        const ret = next(args);
        beginTietieRoomGrace(3000);
        const joiner = args?.[0]?.SourceMemberNumber;
        if (Number.isInteger(joiner)) setTimeout(() => {
            try { broadcastSnapshot(joiner); } catch {  }
            try { syncTietieLeash(); } catch {  }
        }, 300);
        return ret;
    });
}

function isRealTietieOwner(C) {
    if (!C) return false;
    const isPlayer = typeof C.IsPlayer === "function" && C.IsPlayer() === true;
    const isOnline = typeof C.IsOnline === "function" && C.IsOnline() === true;
    const member = Number(C.MemberNumber);
    return (isPlayer || isOnline) && Number.isSafeInteger(member) && member > 0;
}
function includesTietieGroup(group) {
    return Array.isArray(group) ? group.includes(TIETIE_GROUP) : group === TIETIE_GROUP;
}
function shouldCleanTietieRemoval(C, group) {
    return isRealTietieOwner(C) && includesTietieGroup(group);
}

const PREVIEW_IMAGE_URL = new URL("../SCA_tietie_logo.png", import.meta.url).href;
const asset = {
    Name: TIETIE_ASSET_NAME,
    Random: false,
    Left: 0,
    Top: 0,
    ParentGroup: {},
    Priority: 50,
    PoseMapping: {},
    DynamicGroupName: TIETIE_GROUP,
    AllowColorize: false,
    Extended: true,
    Archetype: "noarch",
    AllowLock: false,
    AllowTighten: false,
    DrawLocks: false,
    Effect: ["Leash"],
    Layer: [{ Name: "Layer1", AllowColorize: false, HasImage: false }],
};
const translation = { CN: TIETIE_ASSET_NAME, EN: "Custom Cuddle", TW: TIETIE_ASSET_NAME };
function isTietieFocus() {
    return typeof DialogFocusItem !== "undefined" && DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME;
}
function isTietieItem(item) {
    return item?.Asset?.Name === TIETIE_ASSET_NAME && item.Asset.Group?.Name === TIETIE_GROUP;
}
function canDirectRemoveTietie(C, item) {
    return !!C?.IsPlayer?.()
        && isTietieItem(item)
        && !InventoryItemHasEffect(item, "Lock", true);
}
const extended = {
    Archetype: "noarch",
    DrawImages: false,
    ChangeWhenLocked: false,
    BaselineProperty: { [TIETIE_PROPERTY_KEY]: "" },
    ScriptHooks: {
        Load: (_data, originalFunction) => {
            originalFunction();
            if (isTietieFocus()) {
                openTietieDialog(DialogFocusItem);
                refreshTietiePreviewActive(DialogFocusItem);
            }
        },
        Draw: (_data, originalFunction) => {
            if (isTietieFocus()) drawTietiePreview(DialogFocusItem, tietieFocusMemberId());
            originalFunction();
            if (isTietieFocus()) drawTietieDialog(DialogFocusItem);
        },
        Click: (_data, originalFunction) => {
            if (isTietieFocus() && consumeTietieDragClick()) return;
            if (isTietieFocus() && handleTietieExitButton()) return;
            originalFunction();
            if (isTietieFocus()) clickTietieDialog(DialogFocusItem);
        },
        Exit: () => {
            cancelTietieInteraction();
            resetTietieUi();
            setTietiePreviewActive();
        },
    },
};
function register() {
    mt.addAssetWithConfig(TIETIE_GROUP, asset, { translation, extended, noMirror: true });
    setupTietieRender(u$1);
    setupTietieInteraction(u$1);
    setupTietieNet(u$1);
    setupTietieLeash(u$1);
    globalThis.SCA_TietieDebug = debugTietieRoom;
    globalThis.SCA_TietieLeashDebug = debugTietieLeash;
    if (typeof ItemPropertiesValidate === "function") {
        u$1.hookFunction("ItemPropertiesValidate", 1, (args, next) => {
            const [properties, asset] = args;
            if (asset?.Name === TIETIE_ASSET_NAME && properties && typeof properties === "object"
                && Array.isArray(properties.Effect) && properties.Effect.includes("IsLeashed")) {
                const cleaned = { ...properties };
                const effects = cleaned.Effect.filter(effect => effect !== "IsLeashed");
                if (effects.length) cleaned.Effect = effects;
                else delete cleaned.Effect;
                args[0] = cleaned;
            }
            return next(args);
        });
    }
    u$1.hookFunction("CommonClick", 1000, (args, next) => {
        if (DialogFocusItem?.Asset?.Name === TIETIE_ASSET_NAME
            && Number.isFinite(MouseX) && Number.isFinite(MouseY)
            && MouseX > 120 && MouseX < 1100) {
            return;
        }
        return next(args);
    });
    u$1.hookFunction("InventoryRemove", 0, (args, next) => {
        const [C, group] = args;
        if (shouldCleanTietieRemoval(C, group)) {
            const item = InventoryGet(C, TIETIE_GROUP);
            if (item?.Asset?.Name === TIETIE_ASSET_NAME && item.Property) {
                noteTietieRemoved(C, item);
                delete item.Property[TIETIE_PROPERTY_KEY];
            }
        }
        const ret = next(args);
        if (isRealTietieOwner(C)) {
            try { syncTietieLeash(); } catch {  }
        }
        return ret;
    });
    u$1.hookFunction("DialogMenuButtonBuild", 0, (args, next) => {
        const ret = next(args);
        const [C] = args;
        const mode = typeof DialogMenuMode === "string" ? DialogMenuMode : "";
        if (mode && mode !== "items") return ret;
        const item = C?.FocusGroup ? InventoryGet(C, C.FocusGroup.Name) : null;
        if (!C?.CanInteract?.() && canDirectRemoveTietie(C, item)
            && !DialogMenuButton.includes("Remove")) {
            DialogMenuButton = DialogMenuButton.filter(button => button !== "Struggle");
            DialogMenuButton.push("Remove");
        }
        return ret;
    });
    u$1.hookFunction("DialogStruggleStart", 0, (args, next) => {
        const [C, action, PrevItem, NextItem] = args;
        if (NextItem == null && !C?.CanInteract?.() && canDirectRemoveTietie(C, PrevItem)) {
            const removed = InventoryRemove(C, TIETIE_GROUP, false);
            if (removed?.length) {
                CharacterRefresh(C, true, true);
                try { ChatRoomPublishAction(C, action, PrevItem, null); } catch {  }
                DialogChangeMode("items");
            }
            return;
        }
        return next(args);
    });
    const preview = `Assets/Female3DCG/${TIETIE_GROUP}/Preview/${TIETIE_ASSET_NAME}.png`;
    mt.addImageMapping({ [preview]: PREVIEW_IMAGE_URL });
    mt.afterLoad(() => {
        const obj = AssetGet("Female3DCG", TIETIE_GROUP, TIETIE_ASSET_NAME);
        if (!obj) return;
        obj.Block = [];
        obj.AllowLock = false;
        obj.AllowTighten = false;
        if (Array.isArray(obj.AllowEffect)) {
            const autoIsLeashed = obj.AllowEffect.indexOf("IsLeashed");
            if (autoIsLeashed >= 0) obj.AllowEffect.splice(autoIsLeashed, 1);
        }
        if (Array.isArray(obj.Layer)) for (const layer of obj.Layer) layer.HasImage = false;
        if (obj.Wear === undefined) obj.Wear = true;
        if (obj.Enable === undefined) obj.Enable = true;
        if (typeof CraftingAssetsPopulate === "function") CraftingAssets = CraftingAssetsPopulate();
    });
}

const assets = [
    ["自定义贴图", register$1],
    ["自定义贴贴", register],
];

const CUSTOM_PROPERTIES_BY_ASSET = new Map([
    [ASSET_NAME, Object.freeze(Object.keys(DEFAULT_PROPS))],
    [TIETIE_ASSET_NAME, Object.freeze([TIETIE_PROPERTY_KEY])],
]);
function setupPropertyValidationCompat(hooks) {
    if (typeof ItemPropertiesValidate !== "function") return;
    hooks.hookFunction("ItemPropertiesValidate", 0, (args, next) => {
        const [properties, asset, options] = args;
        const result = next(args);
        if (!result || typeof result.value !== "object" || result.value === null) return result;
        const customNames = CUSTOM_PROPERTIES_BY_ASSET.get(asset?.Name);
        if (!customNames || !properties || typeof properties !== "object") return result;
        const omit = new Set(options?.omit ?? []);
        const registered = typeof PropertyData === "object" && PropertyData !== null ? PropertyData : {};
        for (const name of customNames) {
            if (omit.has(name) || registered[name]) continue;
            if (properties[name] !== undefined) result.value[name] = properties[name];
        }
        return result;
    });
}
function setupCraftingPropertyCompat(hooks) {
    if (typeof ItemPropertiesGetBundleProperties !== "function") return;
    hooks.hookFunction("ItemPropertiesGetBundleProperties", 0, (args, next) => {
        const result = next(args);
        const customNames = CUSTOM_PROPERTIES_BY_ASSET.get(args?.[0]?.Asset?.Name);
        if (!customNames || typeof result?.properties?.add !== "function") return result;
        const omit = new Set(args?.[1]?.omit ?? []);
        for (const name of customNames) {
            if (!omit.has(name)) result.properties.add(name);
        }
        return result;
    });
}
function validateBooleanProp(prop, itemData, defaults) {
    return this.validateBoolean(prop, defaults);
}
function validateTextures(prop) {
    if (!Array.isArray(prop)) {
        return { status: "error", value: [], errorDescription: ["Invalid 'Textures': expected an array"] };
    }
    if (prop.length > MAX_TEXTURE_COUNT) {
        Logger.warn(
            `[ShuangAssets] Textures 有 ${prop.length} 层，超过当前上限 ${MAX_TEXTURE_COUNT}；`
            + `已保留原始数据，当前版本只渲染前 ${MAX_TEXTURE_COUNT} 层`,
        );
        return { status: "ok", value: prop };
    }
    const errorDescription = [];
    const value = prop.map((texture, i) => {
        if (texture == null) return null;
        try {
            return sanitizeTexturePreservingUnknown(texture);
        } catch (_) {
            errorDescription.push(`Invalid 'Textures[${i}]'`);
            return null;
        }
    });
    trimTrailingNulls(value);
    return errorDescription.length > 0
        ? { status: "error", value, errorDescription }
        : { status: "ok", value };
}
function validateHideOverrides(prop) {
    return { status: "ok", value: sanitizeHideOverrides(prop) };
}
function validateSctGroup(prop, itemData, defaults) {
    return this.validateString(prop, defaults);
}
function isScopedAsset(itemData, assetName) {
    return itemData?.asset?.Name === assetName;
}
function safeDeepEqual(a, b) {
    return typeof CommonDeepEqual === "function" ? CommonDeepEqual(a, b) : a === b;
}
function scopeValidatorToAsset(assetName, validate) {
    return function (prop, itemData, defaults) {
        if (!isScopedAsset(itemData, assetName)) {
            return { status: "ok", value: prop };
        }
        return validate.call(this, prop, itemData, defaults);
    };
}
const BOOLEAN_PROPERTY_NAMES = Object.keys(DEFAULT_PROPS)
    .filter(name => typeof DEFAULT_PROPS[name] === "boolean");
function registerScaPropertyData() {
    if (typeof PropertyData !== "object" || PropertyData === null || typeof PropertyDataEntry !== "function") return;
    if (typeof Object.isExtensible === "function" && !Object.isExtensible(PropertyData)) {
        Logger.warn("[ShuangAssets] PropertyData 不可扩展，跳过自定义属性注册，继续使用兼容 hook");
        return;
    }
    const register = (name, assetName, validate) => {
        try {
            if (PropertyData[name]) return;
            PropertyData[name] = new PropertyDataEntry(name, {}, {
                validate: scopeValidatorToAsset(assetName, validate),
                compare(a, b, itemData) {
                    return isScopedAsset(itemData, assetName) ? safeDeepEqual(a, b) : a === b;
                },
                isSubset(a, b, itemData) {
                    return isScopedAsset(itemData, assetName) ? safeDeepEqual(a, b) : true;
                },
            });
        } catch (error) {
            Logger.warn(`[ShuangAssets] 注册自定义属性 ${name} 失败，继续使用兼容 hook`, error);
        }
    };
    register("Textures", ASSET_NAME, validateTextures);
    for (const name of BOOLEAN_PROPERTY_NAMES) {
        register(name, ASSET_NAME, validateBooleanProp);
    }
    register("HideOverrides", ASSET_NAME, validateHideOverrides);
    register(TIETIE_PROPERTY_KEY, TIETIE_ASSET_NAME, validateSctGroup);
}

const ROOT_ID = "ShuangRefreshWidget";
const LAYOUT_STORAGE_KEY = "SCA_refresh_widget_layout";
const FAB_SIZE = 34;
const FAB_MARGIN = 8;
const PANEL_WIDTH = 330;
const PANEL_MAX_HEIGHT = 420;
const PANEL_MARGIN = 8;
const DRAG_THRESHOLD = 5;
const COLLAPSE_DELAY_MS = 1400;
const HIDE_HINT_MS = 2600;
const TICK_MS = 1200;
const REFRESH_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.5 4.5V11h-6.5"/></svg>`;
const STATUS_LABEL_KEYS = {
    ready: "refreshWidget.ready",
    loading: "refreshWidget.loading",
    failed: "refreshWidget.failed",
    hidden: "refreshWidget.hidden",
    blocked: "refreshWidget.blocked",
    untrusted: "refreshWidget.untrusted",
    disabled: "refreshWidget.disabled",
    skipped: "refreshWidget.skipped"
};
function pickDock(x, viewportWidth) {
    return Number(x) < Number(viewportWidth) / 2 ? "left" : "right";
}
function clampFabTop(top, viewportHeight, fabSize = FAB_SIZE, margin = FAB_MARGIN) {
    const max = Math.max(margin, (Number(viewportHeight) || 0) - fabSize - margin);
    return Math.min(Math.max(Math.round(Number(top) || 0), margin), max);
}
function summarizeEntries(entries) {
    let loading = 0;
    let failed = 0;
    for (const entry of entries || []) {
        if (entry.state === "loading") loading++;
        else if (entry.state === "failed") failed++;
    }
    return { total: entries?.length || 0, loading, failed };
}
function isRetryableState(state) {
    return state === "ready" || state === "loading" || state === "failed";
}
const GROUP_STATE_PRIORITY = ["failed", "loading", "ready", "untrusted", "disabled", "hidden", "blocked", "skipped"];
function groupStateRank(state) {
    const rank = GROUP_STATE_PRIORITY.indexOf(state);
    return rank === -1 ? GROUP_STATE_PRIORITY.length : rank;
}
function groupEntriesByTexture(entries) {
    const groups = new Map();
    for (const entry of entries || []) {
        const key = entry.url || entry.rawUrl || "";
        let group = groups.get(key);
        if (!group) {
            group = { key, url: entry.url || entry.rawUrl || "", state: entry.state, count: 0, usages: [] };
            groups.set(key, group);
        }
        group.usages.push(entry);
        group.count++;
        if (groupStateRank(entry.state) < groupStateRank(group.state)) group.state = entry.state;
    }
    return [...groups.values()];
}
let root = null;
let fab = null;
let badge = null;
let panel = null;
let listEl = null;
let summaryEl = null;
let retryAllBtn = null;
let hideBtn = null;
let scopeSelect = null;
let layout = null;
let panelOpen = false;
let entries = [];
let drag = null;
let collapseTimer = null;
let hideTimer = null;
let hiding = false;
let ticker = null;
let installed = false;
function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}
function getViewport() {
    return {
        width: window.innerWidth || document.documentElement?.clientWidth || 800,
        height: window.innerHeight || document.documentElement?.clientHeight || 600
    };
}
function getLayout() {
    if (layout) return layout;
    const { height } = getViewport();
    layout = { dock: "right", top: Math.round(height * 0.42) };
    try {
        const saved = JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) || "null");
        if (saved?.dock === "left" || saved?.dock === "right") layout.dock = saved.dock;
        if (Number.isFinite(saved?.top)) layout.top = saved.top;
    } catch (_) {
    }
    return layout;
}
function saveLayout() {
    try { localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(getLayout())); } catch (_) {  }
}
function isChatRoomActive() {
    try {
        return typeof CurrentScreen !== "undefined" && CurrentScreen === "ChatRoom"
            && typeof Player !== "undefined" && !!Player && Player.MemberNumber > 0;
    } catch (_) {
        return false;
    }
}
function displayName(character) {
    try {
        if (typeof CharacterNickname === "function") {
            const name = CharacterNickname(character);
            if (name) return name;
        }
    } catch (_) {  }
    return character?.Nickname || character?.Name || `#${character?.MemberNumber ?? "?"}`;
}
let styleInjected = false;
function injectStyle() {
    if (styleInjected) return;
    styleInjected = true;
    const style = document.createElement("style");
    style.id = "ShuangRefreshWidgetStyle";
    style.textContent = `
#${ROOT_ID} { position:fixed; inset:0; z-index:950; pointer-events:none; font-family:Arial,'Microsoft YaHei',sans-serif; }
#${ROOT_ID}[hidden] { display:none; }
#${ROOT_ID} .sca-rw-fab {
    position:absolute; width:${FAB_SIZE}px; height:${FAB_SIZE}px; padding:0; border-radius:50%;
    border:1px solid rgba(255,255,255,.28); background:rgba(32,35,41,.9); color:#eef0f4;
    display:flex; align-items:center; justify-content:center; cursor:grab; pointer-events:auto;
    touch-action:none; box-shadow:0 2px 8px rgba(0,0,0,.35);
    transition:transform .18s ease, background .15s, box-shadow .15s;
}
#${ROOT_ID} .sca-rw-fab:hover { background:rgba(52,57,66,.96); box-shadow:0 3px 14px rgba(0,0,0,.5); }
#${ROOT_ID} .sca-rw-fab:active { cursor:grabbing; }
#${ROOT_ID} .sca-rw-fab svg { width:18px; height:18px; pointer-events:none; }
#${ROOT_ID}.sca-rw-peek.sca-rw-left .sca-rw-fab { transform:translateX(-50%); }
#${ROOT_ID}.sca-rw-peek.sca-rw-right .sca-rw-fab { transform:translateX(50%); }
#${ROOT_ID}.sca-rw-dragging .sca-rw-fab { transition:none; cursor:grabbing; }
#${ROOT_ID} .sca-rw-spin svg { animation:sca-rw-spin-anim .7s ease; }
@keyframes sca-rw-spin-anim { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
#${ROOT_ID} .sca-rw-badge {
    position:absolute; top:-4px; min-width:15px; height:15px; padding:0 3px; border-radius:8px;
    background:#f08c00; color:#fff; font-size:10px; font-weight:700; line-height:15px;
    text-align:center; pointer-events:none; box-shadow:0 1px 3px rgba(0,0,0,.5);
}
#${ROOT_ID}.sca-rw-left .sca-rw-badge { right:-3px; }
#${ROOT_ID}.sca-rw-right .sca-rw-badge { left:-3px; }
#${ROOT_ID} .sca-rw-badge[hidden] { display:none; }
#${ROOT_ID} .sca-rw-badge-failed { background:#e53935; }
#${ROOT_ID} .sca-rw-panel {
    position:absolute; display:flex; flex-direction:column; overflow:hidden; pointer-events:auto;
    background:rgba(24,26,31,.97); color:#f1f2f4; border:1px solid rgba(255,255,255,.16);
    border-radius:10px; box-shadow:0 12px 32px rgba(0,0,0,.5);
}
#${ROOT_ID} .sca-rw-panel[hidden] { display:none; }
#${ROOT_ID} .sca-rw-head { display:flex; align-items:center; gap:8px; padding:8px 10px 6px 12px; border-bottom:1px solid rgba(255,255,255,.1); }
#${ROOT_ID} .sca-rw-title { flex:1; font-size:13px; font-weight:700; letter-spacing:.2px; }
#${ROOT_ID} .sca-rw-retry-all {
    padding:3px 8px; border-radius:5px; border:1px solid rgba(76,175,80,.55);
    background:rgba(76,175,80,.18); color:#9fe0a8; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-retry-all:hover:not(:disabled) { background:rgba(76,175,80,.3); }
#${ROOT_ID} .sca-rw-retry-all:disabled { opacity:.35; cursor:default; }
#${ROOT_ID} .sca-rw-close { width:22px; height:22px; border:none; border-radius:4px; background:transparent; color:#b9bec7; font-size:18px; line-height:1; cursor:pointer; }
#${ROOT_ID} .sca-rw-close:hover { background:rgba(255,255,255,.12); color:#fff; }
#${ROOT_ID} .sca-rw-hide {
    padding:2px 8px; border-radius:5px; border:1px solid rgba(255,255,255,.22);
    background:rgba(255,255,255,.08); color:#d9dde3; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-hide:hover:not(:disabled) { background:rgba(255,255,255,.18); color:#fff; }
#${ROOT_ID} .sca-rw-hide:disabled { opacity:.45; cursor:default; }
#${ROOT_ID} .sca-rw-summary.sca-rw-hint { color:#ffd28a; background:rgba(255,210,138,.08); }
#${ROOT_ID} .sca-rw-summary { padding:5px 12px; font-size:11px; color:#9aa1ab; border-bottom:1px solid rgba(255,255,255,.07); }
#${ROOT_ID} .sca-rw-list { overflow-y:auto; overscroll-behavior:contain; padding:4px 0; }
#${ROOT_ID} .sca-rw-empty { padding:18px 12px; text-align:center; font-size:12px; color:#9aa1ab; }
#${ROOT_ID} .sca-rw-row { display:grid; grid-template-columns:minmax(0,1fr) 30px; gap:8px; align-items:center; padding:4px 10px 4px 12px; }
#${ROOT_ID} .sca-rw-row:hover { background:rgba(255,255,255,.06); }
#${ROOT_ID} .sca-rw-info { min-width:0; }
#${ROOT_ID} .sca-rw-line { display:flex; align-items:center; gap:6px; }
#${ROOT_ID} .sca-rw-count { padding:1px 5px; border-radius:8px; background:rgba(255,255,255,.08); font-size:10px; color:#aeb5bf; white-space:nowrap; }
#${ROOT_ID} .sca-rw-state { padding:1px 6px; border-radius:8px; font-size:10px; white-space:nowrap; }
#${ROOT_ID} .sca-rw-state-ready { background:rgba(76,175,80,.18); color:#8de39a; }
#${ROOT_ID} .sca-rw-state-loading { background:rgba(245,158,11,.18); color:#ffc46b; }
#${ROOT_ID} .sca-rw-state-failed { background:rgba(229,57,53,.2); color:#ff8b86; }
#${ROOT_ID} .sca-rw-state-hidden { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-blocked { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-disabled { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-state-untrusted { background:rgba(230,81,0,.2); color:#ffab73; }
#${ROOT_ID} .sca-rw-state-skipped { background:rgba(255,255,255,.08); color:#a7aeb8; }
#${ROOT_ID} .sca-rw-scope-row { display:flex; align-items:center; gap:8px; padding:6px 12px; border-bottom:1px solid rgba(255,255,255,.07); }
#${ROOT_ID} .sca-rw-scope-label { flex-shrink:0; font-size:11px; color:#9aa1ab; }
#${ROOT_ID} .sca-rw-scope-select {
    flex:1; min-width:0; padding:3px 6px; border-radius:5px; border:1px solid rgba(255,255,255,.22);
    background:rgba(255,255,255,.08); color:#eef0f4; font-size:12px; cursor:pointer;
}
#${ROOT_ID} .sca-rw-scope-select option { background:#1c1e23; color:#eef0f4; }
#${ROOT_ID} .sca-rw-url { margin-top:1px; font-size:10px; color:#8d95a1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
#${ROOT_ID} .sca-rw-refresh {
    width:24px; height:24px; padding:3px; border-radius:5px; border:1px solid transparent;
    background:rgba(255,255,255,.07); color:#dfe3e9; display:flex; align-items:center; justify-content:center; cursor:pointer;
}
#${ROOT_ID} .sca-rw-refresh:hover:not(:disabled) { background:rgba(255,255,255,.16); }
#${ROOT_ID} .sca-rw-refresh:disabled { opacity:.25; cursor:default; }
#${ROOT_ID} .sca-rw-refresh svg { width:14px; height:14px; }
`;
    document.head.appendChild(style);
}
function buildDom() {
    if (root) return;
    injectStyle();
    root = el("div");
    root.id = ROOT_ID;
    root.classList.add("sca-rw-peek", "sca-rw-right");
    fab = el("button", "sca-rw-fab");
    fab.type = "button";
    fab.title = t$2("refreshWidget.button_title");
    fab.setAttribute("aria-label", t$2("refreshWidget.button_title"));
    fab.setAttribute("aria-expanded", "false");
    fab.innerHTML = REFRESH_SVG;
    badge = el("span", "sca-rw-badge");
    badge.hidden = true;
    fab.appendChild(badge);
    panel = el("div", "sca-rw-panel");
    panel.hidden = true;
    const head = el("div", "sca-rw-head");
    head.appendChild(el("span", "sca-rw-title", t$2("refreshWidget.title")));
    retryAllBtn = el("button", "sca-rw-retry-all", t$2("refreshWidget.retry_all"));
    retryAllBtn.type = "button";
    retryAllBtn.disabled = true;
    retryAllBtn.addEventListener("click", () => {
        retryTextures(entries.filter(entry => entry.state === "loading" || entry.state === "failed"));
    });
    const closeButton = el("button", "sca-rw-close", "×");
    closeButton.type = "button";
    closeButton.title = t$2("refreshWidget.close");
    closeButton.setAttribute("aria-label", t$2("refreshWidget.close"));
    closeButton.addEventListener("click", closePanel);
    hideBtn = el("button", "sca-rw-hide", t$2("refreshWidget.hide"));
    hideBtn.type = "button";
    hideBtn.title = t$2("refreshWidget.hide_hint");
    hideBtn.setAttribute("aria-label", t$2("refreshWidget.hide"));
    hideBtn.addEventListener("click", hideWidget);
    head.append(retryAllBtn, hideBtn, closeButton);
    const scopeRow = el("div", "sca-rw-scope-row");
    scopeRow.appendChild(el("span", "sca-rw-scope-label", t$2("refreshWidget.player_scope")));
    scopeSelect = el("select", "sca-rw-scope-select");
    scopeSelect.setAttribute("aria-label", t$2("refreshWidget.player_scope"));
    scopeSelect.title = t$2("settings.player_load_scope_help");
    for (const mode of PLAYER_LOAD_MODES) {
        const option = el("option", "", t$2(`settings.player_load_scope_${mode}`));
        option.value = mode;
        scopeSelect.appendChild(option);
    }
    scopeSelect.addEventListener("change", () => {
        setPlayerLoadMode(normalizePlayerLoadMode(scopeSelect.value));
    });
    scopeRow.appendChild(scopeSelect);
    summaryEl = el("div", "sca-rw-summary");
    listEl = el("div", "sca-rw-list");
    panel.append(head, scopeRow, summaryEl, listEl);
    root.append(fab, panel);
    document.body.appendChild(root);
    fab.addEventListener("pointerenter", expandFab);
    fab.addEventListener("pointerleave", scheduleCollapse);
    fab.addEventListener("pointerdown", onFabPointerDown);
    fab.addEventListener("pointermove", onFabPointerMove);
    fab.addEventListener("pointerup", onFabPointerUp);
    fab.addEventListener("pointercancel", onFabPointerCancel);
    fab.addEventListener("keydown", onFabKeyDown);
}
function applyLayout() {
    if (!root) return;
    const { width, height } = getViewport();
    const state = getLayout();
    state.top = clampFabTop(state.top, height);
    root.classList.toggle("sca-rw-left", state.dock === "left");
    root.classList.toggle("sca-rw-right", state.dock === "right");
    fab.style.top = state.top + "px";
    fab.style.left = (state.dock === "left" ? 0 : Math.max(0, width - FAB_SIZE)) + "px";
    if (panelOpen) positionPanel();
}
function positionPanel() {
    if (!panel || panel.hidden) return;
    const { width, height } = getViewport();
    const panelWidth = Math.max(180, Math.min(PANEL_WIDTH, width - PANEL_MARGIN * 2));
    panel.style.width = panelWidth + "px";
    panel.style.maxHeight = Math.max(120, Math.min(PANEL_MAX_HEIGHT, height - PANEL_MARGIN * 2)) + "px";
    const top = Math.min(
        Math.max(getLayout().top + FAB_SIZE / 2 - panel.offsetHeight / 2, PANEL_MARGIN),
        Math.max(PANEL_MARGIN, height - panel.offsetHeight - PANEL_MARGIN)
    );
    panel.style.top = Math.round(top) + "px";
    panel.style.left = getLayout().dock === "left"
        ? (FAB_SIZE + PANEL_MARGIN) + "px"
        : Math.max(PANEL_MARGIN, width - FAB_SIZE - PANEL_MARGIN - panelWidth) + "px";
}
function expandFab() {
    if (collapseTimer) {
        clearTimeout(collapseTimer);
        collapseTimer = null;
    }
    root?.classList.remove("sca-rw-peek");
}
function scheduleCollapse() {
    if (!root || panelOpen) return;
    clearTimeout(collapseTimer);
    collapseTimer = setTimeout(() => {
        collapseTimer = null;
        if (!panelOpen && !drag && !fab.matches(":hover")) root.classList.add("sca-rw-peek");
    }, COLLAPSE_DELAY_MS);
}
function onFabPointerDown(event) {
    if (event.pointerType !== "touch" && event.button !== 0) return;
    expandFab();
    drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTop: getLayout().top,
        moved: false
    };
    try { fab.setPointerCapture(event.pointerId); } catch (_) {  }
    event.preventDefault();
}
function onFabPointerMove(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
        drag.moved = true;
        root.classList.add("sca-rw-dragging");
        if (panelOpen) closePanel();
    }
    getLayout().top = clampFabTop(drag.startTop + dy, getViewport().height);
    applyLayout();
    event.preventDefault();
}
function onFabPointerUp(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const wasDrag = drag.moved;
    drag = null;
    root.classList.remove("sca-rw-dragging");
    try { fab.releasePointerCapture(event.pointerId); } catch (_) {  }
    if (!wasDrag) {
        togglePanel();
        return;
    }
    getLayout().dock = pickDock(event.clientX, getViewport().width);
    saveLayout();
    applyLayout();
    scheduleCollapse();
}
function onFabPointerCancel(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    root.classList.remove("sca-rw-dragging");
    applyLayout();
    scheduleCollapse();
}
function onFabKeyDown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    togglePanel();
}
function togglePanel() {
    if (panelOpen) closePanel();
    else openPanel();
}
function openPanel() {
    if (!root || !getRefreshWidgetEnabled()) return;
    clearHideHint();
    panelOpen = true;
    expandFab();
    fab.setAttribute("aria-expanded", "true");
    refreshPanelContents();
    panel.hidden = false;
    positionPanel();
    document.addEventListener("pointerdown", onDocumentPointerDown, true);
    document.addEventListener("keydown", onDocumentKeyDown);
}
function closePanel() {
    if (!panelOpen) return;
    panelOpen = false;
    if (panel) panel.hidden = true;
    fab?.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", onDocumentPointerDown, true);
    document.removeEventListener("keydown", onDocumentKeyDown);
    scheduleCollapse();
}
function onDocumentPointerDown(event) {
    if (root?.contains(event.target)) return;
    closePanel();
}
function hideWidget() {
    const settings = getSettings();
    settings.refreshWidgetEnabled = false;
    saveSettings();
    hiding = true;
    if (hideBtn) hideBtn.disabled = true;
    if (retryAllBtn) retryAllBtn.disabled = true;
    if (summaryEl) {
        summaryEl.classList.add("sca-rw-hint");
        summaryEl.textContent = t$2("refreshWidget.hide_hint");
    }
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
        hideTimer = null;
        if (getRefreshWidgetEnabled()) return;
        closePanel();
        if (root) root.hidden = true;
    }, HIDE_HINT_MS);
}
function clearHideHint() {
    hiding = false;
    clearTimeout(hideTimer);
    hideTimer = null;
    if (hideBtn) hideBtn.disabled = false;
    summaryEl?.classList.remove("sca-rw-hint");
}
function onDocumentKeyDown(event) {
    if (event.key === "Escape") closePanel();
}
function refreshPanelContents() {
    if (scopeSelect) scopeSelect.value = getPlayerLoadMode();
    entries = collectRoomTextures();
    const counts = summarizeEntries(entries);
    if (summaryEl) summaryEl.textContent = t$2("refreshWidget.summary", [counts.total, counts.loading, counts.failed]);
    if (retryAllBtn) retryAllBtn.disabled = counts.loading + counts.failed === 0;
    renderList();
    updateBadge(entries);
}
function renderList() {
    if (!listEl) return;
    const scrollTop = listEl.scrollTop;
    const fragment = document.createDocumentFragment();
    if (!entries.length) {
        fragment.appendChild(el("div", "sca-rw-empty", t$2("refreshWidget.empty")));
    } else {
        for (const entry of entries) fragment.appendChild(buildEntryRow(entry));
    }
    listEl.replaceChildren(fragment);
    listEl.scrollTop = scrollTop;
}
function usageTooltip(entry) {
    const lines = (entry.usages || []).map(usage => `${usage.characterName} · ${t$2("refreshWidget.layer", [usage.layerIndex + 1])}`);
    return [entry.url, ...lines].join("\n");
}
function buildEntryRow(entry) {
    const row = el("div", "sca-rw-row");
    const info = el("div", "sca-rw-info");
    const line = el("div", "sca-rw-line");
    line.appendChild(el("span", `sca-rw-state sca-rw-state-${entry.state}`, statusLabel(entry.state)));
    if (entry.count > 1) line.appendChild(el("span", "sca-rw-count", t$2("refreshWidget.usage", [entry.count])));
    const url = el("div", "sca-rw-url", entry.url.replace(/^https?:\/\//, ""));
    url.title = usageTooltip(entry);
    info.append(line, url);
    const button = el("button", "sca-rw-refresh");
    button.type = "button";
    button.innerHTML = REFRESH_SVG;
    button.title = t$2("refreshWidget.retry_one");
    button.setAttribute("aria-label", t$2("refreshWidget.retry_one"));
    button.disabled = !isRetryableState(entry.state);
    button.addEventListener("click", () => retryTextures([entry]));
    row.append(info, button);
    return row;
}
function statusLabel(state) {
    return t$2(STATUS_LABEL_KEYS[state] || "refreshWidget.failed");
}
function roomCharacters() {
    const characters = [];
    try {
        if (typeof ChatRoomCharacter !== "undefined" && Array.isArray(ChatRoomCharacter)) characters.push(...ChatRoomCharacter);
        if (typeof Player !== "undefined" && Player && !characters.includes(Player)) characters.push(Player);
    } catch (_) {
    }
    return characters;
}
function collectRoomTextures() {
    return groupEntriesByTexture(collectTextureUsages());
}
function collectTextureUsages() {
    const blocked = getBlockedPlayers();
    const loadingEnabled = getImageLoadingEnabled();
    const result = [];
    for (const character of roomCharacters()) {
        if (!character?.Appearance) continue;
        const characterName = displayName(character);
        const memberNumber = character.MemberNumber ?? 0;
        for (let itemIndex = 0; itemIndex < character.Appearance.length; itemIndex++) {
            const item = character.Appearance[itemIndex];
            if (item?.Asset?.Name !== ASSET_NAME) continue;
            const textures = item.Property?.Textures;
            if (!Array.isArray(textures)) continue;
            for (let layerIndex = 0; layerIndex < Math.min(textures.length, MAX_TEXTURE_COUNT); layerIndex++) {
                const texture = textures[layerIndex];
                if (!texture) continue;
                const params = resolvePoseParams(texture, character.DrawPose);
                if (!params.TextureURL) continue;
                result.push({
                    characterKey: String(memberNumber),
                    character,
                    characterName,
                    memberNumber,
                    itemIndex,
                    layerIndex,
                    texture,
                    rawUrl: params.TextureURL,
                    url: resolveTextureImageUrl(params.TextureURL),
                    state: resolveEntryState(texture, character, params, blocked, loadingEnabled)
                });
            }
        }
    }
    return result;
}
function resolveEntryState(texture, character, params, blocked, loadingEnabled) {
    if (isTextureBlocked(texture, character, blocked)) return "blocked";
    if (params.Visible === false) return "hidden";
    if (!loadingEnabled) return "disabled";
    if (!isUrlAllowed(params.TextureURL)) return "untrusted";
    if (!isCharacterTextureLoadAllowed(character)) return "skipped";
    return getTextureStatus(texture, character.DrawPose);
}
function retryTextures(list) {
    if (!list?.length) return;
    const urls = new Set();
    const characters = new Set();
    for (const entry of list) {
        for (const usage of entry.usages || [entry]) {
            if (usage.rawUrl) urls.add(usage.rawUrl);
            if (usage.url) urls.add(usage.url);
            if (usage.character) characters.add(usage.character);
        }
    }
    for (const url of urls) {
        resetCorsImage(url);
        resetAnimatedImage(url);
        resetCutout(url);
        invalidateTextureRenderCache(url);
    }
    for (const character of characters) queueOneShotRefresh(character);
    spinFab();
    Logger.info(`已请求重新加载 ${urls.size} 张贴图`);
    setTimeout(() => {
        try { updateView(); } catch (_) {  }
    }, 30);
}
function spinFab() {
    if (!fab) return;
    fab.classList.remove("sca-rw-spin");
    void fab.offsetWidth;
    fab.classList.add("sca-rw-spin");
    setTimeout(() => fab?.classList.remove("sca-rw-spin"), 700);
}
function updateBadge(list) {
    if (!badge) return;
    const counts = summarizeEntries(list);
    const count = counts.loading + counts.failed;
    badge.hidden = count === 0;
    badge.textContent = count > 99 ? "99+" : String(count);
    badge.classList.toggle("sca-rw-badge-failed", counts.failed > 0);
}
function updateView() {
    if (!root || root.hidden || hiding) return;
    if (panelOpen) refreshPanelContents();
    else updateBadge(collectRoomTextures());
}
function syncRefreshWidgetVisibility() {
    if (!isChatRoomActive() || !getRefreshWidgetEnabled()) {
        if (root) {
            clearHideHint();
            closePanel();
            root.hidden = true;
        }
        return;
    }
    buildDom();
    clearHideHint();
    root.hidden = false;
    applyLayout();
    updateView();
}
function ensureTicker() {
    if (ticker) return;
    ticker = setInterval(() => {
        try { updateView(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮状态更新失败", error); }
    }, TICK_MS);
}
function setupRefreshWidget(hooks) {
    if (installed) return;
    installed = true;
    hooks.hookFunction("CommonSetScreen", 1, (args, next) => {
        const result = next(args);
        try { syncRefreshWidgetVisibility(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮显示状态同步失败", error); }
        return result;
    });
    window.addEventListener("resize", () => {
        if (!root || root.hidden) return;
        applyLayout();
    });
    window.addEventListener(REFRESH_WIDGET_EVENT, () => {
        try { syncRefreshWidgetVisibility(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮显示状态同步失败", error); }
    });
    window.addEventListener(PLAYER_LOAD_SCOPE_EVENT, () => {
        if (scopeSelect) scopeSelect.value = getPlayerLoadMode();
        try { updateView(); } catch (error) { Logger.error("[ShuangAssets] 刷新按钮加载范围更新失败", error); }
    });
    ensureTicker();
    setTimeout(() => {
        try { syncRefreshWidgetVisibility(); } catch (_) {  }
    }, 500);
}

(globalThis).ShuangAssets = { Logger };
let resolveAssets, rejectAssets;
const assetsLoaded = new Promise((resolve, reject) => { resolveAssets = resolve; rejectAssets = reject; });
function init() {
    registerAssets(assets);
    mt.afterLoad(() => {
        try {
            initAssets();
            persistenceAssetsReady();
            setupLoginBadge(u$1);
            setupDialogHooks(u$1);
            setupGifAnimationHooks(u$1);
            setupModTagHooks(u$1);
            setupItemEditBeacon(u$1);
            setupRefreshWidget(u$1);
            u$1.afterPlayerLogin(() => {
                initSettings();
            });
            console.log(`[ShuangAssets] ${ModInfo.fullName} v${ModInfo.version} ✅ loaded`);
            resolveAssets();
        } catch (error) { rejectAssets(error); }
    });
}
function setup() {
    init();
}
async function start() {
    if (globalThis.bcModSdk.getModsInfo().some(mod => mod.name === ModInfo.name)) return;
    try {
        const mod =  (globalThis).bcModSdk.registerMod({
            name: ModInfo.name,
            fullName: ModInfo.fullName,
            version: ModInfo.version,
            repository: ModInfo.repository
        });
        u$1.initWithMod(mod);
        mt.enableCustomAssetUseValidation(hasScaTag);
        setupPersistence(u$1);
        setupSettingsHooks(u$1);
        setupPropertyValidationCompat(u$1);
        setupCraftingPropertyCompat(u$1);
        registerScaPropertyData();
        u$1.hookFunction("CraftingDeserialize", 0, (args, next) => {
            const craftString = args[0];
            if (typeof craftString === "string" && craftString.length > 0) {
                const sep = typeof CraftingSerializeFieldSep !== "undefined" ? CraftingSerializeFieldSep : ",";
                const parts = craftString.split(sep);
                if (parts[0] && (!parts[3] || parts[3] === "")) {
                    parts[3] = "Crafted Item";
                    args[0] = parts.join(sep);
                }
            }
            const craft = next(args);
            if (craft && craft.ItemProperty && typeof craft.ItemProperty === "object" && craft.ItemProperty.HideBody === true) {
                craft.ItemProperty.HideHead = true;
                craft.ItemProperty.HideBodyUpper = true;
                craft.ItemProperty.HideBodyLower = true;
            }
            return craft;
        });
        u$1.hookFunction("InventoryCraft", 0, (args, next) => {
            const craft = args[3];
            if (craft && craft.Item === ASSET_NAME && craft.TypeRecord
                && typeof craft.TypeRecord === "object" && Object.keys(craft.TypeRecord).length === 0) {
                craft.TypeRecord = null;
            }
            return next(args);
        });
        u$1.hookFunction("CraftingUpdateFromItem", 0, (args, next) => {
            const result = next(args);
            try { overlayCraftingProperties(args[0]); } catch (_) {  }
            return result;
        });
        u$1.hookFunction("GLDraw2DCanvas", 0, (args, next) => {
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
        mt.setLogger(Logger);
        mt.init(setup);
        await assetsLoaded;
    } catch (error) {
        console.error(`[ShuangAssets] 初始化失败:`, error);
        throw error;
    }
}

export { start };
