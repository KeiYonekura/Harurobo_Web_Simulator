function autoSetPlan(t) { if(t.path.orientOnly)t={...t,kind:'orient',label:t.label+'：先に姿勢調整'};const m=autoRecoveryState();m.last=null;m.stalledSince=autoState.elapsed;t.targetAngle=t.path.targetAngle??null; autoState.task = t; autoState.path = t.path.slice(1); autoState.goal = t.path.at(-1); autoStatus(t.label + '｜残り ' + Math.round(autoLen(t.path) / PX_PER_MM) + ' mm'); autoEvent(t.label); autoDraw(); }
function autoStop(reason = '停止', record = true) { autoCountdownToken++; duelEnd(); enemyScheduleEnd(); allyScheduleEnd(); if (autoState.running) {
    autoState.running = false;
    const r = autoRobot();
    if (r)
        r.vxMm = r.vyMm = r.omegaDeg = 0;
    if (record) {
        autoEvent(reason);
        autoRecord(true);
    }
    matchState.timerRunning = false;
    if (isControlMode)
        setControlMode(false);
    else
        updateTimerUI();
} autoState.path = []; autoState.task = null; autoState.goal = null; autoEl('autoStart').disabled = false; autoEl('autoPreview').disabled = false; autoStatus(reason); autoDraw(); }
function autoPlanNext() { const r = autoRobot(); if (!r) {
    autoStop('ロボットが見つかりません');
    return;
} let t = allySchedule.run ? allyPlan(r) : autoPlanStrategy(r); if(t.error&&!t.noRecovery&&!allySchedule.run&&!duelMustEscape(r)){const m=autoRecoveryState();m.emptyPlans=(m.emptyPlans||0)+1;if(m.emptyPlans>=3&&autoState.elapsed-(m.lastRetreat??-Infinity)>=3){const retreat=autoRecoveryPlan(r);if(retreat){m.lastRetreat=autoState.elapsed;m.emptyPlans=0;t=retreat;}}} else if(!t.error&&t.kind!=='recover')autoRecoveryState().emptyPlans=0; if (t.error) {
    autoState.path=[]; autoState.goal=null; autoState.task={kind:'wait',label:t.error}; autoState.waitUntil=t.waitUntil??(autoState.elapsed+0.8); autoStatus(t.error); autoDraw();
    return;
} autoSetPlan(t); }
function autoRoutePlan() { const r = autoRobot(); if (!r)
    return { error: '味方ロボットを選択してください' }; const x = autoEl('autoX').valueAsNumber, y = autoEl('autoY').valueAsNumber; if (!Number.isFinite(x) || !Number.isFinite(y))
    return { error: '座標を入力してください' }; const mm = fieldMmToSvg(x, y), goal = { x: mm.svgX, y: mm.svgY }, path = AutoPath.find({ x: r.x, y: r.y }, goal, autoWorld(r)); return path ? { path, kind: 'route', label: '指定座標へ移動' } : { error: '到達不可：目標や機体が障害物に重なっていないか確認してください' }; }
function autoSelect() { autoState.robotId = autoEl('autoRobot').value; autoState.kind = autoEl('autoMode').value; return autoRobot(); }
function autoPreview() { if (autoState.running || autoState.replay)
    return; const r = autoSelect(); if (!r)
    return autoStatus('味方ロボットがありません'); if(autoState.kind==='strategy'&&(allySchedule.enabled||duelModeEnabled())){autoState.path=[];autoState.goal=null;autoDraw();return autoStatus('味方キュー：指定時刻に盤面から経路を生成します');} const t = autoState.kind === 'route' ? autoRoutePlan() : autoPlanStrategy(r); if (t.error) {
    autoState.path = [];
    autoState.goal = null;
    autoDraw();
    return autoStatus(t.error);
} autoState.path = t.path.slice(1); autoState.goal = t.path.at(-1); autoStatus(t.label + '｜' + Math.round(autoLen(t.path) / PX_PER_MM) + ' mm（次の行動）'); autoDraw(); }
