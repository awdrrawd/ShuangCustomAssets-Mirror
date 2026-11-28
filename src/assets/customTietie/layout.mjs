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
 * 计算组块插入下标：整组尽量放在同一可见页，并在该页第一排居中。
 *
 * BC 房间只有两页：offset=0 显示前 10 人，offset=10 显示后 10 人，两页可以重叠。
 * 小人数组优先放进两页的交集，这样翻页时两边都能看到完整组，不会一半在第一页、
 * 一半在第二页；放不进交集时再选组长所在页。
 * @param {number} leaderIdx 组长在当前列表里的下标
 * @param {number} blockLength 组块人数
 * @param {number} total 房间总人数
 * @param {number} pageSize 每页人数（BC 房间 10）
 * @param {number} rowSize 每排人数（BC 房间 5）
 * @returns {number}
 */
export function blockInsertIndex(leaderIdx, blockLength, total, pageSize = 10, rowSize = 5) {
    const first = { start: 0, end: Math.min(pageSize, total) };
    const last = { start: Math.max(0, total - pageSize), end: total };
    const interStart = Math.max(first.start, last.start);
    const interEnd = Math.min(first.end, last.end);
    const fits = (start, end) => end - start >= blockLength;
    const rowStartLast = Math.max(0, total - pageSize);
    const firstRowFirst = { start: 0, end: Math.min(rowSize, total) };
    const firstRowLast = { start: rowStartLast, end: Math.min(rowStartLast + rowSize, total) };
    const rowInterStart = Math.max(firstRowFirst.start, firstRowLast.start);
    const rowInterEnd = Math.min(firstRowFirst.end, firstRowLast.end);

    // 不超过一排时优先放进「两页第一排的交集」，翻页都能在顶排看到完整组
    if (blockLength <= rowSize) {
        let rowRange = null;
        if (fits(rowInterStart, rowInterEnd)) rowRange = { start: rowInterStart, end: rowInterEnd };
        else if (leaderIdx < first.end && fits(firstRowFirst.start, firstRowFirst.end)) rowRange = firstRowFirst;
        else if (fits(firstRowLast.start, firstRowLast.end)) rowRange = firstRowLast;
        else if (fits(firstRowFirst.start, firstRowFirst.end)) rowRange = firstRowFirst;
        if (rowRange) {
            const len = rowRange.end - rowRange.start;
            const start = rowRange.start + Math.floor((len - blockLength + 1) / 2);
            return Math.max(0, Math.min(start, total - blockLength));
        }
    }

    let range;
    if (fits(interStart, interEnd)) {
        range = { start: interStart, end: interEnd }; // 两页交集：翻页都完整
    } else if (leaderIdx < first.end && fits(first.start, first.end)) {
        range = first; // 组长在第一页
    } else if (fits(last.start, last.end)) {
        range = last; // 组长在第二页
    } else if (fits(first.start, first.end)) {
        range = first;
    } else {
        range = first;
    }

    const rangeLen = range.end - range.start;
    const start = range.start + Math.floor((rangeLen - blockLength) / 2);
    return Math.max(0, Math.min(start, total - blockLength));
}

/** 默认帧参数（全员同心：dx=dy=0、zoom=1、脚底中心对齐） */
export function defaultFrame() {
    return { dx: 0, dy: 0, zoom: 1, px: SPRITE_CX, py: SPRITE_CY };
}
