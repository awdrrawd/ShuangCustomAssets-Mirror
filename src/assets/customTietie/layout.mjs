/**
 * 《自定义贴贴》渲染几何（纯函数，供单测）
 *
 * BC 的 DrawCharacter(C, X, Y, Zoom) 以「底部中心」为锚点：
 *   角色画布点 (px, py) 会落在屏幕 (X + (px-250)*Zoom, Y + (py-1000)*Zoom)
 * 因此要让成员的「对齐点」(px, py) 落在 frame 位置，需要反解出 X/Y。
 */
const SPRITE_W = 500;
const SPRITE_H = 1000;
const SPRITE_CX = SPRITE_W / 2;
const SPRITE_CY = SPRITE_H;

/**
 * @param {{X:number,Y:number,Zoom:number}} anchor 组长的自然绘制坐标（即组长底部中心）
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
