function autoHZ(f, team) { const band = TRENCH_BANDS.find(b => b.num === Number(f.id.split('-').pop())); if (!band)
    return null; const right = scoreConfig.headZoneRule === 'push_enemy' ? team === 'red' : team === 'blue'; return { x: right ? (RIGHT_HEAD_ZONE_MIN_X + RIGHT_HEAD_ZONE_MAX_X) / 2 : (LEFT_HEAD_ZONE_MIN_X + LEFT_HEAD_ZONE_MAX_X) / 2, y: (band.yMin + band.yMax) / 2 }; }
function autoPlanStrategy(r) {
    const escape = autoEscapePlan(r);
    if (escape) return escape;
    const camp = basketsState.find(b => b.type === 'camp' && b.team === r.team), quota = camp?.storedSupplyIds?.length || 0;
    const fh = (r.frontHolders || []).find(h => h.heldFrontId), carried = basketsState.find(b => b.id === (fh?.heldFrontId || r.carriedFrontId));
    if (carried) {
        if (!fh)
            return { error: '既存のフロント保持円を確認してください' };
        const hz = autoHZ(carried, r.team);
        if (!hz)
            return { error: '対応トレンチ不明' };
        const p = getLocalCircleWorldPos(r, fh);
        const goal = { x: hz.x - p.x + r.x, y: hz.y - p.y + r.y };
        const world=autoWorld(r), path=autoPreferSupplyPath(r,AutoPath.find({x:r.x,y:r.y},goal,world),world);
        return path ? { path, kind: 'place', id: carried.id, slot: fh.id, label: carried.label + ' を得点HZへ設置' } : { error: '保持フロントの設置位置まで到達不可' };
    }
    const freeFronts = basketsState.filter(b => b.type === 'front' && !autoHeldFront(b) && getFrontHeadZoneOwner(b) !== r.team && !autoBandLocked(autoFrontNum(b),r.team));
    const ownFronts = basketsState.filter(b => b.type === 'front' && !autoHeldFront(b) && getFrontHeadZoneOwner(b) === r.team && !autoBandLocked(autoFrontNum(b),r.team));
    const ownLoaded = b => (b.storedSupplyIds || []).some(id => suppliesState.some(s => s.id === id && s.team === r.team));
    const supplyHolder = (r.holders || []).find(h => suppliesState.some(s => s.id === h.heldSupplyId && s.team === r.team));
    const emptyHolder = (r.holders || []).find(h => !h.heldSupplyId), rel = (r.releasers || [])[0], frontSlot = (r.frontHolders || []).find(h => !h.heldFrontId);
    const needCamp = frontLiftCredits(r.team) === 0 && freeFronts.length > 0;
    const sorted = freeFronts.filter(b=>autoGoalAvailable('lift',b.id)).sort((a,b) => Number(!!getFrontHeadZoneOwner(a))-Number(!!getFrontHeadZoneOwner(b))||AutoPath.distance(r,a)-AutoPath.distance(r,b));
    const fill = ownFronts.filter(b => !ownLoaded(b)&&autoGoalAvailable('deposit',b.id)).sort((a,b) => AutoPath.distance(r,a)-AutoPath.distance(r,b));
    if (supplyHolder && rel) {
        const targets = needCamp ? [camp,...fill] : [...fill];
        // Extra supplies in a scored front still earn points. Prefer unfilled fronts first.
        const extra=ownFronts.filter(b=>ownLoaded(b)&&autoGoalAvailable('deposit',b.id));
        if (!targets.includes(camp) && (quota===0||needCamp)) targets.push(camp);
        for (const b of [...targets,...extra].filter(b=>b&&autoGoalAvailable('deposit',b.id))) {
            const path = autoApproach(r,b,rel,'deposit');
            if (path) return {path,kind:'deposit',id:b.id,slot:supplyHolder.id,release:rel.id,label:b.label+' にサプライ収納'};
        }
    }
    if (!needCamp && frontSlot) {
        if(sorted.length){const align=autoAlignForFront(r,sorted[0],frontSlot);if(align)return align;}
        let best=null,bestCost=Infinity;
        for (const b of sorted) {
            const path = autoApproach(r,b,frontSlot,'lift');
            if(path){const hz=autoHZ(b,r.team),cost=autoPathTime(r,path)+AutoPath.distance(b,hz)/PX_PER_MM/Math.max(1,motionLimits(r).speed)+(getFrontHeadZoneOwner(b)?8:0);if(cost<bestCost){bestCost=cost;best={path,kind:'lift',id:b.id,slot:frontSlot.id,label:b.label+' を搭載'};}}
        }
        if(best)return best;
    }
    if (emptyHolder && (needCamp || ownFronts.length || quota === 0)) {
        const supplies = suppliesState.filter(s=>s.team===r.team&&autoFreeSupply(s)&&autoGoalAvailable('pickup',s.id)).sort((a,b)=>AutoPath.distance(r,a)-AutoPath.distance(r,b));
        let best=null,bestCost=Infinity;
        const delivery=(needCamp||!ownFronts.length)?[camp]:[...fill,...ownFronts];
        for (const s of supplies) {
            if(best&&AutoPath.distance(r,s)/PX_PER_MM/Math.max(1,motionLimits(r).speed)>bestCost)continue;
            const path = autoApproach(r,s,emptyHolder,'pickup');
            if(path){const onward=Math.min(...delivery.filter(Boolean).map(b=>AutoPath.distance(path.at(-1),b)),Infinity);const cost=autoPathTime(r,path)+(Number.isFinite(onward)?onward/PX_PER_MM/Math.max(1,motionLimits(r).speed):0);if(cost<bestCost){bestCost=cost;best={path,kind:'pickup',id:s.id,slot:emptyHolder.id,label:s.label+' を取得'};}}
        }
        if(best)return best;
    }
    if (!freeFronts.length && !ownFronts.some(b=>!ownLoaded(b)) && isRobotInAnyHeadZone(r)) {
        const path=AutoPath.find({x:r.x,y:r.y},{x:r.team==='red'?700:1100,y:r.y},autoWorld(r));
        if (path) return {path,kind:'exit',label:'ヘッドゾーンから退避'};
    }
    const available=suppliesState.some(s=>s.team===r.team&&autoFreeSupply(s));
    if(!available&&!supplyHolder&&!frontLiftCredits(r.team))return {error:'待機：使用可能なサプライ・搭載権なし',noRecovery:true};
    return {error:'待機：進入可能なフロント・取得可能なサプライを確認中'};
}
