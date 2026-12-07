/**
 * 贴贴悬停光圈的离屏合成（房间与设置页预览共用）。
 * 依赖 DOM canvas，不做全局状态；调用方负责提供复用的离屏画布。
 */
import { bodyDrawMatrix } from "./roomPick.mjs";

export const HALO_SAMPLES = 16;

/**
 * 沿 body 实际画出的轮廓合成一圈描边。
 * @param {HTMLCanvasElement} buffer 复用的离屏画布（不足时自动放大）
 * @param {{source:{canvas:HTMLCanvasElement,x:number,y:number,w:number,h:number},geometry:{x:number,y:number,w:number,h:number,pivotX:number,pivotY:number,rotation?:number}}} body
 * @param {{color?:string,width?:number}} style 调用方负责规范化（见 lib/haloStyle.mjs）
 * @param {{width?:number,height?:number}} view 裁剪范围（房间是主画布，预览是预览画布）
 * @returns {{canvas:HTMLCanvasElement,bx:number,by:number,bw:number,bh:number}|null}
 */
export function composeHalo(buffer, body, style, view = {}) {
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
