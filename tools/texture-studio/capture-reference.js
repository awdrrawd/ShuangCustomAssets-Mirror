/**
 * Runs on the Bondage Club page (login screen or in-game).
 * Builds a default body model from the client's own assets, renders the
 * 500x1000 visible character canvas for one or all poses, and downloads PNGs.
 *
 * No game assets are bundled with the studio; this script only uses the
 * assets already loaded by the player's client.
 */
async function SCACaptureReference(mode = "current", options = {}) {
    const POSES = [
        "BaseUpper+BaseLower", "BaseUpper+LegsClosed", "BaseUpper+Kneel", "BaseUpper+KneelingSpread", "BaseUpper+Spread",
        "Yoked+BaseLower", "Yoked+LegsClosed", "Yoked+Kneel", "Yoked+KneelingSpread", "Yoked+Spread",
        "OverTheHead+BaseLower", "OverTheHead+LegsClosed", "OverTheHead+Kneel", "OverTheHead+KneelingSpread", "OverTheHead+Spread",
        "BackBoxTie+BaseLower", "BackBoxTie+LegsClosed", "BackBoxTie+Kneel", "BackBoxTie+KneelingSpread", "BackBoxTie+Spread",
        "BackElbowTouch+BaseLower", "BackElbowTouch+LegsClosed", "BackElbowTouch+Kneel", "BackElbowTouch+KneelingSpread", "BackElbowTouch+Spread",
        "BackCuffs+BaseLower", "BackCuffs+LegsClosed", "BackCuffs+Kneel", "BackCuffs+KneelingSpread", "BackCuffs+Spread",
        "Hogtied", "AllFours"
    ];
    const UPPER = ["BaseUpper", "Yoked", "OverTheHead", "BackBoxTie", "BackElbowTouch", "BackCuffs"];
    const LOWER = ["BaseLower", "LegsClosed", "Kneel", "KneelingSpread", "Spread"];
    const FULL = ["Hogtied", "AllFours"];
    const WIDTH = 500;
    const HEIGHT = 1000;
    const size = options.bodySize || "Normal";
    const height = options.height || "H1000";
    // Body/face/hair groups copied when using the current player's appearance.
    const BODY_GROUPS = new Set([
        "Height", "BodyStyle", "BodyUpper", "ArmsLeft", "ArmsRight", "HandsLeft", "HandsRight",
        "BodyLower", "HairFront", "HairBack", "Eyebrows", "Eyes", "Eyes2", "Mouth",
        "Nipples", "Pussy", "Head"
    ]);
    const defaultBody = [
        ["BodyUpper", size], ["BodyLower", size],
        ["ArmsLeft", ""], ["ArmsRight", ""], ["HandsLeft", ""], ["HandsRight", ""],
        ["Head", "Default"],
        ["Eyes", "Eyes1"], ["Eyes2", "Eyes1"], ["Eyebrows", "Eyebrows1"], ["Mouth", "Regular"],
        ["HairFront", "HairFront1"], ["HairBack", "HairNone"], ["BodyStyle", "Original"],
        ["Height", height], ["Nipples", "Nipples1"], ["Pussy", "Pussy1"]
    ];
    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
    const mappingFor = key => {
        const parts = key.split("+");
        return parts.length === 2 ? { BodyUpper: parts[0], BodyLower: parts[1] } : { BodyFull: key };
    };
    const currentPoseKey = () => {
        const C = (typeof CharacterGetCurrent === "function" && CharacterGetCurrent())
            || (typeof Player !== "undefined" ? Player : null);
        const drawPose = C?.DrawPose || [];
        const full = drawPose.find(pose => FULL.includes(pose));
        if (full) return full;
        const upper = drawPose.find(pose => UPPER.includes(pose));
        const lower = drawPose.find(pose => LOWER.includes(pose));
        if (upper && lower) return `${upper}+${lower}`;
        return upper || lower || "BaseUpper+BaseLower";
    };

    if (typeof CharacterLoadSimple !== "function"
        || typeof CharacterLoadCanvas !== "function"
        || typeof CharacterAppearanceSetItem !== "function"
        || typeof AssetGroup === "undefined") {
        alert("请在 Bondage Club 游戏页面（登录页或游戏内）运行这个脚本。");
        return null;
    }

    const progress = document.createElement("div");
    Object.assign(progress.style, {
        position: "fixed", left: "12px", bottom: "12px", zIndex: "2147483647",
        maxWidth: "420px", padding: "10px 14px", borderRadius: "8px",
        background: "rgba(10, 16, 24, .94)", color: "rgb(230, 237, 243)",
        border: "1px solid rgb(60, 74, 92)", font: "13px sans-serif",
        lineHeight: "1.5", whiteSpace: "pre-wrap"
    });
    progress.textContent = "SCA 参考图：准备默认模型…";
    document.body.appendChild(progress);

    let directory = null;
    if (mode === "all" && !options.preview && typeof window.showDirectoryPicker === "function") {
        try {
            directory = await window.showDirectoryPicker({ mode: "readwrite" });
        } catch (error) {
            if (error?.name === "AbortError") {
                progress.remove();
                return null;
            }
            directory = null;
        }
    }

    let C = null;
    const results = [];
    try {
        C = CharacterLoadSimple(`SCA_REFERENCE_${Date.now()}`);
        const player = typeof Player !== "undefined" ? Player : null;
        const playerBody = options.playerAppearance && player?.Appearance
            ? player.Appearance.filter(item => item.Asset?.Group?.Name && BODY_GROUPS.has(item.Asset.Group.Name))
            : [];
        if (playerBody.length >= 5) {
            for (const item of playerBody) {
                try { CharacterAppearanceSetItem(C, item.Asset.Group.Name, item.Asset, item.Color ?? null); } catch { /* optional group */ }
            }
        } else {
            for (const [groupName, assetName] of defaultBody) {
                const group = AssetGroup.find(item => item.Name === groupName);
                const asset = group?.Asset.find(item => item.Name === assetName) || group?.Asset[0];
                if (!asset) continue;
                try { CharacterAppearanceSetItem(C, groupName, asset, null); } catch { /* optional group */ }
            }
        }
        C.HeightModifier = 0;
        C.HeightRatio = 1;

        const keys = options.poses || (mode === "all" ? POSES : [currentPoseKey()]);
        // Character canvases are 500x(1000 + overflows); the visible 1000px region starts at the upper overflow.
        // Do not derive this from C.Canvas before the first CharacterLoadCanvas call - it is still null then.
        const srcY = typeof CanvasUpperOverflow === "number" ? CanvasUpperOverflow : 700;
        const alphaStats = canvas => {
            const data = canvas.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT).data;
            let count = 0, minX = WIDTH, minY = HEIGHT, maxX = -1, maxY = -1;
            for (let y = 0; y < HEIGHT; y++) {
                for (let x = 0; x < WIDTH; x++) {
                    if (data[(y * WIDTH + x) * 4 + 3] > 8) {
                        count++;
                        if (x < minX) minX = x;
                        if (x > maxX) maxX = x;
                        if (y < minY) minY = y;
                        if (y > maxY) maxY = y;
                    }
                }
            }
            return { alphaCount: count, bounds: count ? [minX, minY, maxX, maxY] : null };
        };
        const sourceAlphaCount = () => {
            const ctx = C.Canvas?.getContext("2d");
            if (!ctx) return 0;
            const data = ctx.getImageData(0, srcY, C.Canvas.width, HEIGHT).data;
            let count = 0;
            for (let i = 3; i < data.length; i += 4) if (data[i] > 8) count++;
            return count;
        };

        for (let index = 0; index < keys.length; index++) {
            const key = keys[index];
            progress.textContent = `SCA 参考图：${index + 1} / ${keys.length}\n${key}`;
            C.PoseMapping = mappingFor(key);
            C.ActivePoseMapping = { ...C.PoseMapping };
            let last = -1;
            let stable = 0;
            for (let attempt = 0; attempt < 20; attempt++) {
                CharacterLoadCanvas(C);
                await sleep(attempt === 0 ? 1500 : 180);
                const count = sourceAlphaCount();
                if (count > 0 && count === last) stable++;
                else stable = 0;
                last = count;
                if (stable >= 3) break;
            }
            if (last === 0) {
                await sleep(1000);
                CharacterLoadCanvas(C);
                await sleep(300);
            }
            const canvas = document.createElement("canvas");
            canvas.width = WIDTH;
            canvas.height = HEIGHT;
            canvas.getContext("2d").drawImage(C.Canvas, 0, srcY, C.Canvas.width, HEIGHT, 0, 0, WIDTH, HEIGHT);
            results.push({ key, canvas, ...alphaStats(canvas) });
        }

        if (options.preview) {
            progress.remove();
            return results.map(({ key, alphaCount, bounds }) => ({ key, width: WIDTH, height: HEIGHT, alphaCount, bounds }));
        }

        progress.textContent = "SCA 参考图：保存 PNG…";
        for (const item of results) {
            const blob = await new Promise(resolve => item.canvas.toBlob(resolve, "image/png"));
            if (!blob) continue;
            const name = `bc-ref-${item.key}.png`;
            if (directory) {
                const handle = await directory.getFileHandle(name, { create: true });
                const writable = await handle.createWritable();
                await writable.write(blob);
                await writable.close();
            } else {
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement("a");
                anchor.href = url;
                anchor.download = name;
                document.body.appendChild(anchor);
                anchor.click();
                anchor.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
                await sleep(250);
            }
        }
        progress.textContent = `SCA 参考图：完成 ${results.length} 张。\n文件名含姿势键，导入工坊时会自动绑定。`;
        setTimeout(() => progress.remove(), 5000);
        return results.map(({ key, alphaCount, bounds }) => ({ key, alphaCount, bounds }));
    } catch (error) {
        progress.textContent = `SCA 参考图失败：${error?.message || error}`;
        console.error("[SCA reference capture]", error);
        setTimeout(() => progress.remove(), 8000);
        return null;
    } finally {
        if (C && typeof CharacterDelete === "function") {
            try { CharacterDelete(C, true); } catch { /* game already removed it */ }
        }
    }
}
