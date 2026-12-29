import { sanitizeTexture, isRecord } from "../assets/textureValidation.js";
import { compactActionSettings } from "./actionCompaction.mjs";
import { MAX_TEXTURE_COUNT, ASSET_NAME } from "../assets/constants.js";
import { state } from "../assets/state.js";
import { getSettings, SETTINGS_KEY } from "./settingsStorage.js";
export { SETTINGS_KEY } from "./settingsStorage.js";
import { Logger } from "./utils.js";
import { readBackupRecord, writeBackupRecord } from "./backupStore.js";

/** BC 的 Player.Crafting 槽位上限 */
export const CRAFT_SLOT_LIMIT = 200;
/** 旧版保存订制/外观备份的 ExtensionSettings key，仅用于迁移后清空 */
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

/** Portable backup contains saved appearance/Craft data, not downloaded image binaries. */
export async function exportPlayerBackup() {
    await restorePlayerData();
    backupAppearance();
    backupCrafts();
    await writeQueue;
    return { type: BACKUP_TYPE, ...clone(backupState) };
}

export async function importPlayerBackup(raw) {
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
        property.Textures = property.Textures.map(value => {
            if (value === null) return null;
            const cleaned = sanitizeTexture(value);
            cleaned.ActionSettings = compactActionSettings(cleaned);
            return cleaned;
        });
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
    // Validate every record before replacing the IndexedDB snapshot or live equipment.
    await writeBackupRecord(Player.MemberNumber, backup);
    readyMember = null;
    await restorePlayerData();
}

/** Update only after restoration. Login sanitation must never replace a good backup with an empty list. */
export function backupAppearance(committed = false) {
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

export function countCustomTextureCrafts() {
    if (typeof Player === "undefined" || !Array.isArray(Player?.Crafting)) return 0;
    return Player.Crafting.reduce((count, craft) => count + (craft?.Item === ASSET_NAME ? 1 : 0), 0);
}

export function backupCrafts() {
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
            pendingAppearance.push(saved); // Keep conflicts recoverable; never replace another equipped item.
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

export function restorePlayerData() {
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

export function setupPersistence(HookManager) {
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

export function persistenceAssetsReady() {
    // BC's initial index predates late-loaded custom assets.
    if (typeof CraftingAssetsPopulate === "function" && typeof CraftingAssets !== "undefined") {
        CraftingAssets = CraftingAssetsPopulate();
    }
    assetsReady = true;
    return restorePlayerData();
}
