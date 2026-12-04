function autoLockSelectors(locked) { for (const id of ['autoRobot', 'autoMode', 'autoX', 'autoY', 'autoPick', 'autoCount'])
    autoEl(id).disabled = locked; enemyScheduleLock(locked); allyScheduleLock(locked); duelLock(locked); }
const autoOrigSetControl = setControlMode;
setControlMode = function (enabled) { if (!enabled && autoState.running) {
    duelEnd(); enemyScheduleEnd(); allyScheduleEnd();
    autoState.running = false;
    autoEvent('操作終了');
    autoRecord(true);
    autoState.path = [];
    autoState.task = null;
    autoState.goal = null;
    autoStatus('操作終了');
    autoEl('autoStart').disabled = false;
    autoEl('autoPreview').disabled = false;
} autoOrigSetControl(enabled); autoLockSelectors(autoState.running); autoDraw(); };
const autoOrigStop = autoStop;
autoStop = function (reason, record) { autoOrigStop(reason, record); autoLockSelectors(false); };
for (const id of ['resetObjectsBtn', 'retryRobotBtn', 'btnInspectorRetry', 'resetTimerBtn', 'addProjectBtn', 'deleteProjectBtn', 'projectTabsList']) {
    autoEl(id)?.addEventListener('click', () => { if (autoState.replay)
        autoReplayExit(); if (autoState.running || autoEl('autoStart').disabled)
        autoStop('盤面変更により停止'); if(id==='resetTimerBtn')scoreHistoryReset(); if (['resetObjectsBtn', 'addProjectBtn', 'deleteProjectBtn', 'projectTabsList'].includes(id)) {
        autoState.path = [];
        autoState.task = null;
        autoState.goal = null;
        autoPicking = false;
        autoState.log = [];
        autoState.trace = []; duelClear();
        autoState.events = [];
        autoEl('autoEvents').textContent = '';
        autoEl('autoReplayRange').max = 0;
        autoEl('autoReplayRange').value = 0;
        if (id === 'resetObjectsBtn') {enemyScheduleResetStatus();allyScheduleResetStatus();} scoreHistoryReset();
        if (id === 'resetObjectsBtn') autoStatus('盤面リセット済み・機体設定保持');
        autoDraw();
        setTimeout(() => { if (!autoPanel.hidden)
            autoRefreshRobots(); }, 0);
    } }, true);
}
// Do not persist a replay frame instead of the live board.
const autoOrigCapture = captureBoardSnapshot;
captureBoardSnapshot = function () { return autoState.replay && autoReplayOriginal ? deepClone(autoReplayOriginal) : autoOrigCapture(); };
const autoOrigSwitch = switchToProject;
switchToProject = function (...args) { if (autoState.replay)
    autoReplayExit(); if (autoState.running)
    autoStop('プロジェクト切替'); duelClear();return autoOrigSwitch(...args); };
