const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const { rollup } = require('rollup');
const alias = require('@rollup/plugin-alias');
const resolve = require('@rollup/plugin-node-resolve');
const commonjs = require('@rollup/plugin-commonjs');

let code;
before(async () => {
    const modules = {
        gizmo: 'assets/freeTransform', settings: 'assets/settings', backupStore: 'lib/backupStore', editor: 'assets/editPanel', validation: 'assets/textureValidation', renderer: 'assets/render', importer: 'assets/importExport',
        persistence: 'lib/persistence', list: 'assets/listView', slots: 'assets/textureListCanvas',
        hide: 'assets/hideArray', shared: 'assets/state', constants: 'assets/constants', limits: 'lib/imageLimits',
        tutorial: 'assets/tutorial', tutorialPages: 'i18n/tutorial', images: 'lib/gifPlayer', i18n: 'i18n/index', catalog: 'i18n/messages', animation: 'lib/gifAnimationLoop', modTag: 'lib/modTag',
        propertyCompat: 'assets/propertyValidationCompat', refreshWidget: 'assets/refreshWidget',
        tietieConstants: 'assets/customTietie/constants',
        utils: 'lib/utils', cdnFallback: 'assets/cdnFallback',
        downloadQueue: 'lib/downloadQueue',
        serverSync: 'assets/serverSync', focus: 'assets/textureFocus', mask: 'lib/textureMask.mjs', maskContour: 'lib/maskContour.mjs',
        maskPanel: 'assets/maskPanel', maskTransform: 'assets/maskTransform', maskOverlay: 'assets/maskOverlay',
        dialogHooks: 'assets/dialogHooks',
        readiness: 'assets/textureReadiness', actionKeys: 'assets/actionKeys',
        restraintRules: 'assets/restraintRules',
        restraintPanel: 'assets/restraintPanel',
        playScriptBridge: 'assets/playScriptBridge',
        playScriptEventPanel: 'assets/playScriptEventPanel',
        customIcon: 'assets/customIcon',
        imageTrim: 'lib/imageTrim',
        colorize: 'lib/textureColorize.mjs',
        palettePanel: 'assets/palettePanel'
    };
    const bundle = await rollup({
        input: 'test-entry',
        plugins: [{ name: 'entry',
            resolveId: id => id === 'test-entry' ? id : id === '@sugarch/bc-asset-manager' ? '\0asset-manager-stub' : null,
            transform: (source, id) => id.endsWith('editPanel.js') ? source.replaceAll('import.meta.url', JSON.stringify('http://localhost:8080/assets/app-test.js')) : null,
            load: id => id === 'test-entry' ? Object.entries(modules).map(([name, file]) =>
                `export * as ${name} from ${JSON.stringify(path.resolve('src', /\.m?js$/.test(file) ? file : file + '.js'))};`).join('\n')
                : id === '\0asset-manager-stub' ? 'export const AssetManager = { imageMapping: { storage: { mapImgSrc: src => src } } };' : null },
        alias({ entries: [{ find: /^@lib\/(.*)/, replacement: path.resolve('src/lib/$1') }] }), resolve(), commonjs()]
    });
    code = (await bundle.generate({ format: 'cjs' })).output[0].code;
    await bundle.close();
});

function createFakeIndexedDB() {
    const databases = new Map();
    function createDatabase() {
        const stores = new Map();
        return {
            objectStoreNames: { contains: name => stores.has(name) },
            createObjectStore: name => { stores.set(name, new Map()); return { keyPath: "member" }; },
            transaction(name) {
                const store = stores.get(name);
                const tx = {};
                tx.objectStore = () => ({
                    get(key) {
                        const request = {};
                        queueMicrotask(() => {
                            request.result = store.get(key);
                            request.onsuccess?.();
                            queueMicrotask(() => tx.oncomplete?.());
                        });
                        return request;
                    },
                    put(value) {
                        const request = {};
                        queueMicrotask(() => {
                            store.set(value.member, value);
                            request.result = value.member;
                            request.onsuccess?.();
                            queueMicrotask(() => tx.oncomplete?.());
                        });
                        return request;
                    }
                });
                return tx;
            }
        };
    }
    return {
        databases,
        open(name) {
            const request = {};
            queueMicrotask(() => {
                let db = databases.get(name);
                const fresh = !db;
                if (fresh) { db = createDatabase(); databases.set(name, db); }
                request.result = db;
                if (fresh) request.onupgradeneeded?.();
                request.onsuccess?.();
            });
            return request;
        }
    };
}

function session(overrides = {}) {
    const calls = [];
    const player = { MemberNumber: 7, AssetFamily: 'Female3DCG', Appearance: [], Crafting: [], ExtensionSettings: {}, IsPlayer: () => true, UnregisterHook() {} };
    const context = vm.createContext({
        exports: {}, console: { log() {}, warn() {}, error() {} }, URL, AbortController, Uint8Array, DataView, Blob,
        TextEncoder, ReadableStream, setInterval: () => 0, setTimeout: () => 0, clearTimeout() {},
        indexedDB: createFakeIndexedDB(),
        Player: player, window: {}, CurrentScreen: 'ChatRoom', DialogFocusItem: null, TranslationLanguage: 'EN',
        CharacterLoadCanvas() {}, CharacterGetCurrent: () => player, CharacterRefresh: () => calls.push('refresh'),
        ChatRoomCharacterItemUpdate: () => calls.push('item'), ChatRoomCharacterUpdate: () => calls.push('room'),
        ServerPlayerAppearanceSync: () => calls.push('appearance'), ServerPlayerExtensionSettingsSync: key => calls.push(key),
        ServerAppearanceBundle: items => items.map(({ Asset, ...item }) => ({ ...item, Name: Asset.Name, Group: Asset.Group.Name })),
        AssetGet: (family, group, name) => ({ Name: name, Group: { Name: group } }),
        CraftingValidate: () => 1, CraftingSaveServer: () => calls.push('craft'),
        CraftingDecompressServerData: data => data || [], DialogCanUnlock: () => true,
        navigator: { clipboard: { readText: async () => '{}' } }, ...overrides
    });
    vm.runInContext(code, context);
    return { context, api: context.exports, player: context.Player, calls };
}

const texture = () => ({ TextureURL: 'https://example.com/image.png', ScaleX: 100, ScaleY: 100 });
test('custom assets are available only to players advertising SCA', () => {
    const hooks = {};
    const tagged = { MemberNumber: 8 };
    const untagged = { MemberNumber: 9 };
    const { api, context, player } = session({
        ChatRoomCharacter: [tagged, untagged], ChatRoomMessage() {},
        ChatRoomSyncMemberLeave() {}, ChatRoomSyncMemberJoin() {}
    });
    api.modTag.setupModTagHooks({
        hookFunction: (name, priority, callback) => { hooks[name] = callback; },
        afterPlayerLogin() {}
    });
    assert.equal(api.modTag.hasScaTag(player), true);
    hooks.ChatRoomMessage([{ Type:'Hidden', Content:'SCA_INFO', Sender:8,
        Dictionary:[{ Type:'SCA_INFO', Content:{ version:'1.0.0' } }] }], () => {});
    assert.equal(api.modTag.hasScaTag(tagged), true);
    assert.equal(api.modTag.hasScaTag(untagged), false);
    assert.equal(api.modTag.isScaUser(player.MemberNumber), true);
    assert.equal(api.modTag.isScaUser(tagged.MemberNumber), true);
    assert.equal(api.modTag.isScaUser(untagged.MemberNumber), false);
    context.ChatRoomCharacter[0] = { MemberNumber: 8 };
    assert.equal(api.modTag.isScaUser(tagged.MemberNumber), true);
    hooks.ChatRoomSyncMemberLeave([{ SourceMemberNumber:8 }], () => {});
    assert.equal(api.modTag.isScaUser(tagged.MemberNumber), false);
    // Rejoining without the plugin must not resurrect the previous tag.
    hooks.ChatRoomMessage([{ Type:'Hidden', Content:'SCA_INFO', Sender:8,
        Dictionary:[{ Type:'SCA_INFO', Content:{ version:'1.0.0' } }] }], () => {});
    assert.equal(api.modTag.isScaUser(tagged.MemberNumber), true);
    hooks.ChatRoomSyncMemberJoin([{ SourceMemberNumber:8 }], () => {});
    assert.equal(api.modTag.isScaUser(tagged.MemberNumber), false);
});

test('settings registration uses its own key for immediate and delayed initialization', () => {
    for (const delayed of [false, true]) {
        const registrations = [], pending = [];
        const register = entry => registrations.push(entry);
        const { api, context } = session({
            PreferenceRegisterExtensionSetting: delayed ? undefined : register,
            setTimeout: callback => pending.push(callback)
        });
        api.settings.initSettings();
        if (delayed) {
            assert.equal(registrations.length, 0);
            assert.equal(pending.length, 1);
            context.PreferenceRegisterExtensionSetting = register;
            pending.shift()();
        }
        assert.equal(registrations.length, 1);
        assert.equal(registrations[0].Identifier, 'ShuangCustomAssets');
        assert.equal(typeof registrations[0].load, 'function');
    }
});

test('old 15-second image timeout default migrates to 60 seconds once', () => {
    const { api } = session();
    const s = api.settings.getSettings();
    assert.equal(s.imageLimitTimeoutMs, 60000);
    assert.equal(s.settingsVersion, 2);
    // Simulate a legacy saved settings object with the old default and no schema marker.
    delete s.settingsVersion;
    s.imageLimitTimeoutMs = 15000;
    assert.equal(api.settings.getSettings().imageLimitTimeoutMs, 60000);
    assert.equal(s.settingsVersion, 2);
    // Custom or later-selected values after migration are preserved.
    s.imageLimitTimeoutMs = 15000;
    assert.equal(api.settings.getSettings().imageLimitTimeoutMs, 15000);
    delete s.settingsVersion;
    s.imageLimitTimeoutMs = 30000;
    assert.equal(api.settings.getSettings().imageLimitTimeoutMs, 30000);
});

function item(textures = [texture()]) {
    return { Asset: { Name: '自定义贴图', Group: { Name: 'ItemTorso' } }, Property: { Textures: textures } };
}



test('settings scroll follows touch moves because the game blocks native panning', () => {
    const { api } = session({ getComputedStyle: () => ({ overflowY: 'auto' }) });
    const listeners = new Map();
    const container = {
        addEventListener(type, handler) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(handler);
        },
        fire(type, event) { for (const handler of listeners.get(type) || []) handler(event); },
        setPointerCapture() {}, hasPointerCapture: () => false, releasePointerCapture() {}
    };
    const scroller = { scrollHeight: 900, clientHeight: 300, scrollTop: 100, parentElement: container, closest: () => null };
    api.settings.enableSettingsDragScroll(container);

    let prevented = 0, stopped = 0;
    const event = (touches, target = scroller) => ({
        touches, changedTouches: touches, target,
        preventDefault: () => { prevented++; }, stopPropagation: () => { stopped++; }
    });
    container.fire('touchstart', event([{ identifier: 1, clientY: 300 }]));
    // 手指抖动低于阈值时不滚动、也不吞掉点击。
    container.fire('touchmove', event([{ identifier: 1, clientY: 296 }]));
    assert.equal(scroller.scrollTop, 100);
    assert.equal(prevented, 0);
    // 超过阈值后按整段位移滚动，后续 move 连续生效，不会一次只走一小步。
    container.fire('touchmove', event([{ identifier: 1, clientY: 280 }]));
    assert.equal(scroller.scrollTop, 120);
    container.fire('touchmove', event([{ identifier: 1, clientY: 200 }]));
    assert.equal(scroller.scrollTop, 200);
    assert.equal(prevented, 2);
    assert.equal(stopped, 2);

    container.fire('touchend', event([{ identifier: 1, clientY: 200 }]));
    let clickPrevented = 0;
    container.fire('click', { preventDefault: () => { clickPrevented++; }, stopPropagation() {} });
    assert.equal(clickPrevented, 1);
});

test('settings scroll ignores touch drags that start on form fields', () => {
    const { api } = session({ getComputedStyle: () => ({ overflowY: 'auto' }) });
    const listeners = new Map();
    const container = {
        addEventListener(type, handler) {
            if (!listeners.has(type)) listeners.set(type, []);
            listeners.get(type).push(handler);
        },
        fire(type, event) { for (const handler of listeners.get(type) || []) handler(event); },
        setPointerCapture() {}, hasPointerCapture: () => false, releasePointerCapture() {}
    };
    const scroller = { scrollHeight: 900, clientHeight: 300, scrollTop: 100, parentElement: container, closest: () => null };
    const input = { parentElement: scroller, closest: selector => selector.includes('input') ? input : null };
    api.settings.enableSettingsDragScroll(container);

    container.fire('touchstart', { touches: [{ identifier: 1, clientY: 300 }], changedTouches: [{ identifier: 1, clientY: 300 }], target: input, preventDefault() {} });
    container.fire('touchmove', { touches: [{ identifier: 1, clientY: 200 }], changedTouches: [{ identifier: 1, clientY: 200 }], target: scroller, preventDefault() {} });
    assert.equal(scroller.scrollTop, 100);
});

test('slider image is scaled to the existing handle size and resolves against the application host', () => {
    const images = [];
    const { api } = session({ MainCanvas: { fillRect() {} }, DrawImageResize: (...args) => images.push(args) });
    api.editor.drawBarField(api.constants.BAR_FIELDS[0]);
    assert.equal(images[0][0], 'http://localhost:8080/SCA_slider.png');
    assert.deepEqual(images[0].slice(3), [35, 35]);
    const png = fs.readFileSync('assets/SCA_slider.png');
    assert.ok(png.readUInt32BE(16) > 0);
    assert.equal(png.readUInt32BE(20), png.readUInt32BE(16));
});



test('master switch and owner blocking stop texture rendering and preview requests', async () => {
    let fetched = 0;
    const { api, context, player } = session({ fetch: () => { fetched++; throw Error('unexpected request'); } });
    assert.equal(api.settings.getImageLoadingEnabled(), true);
    api.settings.getSettings().imagesEnabled = false;
    const target = item();
    api.renderer.renderTexture({}, () => {}, { C: player, CA: target, L: 'Layer2' });
    assert.equal(api.slots.textureStatus(texture(), player).state, 'disabled');
    assert.equal(api.settings.isUrlAllowed('https://cdn.discordapp.com/a.png'), false);
    api.limits.setTextureDownloadsEnabled(false);
    await assert.rejects(api.limits.fetchImageBuffer('https://example.com/a.png'), { name: 'AbortError' });
    assert.equal(fetched, 0);
    api.settings.getSettings().imagesEnabled = true;
    api.settings.togglePlayerBlocked(99);
    assert.equal(api.settings.isPlayerBlocked(99), true);
    assert.equal(api.slots.textureStatus(texture(), { MemberNumber: 99 }).state, 'blocked');
    api.settings.togglePlayerBlocked(99);
    assert.equal(api.settings.isPlayerBlocked(99), false);
    api.settings.togglePlayerBlocked(player.MemberNumber);
    assert.equal(api.settings.isPlayerBlocked(player.MemberNumber), false);
});

test('refresh widget preference defaults on and follows the saved setting', () => {
    const { api } = session();
    assert.equal(api.settings.getRefreshWidgetEnabled(), true);
    api.settings.getSettings().refreshWidgetEnabled = false;
    assert.equal(api.settings.getRefreshWidgetEnabled(), false);
});

test('player load scope skips out-of-scope textures before they enter the download queue', () => {
    let fetched = 0;
    const { api, player } = session({ fetch: () => { fetched++; throw Error('unexpected request'); } });
    api.settings.getSettings().urlLoadMode = 'unrestricted';
    player.FriendList = [8];
    player.WhiteList = [10];
    const character = (memberNumber, extra = {}) => ({ MemberNumber: memberNumber, DrawPose: [], ...extra });
    const ownerCharacter = character(11, { IsOwner: () => true });
    const loverCharacter = character(12, { IsLoverOfPlayer: () => true });
    const allowed = target => api.settings.isCharacterTextureLoadAllowed(target);
    const makeItem = () => {
        const target = item([{ ...texture(), ScaleX: 100, ScaleY: 100 }]);
        target.Property.HideHead = true;
        target.Property.HideOnlyWhenReady = true;
        return target;
    };

    assert.equal(api.settings.getPlayerLoadMode(), 'all');
    assert.equal(allowed(character(9)), true);

    assert.equal(api.settings.setPlayerLoadMode('owner'), 'owner');
    assert.equal(allowed(player), true);
    assert.equal(allowed(ownerCharacter), true);
    assert.equal(allowed(loverCharacter), false);
    assert.equal(allowed(character(8)), false);

    assert.equal(api.settings.setPlayerLoadMode('lover'), 'lover');
    assert.equal(allowed(ownerCharacter), true);
    assert.equal(allowed(loverCharacter), true);
    assert.equal(allowed(character(10)), false);

    assert.equal(api.settings.setPlayerLoadMode('whitelist'), 'whitelist');
    assert.equal(allowed(character(10)), true);
    assert.equal(allowed(character(8)), false);
    assert.equal(allowed(character(9)), false);

    assert.equal(api.settings.setPlayerLoadMode('friends'), 'friends');
    assert.equal(api.settings.getSettings().playerLoadScope, 'friends');
    assert.equal(allowed(player), true);
    assert.equal(allowed(character(8)), true);
    assert.equal(allowed(character(10)), true);
    assert.equal(allowed(character(9)), false);

    // 范围外玩家：渲染直接跳过、异常保护也不触发缓存查询，贴图不进入下载队列
    const strangerItem = makeItem();
    api.renderer.renderTexture({}, () => {}, { C: character(9), CA: strangerItem, L: 'Layer1' });
    assert.equal(fetched, 0);
    const queueStats = api.downloadQueue.getTextureDownloadQueueStats();
    assert.equal(queueStats.active, 0);
    assert.equal(queueStats.waiting, 0);
    assert.equal(strangerItem.Property.Hide, undefined);

    assert.equal(api.settings.setPlayerLoadMode('none'), 'none');
    assert.equal(allowed(player), false);
    assert.equal(allowed(character(8)), false);
    assert.equal(api.settings.setPlayerLoadMode('bogus'), 'all');
    assert.equal(api.settings.getSettings().playerLoadScope, 'all');
});

test('crafting page writes plugin properties back into the craft slot', () => {
    const slot = { ItemProperty: { TypeRecord: {} } };
    const compressed = [];
    const { api, context, calls } = session({
        CurrentScreen: 'Crafting',
        CraftingSelectedItem: slot,
        CraftingPreview: { Appearance: [] },
        // 模拟 BC：白名单压缩后把插件字段丢掉
        CraftingUpdateFromItem: item => { compressed.push(item); slot.ItemProperty = { TypeRecord: {} }; },
    });
    const item = {
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemMisc' } },
        Property: {
            Textures: [{ TextureURL: 'https://example.com/a.png' }],
            HideHead: true,
            HideOverrides: { Clothes: true },
            RestraintStates: [{
                id: 's1', name: 'Hands', allowPose: ['BackBoxTie'],
                blindLevel: 1, eyeExpression: 'Closed', gagLevel: 2, mouthExpression: 'Open',
            }],
            ActiveRestraintState: 's1',
            SetPose: [],
            AllowActivePose: ['BackBoxTie'],
            Effect: ['BlindLight', 'GagNormal'],
        },
    };
    context.CraftingPreview.Appearance.push(item);

    api.serverSync.syncItemToServer(item);

    assert.equal(compressed.length, 1, 'BC 的 CraftingUpdateFromItem 被调用');
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.Textures)), item.Property.Textures);
    assert.equal(slot.ItemProperty.HideHead, true);
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.HideOverrides)), { Clothes: true });
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.RestraintStates)), item.Property.RestraintStates);
    assert.equal(slot.ItemProperty.ActiveRestraintState, 's1');
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.AllowActivePose)), ['BackBoxTie']);
    assert.deepEqual(JSON.parse(JSON.stringify(slot.ItemProperty.Effect)), ['BlindLight', 'GagNormal']);
    assert.equal(slot.ItemProperty.TypeRecord, undefined, 'TypeRecord 不留在 ItemProperty');
    assert.equal(calls.includes('item'), false, '制作页不走房间同步');
});

test('crafting bundle whitelist keeps plugin properties and respects omit', () => {
    const { api, context } = session();
    let hook = null;
    context.ItemPropertiesGetBundleProperties = () => ({ properties: new Set(['Opacity']), extendedOptions: [] });
    api.propertyCompat.setupCraftingPropertyCompat({ hookFunction: (name, priority, callback) => { hook = callback; } });

    const own = hook(
        [{ Asset: { Name: api.constants.ASSET_NAME } }, {}],
        () => context.ItemPropertiesGetBundleProperties(),
    );
    assert.equal(own.properties.has('Textures'), true);
    assert.equal(own.properties.has('HideHead'), true);
    assert.equal(own.properties.has('Opacity'), true, 'BC 原有字段保留');

    const omitted = hook(
        [{ Asset: { Name: api.constants.ASSET_NAME } }, { omit: ['Textures'] }],
        () => ({ properties: new Set(), extendedOptions: [] }),
    );
    assert.equal(omitted.properties.has('Textures'), false, '调用方 omit 的键不补');

    assert.equal(own.properties.has('RestraintStates'), true);
    assert.equal(own.properties.has('ActiveRestraintState'), true);
    assert.equal(own.properties.has('SetPose'), true);
    assert.equal(own.properties.has('AllowActivePose'), true);
    assert.equal(own.properties.has('Effect'), true);
    assert.equal(own.properties.has('PlayScript'), true, '保留 PlayScript 道具标记');

    const other = hook([{ Asset: { Name: 'OtherAsset' } }, {}], () => ({ properties: new Set(), extendedOptions: [] }));
    assert.equal(other.properties.has('Textures'), false, '其他道具不受影响');
});

test('login sanitized incoming data cannot overwrite a complete backup', async () => {
    const { api, player } = session();
    const saved = item();
    const craft = { Item: saved.Asset.Name, Name: 'kept', ItemProperty: saved.Property };
    await seedBackup(api, { version: 1,
        appearance: [{ Name: saved.Asset.Name, Group: 'ItemTorso', Property: saved.Property }], crafts: { 0: craft } });
    let login;
    api.persistence.setupPersistence({ hookFunction: (name, priority, fn) => { if (name === 'LoginResponse') login = fn; } });
    login([{ MemberNumber: player.MemberNumber, Appearance: [{ Name: saved.Asset.Name, Group: 'ItemTorso', Property: {} }],
        Crafting: [{ Item: saved.Asset.Name, Name: 'kept', ItemProperty: {} }] }], () => {});
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Appearance[0].Property.Textures.length, 1);
    assert.equal(player.Crafting[0].ItemProperty.Textures.length, 1);
});

test('Craft validation that strips textures retains backup and does not install stripped data', async () => {
    const { api, player } = session({ CraftingValidate: craft => { craft.ItemProperty = {}; return 1; } });
    const saved = { Item: '自定义贴图', Name: 'kept', ItemProperty: item().Property };
    await seedBackup(api, { version: 1, appearance: [], crafts: { 0: saved } });
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Crafting[0], undefined);
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.crafts[0].ItemProperty.Textures.length, 1);
});

test('late asset readiness refreshes the Craft index before validation', async () => {
    let rebuilt = false;
    const { api, player, context } = session({ CraftingAssets: {},
        CraftingAssetsPopulate: () => { rebuilt = true; return { '自定义贴图': ['registered'] }; },
        CraftingValidate: () => { assert.equal(rebuilt, true); return 2; }
    });
    await seedBackup(api, { version: 1, appearance: [], crafts: { 0: { Item: '自定义贴图', Name: 'saved', ItemProperty: item().Property } } });
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Crafting[0].Name, 'saved');
    assert.deepEqual(context.CraftingAssets['自定义贴图'], ['registered']);
});

test('large backups are stored in IndexedDB instead of ExtensionSettings', async () => {
    const { api, player } = session();
    await api.persistence.persistenceAssetsReady();
    const large = item(); large.Property.Textures[0].Alias = 'x'.repeat(180000);
    player.Appearance = [large];
    await api.persistence.backupAppearance();
    assert.equal(player.ExtensionSettings[api.persistence.SETTINGS_KEY].appearanceBackup, undefined);
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance[0].Property.Textures[0].Alias.length, 180000);
});

test('other-player block shortcut remains usable for locked items and cannot block self', () => {
    const { api, context, player } = session({ MouseIn: () => true, DialogCanUnlock: () => false });
    context.CharacterGetCurrent = () => ({ MemberNumber: 99 });
    context.DialogFocusItem = item(); context.DialogFocusItem.Property.LockedBy = 'Padlock';
    assert.equal(api.list.handlePlayerBlockClick(), true);
    assert.equal(api.settings.isPlayerBlocked(99), true);
    assert.equal(api.list.handlePlayerBlockClick(), true);
    assert.equal(api.settings.isPlayerBlocked(99), false);
    context.CharacterGetCurrent = () => player;
    assert.equal(api.list.handlePlayerBlockClick(), false);
});

test('pose input is sanitized, legacy scale migrates, zero values remain valid', () => {
    const { api } = session();
    const value = api.validation.sanitizeTexture({ Scale: 0, Opacity: 0, PoseSettings: {
        'BaseUpper+Kneel': { enabled: true, TextureURL: 123, Rotation: 'Infinity', Scale: 25 }, broken: null
    } });
    assert.equal(value.PoseSettings, undefined, 'legacy PoseSettings migrates into ActionSettings');
    assert.equal(value.StateSettings, undefined, 'legacy StateSettings migrates into ActionSettings');
    assert.equal(value.ActionSettings['BaseUpper+Kneel'].ScaleX, 25);
    const result = api.renderer.resolvePoseParams(value, ['BaseUpper', 'Kneel']);
    assert.equal(result.TextureURL, '');
    assert.equal(result.ScaleX, 25);
    assert.equal(result.Opacity, 0);
    assert.equal(value.ScaleX, 0);
    assert.equal(result.Rotation, 0);
});

test('mask fields are sanitized, defaulted and override per action', () => {
    const { api } = session();
    const value = api.validation.sanitizeTexture({
        MaskURL: '  https://example.com/mask.png  ',
        MaskMode: 'cut',
        ActionSettings: {
            'Yoked+Kneel': { enabled: true, MaskURL: ' https://example.com/pose.png ', MaskMode: 'keep' },
            Hogtied: { enabled: true, OffsetX: 5 }
        }
    });
    assert.equal(value.MaskURL, 'https://example.com/mask.png');
    assert.equal(value.MaskMode, 'cut');
    assert.equal(value.ActionSettings['Yoked+Kneel'].MaskURL, 'https://example.com/pose.png');
    assert.equal(value.ActionSettings['Yoked+Kneel'].MaskMode, 'keep');
    assert.equal(value.ActionSettings.Hogtied.MaskURL, undefined, '未设置的动作字段继续继承全局');
    assert.equal(value.ActionSettings.Hogtied.MaskMode, undefined);

    const base = api.renderer.resolvePoseParams(value, ['BaseUpper', 'BaseLower']);
    assert.equal(base.MaskURL, 'https://example.com/mask.png');
    assert.equal(base.MaskMode, 'cut');
    const pose = api.renderer.resolvePoseParams(value, ['Yoked', 'Kneel']);
    assert.equal(pose.MaskURL, 'https://example.com/pose.png');
    assert.equal(pose.MaskMode, 'keep');
    const inherited = api.renderer.resolvePoseParams(value, ['Hogtied']);
    assert.equal(inherited.MaskURL, 'https://example.com/mask.png');
    assert.equal(inherited.MaskMode, 'cut');

    const legacy = api.validation.sanitizeTexture({
        PoseSettings: { 'Yoked+Kneel': { enabled: true, MaskURL: 'https://example.com/legacy.png', MaskMode: 'cut' } }
    });
    assert.equal(legacy.PoseSettings, undefined);
    assert.equal(legacy.ActionSettings['Yoked+Kneel'].MaskURL, 'https://example.com/legacy.png');
    assert.equal(legacy.ActionSettings['Yoked+Kneel'].MaskMode, 'cut');

    assert.equal(api.validation.sanitizeTexture({ MaskMode: 'weird' }).MaskMode, 'keep');
    assert.equal(api.validation.sanitizeTexture({ MaskURL: 123 }).MaskURL, '');
    assert.equal(api.validation.sanitizeTexture({ MaskURL: 'x'.repeat(1200) }).MaskURL.length, 1000);
    assert.equal(api.validation.sanitizeTexture({}).MaskURL, '');
    assert.equal(api.validation.sanitizeTexture({}).MaskMode, 'keep');

    const preserved = api.validation.sanitizeTexturePreservingUnknown({
        MaskURL: 'https://example.com/m.png', MaskMode: 'cut', FutureMaskField: true
    });
    assert.equal(preserved.MaskURL, 'https://example.com/m.png');
    assert.equal(preserved.MaskMode, 'cut');
    assert.equal(preserved.FutureMaskField, true);
});

test('mask plan resolves URL, domain, mode and size limits', () => {
    const { api } = session();
    const plan = api.mask.resolveMaskPlan(
        { MaskURL: ' https://example.com/mask.png ', MaskMode: 'cut' },
        { resolveUrl: url => 'resolved:' + url, isAllowed: () => true }
    );
    assert.equal(plan.configured, true);
    assert.equal(plan.rawUrl, 'https://example.com/mask.png');
    assert.equal(plan.url, 'resolved:https://example.com/mask.png');
    assert.equal(plan.mode, 'cut');
    assert.equal(plan.composite, 'destination-out');
    assert.equal(plan.allowed, true);

    const untrusted = api.mask.resolveMaskPlan(
        { MaskURL: 'https://bad.example/mask.png', MaskMode: 'keep' },
        { resolveUrl: url => 'resolved:' + url, isAllowed: () => false }
    );
    assert.equal(untrusted.configured, true);
    assert.equal(untrusted.allowed, false);
    assert.equal(untrusted.url, '');
    assert.equal(untrusted.composite, 'destination-in');

    const empty = api.mask.resolveMaskPlan({ MaskURL: '', MaskMode: 'weird' });
    assert.equal(empty.configured, false);
    assert.equal(empty.mode, 'keep');
    assert.equal(empty.composite, 'destination-in');

    assert.equal(api.mask.normalizeMaskMode('cut'), 'cut');
    assert.equal(api.mask.normalizeMaskMode('nope'), 'keep');
    assert.equal(api.mask.isMaskTooLarge(4096, 4096), false);
    assert.equal(api.mask.isMaskTooLarge(4097, 4096), true);
    assert.equal(api.mask.isMaskTooLarge(8192, 1), false);
    assert.equal(api.mask.isMaskTooLarge(8193, 1), true);

    assert.equal(api.mask.mergeMaskStatus('ready', 'ready', false), 'ready');
    assert.equal(api.mask.mergeMaskStatus('ready', 'loading', true), 'loading');
    assert.equal(api.mask.mergeMaskStatus('ready', 'failed', true), 'failed');
    assert.equal(api.mask.mergeMaskStatus('ready', 'too_large', true), 'failed');
    assert.equal(api.mask.mergeMaskStatus('ready', 'untrusted', true), 'failed');
    assert.equal(api.mask.mergeMaskStatus('failed', 'ready', true), 'failed');
    assert.equal(api.mask.mergeMaskStatus('loading', 'ready', true), 'loading');
});

const plainJson = value => JSON.parse(JSON.stringify(value));

test('mask shape fields sanitize, clamp and inherit per action', () => {
    const { api } = session();
    const value = api.validation.sanitizeTexture({
        MaskShape: ' thigh ',
        MaskSourceTransforms: {
            custom: {
                MaskOffsetX: 99999, MaskOffsetY: -3.6, MaskScaleX: 150, MaskScaleY: 'bad',
                MaskScaleLocked: false, MaskRotation: 400, MaskMirrorH: true
            },
            body: 'invalid',
            unknown: { MaskOffsetX: 5 }
        },
        MaskPoints: [[1.4, -2], [300, 400], [5000, 9999], null, 'x', [NaN, 2]],
        MaskShapeWidth: 99999,
        MaskShapeHeight: -5,
        MaskFollowTexture: false,
        MaskOffsetX: 2.6,
        MaskOffsetY: -400,
        MaskScaleX: 2000.4,
        MaskScaleY: 20,
        MaskScaleLocked: false,
        MaskRotation: -400,
        MaskMirrorH: true,
        MaskMirrorV: true,
        ActionSettings: {
            'Yoked+Kneel': {
                enabled: true, MaskShape: 'calf', MaskFollowTexture: false, MaskMode: 'cut', MaskOffsetX: 10,
                MaskSourceTransforms: { body: { MaskOffsetX: 25 } }
            }
        }
    });
    assert.equal(value.MaskShape, 'thigh');
    assert.deepEqual(plainJson(value.MaskSourceTransforms), {
        custom: {
            MaskOffsetX: 10000, MaskOffsetY: -3, MaskScaleX: 150, MaskScaleY: 100,
            MaskScaleLocked: false, MaskRotation: 360, MaskMirrorH: true, MaskMirrorV: false
        }
    });
    assert.deepEqual(plainJson(value.MaskPoints), [[1, 0], [300, 400], [5000, 8192]]);
    assert.equal(value.MaskShapeWidth, 8192);
    assert.equal(value.MaskShapeHeight, 0);
    assert.equal(value.MaskFollowTexture, false);
    assert.equal(value.MaskOffsetX, 2);
    assert.equal(value.MaskOffsetY, -400);
    assert.equal(value.MaskScaleX, 2000);
    assert.equal(value.MaskScaleY, 20);
    assert.equal(value.MaskScaleLocked, false);
    assert.equal(value.MaskRotation, -360);
    assert.equal(value.MaskMirrorH, true);
    assert.equal(value.MaskMirrorV, true);

    const cow = value.ActionSettings['Yoked+Kneel'];
    assert.equal(cow.MaskShape, 'calf');
    assert.equal(cow.MaskMode, 'cut');
    assert.equal(cow.MaskOffsetX, 10);
    assert.equal(cow.MaskSourceTransforms.body.MaskOffsetX, 25);
    assert.equal(cow.MaskSourceTransforms.body.MaskScaleX, 100);
    assert.equal(cow.MaskOffsetY, undefined, '未设置的蒙版字段继续继承全局');

    const base = api.renderer.resolvePoseParams(value, ['BaseUpper', 'BaseLower']);
    assert.equal(base.MaskShape, 'thigh');
    assert.equal(base.MaskOffsetX, 2);
    const pose = api.renderer.resolvePoseParams(value, ['Yoked', 'Kneel']);
    assert.equal(pose.MaskShape, 'calf');
    assert.equal(pose.MaskMode, 'cut');
    assert.equal(pose.MaskOffsetX, 10);
    assert.equal(pose.MaskOffsetY, -400);
    const fallback = api.renderer.resolvePoseParams(value, ['Hogtied']);
    assert.equal(fallback.MaskShape, 'thigh');

    const legacy = api.validation.sanitizeTexture({});
    assert.equal(legacy.MaskShape, '');
    assert.equal(legacy.MaskParts.length, 0);
    assert.equal(legacy.MaskPoints.length, 0);
    assert.equal(legacy.MaskFollowTexture, true);
    assert.equal(legacy.MaskScaleLocked, true);
    assert.equal(legacy.MaskOffsetX, 0);
    assert.deepEqual(plainJson(legacy.MaskSourceTransforms), {});
    assert.ok(Array.isArray(api.validation.sanitizeTexture({}).MaskPoints));
    assert.equal(api.validation.sanitizeTexture({ MaskShape: 'nonsense' }).MaskShape, '');

    const multi = api.validation.sanitizeTexture({
        MaskShape: ' bodyParts ',
        MaskParts: ['handsRight', 'head', 'handsLeft', 'head', 'unknown'],
        ActionSettings: { Hogtied: { enabled: true, MaskParts: ['feet', 'head'] } }
    });
    assert.equal(multi.MaskShape, 'bodyParts');
    assert.deepEqual(plainJson(multi.MaskParts), ['head', 'handsLeft', 'handsRight']);
    assert.deepEqual(plainJson(multi.ActionSettings.Hogtied.MaskParts), ['head', 'feet']);
    const multiPose = api.renderer.resolvePoseParams(multi, ['Hogtied']);
    assert.deepEqual(plainJson(multiPose.MaskParts), ['head', 'feet']);
    assert.equal(api.readiness.renderParamsEqual(
        { MaskParts: ['head', 'handsLeft'] },
        { MaskParts: ['handsLeft', 'head'] }
    ), true);
    assert.equal(api.readiness.renderParamsEqual(
        { MaskParts: ['head'] },
        { MaskParts: ['head', 'handsLeft'] }
    ), false);
});

test('mask plan supports body presets and custom shapes, and layout maps independently', () => {
    const { api } = session();
    const body = api.mask.resolveMaskPlan({ MaskShape: 'thigh', MaskURL: 'https://example.com/fallback.png', MaskMode: 'cut' });
    assert.equal(body.configured, true);
    assert.equal(body.source, 'body');
    assert.equal(body.shape, 'thigh');
    assert.deepEqual(plainJson(body.parts), ['thigh']);
    assert.equal(body.url, '');
    assert.equal(body.rawUrl, 'https://example.com/fallback.png');
    assert.equal(body.composite, 'destination-out');

    const multiParts = api.mask.resolveMaskPlan({
        MaskShape: 'bodyParts', MaskParts: ['handsRight', 'head', 'handsLeft', 'bad']
    });
    assert.equal(multiParts.configured, true);
    assert.equal(multiParts.source, 'body');
    assert.deepEqual(plainJson(multiParts.parts), ['head', 'handsLeft', 'handsRight']);
    const emptyParts = api.mask.resolveMaskPlan({ MaskShape: 'bodyParts', MaskParts: [] });
    assert.equal(emptyParts.configured, false);
    assert.equal(emptyParts.invalid, true);
    assert.deepEqual(plainJson(api.mask.normalizeMaskParts(['feet', 'handsLeft', 'nope', 'head', 'feet'])),
        ['head', 'handsLeft', 'feet']);

    const invalidCustom = api.mask.resolveMaskPlan({ MaskShape: 'custom', MaskPoints: [[0, 0], [10, 10]] });
    assert.equal(invalidCustom.configured, false);
    assert.equal(invalidCustom.invalid, true);
    const custom = api.mask.resolveMaskPlan({ MaskShape: 'custom', MaskPoints: [[0, 0], [10, 0], [10, 10]] });
    assert.equal(custom.configured, true);
    assert.equal(custom.source, 'custom');
    assert.equal(custom.shape, 'custom');

    const geometry = {
        anchorX: 125, anchorY: 925, width: 300, height: 150,
        centerX: 275, centerY: 1000, rotation: 20
    };
    const legacy = api.mask.computeMaskLayout({ MaskFollowTexture: true, MirrorH: true }, geometry, 50, 60);
    assert.equal(legacy.independent, false);
    assert.equal(legacy.width, 300);
    assert.equal(legacy.height, 150);
    assert.equal(legacy.centerX, 275);
    assert.equal(legacy.centerY, 1000);
    assert.equal(legacy.rotation, 20);
    assert.equal(legacy.mirrorH, true);

    const independent = api.mask.computeMaskLayout({
        MaskFollowTexture: false,
        MaskOffsetX: 10, MaskOffsetY: 20,
        MaskScaleX: 50, MaskScaleY: 200,
        MaskRotation: -30, MaskMirrorH: true, MaskMirrorV: false
    }, geometry, 200, 50);
    assert.equal(independent.independent, true);
    assert.equal(independent.width, 100);
    assert.equal(independent.height, 100);
    assert.equal(independent.centerX, 185);
    assert.equal(independent.centerY, 995);
    assert.equal(independent.rotation, -30);
    assert.equal(independent.mirrorH, true);
    assert.equal(independent.mirrorV, false);

    const mappedCenter = api.mask.mapMaskPoint(independent, 0.5, 0.5);
    assert.equal(mappedCenter.x, 185);
    assert.equal(mappedCenter.y, 995);
    const mirrored = api.mask.mapMaskPoint({ centerX: 100, centerY: 50, width: 40, height: 20, rotation: 0, mirrorH: true, mirrorV: false }, 1, 0);
    assert.equal(mirrored.x, 80);
    assert.equal(mirrored.y, 40);

    const size = api.mask.normalizeMaskShapeSize(0, 0, [[10, 20], [300, 400]]);
    assert.deepEqual(plainJson(size), { width: 300, height: 400 });
    assert.deepEqual(plainJson(api.mask.getBodyShapeInitialFields('bodyUpper')), {
        MaskFollowTexture: false, MaskOffsetX: 0, MaskOffsetY: 0,
        MaskScaleX: 100, MaskScaleY: 100, MaskScaleLocked: true,
        MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
    });
    assert.deepEqual(plainJson(api.mask.getBodyShapeFallbackPlacement('bodyUpper', 700)), { x: 0, y: 700 });
    assert.deepEqual(plainJson(api.mask.getBodyShapeFallbackPlacement('calf', 700)), { x: 0, y: 1162 });
    const bodyLayout = api.mask.computeMaskLayout(
        { MaskShape: 'bodyLower', MaskFollowTexture: false, MaskOffsetX: 4, MaskOffsetY: -6 },
        geometry, 500, 538, { x: 0, y: 1162 }
    );
    assert.equal(bodyLayout.centerX, 4 + 250);
    assert.equal(bodyLayout.centerY, -6 + 1162 + 269);

    const fields = api.mask.computeIndependentMaskFields({
        textureWidth: 300, textureHeight: 150,
        textureOffsetX: 5, textureOffsetY: 7,
        textureRotation: 45, textureMirrorH: true,
        maskWidth: 500, maskHeight: 500
    });
    assert.equal(fields.MaskFollowTexture, false);
    assert.equal(fields.MaskOffsetX, 5);
    assert.equal(fields.MaskOffsetY, 7);
    assert.equal(fields.MaskScaleX, 60);
    assert.equal(fields.MaskScaleY, 30);
    assert.equal(fields.MaskScaleLocked, false);
    assert.equal(fields.MaskRotation, 45);
    assert.equal(fields.MaskMirrorH, true);

    const lowerUrl = 'https://cdn.example/Assets/Female3DCG/BodyLower/Kneel/Normal_White.png';
    const upperUrl = 'https://cdn.example/Assets/Female3DCG/BodyUpper/Hogtied/Normal_White.png';
    const armsLeftUrl = 'https://cdn.example/Assets/Female3DCG/ArmsLeft/Normal_White.png';
    const handsLeftUrl = 'https://cdn.example/Assets/Female3DCG/HandsLeft/Normal_White.png';
    const handsRightUrl = 'https://cdn.example/Assets/Female3DCG/HandsRight/Normal_White.png';
    const headUrl = 'https://cdn.example/Assets/Female3DCG/Head/Default_White.png';
    const character = { DrawnAssets: new Set([lowerUrl, upperUrl, armsLeftUrl, handsLeftUrl, handsRightUrl, headUrl]) };
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'calf'), lowerUrl);
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'bodyUpper'), upperUrl);
    assert.equal(api.mask.findBodyShapeAssetUrl({ DrawnAssets: new Set([upperUrl]) }, 'thigh'), '');
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'bodyLower'), lowerUrl);
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'handsLeft'), handsLeftUrl);
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'armsLeft'), armsLeftUrl);
    assert.equal(api.mask.findBodyShapeAssetUrl(character, 'head'), headUrl);
    assert.equal(api.mask.getBodyPartGroupName('handsRight'), 'HandsRight');
    assert.equal(api.mask.getBodyPartGroupName('feet'), 'BodyLower');
    assert.deepEqual(plainJson(api.mask.getBodyShapeFallbackPlacement('head', 700)), { x: 0, y: 700 });
    assert.deepEqual(plainJson(api.mask.getBodyShapeFallbackPlacement('feet', 700)), { x: 0, y: 1162 });
    const fullPose = { DrawPose: ['Hogtied'], DrawnAssets: new Set([upperUrl]) };
    assert.equal(api.mask.findBodyShapeAssetUrl(fullPose, 'bodyLower'), '');
    assert.equal(api.mask.findBodyShapeAssetUrl(fullPose, 'thigh'), '');
    assert.equal(api.mask.findBodyShapeAssetUrl(fullPose, 'calf'), '');
    assert.equal(api.mask.findBodyShapeAssetUrl(fullPose, 'feet'), '');
});

test('additive mask sources compose into one union and cascade body parts', () => {
    const { api } = session();
    const points = [[0, 0], [250, 0], [250, 300], [0, 300]];
    const value = api.validation.sanitizeTexture({
        MaskSources: ['body', 'image', 'custom'],
        MaskURL: ' https://example.com/mask.png ',
        MaskMode: 'cut',
        MaskParts: ['feetLeft', 'feet', 'head'],
        MaskPoints: points,
        MaskShapeWidth: 250,
        MaskShapeHeight: 300,
        ActionSettings: {
            Hogtied: {
                enabled: true, MaskSources: ['custom', 'body'],
                MaskParts: ['thighLeft', 'thighRight']
            }
        }
    });
    assert.deepEqual(plainJson(value.MaskSources), ['image', 'custom', 'body']);
    assert.deepEqual(plainJson(value.MaskParts), ['head', 'feet', 'feetLeft']);
    assert.equal(value.MaskShape, 'bodyParts');
    assert.deepEqual(plainJson(value.ActionSettings.Hogtied.MaskSources), ['custom', 'body']);
    assert.deepEqual(plainJson(value.ActionSettings.Hogtied.MaskParts), ['thighLeft', 'thighRight']);

    const plan = api.mask.resolveMaskPlan(value, {
        resolveUrl: url => 'resolved:' + url,
        isAllowed: () => true
    });
    assert.equal(plan.configured, true);
    assert.deepEqual(plainJson(plan.sources.map(source => source.kind)), ['image', 'custom', 'body']);
    assert.equal(plan.url, 'resolved:https://example.com/mask.png');
    assert.equal(plan.composite, 'destination-out');

    assert.deepEqual(plainJson(api.mask.toggleMaskPartSelection([], 'feet')),
        ['feet', 'feetLeft', 'feetRight']);
    assert.deepEqual(plainJson(api.mask.toggleMaskPartSelection([], 'thighLeft')), ['thighLeft']);
    const withThigh = api.mask.toggleMaskPartSelection(['thighLeft'], 'thighRight');
    assert.deepEqual(plainJson(withThigh), ['thigh', 'thighLeft', 'thighRight']);
    assert.deepEqual(plainJson(api.mask.toggleMaskPartSelection(withThigh, 'thighLeft')), ['thighRight']);
    assert.deepEqual(plainJson(api.mask.toggleMaskPartSelection([], 'bodyLower')), [
        'bodyLower', 'hips', 'thigh', 'thighLeft', 'thighRight',
        'calf', 'calfLeft', 'calfRight', 'feet', 'feetLeft', 'feetRight'
    ]);

    const geometry = {
        anchorX: 125, anchorY: 925, width: 500, height: 400,
        centerX: 375, centerY: 1125, rotation: 0
    };
    const sources = [
        { kind: 'image', width: 500, height: 400, image: {} },
        { kind: 'custom', width: 250, height: 300, points, image: null },
        { kind: 'body', width: 500, height: 462, placement: { x: 0, y: 700 }, image: {} }
    ];
    const composite = api.mask.computeMaskComposite({
        MaskOffsetX: 10, MaskOffsetY: 20, MaskScaleX: 50, MaskScaleY: 50,
        MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
    }, geometry, sources);
    assert.equal(composite.follow, false);
    assert.deepEqual(plainJson(composite.items.map(item => ({
        kind: item.source.kind,
        width: item.layout.width, height: item.layout.height,
        centerX: item.layout.centerX, centerY: item.layout.centerY
    }))), [
        { kind: 'image', width: 250, height: 200, centerX: 260, centerY: 1045 },
        { kind: 'custom', width: 125, height: 150, centerX: 197.5, centerY: 1020 },
        { kind: 'body', width: 250, height: 231, centerX: 135, centerY: 835.5 }
    ]);

    // 各来源独立变换：调整自定义不会影响图片或身体部位的位置
    const independent = api.mask.computeMaskComposite({
        MaskSourceTransforms: {
            image: {
                MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100,
                MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
            },
            custom: {
                MaskOffsetX: 100, MaskOffsetY: -40, MaskScaleX: 200, MaskScaleY: 200,
                MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
            },
            body: {
                MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100,
                MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false
            }
        }
    }, geometry, sources);
    assert.deepEqual(plainJson(independent.items.map(item => ({
        kind: item.source.kind,
        centerX: item.layout.centerX, centerY: item.layout.centerY,
        width: item.layout.width, height: item.layout.height
    }))), [
        { kind: 'image', centerX: 375, centerY: 1125, width: 500, height: 400 },
        { kind: 'custom', centerX: 475, centerY: 1185, width: 500, height: 600 },
        { kind: 'body', centerX: 250, centerY: 931, width: 500, height: 462 }
    ]);

    const follow = api.mask.computeMaskComposite({ MaskFollowTexture: true }, geometry, [sources[0]]);
    assert.equal(follow.follow, true);
    assert.equal(follow.layout.independent, false);
});

test('mask overlay geometry follows the actual GL atlas and layer draw offset', () => {
    const { api, player, context } = session();
    const selected = item();
    context.DialogFocusItem = selected;
    const hooks = {};
    api.maskOverlay.setupMaskOverlayHooks({ hookFunction: (name, priority, callback) => { hooks[name] = callback; } });
    Object.assign(api.shared.state, {
        maskEditing: true, actionSwitchMode: null, currentEditTexture: 0
    });
    const geometry = { anchorX: 125, anchorY: 925, centerX: 375, centerY: 1100, width: 500, height: 350 };
    api.maskTransform.captureMaskGeometry(player, selected, 0, geometry);
    const canvas = {};
    api.maskTransform.withMaskDrawCapture(player, selected, 0, canvas, 60, 270, () => {
        // 其他画布和已应用后的重复回调都不应再次平移几何
        hooks.GLDraw2DCanvas([{}, {}, 60, 270, 250, 7, 9], () => {});
        assert.equal(api.shared.state.maskTextureGeometry.anchorX, 125);
        hooks.GLDraw2DCanvas([{}, canvas, 60, 270, 250, [], [], {}], () => {});
        hooks.GLDraw2DCanvas([{}, canvas, 60, 270, 250, [], [], {}], () => {});
    });
    assert.equal(api.shared.state.maskTextureGeometry.anchorX, 375);
    assert.equal(api.shared.state.maskTextureGeometry.anchorY, 925);
    assert.equal(api.shared.state.maskTextureGeometry.centerX, 625);
    assert.equal(api.shared.state.maskTextureGeometry.centerY, 1100);
    assert.equal(api.shared.state.maskTextureGeometry.drawOffsetX, 250);
    assert.equal(api.shared.state.maskTextureGeometry.drawOffsetY, 0);

    const bodyTarget = {
        MaskShape: 'bodyUpper', MaskFollowTexture: false, MaskMode: 'keep',
        MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100
    };
    const bodyInfo = api.maskTransform.computeClientMaskLayout(bodyTarget, {
        width: 500, height: 462, placement: { x: 10, y: 900 }
    });
    assert.equal(bodyInfo.layout.centerX, 10 + 250 + 250);
    assert.equal(bodyInfo.layout.centerY, 900 + 231);

    const translated = { ...geometry };
    api.maskTransform.captureMaskGeometry(player, selected, 0, translated);
    api.maskTransform.withMaskDrawCapture(player, selected, 0, canvas, 60, 270, () => {
        api.maskTransform.applyMaskDrawOffset(70, 290, 0, canvas);
    });
    assert.equal(api.shared.state.maskTextureGeometry.anchorX, 135);
    assert.equal(api.shared.state.maskTextureGeometry.anchorY, 945);
    assert.equal(api.shared.state.maskTextureGeometry.centerX, 385);
    assert.equal(api.shared.state.maskTextureGeometry.centerY, 1120);
});

test('missing body-part mask hides the entire texture layer in keep and cut modes', () => {
    let fetches = 0;
    const { api, player } = session({ fetch: () => { fetches++; throw new Error('unexpected request'); } });
    const lowerMask = { MaskShape: 'bodyLower', MaskFollowTexture: false };
    const maskTexture = { ...texture(), ...lowerMask, MaskMode: 'keep' };
    const target = item([texture(), maskTexture]);
    const upperUrl = 'https://cdn.example/Assets/Female3DCG/BodyUpper/Hogtied/Normal_White.png';
    player.DrawPose = ['Hogtied'];
    player.DrawnAssets = new Set([upperUrl]);

    const maskInfo = api.readiness.getMaskImage(maskTexture, undefined, player);
    assert.equal(maskInfo.plan.configured, true);
    assert.equal(maskInfo.state, 'unavailable');
    assert.equal(api.mask.findBodyShapeAssetUrl(player, 'bodyLower'), '');

    for (const mode of ['keep', 'cut']) {
        maskTexture.MaskMode = mode;
        let draws = 0;
        let blinks = 0;
        api.renderer.renderTexture({}, () => {}, {
            X: 0, Y: 0, C: player, CA: target, L: api.constants.LAYER_NAMES[1],
            drawCanvas: () => { draws++; },
            drawCanvasBlink: () => { blinks++; }
        });
        assert.equal(draws, 0, `${mode}: 整个贴图图层不应绘制`);
        assert.equal(blinks, 0, `${mode}: 眨眼图层也不应绘制`);
    }
    assert.equal(fetches, 0, '部位不可用时不回退加载贴图或蒙版');

    // 多选里任意部位在当前姿势缺失也整体不可用，不会只保留其余部位偷偷显示
    maskTexture.MaskShape = 'bodyParts';
    maskTexture.MaskParts = ['bodyUpper', 'bodyLower'];
    maskTexture.MaskMode = 'keep';
    const multiInfo = api.readiness.getMaskImage(maskTexture, undefined, player);
    assert.equal(multiInfo.state, 'unavailable');
    let multiDraws = 0;
    api.renderer.renderTexture({}, () => {}, {
        X: 0, Y: 0, C: player, CA: target, L: api.constants.LAYER_NAMES[1],
        drawCanvas: () => { multiDraws++; },
        drawCanvasBlink: () => { multiDraws++; }
    });
    assert.equal(multiDraws, 0);
    assert.equal(fetches, 0);
});

test('multi-part body mask unions game part images at their game placements', () => {
    const draws = [];
    class FakeImage {
        constructor() {
            this.complete = false;
            this.naturalWidth = 0;
            this.naturalHeight = 0;
            this._listeners = {};
        }
        addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (!value) return;
            const size = /Head\//.test(value) ? [500, 275] : /BodyLower\//.test(value) ? [500, 538] : [500, 462];
            this.naturalWidth = size[0];
            this.naturalHeight = size[1];
            this.width = size[0];
            this.height = size[1];
            this.complete = true;
            for (const fn of this._listeners.load || []) fn();
        }
        get src() { return this._src || ""; }
    }
    const fakeDocument = {
        createElement(tag) {
            if (tag !== "canvas") return {};
            const ctx = {
                clearRect() {},
                drawImage(img, x, y) { draws.push({ img, x, y }); },
                getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; }
            };
            return { width: 300, height: 150, getContext: () => ctx };
        }
    };
    const urls = {
        Head: 'https://cdn.example/Assets/Female3DCG/Head/Default_White.png',
        HandsLeft: 'https://cdn.example/Assets/Female3DCG/HandsLeft/Normal_White.png',
        HandsRight: 'https://cdn.example/Assets/Female3DCG/HandsRight/Normal_White.png'
    };
    const { api, player } = session({
        Image: FakeImage,
        document: fakeDocument,
        CanvasUpperOverflow: 700,
        CommonDrawComputeDrawingCoordinates(_C, _asset, _layer, groupName) {
            return { X: 0, Y: groupName === "BodyLower" ? 1162 : 700 };
        }
    });
    player.DrawnAssets = new Set(Object.values(urls));
    player.Appearance = Object.entries(urls).map(([group]) => ({
        Asset: { Group: { Name: group }, Layer: [{ HasImage: true }] },
        Property: {}
    }));
    const target = {
        MaskShape: 'bodyParts', MaskParts: ['handsRight', 'head', 'handsLeft'],
        MaskFollowTexture: false, MaskMode: 'keep',
        MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100, MaskRotation: 0
    };
    const info = api.readiness.getMaskImage(target, undefined, player);
    assert.equal(info.state, 'ready');
    assert.equal(info.width, 500);
    assert.equal(info.height, 462);
    assert.deepEqual(plainJson(info.placement), { x: 0, y: 700 });
    assert.equal(draws.length, 3);
    assert.ok(draws.every(draw => draw.x === 0 && draw.y === 0));
    assert.equal(info.image.width, 500);
    assert.equal(info.image.height, 462);
    assert.deepEqual(plainJson(info.sourceUrls), [urls.Head, urls.HandsLeft, urls.HandsRight]);

    // 缓存命中后不会重复创建合成画布
    const again = api.readiness.getMaskImage(target, undefined, player);
    assert.equal(again.state, 'ready');
    assert.equal(draws.length, 3);

    const layout = api.mask.computeMaskLayout(target, { anchorX: 125, anchorY: 925 },
        info.width, info.height, info.placement);
    assert.equal(layout.centerX, 250);
    assert.equal(layout.centerY, 931);
});

test('body lower part band detection separates thigh and calf for standing and kneeling art', () => {
    const { api } = session();
    const makeAlpha = (width, height, draw) => {
        const rgba = new Uint8ClampedArray(width * height * 4);
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (draw(x, y)) rgba[(y * width + x) * 4 + 3] = 255;
            }
        }
        return rgba;
    };
    const standing = makeAlpha(20, 20, (x, y) => y <= 2 || ((x <= 7 || x >= 12) && y >= 3));
    const bands = api.mask.computeBodyLowerPartBands(standing, 20, 20);
    assert.equal(bands.folded, false);
    assert.equal(bands.crotch, 3);
    assert.deepEqual(plainJson(bands.hips), { start: 0, end: 3 });
    assert.deepEqual(plainJson(bands.thigh), { start: 3, end: 10 });
    assert.deepEqual(plainJson(bands.calf), { start: 10, end: 16 });
    assert.deepEqual(plainJson(bands.feet), { start: 16, end: 20 });

    const folded = makeAlpha(20, 20, (x, y) => y <= 9 && (y <= 2 || x <= 7 || x >= 12));
    const foldedBands = api.mask.computeBodyLowerPartBands(folded, 20, 20);
    assert.equal(foldedBands.folded, true);
    assert.equal(foldedBands.crotch, 3);
    assert.deepEqual(plainJson(foldedBands.hips), { start: 0, end: 3 });
    assert.equal(foldedBands.thigh.start, 3);
    assert.equal(foldedBands.thigh.end, 10);
    assert.equal(foldedBands.calf.start, foldedBands.calf.end);
    assert.equal(foldedBands.feet.start, foldedBands.feet.end);
    assert.equal(api.mask.computeBodyLowerPartBands(new Uint8ClampedArray(16), 2, 2), null);

    // 大腿/小腿/脚额外支持左右拆分；左右分界线按该段 alpha 包围盒中线计算
    assert.deepEqual(plainJson(api.mask.computeBodyLowerSideSplit(standing, 20, 20, bands.thigh)),
        { minX: 0, maxX: 19, splitX: 10 });
    assert.equal(api.mask.computeBodyLowerSideSplit(new Uint8ClampedArray(20 * 20 * 4), 20, 20, bands.thigh), null);
    assert.equal(api.mask.getBodyPartGroupName('thighLeft'), 'BodyLower');
    assert.equal(api.mask.getBodyPartGroupName('hips'), 'BodyLower');
    assert.deepEqual(plainJson(api.mask.resolveBodyLowerPart('hips')), { band: 'hips', side: '' });
    assert.deepEqual(plainJson(api.mask.resolveBodyLowerPart('calfRight')), { band: 'calf', side: 'right' });
    assert.deepEqual(plainJson(api.mask.normalizeMaskParts(['feetRight', 'thighLeft', 'bad'])),
        ['thighLeft', 'feetRight']);
    assert.equal(api.mask.resolveMaskPlan({ MaskShape: 'bodyParts', MaskParts: ['thighLeft', 'calfRight'] }).configured, true);
});

test('mask contour tracing returns disjoint loops for alpha islands', () => {
    const { api } = session();
    const width = 6;
    const height = 4;
    const alpha = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < 2; x++) alpha[y * width + x] = 255;
        for (let x = 4; x < 6; x++) alpha[y * width + x] = 255;
    }
    const loops = api.maskContour.traceAlphaContours(alpha, width, height);
    assert.equal(loops.length, 2);
    const boxes = loops.map(loop => {
        const xs = loop.map(point => point[0]);
        const ys = loop.map(point => point[1]);
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    }).sort((a, b) => a[0] - b[0]);
    assert.deepEqual(plainJson(boxes), [[0, 0, 2, 4], [4, 0, 6, 4]]);
    assert.equal(api.maskContour.traceAlphaContours(new Uint8Array(width * height), width, height).length, 0);
});

test('mask shape tabs toggle additive sources, cascade body parts and clear all mask state', () => {
    let hit = null;
    const { api } = session({ MouseIn: (x, y) => hit && x === hit.x && y === hit.y });
    const target = { ...api.constants.DEFAULT_TEXTURE, MaskURL: 'https://example.com/mask.png' };
    const clickShape = index => {
        hit = {
            x: api.constants.MASK_SHAPE_START_X + index * (api.constants.MASK_SHAPE_BTN_W + api.constants.MASK_SHAPE_GAP),
            y: api.constants.MASK_SHAPE_Y
        };
        api.maskPanel.handleMaskEditClick(null, 0, target);
    };
    const partCells = {
        head: [0, 0], bodyUpper: [0, 1],
        armsLeft: [1, 0], handsLeft: [1, 1], armsRight: [1, 2], handsRight: [1, 3],
        bodyLower: [2, 0], hips: [2, 1],
        thigh: [3, 1], thighLeft: [3, 2], thighRight: [3, 3],
        calf: [4, 1], calfLeft: [4, 2], calfRight: [4, 3],
        feet: [5, 1], feetLeft: [5, 2], feetRight: [5, 3]
    };
    const clickPart = key => {
        const [row, col] = partCells[key];
        hit = {
            x: api.constants.MASK_PART_GRID_X + col * (api.constants.MASK_PART_BTN_W + api.constants.MASK_PART_GRID_GAP_X),
            y: api.constants.MASK_PART_GRID_Y + row * (api.constants.MASK_PART_BTN_H + api.constants.MASK_PART_GRID_GAP_Y)
        };
        api.maskPanel.handleMaskEditClick(null, 0, target);
    };

    // 三个来源可叠加：开启自定义不会关闭图片
    assert.deepEqual(plainJson(target.MaskSources), ['image']);
    clickShape(1);
    assert.deepEqual(plainJson(target.MaskSources), ['image', 'custom']);
    assert.equal(target.MaskShape, 'custom');
    assert.equal(target.MaskShapeWidth, 250);
    assert.equal(target.MaskShapeHeight, 300);
    assert.deepEqual(plainJson(target.MaskPoints), [[0, 0], [250, 0], [250, 300], [0, 300]]);
    assert.equal(target.MaskSourceTransforms.custom.MaskOffsetY, 125);
    assert.equal(target.MaskSourceTransforms.image.MaskOffsetY, 0);

    // 再开启身体部位：只启用来源并显示「选择部位」按钮，不自动跳到多选页
    api.shared.state._fieldsDirty = false;
    clickShape(2);
    assert.deepEqual(plainJson(target.MaskSources), ['image', 'custom', 'body']);
    assert.deepEqual(Object.keys(target.MaskSourceTransforms).sort(), ['body', 'custom', 'image']);
    assert.equal(target.MaskSourceTransforms.body.MaskScaleX, 100);
    assert.equal(api.shared.state.maskPartSelecting, false);
    assert.equal(api.shared.state.maskEditSource, 'body');
    assert.equal(target.MaskShape, 'bodyUpper');
    assert.deepEqual(plainJson(target.MaskParts), ['bodyUpper']);
    assert.equal(api.shared.state._fieldsDirty, true);

    // 通过「选择部位」按钮进入多选页
    hit = { x: api.constants.MASK_PARTS_BTN_X, y: api.constants.MASK_PARTS_BTN_Y };
    assert.equal(api.maskPanel.handleMaskEditClick(null, 0, target), true);
    assert.equal(api.shared.state.maskPartSelecting, true);

    // 选择立即生效，没有确认按钮
    clickPart('head');
    assert.deepEqual(plainJson(target.MaskParts), ['head', 'bodyUpper']);
    clickPart('feet');
    assert.deepEqual(plainJson(target.MaskParts),
        ['head', 'bodyUpper', 'feet', 'feetLeft', 'feetRight']);
    clickPart('feetLeft');
    assert.deepEqual(plainJson(target.MaskParts), ['head', 'bodyUpper', 'feetRight']);

    // 父部位联动全部子部位，取消子部位时同步取消父部位
    clickPart('bodyLower');
    assert.deepEqual(plainJson(target.MaskParts), [
        'head', 'bodyUpper', 'bodyLower', 'hips', 'thigh', 'thighLeft', 'thighRight',
        'calf', 'calfLeft', 'calfRight', 'feet', 'feetLeft', 'feetRight'
    ]);
    clickPart('hips');
    assert.ok(!target.MaskParts.includes('hips'));
    assert.ok(!target.MaskParts.includes('bodyLower'));
    assert.ok(target.MaskParts.includes('thigh'));
    clickPart('bodyLower');
    assert.ok(target.MaskParts.includes('hips'));
    clickPart('thighLeft');
    assert.ok(!target.MaskParts.includes('thighLeft'));
    assert.ok(!target.MaskParts.includes('thigh'));
    assert.ok(target.MaskParts.includes('thighRight'));
    const beforeConsumedClick = plainJson(target.MaskParts);
    hit = { x: 1700, y: 704 };
    assert.equal(api.maskPanel.handleMaskEditClick(null, 0, target), true);
    assert.equal(api.shared.state.maskPartSelecting, true);
    assert.deepEqual(plainJson(target.MaskParts), beforeConsumedClick);

    // 显式「返回蒙版设置」按钮退出选择页，不改变来源
    hit = { x: api.constants.MASK_PARTS_BACK_X, y: api.constants.MASK_PARTS_BACK_Y };
    assert.equal(api.maskPanel.handleMaskEditClick(null, 0, target), true);
    assert.equal(api.shared.state.maskPartSelecting, false);
    assert.deepEqual(plainJson(target.MaskSources), ['image', 'custom', 'body']);
    hit = { x: api.constants.MASK_PARTS_BTN_X, y: api.constants.MASK_PARTS_BTN_Y };
    assert.equal(api.maskPanel.handleMaskEditClick(null, 0, target), true);
    assert.equal(api.shared.state.maskPartSelecting, true);
    assert.equal(api.shared.state.maskEditSource, 'body');
    // 再次点当前「身体部位」只返回蒙版主页面，不关闭来源
    clickShape(2);
    assert.equal(api.shared.state.maskPartSelecting, false);
    assert.deepEqual(plainJson(target.MaskSources), ['image', 'custom', 'body']);
    clickShape(2);
    assert.deepEqual(plainJson(target.MaskSources), ['image', 'custom']);
    assert.equal(target.MaskShape, 'custom');
    clickShape(0);
    assert.deepEqual(plainJson(target.MaskSources), ['custom']);

    // 旧数据里的单选形状和普通多选仍按原值兼容
    const legacyCombined = { MaskShape: 'bodyParts', MaskParts: ['bodyUpper', 'handsLeft', 'handsRight'] };
    assert.deepEqual(plainJson(api.mask.resolveMaskParts(legacyCombined)),
        ['bodyUpper', 'handsLeft', 'handsRight']);
    const legacyTarget = { MaskShape: 'calf', MaskParts: [] };
    api.maskTransform.applyMaskPartsPreset(legacyTarget, [], { resetTransform: false, activate: false });
    assert.deepEqual(plainJson(legacyTarget.MaskParts), []);
    assert.equal(legacyTarget.MaskShape, 'bodyParts');

    hit = { x: api.constants.MASK_CLEAR_X, y: api.constants.MASK_CLEAR_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(target.MaskURL, '');
    assert.deepEqual(plainJson(target.MaskSources), []);
    assert.equal(target.MaskShape, '');
    assert.deepEqual(plainJson(target.MaskParts), []);
    assert.equal(target.MaskPoints.length, 0);
    assert.equal(target.MaskFollowTexture, true);
    assert.equal(target.MaskMode, 'keep');
    assert.equal(api.shared.state.maskPartSelecting, false);
    clickShape(0);
    assert.deepEqual(plainJson(target.MaskSources), ['image']);
});

test('multi-source mask transforms stay independent and target selector cycles sources', () => {
    let hit = null;
    const { api } = session({ MouseIn: (x, y) => hit && x === hit.x && y === hit.y });
    const transform = (overrides = {}) => ({
        MaskOffsetX: 0, MaskOffsetY: 0, MaskScaleX: 100, MaskScaleY: 100,
        MaskScaleLocked: true, MaskRotation: 0, MaskMirrorH: false, MaskMirrorV: false,
        ...overrides
    });
    const target = {
        ...api.constants.DEFAULT_TEXTURE,
        MaskFollowTexture: false,
        MaskSources: ['image', 'custom', 'body'],
        MaskPoints: [[0, 0], [250, 0], [250, 300], [0, 300]],
        MaskShapeWidth: 250,
        MaskShapeHeight: 300,
        MaskParts: ['bodyUpper'],
        MaskSourceTransforms: {
            image: transform({ MaskOffsetX: 5 }),
            custom: transform({ MaskOffsetX: 25, MaskOffsetY: 125 }),
            body: transform()
        }
    };
    Object.assign(api.shared.state, {
        tempTextureData: target,
        currentEditTexture: 0,
        actionEditing: null,
        maskEditing: true,
        maskEditSource: 'image'
    });
    const offsetX = api.constants.MASK_STEPPER_FIELDS.find(field => field.prop === 'MaskOffsetX');
    const scaleX = api.constants.MASK_STEPPER_FIELDS.find(field => field.prop === 'MaskScaleX');
    assert.equal(api.editor.getFieldValue(offsetX), 5);
    api.editor.setFieldValue(offsetX, 40);
    assert.equal(target.MaskSourceTransforms.image.MaskOffsetX, 40);
    assert.equal(target.MaskSourceTransforms.custom.MaskOffsetX, 25);
    assert.equal(target.MaskSourceTransforms.body.MaskOffsetX, 0);

    hit = { x: api.constants.MASK_TARGET_BTN_X, y: api.constants.MASK_TARGET_BTN_Y };
    assert.equal(api.maskPanel.handleMaskEditClick(null, 0, target), true);
    assert.equal(api.shared.state.maskEditSource, 'custom');
    assert.equal(api.editor.getFieldValue(offsetX), 25);
    api.editor.setFieldValue(offsetX, -15);
    api.editor.setFieldValue(scaleX, 150);
    assert.equal(target.MaskSourceTransforms.custom.MaskOffsetX, -15);
    assert.equal(target.MaskSourceTransforms.custom.MaskScaleX, 150);
    assert.equal(target.MaskSourceTransforms.custom.MaskScaleY, 150);
    assert.equal(target.MaskSourceTransforms.image.MaskOffsetX, 40);
    assert.equal(target.MaskSourceTransforms.image.MaskScaleX, 100);
    assert.equal(target.MaskSourceTransforms.body.MaskOffsetX, 0);

    hit = { x: api.constants.MASK_TARGET_BTN_X, y: api.constants.MASK_TARGET_BTN_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(api.shared.state.maskEditSource, 'body');
    hit = { x: api.constants.MASK_MIRROR_H_X, y: api.constants.MASK_MIRROR_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(target.MaskSourceTransforms.body.MaskMirrorH, true);
    assert.equal(target.MaskSourceTransforms.custom.MaskMirrorH, false);
    assert.equal(target.MaskSourceTransforms.image.MaskMirrorH, false);

    // 收回到单一来源时同步回旧字段，保持旧客户端/旧逻辑兼容
    api.maskTransform.setMaskSources(target, ['custom']);
    assert.equal(target.MaskFollowTexture, false);
    assert.equal(target.MaskOffsetX, -15);
    assert.equal(target.MaskOffsetY, 125);
    assert.equal(target.MaskScaleX, 150);
    assert.equal(target.MaskMirrorH, false);
});

test('mask editing is available in batch action editor and targets the active action config', () => {
    const { api, context } = session({
        MouseX: 0,
        MouseY: 0,
        MouseIn: (x, y, w, h) => context.MouseX >= x && context.MouseX < x + w
            && context.MouseY >= y && context.MouseY < y + h,
        document: { getElementById: () => null }
    });
    const actionKey = 'Kneel';
    const globalConfig = api.validation.sanitizeTexture({
        ...texture(),
        ActionSettings: {
            [actionKey]: {
                ...api.validation.sanitizeTexture({
                    ...texture(),
                    MaskURL: 'https://example.com/action-mask.png'
                }),
                enabled: true
            }
        }
    });
    const actionConfig = globalConfig.ActionSettings[actionKey];
    const target = item([globalConfig]);
    context.DialogFocusItem = target;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        currentView: 'list',
        tempTextureData: globalConfig,
        actionSwitchMode: 'special',
        actionComboList: [actionKey, 'Yoked+Kneel'],
        actionComboIndex: 0,
        actionEditing: actionKey,
        maskEditing: false
    });
    const click = (x, y) => {
        context.MouseX = x;
        context.MouseY = y;
        api.editor.handleTextureEditClick(target, 0, {});
    };

    // 批量动作编辑页的「蒙版」按钮可进入子页
    click(api.constants.MASK_BTN_X + 5, api.constants.MASK_BTN_Y + 5);
    assert.equal(api.shared.state.maskEditing, true);
    assert.equal(api.shared.state.actionEditing, actionKey);

    // 蒙版字段写入当前动作配置，不污染全局配置
    click(api.constants.MASK_MODE_CUT_X + 5, api.constants.MASK_MODE_Y + 5);
    assert.equal(actionConfig.MaskMode, 'cut');
    assert.notEqual(globalConfig.MaskMode, 'cut');

    // 蒙版页顶部与动作切换按钮坐标重叠：不会误切动作，点击按蒙版来源开关处理
    click(api.constants.POSE_COMBO_LEFT_X + 5, api.constants.POSE_COMBO_NAME_Y);
    assert.equal(api.shared.state.actionEditing, actionKey);
    assert.equal(api.shared.state.actionComboIndex, 0);
    assert.ok(actionConfig.MaskSources.includes('custom'));

    // 批量页的「保存并返回」从蒙版页退出时同时关闭蒙版子页
    click(api.constants.POSE_COMBO_SAVE_X + 5, api.constants.POSE_COMBO_SAVE_Y);
    assert.equal(api.shared.state.maskEditing, false);
    assert.equal(api.shared.state.actionSwitchMode, 'select');
    assert.equal(api.shared.state.actionEditing, null);
});

test('mask URL input hides while choosing body parts', () => {
    const positions = {};
    const maskInput = { value: '' };
    const { api } = session({
        document: {
            getElementById: id => id === 'CustomTextureMaskURLInput' ? maskInput : null,
            activeElement: null
        },
        ElementPosition: (id, x, y, w, h) => { positions[id] = { x, y, w, h }; }
    });
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        currentView: 'list',
        actionSwitchMode: false,
        maskEditing: true,
        maskPartSelecting: false,
        tempTextureData: {
            ...api.constants.DEFAULT_TEXTURE,
            MaskSources: ['image', 'body'],
            MaskURL: 'https://example.com/mask.png'
        }
    });
    api.editor.positionEditPanelInputs();
    assert.equal(positions.CustomTextureMaskURLInput.x,
        api.constants.MASK_URL_BOX_X + api.constants.MASK_URL_BOX_W / 2);
    assert.equal(positions.CustomTextureMaskURLInput.y,
        api.constants.MASK_URL_BOX_Y + api.constants.MASK_URL_BOX_H / 2);
    api.shared.state.maskPartSelecting = true;
    api.editor.positionEditPanelInputs();
    assert.equal(positions.CustomTextureMaskURLInput.x, -999);
    assert.equal(positions.CustomTextureMaskURLInput.y, -999);
});

test('mask subpage switches mode, clears mask and returns to edit panel', () => {
    let hit = null;
    const { api } = session({ MouseIn: (x, y) => hit && x === hit.x && y === hit.y });
    const target = { MaskURL: 'https://example.com/mask.png', MaskMode: 'keep' };

    hit = { x: api.constants.MASK_MODE_CUT_X, y: api.constants.MASK_MODE_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(target.MaskMode, 'cut');
    assert.equal(api.shared.state._fieldsDirty, true);

    api.shared.state._fieldsDirty = false;
    hit = { x: api.constants.MASK_CLEAR_X, y: api.constants.MASK_CLEAR_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(target.MaskURL, '');
    assert.equal(api.shared.state._fieldsDirty, true);

    api.shared.state.maskEditing = true;
    api.shared.state._fieldsDirty = false;
    hit = { x: api.constants.MASK_BACK_X, y: api.constants.MASK_BACK_Y };
    api.maskPanel.handleMaskEditClick(null, 0, target);
    assert.equal(api.shared.state.maskEditing, false);
    assert.equal(api.shared.state._fieldsDirty, true);
});

test('top-right dialog exit from mask subpage returns to layer edit panel', () => {
    const hooks = {};
    const { api, context } = session({ DialogLeaveFocusItem() {} });
    api.dialogHooks.setupDialogHooks({
        hookFunction: (name, priority, callback) => { hooks[name] = callback; }
    });
    context.DialogFocusItem = item([{ ...texture(), MaskURL: 'https://example.com/mask.png' }]);
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        currentView: 'list',
        maskEditing: true,
        maskPartSelecting: true,
        _fieldsDirty: false
    });
    let nextCalled = false;
    hooks.DialogLeaveFocusItem([true], () => { nextCalled = true; });
    assert.equal(nextCalled, false, '右上角退出不应关闭整个道具对话框');
    assert.equal(api.shared.state.maskEditing, false);
    assert.equal(api.shared.state.maskPartSelecting, false);
    assert.equal(api.shared.state._fieldsDirty, true);
    assert.equal(api.shared.state.currentEditTexture, 0, '应停留在图层编辑面板而不是返回列表');
});

test('mask editing and body-part selection do not leak pointer events to hidden priority/rotation/opacity bars or hidden mask steppers', () => {
    const docListeners = new Map();
    const winListeners = new Map();
    const register = (map) => (type, handler) => {
        if (!map.has(type)) map.set(type, []);
        map.get(type).push(handler);
    };
    const emit = (map, type, event = { type }) => {
        for (const handler of map.get(type) || []) handler(event);
    };
    const mockDoc = { addEventListener: register(docListeners) };
    const mockWin = { addEventListener: register(winListeners) };
    const { api, context } = session({
        document: mockDoc,
        window: mockWin,
        MouseX: 0,
        MouseY: 0,
        MouseIn(x, y, w, h) {
            return context.MouseX >= x && context.MouseX <= x + w
                && context.MouseY >= y && context.MouseY <= y + h;
        },
    });
    const moveTo = (x, y) => {
        context.MouseX = x;
        context.MouseY = y;
    };
    const pressAt = (x, y) => {
        moveTo(x, y);
        emit(docListeners, 'mousedown', { type: 'mousedown' });
    };
    const release = () => emit(docListeners, 'mouseup', { type: 'mouseup' });

    api.editor.setupStepperListeners();
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        currentView: 'list',
        actionSwitchMode: false,
        maskEditing: true,
        maskPartSelecting: true,
        tempPriority: 50,
        tempTextureData: {
            OffsetX: 0,
            OffsetY: 0,
            ScaleX: 100,
            ScaleY: 100,
            Rotation: 0,
            Opacity: 100,
            MaskSources: ['body'],
            MaskParts: ['bodyUpper'],
            MaskOffsetX: 10,
            MaskFollowTexture: false,
        },
    });

    // 1. 身体部位选择页：点「返回蒙版设置」按钮中右侧不穿透图层优先级滑杆
    pressAt(api.constants.MASK_PARTS_BACK_X + 150, api.constants.MASK_PARTS_BACK_Y + 20);
    assert.equal(api.shared.state.tempPriority, 50);
    assert.equal(api.constants.barDrag.fieldId, null);
    release();

    // 2. 蒙版主页：点「返回编辑面板」按钮右边缘不穿透图层优先级滑杆
    api.shared.state.maskPartSelecting = false;
    pressAt(api.constants.MASK_BACK_X + 155, api.constants.MASK_BACK_Y + 10);
    assert.equal(api.shared.state.tempPriority, 50);
    assert.equal(api.constants.barDrag.fieldId, null);
    release();

    // 3. 蒙版主页：点「水平镜射」与状态区不穿透旋转/透明度滑杆
    pressAt(api.constants.MASK_MIRROR_H_X + 40, api.constants.MASK_MIRROR_Y + 20);
    assert.equal(api.shared.state.tempTextureData.Rotation, 0);
    release();
    pressAt(1550, 795);
    assert.equal(api.shared.state.tempTextureData.Opacity, 100);
    release();

    // 4. 非列表视图（如 addDomainConfirm）：不穿透图层优先级滑杆
    api.shared.state.currentView = 'addDomainConfirm';
    api.shared.state.maskEditing = false;
    pressAt(1510, 844);
    assert.equal(api.shared.state.tempPriority, 50);
    assert.equal(api.constants.barDrag.fieldId, null);
    release();

    // 5. 身体部位选择页：隐藏的蒙版步进按钮不穿透
    api.shared.state.currentView = 'list';
    api.shared.state.maskEditing = true;
    api.shared.state.maskPartSelecting = true;
    api.shared.state._pointerDown = true;
    moveTo(api.constants.STEPPER_MINUS_X + 10, api.constants.MASK_STEPPER_FIELDS[0].y + 10);
    api.editor.updateSteppers();
    assert.equal(api.shared.state.tempTextureData.MaskOffsetX, 10);
    assert.equal(api.constants.stepperPress.fieldId, null);
    release();

    // 6. 正向对照：正常编辑页拖动优先级 BAR 仍生效，leaveMaskEditPage 会清零拖拽状态
    api.shared.state.maskEditing = false;
    api.shared.state.maskPartSelecting = false;
    pressAt(api.constants.BAR_TRACK_X + 110, 845);
    assert.notEqual(api.shared.state.tempPriority, 50);
    assert.equal(api.constants.barDrag.fieldId, api.constants.FIELD_PRIORITY);
    api.constants.stepperPress.fieldId = api.constants.FIELD_PRIORITY;
    api.maskPanel.leaveMaskEditPage();
    assert.equal(api.constants.barDrag.fieldId, null);
    assert.equal(api.constants.stepperPress.fieldId, null);
    release();
});

test('confirming a layer saves normalized mask fields', () => {
    const { api, context, player } = session({ MouseIn: (x, y) => x === 1885 && y === 135 });
    const asset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } };
    const target = { Asset: asset, Property: { Textures: [texture()] } };
    player.Appearance = [target];
    context.DialogFocusItem = target;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        tempTextureData: {
            ...api.constants.DEFAULT_TEXTURE,
            TextureURL: 'https://example.com/image.png',
            MaskURL: '  https://example.com/mask.png  ',
            MaskMode: 'cut'
        },
        originalEditTexture: texture(),
        originalOverridePriority: undefined,
        tempPriority: 50,
        actionEditing: null,
        actionSwitchMode: false,
        currentView: 'list',
        maskEditing: false
    });
    api.editor.handleTextureEditClick(target, 0, {});
    assert.equal(target.Property.Textures[0].MaskURL, 'https://example.com/mask.png');
    assert.equal(target.Property.Textures[0].MaskMode, 'cut');

    // 非法模式回退 keep
    const target2 = { Asset: asset, Property: { Textures: [texture()] } };
    player.Appearance = [target2];
    context.DialogFocusItem = target2;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        tempTextureData: {
            ...api.constants.DEFAULT_TEXTURE,
            TextureURL: 'https://example.com/image.png',
            MaskURL: 'https://example.com/mask.png',
            MaskMode: 'bogus'
        },
        originalEditTexture: texture(),
        originalOverridePriority: undefined,
        tempPriority: 50,
        actionEditing: null,
        actionSwitchMode: false,
        currentView: 'list',
        maskEditing: false
    });
    api.editor.handleTextureEditClick(target2, 0, {});
    assert.equal(target2.Property.Textures[0].MaskMode, 'keep');

    const target3 = { Asset: asset, Property: { Textures: [texture()] } };
    player.Appearance = [target3];
    context.DialogFocusItem = target3;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        tempTextureData: {
            ...api.constants.DEFAULT_TEXTURE,
            TextureURL: 'https://example.com/image.png',
            MaskURL: 'https://example.com/mask.png',
            MaskSources: ['custom'],
            MaskShape: 'custom',
            MaskParts: ['handsRight', 'head', 'handsLeft', 'head', 'bogus'],
            MaskPoints: [[1.4, 2], [100, 2], [100, 200.5]],
            MaskShapeWidth: 500,
            MaskShapeHeight: 700,
            MaskFollowTexture: false,
            MaskOffsetX: 12.6,
            MaskOffsetY: -3,
            MaskScaleX: 150,
            MaskScaleY: 80,
            MaskScaleLocked: false,
            MaskRotation: 400,
            MaskMirrorH: true,
            MaskMirrorV: true
        },
        originalEditTexture: texture(),
        originalOverridePriority: undefined,
        tempPriority: 50,
        actionEditing: null,
        actionSwitchMode: false,
        currentView: 'list',
        maskEditing: false
    });
    api.editor.handleTextureEditClick(target3, 0, {});
    const savedMask = target3.Property.Textures[0];
    assert.equal(savedMask.MaskShape, 'custom');
    assert.deepEqual(plainJson(savedMask.MaskSources), ['custom']);
    assert.deepEqual(plainJson(savedMask.MaskParts), ['head', 'handsLeft', 'handsRight']);
    assert.deepEqual(plainJson(savedMask.MaskPoints), [[1, 2], [100, 2], [100, 201]]);
    assert.equal(savedMask.MaskShapeWidth, 500);
    assert.equal(savedMask.MaskShapeHeight, 700);
    assert.equal(savedMask.MaskFollowTexture, false);
    assert.equal(savedMask.MaskOffsetX, 12);
    assert.equal(savedMask.MaskOffsetY, -3);
    assert.equal(savedMask.MaskScaleX, 150);
    assert.equal(savedMask.MaskScaleY, 80);
    assert.equal(savedMask.MaskScaleLocked, false);
    assert.equal(savedMask.MaskRotation, 360);
    assert.equal(savedMask.MaskMirrorH, true);
    assert.equal(savedMask.MaskMirrorV, true);

    const target4 = { Asset: asset, Property: { Textures: [texture()] } };
    player.Appearance = [target4];
    context.DialogFocusItem = target4;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        tempTextureData: {
            ...api.constants.DEFAULT_TEXTURE,
            TextureURL: 'https://example.com/image.png',
            MaskURL: 'https://example.com/mask.png',
            MaskSources: ['image', 'custom', 'body'],
            MaskSourceTransforms: {
                image: { MaskOffsetX: 10, MaskOffsetY: 20, MaskScaleX: 100, MaskScaleY: 100 },
                custom: { MaskOffsetX: 66, MaskOffsetY: -77, MaskScaleX: 150, MaskScaleY: 150 },
                body: { MaskRotation: 45 }
            },
            MaskParts: ['feetRight', 'feetLeft', 'feet'],
            MaskPoints: [[1, 2], [100, 2], [100, 201]],
            MaskShapeWidth: 500,
            MaskShapeHeight: 700,
            MaskFollowTexture: false
        },
        originalEditTexture: texture(),
        originalOverridePriority: undefined,
        tempPriority: 50,
        actionEditing: null,
        actionSwitchMode: false,
        currentView: 'list',
        maskEditing: false
    });
    api.editor.handleTextureEditClick(target4, 0, {});
    const savedAdditive = target4.Property.Textures[0];
    assert.deepEqual(plainJson(savedAdditive.MaskSources), ['image', 'custom', 'body']);
    assert.equal(savedAdditive.MaskSourceTransforms.image.MaskOffsetX, 10);
    assert.equal(savedAdditive.MaskSourceTransforms.custom.MaskOffsetX, 66);
    assert.equal(savedAdditive.MaskSourceTransforms.custom.MaskOffsetY, -77);
    assert.equal(savedAdditive.MaskSourceTransforms.custom.MaskScaleX, 150);
    assert.equal(savedAdditive.MaskSourceTransforms.body.MaskRotation, 45);
    assert.equal(savedAdditive.MaskSourceTransforms.body.MaskScaleX, 100);
    assert.deepEqual(plainJson(savedAdditive.MaskParts), ['feet', 'feetLeft', 'feetRight']);
    assert.equal(savedAdditive.MaskShape, 'bodyParts');
    assert.equal(savedAdditive.MaskShapeWidth, 500);
    assert.equal(savedAdditive.MaskShapeHeight, 700);
    assert.deepEqual(plainJson(savedAdditive.MaskPoints), [[1, 2], [100, 2], [100, 201]]);
});

test('action settings save as deltas and reopen with inherited global values', () => {
    const { api, context, player } = session({ MouseIn: (x, y) => x === 1885 && y === 135 });
    player.RegisterHook = () => {};
    const asset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } };
    const stored = {
        ...api.constants.DEFAULT_TEXTURE,
        TextureURL: 'https://example.com/image.png',
        OffsetX: 15,
        ActionSettings: {
            Kneel: { enabled: true, OffsetX: 15, OffsetY: 42 },
            Hogtied: { enabled: true }
        }
    };
    const target = { Asset: asset, Property: { Textures: [stored], OverridePriority: { Layer1: 50 } } };
    player.Appearance = [target];
    context.DialogFocusItem = target;
    Object.assign(api.shared.state, {
        currentEditTexture: 0,
        tempTextureData: JSON.parse(JSON.stringify(stored)),
        originalEditTexture: JSON.parse(JSON.stringify(stored)),
        originalOverridePriority: undefined,
        currentView: 'list',
        actionSwitchMode: false,
        actionEditing: null,
        maskEditing: false
    });
    api.editor.createEditInputs(stored);
    // 重新打开时缺省字段补成全局值，编辑面板读到生效值
    assert.equal(api.shared.state.tempTextureData.ActionSettings.Hogtied.OffsetX, 15);
    assert.equal(api.shared.state.tempTextureData.ActionSettings.Hogtied.OffsetY, 1);
    const offsetX = api.constants.STEPPER_FIELDS.find(field => field.prop === 'OffsetX');
    const offsetY = api.constants.STEPPER_FIELDS.find(field => field.prop === 'OffsetY');
    api.shared.state.actionEditing = 'Hogtied';
    assert.equal(api.editor.getFieldValue(offsetX), 15);
    api.editor.setFieldValue(offsetY, 33);
    api.shared.state.actionEditing = null;

    // 确认保存：与全局相同的字段（含继承来的 LayerPriority/MaskSourceTransforms）全部删除
    api.editor.handleTextureEditClick(target, 0, {});
    const saved = target.Property.Textures[0].ActionSettings;
    assert.deepEqual(plainJson(saved.Kneel), { enabled: true, OffsetY: 42 });
    assert.deepEqual(plainJson(saved.Hogtied), { enabled: true, OffsetY: 33 });
    assert.equal(saved.Kneel.OffsetX, undefined);
    assert.equal(saved.Hogtied.LayerPriority, undefined);
    assert.equal(saved.Hogtied.MaskSourceTransforms, undefined);

    // 压缩后的条目渲染时仍正确合并出全局值与动作覆盖值
    const resolved = api.renderer.resolvePoseParams(target.Property.Textures[0], ['Hogtied']);
    assert.equal(resolved.OffsetX, 15);
    assert.equal(resolved.OffsetY, 33);

    // 再次打开仍能补齐全局值
    Object.assign(api.shared.state, {
        tempTextureData: JSON.parse(JSON.stringify(target.Property.Textures[0])),
        currentEditTexture: 0,
        actionEditing: null
    });
    api.editor.createEditInputs(target.Property.Textures[0]);
    assert.equal(api.shared.state.tempTextureData.ActionSettings.Hogtied.OffsetX, 15);
    assert.equal(api.shared.state.tempTextureData.ActionSettings.Hogtied.OffsetY, 33);
});

test('action layer priority is per-action, editable and restored after BC sorting', () => {
    const { api, player, context } = session();
    const field = api.constants.BAR_FIELDS.find(f => f.id === api.constants.FIELD_PRIORITY);
    const target = {
        ...texture(),
        ActionSettings: {
            'Yoked+Kneel': { enabled: true, LayerPriority: 50 },
            Hogtied: { enabled: true, LayerPriority: 50 }
        }
    };
    Object.assign(api.shared.state, {
        tempTextureData: target, tempPriority: 50, actionEditing: 'Yoked+Kneel', _fieldsDirty: false
    });
    assert.equal(api.editor.getFieldValue(field), 50);
    api.editor.setFieldValue(field, 20);
    assert.equal(target.ActionSettings['Yoked+Kneel'].LayerPriority, 20);
    assert.equal(target.ActionSettings.Hogtied.LayerPriority, 50);
    assert.equal(api.shared.state.tempPriority, 50);
    assert.equal(api.shared.state._fieldsDirty, true);
    assert.equal(api.editor.getFieldValue(field), 20);
    api.shared.state.actionEditing = 'Hogtied';
    assert.equal(api.editor.getFieldValue(field), 50);
    api.shared.state.actionEditing = null;
    api.editor.setFieldValue(field, 30);
    assert.equal(api.shared.state.tempPriority, 30);
    assert.equal(target.ActionSettings['Yoked+Kneel'].LayerPriority, 20);
    assert.equal(target.ActionSettings.Hogtied.LayerPriority, 50);

    const cleaned = api.validation.sanitizeTexture(target);
    assert.equal(cleaned.ActionSettings['Yoked+Kneel'].LayerPriority, 20);
    assert.equal(cleaned.LayerPriority, undefined);
    player.DrawPose = ['Yoked', 'Kneel'];
    assert.equal(api.renderer.resolveCharacterParams(cleaned, player).LayerPriority, 20);
    player.DrawPose = ['Hogtied'];
    assert.equal(api.renderer.resolveCharacterParams(cleaned, player).LayerPriority, 50);
    player.DrawPose = ['BaseUpper', 'BaseLower'];
    assert.equal(api.renderer.resolveCharacterParams(cleaned, player).LayerPriority, undefined);

    // 为当前姿势新建独特配置时继承当前全局优先级
    player.DrawPose = ['Yoked', 'Kneel'];
    context.MouseIn = (x, y, w, h) => x === api.constants.POSE_ACTIVE_TOGGLE_X
        && w === api.constants.POSE_ACTIVE_TOGGLE_W && h === api.constants.POSE_TOGGLE_H;
    Object.assign(api.shared.state, {
        tempTextureData: { ...api.constants.DEFAULT_TEXTURE, ActionSettings: {} },
        tempPriority: 77, actionEditing: null, poseViewMode: true
    });
    api.editor.handlePoseBarClick();
    assert.equal(api.shared.state.tempTextureData.ActionSettings['Yoked+Kneel'].LayerPriority, 77);
    assert.equal(api.shared.state.actionEditing, 'Yoked+Kneel');

    // 排序钩子只在排序期间替换 OverridePriority，结束后还原原对象
    const priorityMap = { Layer1: 50, Layer2: 60 };
    const item = {
        Asset: { Name: api.constants.ASSET_NAME },
        Property: {
            OverridePriority: priorityMap,
            Textures: [
                { ...texture(), ActionSettings: { 'Yoked+Kneel': { enabled: true, LayerPriority: 20 } } },
                { ...texture() }
            ]
        }
    };
    player.DrawPose = ['Yoked', 'Kneel'];
    player.DrawAppearance = [item];
    let seen;
    const hooks = {};
    api.renderer.setupLayerPriorityHooks({ hookFunction: (name, priority, callback) => { hooks[name] = callback; } });
    const result = hooks.CharacterAppearanceSortLayers([player], () => {
        seen = { ...item.Property.OverridePriority };
        return 'sorted';
    });
    assert.equal(result, 'sorted');
    assert.deepEqual(seen, { Layer1: 20, Layer2: 60 });
    assert.equal(item.Property.OverridePriority, priorityMap);
    assert.deepEqual(item.Property.OverridePriority, { Layer1: 50, Layer2: 60 });
});

test('background removal survives sanitization and action overrides', () => {
    const { api } = session();
    const value = api.validation.sanitizeTexture({
        RemoveBackground: true,
        ActionSettings: {
            'BaseUpper+Kneel': { enabled: true, RemoveBackground: false }
        }
    });
    assert.equal(value.RemoveBackground, true);
    assert.equal(value.ActionSettings['BaseUpper+Kneel'].RemoveBackground, false);
    assert.equal(api.renderer.resolvePoseParams(value, ['BaseUpper', 'Kneel']).RemoveBackground, false);
    assert.equal(api.renderer.resolvePoseParams(value, ['BaseUpper', 'BaseLower']).RemoveBackground, true);
    assert.equal(api.validation.sanitizeTexture({}).RemoveBackground, false);
});

test('hide guard keeps the original outfit until every texture is ready', () => {
    const { api, player } = session();
    api.settings.getSettings().urlLoadMode = 'unrestricted';
    const target = item([texture()]);
    target.Property.HideHead = true;
    target.Property.HideOnlyWhenReady = true;

    // 贴图尚未加载完成：不写入 Hide，原服装保留
    assert.equal(api.hide.updateHideArray(target, player), false);
    assert.equal(target.Property.Hide, undefined);

    // 关闭保护：恢复原本的隐藏行为
    target.Property.HideOnlyWhenReady = false;
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.deepEqual(Array.from(target.Property.Hide), ['Head']);

    // 重新开启保护：贴图仍未就绪，撤销隐藏（需要刷新角色）
    target.Property.HideOnlyWhenReady = true;
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.equal(target.Property.Hide, undefined);

    // 没有任何贴图时没有可等待的对象，隐藏照常生效
    target.Property.Textures = [];
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.deepEqual(Array.from(target.Property.Hide), ['Head']);
});

test('hide guard skips textures the player hides or leaves unconfigured', () => {
    const { api, player } = session();
    api.settings.getSettings().urlLoadMode = 'unrestricted';
    const target = item([{ ...texture(), Visible: false }, { TextureURL: '', Visible: true }]);
    target.Property.HideHead = true;
    target.Property.HideOnlyWhenReady = true;

    // 没有任何需要显示的贴图：异常保护不应触发，隐藏照常生效
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.deepEqual(Array.from(target.Property.Hide), ['Head']);

    // 混入一张需要显示但未就绪的贴图：仍然撤销隐藏
    target.Property.Textures = [{ ...texture(), Visible: false }, texture()];
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.equal(target.Property.Hide, undefined);
});

test('hide guard is on by default, including imported legacy configs', async () => {
    const { context, api, player } = session();
    api.settings.getSettings().urlLoadMode = 'unrestricted';
    const target = item([texture()]);
    target.Property.HideHead = true;

    // 字段缺失时默认开启：未就绪的贴图保留原服装
    assert.equal(api.hide.updateHideArray(target, player), false);
    assert.equal(target.Property.Hide, undefined);

    // 字段缺失 + 只有玩家隐藏的贴图：保护不触发，隐藏照常生效
    target.Property.Textures = [{ ...texture(), Visible: false }];
    assert.equal(api.hide.updateHideArray(target, player), true);
    assert.deepEqual(Array.from(target.Property.Hide), ['Head']);

    // 覆盖导入缺少该字段的旧配置时同样默认开启
    context.DialogFocusItem = target;
    context.navigator.clipboard.readText = async () => JSON.stringify({ type: 'ShuangCustomAssets', textures: [] });
    await api.importer.importConfig(target, 'overwrite');
    assert.equal(target.Property.HideOnlyWhenReady, true);
});

test('per-group hide overrides refine category switches', () => {
    const { api } = session();
    const target = item([]);
    target.Property.HideClothing = true;
    target.Property.HideOverrides = { Cloth: false, Bra: true };

    assert.equal(api.hide.isGroupHidden(target, 'Cloth'), false);
    assert.equal(api.hide.isGroupHidden(target, 'Bra'), true);
    assert.equal(api.hide.isGroupHidden(target, 'Panties'), true);

    api.hide.updateHideArray(target);
    let hide = new Set(target.Property.Hide);
    assert.equal(hide.has('Cloth'), false);
    assert.equal(hide.has('Bra'), true);
    assert.equal(hide.has('Panties'), true);

    // Cloth 当前因 false 覆盖而显示；再点一次回到分类基准（隐藏），并移除冗余覆盖
    assert.equal(api.hide.toggleGroupHidden(target, 'Cloth'), true);
    assert.equal(target.Property.HideOverrides.Cloth, undefined);
    api.hide.updateHideArray(target);
    assert.equal(target.Property.Hide.includes('Cloth'), true);

    // 分类关闭后，逐组覆盖仍可单独隐藏
    target.Property.HideOverrides = {};
    target.Property.HideClothing = false;
    api.hide.updateHideArray(target);
    assert.equal(target.Property.Hide, undefined);
    assert.equal(api.hide.toggleGroupHidden(target, 'Bra'), true);
    assert.equal(target.Property.HideOverrides.Bra, true);
    api.hide.updateHideArray(target);
    assert.deepEqual(Array.from(target.Property.Hide), ['Bra']);

    assert.deepEqual(JSON.parse(JSON.stringify(api.hide.sanitizeHideOverrides({ Cloth: false, Nope: true, Bra: 'x' }))), { Cloth: false });
});

test('append overflow is atomic, including hole-filling', async () => {
    for (const textures of [Array.from({ length: 17 }, texture), [...Array.from({ length: 17 }, texture), null]]) {
        const { context, api, calls } = session();
        const target = context.DialogFocusItem = item(textures);
        const original = JSON.stringify(target);
        context.navigator.clipboard.readText = async () => JSON.stringify({ type: 'ShuangCustomAssets', textures: [texture(), texture()] });
        await api.importer.importConfig(target, 'append');
        assert.equal(JSON.stringify(target), original);
        assert.equal(calls.length, 0);
    }
});

test('append maps priorities to holes and preserves occupied slots', async () => {
    const { context, api } = session();
    const target = context.DialogFocusItem = item([texture(), null, texture()]);
    context.navigator.clipboard.readText = async () => JSON.stringify({ type: 'ShuangCustomAssets', textures: [texture()], overridePriority: { Layer1: 12 } });
    await api.importer.importConfig(target, 'append');
    assert.equal(target.Property.Textures.length, 3);
    assert.equal(target.Property.OverridePriority.Layer2, 12);
});

test('config export v8 includes restraint states and overwrite import restores derived poses', async () => {
    let exported = '';
    const { context, api } = session({
        navigator: { clipboard: {
            writeText: async text => { exported = text; },
            readText: async () => exported,
        } },
    });
    const target = context.DialogFocusItem = item([]);
    target.Property.RestraintStates = [{
        id: 'r1', name: 'Back hands', allowPose: ['BackBoxTie', 'BaseLower'],
        effects: ['Block', 'Slow'],
        blindLevel: 1, eyeExpression: 'Closed', gagLevel: 2, mouthExpression: 'Tongue',
    }];
    target.Property.ActiveRestraintState = 'r1';
    target.Property.SetPose = [];
    target.Property.AllowActivePose = ['BackBoxTie', 'BaseLower'];
    target.Property.Effect = ['BlindLight', 'GagNormal', 'Block', 'Slow'];

    api.importer.exportConfig(target);
    await new Promise(resolve => setImmediate(resolve));
    const config = JSON.parse(exported);
    assert.equal(config.version, 8);
    assert.equal(config.restraintStates.length, 1);
    assert.equal(config.activeRestraintState, 'r1');
    assert.deepEqual(JSON.parse(JSON.stringify(config.restraintStates[0].effects)), ['Block', 'Slow']);

    const other = item([]);
    context.DialogFocusItem = other;
    await api.importer.importConfig(other, 'overwrite');
    assert.equal(other.Property.RestraintStates.length, 1);
    assert.equal(other.Property.ActiveRestraintState, 'r1');
    assert.equal(other.Property.RestraintStates[0].eyeExpression, 'Closed');
    assert.equal(other.Property.RestraintStates[0].mouthExpression, 'Tongue');
    assert.deepEqual(JSON.parse(JSON.stringify(other.Property.RestraintStates[0].effects)), ['Block', 'Slow']);
    assert.deepEqual(JSON.parse(JSON.stringify(other.Property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(other.Property.AllowActivePose)), ['BackBoxTie', 'BaseLower']);
    assert.deepEqual(JSON.parse(JSON.stringify(other.Property.Effect)), ['BlindLight', 'GagNormal', 'Block', 'Slow']);
});

test('clipboard completion cannot modify a dialog that has already closed', async () => {
    const { context, api } = session();
    const target = context.DialogFocusItem = item();
    const original = JSON.stringify(target);
    context.navigator.clipboard.readText = async () => { context.DialogFocusItem = null; return JSON.stringify({ type: 'ShuangCustomAssets', textures: [] }); };
    await api.importer.importConfig(target, 'overwrite');
    assert.equal(JSON.stringify(target), original);
});

test('R135 stale DialogFocusItem resolves to the live texture item in Appearance', () => {
    const { api, context, player } = session();
    const asset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } };
    const stale = { Asset: asset, Property: { Textures: [texture()] } };
    const live = { Asset: asset, Property: { Textures: [texture()] } };
    const headAsset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemHead' } };
    const head = { Asset: headAsset, Property: { Textures: [] } };
    context.DialogFocusItem = stale;
    player.Appearance = [head, live];
    assert.equal(api.focus.getLiveTextureItem(), live);
    assert.equal(api.focus.getLiveTextureItem(stale), live);
    assert.equal(api.focus.getLiveTextureItem(live), live);

    // 同资产不同组的贴图不能误匹配到别的部位
    const headStale = { Asset: headAsset, Property: { Textures: [] } };
    context.DialogFocusItem = headStale;
    assert.equal(api.focus.getLiveTextureItem(), head);

    // 制作页预览外观同样会被 InventoryReplaceAppearance 重建
    const previewLive = { Asset: asset, Property: { Textures: [texture()] } };
    context.CurrentScreen = 'Crafting';
    context.CraftingPreview = { Appearance: [previewLive] };
    context.DialogFocusItem = stale;
    player.Appearance = [];
    assert.equal(api.focus.getLiveTextureItem(), previewLive);
});

test('R135 slot actions and cancel edit target the replacement item', () => {
    const { api, context, player } = session();
    const asset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } };
    const stale = { Asset: asset, Property: { Textures: [texture()] } };
    const live = { Asset: asset, Property: { Textures: [texture(), texture()], OverridePriority: { Layer1: 80 } } };
    context.DialogFocusItem = stale;
    player.Appearance = [live];

    api.shared.state.deleteMode = true;
    api.list.handleSlotAction(live, {}, 'delete', 0);
    assert.equal(live.Property.Textures[0], null);
    assert.equal(live.Property.Textures[1].TextureURL, 'https://example.com/image.png');

    // 取消编辑时还原的是当前实际佩戴的道具，不是脱节的旧实例
    Object.assign(api.shared.state, {
        deleteMode: false, currentEditTexture: 0, originalEditTexture: texture(),
        originalOverridePriority: { Layer1: 10 },
    });
    live.Property.Textures[0] = { ...texture(), OffsetX: 99 };
    api.list.returnToListFromSubview();
    assert.equal(live.Property.Textures[0].TextureURL, 'https://example.com/image.png');
    assert.equal(live.Property.OverridePriority.Layer1, 10);
    assert.equal(stale.Property.Textures[0].TextureURL, 'https://example.com/image.png');
});

test('R135 import and sync resolve the live item instead of the detached focus item', async () => {
    const { api, context, player } = session();
    const asset = { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } };
    const stale = { Asset: asset, Property: { Textures: [texture()] } };
    const live = { Asset: asset, Property: { Textures: [texture()] } };
    live.Property.Textures[0].Alias = 'live';
    stale.Property.Textures[0].Alias = 'stale';
    context.DialogFocusItem = stale;
    player.Appearance = [live];

    let syncedAlias = null;
    context.ChatRoomCharacterItemUpdate = (C, group) => {
        syncedAlias = C.Appearance.find(i => i.Asset.Group.Name === group)?.Property?.Textures?.[0]?.Alias ?? null;
    };
    api.serverSync.syncItemToServer(stale);
    assert.equal(syncedAlias, 'live');

    context.navigator.clipboard.readText = async () => JSON.stringify({
        type: 'ShuangCustomAssets',
        textures: [{ ...texture(), Alias: 'imported' }],
    });
    await api.importer.importConfig(stale, 'overwrite');
    assert.equal(live.Property.Textures[0].Alias, 'imported');
    assert.equal(stale.Property.Textures[0].Alias, 'stale');
});

test('cancel restores priority and removes a new unconfirmed slot', () => {
    const { context, api } = session();
    const target = context.DialogFocusItem = item();
    target.Property.OverridePriority = { Layer1: 80 };
    Object.assign(api.shared.state, { currentEditTexture: 0, originalEditTexture: texture(), originalOverridePriority: { Layer1: 10 } });
    api.list.returnToListFromSubview();
    assert.equal(target.Property.OverridePriority.Layer1, 10);
    Object.assign(api.shared.state, { currentEditTexture: 0, originalEditTexture: null, originalOverridePriority: undefined });
    api.list.returnToListFromSubview();
    assert.equal(target.Property.Textures.length, 0);
    assert.equal(target.Property.OverridePriority, undefined);
});

test('slot actions always begin with add/delete and delete leaves other indexes intact', () => {
    const { context, api } = session();
    assert.deepEqual(Array.from(api.slots.slotActions(null, false)), ['add']);
    assert.deepEqual(Array.from(api.slots.slotActions(texture(), true)), ['delete']);
    const target = context.DialogFocusItem = item([texture(), texture()]);
    target.Property.OverridePriority = { Layer1: 8, Layer2: 9 };
    api.shared.state.deleteMode = true;
    api.list.handleSlotAction(target, {}, 'delete', 0);
    assert.equal(target.Property.Textures[0], null);
    assert.equal(target.Property.Textures.length, 2);
    assert.equal(target.Property.OverridePriority.Layer1, undefined);
    assert.equal(target.Property.OverridePriority.Layer2, 9);
});

test('locked slots cannot be deleted from action callbacks', () => {
    const { context, api } = session({ DialogCanUnlock: () => false });
    const target = context.DialogFocusItem = item();
    target.Property.LockedBy = 'Padlock';
    api.shared.state.deleteMode = true;
    api.list.handleSlotAction(target, {}, 'delete', 0);
    assert.equal(target.Property.Textures.length, 1);
});

test('Canvas slot rectangles keep actions contiguous and hit testing follows pagination and delete mode', () => {
    let point = [0, 0];
    const { api, player } = session({ MouseIn: (x, y, w, h) => point[0] >= x && point[0] < x + w && point[1] >= y && point[1] < y + h });
    const target = item(Array.from({ length: 18 }, texture));
    api.shared.state.currentListPage = 1;
    let rows = api.slots.slotLayout(target);
    assert.equal(rows[0].index, 6);
    assert.deepEqual(Array.from(rows[0].actions, a => a.action), ['visible', 'edit', 'trust', 'icon']);
    player.ExtensionSettings.ShuangCustomAssets.allowedDomains = ['example.com'];
    rows = api.slots.slotLayout(target);
    assert.deepEqual(Array.from(rows[0].actions, a => a.action), ['visible', 'edit', 'icon']);
    assert.equal(rows[0].actions[2].width, 76);
    for (let i = 1; i < rows[0].actions.length; i++) {
        assert.equal(rows[0].actions[i].x, rows[0].actions[i - 1].x + rows[0].actions[i - 1].width + 10);
    }
    const calls = [];
    const click = rect => { point = [rect.x + 1, rect.y + 1]; api.slots.clickTextureSlots(target, (...args) => calls.push(args)); };
    click(rows[0].actions[2]);
    assert.deepEqual(calls.pop(), ['icon', 6]);
    click(rows[0].actions[0]);
    assert.deepEqual(calls.pop(), ['visible', 6]);
    api.shared.state.deleteMode = true;
    rows = api.slots.slotLayout(target);
    assert.equal(rows[0].actions.length, 1);
    assert.equal(rows[0].actions[0].x, 1600);
    click(rows[0].actions[0]);
    assert.deepEqual(calls.pop(), ['delete', 6]);
    target.Property.Textures[6] = null;
    api.shared.state.deleteMode = false;
    click(api.slots.slotLayout(target)[0].actions[0]);
    assert.deepEqual(calls.pop(), ['add', 6]);
});

test('Canvas preview hovers on the alias bar, shows warning inside it on failure, and trust confirmation has no tooltip', () => {
    const buttons = [], labels = [], icons = [], draws = [];
    let failure = false, point = [0, 0];
    class FakeImage {
        width = 100; height = 80; handlers = {};
        addEventListener(name, callback) { this.handlers[name] = callback; }
        set src(value) { this.handlers[failure ? 'error' : 'load'](); }
    }
    const { api, context, player } = session({ Image: FakeImage,
        DrawButton: (...args) => buttons.push(args), DrawText: (...args) => labels.push(args), DrawTextFit() {},
        DrawImageResize: (...args) => icons.push(args), DrawHoverElements: [],
        MouseIn: (x, y, w, h) => point[0] >= x && point[0] < x + w && point[1] >= y && point[1] < y + h,
        MainCanvas: { measureText: text => ({ width: text.length * 15 }), save() {}, restore() {}, fillRect() {}, strokeRect() {}, drawImage: (...args) => draws.push(args) }
    });
    player.ExtensionSettings.ShuangCustomAssets = { urlLoadMode: 'whitelist', allowedDomains: ['example.com'], animatedImageEnabled: false };
    const target = item([{ ...texture(), TextureURL: 'https://example.com/ready.png' }]);
    api.slots.drawTextureSlots(target);
    assert.equal(icons.length, 0, 'no magnifying glass button on healthy row');
    assert.equal(context.DrawHoverElements.length, 0);
    assert.equal(labels[0][0], 'Slot \u20071:');
    // Hovering an action button does NOT trigger preview
    point = [1605, 455];
    api.slots.drawTextureSlots(target);
    assert.equal(context.DrawHoverElements.length, 0);
    // Hovering the alias bar DOES trigger preview
    point = [1250, 455];
    api.slots.drawTextureSlots(target);
    context.DrawHoverElements.pop()();
    assert.equal(draws.length, 1);
    assert.deepEqual(draws[0].slice(1), [1250, 25, 500, 400]);
    const longURL = 'https://example.com/' + 'x'.repeat(100);
    const shortened = api.slots.shortSlotLabel(longURL);
    assert.ok(longURL.startsWith(shortened.slice(0, -3)));
    assert.ok(shortened.endsWith('...'));
    assert.ok(shortened.length * 15 <= 366);
    assert.equal(api.slots.shortSlotLabel('short'), 'short');
    failure = true;
    target.Property.Textures[0].TextureURL = 'https://example.com/broken.png';
    api.slots.drawTextureSlots(target);
    assert.equal(icons.at(-1)[0], 'Icons/Small/Warning.png');
    assert.ok(icons.at(-1)[1] >= 1200 && icons.at(-1)[1] < 1590, 'warning icon sits inside alias bar');
    assert.equal(context.DrawHoverElements.length, 0);
    assert.ok(buttons.some(args => String(args[7]).includes('Image unavailable')));
    api.shared.state.currentListPage = 1;
    api.slots.drawTextureSlots(item(Array(18).fill(null)));
    assert.ok(labels.some(args => args[0] === 'Slot 10:'));
    buttons.length = 0;
    api.list.drawAddDomainConfirm();
    assert.equal(buttons.length, 2);
    assert.ok(buttons.every(args => args[7] == null));
});

test('late startup restores appearance and Craft from IndexedDB', async () => {
    const { api, player, calls } = session();
    const saved = item();
    await seedBackup(api, { version: 1,
        appearance: [{ Name: saved.Asset.Name, Group: 'ItemTorso', Property: saved.Property }],
        crafts: { 4: { Item: saved.Asset.Name, Name: 'saved', ItemProperty: saved.Property } } });
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Appearance[0].Property.Textures[0].TextureURL, texture().TextureURL);
    assert.equal(player.Crafting[4].Name, 'saved');
    assert.ok(calls.includes('craft'));
    // Normal removal must update the backup instead of resurrecting data on the next login.
    player.Appearance = [];
    player.Crafting[4] = null;
    await api.persistence.backupAppearance(); await api.persistence.backupCrafts();
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance.length, 0);
    assert.equal(Object.keys(stored.crafts).length, 0);
});

test('login captures raw Craft before game validation clears it', async () => {
    const { api, player } = session();
    const hooks = {};
    api.persistence.setupPersistence({ hookFunction: (name, priority, fn) => hooks[name] = fn });
    await api.persistence.persistenceAssetsReady();
    const raw = { MemberNumber: 7, Appearance: [], Crafting: [{ Item: '自定义贴图', Name: 'raw', ItemProperty: { Textures: [texture()] } }] };
    hooks.LoginResponse([raw], () => { player.Crafting = []; hooks.CraftingSaveServer([], () => {}); });
    await api.persistence.restorePlayerData();
    assert.equal(player.Crafting[0].Name, 'raw');
});

test('restore retains conflicts and never overwrites another asset or Craft', async () => {
    const { api, player } = session();
    player.Appearance = [{ Asset: { Name: 'Other', Group: { Name: 'ItemTorso' } } }];
    player.Crafting = [{ Item: 'Other', Name: 'keep' }];
    await seedBackup(api, { version: 1,
        appearance: [{ Name: '自定义贴图', Group: 'ItemTorso', Property: { Textures: [texture()] } }],
        crafts: { 0: { Item: '自定义贴图', Name: 'saved' } } });
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Appearance[0].Asset.Name, 'Other');
    assert.equal(player.Crafting[0].Name, 'keep');
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance.length, 1);
    assert.ok(stored.crafts[0]);
});

test('animation disabled skips fetch/decode and untrusted hover skips loading', () => {
    let fetched = 0;
    const { api } = session({ fetch: () => { fetched++; throw Error('unexpected'); } });
    assert.equal(api.images.getAnimatedImage('https://example.com/a.gif', null, false).loaded, true);
    assert.equal(api.slots.textureStatus(texture(), {}).state, 'blocked');
    assert.equal(fetched, 0);
});

test('animation download retries through the configured proxy after a direct failure', async () => {
    const calls = [];
    const bytes = new Uint8Array([1, 2, 3]);
    const { api } = session({
        fetch: async url => {
            calls.push(url);
            if (url.startsWith('https://example.com/')) throw new TypeError('Failed to fetch');
            return { ok: true, headers: { get: () => null },
                body: new ReadableStream({ start(c) { c.enqueue(bytes); c.close(); } }) };
        },
    });
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.settings.getSettings().proxyMode = 'fallback';
    const url = 'https://example.com/proxy-anim.png';
    const entry = api.images.getAnimatedImage(url, null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(calls, [url, 'https://proxy.example/?url=' + encodeURIComponent(url)]);
    assert.equal(entry.loaded, true);
    // 内容不是动图 -> 交还静态管线；关键是「没有因为代理模板而被判成硬失败」
    assert.equal(entry.failed, true);
    assert.equal(entry.error, undefined);
});

test('animation download keeps failing without a proxy template', async () => {
    const calls = [];
    const { api } = session({ fetch: async url => { calls.push(url); throw new TypeError('Failed to fetch'); } });
    const entry = api.images.getAnimatedImage('https://example.com/no-proxy.png', null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(calls, ['https://example.com/no-proxy.png']);
    assert.equal(entry.error, true);
});

test('static image retries through the configured proxy after a direct failure', async () => {
    const seen = [];
    class FakeImage {
        constructor() { this.listeners = {}; this._src = ''; this.crossOrigin = null; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (!value) return;
            seen.push(value);
            const type = value.includes('proxy.example') ? 'load' : 'error';
            queueMicrotask(() => { for (const fn of this.listeners[type] || []) fn(); });
        }
        get src() { return this._src; }
    }
    const { api } = session({ Image: FakeImage, setTimeout: () => 0, clearTimeout() {} });
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.settings.getSettings().proxyMode = 'fallback';
    const url = 'https://example.com/static.png';
    const entry = await new Promise(resolve => {
        const created = api.utils.getCorsImage(url, () => resolve(created), true);
    });
    assert.equal(entry.proxied, true);
    assert.equal(entry.failed, false);
    assert.equal(entry.loaded, true);
    assert.deepEqual(seen, [url, 'https://proxy.example/?url=' + encodeURIComponent(url)]);
});

test('always mode loads animation bytes through the proxy without a direct request', async () => {
    const calls = [];
    const bytes = new Uint8Array([1, 2, 3]);
    const { api } = session({
        fetch: async url => {
            calls.push(url);
            return { ok: true, headers: { get: () => null },
                body: new ReadableStream({ start(c) { c.enqueue(bytes); c.close(); } }) };
        },
    });
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.settings.getSettings().proxyMode = 'always';
    const url = 'https://example.com/always-anim.png';
    const entry = api.images.getAnimatedImage(url, null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.deepEqual(calls, ['https://proxy.example/?url=' + encodeURIComponent(url)]);
    assert.equal(entry.loaded, true);
    assert.equal(entry.error, undefined);
});

test('always mode image request uses the proxy first and never falls back to direct', async () => {
    const seen = [];
    class FailingImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { this.listeners[type] = fn; }
        set src(value) {
            this._src = value;
            if (value) {
                seen.push(value);
                queueMicrotask(() => this.listeners.error?.());
            }
        }
        get src() { return this._src; }
    }
    const { api } = session({ Image: FailingImage, setTimeout: () => 0, clearTimeout() {} });
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.settings.getSettings().proxyMode = 'always';
    const url = 'https://example.com/always-static.png';
    const entry = api.utils.getCorsImage(url, null, true);
    await Promise.resolve();
    assert.deepEqual(seen, ['https://proxy.example/?url=' + encodeURIComponent(url)]);
    assert.equal(entry.failed, true);
});

test('static texture downloads use four download slots and start queued requests as slots free', () => {
    const requests = [];
    const timers = [];
    class ControlledImage {
        constructor() { this.listeners = {}; this._src = ''; this.crossOrigin = null; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (!value) return;
            requests.push({ img: this, src: value });
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: ControlledImage,
        setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
        clearTimeout: () => {},
    });
    const urls = Array.from({ length: 6 }, (_, index) => `https://example.com/queue-${index}.png`);
    const entries = urls.map(url => api.utils.getCorsImage(url, null, true));
    assert.equal(requests.length, 4);
    assert.equal(timers.length, 4, 'queued images must not start their timeout before obtaining a slot');
    assert.deepEqual(requests.map(request => request.src), urls.slice(0, 4));

    // Completing one request frees a slot and immediately starts the next queued URL.
    for (const listener of requests[0].img.listeners.load || []) listener();
    assert.equal(entries[0].loaded, true);
    assert.equal(requests.length, 5);
    assert.equal(requests[4].src, urls[4]);
    assert.equal(timers.length, 5, 'the newly started request gets its own timeout');

    // Cancelling a still-queued URL removes it without waiting for an active slot.
    api.utils.resetCorsImage(urls[5]);
    for (const listener of requests[1].img.listeners.load || []) listener();
    assert.equal(requests.length, 5);
    assert.equal(requests.filter(request => request.src === urls[5]).length, 0);
});

test('static texture timeouts return to the queue tail and retry three times before failing', () => {
    const requests = [];
    const timers = [];
    class ControlledImage {
        constructor() { this.listeners = {}; this._src = ''; this.crossOrigin = null; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (value) requests.push({ img: this, src: value });
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: ControlledImage,
        setTimeout: (fn, ms) => { const timer = { fn, ms }; timers.push(timer); return timer; },
        clearTimeout: timer => { if (timer) timer.cleared = true; },
    });
    api.settings.getSettings().textureDownloadConcurrency = 1;
    const urlA = 'https://example.com/static-retry-a.png';
    const urlB = 'https://example.com/static-retry-b.png';
    const entryA = api.utils.getCorsImage(urlA, null, true);
    const entryB = api.utils.getCorsImage(urlB, null, true);
    assert.deepEqual(requests.map(request => request.src), [urlA]);
    assert.equal(timers.length, 1);

    const oldImage = requests[0].img;
    timers[0].fn();
    assert.deepEqual(requests.map(request => request.src), [urlA, urlB],
        'timed out request rejoins the queue tail instead of retrying first');
    assert.equal(entryA.loaded, false);
    assert.equal(entryA.failed, false);
    assert.notEqual(entryA.img, oldImage, 'retry uses a fresh Image element to ignore late events');
    // 被中止的旧请求迟到的 error 不能误伤重试。
    for (const listener of oldImage.listeners.error || []) listener();
    assert.equal(entryA.failed, false);
    assert.equal(timers.length, 2);

    timers[1].fn();
    assert.deepEqual(requests.map(request => request.src), [urlA, urlB, urlA]);
    assert.equal(timers.length, 3);
    for (let index = 2; index < 7; index++) {
        assert.equal(timers.length, index + 1);
        timers[index].fn();
    }
    assert.equal(entryA.failed, true);
    assert.equal(entryB.failed, false);
    assert.equal(timers.length, 8, 'each URL gets one initial attempt plus three retries');
    timers[7].fn();
    assert.deepEqual(requests.map(request => request.src),
        [urlA, urlB, urlA, urlB, urlA, urlB, urlA, urlB]);
    assert.equal(entryA.failed, true);
    assert.equal(entryB.failed, true);
    assert.equal(timers.length, 8);
});

test('static texture non-timeout failures are not retried', async () => {
    const requests = [];
    class FailingImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (value) {
                requests.push(value);
                queueMicrotask(() => { for (const fn of this.listeners.error || []) fn(); });
            }
        }
        get src() { return this._src; }
    }
    const { api } = session({ Image: FailingImage, setTimeout: () => 0, clearTimeout() {} });
    const entry = api.utils.getCorsImage('https://example.com/missing.png', null, true);
    await Promise.resolve();
    assert.equal(requests.length, 1);
    assert.equal(entry.failed, true);
});

test('texture download concurrency defaults to 4 and can be configured from settings', () => {
    const requests = [];
    class ControlledImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (value) requests.push({ img: this, src: value });
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: ControlledImage,
        setTimeout: () => 0,
        clearTimeout: () => {},
    });
    assert.equal(api.settings.getSettings().textureDownloadConcurrency, 4);
    api.settings.getSettings().textureDownloadConcurrency = 2;
    const urls = Array.from({ length: 4 }, (_, index) => `https://example.com/config-${index}.png`);
    urls.forEach(url => api.utils.getCorsImage(url, null, true));
    assert.equal(requests.length, 2, 'settings value two limits active downloads to two');
    // Raising the concurrency starts queued work immediately without waiting for a completion.
    api.downloadQueue.setTextureDownloadConcurrency(3);
    assert.equal(requests.length, 3);
    assert.equal(api.downloadQueue.getTextureDownloadConcurrency(), 3);
    assert.equal(api.downloadQueue.normalizeTextureDownloadConcurrency(0), 1);
    assert.equal(api.downloadQueue.normalizeTextureDownloadConcurrency(99), 16);
    assert.equal(api.downloadQueue.normalizeTextureDownloadConcurrency('bad'), 4);
});

test('cancelling all static texture loads does not start queued requests', () => {
    const requests = [];
    class ControlledImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (value) requests.push({ img: this, src: value });
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: ControlledImage,
        setTimeout: () => 0,
        clearTimeout: () => {},
    });
    const entries = Array.from({ length: 6 }, (_, index) =>
        api.utils.getCorsImage(`https://example.com/cancel-${index}.png`, null, true));
    assert.equal(requests.length, 4);
    api.utils.cancelTextureImageLoads();
    assert.equal(requests.length, 4, 'queued images must not be started while releasing slots');
    assert.ok(entries.every(entry => entry.loaded && entry.failed));
    // All four slots are free again, so a fresh texture starts immediately.
    api.utils.getCorsImage('https://example.com/after-cancel.png', null, true);
    assert.equal(requests.length, 5);
    assert.equal(requests[4].src, 'https://example.com/after-cancel.png');
});

test('static image loads and animated byte downloads share the same four download slots', async () => {
    const imageRequests = [];
    const fetchRequests = [];
    let resolveFetch;
    class ControlledImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
        set src(value) {
            this._src = value;
            if (value) imageRequests.push({ img: this, src: value });
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: ControlledImage,
        setTimeout: () => 0,
        clearTimeout: () => {},
        fetch: url => {
            fetchRequests.push(url);
            return new Promise(resolve => {
                resolveFetch = () => resolve({
                    ok: true,
                    headers: { get: () => null },
                    body: { getReader: () => ({ read: async () => ({ done: true }) }) },
                });
            });
        },
    });
    for (let index = 0; index < 4; index++) {
        api.utils.getCorsImage(`https://example.com/shared-${index}.png`, null, true);
    }
    assert.equal(imageRequests.length, 4);
    const fetchPromise = api.limits.fetchImageAsset('https://example.com/shared-fetch.png');
    assert.equal(fetchRequests.length, 0, 'fetch must wait while all four slots are occupied');
    for (const listener of imageRequests[0].img.listeners.load || []) listener();
    assert.deepEqual(fetchRequests, ['https://example.com/shared-fetch.png']);
    resolveFetch();
    await fetchPromise;
});

test('animated fetches are limited to four concurrent requests and use FIFO waiters', async () => {
    let active = 0;
    let maxActive = 0;
    const started = [];
    const pending = [];
    const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    const { api } = session({
        setTimeout: () => 0,
        clearTimeout: () => {},
        fetch: url => new Promise(resolve => {
            active++;
            maxActive = Math.max(maxActive, active);
            started.push(url);
            pending.push({
                resolve() {
                    active--;
                    resolve({
                        ok: true,
                        headers: { get: () => null },
                        body: { getReader: () => ({ read: async () => ({ done: true }) }) },
                    });
                },
            });
        }),
    });
    const promises = Array.from({ length: 6 }, (_, index) =>
        api.limits.fetchImageAsset(`https://example.com/fetch-${index}.png`));
    assert.equal(started.length, 4);
    await pending.shift().resolve();
    await flush();
    assert.equal(started.length, 5);
    assert.equal(maxActive, 4);
    // Drain remaining requests so the queue is empty and no promise is left hanging.
    let settled = 0;
    for (const promise of promises) promise.then(() => { settled++; });
    while (settled < promises.length) {
        if (pending.length) pending.shift().resolve();
        await flush();
    }
    await Promise.all(promises);
    assert.equal(started.length, 6);
    assert.equal(maxActive, 4);
});

test('queued texture fetches time out to the tail with fresh timers and retry at most three times', async () => {
    const timers = [];
    const fetches = [];
    const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    const { api } = session({
        setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
        clearTimeout: () => {},
        fetch: (url, options) => {
            fetches.push(url);
            return new Promise((resolve, reject) => {
                options.signal.addEventListener('abort', () => {
                    const error = new Error('signal is aborted without reason');
                    error.name = 'AbortError';
                    reject(error);
                });
            });
        },
    });
    api.settings.getSettings().textureDownloadConcurrency = 1;
    const firstUrl = 'https://example.com/timeout-1.png';
    const secondUrl = 'https://example.com/timeout-2.png';
    const first = api.limits.fetchImageAsset(firstUrl);
    const second = api.limits.fetchImageAsset(secondUrl);
    const firstError = assert.rejects(first, error =>
        error.code === 'TEXTURE_DOWNLOAD_TIMEOUT' && /60000ms/.test(error.message));
    const secondError = assert.rejects(second, error => error.code === 'TEXTURE_DOWNLOAD_TIMEOUT');
    assert.deepEqual(fetches, [firstUrl]);
    assert.equal(timers.length, 1, 'queued fetch must not arm a timeout while waiting');
    assert.equal(timers[0].ms, 60000);

    // Timeout returns the task to the queue tail: the second URL starts before the retry.
    timers[0].fn();
    await flush();
    assert.deepEqual(fetches, [firstUrl, secondUrl]);
    assert.equal(timers.length, 2, 'the next queued request gets its own fresh timeout');

    timers[1].fn();
    await flush();
    assert.deepEqual(fetches, [firstUrl, secondUrl, firstUrl]);
    assert.equal(timers.length, 3);

    // Keep timing out; each URL gets its initial attempt plus three retries (four tries).
    for (let index = 2; index < 7; index++) {
        assert.equal(timers.length, index + 1);
        timers[index].fn();
        await flush();
    }
    assert.equal(timers.length, 8);
    assert.deepEqual(fetches, [
        firstUrl, secondUrl, firstUrl, secondUrl,
        firstUrl, secondUrl, firstUrl, secondUrl,
    ]);
    timers[7].fn();
    await flush();
    await Promise.all([firstError, secondError]);
    assert.equal(timers.length, 8);
    assert.ok(timers.every(timer => timer.ms === 60000));
});

test('disabling downloads while a fetch is active classifies it as disabled instead of a timeout', async () => {
    const fetchOptions = [];
    const { api } = session({
        setTimeout: () => 0,
        clearTimeout: () => {},
        fetch: (url, options) => {
            fetchOptions.push(options);
            return new Promise((resolve, reject) => {
                options.signal.addEventListener('abort', () => {
                    const error = new Error('signal is aborted without reason');
                    error.name = 'AbortError';
                    reject(error);
                });
            });
        },
    });
    const url = 'https://example.com/disable-active.png';
    const entry = api.images.getAnimatedImage(url, null, true);
    assert.equal(fetchOptions.length, 1);
    api.limits.setTextureDownloadsEnabled(false);
    for (let i = 0; i < 20; i++) await Promise.resolve();
    assert.equal(entry.loaded, true);
    assert.equal(entry.failed, true);
    assert.equal(entry.error, undefined, 'disabled cancellation is not cached as a parse/timeout error');
    assert.equal(api.images.peekAnimatedImage(url), undefined);
});

test('sniffed bytes are reused by the static pipeline instead of a second download', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1]);
    const fetches = [];
    const seen = [];
    class LoadImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { this.listeners[type] = fn; }
        set src(value) {
            this._src = value;
            if (!value) return;
            seen.push(value);
            queueMicrotask(() => this.listeners.load?.());
        }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: LoadImage,
        fetch: async url => {
            fetches.push(url);
            return {
                ok: true,
                headers: { get: name => name === 'Content-Type' ? 'image/jpeg' : null },
                body: new ReadableStream({ start(c) { c.enqueue(jpeg); c.close(); } }),
            };
        },
    });
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.settings.getSettings().proxyMode = 'always';
    const url = 'https://example.com/photo.jpg';
    const sniffed = api.images.getAnimatedImage(url, null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(sniffed.failed, true);

    const entry = await new Promise(resolve => {
        const created = api.utils.getCorsImage(url, () => resolve(created), true);
    });
    assert.equal(entry.failed, false);
    assert.equal(seen.length, 1);
    assert.match(seen[0], /^blob:/);
    // 嗅探已经下载过整份文件，静态管线只用了它的 Blob URL
    assert.equal(fetches.length, 1);
});

test('animation non-timeout failures are not retried', async () => {
    let calls = 0;
    const { api } = session({
        fetch: async () => {
            calls++;
            return { ok: false, status: 404, headers: { get: () => null } };
        },
    });
    const entry = api.images.getAnimatedImage('https://example.com/missing.png', null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(calls, 1);
    assert.equal(entry.error, true);
});

test('animation timeout is cached instead of re-queued on every render', async () => {
    let calls = 0;
    const { api } = session({
        fetch: async () => {
            calls += 1;
            const error = new Error('The operation timed out.');
            error.name = 'AbortError';
            throw error;
        },
    });
    const url = 'https://example.com/stalled.png';
    const first = api.images.getAnimatedImage(url, null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(first.error, true);
    const second = api.images.getAnimatedImage(url, null, true);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(second, first);
    assert.equal(calls, 1);
});

test('proxy change clears cached load failures so the next render retries', async () => {
    class FailingImage {
        constructor() { this.listeners = {}; this._src = ''; }
        addEventListener(type, fn) { this.listeners[type] = fn; }
        set src(value) {
            this._src = value;
            if (value) queueMicrotask(() => this.listeners.error?.());
        }
        get src() { return this._src; }
    }
    const { api } = session({ Image: FailingImage, setTimeout: () => 0, clearTimeout() {} });
    const url = 'https://example.com/retry.png';
    const entry = api.utils.getCorsImage(url, null, true);
    await Promise.resolve();
    assert.equal(entry.failed, true);
    assert.ok(api.utils.peekCorsImage(url));
    api.settings.getSettings().corsProxyTemplate = 'https://proxy.example/?url={url}';
    api.utils.resetFailedCorsImages();
    assert.equal(api.utils.peekCorsImage(url), undefined);
});

test('decode limits reject huge canvases and excessive frames before allocation', () => {
    const { api } = session();
    api.settings.getSettings().imageLimitsEnabled = true;
    assert.throws(() => api.limits.checkImageBudget(100000, 100000, 2));
    assert.throws(() => api.limits.checkImageBudget(10, 10, 301));
    assert.doesNotThrow(() => api.limits.checkImageBudget(512, 512, 30));
});

function anmfWebp(delays) {
    const chunks = delays.map(delay => {
        const header = Buffer.alloc(8);
        header.write('ANMF', 0, 'latin1');
        header.writeUInt32LE(16, 4);
        const payload = Buffer.alloc(16);
        payload.writeUIntLE(delay, 12, 3);
        return Buffer.concat([header, payload]);
    });
    const body = Buffer.concat(chunks);
    const head = Buffer.alloc(12);
    head.write('RIFF', 0, 'latin1');
    head.writeUInt32LE(body.length + 4, 4);
    head.write('WEBP', 8, 'latin1');
    const buffer = Buffer.concat([head, body]);
    return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
}

test('animation storage planner streams only when the full decode cannot fit', () => {
    const { api } = session();
    assert.equal(api.images.planAnimationStorage(4096, 4096, 4).mode, 'full');
    const streamed = api.images.planAnimationStorage(720, 1280, 84);
    assert.equal(streamed.mode, 'stream');
    assert.equal(streamed.pixels, 720 * 1280 * api.images.STREAM_DECODED_BUDGET);
    assert.equal(api.images.planAnimationStorage(8192, 8192, 2).mode, 'fail');
    const cap = 64 * 1024 * 1024;
    const budget = 720 * 1280 * api.images.STREAM_DECODED_BUDGET;
    assert.equal(api.images.planAnimationStorage(720, 1280, 84, cap - budget).mode, 'stream');
    assert.equal(api.images.planAnimationStorage(720, 1280, 84, cap - budget + 1).mode, 'fail');
});

test('WebP frame delays come from ANMF headers without decoding pixels', () => {
    const { api } = session();
    const buffer = anmfWebp([40, 60, 0, 2000]);
    assert.deepEqual([...api.images.readWebpFrameDelays(buffer, 4)], [40, 60, 100, 2000]);
    assert.throws(() => api.images.readWebpFrameDelays(buffer, 3), /mismatch/);
    assert.throws(() => api.images.readWebpFrameDelays(new ArrayBuffer(4), 1), /Invalid WebP/);
});

test('streamed frames keep frame 0 pinned and evict the oldest other frame', () => {
    const { api } = session();
    const entry = { frames: Array.from({ length: 6 }, () => ({ canvas: null, delay: 40 })), _frameOrder: [0] };
    entry.frames[0].canvas = 'frame0';
    for (const index of [1, 2, 3, 4]) api.images.storeStreamFrame(entry, index, `frame${index}`);
    assert.equal(entry._frameOrder.length, api.images.STREAM_FRAME_CACHE);
    assert.equal(entry.frames[0].canvas, 'frame0');
    assert.equal(entry.frames[1].canvas, null);
    assert.equal(entry.frames[4].canvas, 'frame4');
    api.images.storeStreamFrame(entry, 4, 'frame4b');
    assert.equal(entry.frames[4].canvas, 'frame4b');
    assert.equal(entry._frameOrder.filter(index => index === 4).length, 1);
});

test('frame resolution holds the last drawn frame while a streamed frame decodes', () => {
    const { api } = session();
    const plain = { frames: [{ canvas: 'a' }, { canvas: 'b' }] };
    const plainHit = api.images.resolveAnimatedFrame(plain, 1);
    assert.equal(plainHit.canvas, 'b');
    assert.equal(plainHit.index, 1);
    assert.equal(plainHit.pending, false);

    const streamed = { streaming: true, frames: [{ canvas: 'f0' }, { canvas: null }, { canvas: 'f2' }], _destroyed: false, _streamFailed: false };
    const hit = api.images.resolveAnimatedFrame(streamed, 2);
    assert.equal(hit.canvas, 'f2');
    assert.equal(hit.index, 2);
    assert.equal(hit.pending, false);

    const miss = api.images.resolveAnimatedFrame(streamed, 1);
    assert.equal(miss.canvas, 'f2');
    assert.equal(miss.index, 2);
    assert.equal(miss.pending, true);

    streamed._streamFailed = true;
    const failed = api.images.resolveAnimatedFrame(streamed, 1);
    assert.equal(failed.canvas, 'f2');
    assert.equal(failed.index, 2);
    assert.equal(failed.pending, false);
});

test('download size limit rejects even without a Content-Length header', async () => {
    const { api } = session({ fetch: async () => ({ ok: true, headers: { get: () => null },
        body: new ReadableStream({ start(c) { c.enqueue(new Uint8Array(21 * 1024 * 1024)); c.close(); } }) }) });
    api.settings.getSettings().imageLimitsEnabled = true;
    await assert.rejects(api.limits.fetchImageBuffer('https://example.com/huge'), /too large/);
});

test('download timeout aborts stalled body reads before retrying and rejects after three retries', async () => {
    const timers = [];
    let fetchCalls = 0;
    const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
    const { api } = session({
        setTimeout: fn => { timers.push(fn); return timers.length; },
        clearTimeout: () => {},
        fetch: async (url, { signal }) => {
            fetchCalls++;
            return { ok: true, headers: { get: () => null },
                body: new ReadableStream({ start(c) { signal.addEventListener('abort', () => c.error(new Error('aborted'))); } }) };
        },
    });
    const pending = api.limits.fetchImageBuffer('https://example.com/stall');
    const rejection = assert.rejects(pending, error => error.code === 'TEXTURE_DOWNLOAD_TIMEOUT' && /timed out/.test(error.message));
    for (let attempt = 0; attempt < 4; attempt++) {
        assert.equal(timers.length, attempt + 1);
        timers[attempt]();
        await flush();
    }
    await rejection;
    assert.equal(fetchCalls, 4, 'initial attempt plus three timeout retries only');
});

test('both locales contain the same keys and interpolation does not alter user text', () => {
    const { api, context } = session();
    assert.deepEqual(Object.keys(api.catalog.messages.CN), Object.keys(api.catalog.messages.EN));
    context.TranslationLanguage = 'TW';
    assert.match(api.i18n.t('importExport.copied_to_clipboard_layers', [3]), /3/);
    context.TranslationLanguage = 'EN';
    assert.match(api.i18n.t('importExport.copied_to_clipboard_layers', [3]), /Copied/);
});

test('all literal translation references exist in the catalog', () => {
    const { api } = session();
    for (const file of fs.readdirSync('src', { recursive: true }).filter(file => file.endsWith('.js'))) {
        const source = fs.readFileSync(path.join('src', file), 'utf8');
        for (const match of source.matchAll(/\bt\("([^"]+)"|messages\.(?:CN|EN)\["([^"]+)"\]/g)) {
            assert.ok(Object.hasOwn(api.catalog.messages.EN, match[1] || match[2]), `${file}: ${match[1] || match[2]}`);
        }
    }
});

test('appearance and Craft properties cleared by login validation recover from backup', async () => {
    const { api, player } = session();
    player.Appearance = [item([])];
    player.Crafting = [{ Item: '自定义贴图', Name: 'saved', ItemProperty: {} }];
    await seedBackup(api, { version: 1,
        appearance: [{ Name: '自定义贴图', Group: 'ItemTorso', Property: { Textures: [texture()] } }],
        crafts: { 0: { Item: '自定义贴图', Name: 'saved', ItemProperty: { Textures: [texture()] } } } });
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Appearance[0].Property.Textures.length, 1);
    assert.equal(player.Crafting[0].ItemProperty.Textures.length, 1);
});

test('item sync forgets stale animation tracking before the game redraws', () => {
    const { api, player, context } = session();
    const hooks = {};
    context.ChatRoomCharacter = [player];
    context.CharacterAppearanceBuildCanvas = () => { api.animation.notifyGifFrame(player, 0, 0, Date.now() + 100); };
    api.animation.setupGifAnimationHooks({ hookFunction: (name, priority, callback) => { hooks[name] = callback; } });
    api.animation.notifyGifFrame(player, 0, 0, Date.now() + 100);
    const result = hooks.ChatRoomSyncItem([{ Item: { Target: player.MemberNumber } }], () => {
        api.animation.notifyGifFrame(player, 0, 0, Date.now() + 100);
        return 'synced';
    });
    assert.equal(result, 'synced');
    let refreshes = 0;
    context.CharacterAppearanceBuildCanvas = () => { refreshes++; };
    api.animation.kickAllKnownAnimated();
    assert.equal(refreshes, 1);
});

test('bootstrap waits for game globals and concurrent loaders initialize only once', async () => {
    const source = fs.readFileSync('src/main.js', 'utf8').replace('import("./app.js")', 'loadApp()');
    let wake, imported = 0, started = 0;
    const context = vm.createContext({ console, setTimeout: callback => { wake = callback; },
        loadApp: async () => { imported++; return { start: async () => { started++; } }; } });
    const run = () => vm.runInContext(`(async () => { ${source} })()`, context);
    const first = run(), second = run();
    await Promise.resolve();
    assert.equal(imported, 0);
    Object.assign(context, { LoginResponse() {}, AssetGroup: [], TextAllScreenCache: new Map(), CraftingLoadServer() {}, AssetGet() {}, GLDraw2DCanvas() {}, ChatRoomPublishCustomAction() {} });
    wake();
    await Promise.all([first, second]);
    assert.equal(imported, 1);
    assert.equal(started, 1);
});

test('bootstrap skips SDK dependencies when a legacy loader already registered, including during the wait', async () => {
    const source = fs.readFileSync('src/main.js', 'utf8').replace('import("./app.js")', 'loadApp()');
    for (const initiallyRegistered of [true, false]) {
        let registered = initiallyRegistered, imported = 0, wake;
        const context = vm.createContext({ console, setTimeout: callback => { wake = callback; },
            bcModSdk: { getModsInfo: () => registered ? [{ name: 'ShuangCustomAssets' }] : [] },
            loadApp: async () => { imported++; return { start() {} }; }
        });
        const pending = vm.runInContext(`(async () => { ${source} })()`, context);
        await Promise.resolve();
        if (!initiallyRegistered) {
            registered = true;
            Object.assign(context, { LoginResponse() {}, AssetGroup: [], TextAllScreenCache: new Map(), CraftingLoadServer() {}, AssetGet() {}, GLDraw2DCanvas() {}, ChatRoomPublishCustomAction() {} });
            wake();
        }
        await pending;
        assert.equal(imported, 0);
    }
});

test('bootstrap retries a download failure but never retries a partially registered mod', async () => {
    const source = fs.readFileSync('src/main.js', 'utf8').replace('import("./app.js")', 'loadApp()');
    for (const registerBeforeFailure of [false, true]) {
        let imported = 0, registered = false;
        const context = vm.createContext({ console: { error() {} },
            LoginResponse() {}, AssetGroup: [], TextAllScreenCache: new Map(), CraftingLoadServer() {}, AssetGet() {}, GLDraw2DCanvas() {}, ChatRoomPublishCustomAction() {},
            bcModSdk: { getModsInfo: () => registered ? [{ name: 'ShuangCustomAssets' }] : [] },
            loadApp: async () => {
                imported++;
                if (!registerBeforeFailure) throw Error('download failed');
                return { start() { registered = true; throw Error('setup failed'); } };
            }
        });
        const run = () => vm.runInContext(`(async () => { ${source} })()`, context);
        await assert.rejects(run());
        await assert.rejects(run());
        assert.equal(imported, registerBeforeFailure ? 1 : 2);
    }
});

test('backup saves never write to ExtensionSettings even when settings sync would throw', async () => {
    const sent = [];
    const { api, player } = session({ ServerPlayerExtensionSettingsSync: key => { sent.push(key); throw Error('offline'); } });
    await api.persistence.persistenceAssetsReady();
    sent.length = 0;
    player.Appearance = [item()];
    player.Crafting = [{ Item: item().Asset.Name, Name: 'saved', ItemProperty: item().Property }];
    await api.persistence.backupAppearance();
    await api.persistence.backupCrafts();
    assert.deepEqual(sent, []);
    assert.equal(player.ExtensionSettings.ShuangCustomAssetsCraft, undefined);
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance.length, 1);
    assert.equal(stored.crafts[0].Name, 'saved');
});

test('PNG frame control cannot allocate a frame larger than the declared canvas', () => {
    const { api } = session();
    const buffer = new ArrayBuffer(71);
    const view = new DataView(buffer);
    view.setUint32(8, 13); view.setUint32(12, 0x49484452);
    view.setUint32(16, 10); view.setUint32(20, 10);
    view.setUint32(33, 26); view.setUint32(37, 0x6663544c);
    view.setUint32(45, 100000); view.setUint32(49, 100000);
    // 帧尺寸超出声明的画布属于畸形数据，与 imageLimitsEnabled 无关，必须无条件拒绝
    assert.throws(() => api.limits.inspectPng(buffer), /Invalid PNG frame bounds/);
});


test('SCA source checks isolate removal and swap without modifying other mod flags', () => {
    const { api, player } = session({ ChatRoomCharacter: [{ MemberNumber: 8, SCA_INFO: { version: 'test' } }] });
    const hooks = {};
    api.settings.setupSettingsHooks({ hookFunction: (name, priority, hook) => { hooks[name] = hook; } });
    for (const name of ['ValidationResolveRemoveDiff', 'ValidationResolveSwapDiff']) {
        for (const fromModUser of [undefined, false, true]) {
            const params = Object.freeze({ C: player, fromSelf: false, sourceMemberNumber: 9, fromModUser });
            const sca = { Asset: { Name: api.constants.ASSET_NAME } };
            const echo = { Asset: { Name: 'EchoItem' } };
            const run = (previous, p, next) => {
                const args = name === 'ValidationResolveSwapDiff' ? [previous, echo, p] : [previous, p];
                return hooks[name](args, forwarded => { assert.equal(forwarded, args); return next(); });
            };
            assert.equal(run(sca, params, () => assert.fail('unmarked source passed')).item, sca);
            const downstream = { item: null, valid: true };
            assert.equal(run(echo, params, () => downstream), downstream);
            for (const override of [{ sourceMemberNumber: 8 }, { sourceMemberNumber: 0 },
                { fromSelf: true, sourceMemberNumber: player.MemberNumber }, { C: { IsPlayer: () => false } }]) {
                assert.equal(run(sca, Object.freeze({ ...params, ...override }), () => downstream), downstream);
            }
            // A later native/mod rejection must remain authoritative for allowed sources.
            const denied = { item: sca, valid: false };
            assert.equal(run(sca, { ...params, sourceMemberNumber: 8 }, () => denied), denied);
            assert.equal(params.fromModUser, fromModUser);
        }
    }
    assert.doesNotMatch(fs.readFileSync('src/app.js', 'utf8'), /enableFromModUserValidation\s*\(/);
});

test('plugin switch rejects remote texture application but display switch preserves permissions', () => {
    const { api, player } = session();
    const hooks = {};
    api.settings.setupSettingsHooks({ hookFunction: (name, priority, hook) => { hooks[name] = hook; } });
    const check = (before, after, params) => hooks.ValidationResolveAppearanceDiff(['ItemTorso', before, after, params], () => 'normal-validation');
    const remote = { C: player, fromSelf: false };
    const target = item();
    assert.equal(api.settings.getPluginEnabled(), true);
    api.settings.getSettings().imagesEnabled = false;
    assert.equal(check(null, target, remote), 'normal-validation');
    api.settings.getSettings().pluginEnabled = false;
    api.settings.getSettings().imagesEnabled = true;
    assert.equal(api.settings.getImageLoadingEnabled(), false);
    assert.equal(check(null, target, remote).valid, false);
    const changed = { ...target, Property: { Textures: [] } };
    target.Asset.circular = target.Asset;
    assert.equal(check(target, changed, remote).item, target);
    assert.equal(check(target, target, remote), 'normal-validation');
    assert.equal(check(target, null, remote), 'normal-validation');
    assert.equal(check(null, target, { C: player, fromSelf: true }), 'normal-validation');
    assert.equal(check(null, target, { C: { MemberNumber: 99 }, fromSelf: false }), 'normal-validation');
    assert.equal(check(null, { Asset: { Name: 'Other' } }, remote), 'normal-validation');
    api.settings.getSettings().pluginEnabled = true;
    assert.equal(check(null, target, remote), 'normal-validation');
});

test('portable backup import validates atomically and restores missing data without replacing conflicts', async () => {
    const { api, player } = session();
    await api.persistence.persistenceAssetsReady();
    const saved = { type: 'ShuangCustomAssetsBackupFile', version: 1, appearance: [
        { Name: api.constants.ASSET_NAME, Group: 'ItemTorso', Property: { Textures: [texture()] } }
    ], crafts: {} };
    const old = JSON.stringify(player.ExtensionSettings);
    await assert.rejects(api.persistence.importPlayerBackup({ ...saved, crafts: { bad: {} } }), /Invalid backup craft/);
    assert.equal(JSON.stringify(player.ExtensionSettings), old);
    assert.equal(player.Appearance.length, 0);
    await api.persistence.importPlayerBackup(saved);
    assert.equal(player.Appearance[0].Property.Textures[0].TextureURL, texture().TextureURL);
    const exported = await api.persistence.exportPlayerBackup();
    exported.appearance[0].Property.Textures[0].TextureURL = 'https://example.com/other.png';
    await api.persistence.importPlayerBackup(exported);
    assert.equal(player.Appearance[0].Property.Textures[0].TextureURL, texture().TextureURL);
    // Large backups are no longer constrained by ExtensionSettings packet budgets.
    player.Appearance = [];
    const large = { ...saved, appearance: [{ ...saved.appearance[0], extra: 'x'.repeat(200000) }] };
    await api.persistence.importPlayerBackup(large);
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance[0].extra.length, 200000);
});




test('direct preview movement needs no image geometry or canvas hooks and preserves cancel', () => {
    const { api, context } = session({ MouseX: 550, MouseY: 150 });
    const target = { ...texture(), OffsetX: 12, OffsetY: 23 };
    const original = { ...target };
    const focused = context.DialogFocusItem = item([target]);
    Object.assign(api.shared.state, { currentEditTexture: 0, tempTextureData: target, originalEditTexture: original, isDragMode: true, _pointerDown: true });
    api.editor.updateDragMove();
    assert.equal(api.shared.state.dragActive, true);
    context.MouseX = 590; context.MouseY = 180;
    api.editor.updateDragMove();
    assert.equal(target.OffsetX, 52); assert.equal(target.OffsetY, 53);
    assert.equal(api.shared.state._fieldsDirty, true);
    api.shared.state._pointerDown = false;
    api.editor.updateDragMove();
    assert.equal(api.shared.state.dragActive, false);
    api.list.returnToListFromSubview();
    assert.equal(focused.Property.Textures[0].OffsetX, 12);
    assert.equal(focused.Property.Textures[0].OffsetY, 23);
});

test('direct movement respects locks, preview boundaries and action editing', () => {
    const { api, context } = session({ MouseX: 1200, MouseY: 200 });
    const target = { ...texture(), ActionSettings: { Kneel: { OffsetX: 0, OffsetY: 0 } } };
    const focused = context.DialogFocusItem = item([target]);
    Object.assign(api.shared.state, { currentEditTexture: 0, tempTextureData: target, actionEditing: 'Kneel', isDragMode: true, _pointerDown: true });
    api.editor.updateDragMove(); assert.equal(api.shared.state.dragActive, false);
    context.MouseX = 600;
    api.editor.updateDragMove();
    context.MouseX = 620; api.editor.updateDragMove();
    assert.equal(target.ActionSettings.Kneel.OffsetX, 20);
    assert.equal(target.OffsetX, undefined);
    focused.Property.LockedBy = 'Padlock'; context.DialogCanUnlock = () => false;
    context.MouseX = 640; api.editor.updateDragMove();
    assert.equal(target.ActionSettings.Kneel.OffsetX, 20);
    assert.equal(api.shared.state.dragActive, false);
    focused.Property.LockedBy = null;
    api.shared.state.actionSwitchMode = 'select';
    api.editor.updateDragMove(); assert.equal(api.shared.state.dragActive, false);
});


test('restored scale drag works alongside movement updates, supports both axes, clamps and cancels', () => {
    const { api, context } = session({ MouseX: 600, MouseY: 200 });
    const target = { ...texture(), ScaleX: 100, ScaleY: 150, ScaleLocked: false };
    const focused = context.DialogFocusItem = item([target]);
    Object.assign(api.shared.state, { currentEditTexture: 0, tempTextureData: target, originalEditTexture: { ...target }, isScaleDragMode: true, _pointerDown: true });
    const frame = () => { api.editor.updateDragMove(); api.editor.updateScaleDrag(); };
    frame(); context.MouseX = 640; context.MouseY = 260; frame();
    assert.equal(target.ScaleX, 120); assert.equal(target.ScaleY, 180);
    assert.equal(target.OffsetX, undefined);
    api.shared.state._pointerDown = false; frame();
    assert.equal(api.shared.state.scaleDrag, null);
    target.ScaleLocked = true;
    api.shared.state._pointerDown = true; frame();
    context.MouseX = 660; frame();
    assert.equal(target.ScaleX, 130); assert.equal(target.ScaleY, 130);
    focused.Property.LockedBy = 'Padlock'; context.DialogCanUnlock = () => false;
    context.MouseX = 680; frame();
    assert.equal(target.ScaleX, 130); assert.equal(api.shared.state.scaleDrag, null);
    focused.Property.LockedBy = null; target.ScaleX = 1999; target.ScaleY = 1999;
    frame(); context.MouseX = 800; frame(); assert.equal(target.ScaleX, 2000);
    api.list.returnToListFromSubview();
    assert.equal(focused.Property.Textures[0].ScaleX, 100);
    assert.equal(focused.Property.Textures[0].ScaleY, 150);
    assert.equal(api.shared.state.isScaleDragMode, false);
});

test('original Move and Drag buttons are restored with mutually exclusive modes', () => {
    let hovered = 'scale';
    const buttons = [];
    const { api } = session({ MouseIn: (x, y) => hovered === 'scale' ? y === 660 && x === 1435 : y === 510 && x === 1435,
        DrawButton: (...args) => buttons.push(args), DrawText() {} });
    assert.equal(api.editor.handleScaleDragButtonClick(), true);
    assert.equal(api.shared.state.isScaleDragMode, true);
    hovered = 'move'; api.editor.handleMoveButtonClick();
    assert.equal(api.shared.state.isDragMode, true);
    assert.equal(api.shared.state.isScaleDragMode, false);
    hovered = 'scale'; api.editor.handleScaleDragButtonClick();
    assert.equal(api.shared.state.isDragMode, false);
    api.editor.drawMoveButton(); api.editor.drawScaleDragButton();
    assert.deepEqual(buttons.map(b => b.slice(0, 5)), [[1435, 510, 100, 40, 'Move'], [1435, 660, 100, 40, 'Drag']]);
    assert.equal(api.constants.ASPECT_LOCK_BTN_X, 1555);
});


test('shared drag listeners register once and finish mouse, touch and blur consistently', () => {
    const handlers = {}, registrations = [];
    const listen = (name, fn) => { handlers[name] = fn; registrations.push(name); };
    const { api, context } = session({ MouseX: 600, MouseY: 200, MouseIn: () => false,
        document: { addEventListener: listen }, window: { addEventListener: listen } });
    const target = { ...texture(), OffsetX: 0, OffsetY: 0 };
    context.DialogFocusItem = item([target]);
    Object.assign(api.shared.state, { currentEditTexture: 0, tempTextureData: target, isDragMode: true });
    api.editor.setupStepperListeners(); api.editor.setupStepperListeners();
    assert.equal(registrations.length, 6);
    handlers.mousedown({ type: 'mousedown' }); context.MouseX = 620;
    handlers.mouseup({ type: 'mouseup' }); assert.equal(target.OffsetX, 20);
    assert.equal(api.shared.state._pointerDown, false);
    api.shared.state.isDragMode = false; api.shared.state.isScaleDragMode = true;
    handlers.touchstart({ type: 'touchstart' }); context.MouseX = 660;
    handlers.touchend({ type: 'touchend' }); assert.equal(target.ScaleX, 120);
    assert.equal(api.shared.state.scaleDrag, null);
    handlers.touchstart({ type: 'touchstart' }); context.MouseX = 700;
    handlers.blur({ type: 'blur' }); assert.equal(target.ScaleX, 120);
    assert.equal(api.shared.state._pointerDown, false); assert.equal(api.shared.state.scaleDrag, null);
});


test('settings drag scroll skips controls, uses a movement threshold and releases capture', () => {
    const handlers = {};
    let captured = false, prevented = 0;
    const root = { addEventListener: (name, fn) => { handlers[name] = fn; }, setPointerCapture: () => { captured = true; },
        hasPointerCapture: () => captured, releasePointerCapture: () => { captured = false; } };
    const scroller = { parentElement: root, scrollHeight: 900, clientHeight: 300, scrollTop: 100, closest: () => null };
    const { api } = session({ getComputedStyle: () => ({ overflowY: 'auto' }) });
    api.settings.enableSettingsDragScroll(root);
    const event = { target: scroller, pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientY: 200, preventDefault: () => { prevented++; } };
    handlers.pointerdown(event);
    handlers.pointermove({ ...event, clientY: 202 }); assert.equal(scroller.scrollTop, 100);
    handlers.pointermove({ ...event, clientY: 150 }); assert.equal(scroller.scrollTop, 150); assert.equal(captured, true);
    handlers.pointerup(event); assert.equal(captured, false);
    let stopped = false;
    handlers.click({ preventDefault() {}, stopPropagation: () => { stopped = true; } }); assert.equal(stopped, true);
    handlers.pointerdown({ ...event, target: { closest: () => ({}) } });
    handlers.pointermove({ ...event, clientY: 100 }); assert.equal(scroller.scrollTop, 150);
    handlers.pointerdown({ ...event, pointerType: 'touch' });
    handlers.pointermove({ ...event, clientY: 100 }); assert.equal(scroller.scrollTop, 150);
    assert.equal(prevented, 1);
});

async function seedBackup(api, backup, member = 7) {
    await api.backupStore.writeBackupRecord(member, { version: 1, appearance: backup.appearance, crafts: backup.crafts });
}

test('large appearance and Craft backups round-trip through IndexedDB without settings limits', async () => {
    const sent = [];
    const { api, player } = session({ ServerPlayerExtensionSettingsSync: key => sent.push(key) });
    await api.persistence.persistenceAssetsReady();
    sent.length = 0;
    const large = item(); large.Property.Padding = 'a'.repeat(100000);
    player.Appearance = [large];
    await api.persistence.backupAppearance();
    assert.deepEqual(sent, []);
    assert.equal(Object.hasOwn(player.ExtensionSettings, 'ShuangCustomAssetsCraft'), false);
    player.Crafting = [{ Item: large.Asset.Name, Name: 'saved', Description: 'c'.repeat(100000), ItemProperty: item().Property }];
    await api.persistence.backupCrafts();
    assert.deepEqual(sent, []);
    const exported = await api.persistence.exportPlayerBackup();
    assert.ok(Buffer.byteLength(JSON.stringify(exported)) > 180000);
    const other = session(); await other.api.persistence.persistenceAssetsReady();
    await other.api.persistence.importPlayerBackup(exported);
    assert.equal(other.player.Appearance[0].Property.Padding.length, 100000);
    assert.equal(other.player.Crafting[0].Description.length, 100000);
    const before = JSON.stringify(await other.api.backupStore.readBackupRecord(7));
    await assert.rejects(other.api.persistence.importPlayerBackup({ ...exported, crafts: { bad: {} } }), /Invalid backup craft/);
    assert.equal(JSON.stringify(await other.api.backupStore.readBackupRecord(7)), before);
});

test('custom texture count ignores ordinary crafts and tracks live SCA items', async () => {
    const { api, player } = session();
    await api.persistence.persistenceAssetsReady();
    const base = item();
    player.Crafting = [
        { Item: 'Other', Name: 'ordinary' },
        { Item: base.Asset.Name, Name: 'one', ItemProperty: base.Property },
        null,
        { Item: base.Asset.Name, Name: 'two', ItemProperty: base.Property },
    ];
    assert.equal(api.persistence.countCustomTextureCrafts(), 2);
    assert.equal(api.persistence.CRAFT_SLOT_LIMIT, 200);
});

test('large Craft backups and deletions persist in IndexedDB', async () => {
    const { api, player } = session();
    await api.persistence.persistenceAssetsReady();
    player.Crafting = [{ Item: item().Asset.Name, Name: 'saved', Description: 'x'.repeat(180000), ItemProperty: item().Property }];
    await api.persistence.backupCrafts();
    assert.equal(Object.hasOwn(player.ExtensionSettings, 'ShuangCustomAssetsCraft'), false);
    let stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.crafts[0].Description.length, 180000);
    player.Crafting[0] = null;
    await api.persistence.backupCrafts();
    stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.deepEqual(Object.keys(stored.crafts), []);
});

test('IndexedDB backups are isolated per account', async () => {
    const { api, player } = session();
    await seedBackup(api, { version: 1, appearance: [], crafts: { 0: { Item: '自定义贴图', Name: 'for7', ItemProperty: { Textures: [texture()] } } } }, 7);
    player.MemberNumber = 8;
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Crafting[0], undefined);
    await seedBackup(api, { version: 1, appearance: [], crafts: { 0: { Item: '自定义贴图', Name: 'for8', ItemProperty: { Textures: [texture()] } } } }, 8);
});

test('legacy ExtensionSettings backups migrate to IndexedDB and clear settings data', async () => {
    const { api, player } = session();
    api.settings.getSettings().appearanceBackup = { version: 1,
        appearance: [{ Name: '自定义贴图', Group: 'ItemTorso', Property: { Textures: [texture()] } }] };
    player.ExtensionSettings.ShuangCustomAssetsCraft = { version: 1,
        crafts: { 2: { Item: '自定义贴图', Name: 'legacy', ItemProperty: { Textures: [texture()] } } } };
    await api.persistence.persistenceAssetsReady();
    assert.equal(player.Appearance[0].Asset.Name, '自定义贴图');
    assert.equal(player.Crafting[2].Name, 'legacy');
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.appearance.length, 1);
    assert.equal(stored.crafts[2].Name, 'legacy');
    assert.equal(player.ExtensionSettings[api.persistence.SETTINGS_KEY].appearanceBackup, undefined);
    assert.equal(JSON.stringify(player.ExtensionSettings.ShuangCustomAssetsCraft), JSON.stringify({ version: 1, crafts: {} }));
});

test('existing preference names and whitelist values remain intact', () => {
    const { api, player } = session();
    const original = { urlLoadMode: 'whitelist', allowedDomains: ['example.com'], domainWarningEnabled: false,
        animatedImageEnabled: false, gifFrameRate: 200, gifFpsSyncGame: false, blockedPlayers: [99] };
    player.ExtensionSettings.ShuangCustomAssets = original;
    assert.equal(api.settings.getSettings(), original);
    assert.equal(api.settings.getDomainWarningEnabled(), false);
    assert.equal(api.settings.getAnimatedImageEnabled(), false);
    assert.equal(api.settings.getGifFrameRate(), 200);
    assert.equal(api.settings.isDomainInWhitelist('https://example.com/a.png'), true);
    assert.equal(api.settings.isPlayerBlocked(99), true);
});

test('backups include only SCA items and do not modify settings or unrelated items', async () => {
    const { api, player } = session();
    const ordinary = { Asset: { Name: 'Other', Group: { Name: 'Cloth' } }, Property: {} };
    const ordinaryCraft = { Item: 'Other', Name: 'keep' };
    const settings = { allowedDomains: ['example.com'] };
    player.ExtensionSettings.ShuangCustomAssets = settings;
    player.Appearance = [ordinary, item()];
    player.Crafting = [ordinaryCraft, { Item: item().Asset.Name, Name: 'SCA' }];
    await api.persistence.persistenceAssetsReady();
    const backup = await api.persistence.exportPlayerBackup();
    assert.equal(backup.appearance.length, 1);
    assert.deepEqual(Object.keys(backup.crafts), ['1']);
    assert.equal(player.Appearance[0], ordinary);
    assert.equal(player.Crafting[0], ordinaryCraft);
    assert.deepEqual(player.ExtensionSettings.ShuangCustomAssets.allowedDomains, settings.allowedDomains);
    assert.deepEqual(Object.keys(player.ExtensionSettings).sort(), ['ShuangCustomAssets']);
    const stored = await api.backupStore.readBackupRecord(player.MemberNumber);
    assert.equal(stored.crafts[1].Name, 'SCA');
});

test('transform mapping includes final crop, height scaling, mirroring and canvas matrix', () => {
    const { api } = session();
    for (const mirror of [false,true]) {
        const m = api.gizmo.imageMatrix({width:500,height:1200},500,20,
            {SourcePos:[0,100,500,1000],Width:400,Height:800,Mirror:mirror,Invert:mirror},
            {a:1.5,b:0,c:0,d:1.5,e:15,f:30});
        const point = api.gizmo.mapPoint(m,100,300);
        assert.ok(Math.abs(point.x-((mirror ? 820 : 580)*1.5+15)) < 1e-8);
        assert.ok(Math.abs(point.y-((mirror ? 660 : 180)*1.5+30)) < 1e-8);
        const restored = api.gizmo.unmapPoint(m,point.x,point.y);
        assert.ok(Math.abs(restored.x-100)<1e-8 && Math.abs(restored.y-300)<1e-8);
    }
});

test('transform resize keeps the rendered center, supports rectangles and rotated local axes', () => {
    const { api } = session();
    const g = {anchorX:100,anchorY:200,centerX:160,centerY:320,width:100,height:200,sourceWidth:100,sourceHeight:200,rotation:90};
    const initial = {OffsetX:10,OffsetY:20,ScaleX:100,ScaleY:100,Rotation:90,ScaleLocked:false};
    const result = api.gizmo.transformValues(g,initial,{x:0,y:0},{x:0,y:25},'3');
    assert.equal(result.ScaleX,150); assert.equal(result.ScaleY,100);
    assert.equal(g.anchorX+result.OffsetX+Math.round(g.sourceWidth*result.ScaleX/100)/2,g.centerX);
    assert.equal(g.anchorY+result.OffsetY+Math.round(g.sourceHeight*result.ScaleY/100)/2,g.centerY);
    const locked = api.gizmo.transformValues(g,{...initial,ScaleLocked:true},{x:0,y:0},{x:0,y:25},'3');
    assert.equal(locked.ScaleX,150); assert.equal(locked.ScaleY,150);
    const rotate = api.gizmo.transformValues(g,initial,{x:260,y:320},{x:160,y:420},'rotate');
    assert.equal(rotate.Rotation,-180);
});

test('geometry capture is isolated by player, item and selected layer and clears skipped draws', () => {
    const {api,player,context} = session();
    const selected = item(); context.DialogFocusItem = selected;
    Object.assign(api.shared.state,{freeTransform:true,currentEditTexture:0});
    const geometry = {centerX:250,centerY:400};
    api.gizmo.captureTextureGeometry(player,selected,0,geometry);
    assert.equal(api.shared.state.transformGeometry.centerX,250);
    api.gizmo.captureTextureGeometry({...player},selected,0,{centerX:900});
    api.gizmo.captureTextureGeometry(player,item(),0,{centerX:900});
    api.gizmo.captureTextureGeometry(player,selected,1,{centerX:900});
    assert.equal(api.shared.state.transformGeometry.centerX,250);
    api.gizmo.clearTextureGeometry(player,selected,0);
    assert.equal(api.shared.state.transformGeometry,null);
});

test('final draw capture ignores other characters and keeps return values; reset clears geometry', () => {
    const {api,player,context} = session();
    const hooks = {};
    context.DialogFocusItem = item();
    context.MainCanvas = {getTransform:()=>({a:1,b:0,c:0,d:1,e:0,f:0})};
    player.Canvas = {width:500,height:1200};
    Object.assign(api.shared.state,{freeTransform:true,currentEditTexture:0});
    api.gizmo.setupTransformCapture({hookFunction:(name,priority,fn)=>{hooks[name]=fn;}});
    const blit = () => hooks.DrawImageEx([player.Canvas,context.MainCanvas,500,0,{SourcePos:[0,100,500,1000],Width:500,Height:1000}],()=>17);
    assert.equal(hooks.DrawCharacter([player,500,0,1],blit),17);
    const view = api.shared.state.transformView;
    assert.equal(view.matrix.e,500); assert.equal(view.matrix.f,-100);
    hooks.DrawCharacter([{...player},0,0,1],blit);
    assert.equal(api.shared.state.transformView,view);
    api.shared.resetDragState();
    assert.equal(api.shared.state.transformView,null);
    assert.equal(api.shared.state.transformGeometry,null);
    assert.equal(api.shared.state.transformDragging,false);
});

test('captured GL atlas origin aligns the exact layer without blink or other-image pollution', () => {
    const {api,player,context} = session();
    const hooks = {}, canvas = {}, selected = item(); context.DialogFocusItem = selected;
    Object.assign(api.shared.state,{freeTransform:true,currentEditTexture:0});
    api.gizmo.setupTransformCapture({hookFunction:(name,priority,fn)=>{hooks[name]=fn;}});
    const geometry = {anchorX:50,anchorY:250,centerX:140,centerY:420,width:160,height:300};
    api.gizmo.drawCapturedTexture(player,selected,0,geometry,canvas,60,270,()=>{
        hooks.GLDraw2DCanvas([{}, {}, 900,900,999],()=>{});
        assert.equal(api.shared.state.transformGeometry.centerX,140);
        hooks.GLDraw2DCanvas([{},canvas,60,270,250],()=>{});
    });
    assert.equal(api.shared.state.transformGeometry.anchorX,300);
    assert.equal(api.shared.state.transformGeometry.centerX,390);
    hooks.GLDraw2DCanvas([{},canvas,60,270,1250],()=>{});
    assert.equal(api.shared.state.transformGeometry.centerX,390);
    const view = api.gizmo.imageMatrix({width:1000,height:1200},250,0,{SourcePos:[0,100,1000,1000],Width:1000,Height:1000});
    assert.equal(api.gizmo.mapPoint(view,390,420).x,640);
    assert.equal(api.gizmo.mapPoint(view,390,420).y,320);
});

test('resize cannot collapse either axis and preserves center at the minimum', () => {
    const {api} = session();
    const g = {anchorX:0,anchorY:0,centerX:100,centerY:200,width:100,height:200,sourceWidth:100,sourceHeight:200,rotation:0,minimumWidth:50,minimumHeight:50};
    for (const locked of [true,false]) {
        const values = api.gizmo.transformValues(g,{ScaleLocked:locked},{x:0,y:0},{x:-10000,y:-10000},'4');
        const w = Math.round(100*values.ScaleX/100), h = Math.round(200*values.ScaleY/100);
        assert.ok(w>=50 && h>=50);
        assert.equal(values.OffsetX+w/2,100); assert.equal(values.OffsetY+h/2,200);
        if (locked) assert.equal(values.ScaleX,values.ScaleY);
    }
});


test('seven locales have complete nonempty strings and matching placeholders', () => {
    const { api, context } = session();
    const languages = ['TW', 'CN', 'EN', 'DE', 'FR', 'RU', 'UA'];
    assert.deepEqual(Object.keys(api.catalog.messages), languages);
    const reference = api.catalog.messages.EN;
    const parameters = text => [...text.matchAll(/\{\d+\}/g)].map(m => m[0]).sort();
    for (const language of languages) {
        const table = api.catalog.messages[language];
        assert.deepEqual(Object.keys(table).sort(), Object.keys(reference).sort());
        for (const [key, value] of Object.entries(table)) {
            assert.equal(typeof value, 'string');
            assert.ok(value.trim(), language + ': ' + key);
            assert.deepEqual(parameters(value), parameters(reference[key]), language + ': ' + key);
        }
        context.TranslationLanguage = language;
        const input = '$& {1} <name>';
        assert.ok(api.i18n.t('itemEditBeacon.edited_their_own_custom_texture', [input]).includes(input));
        assert.equal(api.i18n.t('missing.key'), 'missing.key');
        assert.equal(api.i18n.t('toString'), 'toString');
        assert.equal(api.i18n.L(api.catalog.messages.CN['constants.head'], reference['constants.head']), table['constants.head']);
    }
});

test('locale aliases, Traditional Chinese and localized legacy labels follow language changes', () => {
    const { api, context } = session();
    for (const [raw, code] of Object.entries({'zh-TW':'TW','zh_Hant':'TW','zh-CN':'CN','zh-Hans':'CN','de-DE':'DE','fr-FR':'FR','ru-RU':'RU','uk-UA':'UA','unknown':'EN'})) {
        assert.equal(api.i18n.getLanguage(raw), code);
    }
    const pose = api.constants.POSE_LABELS.Hogtied;
    for (const language of api.i18n.SUPPORTED_LANGUAGES) {
        context.TranslationLanguage = language;
        assert.equal(api.i18n.L(pose.cn, pose.en), api.catalog.messages[language]['constants.hogtied']);
        const mode = api.i18n.t('importExport.mode_append');
        const text = api.i18n.t('importExport.import_ok_layers', [mode, 3]);
        assert.ok(text.includes(mode) && text.includes('3'));
        assert.ok(!/\{\d+\}/.test(text));
    }
    context.TranslationLanguage = 'TW';
    assert.equal(api.i18n.t('settings.backup_export'), '匯出備份');
    context.TranslationLanguage = 'CN';
    assert.equal(api.i18n.t('settings.backup_export'), '导出备份');
});

test('restraint runtime hooks apply persisted active state on load and refresh', () => {
    const hooks = {};
    const priorities = {};
    const { api, context, player } = session({
        ServerSend: () => {},
        ServerPlayerIsInChatRoom: () => true,
        ChatRoomCharacterExpressionUpdate: () => {},
        SpeechGagLevelLookup: { GagTotal: 8, GagNormal: 4 },
    });
    player.GetBlindLevel = () => 0;
    player.CanInteract = () => true;
    player.IsRestrained = () => false;
    api.restraintRules.setupRestraintHooks({ hookFunction: (name, priority, fn) => { hooks[name] = fn; priorities[name] = priority; } });
    assert.equal(typeof hooks.CharacterLoadEffect, 'function');
    assert.equal(typeof hooks.PoseRefresh, 'function');
    assert.equal(typeof hooks.CharacterLoadCanvas, 'function');
    assert.equal(typeof hooks.SpeechGetGagLevel, 'function');
    assert.equal(typeof hooks.ActivityExpression, 'function');
    assert.equal(typeof hooks.DrawCharacter, 'function');
    assert.equal(typeof hooks['Player.GetBlindLevel'], 'function', 'outer compatibility hook restores native blind cache');
    assert.ok(priorities['Player.GetBlindLevel'] >= 1000000, 'blind compatibility hook runs outside third-party hooks');
    assert.equal(typeof hooks['Player.CanInteract'], 'function', 'outer compatibility hook restores Block interaction gate');
    assert.equal(typeof hooks['Player.IsRestrained'], 'function', 'outer compatibility hook restores Block/Freeze restrained flag');
    assert.ok(priorities['Player.CanInteract'] >= 1000000, 'CanInteract compatibility hook runs outside third-party hooks');
    assert.ok(priorities['Player.IsRestrained'] >= 1000000, 'IsRestrained compatibility hook runs outside third-party hooks');
    // 外部钩子把 BC 原版缓存值吞成 0 时，恢复原版算好的 _BlindLevel；不自算等级
    player._BlindLevel = 3;
    assert.equal(hooks['Player.GetBlindLevel'].call(player, [false], () => 0), 3);
    assert.equal(hooks['Player.GetBlindLevel'].call(player, [true], () => 1), 1, 'eyesOnly keeps inner result');
    player._BlindLevel = undefined;

    const item = {
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } },
        Property: {
            RestraintStates: [{
                id: 'r1', name: 'Kneel',
                allowPose: ['Kneel', 'KneelingSpread', 'Spread'],
                effects: ['Slow', 'Block', 'Freeze'],
                blindLevel: 3, eyeExpression: 'Closed', gagLevel: 4, mouthExpression: 'Tongue',
            }],
            ActiveRestraintState: 'r1',
            // 模拟旧数据或服务端未保存派生字段的状态
            AllowActivePose: [], Effect: [], SetPose: ['Kneel'],
        },
    };
    player.Appearance = [
        item,
        { Asset: { Group: { Name: 'Eyes' } }, Property: { Expression: null } },
        { Asset: { Group: { Name: 'Eyes2' } }, Property: { Expression: null } },
        { Asset: { Group: { Name: 'Mouth' } }, Property: { Expression: null } },
    ];
    context.DialogFocusItem = item;
    player.ActivePoseMapping = { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' };
    player.PoseMapping = { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' };

    let nextCalled = false;
    const loadResult = hooks.CharacterLoadEffect([player], () => {
        nextCalled = true;
        player.Effect = [...item.Property.Effect];
        return 'loaded';
    });
    assert.equal(loadResult, 'loaded');
    assert.equal(nextCalled, true);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.AllowActivePose)), ['Kneel', 'KneelingSpread', 'Spread']);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.Effect)), ['BlindHeavy', 'GagTotal', 'Block', 'Freeze', 'Slow']);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(player.Effect)), ['BlindHeavy', 'GagTotal', 'Block', 'Freeze', 'Slow']);
    // 第三方「解除互动限制」类 mod 返回 true/false 时，自定义贴图的 Block/Freeze 仍按原生语义生效；
    // 未配置该方案时原样保留第三方结果，不干预其他道具的 mod 行为。
    assert.equal(hooks['Player.CanInteract'].call(player, [], () => true), false, 'third-party CanInteract bypass is overridden for SCA Block');
    assert.equal(hooks['Player.IsRestrained'].call(player, [], () => false), true, 'third-party IsRestrained bypass is overridden for SCA Block/Freeze');
    assert.equal(hooks['Player.CanInteract'].call({ Appearance: [] }, [], () => true), true, 'no SCA scheme keeps inner CanInteract result');
    assert.equal(hooks['Player.IsRestrained'].call({ Appearance: [] }, [], () => false), false, 'no SCA scheme keeps inner IsRestrained result');
    // 只靠 BlockWardrobe 也必须算拘束（禁止换装/衣柜）
    const savedItemEffects = item.Property.Effect;
    item.Property.ActiveRestraintState = 'r-wardrobe';
    item.Property.RestraintStates.push({
        id: 'r-wardrobe', name: 'Wardrobe', allowPose: [], effects: ['BlockWardrobe'],
        blindLevel: 0, eyeExpression: '', gagLevel: 0, mouthExpression: '', eventId: '',
    });
    item.Property.Effect = [];
    assert.equal(hooks['Player.IsRestrained'].call(player, [], () => false), true, 'BlockWardrobe activates IsRestrained');
    assert.equal(hooks['Player.CanInteract'].call(player, [], () => true), true, 'BlockWardrobe does not block interaction');
    item.Property.ActiveRestraintState = 'r1';
    item.Property.RestraintStates.pop();
    item.Property.Effect = savedItemEffects;
    // 闭眼控制不写入 Closed 表情，避免 BC 把双眼 Closed 额外算成 2 级失明；视觉由眨眼画布实现
    assert.equal(player.Appearance[1].Property.Expression, null);
    assert.equal(player.Appearance[2].Property.Expression, null);
    assert.equal(player.Appearance[3].Property.Expression, 'Ahegao', 'tongue uses BC native Ahegao mouth expression');

    // 闭眼时绘制使用 CanvasBlink，确保所有眼部素材都能显示闭眼
    player.Canvas = { name: 'normal' };
    player.CanvasBlink = { name: 'closed' };
    let usedCanvas = null;
    const drawResult = hooks.DrawCharacter([player], () => {
        usedCanvas = player.Canvas;
        return 'drawn';
    });
    assert.equal(drawResult, 'drawn');
    assert.equal(usedCanvas, player.CanvasBlink, 'closed eyes draw the blink canvas');
    assert.equal(player.Canvas.name, 'normal', 'canvas is restored after drawing');

    // 自定义贴图不在 BC 语音混淆统计的分组内时也要计入
    const mouthGroups = ['ItemMouth', 'ItemMouth2', 'ItemMouth3', 'ItemHead', 'ItemHood', 'ItemNeck', 'ItemDevices'];
    assert.equal(api.restraintRules.extraRestraintGagLevel(player, mouthGroups), 8);
    assert.equal(hooks.SpeechGetGagLevel([player, mouthGroups], () => 0), 8);
    // 若贴图就穿在统计分组内，原本已计入的部分不重复加
    item.Asset.Group.Name = 'ItemMouth';
    assert.equal(api.restraintRules.extraRestraintGagLevel(player, mouthGroups), 0);
    item.Property.Effect = [];
    assert.equal(api.restraintRules.extraRestraintGagLevel(player, mouthGroups), 8);
    item.Asset.Group.Name = 'ItemTorso';

    const poseResult = hooks.PoseRefresh([player], () => {
        player.AllowedActivePoseMapping = {
            BodyLower: ['Kneel', 'KneelingSpread', 'Spread'],
            BodyFull: [],
        };
        player.PoseMapping = { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' };
        return 'posed';
    });
    assert.equal(poseResult, 'posed');
    assert.deepEqual(JSON.parse(JSON.stringify(player.ActivePoseMapping)), { BodyUpper: 'BaseUpper', BodyLower: 'Kneel' });
    assert.equal(player.PoseMapping.BodyLower, 'Kneel');

    // 停用后下一次刷新会清除原生字段并恢复原表情
    // 兴奋度表情改写眼睛后，捆法要求的睁眼（null）会被重新写回
    hooks.ActivityExpression([player, 50], () => {
        player.Appearance[1].Property.Expression = 'Dazed';
        player.Appearance[2].Property.Expression = 'Dazed';
        return 'activity';
    });
    assert.equal(player.Appearance[1].Property.Expression, null);
    assert.equal(player.Appearance[2].Property.Expression, null);

    item.Property.ActiveRestraintState = '';
    let usedAfterStop = null;
    hooks.DrawCharacter([player], () => { usedAfterStop = player.Canvas; return 'drawn'; });
    assert.equal(usedAfterStop, player.Canvas, 'inactive restraint does not force blink canvas');
    hooks.CharacterLoadEffect([player], () => {});
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.AllowActivePose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.Effect)), []);
    assert.equal(player.Appearance[1].Property.Expression, null);
    assert.equal(player.Appearance[2].Property.Expression, null);
    assert.equal(player.Appearance[3].Property.Expression, null);
});

test('restraint rules sanitize tie states, derive native fields and apply facial effects', () => {
    const { api } = session();
    const rules = api.restraintRules;
    const states = rules.sanitizeRestraintStates([
        {
            id: 's1', name: ' 背手 ',
            setPose: ['BackBoxTie', 'Nope'],
            allowPose: ['BaseLower', 'Kneel', 'Kneel', 'Bogus'],
            effects: ['Slow', 'Block', 'Slow', 'Nope', 42],
            blindLevel: 2, eyeExpression: 'Closed', gagLevel: 3, mouthExpression: 'Tongue',
        },
        { id: 's1', name: '跪', setPose: ['Kneel', 'KneelingSpread'], allowPose: [], effects: 'Block', blindLevel: 9, eyeExpression: 'Bad', gagLevel: -1, mouthExpression: 'Nope' },
        { name: '', allowPose: [] },
        null,
    ]);
    assert.equal(states.length, 3);
    assert.equal(states[0].name, '背手');
    assert.equal('setPose' in states[0], false, 'legacy forced poses are folded into allowPose');
    assert.deepEqual(JSON.parse(JSON.stringify(states[0].allowPose)), ['BackBoxTie', 'BaseLower', 'Kneel']);
    assert.equal(states[0].allowPose.includes('Bogus'), false);
    assert.deepEqual(JSON.parse(JSON.stringify(states[0].effects)), ['Block', 'Slow'], 'native effects are filtered and canonically ordered');
    assert.equal(states[0].blindLevel, 2);
    assert.equal(states[0].eyeExpression, 'Closed');
    assert.equal(states[0].gagLevel, 3);
    assert.equal(states[0].mouthExpression, 'Tongue');
    assert.equal(states[1].id, 's1-2');
    assert.deepEqual(JSON.parse(JSON.stringify(states[1].allowPose)), ['Kneel', 'KneelingSpread']);
    assert.deepEqual(JSON.parse(JSON.stringify(states[1].effects)), [], 'invalid effects fall back to none');
    assert.equal(states[1].blindLevel, 0);
    assert.equal(states[1].eyeExpression, '');
    assert.equal(states[1].gagLevel, 0);
    assert.equal(states[1].mouthExpression, '');
    assert.deepEqual(JSON.parse(JSON.stringify(states[2].effects)), [], 'legacy states default to no native effects');
    assert.equal(states[2].id, 'state-3');
    assert.equal(states[2].name, '', 'unnamed states are auto-named by the panel');

    const tooMany = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, name: `t${i}`, allowPose: [] }));
    assert.equal(rules.sanitizeRestraintStates(tooMany).length, api.constants.RESTRAINT_MAX_STATES);

    const property = {
        RestraintStates: states,
        ActiveRestraintState: 's1',
        SetPose: ['Stale'],
        AllowActivePose: ['Stale'],
        Effect: ['StaleEffect'],
    };
    const active = rules.normalizeRestraintProperty(property);
    assert.equal(active.id, 's1');
    assert.deepEqual(JSON.parse(JSON.stringify(property.SetPose)), [], 'forced pose is no longer written');
    assert.deepEqual(JSON.parse(JSON.stringify(property.AllowActivePose)), ['BackBoxTie', 'BaseLower', 'Kneel']);
    assert.deepEqual(JSON.parse(JSON.stringify(property.Effect)), ['BlindNormal', 'GagHeavy', 'Block', 'Slow']);

    property.ActiveRestraintState = 'missing';
    assert.equal(rules.normalizeRestraintProperty(property), null);
    assert.equal(property.ActiveRestraintState, '');
    assert.deepEqual(JSON.parse(JSON.stringify(property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(property.AllowActivePose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(property.Effect)), []);

    const fallback = rules.computeRestraintActivePose(
        { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' },
        { BodyUpper: ['BackBoxTie'], BodyLower: ['Kneel', 'KneelingSpread'], BodyFull: [] },
        { allowPose: ['BackBoxTie', 'Kneel', 'KneelingSpread'] },
    );
    assert.deepEqual(JSON.parse(JSON.stringify(fallback)), { BodyUpper: 'BackBoxTie', BodyLower: 'Kneel' });

    const full = rules.computeRestraintActivePose(
        { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' },
        { BodyFull: ['Hogtied'] },
        { allowPose: ['Hogtied'] },
    );
    assert.deepEqual(JSON.parse(JSON.stringify(full)), { BodyFull: 'Hogtied' });

    const leaveFull = rules.computeRestraintActivePose(
        { BodyFull: 'Hogtied' },
        { BodyUpper: ['BackBoxTie'], BodyLower: ['Kneel'], BodyFull: [] },
        { allowPose: ['BackBoxTie', 'Kneel'] },
    );
    assert.deepEqual(JSON.parse(JSON.stringify(leaveFull)), { BodyUpper: 'BackBoxTie', BodyLower: 'Kneel' });

    const eyes = { Asset: { Group: { Name: 'Eyes' } }, Property: { Expression: 'Dazed' } };
    const eyes2 = { Asset: { Group: { Name: 'Eyes2' } }, Property: { Expression: null } };
    const mouth = { Asset: { Group: { Name: 'Mouth' } }, Property: { Expression: 'Smile' } };
    const character = { Appearance: [eyes, eyes2, mouth] };
    rules.applyRestraintFacialEffects(character, { eyeExpression: 'Closed', mouthExpression: 'Tongue' });
    assert.equal(eyes.Property.Expression, null, 'closed eye control uses blink canvas instead of Closed expression');
    assert.equal(eyes2.Property.Expression, null);
    assert.equal(mouth.Property.Expression, 'Ahegao');
    rules.applyRestraintFacialEffects(character, { eyeExpression: '', mouthExpression: 'Open' });
    assert.equal(eyes.Property.Expression, 'Dazed', 'removed eye control restores original expression');
    assert.equal(eyes2.Property.Expression, null);
    assert.equal(mouth.Property.Expression, 'Open');
    rules.applyRestraintFacialEffects(character, null);
    assert.equal(mouth.Property.Expression, 'Smile', 'removed mouth control restores original expression');
});

test('restraint panel creates, names, configures, activates and deactivates a tie state', () => {
    let mouse = { x: 0, y: 0 };
    let item;
    const sentPose = [];
    const { api, context, player } = session({
        MouseIn: (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h,
        prompt: () => 'Back hands',
        confirm: () => true,
        ServerSend: (type, payload) => sentPose.push({ type, payload }),
        CharacterRefresh: C => {
            if (!item || C !== player) return;
            const allow = new Set(item.Property.AllowActivePose || []);
            C.AllowedActivePoseMapping = allow.size ? {
                BodyUpper: ['BackBoxTie', 'BackElbowTouch'].filter(pose => allow.has(pose)),
                BodyLower: ['BaseLower', 'LegsClosed', 'Spread', 'Kneel', 'KneelingSpread'].filter(pose => allow.has(pose)),
                BodyFull: [],
            } : {};
        },
    });
    Object.defineProperty(player, 'ActivePose', { get() { return Object.values(this.ActivePoseMapping || {}); } });
    player.ActivePoseMapping = { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' };
    const liveItem = {
        Asset: { Name: '自定义贴图', Group: { Name: 'ItemTorso' } },
        Property: { Textures: [], RestraintStates: [], ActiveRestraintState: '', SetPose: [], AllowActivePose: [], Effect: [] },
    };
    player.Appearance = [
        liveItem,
        { Asset: { Group: { Name: 'Eyes' } }, Property: { Expression: null } },
        { Asset: { Group: { Name: 'Eyes2' } }, Property: { Expression: null } },
        { Asset: { Group: { Name: 'Mouth' } }, Property: { Expression: null } },
    ];
    // 模拟 BC 重建 Appearance 后 DialogFocusItem 指向旧对象的情况
    item = {
        Asset: { Name: '自定义贴图', Group: { Name: 'ItemTorso' } },
        Property: { Textures: [], RestraintStates: [], ActiveRestraintState: '', SetPose: [], AllowActivePose: [], Effect: [] },
    };
    context.DialogFocusItem = item;
    const click = (x, y) => {
        mouse = { x, y };
        if (api.shared.state.currentView === 'restraintEdit') api.restraintPanel.handleRestraintEditorClick(item);
        else if (api.shared.state.currentView === 'restraintList') api.restraintPanel.handleRestraintListClick(item);
        else assert.fail(`unexpected view ${api.shared.state.currentView}`);
    };

    api.shared.state.currentView = 'restraintList';
    click(1180, 860); // 新建方案
    assert.equal(api.shared.state.currentView, 'restraintEdit');
    assert.equal(api.shared.state.restraintDraft.name, '', 'new states are auto-named on save unless renamed');
    assert.equal(api.shared.state.restraintDraftAutoName, true);

    click(1410, 448); // 点击名称
    assert.equal(api.shared.state.restraintDraft.name, 'Back hands');

    click(1597, 504); // 手臂 BackBoxTie 允许
    click(1177, 548); // 腿部 BaseLower 允许
    click(1397, 618); // 失明：中
    click(1422, 654); // 眼睛：闭眼
    click(1478, 692); // 混淆：重
    click(1548, 728); // 口部：伸舌
    click(1200, 766); // 拘束效果：手部禁止
    click(1395, 766); // 拘束效果：禁止换装
    click(1588, 766); // 拘束效果：禁止出房间
    click(1781, 766); // 拘束效果：缓慢离开
    click(1200, 766); // 再次点击取消
    click(1200, 766); // 重新选中（保存时按固定顺序整理）

    click(1370, 885); // 保存
    assert.equal(api.shared.state.currentView, 'restraintList');
    assert.equal(item.Property.RestraintStates.length, 1);
    const saved = item.Property.RestraintStates[0];
    assert.equal(saved.name, 'Back hands');
    assert.equal('setPose' in saved, false);
    assert.equal(saved.allowPose.includes('BaseLower'), true);
    assert.equal(saved.allowPose.includes('BackBoxTie'), true);
    assert.equal(saved.blindLevel, 2);
    assert.equal(saved.eyeExpression, 'Closed');
    assert.equal(saved.gagLevel, 3);
    assert.equal(saved.mouthExpression, 'Tongue');
    assert.deepEqual(JSON.parse(JSON.stringify(saved.effects)), ['Block', 'BlockWardrobe', 'Freeze', 'Slow']);
    assert.equal(item.Property.ActiveRestraintState, '');
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.Effect)), []);

    click(1087, 472); // 启用第一行
    assert.equal(item.Property, liveItem.Property, 'stale focus shares the live equipped item property');
    assert.equal(liveItem.Property.ActiveRestraintState, saved.id);
    assert.deepEqual(JSON.parse(JSON.stringify(liveItem.Property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(liveItem.Property.Effect)),
        ['BlindNormal', 'GagHeavy', 'Block', 'BlockWardrobe', 'Freeze', 'Slow']);
    assert.equal(liveItem.Property.AllowActivePose.includes('BaseLower'), true);
    assert.deepEqual(JSON.parse(JSON.stringify(player.ActivePoseMapping)), { BodyUpper: 'BackBoxTie', BodyLower: 'BaseLower' });
    assert.equal(player.Appearance[1].Property.Expression, null);
    assert.equal(player.Appearance[2].Property.Expression, null);
    assert.equal(player.Appearance[3].Property.Expression, 'Ahegao');
    const poseUpdates = sentPose.filter(entry => entry.type === 'ChatRoomCharacterPoseUpdate');
    assert.deepEqual(JSON.parse(JSON.stringify(poseUpdates)), [{
        type: 'ChatRoomCharacterPoseUpdate',
        payload: { Pose: ['BackBoxTie', 'BaseLower'] },
    }]);
    const emoteBroadcasts = () => sentPose
        .filter(entry => entry.type === 'ChatRoomChat' && entry.payload?.Type === 'Emote')
        .map(entry => entry.payload.Content);
    assert.equal(emoteBroadcasts().length, 1);
    assert.match(emoteBroadcasts()[0], /Back hands/);

    click(1087, 472); // 再次点击停用
    assert.equal(item.Property.ActiveRestraintState, '');
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.SetPose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.AllowActivePose)), []);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.Effect)), []);
    assert.equal(player.Appearance[1].Property.Expression, null);
    assert.equal(player.Appearance[2].Property.Expression, null);
    assert.equal(player.Appearance[3].Property.Expression, null);
    assert.equal(emoteBroadcasts().length, 2, 'disabling also broadcasts a room emote');
    assert.match(emoteBroadcasts()[1], /pose restriction/i);

    // 新建方案不手动改名时，保存会按允许姿势自动起名（不再是「Tie 1」）
    click(1180, 860); // 新建方案
    click(1597, 504); // 手臂：Box Tie
    click(1420, 548); // 腿部：Kneel
    click(1370, 885); // 保存
    assert.equal(item.Property.RestraintStates.length, 2);
    const autoNamed = item.Property.RestraintStates[1];
    assert.equal(autoNamed.name, 'Box Tie · Kneel');

    // 再次编辑自动命名的方案，改动姿势后保存会按新内容更新名称
    click(1780, 513); // 编辑第二行
    assert.equal(api.shared.state.currentView, 'restraintEdit');
    assert.equal(api.shared.state.restraintDraftAutoName, true);
    click(1177, 548); // 腿部：Standing
    click(1370, 885); // 保存
    assert.equal(item.Property.RestraintStates[1].name, 'Box Tie · Standing/Kneel');

    // 只设拘束效果不选姿势时，自动命名包含效果名称
    click(1180, 860); // 新建方案
    click(1200, 766); // 拘束效果：手部禁止
    click(1781, 766); // 拘束效果：缓慢离开
    click(1370, 885); // 保存
    assert.equal(item.Property.RestraintStates[2].name, 'Block Hands · Slow Leave');
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.RestraintStates[2].effects)), ['Block', 'Slow']);
});

function createEventWindow() {
    const dispatched = [];
    const win = {
        dispatchEvent(evt) {
            dispatched.push({ type: evt.type, detail: JSON.parse(JSON.stringify(evt.detail)) });
            return true;
        },
    };
    class FakeCustomEvent {
        constructor(type, init = {}) {
            this.type = type;
            this.detail = init.detail;
        }
    }
    return { win, CustomEvent: FakeCustomEvent, dispatched };
}

test('playScript extended snowflake UUIDs are unique, numeric strings, and resilient to clock rollback', () => {
    const { api, context } = session();
    const bridge = api.playScriptBridge;
    bridge._resetSnowflakeStateForTest();

    const origNow = Date.now;
    try {
        let now = 1766742362123;
        context.Date = Object.assign(Date, { now: () => now });
        Date.now = () => now;

        const seen = new Set();
        for (let i = 0; i < 50; i++) {
            const id = bridge.generatePlayScriptEventId(10002);
            assert.equal(typeof id, 'string');
            assert.match(id, /^\d+$/);
            assert.ok(id.length >= 16 && id.length <= 31, `unexpected length: ${id.length}`);
            assert.equal(seen.has(id), false, `collision at ${i}`);
            seen.add(id);
        }

        // 不同 MemberNumber 在同一毫秒下也绝对不撞
        const idA = bridge.generatePlayScriptEventId(10001);
        const idB = bridge.generatePlayScriptEventId(10002);
        assert.notEqual(idA, idB);

        // 时钟回拨仍保持递增不撞
        now = 1766742000000;
        const idRollback = bridge.generatePlayScriptEventId(10002);
        assert.equal(seen.has(idRollback), false);
        assert.ok(BigInt(idRollback) > BigInt(idB) || idRollback !== idB);

        // 离线/无 UID 回退 0 可正常生成
        const idOffline = bridge.generatePlayScriptEventId(0);
        assert.match(idOffline, /^\d+$/);
        assert.ok(idOffline.length <= 64);
    } finally {
        Date.now = origNow;
    }
});

test('playScript version detection is dynamic (>=1) and setup event never triggers playback', () => {
    const { win, CustomEvent, dispatched } = createEventWindow();
    const { api, context } = session({ window: win, CustomEvent });
    const bridge = api.playScriptBridge;

    assert.equal(bridge.isPlayScriptEventSupported(), false);
    context.PlayScript = { scaEventVersion: 0 };
    assert.equal(bridge.isPlayScriptEventSupported(), false);
    context.PlayScript = { scaEventVersion: 'bad' };
    assert.equal(bridge.isPlayScriptEventSupported(), false);
    assert.equal(bridge.emitPlayScriptSetup('123456', 'Slot 1 · Hide').why, 'unavailable');

    context.PlayScript = { scaEventVersion: 1 };
    assert.equal(bridge.isPlayScriptEventSupported(), true);
    const res1 = bridge.emitPlayScriptSetup('827416093582190593', 'Slot 1 · Hide');
    assert.equal(res1.ok, true);

    context.PlayScript = { scaEventVersion: 2 };
    assert.equal(bridge.isPlayScriptEventSupported(), true);
    const res2 = bridge.emitPlayScriptSetup('999', 'Slot 2 · Show');
    assert.equal(res2.ok, true);

    // label 最多 80 字符；uuid 支持最长 256 字符并拒绝控制字符
    const longLabel = 'L'.repeat(100);
    const longUuid = '7'.repeat(256);
    assert.equal(bridge.emitPlayScriptSetup(longUuid, longLabel).ok, true);
    assert.equal(bridge.emitPlayScriptSetup('bad\u0000id', 'Control char').why, 'invalid-uuid');
    assert.equal(bridge.emitPlayScriptSetup('bad\nid', 'Newline char').why, 'invalid-uuid');
    assert.equal(bridge.emitPlayScriptSetup('bad\u007fid', 'DEL char').why, 'invalid-uuid');

    assert.deepEqual(dispatched, [
        { type: 'SCA:PlayScript:setup', detail: { v: 1, uuid: '827416093582190593', label: 'Slot 1 · Hide' } },
        { type: 'SCA:PlayScript:setup', detail: { v: 1, uuid: '999', label: 'Slot 2 · Show' } },
        { type: 'SCA:PlayScript:setup', detail: { v: 1, uuid: longUuid, label: 'L'.repeat(80) } },
    ]);
});

test('playScript triggers layer visibility and restraint transitions locally with MuteBroadcast support', () => {
    let mouse = { x: 0, y: 0 };
    const sent = [];
    const { win, CustomEvent, dispatched } = createEventWindow();
    const { api, context, player } = session({
        window: win,
        CustomEvent,
        MouseIn: (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h,
        confirm: () => true,
        ServerSend: (type, payload) => sent.push({ type, payload }),
        ServerPlayerIsInChatRoom: () => true,
        PlayScript: { scaEventVersion: 1 },
    });
    player.MemberNumber = 10002;
    player.Nickname = 'Wearer';
    player.ActivePose = [];
    player.ActivePoseMapping = { BodyUpper: 'BaseUpper', BodyLower: 'BaseLower' };
    player.GetBlindLevel = () => 3; // 自己操作自己即使全盲也不匿名

    const liveItem = {
        Asset: { Name: '自定义贴图', Group: { Name: 'ItemArms' } },
        Craft: { Name: 'Starlight Cape', MemberNumber: 10009, MemberName: 'Alan' },
        Property: {
            Textures: [{
                ...texture(),
                Visible: true,
                PlayScriptEvents: { show: '1001', hide: '1002' },
            }],
            RestraintStates: [
                { id: 'r1', name: 'Tie A', allowPose: [], blindLevel: 0, eyeExpression: '', gagLevel: 0, mouthExpression: '', eventId: '2001' },
                { id: 'r2', name: 'Tie B', allowPose: [], blindLevel: 0, eyeExpression: '', gagLevel: 0, mouthExpression: '', eventId: '2002' },
            ],
            ActiveRestraintState: '',
            RestraintDisableEventId: '2099',
            MuteBroadcast: false,
            SetPose: [],
            AllowActivePose: [],
            Effect: [],
        },
    };
    player.Appearance = [liveItem];
    context.DialogFocusItem = liveItem;

    // 图层隐藏 -> 显示 -> 隐藏
    api.list.handleSlotAction(liveItem, {}, 'visible', 0);
    api.list.handleSlotAction(liveItem, {}, 'visible', 0);
    api.list.handleSlotAction(liveItem, {}, 'visible', 0);
    assert.deepEqual(dispatched.map(e => e.detail.uuid), ['1002', '1001', '1002']);
    assert.deepEqual(dispatched[0], {
        type: 'SCA:PlayScript:trigger',
        detail: {
            v: 1,
            uuid: '1002',
            targetUid: 10002,
            actorUid: 10002,
            group: 'ItemArms',
            itemName: 'Starlight Cape',
            craftAuthorName: 'Alan',
        },
    });

    // 开启道具禁声（本身不发编辑信标）
    const emotesBefore = sent.filter(e => e.type === 'ChatRoomChat').length;
    mouse = { x: 1050, y: 105 };
    api.list.handleTextureListClick(liveItem, {});
    assert.equal(liveItem.Property.MuteBroadcast, true);
    assert.equal(sent.filter(e => e.type === 'ChatRoomChat').length, emotesBefore);

    // 禁声下操作捆法：无 Emote 播报，但 trigger 照常派发
    api.shared.state.currentView = 'restraintList';
    const click = (x, y) => {
        mouse = { x, y };
        api.restraintPanel.handleRestraintListClick(liveItem);
    };
    click(1087, 472); // 启用 r1
    click(1087, 513); // 切换 r2
    click(1087, 513); // 停用全部
    assert.deepEqual(dispatched.slice(3).map(e => e.detail.uuid), ['2001', '2002', '2099']);
    assert.equal(sent.filter(e => e.type === 'ChatRoomChat' && e.payload?.Type === 'Emote').length, 0,
        'MuteBroadcast must suppress restraint Emote broadcasts');

    // 删除当前启用方案触发 disableEventId
    click(1087, 472); // 启用 r1
    click(1880, 472); // 删除 r1
    assert.equal(dispatched.at(-1).detail.uuid, '2099');
    assert.equal(liveItem.Property.RestraintStates.length, 1);

    // 关掉禁声后恢复 Emote 播报
    api.shared.state.currentView = 'list';
    liveItem.Property.MuteBroadcast = false;
    api.shared.state.currentView = 'restraintList';
    click(1087, 472); // 启用剩余的 r2
    assert.equal(sent.filter(e => e.type === 'ChatRoomChat' && e.payload?.Type === 'Emote').length, 1);
});

test('playScript remote ChatRoomSyncItem deduplicates self echoes and uses pre-sync ChatRoomHideIdentity', () => {
    const hooks = {};
    const { win, CustomEvent, dispatched } = createEventWindow();
    let hideIdentity = false;
    let blindLevel = 0;
    const hideCalls = [];
    const { api, context, player } = session({
        window: win,
        CustomEvent,
        PlayScript: { scaEventVersion: 1 },
        ChatRoomHideIdentity: actor => {
            hideCalls.push(actor);
            return hideIdentity;
        },
    });
    player.MemberNumber = 10002;
    player.GetBlindLevel = () => blindLevel;
    const other = { MemberNumber: 10001, Nickname: 'Actor', IsPlayer: () => false };

    const makeItem = (visible, active, craft = 'Starlight Cape') => ({
        Asset: { Name: '自定义贴图', Group: { Name: 'ItemArms' } },
        Craft: { Name: craft, MemberNumber: 10009, MemberName: 'Alan' },
        Property: {
            Textures: [{ ...texture(), Visible: visible, PlayScriptEvents: { show: '1001', hide: '1002' } }],
            RestraintStates: [
                { id: 'r1', name: 'Tie', allowPose: [], blindLevel: 0, eyeExpression: '', gagLevel: 0, mouthExpression: '', eventId: '2001' },
            ],
            ActiveRestraintState: active,
            RestraintDisableEventId: '2099',
            SetPose: [], AllowActivePose: [], Effect: [],
        },
    });
    player.Appearance = [makeItem(true, '')];
    context.ChatRoomCharacter = [player, other];
    api.playScriptBridge.setupPlayScriptBridgeHooks({
        hookFunction: (name, priority, handler) => { hooks[name] = { priority, handler }; },
    });
    const sync = (source, next) => hooks.ChatRoomSyncItem.handler(
        [{ Source: source, Item: { Target: 10002, Group: 'ItemArms' } }],
        next,
    );

    // 1) 操作前可见（hideIdentity=false），操作本身致盲（操作后 hideIdentity=true）-> 沿用操作前结果，保留 actorUid
    hideIdentity = false;
    sync(10001, () => { hideIdentity = true; blindLevel = 3; player.Appearance = [makeItem(false, '')]; });
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].detail.actorUid, 10001);
    assert.equal(dispatched[0].detail.targetUid, 10002);
    assert.equal(dispatched[0].detail.group, 'ItemArms');
    assert.equal(dispatched[0].detail.uuid, '1002');
    assert.equal(hideCalls[0], other, 'ChatRoomHideIdentity must receive the room actor object');

    // 2) 穿戴者自己操作的回显：即使 hideIdentity=true 也跳过不重复触发
    hideIdentity = true;
    sync(10002, () => { player.Appearance = [makeItem(true, '')]; });
    assert.equal(dispatched.length, 1);

    // 3) 操作前匿名（hideIdentity=true），操作解除遮眼（操作后 hideIdentity=false）-> 沿用操作前结果，彻底省略 actorUid
    hideIdentity = true;
    blindLevel = 3;
    sync(10001, () => { hideIdentity = false; blindLevel = 0; player.Appearance = [makeItem(true, 'r1')]; });
    assert.equal(dispatched.length, 2);
    assert.equal(dispatched[1].detail.uuid, '2001');
    assert.equal('actorUid' in dispatched[1].detail, false, 'pre-sync hidden identity must omit actorUid');

    // 4) 操作者不在房间中（无法确认身份）-> 即使可见也彻底省略 actorUid
    hideIdentity = false;
    sync(10088, () => { player.Appearance = [makeItem(true, '')]; });
    assert.equal(dispatched.length, 3);
    assert.equal(dispatched[2].detail.uuid, '2099');
    assert.equal('actorUid' in dispatched[2].detail, false, 'unknown actor must omit actorUid');

    // 5) 缺少 ChatRoomHideIdentity 时回退到操作前 GetBlindLevel() >= 3
    delete context.ChatRoomHideIdentity;
    blindLevel = 3;
    sync(10001, () => { blindLevel = 0; player.Appearance = [makeItem(false, '')]; });
    assert.equal(dispatched.length, 4);
    assert.equal(dispatched[3].detail.uuid, '1002');
    assert.equal('actorUid' in dispatched[3].detail, false, 'fallback must use pre-sync blind level');
    blindLevel = 0;
    sync(10001, () => { blindLevel = 3; player.Appearance = [makeItem(true, '')]; });
    assert.equal(dispatched.length, 5);
    assert.equal(dispatched[4].detail.uuid, '1001');
    assert.equal(dispatched[4].detail.actorUid, 10001, 'fallback must keep actorUid when visible pre-sync');

    // 6) 换件（指纹变化）与穿脱不触发
    player.Appearance = [makeItem(true, '', 'Craft A')];
    sync(10001, () => { player.Appearance = [makeItem(false, 'r1', 'Craft B')]; });
    assert.equal(dispatched.length, 5);
    player.Appearance = [];
    sync(10001, () => { player.Appearance = [makeItem(false, 'r1')]; });
    assert.equal(dispatched.length, 5);
});

test('playScript fields survive PropertyData validation, Crafting whitelist, and v8 import/export without firing trigger', async () => {
    let exported = '';
    const { win, CustomEvent, dispatched } = createEventWindow();
    const { api, context, player } = session({
        window: win,
        CustomEvent,
        PlayScript: { scaEventVersion: 1 },
        navigator: {
            clipboard: {
                writeText: async value => { exported = value; },
                readText: async () => exported,
            },
        },
        PropertyData: {},
        PropertyDataEntry: class {
            constructor(name, defaults, opts) {
                this.name = name;
                this.validate = opts.validate;
            }
            validateBoolean(val) {
                return { status: typeof val === 'boolean' ? 'ok' : 'error', value: Boolean(val) };
            }
        },
    });
    api.propertyCompat.registerScaPropertyData();
    const assetData = { asset: { Name: '自定义贴图' } };
    assert.equal(context.PropertyData.MuteBroadcast.validate(true, assetData, false).value, true);
    assert.equal(context.PropertyData.RestraintDisableEventId.validate(' 9009 ', assetData, '').value, '9009');
    assert.equal(context.PropertyData.RestraintDisableEventId.validate(123, assetData, '').status, 'error');
    const longEventId = '8'.repeat(256);
    assert.equal(context.PropertyData.RestraintDisableEventId.validate(longEventId, assetData, '').value, longEventId);
    assert.equal(context.PropertyData.RestraintDisableEventId.validate('90\u000009', assetData, '').value, '');
    assert.equal(api.restraintRules.sanitizeRestraintState({ id: 'r1', eventId: longEventId }).eventId, longEventId);
    assert.equal(api.restraintRules.sanitizeRestraintState({ id: 'r1', eventId: '20\u001f01' }).eventId, '');
    assert.deepEqual(
        JSON.parse(JSON.stringify(api.validation.sanitizePlayScriptEvents({ show: longEventId, hide: 'bad\nid' }))),
        { show: longEventId },
    );

    const source = item([{
        ...texture(),
        PlayScriptEvents: { show: '1001', hide: '1002' },
    }]);
    source.Property.MuteBroadcast = true;
    source.Property.RestraintDisableEventId = '9009';
    source.Property.RestraintStates = [{ id: 'r1', name: 'Bound', allowPose: [], eventId: '2001' }];
    source.Property.ActiveRestraintState = 'r1';
    player.Appearance = [source];
    context.DialogFocusItem = source;

    // 导出 -> 覆盖导入
    api.importer.exportConfig(source);
    await new Promise(resolve => setImmediate(resolve));
    const parsed = JSON.parse(exported);
    assert.equal(parsed.muteBroadcast, true);
    assert.equal(parsed.restraintDisableEventId, '9009');
    assert.deepEqual(parsed.textures[0].PlayScriptEvents, { show: '1001', hide: '1002' });
    assert.equal(parsed.restraintStates[0].eventId, '2001');

    const target = item([]);
    player.Appearance = [target];
    context.DialogFocusItem = target;
    await api.importer.importConfig(target, 'overwrite');
    assert.equal(target.Property.MuteBroadcast, true);
    assert.equal(target.Property.RestraintDisableEventId, '9009');
    assert.deepEqual(JSON.parse(JSON.stringify(target.Property.Textures[0].PlayScriptEvents)), { show: '1001', hide: '1002' });
    assert.equal(target.Property.RestraintStates[0].eventId, '2001');
    assert.equal(dispatched.length, 0, 'importConfig must never emit SCA:PlayScript:trigger');

    // 追加导入：未开启禁声时带入导入配置的 muteBroadcast: true；不覆盖已有停用事件 UUID
    target.Property.MuteBroadcast = false;
    target.Property.RestraintDisableEventId = '7777';
    target.Property.Textures = [null, { ...texture() }];
    await api.importer.importConfig(target, 'append');
    assert.equal(target.Property.MuteBroadcast, true);
    assert.equal(target.Property.RestraintDisableEventId, '7777');
    assert.deepEqual(JSON.parse(JSON.stringify(target.Property.Textures[0].PlayScriptEvents)), { show: '1001', hide: '1002' });

    // 已开启禁声时追加导入 muteBroadcast: false 不会被关闭
    const origExported = exported;
    exported = JSON.stringify({ ...parsed, muteBroadcast: false });
    await api.importer.importConfig(target, 'append');
    assert.equal(target.Property.MuteBroadcast, true);
    exported = origExported;

    // Crafting 回写包含新字段
    context.CraftingSelectedItem = { ItemProperty: {} };
    api.serverSync.overlayCraftingProperties(target);
    assert.equal(context.CraftingSelectedItem.ItemProperty.MuteBroadcast, true);
    assert.equal(context.CraftingSelectedItem.ItemProperty.RestraintDisableEventId, '7777');
});

test('playScript decentralized UI persists new UUIDs silently and respects read-only mode without PS', async () => {
    let mouse = { x: 0, y: 0 };
    let copied = '';
    const { win, CustomEvent, dispatched } = createEventWindow();
    const { api, context, player, calls } = session({
        window: win,
        CustomEvent,
        MouseIn: (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h,
        confirm: () => true,
        navigator: { clipboard: { writeText: async text => { copied = text; } } },
        PlayScript: { scaEventVersion: 1 },
    });

    const liveItem = item([{ ...texture(), Alias: 'Veil', PlayScriptEvents: {} }]);
    player.Appearance = [liveItem];
    context.DialogFocusItem = liveItem;

    // 1) 图层编辑页 -> 剧本事件子页
    api.shared.state.currentEditTexture = 0;
    api.shared.state.tempTextureData = JSON.parse(JSON.stringify(liveItem.Property.Textures[0]));
    api.shared.state.originalEditTexture = JSON.parse(JSON.stringify(liveItem.Property.Textures[0]));

    mouse = { x: 1200, y: 320 }; // 剧本事件按钮 (1050,295,300,50)
    api.editor.handleTextureEditClick(liveItem, 0, {});
    assert.equal(api.shared.state.playScriptEventsEditing, true);

    // 点「生成剧本」(显示图层时: y=455+82=537, x=1070..1250)
    mouse = { x: 1120, y: 550 };
    api.editor.handleTextureEditClick(liveItem, 0, {});
    const generated = liveItem.Property.Textures[0].PlayScriptEvents.show;
    assert.match(generated, /^\d+$/);
    assert.equal(dispatched.length, 1);
    assert.equal(dispatched[0].type, 'SCA:PlayScript:setup');
    assert.equal(dispatched[0].detail.uuid, generated);
    assert.equal(calls.includes('item'), true, 'should silently sync immediately');

    // 复制 UUID
    mouse = { x: 1320, y: 550 };
    api.editor.handleTextureEditClick(liveItem, 0, {});
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(copied, generated);

    // 取消编辑图层后 UUID 仍保留（防丢）
    api.list.returnToListFromSubview();
    assert.equal(api.shared.state.playScriptEventsEditing, false);
    assert.equal(liveItem.Property.Textures[0].PlayScriptEvents.show, generated);

    // 无 PS 时只读查看/复制，点击生成/编辑不派发
    delete context.PlayScript;
    api.shared.state.currentEditTexture = 0;
    api.shared.state.tempTextureData = JSON.parse(JSON.stringify(liveItem.Property.Textures[0]));
    api.shared.state.playScriptEventsEditing = true;
    mouse = { x: 1120, y: 550 };
    api.editor.handleTextureEditClick(liveItem, 0, {});
    assert.equal(dispatched.length, 1, 'no setup event without PlayScript');

    // 清除 UUID
    mouse = { x: 1500, y: 550 };
    api.editor.handleTextureEditClick(liveItem, 0, {});
    assert.equal(liveItem.Property.Textures[0].PlayScriptEvents.show, undefined);

    // 2) 新建尚未保存的捆法点「生成剧本」自动持久化防丢
    context.PlayScript = { scaEventVersion: 1 };
    api.shared.state.currentEditTexture = -1;
    api.shared.state.playScriptEventsEditing = false;
    api.shared.state.currentView = 'restraintList';
    mouse = { x: 1180, y: 860 }; // 新建方案
    api.restraintPanel.handleRestraintListClick(liveItem);
    assert.equal(api.shared.state.currentView, 'restraintEdit');
    assert.equal(api.shared.state.restraintEditIndex, -1);

    mouse = { x: 1600, y: 820 }; // 捆法编辑页「生成剧本」
    api.restraintPanel.handleRestraintEditorClick(liveItem);
    assert.equal(liveItem.Property.RestraintStates.length, 1, 'new draft persisted before setup');
    assert.equal(api.shared.state.restraintEditIndex, 0);
    const restraintUuid = liveItem.Property.RestraintStates[0].eventId;
    assert.match(restraintUuid, /^\d+$/);
    assert.equal(dispatched.length, 2);
    assert.equal(dispatched[1].type, 'SCA:PlayScript:setup');
    assert.equal(dispatched[1].detail.uuid, restraintUuid);
});

test('restraint switchable poses follow BC intersections and ignore the edited item', () => {
    const { api } = session();
    const rules = api.restraintRules;
    const all = Object.values(api.constants.POSE_CATEGORIES).flatMap(category => category.poses).sort();
    const sorted = value => [...value].sort();

    assert.deepEqual(sorted(rules.getSwitchableRestraintPoses(null)), all, 'no target means every pose is selectable');
    const edited = { Asset: { Name: '自定义贴图' }, Property: { AllowActivePose: ['BackBoxTie'] } };
    const onlyEdited = { Appearance: [edited] };
    assert.equal(rules.getSwitchableRestraintPoses(onlyEdited).has('BaseUpper'), false);
    assert.equal(rules.getSwitchableRestraintPoses(onlyEdited).has('BaseLower'), true);
    assert.deepEqual(sorted(rules.getSwitchableRestraintPoses(onlyEdited, edited)), all, 'edited item restriction is ignored');

    const rope = { Property: { AllowActivePose: ['BackBoxTie', 'BaseLower', 'Kneel', 'Hogtied'] } };
    const glove = { Property: { AllowActivePose: ['BackBoxTie', 'BaseLower', 'KneelingSpread', 'Hogtied'] } };
    assert.deepEqual(sorted(rules.getSwitchableRestraintPoses({ Appearance: [rope, glove] })),
        ['BackBoxTie', 'BaseLower', 'Hogtied'], 'intersection per category, including BodyFull');

    const emptyOverride = { Asset: { AllowActivePose: ['BaseUpper'] }, Property: { AllowActivePose: [] } };
    assert.deepEqual(sorted(rules.getSwitchableRestraintPoses({ Appearance: [emptyOverride] })), all,
        'an empty Property.AllowActivePose takes precedence over Asset.AllowActivePose like BC');
    const assetFallback = { Asset: { AllowActivePose: ['Kneel'] }, Property: {} };
    const fallback = rules.getSwitchableRestraintPoses({ Appearance: [assetFallback] });
    assert.equal(fallback.has('Kneel'), true);
    assert.equal(fallback.has('Spread'), false);
    assert.equal(fallback.has('Hogtied'), false, 'upper/lower restriction excludes BodyFull');
});

test('restraint editor only toggles poses switchable by the target and preserves imported limits', () => {
    let mouse = { x: 0, y: 0 };
    const { api, context, player } = session({
        MouseIn: (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h,
        CharacterRefresh: () => {},
        ServerSend: () => {},
    });
    const item = {
        Asset: { Name: '自定义贴图', Group: { Name: 'ItemTorso' } },
        Property: {
            Textures: [],
            RestraintStates: [{
                id: 's1', name: 'Imported', allowPose: ['Hogtied'],
                blindLevel: 0, eyeExpression: '', gagLevel: 0, mouthExpression: '',
            }],
            ActiveRestraintState: '', SetPose: [], AllowActivePose: [], Effect: [],
        },
    };
    const rope = {
        Asset: { Name: 'Rope', Group: { Name: 'ItemArms' } },
        Property: { AllowActivePose: ['BackBoxTie', 'BaseLower', 'Kneel'] },
    };
    player.Appearance = [item, rope];
    context.DialogFocusItem = item;
    const click = (x, y) => {
        mouse = { x, y };
        if (api.shared.state.currentView === 'restraintEdit') api.restraintPanel.handleRestraintEditorClick(item);
        else if (api.shared.state.currentView === 'restraintList') api.restraintPanel.handleRestraintListClick(item);
        else assert.fail(`unexpected view ${api.shared.state.currentView}`);
    };

    api.shared.state.currentView = 'restraintList';
    click(1200, 472); // 编辑已导入方案
    assert.equal(api.shared.state.currentView, 'restraintEdit');
    assert.deepEqual(JSON.parse(JSON.stringify(api.shared.state.restraintDraft.allowPose)), ['Hogtied']);
    click(1370, 885); // 不改任何内容直接保存
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.RestraintStates[0].allowPose)), ['Hogtied'],
        'opening and saving does not filter pre-existing imported restrictions');

    click(1200, 472); // 再次进入编辑
    click(1177, 576); // 取消已选但当前不可切换的 Hogtied
    assert.equal(api.shared.state.restraintDraft.allowPose.includes('Hogtied'), false);
    click(1177, 504); // BaseUpper：目标被绳子限制，不允许选择
    assert.equal(api.shared.state.restraintDraft.allowPose.includes('BaseUpper'), false);
    assert.equal(api.shared.state.statusMessage?.text, api.i18n.t('restraint.pose_unavailable'));
    click(1597, 504); // BackBoxTie：绳子允许
    click(1420, 548); // Kneel：绳子允许
    click(1700, 548); // Spread：绳子不允许
    assert.deepEqual(JSON.parse(JSON.stringify(api.shared.state.restraintDraft.allowPose)),
        ['BackBoxTie', 'Kneel']);
    click(1370, 885);
    assert.deepEqual(JSON.parse(JSON.stringify(item.Property.RestraintStates[0].allowPose)),
        ['BackBoxTie', 'Kneel']);
});

test('restraint editor buttons show native pose and expression icons with text fallback', () => {
    const fitted = [], icons = [], drawnTexts = [];
    let iconReady = false;
    const { api, context } = session({
        DrawButton() {},
        DrawText: text => drawnTexts.push(text),
        DrawTextFit: (...args) => fitted.push(args),
        DrawImageResize: (...args) => { icons.push(args); return iconReady; },
    });
    context.TranslationLanguage = 'CN';
    const shared = api.shared.state;
    shared.restraintEditIndex = -1;
    shared.restraintDraftAutoName = true;
    shared.restraintDraft = {
        id: 'r1', name: '', allowPose: ['BackBoxTie'],
        effects: ['Block', 'Slow'],
        blindLevel: 0, eyeExpression: 'Closed', gagLevel: 0, mouthExpression: 'Tongue',
    };

    api.restraintPanel.drawRestraintEditor();
    for (const icon of [
        'Icons/Poses/BackBoxTie.png',
        'Icons/Poses/Kneel.png',
        'Icons/Expressions/Eyes/Default.png',
        'Icons/Expressions/Eyes/Closed.png',
        'Icons/Expressions/Mouth/Open.png',
        'Icons/Expressions/Mouth/Default.png',
        'Icons/Expressions/Mouth/Ahegao.png',
    ]) {
        assert.ok(icons.some(args => args[0] === icon), `missing icon ${icon}`);
    }

    const poseLabel = api.i18n.L(api.constants.POSE_LABELS.BackBoxTie.cn, api.constants.POSE_LABELS.BackBoxTie.en);
    const textWithoutIcon = fitted.find(args => args[0] === poseLabel);
    assert.ok(textWithoutIcon, 'pose label stays visible without its icon');
    const closedLabel = api.i18n.t('restraint.eye_closed');
    assert.ok(fitted.some(args => args[0] === closedLabel), 'eye option label stays visible without its icon');
    const effectLabelCall = fitted.find(args => args[0] === api.i18n.t('restraint.effects'));
    assert.ok(effectLabelCall, 'restraint effect row label is drawn');
    assert.ok(effectLabelCall[3] <= 100, 'effect row label stays inside its column and clear of the first button');
    for (const key of ['restraint.effect_block', 'restraint.effect_block_wardrobe', 'restraint.effect_freeze', 'restraint.effect_slow']) {
        assert.ok(fitted.some(args => args[0] === api.i18n.t(key)), `missing restraint editor label ${key}`);
    }
    for (const key of [
        'restraint.effect_block_hint', 'restraint.effect_block_wardrobe_hint',
        'restraint.effect_freeze_hint', 'restraint.effect_slow_hint',
    ]) {
        const hint = api.catalog.messages.CN[key];
        assert.ok(hint.length <= 14, `CN tooltip stays concise enough to render at full size: ${key}`);
        assert.ok(!/BC|Block|Wardrobe|Freeze|Slow|Heavy|Light/.test(hint), `CN tooltip is user-facing: ${key}`);
    }

    iconReady = true;
    fitted.length = 0;
    icons.length = 0;
    api.restraintPanel.drawRestraintEditor();
    assert.ok(icons.some(args => args[0] === 'Icons/Poses/BackBoxTie.png' && args[3] === 22 && args[4] === 22));
    const textWithIcon = fitted.find(args => args[0] === poseLabel);
    assert.ok(textWithIcon);
    assert.ok(textWithIcon[3] < textWithoutIcon[3], 'icon reserves horizontal space for itself');
});

test('all tutorial pages render the current locale, including after a language switch', () => {
    const drawn = [];
    const { api, context } = session({DrawText: text => drawn.push(text), DrawButton() {}});
    for (const language of api.i18n.SUPPORTED_LANGUAGES) {
        context.TranslationLanguage = language;
        api.tutorialPages.TUTORIAL_PAGES.forEach((page, index) => {
            drawn.length = 0;
            api.shared.state.tutorialPage = index;
            api.tutorial.drawTutorial();
            assert.equal(drawn[0], api.catalog.messages[language][page.title]);
            for (const line of page.lines) if (line.key) {
                assert.ok(Object.hasOwn(api.catalog.messages[language], line.key), line.key);
                assert.ok(drawn.includes(api.catalog.messages[language][line.key]));
            }
        });
    }
});

test('R134 property validation keeps SCA custom fields but leaves registered fields to BC', () => {
    const { api } = session({
        ItemPropertiesValidate: () => ({}),
        PropertyData: { Hide: {} }
    });
    let hook;
    api.propertyCompat.setupPropertyValidationCompat({
        hookFunction: (name, priority, fn) => {
            assert.equal(name, 'ItemPropertiesValidate');
            assert.equal(priority, 0);
            hook = fn;
        }
    });

    const textures = [{ TextureURL: 'https://example.com/image.png', ScaleX: 100, ScaleY: 100 }];
    const restraintStates = [{ id: 's1', name: 'Hands', allowPose: ['BackBoxTie'], blindLevel: 2, gagLevel: 1 }];
    const playScriptMarker = { pkg: 'pkg-abcdef', v: 1, h: 'hash' };
    const input = {
        Textures: textures, HideOverrides: { Clothes: true }, Hide: ['Clothes'], LockedBy: 'MetalPadlock',
        RestraintStates: restraintStates, ActiveRestraintState: 's1', SetPose: [], AllowActivePose: ['BackBoxTie'],
        Effect: ['BlindNormal', 'GagLight'], PlayScript: playScriptMarker,
    };
    const nextOutput = { value: { Hide: ['Clothes'], LockedBy: 'MetalPadlock' }, status: 'ok', errorDescriptions: {} };
    const result = hook([input, { Name: api.constants.ASSET_NAME }, undefined], () => nextOutput);

    assert.equal(result, nextOutput);
    assert.equal(result.value.Textures, textures);
    assert.deepEqual(result.value.HideOverrides, { Clothes: true });
    assert.equal(result.value.RestraintStates, restraintStates);
    assert.equal(result.value.ActiveRestraintState, 's1');
    assert.deepEqual(result.value.SetPose, []);
    assert.deepEqual(result.value.AllowActivePose, ['BackBoxTie']);
    assert.deepEqual(result.value.Effect, ['BlindNormal', 'GagLight']);
    assert.equal(result.value.PlayScript, playScriptMarker, 'PlayScript 标记在未注册时也会保留');

    const other = hook([input, { Name: 'OtherMod' }, undefined], () => ({ value: {} }));
    assert.deepEqual(other.value, {}, 'other assets keep BC validation output');

    const omitted = hook([input, { Name: api.constants.ASSET_NAME }, { omit: ['Textures'] }], () => ({ value: {} }));
    assert.equal(omitted.value.Textures, undefined);
    assert.deepEqual(omitted.value.HideOverrides, { Clothes: true });
});

class PropertyDataEntryStub {
    constructor(name, metaData, functions) {
        this.name = name;
        Object.assign(this, functions);
    }
    validateBoolean(value, defaults) {
        return typeof value === 'boolean'
            ? { status: 'ok', value }
            : { status: 'error', value: defaults, errorDescription: ['not boolean'] };
    }
    validateString(value, defaults) {
        return typeof value === 'string'
            ? { status: 'ok', value }
            : { status: 'error', value: defaults, errorDescription: ['not string'] };
    }
}

test('R1: registered property validators are scoped to SCA assets', () => {
    const { api, context } = session({
        PropertyData: {},
        PropertyDataEntry: PropertyDataEntryStub,
        // compare/isSubset 会调用 BC 的全局深比较；只在本用例里提供最小实现
        CommonDeepEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    });
    api.propertyCompat.registerScaPropertyData();
    const data = context.PropertyData;
    const own = { asset: { Name: api.constants.ASSET_NAME } };
    const tietie = { asset: { Name: api.tietieConstants.TIETIE_ASSET_NAME } };
    const foreign = { asset: { Name: 'OtherModItem' } };

    // 其他 mod 的同名字段：原样放行，不按 SCA 格式重建
    const foreignTextures = { front: 'a.png' };
    const passthrough = data.Textures.validate(foreignTextures, foreign);
    assert.equal(passthrough.status, 'ok');
    assert.equal(passthrough.value, foreignTextures);

    // SCA 自己的道具：仍然走数组校验
    const invalid = data.Textures.validate(foreignTextures, own);
    assert.equal(invalid.status, 'error');
    assert.equal(Array.isArray(invalid.value), true);
    assert.equal(invalid.value.length, 0);

    const valid = data.Textures.validate(
        [{ TextureURL: 'https://example.com/a.png', ScaleX: 100, ScaleY: 100 }],
        own,
    );
    assert.equal(valid.status, 'ok');
    assert.equal(valid.value.length, 1);
    assert.equal(valid.value[0].OffsetX, 1);
    assert.equal(valid.value[0].ScaleX, 100);

    // compare/isSubset：SCA 深比较；其他资产保持注册前的 === / 忽略语义
    assert.equal(data.Textures.compare([1], [1], own), true);
    assert.equal(data.Textures.compare([1], [1], foreign), false);
    assert.equal(data.Textures.isSubset([1], [2], foreign), true);

    // 布尔字段同样按资产收口
    assert.equal(data.HideHead.validate('yes', foreign, false).value, 'yes');
    const ownBoolean = data.HideHead.validate('yes', own, false);
    assert.equal(ownBoolean.status, 'error');
    assert.equal(ownBoolean.value, false);

    // SCTGroup 只对《自定义贴贴》资产生效
    assert.equal(data.SCTGroup.validate(42, foreign, '').value, 42);
    const ownSctGroup = data.SCTGroup.validate(42, tietie, '');
    assert.equal(ownSctGroup.status, 'error');
    assert.equal(ownSctGroup.value, '');

    // 动作限制字段按 SCA 资产收口，并清洗非法数据和姿势名
    assert.equal(data.RestraintStates.validate(['foreign'], foreign).value[0], 'foreign');
    const ownStates = data.RestraintStates.validate([
        {
            id: 's1', name: 'Tie', setPose: ['BackBoxTie', 'UnknownPose'], allowPose: ['BaseLower', 'Kneel'],
            blindLevel: 9, eyeExpression: 'Closed', gagLevel: 2, mouthExpression: 'Tongue',
        },
        null,
    ], own);
    assert.equal(ownStates.status, 'ok');
    assert.equal(ownStates.value.length, 1);
    assert.equal('setPose' in ownStates.value[0], false, 'legacy forced poses fold into allowPose');
    assert.ok(ownStates.value[0].allowPose.includes('BackBoxTie'));
    assert.ok(ownStates.value[0].allowPose.includes('Kneel'));
    assert.equal(ownStates.value[0].allowPose.includes('UnknownPose'), false);
    assert.equal(ownStates.value[0].blindLevel, 0);
    assert.equal(ownStates.value[0].eyeExpression, 'Closed');
    assert.equal(ownStates.value[0].gagLevel, 2);
    assert.equal(ownStates.value[0].mouthExpression, 'Tongue');
    assert.equal(data.RestraintStates.validate('bad', own).status, 'error');
    assert.equal(data.ActiveRestraintState.validate(7, own).status, 'error');
    assert.equal(data.ActiveRestraintState.validate(' s1 ', own).value, 's1');
    assert.deepEqual(JSON.parse(JSON.stringify(data.SetPose.validate(['Nope', 'Kneel'], own).value)), ['Kneel']);
    assert.deepEqual(JSON.parse(JSON.stringify(data.AllowActivePose.validate(['Nope', 'BaseLower'], own).value)), ['BaseLower']);
    assert.deepEqual(JSON.parse(JSON.stringify(data.Effect.validate(['Nope', 7], own).value)), ['Nope']);

    // DEFAULT_PROPS 的每个键都必须有校验器，避免布尔清单漏登记
    for (const name of Object.keys(api.constants.DEFAULT_PROPS)) {
        assert.ok(data[name], `missing PropertyData.${name}`);
    }

    // 重复注册不应覆盖已有条目
    const before = data.Textures;
    api.propertyCompat.registerScaPropertyData();
    assert.equal(data.Textures, before);
});

test('R2: property registration degrades instead of aborting startup', () => {
    // 1) PropertyData 不可扩展：只告警，不新增键，也不抛
    const frozen = session({ PropertyData: Object.freeze({}), PropertyDataEntry: PropertyDataEntryStub });
    assert.doesNotThrow(() => frozen.api.propertyCompat.registerScaPropertyData());
    assert.deepEqual(Object.keys(frozen.context.PropertyData), []);

    // 2) 单个字段构造失败：其他字段仍继续注册，函数不抛
    class PartiallyThrowingEntry extends PropertyDataEntryStub {
        constructor(name, metaData, functions) {
            if (name === 'Textures') throw new Error('PropertyDataEntry signature changed');
            super(name, metaData, functions);
        }
    }
    const partial = session({ PropertyData: {}, PropertyDataEntry: PartiallyThrowingEntry });
    assert.doesNotThrow(() => partial.api.propertyCompat.registerScaPropertyData());
    assert.equal(partial.context.PropertyData.Textures, undefined);
    assert.ok(partial.context.PropertyData.HideHead, 'other boolean properties still register');
    assert.ok(partial.context.PropertyData.SCTGroup, 'SCTGroup still registers');

    // 3) CommonDeepEqual 缺失：注册成功，compare/isSubset 退回 ===，不抛
    const noDeepEqual = session({ PropertyData: {}, PropertyDataEntry: PropertyDataEntryStub });
    assert.doesNotThrow(() => noDeepEqual.api.propertyCompat.registerScaPropertyData());
    const own = { asset: { Name: noDeepEqual.api.constants.ASSET_NAME } };
    assert.equal(noDeepEqual.context.PropertyData.Textures.compare([1], [1], own), false);
    assert.equal(noDeepEqual.context.PropertyData.Textures.isSubset([1], [1], own), false);
});

test('R4: receive-time texture validation preserves unknown fields', () => {
    const { api, context } = session({
        PropertyData: {},
        PropertyDataEntry: PropertyDataEntryStub,
    });
    api.propertyCompat.registerScaPropertyData();
    const own = { asset: { Name: api.constants.ASSET_NAME } };
    const raw = {
        TextureURL: 'https://example.com/a.png',
        Scale: 150,
        ScaleX: 100,
        FutureTopLevel: { mode: 'multiply' },
        PoseSettings: {
            Yoked: { enabled: true, OffsetX: 5, Scale: 200, FuturePoseField: 'keep' },
            Suspended: { enabled: true, OffsetX: 7, FuturePoseField: 'keep' },
            'bad key!': { enabled: true },
        },
        StateSettings: {
            Blink: { enabled: true, OffsetX: 3, FutureStateField: 'keep' },
            'Effect:Blind': { enabled: true, OffsetX: 4, FutureStateField: 'keep' },
            'Expression:a:b:c': { enabled: true },
        },
        ActionSettings: {
            'Yoked\u001fExpression:Eyes:Shy': { enabled: true, OffsetX: 9, FutureActionField: 'keep' },
            'bad action': { enabled: true },
        },
    };

    // 显式导入/导出仍然严格：未知字段不进入结果，旧段有序并入 ActionSettings
    const strict = api.validation.sanitizeTexture(raw);
    assert.equal(strict.FutureTopLevel, undefined);
    assert.equal(strict.PoseSettings, undefined);
    assert.equal(strict.StateSettings, undefined);
    assert.equal(strict.ActionSettings.Yoked.FuturePoseField, undefined);
    assert.equal(strict.ActionSettings.Blink.OffsetX, 3);
    assert.equal(strict.ActionSettings['Effect:Blind'], undefined);
    assert.equal(strict.ActionSettings['Yoked\u001fExpression:Eyes:Shy'].OffsetX, 9);
    assert.equal(strict.ActionSettings['Expression:a:b:c'], undefined);

    // 收道具/打开编辑框：已知字段清洗，未知字段保留（含旧段保留的未知动作键）
    const preserved = api.validation.sanitizeTexturePreservingUnknown(raw);
    assert.equal(preserved.FutureTopLevel.mode, 'multiply');
    assert.equal(preserved.Scale, undefined, 'legacy Scale is still migrated away');
    assert.equal(preserved.ScaleX, 100);
    assert.equal(preserved.PoseSettings, undefined);
    assert.equal(preserved.StateSettings, undefined);
    assert.equal(preserved.ActionSettings.Yoked.FuturePoseField, 'keep');
    assert.equal(preserved.ActionSettings.Yoked.OffsetX, 5);
    assert.equal(preserved.ActionSettings.Yoked.Scale, undefined);
    assert.equal(preserved.ActionSettings.Suspended.FuturePoseField, 'keep');
    assert.equal(preserved.ActionSettings.Blink.FutureStateField, 'keep');
    assert.equal(preserved.ActionSettings['Effect:Blind'].OffsetX, 4);
    assert.equal(preserved.ActionSettings['Yoked\u001fExpression:Eyes:Shy'].FutureActionField, 'keep');
    assert.equal(preserved.ActionSettings['bad key!'], undefined);
    assert.equal(preserved.ActionSettings['bad action'], undefined);

    // 注册后的 Textures 校验器走同一条保留路径
    const result = context.PropertyData.Textures.validate([raw], own);
    assert.equal(result.status, 'ok');
    assert.equal(result.value[0].FutureTopLevel.mode, 'multiply');
    assert.equal(result.value[0].PoseSettings, undefined);
    assert.equal(result.value[0].StateSettings, undefined);
    assert.equal(result.value[0].ActionSettings.Yoked.FuturePoseField, 'keep');
    assert.equal(result.value[0].ActionSettings['Effect:Blind'].OffsetX, 4);
    assert.equal(result.value[0].ActionSettings['bad action'], undefined);
});

test('R11: over-limit Textures are preserved and trailing nulls are trimmed', () => {
    const { api, context } = session({
        PropertyData: {},
        PropertyDataEntry: PropertyDataEntryStub,
    });
    api.propertyCompat.registerScaPropertyData();
    const own = { asset: { Name: api.constants.ASSET_NAME } };
    const max = api.constants.MAX_TEXTURE_COUNT;

    const many = Array.from({ length: max + 2 }, (_, i) => ({ TextureURL: `https://example.com/${i}.png` }));
    many[max].FutureField = 'keep';
    const kept = context.PropertyData.Textures.validate(many, own);
    assert.equal(kept.status, 'ok');
    assert.equal(kept.value.length, max + 2);
    assert.equal(kept.value[max].FutureField, 'keep');

    const valid = { TextureURL: 'https://example.com/a.png' };
    const trimmed = context.PropertyData.Textures.validate([null, valid, null, null], own);
    assert.equal(trimmed.status, 'ok');
    assert.equal(trimmed.value.length, 2);
    assert.equal(trimmed.value[0], null);
    assert.equal(trimmed.value[1].TextureURL, 'https://example.com/a.png');
});

test('R10: fixed assets use a shorter image timeout', () => {
    const delays = [];
    class FakeImage {
        constructor() { this.listeners = {}; }
        addEventListener(type, fn) { this.listeners[type] = fn; }
        set src(value) { this._src = value; }
        get src() { return this._src; }
    }
    const { api } = session({
        Image: FakeImage,
        setTimeout: (fn, delay) => { delays.push(delay); return delays.length; },
        clearTimeout() {},
    });

    api.cdnFallback._resolvedAssetUrls.clear();
    const url = api.cdnFallback.resolveFixedAssetUrl('fixed-timeout-test.png');
    assert.ok(url.endsWith('/fixed-timeout-test.png'));
    assert.deepEqual(delays, [api.cdnFallback.FIXED_ASSET_TIMEOUT_MS]);

    api.utils.getCorsImage('https://example.com/user-texture.png');
    assert.equal(delays[1], 60000);
});

test('refresh widget clamps to the viewport and docks on the nearest edge', () => {
    const { api } = session();
    const widget = api.refreshWidget;
    assert.equal(widget.pickDock(10, 800), 'left');
    assert.equal(widget.pickDock(399, 800), 'left');
    assert.equal(widget.pickDock(400, 800), 'right');
    assert.equal(widget.pickDock(799, 800), 'right');
    assert.equal(widget.clampFabTop(-50, 600), 8);
    assert.equal(widget.clampFabTop(1000, 600), 600 - 34 - 8);
    assert.equal(widget.clampFabTop(200, 600), 200);
});

test('refresh widget counts only loading and failed textures as pending', () => {
    const { api } = session();
    const widget = api.refreshWidget;
    const entries = ['ready', 'loading', 'failed', 'blocked', 'hidden', 'loading'].map(state => ({ state }));
    const summary = widget.summarizeEntries(entries);
    assert.equal(summary.total, 6);
    assert.equal(summary.loading, 2);
    assert.equal(summary.failed, 1);
    const empty = widget.summarizeEntries([]);
    assert.equal(empty.total, 0);
    assert.equal(empty.loading, 0);
    assert.equal(empty.failed, 0);
    assert.equal(widget.isRetryableState('failed'), true);
    assert.equal(widget.isRetryableState('ready'), true);
    assert.equal(widget.isRetryableState('untrusted'), false);
    assert.equal(widget.isRetryableState('disabled'), false);
});

test('refresh widget groups entries by texture url and keeps the most severe state', () => {
    const { api } = session();
    const widget = api.refreshWidget;
    const entries = [
        { url: 'https://cdn.example/a.png', rawUrl: 'https://cdn.example/a.png', state: 'ready', characterName: 'Alice', layerIndex: 0 },
        { url: 'https://cdn.example/b.png', rawUrl: 'https://cdn.example/b.png', state: 'ready', characterName: 'Alice', layerIndex: 1 },
        { url: 'https://cdn.example/a.png', rawUrl: 'https://cdn.example/a.png', state: 'hidden', characterName: 'Bob', layerIndex: 0 },
    ];
    const grouped = widget.groupEntriesByTexture(entries);
    assert.equal(grouped.length, 2);
    assert.equal(grouped[0].url, 'https://cdn.example/a.png');
    assert.equal(grouped[0].count, 2);
    assert.equal(grouped[0].state, 'ready');
    assert.equal(grouped[0].usages.length, 2);
    assert.equal(grouped[1].count, 1);
    assert.equal(widget.summarizeEntries(grouped).total, 2);

    const mixed = widget.groupEntriesByTexture([
        { url: 'https://cdn.example/u.png', state: 'ready' },
        { url: 'https://cdn.example/u.png', state: 'loading' },
        { url: 'https://cdn.example/u.png', state: 'failed' },
    ]);
    assert.equal(mixed.length, 1);
    assert.equal(mixed[0].state, 'failed');
    assert.equal(mixed[0].count, 3);

    const inactive = widget.groupEntriesByTexture([
        { url: 'https://cdn.example/h.png', state: 'hidden' },
        { url: 'https://cdn.example/h.png', state: 'blocked' },
    ]);
    assert.equal(inactive[0].state, 'hidden');
    assert.equal(widget.groupEntriesByTexture([]).length, 0);
});

test('refresh widget offers trust for untrusted texture and mask domains only', () => {
    const { api } = session();
    const widget = api.refreshWidget;
    const untrusted = widget.groupEntriesByTexture([
        { url: 'https://cdn.example.com/a.png', rawUrl: 'https://cdn.example.com/a.png', state: 'untrusted', maskState: 'none' },
        { url: 'https://cdn.example.com/a.png', rawUrl: 'https://cdn.example.com/a.png', state: 'untrusted', maskState: 'none' },
    ]);
    assert.deepEqual([...widget.getTrustableDomains(untrusted[0])], ['cdn.example.com']);

    // http 永远不允许，即使点了也不该写入白名单
    assert.deepEqual([...widget.getTrustableDomains({ state: 'untrusted', usages: [{ state: 'untrusted', rawUrl: 'http://cdn.example.com/a.png' }] })], []);
    // 已加载/屏蔽等非未信任状态不提供信任按钮
    assert.deepEqual([...widget.getTrustableDomains({ state: 'ready', usages: [{ state: 'ready', rawUrl: 'https://ok.example.com/a.png' }] })], []);
    // 贴图已加载但蒙版域名未信任时也要能信任蒙版域名
    assert.deepEqual([...widget.getTrustableDomains({
        state: 'failed',
        usages: [{ state: 'ready', rawUrl: 'https://ok.example.com/a.png', maskState: 'untrusted', maskRawUrl: 'https://mask.example.com/m.png', maskSourceUrls: ['https://mask.example.com/m.png'] }],
    })], ['mask.example.com']);

    const trusted = widget.trustEntryDomains(untrusted[0]);
    assert.deepEqual([...trusted], ['cdn.example.com']);
    assert.ok(api.settings.getSettings().allowedDomains.includes('cdn.example.com'));
    // 重复点击不会重复写入，也不报错
    assert.deepEqual([...widget.trustEntryDomains(untrusted[0])], []);
    assert.equal(api.settings.getSettings().allowedDomains.filter(d => d === 'cdn.example.com').length, 1);
});

test('unified actions resolve live expressions, poses, blink and linked conditions', () => {
    const { api, player } = session();
    const appearanceItem = (group, expression, allow) => ({
        Asset: { Group: { Name: group, AllowExpression: allow } },
        Property: { Expression: expression }
    });
    player.DrawPose = ['Yoked', 'Kneel'];
    player.Appearance = [
        appearanceItem('Eyes', 'Shy', ['Shy']),
        appearanceItem('Mouth', 'Happy', ['Happy']),
        appearanceItem('画稿子组', '奇遇', ['奇遇']),
    ];
    const flat = api.validation.sanitizeTexture({
        TextureURL: 'https://example.com/base.png',
        OffsetX: 1,
        ActionSettings: {
            // 故意逆序写入配置：单条件仍按姿势 → 表情组顺序 → 眨眼合并
            'Expression:Mouth:Happy': { enabled: true, OffsetX: 20, TextureURL: 'https://example.com/mouth.png' },
            'Expression:Eyes:Shy': { enabled: true, OffsetX: 10 },
            'Expression:画稿子组:奇遇': { enabled: false, OffsetX: 99 },
            'Yoked+Kneel': { enabled: true, OffsetX: 5 },
            Blink: { enabled: true, OffsetX: 30, TextureURL: 'https://example.com/blink.png' },
        }
    });
    const normal = api.renderer.resolveCharacterParams(flat, player, { blink: false });
    assert.equal(normal.OffsetX, 20);
    assert.equal(normal.TextureURL, 'https://example.com/mouth.png');
    const blink = api.renderer.resolveCharacterParams(flat, player, { blink: true });
    assert.equal(blink.OffsetX, 30);
    assert.equal(blink.TextureURL, 'https://example.com/blink.png');

    // 联动条件：姿势 + 眼睛同时命中时，比单条件更具体，覆盖单条件结果
    const linkedKey = api.actionKeys.composeActionKey(['Yoked+Kneel', 'Expression:Eyes:Shy']);
    assert.ok(linkedKey.includes('\u001f'));
    const linked = api.validation.sanitizeTexture({
        TextureURL: 'https://example.com/base.png',
        ActionSettings: {
            'Expression:Eyes:Shy': { enabled: true, OffsetX: 10 },
            'Yoked+Kneel': { enabled: true, OffsetX: 5 },
            [linkedKey]: { enabled: true, OffsetX: 15, TextureURL: 'https://example.com/combo.png' },
            [api.actionKeys.composeActionKey(['Yoked+Kneel', 'Blink'])]: { enabled: true, OffsetX: 35 },
        }
    });
    const combined = api.renderer.resolveCharacterParams(linked, player, { blink: false });
    assert.equal(combined.OffsetX, 15);
    assert.equal(combined.TextureURL, 'https://example.com/combo.png');
    assert.equal(api.renderer.resolveCharacterParams(linked, player, { blink: true }).OffsetX, 35);

    // 未启用的自定义组状态不生效；批量编辑预览会强制叠加（即使条目尚未启用）
    api.shared.state.currentEditTexture = 0;
    api.shared.state.actionSwitchMode = 'special';
    api.shared.state.actionEditing = 'Expression:画稿子组:奇遇';
    const custom = api.renderer.resolveCharacterParams(flat, player, { blink: false });
    assert.equal(custom.OffsetX, 99);
    assert.equal(custom.TextureURL, 'https://example.com/mouth.png');

    // 编辑眨眼动作时，普通预览画布也直接显示眨眼参数
    api.shared.state.actionEditing = 'Blink';
    const blinkPreview = api.renderer.resolveCharacterParams(flat, player, { blink: false });
    assert.equal(blinkPreview.OffsetX, 30);
    assert.equal(blinkPreview.TextureURL, 'https://example.com/blink.png');
});

test('action key schema validates linked keys, preserves future types and drops invalid keys', () => {
    const { api } = session();
    const { composeActionKey, parseActionKey } = api.actionKeys;
    const expression = 'Expression:Eyes:Shy';
    const custom = 'Expression:画稿子组:奇遇';
    const linked = composeActionKey(['Yoked+Kneel', expression, custom, 'Blink']);
    assert.ok(linked.includes('\u001f'));
    assert.deepEqual(Array.from(parseActionKey(linked).atoms, atom => atom.token), [
        'Yoked+Kneel', expression, custom, 'Blink'
    ]);
    assert.equal(composeActionKey(['Yoked+Kneel', 'Expression:Eyes:Shy', 'Expression:Eyes:Closed']), null);
    assert.equal(composeActionKey(['Yoked', 'Hogtied']), null);
    assert.equal(parseActionKey('bad key'), null);
    assert.equal(parseActionKey('Expression:a:b:c'), null);

    const raw = {
        ActionSettings: {
            Blink: { enabled: true, OffsetX: 5, FutureStateField: 'keep' },
            [expression]: { enabled: true, Rotation: 15 },
            [custom]: { enabled: true, OffsetX: 7 },
            'Effect:Blind': { enabled: true, OffsetX: 3 },
            'bad key': { enabled: true, OffsetX: 1 },
            'Expression:a:b:c': { enabled: true },
        }
    };
    const strict = api.validation.sanitizeTexture(raw);
    assert.equal(strict.ActionSettings.Blink.enabled, true);
    assert.equal(strict.ActionSettings.Blink.FutureStateField, undefined);
    assert.equal(strict.ActionSettings[expression].Rotation, 15);
    assert.equal(strict.ActionSettings[custom].OffsetX, 7);
    assert.equal(strict.ActionSettings['Effect:Blind'], undefined);
    assert.equal(strict.ActionSettings['bad key'], undefined);
    assert.equal(strict.ActionSettings['Expression:a:b:c'], undefined);

    const preserved = api.validation.sanitizeTexturePreservingUnknown(raw);
    assert.equal(preserved.ActionSettings.Blink.FutureStateField, 'keep');
    assert.equal(preserved.ActionSettings['Effect:Blind'].OffsetX, 3);
    assert.equal(preserved.ActionSettings['bad key'], undefined);
    const emptyA = api.validation.sanitizeTexture({});
    const emptyB = api.validation.sanitizeTexture({});
    emptyA.ActionSettings.Blink = { enabled: true };
    assert.equal(emptyB.ActionSettings.Blink, undefined);
});

test('action selection page batches poses, expressions and linked conditions into ActionSettings', () => {
    const { api, context } = session({
        AssetGroup: [
            { Name: 'Eyebrows', AllowExpression: ['Raised'] },
            { Name: 'Eyes', AllowExpression: ['Shy', 'Closed'] },
            { Name: 'Eyes2', AllowExpression: ['Shy', 'Closed'] },
            { Name: '左眼_Luzi', AllowExpression: ['Shy', 'Closed'] },
            { Name: '右眼_Luzi', AllowExpression: ['Shy', 'Closed'] },
            { Name: 'Mouth', AllowExpression: ['Happy'] },
            { Name: 'Blush', AllowExpression: ['High'] },
            { Name: 'Emoticon', AllowExpression: ['Afk'] },
            { Name: 'Fluids', AllowExpression: ['DroolLow'] },
            { Name: 'Pussy', AllowExpression: ['Hard'] },
            { Name: 'CustomFace', AllowExpression: ['Sparkle'] },
        ],
        PoseRecord: {
            BaseUpper: { Name: 'BaseUpper', Category: 'BodyUpper', AllowMenu: true },
            Yoked: { Name: 'Yoked', Category: 'BodyUpper', AllowMenu: true },
            BaseLower: { Name: 'BaseLower', Category: 'BodyLower', AllowMenu: true },
            Kneel: { Name: 'Kneel', Category: 'BodyLower', AllowMenu: true },
        }
    });
    context.MouseX = 0;
    context.MouseY = 0;
    context.MouseIn = (x, y, w, h) => context.MouseX >= x && context.MouseX < x + w
        && context.MouseY >= y && context.MouseY < y + h;
    const dropdowns = new Map();
    context.document = {
        getElementById: id => dropdowns.get(id) || null,
        createElement: () => {
            const el = {
                style: {}, children: [], value: "",
                set innerHTML(_) { this.children = []; },
                appendChild(child) { this.children.push(child); },
                remove() { dropdowns.delete(this.id); },
                addEventListener() {}
            };
            return el;
        },
        body: { appendChild(el) { dropdowns.set(el.id, el); } }
    };
    const target = item([api.validation.sanitizeTexture(texture())]);
    const shared = api.shared.state;
    shared.currentEditTexture = 0;
    shared.tempTextureData = JSON.parse(JSON.stringify(target.Property.Textures[0]));
    const click = (x, y) => {
        context.MouseX = x;
        context.MouseY = y;
        api.editor.handleTextureEditClick(target, 0, {});
    };
    const clickGrid = index => click(
        api.constants.ACTION_PAGE_GRID_X + (index % api.constants.ACTION_PAGE_COLS) * (api.constants.ACTION_PAGE_BTN_W + api.constants.ACTION_PAGE_COL_GAP) + 5,
        api.constants.ACTION_PAGE_GRID_Y + Math.floor(index / api.constants.ACTION_PAGE_COLS) * api.constants.ACTION_PAGE_ROW_STEP + 5
    );
    const clickExprCategory = index => click(
        api.constants.ACTION_PAGE_EXPR_TAB_X + 5,
        api.constants.ACTION_PAGE_EXPR_TAB_START_Y
            + index * (api.constants.ACTION_PAGE_EXPR_TAB_H + api.constants.ACTION_PAGE_EXPR_TAB_GAP) + 5
    );
    const clickPose = (catKey, index) => {
        let rowY = api.constants.POSE_PAGE_START_Y;
        for (const [key, cat] of Object.entries(api.constants.POSE_CATEGORIES)) {
            if (key === catKey) {
                const col = index % api.constants.POSE_PAGE_COLS;
                const row = Math.floor(index / api.constants.POSE_PAGE_COLS);
                click(
                    api.constants.POSE_PAGE_START_X
                        + col * (api.constants.POSE_PAGE_BTN_W + api.constants.POSE_PAGE_BTN_GAP) + 5,
                    rowY + row * api.constants.POSE_PAGE_ROW_STEP + 5
                );
                return;
            }
            rowY += Math.ceil(cat.poses.length / api.constants.POSE_PAGE_COLS)
                * api.constants.POSE_PAGE_ROW_STEP + api.constants.POSE_PAGE_CATEGORY_GAP;
        }
        throw new Error(`unknown pose category ${catKey}`);
    };

    // 正常编辑底栏的「批量配置」打开动作选择页：默认保持原姿势分区页
    click(api.constants.POSE_SWITCH_X + 5, api.constants.POSE_BUTTON_Y + 5);
    assert.equal(shared.actionSwitchMode, 'select');
    assert.equal(shared.actionPageView, 'pose');
    assert.deepEqual(Array.from(api.editor.getActionPageData().categories, category => category.id), [
        'eyes', 'eyebrows', 'mouth', 'blush', 'emoticon', 'expr:CustomFace'
    ]);
    const poseData = api.editor.getActionPageData();
    assert.deepEqual(Array.from(poseData.items, item => item.atom), [
        'BaseUpper', 'Yoked', 'OverTheHead', 'BackBoxTie', 'BackElbowTouch', 'BackCuffs',
        'BaseLower', 'LegsClosed', 'Kneel', 'KneelingSpread', 'Spread',
        'Hogtied', 'AllFours'
    ]);
    assert.equal(poseData.items.find(item => item.atom === 'Yoked').icon, 'Icons/Poses/Yoked.png');

    // 原姿势页布局：选择上身 Yoked、下身 Kneel，再用切换按钮进入表情配置页选 Shy
    clickPose('BodyUpper', 1); // Yoked
    clickPose('BodyLower', 2); // Kneel
    assert.deepEqual(Array.from(shared.actionSelectedList), ['Yoked', 'Kneel']);
    click(api.constants.POSE_EXPR_SWITCH_X + 5, api.constants.POSE_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionPageView, 'expression');
    assert.equal(shared.actionPageCategory, 'eyes');
    assert.deepEqual(Array.from(api.editor.getActionPageData().items, item => item.atom), [
        'Blink', 'Expression:Eyes:Shy', 'Expression:Eyes:Closed'
    ]);
    clickExprCategory(0); // 眼部表情（合并 BC/Luzi 眼睛 + 眨眼）
    clickGrid(1); // Shy
    assert.equal(shared.actionSelectedList.includes('Expression:Eyes:Shy'), true);

    const browserSelection = api.editor.composeSelectedActionKeys(shared.actionSelectedList);
    assert.equal(browserSelection.valid, true);
    assert.deepEqual(Array.from(browserSelection.keys), [
        api.actionKeys.composeActionKey(['Yoked+Kneel', 'Expression:Eyes:Shy'])
    ]);

    // 编辑选中 -> 批量编辑页，条目启用并可使用底部开关停用
    click(api.constants.ACTION_PAGE_EDIT_X + 5, api.constants.ACTION_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionSwitchMode, 'special');
    assert.equal(shared.actionComboList.length, 1);
    assert.equal(shared.actionEditing, browserSelection.keys[0]);
    assert.equal(shared.tempTextureData.ActionSettings[shared.actionEditing].enabled, true);
    click(api.constants.POSE_COMBO_ENABLED_X + 5, api.constants.POSE_COMBO_SAVE_Y);
    assert.equal(shared.tempTextureData.ActionSettings[shared.actionEditing].enabled, false);

    // 保存并返回动作选择页，再返回正常编辑面板
    click(api.constants.POSE_COMBO_SAVE_X + 5, api.constants.POSE_COMBO_SAVE_Y);
    assert.equal(shared.actionSwitchMode, 'select');
    assert.equal(shared.actionEditing, null);
    click(api.constants.ACTION_PAGE_RETURN_X + 5, api.constants.ACTION_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionSwitchMode, false);
    assert.equal(shared.actionSelectedList.length, 0);

    // 组合规则：同组多值为备选，不同组/姿势/眨眼相乘联动；上身单独选择为不完整姿势
    assert.deepEqual(Array.from(api.editor.composeSelectedActionKeys(['Expression:Eyes:Shy', 'Expression:Mouth:Happy']).keys), [
        api.actionKeys.composeActionKey(['Expression:Eyes:Shy', 'Expression:Mouth:Happy'])
    ]);
    assert.deepEqual(Array.from(api.editor.composeSelectedActionKeys([
        'Yoked', 'Kneel', 'Expression:Eyes:Shy', 'Expression:Eyes:Closed', 'Blink'
    ]).keys), [
        api.actionKeys.composeActionKey(['Yoked+Kneel', 'Expression:Eyes:Shy', 'Blink']),
        api.actionKeys.composeActionKey(['Yoked+Kneel', 'Expression:Eyes:Closed', 'Blink']),
    ]);
    const invalidPose = api.editor.composeSelectedActionKeys(['Yoked', 'Expression:Eyes:Shy']);
    assert.equal(invalidPose.valid, false);
    assert.equal(invalidPose.poseInvalid, true);
    assert.equal(api.editor.composeSelectedActionKeys(['Blink']).valid, true);

    // 再次打开：默认姿势页，切到表情页可选眨眼，再切回姿势页确认退出
    click(api.constants.POSE_SWITCH_X + 5, api.constants.POSE_BUTTON_Y + 5);
    assert.equal(shared.actionPageView, 'pose');
    click(api.constants.POSE_EXPR_SWITCH_X + 5, api.constants.POSE_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionPageView, 'expression');
    clickGrid(0); // Blink
    assert.equal(shared.actionSelectedList.includes('Blink'), true);
    click(api.constants.ACTION_PAGE_VIEW_SWITCH_X + 5, api.constants.ACTION_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionPageView, 'pose');
    click(api.constants.POSE_CONFIRM_BTN_X + 5, api.constants.POSE_PAGE_BOTTOM_Y + 5);
    assert.equal(shared.actionSwitchMode, false);
});

test('BC and Luzi eye expression groups share one action group and match each other', () => {
    const { api, player } = session();
    const appearance = (group, value) => ({
        Asset: { Group: { Name: group, AllowExpression: ['Shy'] } },
        Property: { Expression: value }
    });
    const resolveOffset = (appearanceItem, key) => {
        player.DrawPose = [];
        player.Appearance = [appearanceItem];
        const cfg = api.validation.sanitizeTexture({
            TextureURL: 'https://example.com/base.png',
            ActionSettings: { [key]: { enabled: true, OffsetX: 18 } }
        });
        return api.renderer.resolveCharacterParams(cfg, player, { blink: false }).OffsetX;
    };

    // 新 UI 统一生成 Expression:Eyes:<值>，Luzi 左右眼覆盖组与 BC Eyes2 都应命中
    assert.equal(resolveOffset(appearance('左眼_Luzi', 'Shy'), 'Expression:Eyes:Shy'), 18);
    assert.equal(resolveOffset(appearance('右眼_Luzi', 'Shy'), 'Expression:Eyes:Shy'), 18);
    assert.equal(resolveOffset(appearance('Eyes2', 'Shy'), 'Expression:Eyes:Shy'), 18);
    // 旧配置里分别绑定 Eyes2 / Luzi 组的条目也按同一眼部表情匹配
    assert.equal(resolveOffset(appearance('Eyes', 'Shy'), 'Expression:Eyes2:Shy'), 18);
    assert.equal(resolveOffset(appearance('Eyes', 'Shy'), 'Expression:左眼_Luzi:Shy'), 18);
});

test('expression action labels follow the selected language and carry BC game icon paths', () => {
    const { api, context } = session();
    context.AssetGroup = [
        { Name: 'Eyes', AllowExpression: ['Closed'] },
        { Name: 'CustomFace', AllowExpression: ['FutureSmile'] }
    ];
    const shared = api.shared.state;
    shared.actionPageView = 'expression';
    shared.actionPageCategory = 'eyes';
    shared.actionSelectedList = [];
    const expectedClosed = {
        CN: '闭眼', TW: '閉眼', EN: 'Closed', DE: 'Geschlossen', FR: 'Fermés', RU: 'Закрыты', UA: 'Закриті'
    };
    for (const [language, label] of Object.entries(expectedClosed)) {
        context.TranslationLanguage = language;
        const data = api.editor.getActionPageData();
        assert.equal(data.items[0].atom, 'Blink');
        assert.equal(data.items[0].label, api.i18n.t('editPanel.state_blink'));
        assert.equal(data.items[0].icon, 'Icons/WinkBoth.png');
        assert.equal(data.items[1].atom, 'Expression:Eyes:Closed');
        assert.equal(data.items[1].label, label);
        assert.equal(data.items[1].icon, 'Icons/Expressions/Eyes/Closed.png');
    }
    context.TranslationLanguage = 'EN';
    shared.actionPageCategory = 'expr:CustomFace';
    const custom = api.editor.getActionPageData();
    assert.equal(custom.items[0].atom, 'Expression:CustomFace:FutureSmile');
    assert.equal(custom.items[0].label, 'Future Smile');
    assert.equal(custom.items[0].icon, 'Icons/Expressions/CustomFace/FutureSmile.png');
});

test('expression buttons keep localized text visible when their game icon is unavailable', () => {
    const fitted = [], icons = [], buttons = [];
    let iconReady = false;
    const { api, context } = session({
        AssetGroup: [{ Name: 'Eyes', AllowExpression: ['Closed'] }],
        DrawButton: (...args) => buttons.push(args),
        DrawText() {},
        DrawTextFit: (...args) => fitted.push(args),
        DrawImageResize: (...args) => { icons.push(args); return iconReady; },
        DrawHoverElements: []
    });
    context.TranslationLanguage = 'CN';
    const shared = api.shared.state;
    shared.actionPageView = 'expression';
    shared.actionPageCategory = 'eyes';
    shared.actionSelectedList = [];
    shared.tempTextureData = { ActionSettings: {} };
    api.editor.drawActionSwitchPage();
    assert.ok(icons.some(args => args[0] === 'Icons/Expressions/Eyes/Closed.png'));
    const textWithoutIcon = fitted.find(args => args[0] === '闭眼');
    assert.ok(textWithoutIcon);
    assert.equal(textWithoutIcon[3], api.constants.ACTION_PAGE_BTN_W - 4);

    iconReady = true;
    fitted.length = 0;
    api.editor.drawActionSwitchPage();
    const textWithIcon = fitted.find(args => args[0] === '闭眼');
    assert.ok(textWithIcon);
    assert.equal(textWithIcon[3], api.constants.ACTION_PAGE_BTN_W - 4 - (5 + 28 + 4));
    assert.ok(textWithIcon[1] > textWithoutIcon[1]);
});

test('pose action buttons show game icons and keep localized text when an icon is missing', () => {
    const fitted = [], icons = [];
    let iconReady = false;
    const { api, context } = session({
        DrawButton() {},
        DrawText() {},
        DrawTextFit: (...args) => fitted.push(args),
        DrawImageResize: (...args) => { icons.push(args); return iconReady; },
        DrawHoverElements: []
    });
    context.TranslationLanguage = 'CN';
    const shared = api.shared.state;
    shared.actionPageView = 'pose';
    shared.actionSelectedList = [];
    shared.tempTextureData = { ActionSettings: {} };
    api.editor.drawActionSwitchPage();
    assert.ok(icons.some(args => args[0] === 'Icons/Poses/Yoked.png'));
    const label = api.constants.POSE_LABELS.Yoked;
    const yokedLabel = api.i18n.L(label.cn, label.en);
    const textWithoutIcon = fitted.find(args => args[0] === yokedLabel);
    assert.ok(textWithoutIcon);
    assert.equal(textWithoutIcon[3], api.constants.POSE_PAGE_BTN_W - 4);

    iconReady = true;
    fitted.length = 0;
    icons.length = 0;
    api.editor.drawActionSwitchPage();
    assert.ok(icons.some(args => args[0] === 'Icons/Poses/Yoked.png' && args[3] === 24 && args[4] === 24));
    const textWithIcon = fitted.find(args => args[0] === yokedLabel);
    assert.ok(textWithIcon);
    assert.equal(textWithIcon[3], api.constants.POSE_PAGE_BTN_W - 4 - (5 + 24 + 4));
    assert.ok(textWithIcon[1] > textWithoutIcon[1]);
});

test('customIcon resolves layer URLs across worn, crafted, and ActionSettings sources with security gates', () => {
    const { api, player } = session();
    const s = api.settings.getSettings();
    s.allowedDomains = ['example.com'];
    s.urlLoadMode = 'whitelist';
    s.imagesEnabled = true;
    s.pluginEnabled = true;
    s.blockedPlayers = [];
    s.playerLoadScope = 'all';

    // sanitizeIconLayer
    assert.equal(api.customIcon.sanitizeIconLayer(-1), -1);
    assert.equal(api.customIcon.sanitizeIconLayer(0), 0);
    assert.equal(api.customIcon.sanitizeIconLayer(api.constants.MAX_TEXTURE_COUNT - 1), api.constants.MAX_TEXTURE_COUNT - 1);
    assert.equal(api.customIcon.sanitizeIconLayer(api.constants.MAX_TEXTURE_COUNT), -1);
    assert.equal(api.customIcon.sanitizeIconLayer(1.5), -1);
    assert.equal(api.customIcon.sanitizeIconLayer('0'), -1);

    // Worn item with hidden layer (Visible: false) is allowed as thumbnail
    const worn = item([{ TextureURL: 'https://example.com/thumb.png', Visible: false }]);
    worn.Property.IconLayer = 0;
    assert.equal(api.customIcon.resolveCustomIconUrl(worn, player), 'https://example.com/thumb.png');

    // Non-SCA item ignored
    assert.equal(api.customIcon.resolveCustomIconUrl({ Asset: { Name: 'Other' }, Property: worn.Property }, player), null);

    // Unworn crafted item in DialogInventory: Property is empty, config lives in Craft.ItemProperty
    const craftedDialogItem = {
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemTorso' } },
        Property: {},
        Craft: { MemberNumber: 42, ItemProperty: { IconLayer: 0, Textures: [{ TextureURL: 'https://example.com/crafted.png' }] } },
    };
    assert.equal(api.customIcon.resolveCustomIconUrl(craftedDialogItem, player), 'https://example.com/crafted.png');

    // Raw CraftingItem in CraftingSlots
    const rawCraft = {
        Item: api.constants.ASSET_NAME,
        MemberNumber: 42,
        ItemProperty: { IconLayer: 0, Textures: [{ TextureURL: 'https://example.com/slot.png' }] },
    };
    assert.equal(api.customIcon.resolveCustomIconUrl(rawCraft, player), 'https://example.com/slot.png');

    // ActionSettings fallback when global TextureURL is empty (prefer enabled entry)
    const actionItem = item([{
        TextureURL: '',
        ActionSettings: {
            Yoked: { enabled: false, TextureURL: 'https://example.com/disabled.png' },
            Kneel: { enabled: true, TextureURL: 'https://example.com/enabled.png' },
        },
    }]);
    actionItem.Property.IconLayer = 0;
    assert.equal(api.customIcon.resolveCustomIconUrl(actionItem, player), 'https://example.com/enabled.png');

    // Domain whitelist gate
    const untrusted = item([{ TextureURL: 'https://evil.invalid/a.png' }]);
    untrusted.Property.IconLayer = 0;
    assert.equal(api.customIcon.resolveCustomIconUrl(untrusted, player), null);

    // Player block gate (crafter or character)
    s.blockedPlayers = [42];
    assert.equal(api.customIcon.resolveCustomIconUrl(craftedDialogItem, player), null);
    s.blockedPlayers = [];

    // playerLoadScope gate
    const stranger = { MemberNumber: 999, IsPlayer: () => false };
    s.playerLoadScope = 'self';
    assert.equal(api.customIcon.resolveCustomIconUrl(worn, stranger), null);
    assert.equal(api.customIcon.resolveCustomIconUrl(worn, player), 'https://example.com/thumb.png');
    s.playerLoadScope = 'all';

    // imageLoading disabled gate
    s.imagesEnabled = false;
    assert.equal(api.customIcon.resolveCustomIconUrl(worn, player), null);
});

test('customIcon DOM proxy modes, onerror fallback, and hooks cover all BC icon entry points', () => {
    const hooks = {};
    const hookManager = { hookFunction: (name, priority, fn) => { hooks[name] = fn; } };
    const makeImg = (src = './default.png') => ({
        src,
        dataset: {},
        style: {},
        onerror: null,
        getAttribute: name => name === 'src' ? src : null,
    });
    const makeButton = (src = './default.png') => {
        const img = makeImg(src);
        return { img, querySelector: sel => sel === '.button-image' ? img : null, matches: () => false };
    };
    const drawCalls = [];
    const defaultDraws = [];
    class FakeImage {
        naturalWidth = 200;
        naturalHeight = 100;
        handlers = {};
        addEventListener(name, cb) { this.handlers[name] = cb; }
        set src(v) { this.handlers.load?.(); }
    }
    const { api, context, player } = session({
        Image: FakeImage,
        ElementButton: {
            CreateForAsset: () => makeButton(),
            ReloadAssetIcons: () => true,
            CreateForActivity: () => makeButton(),
        },
        CraftingSlots: { _createButtonAllSections: () => ({ sections: [], modeArgs: [] }) },
        CraftingModeSet: () => {},
        DrawItemPreview: () => {},
        DrawImageResize: (...args) => { defaultDraws.push(args); return true; },
        MainCanvas: { drawImage: (...args) => drawCalls.push(args) },
    });
    const s = api.settings.getSettings();
    s.allowedDomains = ['example.com'];
    s.corsProxyTemplate = 'https://proxy.example/?url={url}';
    s.proxyMode = 'fallback';

    // fallback mode: direct URL first, proxy on first error, default on second error
    const img = makeImg('./orig.png');
    assert.equal(api.customIcon.applyDomIconToImage(img, 'https://example.com/i.png', './fallback-logo.png'), true);
    assert.equal(img.src, 'https://example.com/i.png');
    assert.equal(img.style.objectFit, 'contain');
    img.onerror();
    assert.equal(img.src, 'https://proxy.example/?url=' + encodeURIComponent('https://example.com/i.png'));
    img.onerror();
    assert.equal(img.src, './fallback-logo.png');
    assert.equal(img.style.objectFit, '');

    // always mode: proxy immediately
    s.proxyMode = 'always';
    const alwaysUrls = api.customIcon.resolveDomIconUrls('https://example.com/i.png');
    assert.equal(alwaysUrls.primary, 'https://proxy.example/?url=' + encodeURIComponent('https://example.com/i.png'));
    assert.equal(alwaysUrls.fallback, null);
    s.corsProxyTemplate = '';

    // clearing custom icon restores original default
    api.customIcon.applyDomIconToImage(img, 'https://example.com/i.png', './fallback-logo.png');
    assert.equal(api.customIcon.applyDomIconToImage(img, null, './fallback-logo.png'), false);
    assert.equal(img.src, './fallback-logo.png');
    assert.equal(img.dataset.scaCustomIcon, undefined);

    // Install hooks
    api.customIcon.setupCustomIconHooks(hookManager);
    const texItem = item([{ TextureURL: 'https://example.com/icon.png' }]);
    texItem.Property.IconLayer = 0;

    // 1. ElementButton.CreateForAsset
    const assetBtn = hooks['ElementButton.CreateForAsset']([null, texItem, player], () => makeButton('./bc.png'));
    assert.equal(assetBtn.img.src, 'https://example.com/icon.png');

    // 2. ElementButton.ReloadAssetIcons
    const reloadBtn = makeButton('./bc.png');
    hooks['ElementButton.ReloadAssetIcons']([reloadBtn, texItem, player], () => true);
    assert.equal(reloadBtn.img.src, 'https://example.com/icon.png');

    // 3. ElementButton.CreateForActivity
    const actBtn = hooks['ElementButton.CreateForActivity']([null, { Item: texItem }, player], () => makeButton('./bc.png'));
    assert.equal(actBtn.img.src, 'https://example.com/icon.png');

    // 4. CraftingSlots._createButtonAllSections
    const slotBtn = makeButton('./bc.png');
    const rawCraft = { Item: api.constants.ASSET_NAME, ItemProperty: texItem.Property };
    hooks['CraftingSlots._createButtonAllSections']([], () => ({ sections: [], modeArgs: [{ craft: rawCraft, button: slotBtn }] }));
    assert.equal(slotBtn.img.src, 'https://example.com/icon.png');

    // 5. DialogMenuMapping.crafted._ReloadIcon
    const craftedBtnImg = makeImg('./bc.png');
    context.document = { getElementById: id => id === 'ci-image' ? craftedBtnImg : null };
    context.DialogMenuMapping = { crafted: { _ReloadIcon() {} } };
    context.InventoryGet = () => texItem;
    const dialogHooks = {};
    api.dialogHooks.setupDialogHooks({ hookFunction: (name, priority, fn) => { dialogHooks[name] = fn; } });
    dialogHooks['DialogMenuMapping.crafted._ReloadIcon']([null, { id: 'ci' }, { C: player, focusGroup: { Name: 'ItemTorso' } }], () => {});
    assert.equal(craftedBtnImg.src, 'https://example.com/icon.png');

    // 6. DrawItemPreview + DrawImageResize (not ready -> default; ready -> contain-fit; HiddenItem.png untouched)
    hooks.DrawItemPreview([texItem, player, 0, 0], () => hooks.DrawImageResize(['./default.png', 10, 20, 100, 100], () => { defaultDraws.push(['default']); return true; }));
    assert.equal(drawCalls.length, 0, 'not-ready image falls back to BC default draw');
    assert.equal(defaultDraws.length, 1);

    // Mark image ready in cache via getCorsImage directly (skip gif animation probe by simulating loaded static image)
    const cachedAnim = api.images.getAnimatedImage('https://example.com/icon.png', undefined, true);
    cachedAnim.loaded = true;
    cachedAnim.failed = true;
    const cachedImg = api.utils.getCorsImage('https://example.com/icon.png', undefined, true);
    assert.equal(cachedImg.loaded, true);

    defaultDraws.length = 0;
    drawCalls.length = 0;
    hooks.DrawItemPreview([texItem, player, 0, 0], () => {
        // HiddenItem.png must NOT be replaced
        hooks.DrawImageResize(['Icons/HiddenItem.png', 10, 20, 100, 100], () => { defaultDraws.push(['hidden']); return true; });
        // Normal preview image IS replaced with contain-fit centering (200x100 in 100x100 -> 100x50 at y=45)
        hooks.DrawImageResize(['./default.png', 10, 20, 100, 100], () => { defaultDraws.push(['default']); return true; });
    });
    assert.deepEqual(defaultDraws, [['hidden']]);
    assert.equal(drawCalls.length, 1);
    assert.deepEqual(drawCalls[0].slice(1), [10, 45, 100, 50]);
});

test('customIcon DrawItemPreview resolves real target character and avoids cross-player mix-up', () => {
    const hooks = {};
    const hookManager = { hookFunction: (name, priority, fn) => { hooks[name] = fn; } };
    const drawCalls = [];
    const defaultDraws = [];
    class FakeImage {
        naturalWidth = 100;
        naturalHeight = 100;
        handlers = {};
        addEventListener(name, cb) { this.handlers[name] = cb; }
        set src(v) {
            this.assignedSrc = v;
            this.handlers.load?.();
        }
    }
    const other = { MemberNumber: 202, Name: 'Other', Appearance: [] };
    let currentChar = other;
    const { api, context, player } = session({
        Image: FakeImage,
        CharacterGetCurrent: () => currentChar,
        DrawItemPreview: () => {},
        DrawImageResize: (...args) => { defaultDraws.push(args); return true; },
        MainCanvas: { drawImage: (...args) => drawCalls.push(args) },
    });
    const s = api.settings.getSettings();
    s.allowedDomains = ['example.com'];
    s.urlLoadMode = 'whitelist';
    s.imagesEnabled = true;
    s.playerLoadScope = 'all';

    const miscItem = (textures, iconLayer = 0) => {
        const it = item(textures);
        it.Asset.Group = { Name: 'ItemMisc' };
        it.Property.IconLayer = iconLayer;
        return it;
    };

    const markReady = (url) => {
        const imgRes = api.utils.getCorsImage(url, undefined, true);
        assert.equal(imgRes.loaded, true);
        return imgRes.img;
    };

    const playerUrl = 'https://example.com/player-misc.png';
    const otherUrl = 'https://example.com/other-misc.png';
    const otherUpdatedUrl = 'https://example.com/other-misc-v2.png';
    const craftUrl = 'https://example.com/craft-misc.png';
    const nextUrl = 'https://example.com/struggle-next.png';

    // 先完成全部静态图缓存加载，再标记动图探测为失败，避免同步测试里无 fetch 时占满下载并发槽位
    markReady(playerUrl);
    const otherImg = markReady(otherUrl);
    const otherUpdatedImg = markReady(otherUpdatedUrl);
    const craftImg = markReady(craftUrl);
    const nextImg = markReady(nextUrl);
    for (const url of [playerUrl, otherUrl, otherUpdatedUrl, craftUrl, nextUrl]) {
        const anim = api.images.getAnimatedImage(url, undefined, true);
        anim.loaded = true;
        anim.failed = true;
    }

    const playerMisc = miscItem([{ TextureURL: playerUrl }], 0);
    const otherMisc = miscItem([
        { TextureURL: otherUrl },
        { TextureURL: otherUpdatedUrl },
    ], 0);

    player.Appearance = [playerMisc];
    other.Appearance = [otherMisc];
    context.DialogFocusItem = otherMisc;
    context.CurrentScreen = 'ChatRoom';

    api.customIcon.setupCustomIconHooks(hookManager);

    const invokePreview = (previewItem, passedChar) => {
        drawCalls.length = 0;
        defaultDraws.length = 0;
        hooks.DrawItemPreview([previewItem, passedChar, 0, 0], () => {
            hooks.DrawImageResize(['./default.png', 10, 20, 100, 100], () => {
                defaultDraws.push(['default']);
                return true;
            });
        });
    };

    // 1a. ExtendedItemDrawHeader hardcodes Player as args[1]; must draw other's icon, not player's
    invokePreview(otherMisc, player);
    assert.equal(defaultDraws.length, 0);
    assert.equal(drawCalls.length, 1);
    assert.equal(drawCalls[0][0], otherImg);

    // 1b. After InventoryReplaceAppearance replaces other.Appearance with a new object, still uses other's live item
    const otherMiscLive = miscItem([
        { TextureURL: otherUrl },
        { TextureURL: otherUpdatedUrl },
    ], 1);
    other.Appearance = [otherMiscLive];
    invokePreview(otherMisc, player);
    assert.equal(defaultDraws.length, 0);
    assert.equal(drawCalls.length, 1);
    assert.equal(drawCalls[0][0], otherUpdatedImg);

    // 2. playerLoadScope='self' must evaluate against real target character (other), not hardcoded Player
    s.playerLoadScope = 'self';
    invokePreview(otherMisc, player);
    assert.equal(drawCalls.length, 0);
    assert.equal(defaultDraws.length, 1);

    // 3. Crafting preview must not be blocked by playerLoadScope='self' even when CraftingPreview lacks MemberNumber
    const craftMisc = miscItem([{ TextureURL: craftUrl }], 0);
    context.CurrentScreen = 'Crafting';
    context.CraftingPreview = { Appearance: [craftMisc] };
    currentChar = context.CraftingPreview;
    context.DialogFocusItem = craftMisc;
    invokePreview(craftMisc, player);
    assert.equal(defaultDraws.length, 0);
    assert.equal(drawCalls.length, 1);
    assert.equal(drawCalls[0][0], craftImg);

    // 4. Non-focused item (e.g. DialogStruggleNextItem) must not be replaced by worn item in same slot
    s.playerLoadScope = 'all';
    context.CurrentScreen = 'ChatRoom';
    currentChar = other;
    context.DialogFocusItem = otherMiscLive;
    const nextMisc = miscItem([{ TextureURL: nextUrl }], 0);
    invokePreview(nextMisc, other);
    assert.equal(defaultDraws.length, 0);
    assert.equal(drawCalls.length, 1);
    assert.equal(drawCalls[0][0], nextImg);
});

test('customIcon integrates with handleSlotAction, PropertyData validation, Crafting overlay, and v8 import/export', async () => {
    const { api, context, player } = session();
    const target = context.DialogFocusItem = item([
        { TextureURL: 'https://example.com/a.png' },
        { TextureURL: 'https://example.com/b.png' },
    ]);
    player.Appearance = [target];
    context.CraftingPreview = { Appearance: [target] };
    context.CraftingSelectedItem = { ItemProperty: {} };

    // Toggle icon on layer 1, then toggle off
    api.list.handleSlotAction(target, {}, 'icon', 1);
    assert.equal(target.Property.IconLayer, 1);
    assert.equal(api.serverSync.overlayCraftingProperties(target), true);
    assert.equal(context.CraftingSelectedItem.ItemProperty.IconLayer, 1);

    // Deleting active icon layer resets IconLayer to -1
    api.shared.state.deleteMode = true;
    api.list.handleSlotAction(target, {}, 'delete', 1);
    assert.equal(target.Property.IconLayer, -1);
    api.shared.state.deleteMode = false;

    // PropertyData.IconLayer validation
    const PropertyData = {};
    context.PropertyData = PropertyData;
    context.PropertyDataEntry = class { constructor(name, def, opts) { Object.assign(this, opts); } };
    api.propertyCompat.registerScaPropertyData();
    const own = { asset: { Name: api.constants.ASSET_NAME } };
    assert.deepEqual(JSON.parse(JSON.stringify(PropertyData.IconLayer.validate(3, own))), { status: 'ok', value: 3 });
    assert.deepEqual(JSON.parse(JSON.stringify(PropertyData.IconLayer.validate(null, own))), { status: 'ok', value: -1 });
    assert.equal(PropertyData.IconLayer.validate(api.constants.MAX_TEXTURE_COUNT, own).status, 'error');
    assert.equal(PropertyData.IconLayer.validate(1.2, own).status, 'error');

    // Crafting whitelist includes IconLayer
    const propResult = { properties: new Set() };
    let getBundleHook = null;
    context.ItemPropertiesGetBundleProperties = () => propResult;
    api.propertyCompat.setupCraftingPropertyCompat({ hookFunction: (name, priority, fn) => { getBundleHook = fn; } });
    getBundleHook([target, {}], () => propResult);
    assert.equal(propResult.properties.has('IconLayer'), true);

    // v8 export/import (overwrite & append mapping)
    target.Property.Textures = [texture('https://example.com/a.png'), texture('https://example.com/b.png')];
    target.Property.IconLayer = 1;
    let clipboardText = '';
    context.navigator = {
        clipboard: {
            writeText: async text => { clipboardText = text; },
            readText: async () => clipboardText,
        },
    };
    api.importer.exportConfig(target);
    await new Promise(resolve => setImmediate(resolve));
    const exported = JSON.parse(clipboardText);
    assert.equal(exported.iconLayer, 1);

    const overwriteTarget = item([]);
    context.DialogFocusItem = overwriteTarget;
    player.Appearance = [overwriteTarget];
    await api.importer.importConfig(overwriteTarget, 'overwrite');
    assert.equal(overwriteTarget.Property.IconLayer, 1);

    // Append into an item with 1 existing layer (no icon): source index 1 maps to target index 2
    const appendTarget = item([texture('https://example.com/existing.png')]);
    appendTarget.Property.IconLayer = -1;
    context.DialogFocusItem = appendTarget;
    player.Appearance = [appendTarget];
    await api.importer.importConfig(appendTarget, 'append');
    assert.equal(appendTarget.Property.IconLayer, 2);
});

test('imageTrim crops transparent margins preserving aspect ratio and falls back safely on tainted canvas', () => {
    // Pure buffer tests
    const makeRgba = (w, h, fillRect) => {
        const data = new Uint8ClampedArray(w * h * 4);
        if (fillRect) {
            for (let y = fillRect.y; y < fillRect.y + fillRect.h; y++) {
                for (let x = fillRect.x; x < fillRect.x + fillRect.w; x++) {
                    data[(y * w + x) * 4 + 3] = 255;
                }
            }
        }
        return data;
    };

    let tainted = false;
    const drawCalls = [];
    const makeFakeCanvas = () => ({
        width: 0,
        height: 0,
        getContext: () => ({
            drawImage: (...args) => drawCalls.push(args),
            getImageData: (x, y, w, h) => {
                if (tainted) throw new Error('SecurityError: tainted canvas');
                return { data: makeRgba(w, h, { x: 20, y: 40, w: 60, h: 20 }) };
            },
        }),
        toDataURL: () => 'data:image/png;base64,TRIMMED',
    });

    class FakeImage {
        naturalWidth = 100;
        naturalHeight = 100;
        handlers = {};
        addEventListener(name, cb) { this.handlers[name] = cb; }
        set src(v) { this.handlers.load?.(); }
    }

    const { api, context } = session({
        Image: FakeImage,
        document: {
            createElement: tag => tag === 'canvas' ? makeFakeCanvas() : {},
            querySelectorAll: () => [],
        },
    });

    // computeOpaqueBounds
    assert.equal(api.imageTrim.computeOpaqueBounds(makeRgba(10, 10, null), 10, 10), null);
    assert.deepEqual(
        JSON.parse(JSON.stringify(api.imageTrim.computeOpaqueBounds(makeRgba(100, 100, { x: 20, y: 40, w: 60, h: 20 }), 100, 100))),
        { x: 20, y: 40, width: 60, height: 20 },
    );

    // expandBoundsWithPadding clamps and sets trimmed flag
    assert.deepEqual(
        JSON.parse(JSON.stringify(api.imageTrim.expandBoundsWithPadding({ x: 0, y: 0, width: 100, height: 100 }, 100, 100))),
        { x: 0, y: 0, width: 100, height: 100, trimmed: false },
    );
    const padded = api.imageTrim.expandBoundsWithPadding({ x: 20, y: 40, width: 60, height: 20 }, 100, 100, 0.03);
    assert.equal(padded.trimmed, true);
    assert.equal(padded.x, 18);
    assert.equal(padded.y, 38);
    assert.equal(padded.width, 64);
    assert.equal(padded.height, 24);

    // drawTrimmedFitted uses 9-arg drawImage preserving aspect ratio when trimmed
    const ctxCalls = [];
    const targetCtx = { drawImage: (...args) => ctxCalls.push(args) };
    const trimmedImg = { naturalWidth: 100, naturalHeight: 100 };
    assert.equal(api.imageTrim.drawTrimmedFitted(targetCtx, trimmedImg, 0, 0, 128, 128), true);
    assert.equal(ctxCalls.length, 1);
    assert.equal(ctxCalls[0].length, 9, 'trimmed draw uses source crop rectangle');
    assert.deepEqual(ctxCalls[0].slice(1, 5), [18, 38, 64, 24]);
    assert.deepEqual(ctxCalls[0].slice(5), [0, 40, 128, 48]);

    // Tainted canvas falls back to 5-arg drawImage without throwing
    tainted = true;
    ctxCalls.length = 0;
    const taintedImg = { naturalWidth: 100, naturalHeight: 100 };
    assert.equal(api.imageTrim.drawTrimmedFitted(targetCtx, taintedImg, 10, 20, 100, 50), true);
    assert.equal(ctxCalls.length, 1);
    assert.equal(ctxCalls[0].length, 5, 'tainted fallback uses untrimmed 5-arg drawImage');
    assert.deepEqual(ctxCalls[0].slice(1), [35, 20, 50, 50]);

    // DOM icon auto-trimming uses trimmed data URL when image loads cleanly
    tainted = false;
    const s = api.settings.getSettings();
    s.allowedDomains = ['example.com'];
    const domImg = { src: './default.png', dataset: {}, style: {}, onerror: null, getAttribute: () => './default.png' };
    assert.equal(api.customIcon.applyDomIconToImage(domImg, 'https://example.com/part.png', './default.png'), true);
    assert.equal(domImg.src, 'data:image/png;base64,TRIMMED');
    assert.equal(domImg.style.objectFit, 'contain');

    // Also updates a second button immediately from cache without re-downloading
    const domImg2 = { src: './default.png', dataset: {}, style: {}, onerror: null, getAttribute: () => './default.png' };
    assert.equal(api.customIcon.applyDomIconToImage(domImg2, 'https://example.com/part.png', './default.png'), true);
    assert.equal(domImg2.src, 'data:image/png;base64,TRIMMED');
    void context;
});

test('ColorizeMode validation, readiness comparison, import/export colors, and editPanel controls', async () => {
    const { api, context, player } = session();
    context.DrawButton = () => {};
    context.DrawText = () => {};
    context.DrawHoverElements = [];

    // 1. Validation & ActionSettings override & renderParamsEqual
    const cleanDefault = api.validation.sanitizeTexture({ TextureURL: 'https://example.com/a.png' });
    assert.equal(cleanDefault.ColorizeMode, 'multiply');
    const cleanInvalid = api.validation.sanitizeTexture({ ColorizeMode: 'bogus' });
    assert.equal(cleanInvalid.ColorizeMode, 'multiply');
    const withAction = api.validation.sanitizeTexture({
        TextureURL: 'https://example.com/a.png',
        ColorizeMode: 'hue',
        ActionSettings: {
            'BaseUpper+Kneel': { enabled: true, ColorizeMode: 'bc' },
            'BaseUpper+Spread': { enabled: true, ColorizeMode: 'invalid' }
        }
    });
    assert.equal(withAction.ColorizeMode, 'hue');
    assert.equal(withAction.ActionSettings['BaseUpper+Kneel'].ColorizeMode, 'bc');
    assert.equal(withAction.ActionSettings['BaseUpper+Spread'].ColorizeMode, 'multiply');
    assert.equal(api.renderer.resolvePoseParams(withAction, ['BaseUpper', 'Kneel']).ColorizeMode, 'bc');
    assert.equal(api.renderer.resolvePoseParams(withAction, ['BaseUpper', 'BaseLower']).ColorizeMode, 'hue');
    assert.equal(
        api.readiness.renderParamsEqual(
            { ...api.constants.DEFAULT_TEXTURE, ColorizeMode: 'multiply' },
            { ...api.constants.DEFAULT_TEXTURE, ColorizeMode: 'overlay' }
        ),
        false
    );

    // 2. Export/import colors (overwrite & append with slot mapping)
    const makeItem = (textures, colors) => ({
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemMisc' }, ColorableLayerCount: api.constants.MAX_TEXTURE_COUNT },
        Color: colors,
        Property: { ...api.constants.DEFAULT_PROPS, Textures: textures }
    });
    const source = makeItem(
        [
            { ...api.constants.DEFAULT_TEXTURE, TextureURL: 'https://example.com/a.png' },
            { ...api.constants.DEFAULT_TEXTURE, TextureURL: 'https://example.com/b.png' }
        ],
        ['#ff00aa', '#00bbcc', 'Default']
    );
    let clipboardText = '';
    context.navigator = {
        clipboard: {
            writeText: async text => { clipboardText = text; },
            readText: async () => clipboardText
        }
    };
    context.DialogFocusItem = source;
    player.Appearance = [source];
    api.importer.exportConfig(source);
    await new Promise(resolve => setImmediate(resolve));
    const exported = JSON.parse(clipboardText);
    assert.deepEqual(exported.colors, ['#FF00AA', '#00BBCC']);

    const overwriteTarget = makeItem([], Array(api.constants.MAX_TEXTURE_COUNT).fill('Default'));
    context.DialogFocusItem = overwriteTarget;
    player.Appearance = [overwriteTarget];
    await api.importer.importConfig(overwriteTarget, 'overwrite');
    assert.equal(overwriteTarget.Color[0], '#FF00AA');
    assert.equal(overwriteTarget.Color[1], '#00BBCC');
    assert.equal(overwriteTarget.Color[2], 'Default');

    const appendTarget = makeItem(
        [{ ...api.constants.DEFAULT_TEXTURE, TextureURL: 'https://example.com/keep.png' }],
        Array(api.constants.MAX_TEXTURE_COUNT).fill('Default')
    );
    appendTarget.Color[0] = '#112233';
    context.DialogFocusItem = appendTarget;
    player.Appearance = [appendTarget];
    await api.importer.importConfig(appendTarget, 'append');
    assert.equal(appendTarget.Color[0], '#112233');
    assert.equal(appendTarget.Color[1], '#FF00AA');
    assert.equal(appendTarget.Color[2], '#00BBCC');

    // 3. editPanel mode cycling, swatch reset, and cancel restore
    const editItem = makeItem(
        [{ ...api.constants.DEFAULT_TEXTURE, TextureURL: 'https://example.com/a.png', ColorizeMode: 'multiply' }],
        ['#AA5500', 'Default']
    );
    context.DialogFocusItem = editItem;
    player.Appearance = [editItem];
    api.shared.state.currentView = 'list';
    api.shared.state.currentEditTexture = 0;
    api.shared.state.tempTextureData = JSON.parse(JSON.stringify(editItem.Property.Textures[0]));
    api.shared.state.originalEditTexture = JSON.parse(JSON.stringify(editItem.Property.Textures[0]));
    api.shared.state.originalEditLayerColor = '#AA5500';
    api.shared.state.actionSwitchMode = false;

    const hit = (x, y, w, h, tx, ty) => tx >= x && tx <= x + w && ty >= y && ty <= y + h;
    let mx = api.constants.COLORIZE_MODE_BTN_X + 5;
    let my = api.constants.COLORIZE_MODE_BTN_Y + 5;
    context.MouseIn = (x, y, w, h) => hit(x, y, w, h, mx, my);
    assert.equal(api.editor.handleColorizeControlsClick(editItem, 0), true);
    assert.equal(api.shared.state.tempTextureData.ColorizeMode, 'color');

    mx = api.constants.COLORIZE_SWATCH_BTN_X + 5;
    my = api.constants.COLORIZE_SWATCH_BTN_Y + 5;
    assert.equal(api.editor.handleColorizeControlsClick(editItem, 0), true);
    assert.equal(editItem.Color[0], 'Default');

    // Cancel restores originalEditLayerColor
    api.list.returnToListFromSubview();
    assert.equal(editItem.Color[0], '#AA5500');
    assert.equal(api.shared.state.originalEditLayerColor, undefined);

    // 4. Crafting preview syncs Color string (expanded to MAX_TEXTURE_COUNT=18 slots)
    context.CraftingSelectedItem = { ItemProperty: {}, Color: '' };
    api.serverSync.overlayCraftingProperties(editItem);
    assert.equal(
        context.CraftingSelectedItem.Color,
        ['#AA5500', ...Array(api.constants.MAX_TEXTURE_COUNT - 1).fill('Default')].join(',')
    );

    // 5. Color controls are relocated cleanly below LayerPriority and left of pose bar
    const priorityField = api.constants.BAR_FIELDS.find(f => f.id === api.constants.FIELD_PRIORITY);
    assert.ok(api.constants.COLOR_ROW_Y > priorityField.y + api.constants.STEPPER_INPUT_H - 1);
    assert.ok(api.constants.COLORIZE_MODE_BTN_Y > api.constants.COLOR_ROW_Y);
    assert.ok(api.constants.COLORIZE_SWATCH_BTN_X + api.constants.COLORIZE_SWATCH_BTN_W <= api.constants.POSE_EDIT_TOGGLE_X);
    assert.ok(api.constants.COLORIZE_MODE_BTN_X + api.constants.COLORIZE_MODE_BTN_W <= api.constants.POSE_EDIT_TOGGLE_X);
});

test('editPanel color picker and setupColorizeHooks throttle dragging and restore full quality', async () => {
    const scheduled = [];
    let nextTimerId = 1;
    const { api, context, player } = session({
        setTimeout(fn, ms) {
            const entry = { id: nextTimerId++, fn, ms, cleared: false };
            scheduled.push(entry);
            return entry.id;
        },
        clearTimeout(id) {
            const entry = scheduled.find(t => t.id === id);
            if (entry) entry.cleared = true;
        },
    });
    const runTimers = ms => {
        for (const entry of [...scheduled]) {
            if (!entry.cleared && entry.ms <= ms) {
                entry.cleared = true;
                entry.fn();
            }
        }
    };
    const elements = new Map();
    const listeners = new Map();
    const makeEl = (id, type, value = '') => {
        const el = {
            id, type, value, placeholder: '', disabled: false,
            style: {},
            classList: { add() {}, remove() {} },
            addEventListener(evt, fn) {
                if (!listeners.has(`${id}:${evt}`)) listeners.set(`${id}:${evt}`, []);
                listeners.get(`${id}:${evt}`).push(fn);
            },
            remove() { elements.delete(id); },
        };
        elements.set(id, el);
        return el;
    };
    const fire = (id, evt) => {
        for (const fn of listeners.get(`${id}:${evt}`) || []) fn();
    };
    context.document = {
        activeElement: null,
        head: { appendChild() {} },
        createElement: tag => ({ tag, id: '', textContent: '', style: {} }),
        getElementById: id => elements.get(id) || null,
    };
    context.ElementCreateInput = (id, type, value) => makeEl(id, type, value);
    context.ElementPosition = () => {};

    const loadCalls = [];
    context.CharacterLoadCanvas = c => {
        loadCalls.push({ c, interactive: api.shared.state._colorPreviewActive });
    };

    const editItem = {
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemMisc' }, ColorableLayerCount: api.constants.MAX_TEXTURE_COUNT },
        Color: Array(api.constants.MAX_TEXTURE_COUNT).fill('Default'),
        Property: { ...api.constants.DEFAULT_PROPS, Textures: [{ ...api.constants.DEFAULT_TEXTURE, TextureURL: 'https://example.com/a.png' }] },
    };
    player.Appearance = [editItem];
    context.DialogFocusItem = editItem;
    api.shared.state.currentView = 'list';
    api.shared.state.currentEditTexture = 0;
    api.shared.state.tempTextureData = JSON.parse(JSON.stringify(editItem.Property.Textures[0]));
    api.shared.state._editInputsReady = false;
    api.editor.createEditPanelDomInputs();

    // First input triggers throttled interactive preview
    const picker = elements.get(api.constants.FIELD_COLOR_PICKER);
    const hex = elements.get(api.constants.FIELD_COLOR_HEX);
    picker.value = '#ff1122';
    fire(api.constants.FIELD_COLOR_PICKER, 'input');
    assert.equal(editItem.Color[0], '#FF1122');
    assert.equal(hex.value, '#FF1122');
    assert.equal(api.shared.state._colorPreviewActive, true);
    assert.equal(loadCalls.length, 1);
    assert.equal(loadCalls[0].interactive, true);

    // Immediate second drag event within 120ms is throttled (no extra sync render)
    picker.value = '#00aa55';
    fire(api.constants.FIELD_COLOR_PICKER, 'input');
    assert.equal(editItem.Color[0], '#00AA55');
    assert.equal(loadCalls.length, 1);

    // Releasing picker (change event) cancels throttle and renders full resolution immediately
    fire(api.constants.FIELD_COLOR_PICKER, 'change');
    assert.equal(api.shared.state._colorPreviewActive, false);
    assert.equal(loadCalls.length, 2);
    assert.equal(loadCalls[1].interactive, false);

    // Hex text input can reset to Default
    hex.value = '';
    fire(api.constants.FIELD_COLOR_HEX, 'change');
    assert.equal(editItem.Color[0], 'Default');
    assert.equal(api.shared.state._colorPreviewActive, false);

    // setupColorizeHooks throttles BC native ItemColor drags only for SCA asset
    let hookedFn = null;
    const baseLoadCalls = [];
    const baseLoad = ([c]) => baseLoadCalls.push({ c, interactive: api.shared.state._colorPreviewActive });
    api.renderer.setupColorizeHooks({
        hookFunction(name, prio, fn) {
            if (name === 'CharacterLoadCanvas') hookedFn = fn;
        },
    });
    assert.ok(hookedFn);

    // Non-SCA item passes straight through untouched
    context.ItemColorItem = { Asset: { Name: 'OtherItem' } };
    context.ItemColorCharacter = player;
    context.DialogMenuMode = 'colorItem';
    hookedFn([player], baseLoad);
    assert.equal(baseLoadCalls.length, 1);
    assert.equal(baseLoadCalls[0].interactive, false);

    // SCA native color palette drag burst throttles subsequent calls and marks interactive=true
    context.ItemColorItem = editItem;
    baseLoadCalls.length = 0;
    hookedFn([player], baseLoad); // isolated first click -> full quality
    assert.equal(baseLoadCalls.length, 1);
    assert.equal(baseLoadCalls[0].interactive, false);
    hookedFn([player], baseLoad); // burst within 120ms -> throttled
    assert.equal(baseLoadCalls.length, 1);
    assert.equal(api.shared.state._colorPreviewActive, true);

    // Trailing timer (220ms) clears preview flag and runs full-resolution redraw
    runTimers(api.colorize.COLORIZE_PREVIEW_FINAL_DELAY_MS);
    assert.equal(api.shared.state._colorPreviewActive, false);
    assert.ok(baseLoadCalls.length >= 2);
    assert.equal(baseLoadCalls.at(-1).interactive, false);
    api.editor.removeEditPanelInputs();
});

test('palettePanel overview supports batch/per-layer color and mode, pagination, snapshot rollback, save, and cached thumbnails', async () => {
    const { api, context, player } = session();
    const hit = (x, y, w, h, tx, ty) => tx >= x && tx <= x + w && ty >= y && ty <= y + h;
    let mx = 0;
    let my = 0;
    context.MouseIn = (x, y, w, h) => hit(x, y, w, h, mx, my);
    context.DrawButton = () => {};
    context.DrawText = () => {};
    context.DrawTextFit = () => {};
    context.DrawHoverElements = [];
    context.DrawImageResize = () => {};

    let synced = 0;
    context.ChatRoomCharacterItemUpdate = () => { synced++; };
    context.ChatRoomCharacterUpdate = () => {};
    context.ServerPlayerAppearanceSync = () => {};
    context.CharacterLoadCanvas = () => {};

    const textures = Array.from({ length: 6 }, (_, i) => ({
        ...api.constants.DEFAULT_TEXTURE,
        Alias: `图层${i + 1}`,
        TextureURL: `https://example.com/${i}.png`,
        ColorizeMode: i === 0 ? 'hue' : 'multiply',
        ActionSettings: i === 0 ? { 'BaseUpper+Kneel': { enabled: true, ColorizeMode: 'hue' } } : {},
    }));
    const target = {
        Asset: { Name: api.constants.ASSET_NAME, Group: { Name: 'ItemMisc' }, ColorableLayerCount: api.constants.MAX_TEXTURE_COUNT },
        Color: ['#111111', ...Array(api.constants.MAX_TEXTURE_COUNT - 1).fill('Default')],
        Property: { ...api.constants.DEFAULT_PROPS, Textures: textures },
    };
    player.Appearance = [target];
    context.DialogFocusItem = target;

    // 1. Clicking PALETTE_OPEN_BTN on main list view opens palette overview and captures snapshot
    api.shared.state.currentView = 'list';
    api.shared.state.currentEditTexture = -1;
    mx = api.constants.PALETTE_OPEN_BTN.x + 10;
    my = api.constants.PALETTE_OPEN_BTN.y + 10;
    api.list.handleTextureListClick(target, {});
    assert.equal(api.shared.state.currentView, 'palette');
    assert.ok(api.shared.state.originalPaletteSnapshot);

    // 2. Batch color change updates all configured layers (leaves unused slots Default)
    api.palettePanel.applyPaletteColorAll(target, '#ff4488', { interactive: false });
    assert.equal(target.Color[0], '#FF4488');
    assert.equal(target.Color[5], '#FF4488');
    assert.equal(target.Color[6], 'Default');

    // 3. Batch mode change updates all layers and existing ActionSettings ColorizeMode entries
    const entries = api.palettePanel.getConfiguredLayers(target);
    assert.equal(api.palettePanel.getUniformPaletteMode(entries), null);
    api.palettePanel.applyPaletteModeAll(target, 'bc');
    assert.equal(api.palettePanel.getUniformPaletteMode(entries), 'bc');
    assert.equal(target.Property.Textures[0].ActionSettings['BaseUpper+Kneel'].ColorizeMode, 'bc');
    assert.equal(target.Property.Textures[5].ColorizeMode, 'bc');

    // 4. Pagination moves to page 2 (index 5 is row 0 on page 2)
    const L = api.palettePanel.PALETTE_LAYOUT;
    mx = L.nextBtn.x + 10;
    my = L.nextBtn.y + 10;
    assert.equal(api.palettePanel.handlePaletteOverviewClick(target), true);
    assert.equal(api.shared.state.palettePage, 1);

    // Row 0 on page 2 is layer index 5: cycle mode & reset color
    mx = L.rowMode.x + 10;
    my = L.rowStartY + L.rowMode.offsetY + 10;
    assert.equal(api.palettePanel.handlePaletteOverviewClick(target), true);
    assert.equal(target.Property.Textures[5].ColorizeMode, 'off');

    mx = L.rowReset.x + 10;
    my = L.rowStartY + L.rowReset.offsetY + 10;
    assert.equal(api.palettePanel.handlePaletteOverviewClick(target), true);
    assert.equal(target.Color[5], 'Default');

    // 5. Cancel restores both original Color and ColorizeMode (including ActionSettings)
    mx = L.cancelBtn.x + 10;
    my = L.cancelBtn.y + 10;
    assert.equal(api.palettePanel.handlePaletteOverviewClick(target), true);
    assert.equal(api.shared.state.currentView, 'list');
    assert.equal(target.Color[0], '#111111');
    assert.equal(target.Color[5], 'Default');
    assert.equal(target.Property.Textures[0].ColorizeMode, 'hue');
    assert.equal(target.Property.Textures[0].ActionSettings['BaseUpper+Kneel'].ColorizeMode, 'hue');
    assert.equal(target.Property.Textures[5].ColorizeMode, 'multiply');

    // 6. Re-open, edit, and Save syncs to server and clears snapshot
    api.palettePanel.openPaletteOverview(target);
    api.palettePanel.applyPaletteColorAll(target, '#00ccff', { interactive: false });
    mx = L.saveBtn.x + 10;
    my = L.saveBtn.y + 10;
    assert.equal(api.palettePanel.handlePaletteOverviewClick(target), true);
    assert.equal(api.shared.state.currentView, 'list');
    assert.equal(api.shared.state.originalPaletteSnapshot, null);
    assert.equal(target.Color[0], '#00CCFF');
    assert.ok(synced >= 1);

    // 7. Thumbnail cache reuses tinted canvas for identical (img, size, hex, mode)
    const mainDraws = [];
    context.MainCanvas = {
        drawImage: (...args) => mainDraws.push(args),
        save() {}, restore() {}, fillRect() {}, strokeRect() {},
    };
    let createdCanvases = 0;
    context.document = {
        createElement: () => {
            createdCanvases++;
            return {
                width: 0, height: 0,
                getContext: () => ({
                    clearRect() {},
                    drawImage() {},
                    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255), width: w, height: h }),
                    putImageData() {},
                }),
            };
        },
    };
    const img = { naturalWidth: 64, naturalHeight: 64 };
    assert.equal(api.palettePanel.drawLayerThumbnail(img, 10, 20, 56, '#FF0000', 'multiply'), true);
    const countAfterFirst = createdCanvases;
    assert.equal(api.palettePanel.drawLayerThumbnail(img, 10, 20, 56, '#FF0000', 'multiply'), true);
    assert.equal(createdCanvases, countAfterFirst, 'tinted thumbnail canvas must be cached per image/color/mode');
    assert.equal(mainDraws.length, 2);

    // 8. returnToListFromSubview also restores snapshot if dialog closed via exit icon
    api.palettePanel.openPaletteOverview(target);
    api.palettePanel.applyPaletteColorAll(target, '#abcdef', { interactive: false });
    api.list.returnToListFromSubview();
    assert.equal(target.Color[0], '#00CCFF');
});

test('resolved character params cache invalidates on in-place field edits', () => {
    const { api, player } = session();
    const texture = api.validation.sanitizeTexture({
        TextureURL: 'https://example.com/a.png',
        OffsetX: 1,
        Visible: true,
        ColorizeMode: 'multiply',
    });
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: false }).OffsetX, 1);
    texture.OffsetX = 2;
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: false }).OffsetX, 2);
    texture.Visible = false;
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: false }).Visible, false);
    texture.ColorizeMode = 'off';
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: false }).ColorizeMode, 'off');
    texture.ActionSettings = { Blink: { enabled: true, OffsetX: 9 } };
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: false }).OffsetX, 2);
    assert.equal(api.renderer.resolveCharacterParams(texture, player, { blink: true }).OffsetX, 9);
});
