/**
 * 像素探针：在游戏自己的 canvas 上反复 getImageData 会触发 Chrome 的
 * "Multiple readback operations" 性能提示，而这些 canvas 的 context 已经建好，
 * 无法再补 willReadFrequently。这里统一用一个 1×1、willReadFrequently 的中转画布：
 * 把目标像素 drawImage 过来再读，读取固定在 CPU 画布上。
 * 注意：底层仍是一次像素回读，只是不再直接读游戏画布。
 */
let probe = null;
let probeCtx = null;

/**
 * @param {HTMLCanvasElement|OffscreenCanvas} source
 * @param {number} x 源画布逻辑坐标
 * @param {number} y
 * @returns {Uint8ClampedArray|null} RGBA；源无效或读取失败时为 null
 */
export function readPixel(source, x, y) {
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
