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

/**
 * 从自然槽位里取第一排平均锚点（跨行时只用最上面一排）。
 * @param {{X:number,Y:number,Zoom:number}[]} slots
 */
export function firstRowAnchor(slots) {
    if (!slots.length) return null;
    const firstY = Math.min(...slots.map(s => s.Y));
    const firstRow = slots.filter(s => Math.abs(s.Y - firstY) <= 1);
    if (!firstRow.length) return null;
    return {
        X: firstRow.reduce((s, p) => s + p.X, 0) / firstRow.length,
        Y: firstY,
        Zoom: firstRow.reduce((s, p) => s + p.Zoom, 0) / firstRow.length,
    };
}

/** 组完全不在当前页时，以第一排锚点算整组居中的 shiftX */
export function pageTransform(members, anchor) {
    const frames = members.map(member => frameOf(anchor, member));
    const centerX = frames.reduce((s, f) => s + f.X, 0) / frames.length;
    return { anchor, shiftX: anchor.X - centerX };
}
