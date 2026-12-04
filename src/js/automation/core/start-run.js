async function autoStart() {
    if (autoState.running || autoState.replay)
        return;
    const r = autoSelect();
    if (!r)
        return autoStatus('味方ロボットがありません');
    const queueError=enemyScheduleValidate(r)||allyScheduleValidate();
    if(queueError)return autoStatus(queueError);
    if (isControlMode)
        setControlMode(false);
    autoState.recovery=null;
    let plan = autoState.kind === 'route' ? autoRoutePlan() : (allySchedule.enabled||duelModeEnabled()) ? {error:'作戦実行待ち'} : autoPlanStrategy(r);
    if (plan.error && autoState.kind==='route')
        return autoStatus(plan.error);
    const token = ++autoCountdownToken;
    autoEl('autoStart').disabled = true;
    autoEl('autoPreview').disabled = true;
    autoLockSelectors(true);
    autoBeep();
    if (autoEl('autoCount').checked) {
        for (let n = 3; n > 0; n--) {
            if (token !== autoCountdownToken)
                return;
            autoStatus(`開始まで ${n}…`);
            if (n !== 3)
                autoBeep();
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }
    if (token !== autoCountdownToken)
        return;
    if (!autoRobot()) {
        autoStop('機体が見つかりません');
        return;
    }
    plan = autoState.kind === 'route' ? autoRoutePlan() : (allySchedule.enabled||duelModeEnabled()) ? {error:'作戦実行待ち'} : autoPlanStrategy(r);
    if (plan.error && autoState.kind==='route') {
        autoStop(plan.error);
        return;
    }
    cancelSupplyActions();
    r.vxMm=r.vyMm=r.omegaDeg=0;
    autoState.running = true;
    autoState.elapsed = 0;
    autoState.lastSample = 0;
    autoState.trace = [];
    autoState.log = [];
    autoState.events = [];
    scoreHistoryReset(); const initial=computeCurrentScoreReport();scoreHistoryAdd(0,initial.red.total,initial.blue.total);
    autoEl('autoEvents').textContent = '';
    if (autoState.kind === 'strategy')
        autoEvent('開始時の敵状態：' + autoEl('autoEnemySummary').textContent);
    selectedRobotId = r.id;
    syncInspectorUI();
    setControlMode(true);
    duelBegin(r);
    autoEnterView(r);
    matchState.timerMode = 'match3';
    matchState.timerRemainingSec = 180;
    matchState.timerRunning = true;
    updateTimerUI();
    autoBeep(true);
    allyScheduleBegin();
    if(duelActive()||plan.error) autoPlanNext(); else autoSetPlan(plan);
    autoRecord(true);
    enemyScheduleBegin();
    enemyScheduleTick();
}
