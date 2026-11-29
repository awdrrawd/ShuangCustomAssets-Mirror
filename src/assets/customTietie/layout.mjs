/**
 * 《自定义贴贴》渲染几何（纯函数，供单测）
 *
 * BC 的 DrawCharacter(C, X, Y, Zoom) 把 X/Y 当角色画布左上角：
 *   角色画布点 (px, py) 会落在屏幕 (X + px*Zoom, Y + py*Zoom)
 * 组锚点使用的是「组长自然绘制坐标（左上角）」，默认对齐点 (250,1000) = 脚底中心。
 */
const SPRITE_W = 500;
const SPRITE_H = 1000;
const SPRITE_CX = SPRITE_W / 2;
const SPRITE_CY = SPRITE_H;

/**
 * @param {{X:number,Y:number,Zoom:number}} anchor 组长的自然绘制坐标（角色画布左上角）
 * @param {{dx:number,dy:number,zoom:number,px:number,py:number}} member 成员帧参数
 */
export function frameOf(anchor, member) {
    const zoom = anchor.Zoom * member.zoom;
    const frameX = anchor.X + member.dx * anchor.Zoom;
    const frameY = anchor.Y + member.dy * anchor.Zoom;
    return {
        X: frameX - (member.px - SPRITE_CX) * zoom,
        Y: frameY - (member.py - SPRITE_CY) * zoom,
        Zoom: zoom,
    };
}

/** 默认帧参数（全员同心：dx=dy=0、zoom=1、脚底中心对齐） */
export function defaultFrame() {
    return { dx: 0, dy: 0, zoom: 1, px: SPRITE_CX, py: SPRITE_CY };
}

/** 角色画布的视觉中心 X（不是左上角 X） */
export function frameCenterX(frame) {
    return frame.X + SPRITE_CX * frame.Zoom;
}

/** 归一化到 -180..180；180 保留为 180，不跳成 -180 */
export function normalizeAngle(value) {
    const n = Number(value) || 0;
    const wrapped = ((Math.round(n) % 360) + 360) % 360;
    return wrapped > 180 ? wrapped - 360 : wrapped;
}

/** 角色画布内某个对齐点在屏幕上的坐标（旋转中心） */
export function pivotOf(frame, member) {
    const px = Number.isFinite(member?.px) ? member.px : SPRITE_CX;
    const py = Number.isFinite(member?.py) ? member.py : SPRITE_CY;
    return { x: frame.X + px * frame.Zoom, y: frame.Y + py * frame.Zoom };
}

/**
 * 成员在屏幕上的轴向包围盒。旋转后仍返回 AABB，供选框和命中测试使用；
 * 旋转中心是对齐点 pivot，和实际绘制一致。
 */
export function memberBox(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const h = SPRITE_H * frame.Zoom;
    const rotation = Number(member?.rotation) || 0;
    if (!rotation) return { x: frame.X, y: frame.Y, w, h };
    const pivot = pivotOf(frame, member);
    const rad = rotation * Math.PI / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of [
        [frame.X, frame.Y],
        [frame.X + w, frame.Y],
        [frame.X, frame.Y + h],
        [frame.X + w, frame.Y + h],
    ]) {
        const dx = x - pivot.x;
        const dy = y - pivot.y;
        const rx = pivot.x + dx * cos - dy * sin;
        const ry = pivot.y + dx * sin + dy * cos;
        minX = Math.min(minX, rx);
        minY = Math.min(minY, ry);
        maxX = Math.max(maxX, rx);
        maxY = Math.max(maxY, ry);
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** 选框上方的旋转手柄位置；靠近屏幕顶部时夹住，避免手柄画到画布外 */
export function rotationHandle(box) {
    return {
        x: box.x + box.w / 2,
        y: Math.max(18, box.y - 28),
        r: 11,
    };
}

/** BC 房间格子的中心 X：CharX + Space / 2（不是角色画布中心） */
export function slotCenterX(charX, charCount, viewWidth = 1000) {
    const space = charCount >= 2 ? viewWidth / Math.min(charCount, 5) : viewWidth / 2;
    return charX + space / 2;
}


