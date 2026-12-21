/**
 * Mask alpha boundary tracing (pure JS, no DOM).
 *
 * Input is an alpha-only grid; edges follow opaque-pixel borders, so output
 * loops are deterministic and can be cached per mask image for outline drawing.
 */

function normalizeThreshold(value) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(255, number)) : 8;
}

function dedupeConsecutive(points) {
    const out = [];
    for (const point of points) {
        const last = out[out.length - 1];
        if (!last || last[0] !== point[0] || last[1] !== point[1]) out.push(point);
    }
    return out;
}

function pointSegmentDistance(point, a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    if (dx === 0 && dy === 0) return Math.hypot(point[0] - a[0], point[1] - a[1]);
    const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point[0] - (a[0] + t * dx), point[1] - (a[1] + t * dy));
}

function simplifyOpen(points, epsilon) {
    if (points.length <= 2) return points;
    const keep = new Uint8Array(points.length);
    keep[0] = 1;
    keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length) {
        const [start, end] = stack.pop();
        if (end <= start + 1) continue;
        let furthest = -1;
        let maxDistance = epsilon;
        for (let i = start + 1; i < end; i++) {
            const distance = pointSegmentDistance(points[i], points[start], points[end]);
            if (distance > maxDistance) {
                maxDistance = distance;
                furthest = i;
            }
        }
        if (furthest > 0) {
            keep[furthest] = 1;
            stack.push([start, furthest], [furthest, end]);
        }
    }
    return points.filter((_, index) => keep[index]);
}

/** Simplify a closed loop (no duplicate closing point) with Ramer-Douglas-Peucker. */
export function simplifyClosedLoop(points, epsilon = 0.9) {
    const clean = dedupeConsecutive(points || []);
    if (clean.length <= 3) return clean;
    const last = clean[clean.length - 1];
    if (clean.length > 3 && last[0] === clean[0][0] && last[1] === clean[0][1]) clean.pop();
    if (clean.length <= 3) return clean;
    let far = 1;
    let farDistance = -1;
    for (let i = 1; i < clean.length; i++) {
        const distance = Math.hypot(clean[i][0] - clean[0][0], clean[i][1] - clean[0][1]);
        if (distance > farDistance) {
            farDistance = distance;
            far = i;
        }
    }
    if (farDistance <= epsilon) return [clean[0]];
    const first = simplifyOpen(clean.slice(0, far + 1), epsilon);
    const second = simplifyOpen([...clean.slice(far), clean[0]], epsilon);
    return [...first.slice(0, -1), ...second.slice(0, -1)];
}

/**
 * Trace opaque regions in an alpha grid into closed pixel-coordinate loops.
 * Points strictly follow pixel boundaries then get simplified to `epsilon`
 * pixels. Coordinates are in `[0,width] x [0,height]` (SVG/canvas pixel space).
 * @param {ArrayLike<number>} alpha - One alpha value per pixel (0..255).
 * @param {number} width
 * @param {number} height
 * @param {{ threshold?: number, epsilon?: number }} [options]
 * @returns {Array<Array<[number, number]>>}
 */
export function traceAlphaContours(alpha, width, height, options = {}) {
    if (!alpha || !(width > 0) || !(height > 0)) return [];
    const threshold = normalizeThreshold(options.threshold);
    const epsilon = Number.isFinite(Number(options.epsilon)) ? Math.max(0, Number(options.epsilon)) : 0.9;
    const stride = width + 1;
    /** @type {Map<number, number[]>} */
    const edges = new Map();
    const addEdge = (x1, y1, x2, y2) => {
        const start = y1 * stride + x1;
        const end = y2 * stride + x2;
        const list = edges.get(start);
        if (list) list.push(end);
        else edges.set(start, [end]);
    };
    const opaque = (x, y) => x >= 0 && x < width && y >= 0 && y < height
        && Number(alpha[y * width + x]) >= threshold;
    let edgeCount = 0;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (!opaque(x, y)) continue;
            if (!opaque(x, y - 1)) { addEdge(x, y, x + 1, y); edgeCount++; }
            if (!opaque(x + 1, y)) { addEdge(x + 1, y, x + 1, y + 1); edgeCount++; }
            if (!opaque(x, y + 1)) { addEdge(x + 1, y + 1, x, y + 1); edgeCount++; }
            if (!opaque(x - 1, y)) { addEdge(x, y + 1, x, y); edgeCount++; }
        }
    }
    if (!edges.size) return [];
    const loops = [];
    const maxSteps = Math.max(8, edgeCount * 2 + 8);
    while (edges.size) {
        const startEntry = edges.entries().next().value;
        if (!startEntry) break;
        const [startKey, startList] = startEntry;
        const firstEnd = startList.pop();
        if (!startList.length) edges.delete(startKey);
        const startX = startKey % stride;
        const startY = Math.floor(startKey / stride);
        const path = [[startX, startY]];
        let current = firstEnd;
        let steps = 0;
        while (current !== undefined && steps++ < maxSteps) {
            const x = current % stride;
            const y = Math.floor(current / stride);
            if (x === startX && y === startY) break;
            path.push([x, y]);
            const list = edges.get(current);
            if (!list || !list.length) break;
            let next;
            if (list.length === 1) {
                next = list.pop();
            } else {
                const previous = path[path.length - 2] || [startX, startY];
                const dx = x - previous[0];
                const dy = y - previous[1];
                let bestIndex = 0;
                let bestScore = -Infinity;
                for (let i = 0; i < list.length; i++) {
                    const candidate = list[i];
                    const cx = candidate % stride;
                    const cy = Math.floor(candidate / stride);
                    const cxDir = cx - x;
                    const cyDir = cy - y;
                    const cross = dx * cyDir - dy * cxDir;
                    const dot = dx * cxDir + dy * cyDir;
                    const score = dot < 0 ? -100 : Math.atan2(cross, dot);
                    if (score > bestScore) {
                        bestScore = score;
                        bestIndex = i;
                    }
                }
                next = list.splice(bestIndex, 1)[0];
            }
            if (!list.length) edges.delete(current);
            current = next;
        }
        if (path.length >= 3) {
            const simplified = simplifyClosedLoop(path, epsilon);
            if (simplified.length >= 3) loops.push(simplified);
        }
    }
    return loops;
}
