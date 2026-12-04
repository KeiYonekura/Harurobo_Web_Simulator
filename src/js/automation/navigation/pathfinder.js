// v14: A* in the original SVG coordinate system, with swept AABB clearance.
const AutoPath = (() => {
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    function hits(a, b, r) {
        let lo = 0, hi = 1;
        for (const [p, d, min, max] of [[a.x, b.x - a.x, r.x, r.x + r.w], [a.y, b.y - a.y, r.y, r.y + r.h]]) {
            if (Math.abs(d) < 1e-9) {
                if (p < min || p > max)
                    return false;
                continue;
            }
            let t1 = (min - p) / d, t2 = (max - p) / d;
            if (t1 > t2)
                [t1, t2] = [t2, t1];
            lo = Math.max(lo, t1);
            hi = Math.min(hi, t2);
            if (lo > hi)
                return false;
        }
        return true;
    }
    function free(a, b, world) {
        const inside = p => Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= world.minX && p.x <= world.maxX && p.y >= world.minY && p.y <= world.maxY;
        return inside(a) && inside(b) && !world.obstacles.some(r => hits(a, b, r));
    }
    function find(start, goal, world, step = 7) {
        if (!free(goal, goal, world) || !free(start, start, world))
            return null;
        if (free(start, goal, world))
            return [start, goal];
        const nx = Math.floor((world.maxX - world.minX) / step) + 1, ny = Math.floor((world.maxY - world.minY) / step) + 1;
        const n = nx * ny;
        if (n <= 0 || n > 100000)
            return null;
        const point = i => ({ x: world.minX + (i % nx) * step, y: world.minY + Math.floor(i / nx) * step });
        const near = p => { const out = []; const x = Math.round((p.x - world.minX) / step), y = Math.round((p.y - world.minY) / step); for (let j = y - 2; j <= y + 2; j++)
            for (let i = x - 2; i <= x + 2; i++)
                if (i >= 0 && j >= 0 && i < nx && j < ny) {
                    let k = j * nx + i;
                    if (free(p, point(k), world))
                        out.push(k);
                } return out; };
        const g = new Float64Array(n).fill(Infinity), parent = new Int32Array(n).fill(-1), closed = new Uint8Array(n), heap = [];
        const push = (id, f) => { let i = heap.length; heap.push({ id, f }); while (i) {
            let p = (i - 1) >> 1;
            if (heap[p].f <= f)
                break;
            heap[i] = heap[p];
            i = p;
        } heap[i] = { id, f }; };
        const pop = () => { let root = heap[0], v = heap.pop(); if (heap.length) {
            let i = 0;
            while (i * 2 + 1 < heap.length) {
                let j = i * 2 + 1;
                if (j + 1 < heap.length && heap[j + 1].f < heap[j].f)
                    j++;
                if (heap[j].f >= v.f)
                    break;
                heap[i] = heap[j];
                i = j;
            }
            heap[i] = v;
        } return root; };
        const ends = new Set(near(goal));
        if (!ends.size)
            return null;
        for (const i of near(start)) {
            g[i] = distance(start, point(i));
            push(i, g[i] + distance(point(i), goal));
        }
        while (heap.length) {
            const i = pop().id;
            if (closed[i])
                continue;
            closed[i] = 1;
            const p = point(i);
            if (ends.has(i)) {
                const path = [goal];
                for (let j = i; j >= 0; j = parent[j])
                    path.push(point(j));
                path.push(start);
                path.reverse();
                const smooth = [path[0]];
                let a = 0;
                while (a < path.length - 1) {
                    let b = path.length - 1;
                    while (b > a + 1 && !free(path[a], path[b], world))
                        b--;
                    smooth.push(path[b]);
                    a = b;
                }
                return smooth;
            }
            for (let dy = -1; dy <= 1; dy++)
                for (let dx = -1; dx <= 1; dx++) {
                    if (!dx && !dy)
                        continue;
                    const x = i % nx + dx, y = Math.floor(i / nx) + dy;
                    if (x < 0 || x >= nx || y < 0 || y >= ny)
                        continue;
                    const j = y * nx + x;
                    if (closed[j])
                        continue;
                    const q = point(j);
                    const cost = g[i] + distance(p, q);
                    if (cost >= g[j] || !free(p, q, world))
                        continue;
                    g[j] = cost;
                    parent[j] = i;
                    push(j, cost + distance(q, goal));
                }
        }
        return null;
    }
    return { find, free, distance };
})();
