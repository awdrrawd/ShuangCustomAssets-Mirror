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

/**
 * 计算组块插入下标：整组放在组长所在页的「第一排中心」，不再粘着 1 号位。
 * 人数不超过一排时居中放在第一排；超过一排时在整页内居中。
 * @param {number} leaderIdx 组长在当前列表里的下标（决定页）
 * @param {number} blockLength 组块人数
 * @param {number} restLength 移出组块后剩余人数
 * @param {number} pageSize 每页人数（默认 10：两排）
 * @param {number} rowSize 每排人数（BC 固定 5）
 * @returns {number}
 */
export function blockInsertIndex(leaderIdx, blockLength, restLength, pageSize, rowSize = 5) {
    const pageStart = Math.floor(leaderIdx / pageSize) * pageSize;
    const total = restLength + blockLength;
    if (blockLength <= rowSize) {
        const slots = Math.max(1, Math.min(rowSize, total));
        const start = Math.floor((slots - blockLength + 1) / 2);
        return Math.min(pageStart + start, restLength);
    }
    const start = Math.max(0, Math.floor((pageSize - blockLength) / 2));
    return Math.min(pageStart + start, restLength);
}

/** 默认帧参数（全员同心：dx=dy=0、zoom=1、脚底中心对齐） */
export function defaultFrame() {
    return { dx: 0, dy: 0, zoom: 1, px: SPRITE_CX, py: SPRITE_CY };
}
