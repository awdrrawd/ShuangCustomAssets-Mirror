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
const BOX_CENTER_PY = SPRITE_H / 2;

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

/**
 * 旋转视觉上围绕的中心点：永远是贴图框自身的几何中心（500×1000 画布的正中间，
 * 250,500），跟"对齐点"（脚底/胸口，见 dialog.js 的 PIVOTS，只用于 frameOf 决定
 * 多人贴贴怎么堆叠对齐）是两个独立的概念。以前这里曾经复用对齐点当旋转中心，
 * 导致贴图绕着脚底/胸口这类偏离几何中心的点旋转，视觉上像钟摆一样甩出去，而不是
 * 绕自己的中心转——这里改为固定点，彻底跟对齐点脱钩，不接受 member 参数。
 * @param {{X:number,Y:number,Zoom:number}} frame
 */
export function rotationCenterOf(frame) {
    return { x: frame.X + SPRITE_CX * frame.Zoom, y: frame.Y + BOX_CENTER_PY * frame.Zoom };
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

/** 成员旋转后的四个角（左上、右上、右下、左下），选框跟随这个四边形；旋转始终围绕画布自身中心 */
export function memberQuad(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const h = SPRITE_H * frame.Zoom;
    const center = rotationCenterOf(frame);
    const rotation = Number(member?.rotation) || 0;
    return [
        [frame.X, frame.Y],
        [frame.X + w, frame.Y],
        [frame.X + w, frame.Y + h],
        [frame.X, frame.Y + h],
    ].map(([x, y]) => rotatePoint(x, y, center, rotation));
}

/**
 * 成员画布中心在屏幕上的位置，用于缩放拖拽。
 * 旋转现在永远围绕这个点本身转，所以它不会随旋转角度或对齐点改变——
 * 这里直接等于 rotationCenterOf(frame)，不再需要 member 参数或旋转计算。
 */
export function memberCenter(frame) {
    return rotationCenterOf(frame);
}

/** 把屏幕坐标反向旋转回未旋转的角色画布坐标，用于旋转选框命中；旋转中心同 memberQuad */
export function memberLocalPoint(frame, member, x, y) {
    return rotatePoint(x, y, rotationCenterOf(frame), -(Number(member?.rotation) || 0));
}

/** 选框上方的旋转手柄位置；随成员旋转，始终在画布上边缘外侧，围绕画布自身中心转 */
export function rotationHandle(frame, member) {
    const w = SPRITE_W * frame.Zoom;
    const center = rotationCenterOf(frame);
    const point = rotatePoint(
        frame.X + w / 2,
        frame.Y - 28,
        center,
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

/**
 * 组锚点：按当前页上排可见组员的格子中心均值计算。
 * 只依赖 BC 本帧给出的真实格子参数，不依赖按绘制顺序累积的缓存，避免首帧
 * 锚点只含已画到的成员导致第一个组员先画在原生槽位再跳回组位置。
 * @param {{idx:number,charX:number,charY:number,space:number,zoom:number}} firstSlot
 *   当前页首个（下标最小）组员在 ChatRoomCharacterViewLoopCharacters 回调里的参数
 * @param {number[]} memberIndices 当前页全部可见组员在绘制列表中的下标
 * @param {number} [perRow] 每排格子数（BC 固定 5）
 * @returns {{X:number,Y:number,Zoom:number}|null}
 */
export function groupAnchorFromSlots(firstSlot, memberIndices, perRow = 5) {
    if (!firstSlot || !Array.isArray(memberIndices) || !memberIndices.length) return null;
    if (!Number.isFinite(firstSlot.idx) || !Number.isFinite(firstSlot.space)) return null;
    const minIdx = Math.min(...memberIndices);
    if (firstSlot.idx !== minIdx) return null;
    const row = Math.floor(minIdx / perRow);
    const firstRow = memberIndices.filter(i => Math.floor(i / perRow) === row);
    if (!firstRow.length) return null;
    // 同一排内相邻格子的 CharX 差值恒等于 Space（CenterChatrooms 的行偏移整排相同）
    const center = i => firstSlot.charX
        + (i - firstSlot.idx) * firstSlot.space
        + firstSlot.space / 2;
    return {
        X: firstRow.reduce((sum, i) => sum + center(i), 0) / firstRow.length,
        Y: firstSlot.charY,
        Zoom: firstSlot.zoom,
    };
}

/**
 * 多按钮等分一段总宽度：返回每个按钮的宽度，以及相邻按钮左边界之间的横向步进
 * （宽度+间距）。用于排布数量可变的选项按钮（如对话框里的旋转对齐点预设），
 * 保证整排正好占满 totalWidth、按钮数量变化时也不会互相重叠或超出边界。
 * @param {number} totalWidth - 整排按钮可用的总宽度
 * @param {number} count - 按钮数量
 * @param {number} [gap] - 相邻按钮之间的间距（px）
 * @returns {{btnW: number, step: number}}
 */
export function equalButtonLayout(totalWidth, count, gap = 14) {
    if (!Number.isFinite(count) || count <= 0) return { btnW: 0, step: 0 };
    const btnW = (totalWidth - gap * (count - 1)) / count;
    return { btnW, step: btnW + gap };
}


