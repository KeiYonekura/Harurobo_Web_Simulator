// v15.5: private recovery memory. No access to the opponent's intentions.
function autoAvoidSupplies(){return allySchedule.run?.active?.avoidSupplies===true;}
function autoRecoveryState(){return autoState.recovery??={failed:new Map(),attempts:0,last:null,stalledSince:null};}
function autoGoalKey(kind,id){return kind+':'+id;}
function autoGoalAvailable(kind,id){return (autoState.recovery?.failed.get(autoGoalKey(kind,id))||0)<=autoState.elapsed;}
function autoNoteFailure(t,reason){
    if(!t||t.kind==='wait'||t.kind==='brakeReplan')return;
    const m=autoRecoveryState();m.attempts++;m.reason=reason;
    if(t.id)m.failed.set(autoGoalKey(t.kind,t.id),autoState.elapsed+Math.min(12,2+m.attempts*1.5));
    if(m.attempts===1||m.attempts%4===0)autoEvent('再計画：'+reason+' / '+t.label);
}
function autoProgress(r,t){
    const m=autoRecoveryState(),p=m.last;
    if(!p||AutoPath.distance(p,r)>1||Math.abs(autoAngleDelta(p.angle,r.angle))>2){m.last={x:r.x,y:r.y,angle:r.angle};m.stalledSince=autoState.elapsed;return true;}
    return t.actionStarted!==undefined||autoState.elapsed-(m.stalledSince??autoState.elapsed)<2.5;
}
function autoRecoveryPlan(r){
    if(duelMustEscape(r))return null;
    const start={x:r.x,y:r.y},world=autoWorld(r),m=autoRecoveryState();
    if(!AutoPath.free(start,start,world))return null;
    const goals=[],own=r.team==='red'?1:-1;
    // If stranded after placement, prefer a complete return to our court over
    // short alternating nudges. A carried front must stay in its trench.
    if(!robotHasFront(r)&&((own===1&&r.x>750.42)||(own===-1&&r.x<1055.58))){
        const x=own===1?680:1126;
        for(const y of [r.y,r.y-12,r.y+12,r.y-24,r.y+24]){
            const q={x,y},path=AutoPath.find(start,q,world);
            if(path)return {path: autoPreferSupplyPath(r,path,world)||path,kind:'recover',label:'停滞回避：自陣へ戻り再計画'};
        }
    }
    // For balls near the outside wall, the holder may need to face backwards.
    // Plan a safe turn from the current court before attempting another pickup.
    if(!robotHasFront(r)&&!r.holders.some(h=>h.heldSupplyId)){
        const h=r.holders.find(h=>!h.heldSupplyId),a=allySchedule.run?.active;
        const loose=suppliesState.filter(s=>s.team===r.team&&autoFreeSupply(s)&&(!a?.supply||s.id===`supply-${r.team}-${a.supply}`)).sort((a,b)=>AutoPath.distance(r,a)-AutoPath.distance(r,b));
        if(h&&loose.length){
            for(const s of loose.slice(0,4)){
                const angle=(Math.round((Math.atan2(s.y-r.y,s.x-r.x)-Math.atan2(h.offsetYMm,h.offsetXMm))*4/Math.PI)*45+360)%360;
                if(Math.abs(autoAngleDelta(r.angle,angle))<20)continue;
                const rotated=autoWorld(r,null,null,autoTurnFoot(r,angle));
                if(AutoPath.free(start,start,rotated)){const path=[start,start];path.targetAngle=angle;return {path,kind:'recover',label:'停滞回避：取得方向に姿勢変更'};}
            }
        }
    }
    for(const d of [22,42,70,105])for(const [dx,dy] of [[-own,0],[-own,1],[-own,-1],[0,1],[0,-1],[own,0]]){const n=Math.hypot(dx,dy),q={x:r.x+dx*d/n,y:r.y+dy*d/n};if(AutoPath.free(start,q,world))goals.push(q);}
    if(!goals.length)return null;
    // Vary retreat direction on repeated failures, favoring own court.
    const goal=goals[(Math.max(0,m.attempts+(m.retreatCount=(m.retreatCount||0)+1)-1)*3)%goals.length];
    return {path:[start,goal],kind:'recover',label:'停滞回避：安全位置へ退避'};
}
function autoPickupPoseSafe(r,slot,target,pose){
    const proxy={...r,...pose,holders:(r.holders||[]).map(h=>h.id===slot.id?{...h,heldSupplyId:target.id}:h)};
    const world=autoWorld(proxy,null,null,null,null,target.id);
    return AutoPath.free(proxy,proxy,world);
}
