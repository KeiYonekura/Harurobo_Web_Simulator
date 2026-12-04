function autoControllerTick(dt) {
    if (!autoState.running)
        return;
    const r = autoRobot();
    if (!r || !isControlMode || matchState.possessionWinner || matchState.timerRemainingSec <= 0) {
        autoStop(matchState.possessionWinner ? 'ポゼッション達成・試合終了' : '自動運転終了');
        return;
    }
    if (!matchState.timerRunning) {
        r.vxMm = r.vyMm = r.omegaDeg = 0;
        return;
    }
    if(!duelActive()){autoState.elapsed += dt;enemyScheduleTick();if(!autoState.running)return;stepObjectsPhysics(dt);}
    if(duelActive()){const escape=duelMustEscape(r);if(escape && autoState.task?.kind!=='evacuate'){r.vxMm=r.vyMm=r.omegaDeg=0;if(autoState.task?.kind==='wait'&&autoState.task.label?.includes('退避できません')&&autoState.elapsed<autoState.waitUntil)return;autoPlanNext();return;}}
    const t = autoState.task;
    if(t?.kind==='brakeReplan'){autoBrakeReplanTick(r,dt);return;}
    if(t?.kind==='wait') { r.vxMm=r.vyMm=r.omegaDeg=0; autoRecord(); if(autoState.elapsed>=autoState.waitUntil) autoPlanNext(); return; }
    if (!t) {
        autoStop('行動がありません');
        return;
    }
    if(autoState.kind==='strategy'&&!autoProgress(r,t)){autoNoteFailure(t,'2.5秒間進展なし');autoRequestReplan();return;}
    if (autoState.kind === 'strategy' && t.id && ((t.kind === 'pickup' && !autoFreeSupply(suppliesState.find(s => s.id === t.id) || {})) || (['lift', 'deposit'].includes(t.kind) && basketsState.some(b => b.id === t.id && (b.strategyHeldBy || (b.type==='front' && (autoBandLocked(autoFrontNum(b),r.team) || (t.kind==='lift' ? getFrontHeadZoneOwner(b)===r.team : getFrontHeadZoneOwner(b)!==r.team)))))))) {
        autoRequestReplan();
        return;
    }
    const lim=motionLimits(r), targetAngle=t.targetAngle??r.angle;
    const old={x:r.x,y:r.y,angle:r.angle};
    while(autoState.path.length && AutoPath.distance(r,autoState.path[0])<1e-6)autoState.path.shift();
    const q=autoState.path[0]||r,d=AutoPath.distance(r,q),delta=autoAngleDelta(r.angle,targetAngle);
    const vx=r.vxMm||0,vy=r.vyMm||0,prev=Math.hypot(vx,vy);
    const speed=nextAxisSpeed(prev,d/PX_PER_MM,lim.speed,lim.accel,lim.brake,dt);
    const omega=nextAxisSpeed(Math.abs(r.omegaDeg||0),Math.abs(delta),lim.rot,lim.rotAccel,lim.rotBrake,dt)*Math.sign(delta);
    const travel=speed*PX_PER_MM*dt, turn=omega*dt;
    const world=autoWorld(r,null,t.kind==='evacuate'?t.band:null,Math.abs(turn)>1e-7?autoTurnFoot(r,r.angle+turn):null,t.kind==='deposit'?t.id:null);
    const steps=Math.max(1,Math.ceil(Math.max(travel/1.2,Math.abs(turn)/1.5)));
    let blocked=false;
    for(let i=0;i<steps;i++){
        const prior={x:r.x,y:r.y,angle:r.angle};
        const next={x:r.x+(d>1e-8?(q.x-old.x)/d*travel/steps:0),y:r.y+(d>1e-8?(q.y-old.y)/d*travel/steps:0),angle:r.angle+turn/steps};
        if(!AutoPath.free(r,next,world)||!carriedSweepFree(r,prior,next)||!duelCarriedLegal(r,next)){blocked=true;break;}
        Object.assign(r,next);
        if(autoSupplyContact(r,t,d>1e-8?(q.x-old.x)/d*speed:0,d>1e-8?(q.y-old.y)/d*speed:0,omega)==='blocked'){Object.assign(r,prior);blocked=true;break;}
    }
    r.vxMm=(r.x-old.x)/PX_PER_MM/dt;r.vyMm=(r.y-old.y)/PX_PER_MM/dt;r.omegaDeg=autoAngleDelta(old.angle,r.angle)/dt;
    r.angle=((r.angle%360)+360)%360;r.isBraking=speed<prev-1e-6;
    if(blocked){autoNoteFailure(t,'障害物・接触制限');r.vxMm=r.vyMm=r.omegaDeg=0;renderRobots();if(autoState.kind==='strategy'){autoState.path=[];autoState.goal=null;autoState.task={kind:'wait',label:'接触回避・再計画'};autoState.waitUntil=autoState.elapsed+.3;autoStatus('接触回避・再計画');}else autoStop('障害物により停止');return;}
    if(autoState.path.length&&AutoPath.distance(r,q)<1e-6){autoState.path.shift();r.vxMm=r.vyMm=0;}
    renderRobots();
    if (r.id === selectedRobotId) {
        updateCoordHUD(r, r.x, r.y);
        updatePhysicsTelemetryUI(r);
        const p = svgToFieldMm(r.x, r.y);
        inpRobotX.value = p.xMm;
        inpRobotY.value = p.yMm;
    }
    autoRecord();
    autoDraw();
    if (autoState.path.length || (!t.picked && Math.abs(autoAngleDelta(r.angle,targetAngle))>1e-4))
        return;
    r.vxMm = r.vyMm = r.omegaDeg = 0;
    if(t.kind==='recover'){autoRecord(true);autoPlanNext();return;}
    if(t.kind==='orient'){autoRecord(true);autoPlanNext();return;}
    if (t.kind === 'route') {
        autoStop('目標座標に到達');
        return;
    }
    if(t.kind==='evacuate') { autoEvent('第'+t.band+'トレンチ退出完了'); autoPlanNext(); return; }
    if(t.kind==='pickup'||t.kind==='deposit'){
        const duration=supplyActionSeconds(r,t.kind);
        if(t.actionStarted===undefined){t.actionStarted=autoState.elapsed;autoStatus(t.label+'：機構動作中 '+duration.toFixed(2)+' 秒');}
        if(autoState.elapsed-t.actionStarted+1e-8<duration)return;
    }
    if (!autoApplyTask(r, t)) {
        if(autoState.kind==='strategy'){autoNoteFailure(t,'機構成立条件が変化');autoPlanNext();} else autoStop('行動成立条件を満たせません。設定・保持円を確認してください');
        return;
    }
    if(t.id){const m=autoRecoveryState();m.failed.delete(autoGoalKey(t.kind,t.id));m.attempts=0;}
    allyTaskCompleted(t);
    autoRecord(true);
    autoRefreshEnemy();
    if (t.kind === 'exit') {
        autoPlanNext();
        return;
    }
    if (matchState.possessionWinner) {
        autoStop('ポゼッション達成');
        return;
    }
    autoPlanNext();
}
