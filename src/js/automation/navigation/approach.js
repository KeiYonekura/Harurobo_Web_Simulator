function autoApproachFixed(r, target, slot, kind) {
    if ((kind === 'pickup' || kind === 'lift') && pickupRadius(slot,target) < -1e-7) return null;
    const p = getLocalCircleWorldPos(r, slot), ideal = { x: target.x - (p.x - r.x), y: target.y - (p.y - r.y) };
    const world = autoWorld(r,null,null,null,kind==='deposit'?target.id:null);
    if(kind==='pickup'){
        const start={x:r.x,y:r.y};
        if(pickupContact(r,slot,target)&&autoPickupPoseSafe(r,slot,target,r)) return [start,start];
        const tolerance=pickupRadius(slot,target);
        // Avoid pushing the very supply we are trying to collect. Approach from a reachable holder side.
        const targetWorld={...world,obstacles:[...world.obstacles]};
        for(const part of autoFoot(r)) targetWorld.obstacles.push({x:target.x-target.radius-part.r-.08,y:target.y-target.radius-part.b-.08,w:2*target.radius+part.r-part.l+.16,h:2*target.radius+part.b-part.t+.16});
        const opts=[];
        for(const d of [tolerance-.15,tolerance-1,tolerance-2,tolerance*.8,tolerance*.5,0]){
            if(d<0)continue;
            for(let i=0;i<32;i++){
                const a=i*Math.PI/16, g={x:ideal.x+d*Math.cos(a),y:ideal.y+d*Math.sin(a)};
                if(AutoPath.free(g,g,targetWorld)&&autoPickupPoseSafe(r,slot,target,g))opts.push(g);
            }
        }
        opts.sort((a,b)=>AutoPath.distance(start,a)-AutoPath.distance(start,b));
        for(const g of opts.slice(0,12)){
            const path=AutoPath.find(start,g,targetWorld);if(path)return autoPreferSupplyPath(r,path,targetWorld,target.id);
        }
        return null;
    }
    const candidates = [ideal];
    const tolerance = kind === 'pickup' ? pickupRadius(slot,target) : kind === 'lift' ? pickupRadius(slot,target) : autoDepositReach(target,slot) - .1;
    if(tolerance<0)return null;
    for (const d of [2, 5, 9, 13, 17, 21, tolerance*.7, Math.max(0,tolerance-.1)])
        if (d <= tolerance)
            for (let i = 0; i < 8; i++) {
                const a = i * Math.PI / 4;
                candidates.push({ x: ideal.x + d * Math.cos(a), y: ideal.y + d * Math.sin(a) });
            }
    candidates.sort((a, b) => AutoPath.distance(ideal, a) - AutoPath.distance(ideal, b) || AutoPath.distance(r, a) - AutoPath.distance(r, b));
    for (const goal of candidates) {
        if (!AutoPath.free(goal, goal, world))
            continue;
        const path = AutoPath.find({ x: r.x, y: r.y }, goal, world);
        if (path)
            return autoPreferSupplyPath(r,path,world);
    }
    return null;
}
// A conservative swept footprint, including held objects, along the shortest turn.
// Rotation limit comes from the same Inspector setting as manual driving.
const autoAngleDelta = (from,to) => ((to-from+540)%360+360)%360-180;
function autoTurnFoot(r,angle,also=null){
    const parts=[];const append=(a,b)=>{const d=autoAngleDelta(a,b),n=Math.max(1,Math.ceil(Math.abs(d)/5));for(let i=0;i<=n;i++)parts.push(...autoFoot({...r,angle:a+d*i/n}));};
    append(r.angle,angle);if(also!==null)append(angle,also);
    const reach=Math.max(...parts.map(p=>Math.hypot(Math.max(Math.abs(p.l),Math.abs(p.r)),Math.max(Math.abs(p.t),Math.abs(p.b)))));
    // Bound the tiny gap between angular samples. Use a single outer AABB for fast search.
    const pad=reach*Math.sin(2.5*Math.PI/180)+.15;
    return [{l:Math.min(...parts.map(p=>p.l))-pad,t:Math.min(...parts.map(p=>p.t))-pad,r:Math.max(...parts.map(p=>p.r))+pad,b:Math.max(...parts.map(p=>p.b))+pad}];
}
function autoPathTime(r,path){if(Number.isFinite(path.plannedCost))return path.plannedCost;const l=motionLimits(r);const travel=(d,v,a,b)=>{if(d<=1e-8)return 0;if(!v||!a||!b)return Infinity;const peak=Math.min(v,Math.sqrt(2*d/(1/a+1/b)));return peak/a+peak/b+Math.max(0,d-peak*peak/2*(1/a+1/b))/peak;};return Math.max(path.slice(1).reduce((s,q,i)=>s+travel(AutoPath.distance(path[i],q)/PX_PER_MM,l.speed,l.accel,l.brake),0),travel(Math.abs(autoAngleDelta(r.angle,path.targetAngle??r.angle)),l.rot,l.rotAccel,l.rotBrake));}
function autoApproach(r,target,slot,kind){
    if ((kind === 'pickup' || kind === 'lift') && pickupRadius(slot,target) < -1e-7) return null;
    const fixed=autoApproachFixed(r,target,slot,kind);
    // Keep baskets forward-facing when lifting/transporting through narrow trenches.
    if(kind==='lift'||r.carriedFrontId)return fixed;
    const canonical=r.team==='blue'?180:0;
    const bearing=Math.atan2(target.y-r.y,target.x-r.x)*180/Math.PI-Math.atan2(slot.offsetYMm,slot.offsetXMm)*180/Math.PI;
    const angles=[bearing, Math.round(bearing/45)*45, canonical,canonical-90,canonical+90];
    if(!fixed)angles.push(canonical+180,canonical+135,canonical-135,canonical+45,canonical-45);
    let best=fixed,bestTime=fixed?autoPathTime(r,fixed):Infinity;
    const start={x:r.x,y:r.y};const tolerance=kind==='pickup'?pickupRadius(slot,target):autoDepositReach(target,slot) - .1;
    if(tolerance<0)return fixed;
    for(let angle of angles){
        angle=((angle%360)+360)%360;
        if(Math.abs(autoAngleDelta(r.angle,angle))<8)continue;
        const parts=autoTurnFoot(r,angle),world=autoWorld(r,null,null,parts);
        if(kind==='pickup')for(const p of parts)world.obstacles.push({x:target.x-target.radius-p.r-.1,y:target.y-target.radius-p.b-.1,w:2*target.radius+p.r-p.l+.2,h:2*target.radius+p.b-p.t+.2});
        if(!AutoPath.free(start,start,world))continue;
        const proxy={...r,angle},slotPos=getLocalCircleWorldPos(proxy,slot),ideal={x:target.x-slotPos.x+r.x,y:target.y-slotPos.y+r.y};
        const goals=[ideal];for(const d of [tolerance*.45,tolerance*.85])for(let j=0;j<8;j++){const a=j*Math.PI/4;goals.push({x:ideal.x+d*Math.cos(a),y:ideal.y+d*Math.sin(a)});}
        goals.sort((a,b)=>AutoPath.distance(start,a)-AutoPath.distance(start,b));
        for(const g of goals){
            // Compare estimated arrival time, with translation and rotation concurrent.
            const candidate=[start,g];candidate.targetAngle=angle;
            const cost=autoPathTime(r,candidate);
            if(cost>=bestTime-.025||!AutoPath.free(start,g,world)||(kind==='pickup'&&!autoPickupPoseSafe(r,slot,target,{...g,angle})))continue;
            best=candidate;bestTime=cost;
        }
    }
    if(!best){
        // A turn-and-drive swept envelope can be too conservative around a corner.
        // Plan the turn as a separate action only when the resulting pose has a
        // proven continuation to the exact target. No target substitution.
        let stage=null,cost=Infinity;
        for(let angle of [...new Set(angles.map(a=>((Math.round(a/15)*15)%360+360)%360))]){
            if(Math.abs(autoAngleDelta(r.angle,angle))<8)continue;
            const turnWorld=autoWorld(r,null,null,autoTurnFoot(r,angle));
            if(!AutoPath.free(start,start,turnWorld))continue;
            const proxy={...r,angle},follow=autoApproachFixed(proxy,target,slot,kind);
            if(!follow)continue;
            const path=[start,start];path.targetAngle=angle;
            const c=autoPathTime(r,path)+autoPathTime(proxy,follow);
            if(c<cost){cost=c;stage=path;stage.orientOnly=true;stage.plannedCost=c;}
        }
        if(stage)return stage;
    }
    return best;
}
// Return to the canonical carrying orientation before taking a front. Prefer moving
// toward that front during the turn; use an in-place turn only if necessary.
function autoAlignForFront(r,target,slot){
    const angle=r.team==='blue'?180:0;
    if(Math.abs(autoAngleDelta(r.angle,angle))<.01)return null;
    const start={x:r.x,y:r.y}, world=autoWorld(r,null,null,autoTurnFoot(r,angle));
    if(!AutoPath.free(start,start,world)){
        // Retreat in the current orientation until the whole rotation footprint clears obstacles.
        const fixed=autoWorld(r), goals=[];
        for(const d of [10,20,30,45,60,80,110,150])for(let i=0;i<16;i++){
            const a=i*Math.PI/8,q={x:r.x+d*Math.cos(a),y:r.y+d*Math.sin(a)};
            if(AutoPath.free(q,q,world)&&AutoPath.free(q,q,fixed))goals.push(q);
        }
        goals.sort((a,b)=>AutoPath.distance(start,a)-AutoPath.distance(start,b));
        for(const q of goals.slice(0,30)){const path=AutoPath.find(start,q,fixed);if(path)return {path,kind:'orient',label:'回転スペースへ退避'};}
        return null;
    }
    const p=getLocalCircleWorldPos({...r,angle},slot),g={x:target.x-p.x+r.x,y:target.y-p.y+r.y};
    const path=AutoPath.find(start,g,world)||[start,start];path.targetAngle=angle;
    return {path,kind:'orient',label:'フロント搭載に向け姿勢調整'};
}
