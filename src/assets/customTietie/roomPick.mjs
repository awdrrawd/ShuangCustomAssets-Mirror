/**
 * 《自定义贴贴》房间点选：纯函数，供单测。
 *
 * BC 的房间点击只认每个人「原本的格子」（MouseIn(charX, charY, space, 1000 * zoom)），
 * 贴贴把身体画到别处后，点身体点不到人。这里用同一份格子 + 实际画出来的身体几何，
 * 决定「现在点下去会选到谁」，同时给悬停光圈和点击转发使用，两者永远一致。
 */
import { geometryLocalPoint, geometryQuad } from "./layout.mjs";

const SPRITE_W = 500;
const SPRITE_H = 1000;

/** 点是否落在（可能旋转过的）身体矩形内 */
export function insideGeometry(geo, x, y) {
    if (!geo.rotation) {
        return x >= geo.x && x <= geo.x + geo.w && y >= geo.y && y <= geo.y + geo.h;
    }
    const p = geometryLocalPoint(geo, x, y);
    return p.x >= geo.x && p.x <= geo.x + geo.w && p.y >= geo.y && p.y <= geo.y + geo.h;
}

function insideSlot(slot, x, y) {
    return x >= slot.x && x <= slot.x + slot.w && y >= slot.y && y <= slot.y + slot.h;
}

/**
 * 屏幕点 → 身体来源画布的像素坐标。逆向还原 DrawImageEx 的做法：
 * 先反向旋转（围绕目标矩形中心），再在目标矩形内按 Mirror/Invert 翻转，最后映射到 SourcePos。
 * @returns {{px:number, py:number}|null} 落在目标矩形外时为 null
 */
export function screenToSource(body, x, y) {
    const g = body.geometry;
    let px = x;
    let py = y;
    if (g.rotation) {
        const p = geometryLocalPoint(g, x, y);
        px = p.x;
        py = p.y;
    }
    let u = (px - g.x) / g.w;
    let v = (py - g.y) / g.h;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    if (body.mirror) u = 1 - u;
    if (body.invert) v = 1 - v;
    const s = body.source;
    return { px: s.x + u * s.w, py: s.y + v * s.h };
}

/**
 * 点选目标：和 AEE 一样看「画面上实际看到的像素」。
 * 由前往后（绘制顺序）找第一个在该点不透明的身体——前面的人挡住后面的人，
 * 但前面人物的透明处点得到后面的人（A 的头叠在 B 头上：点头是 A，点 B 的身体是 B）。
 * 所有房间里画出来的人物都参与遮挡；只有本页格子里的人可被选取。
 * 整个点都是透明时，退回「游标在被位移成员的原本格子」：让你指着原位也能知道是谁。
 *
 * @param {(body:object, x:number, y:number)=>boolean} alphaAt 该点此身体是否不透明（读不到像素时应回 true）
 * @returns {{id:number, via:"pixel"|"slot", body:object, slot:object}|null}
 */
export function resolveVisualTarget(x, y, slots, bodies, alphaAt, slotMap = null) {
    const slotById = slotMap ?? new Map(slots.map(s => [s.id, s]));
    for (let i = bodies.length - 1; i >= 0; i--) {
        const body = bodies[i];
        const slot = slotById.get(body.id);
        if (!slot || !insideGeometry(body.geometry, x, y)) continue;
        if (alphaAt(body, x, y)) return { id: body.id, via: "pixel", body, slot };
    }
    const own = slots.find(s => insideSlot(s, x, y));
    if (!own) return null;
    const body = bodies.find(b => b.id === own.id && b.displaced);
    return body ? { id: own.id, via: "slot", body, slot: own } : null;
}

/** 游标所在的 BC 原生格子（BC 自己會把點擊交給這個人） */
export function nativeSlotAt(x, y, slots, slotMap = null) {
    if (slotMap) {
        for (const slot of slotMap.values()) if (insideSlot(slot, x, y)) return slot;
    }
    return slots.find(s => insideSlot(s, x, y)) ?? null;
}

/**
 * 身体实际画出的位置是否偏离原生槽位（其他模组摆出的贴贴/位移）。
 * 只比较左上角：BC 正常绘制时 DrawCharacter 的 X/Y 就是槽位左上角。
 */
export function bodyAwayFromSlot(geometry, slot, tolerance = 2) {
    return !!geometry && !!slot
        && (Math.abs(geometry.x - slot.x) > tolerance || Math.abs(geometry.y - slot.y) > tolerance);
}

/** 這一下點擊要不要由我們接手：視覺上選到的人和 BC 原生會選的人不同時才接手 */
export function shouldRedirectClick(target, nativeSlot) {
    return !!target && target.via === "pixel" && target.id !== (nativeSlot?.id ?? null);
}

/**
 * 屏幕点 → 角色画布局部坐标（0..500 × 0..1000，未缩放），供 BC 的
 * ChatRoomCharacterViewClickCharacter(…, ClickX, ClickY) 判断名字区（ClickY > 900）。
 * 旋转用反向旋转还原，镜像/反转用 DrawImageEx 的同一方向还原。
 */
export function bodyLocalClick(body, x, y) {
    const g = body.geometry;
    const p = geometryLocalPoint(g, x, y);
    let lx = ((p.x - g.x) / g.w) * SPRITE_W;
    let ly = ((p.y - g.y) / g.h) * SPRITE_H;
    lx = Math.min(SPRITE_W, Math.max(0, lx));
    ly = Math.min(SPRITE_H, Math.max(0, ly));
    if (body.mirror) lx = SPRITE_W - lx;
    if (body.invert) ly = SPRITE_H - ly;
    return { x: lx, y: ly };
}

/**
 * 描边用的变换：把来源画布按 DrawImageEx 的方式（SourcePos → 目标矩形，再翻转、旋转）画出来所需的参数。
 * 回传 [a,b,c,d,e,f]（Canvas setTransform 形式），在 (0,0)-(source.w,source.h) 的来源空间里绘制。
 */
export function bodyDrawMatrix(body) {
    const g = body.geometry;
    const sx = g.w / body.source.w * (body.mirror ? -1 : 1);
    const sy = g.h / body.source.h * (body.invert ? -1 : 1);
    const cx = g.x + g.w / 2;
    const cy = g.y + g.h / 2;
    const rad = ((g.rotation || 0) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    // 来源点 (px,py) → 目标矩形内的位置（含翻转）→ 绕 (g.pivotX,g.pivotY) 旋转
    const ox = cx - (body.source.x + body.source.w / 2) * sx;
    const oy = cy - (body.source.y + body.source.h / 2) * sy;
    const a = sx * cos;
    const b = sx * sin;
    const c = -sy * sin;
    const d = sy * cos;
    const e = g.pivotX + (ox - g.pivotX) * cos - (oy - g.pivotY) * sin;
    const f = g.pivotY + (ox - g.pivotX) * sin + (oy - g.pivotY) * cos;
    return [a, b, c, d, e, f];
}

/**
 * 哪个贴贴节点该套用身体变换（镜像/反转/旋转）。
 * 只有两种情况才套用：外观预览（previewNodes）、或正在画房间角色视图。
 * 其余画面（交互对话框、资料页、衣柜等）即使 frameModel 还留着上一帧的残值也不套用。
 */
export function bodyTransformNode(id, { previewNodes, frameModel, inRoomDraw }) {
    if (previewNodes) return previewNodes.get(id) ?? null;
    if (inRoomDraw) return frameModel?.byMember?.get(id) ?? null;
    return null;
}
