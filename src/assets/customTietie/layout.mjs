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

export function rotatePoint(x, y, pivot, degrees) {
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

/** 成员旋转后的四个角（左上、右上、右下、左下），选框跟随这个四边形 */
export function memberQuad(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const h = SPRITE_H * frame.Zoom;
    const pivot = pivotOf(frame, member);
    const rotation = Number(member?.rotation) || 0;
    return [
        [frame.X, frame.Y],
        [frame.X + w, frame.Y],
        [frame.X + w, frame.Y + h],
        [frame.X, frame.Y + h],
    ].map(([x, y]) => rotatePoint(x, y, pivot, rotation));
}

/** 成员画布中心在屏幕上的位置（旋转后），用于缩放拖拽 */
export function memberCenter(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const h = SPRITE_H * frame.Zoom;
    return rotatePoint(
        frame.X + w / 2,
        frame.Y + h / 2,
        pivotOf(frame, member),
        Number(member?.rotation) || 0,
    );
}

/** 把屏幕坐标反向旋转回未旋转的角色画布坐标，用于旋转选框命中 */
export function memberLocalPoint(frame, member, x, y) {
    return rotatePoint(x, y, pivotOf(frame, member), -(Number(member?.rotation) || 0));
}

/** 选框上方的旋转手柄位置；随成员旋转，始终在画布上边缘外侧 */
export function rotationHandle(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const pivot = pivotOf(frame, member);
    const point = rotatePoint(
        frame.X + w / 2,
        frame.Y - 28,
        pivot,
        Number(member?.rotation) || 0,
    );
    return { ...point, r: 11 };
}

/** 从实际 DrawImageEx 目标矩形生成的几何：旋转中心、选框四边形 */
export function geometryQuad(geo) {
    const pivot = { x: geo.pivotX, y: geo.pivotY };
    return [
        [geo.x, geo.y],
        [geo.x + geo.w, geo.y],
        [geo.x + geo.w, geo.y + geo.h],
        [geo.x, geo.y + geo.h],
    ].map(([x, y]) => rotatePoint(x, y, pivot, geo.rotation || 0));
}

export function geometryLocalPoint(geo, x, y) {
    return rotatePoint(x, y, { x: geo.pivotX, y: geo.pivotY }, -(geo.rotation || 0));
}

export function geometryCenter(geo) {
    return rotatePoint(
        geo.x + geo.w / 2,
        geo.y + geo.h / 2,
        { x: geo.pivotX, y: geo.pivotY },
        geo.rotation || 0,
    );
}

export function geometryHandle(geo) {
    const point = rotatePoint(
        geo.x + geo.w / 2,
        geo.y - 28,
        { x: geo.pivotX, y: geo.pivotY },
        geo.rotation || 0,
    );
    return { ...point, r: 11 };
}

/** BC 房间格子的中心 X：CharX + Space / 2（不是角色画布中心） */
export function slotCenterX(charX, charCount, viewWidth = 1000) {
    const space = charCount >= 2 ? viewWidth / Math.min(charCount, 5) : viewWidth / 2;
    return charX + space / 2;
}


