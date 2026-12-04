function autoFoot(r) {
    const pts = getRobotObbCorners(r);
    const round = r.shape === 'round';
    const rad = Math.max(r.widthMm, r.lengthMm) * PX_PER_MM / 2;
    const parts = [round ? { l: -rad, t: -rad, r: rad, b: rad } : { l: Math.min(...pts.map(p => p.x - r.x)), t: Math.min(...pts.map(p => p.y - r.y)), r: Math.max(...pts.map(p => p.x - r.x)), b: Math.max(...pts.map(p => p.y - r.y)) }];
    for (const h of r.frontHolders || []) {
        const f = basketsState.find(b => b.id === h.heldFrontId);
        if (f) {
            const p = getLocalCircleWorldPos(r, h);
            parts.push({ l: p.x - r.x - f.radius, t: p.y - r.y - f.radius, r: p.x - r.x + f.radius, b: p.y - r.y + f.radius });
        }
    }
    if (r.carriedFrontId && !(r.frontHolders || []).some(h => h.heldFrontId === r.carriedFrontId)) {
        const f = basketsState.find(b => b.id === r.carriedFrontId);
        if (f) {
            const a = r.angle * Math.PI / 180, d = (r.lengthMm / 2 + (r.armReachMm || 0) + 170) * PX_PER_MM;
            parts.push({ l: Math.cos(a) * d - f.radius, t: Math.sin(a) * d - f.radius, r: Math.cos(a) * d + f.radius, b: Math.sin(a) * d + f.radius });
        }
    }
    for (const h of r.holders || []) {
        const f = suppliesState.find(b => b.id === h.heldSupplyId)||basketsState.find(b=>b.id===h.heldSupplyId);
        if (f) {
            const p = getHolderWorldPos(r, h);
            parts.push({ l: p.x - r.x - f.radius, t: p.y - r.y - f.radius, r: p.x - r.x + f.radius, b: p.y - r.y + f.radius, supplyId:f.type==='supply'?f.id:null });
        }
    }
    return parts;
}
function autoWorld(r, ignoreId = null, escapeBand = null, sweptParts = null, depositTarget = null, assumedHeld = null) {
    const parts = sweptParts || autoFoot(r), margin = .5, obstacles = [];
    const raw = FIELD_WALLS.filter(w => w.kind === 'enclosure').map(w => ({ ...w }));
    robots.filter(o => o.visible && (duelActive() || o.team === r.team) && o.id !== r.id).forEach(o => autoFoot(o).forEach(p => raw.push({ x: o.x + p.l, y: o.y + p.t, w: p.r - p.l, h: p.b - p.t })));
    basketsState.filter(b => b.id !== ignoreId && !b.strategyHeldBy && !(r.carriedFrontId === b.id || (r.frontHolders || []).some(h => h.heldFrontId === b.id) || (r.holders || []).some(h => h.heldSupplyId === b.id))).forEach(b => raw.push({ x: b.x - b.radius, y: b.y - b.radius, w: b.radius * 2, h: b.radius * 2, basketId:b.id }));
    // Never drive beyond the far head-zone; forbidden trench bands are full-body obstacles.
    for (const band of TRENCH_BANDS) {
        if (band.num !== escapeBand && autoBandLocked(band.num, r.team))
            raw.push({x: 750.42, y: band.yMin, w: 305.16, h: band.yMax-band.yMin});
        else if(band.num!==escapeBand&&duelOwnHeadBlocked(band.num,r.team)){const x=r.team==='red'?LEFT_HEAD_ZONE_MAX_X:750.42,end=r.team==='red'?1055.58:RIGHT_HEAD_ZONE_MIN_X;raw.push({x,y:band.yMin,w:end-x,h:band.yMax-band.yMin});}
    }
    if(autoAvoidSupplies())for(const s of suppliesState)if(s.id!==assumedHeld&&autoFreeSupply(s))raw.push({x:s.x-s.radius,y:s.y-s.radius,w:2*s.radius,h:2*s.radius});
    for (const a of raw)
        for (const p of parts)
            if(!(duelActive() && depositTarget && a.basketId===depositTarget && p.supplyId)) obstacles.push({ x: a.x - p.r - margin, y: a.y - p.b - margin, w: a.w + p.r - p.l + 2 * margin, h: a.h + p.b - p.t + 2 * margin });
    const world = { minX: (r.team === 'blue' ? LEFT_HEAD_ZONE_MIN_X : FIELD_INNER_MIN_X) - Math.min(...parts.map(p => p.l)) + margin, maxX: (r.team === 'red' ? RIGHT_HEAD_ZONE_MAX_X : FIELD_INNER_MAX_X) - Math.max(...parts.map(p => p.r)) - margin, minY: FIELD_INNER_MIN_Y - Math.min(...parts.map(p => p.t)) + margin, maxY: FIELD_INNER_MAX_Y - Math.max(...parts.map(p => p.b)) - margin, obstacles };
    if(duelActive())for(const {b,x,y} of carriedBasketPositions(r)){
        const band=TRENCH_BANDS.find(v=>v.num===autoFrontNum(b));if(!band)continue;
        world.minX=Math.max(world.minX,750.42+b.radius-(x-r.x));world.maxX=Math.min(world.maxX,1055.58-b.radius-(x-r.x));
        world.minY=Math.max(world.minY,band.yMin+b.radius-(y-r.y));world.maxY=Math.min(world.maxY,band.yMax-b.radius-(y-r.y));
    }
    return world;
}
// Prefer paths that avoid loose supplies; if the crowded plant has no such route,
// retain the geometric route and let the contact solver handle the actual push.
function autoPreferSupplyPath(r,path,world,ignoreId=null) {
    if(!path||path.length<2)return path;
    const start=path[0],goal=path.at(-1),parts=autoFoot(r),extra=[];
    for(const s of suppliesState){
        if(s.id===ignoreId||!autoFreeSupply(s))continue;
        for(const p of parts){
            const a={x:s.x-s.radius-p.r-.25,y:s.y-s.radius-p.b-.25,w:2*s.radius+p.r-p.l+.5,h:2*s.radius+p.b-p.t+.5};
            const inside=q=>q.x>=a.x&&q.x<=a.x+a.w&&q.y>=a.y&&q.y<=a.y+a.h;
            if(!inside(start)&&!inside(goal))extra.push(a);
        }
    }
    const safe={...world,obstacles:[...world.obstacles,...extra]};
    if(path.every((p,i)=>!i||AutoPath.free(path[i-1],p,safe)))return path;
    return AutoPath.find(start,goal,safe)||(autoAvoidSupplies()?null:path);
}
