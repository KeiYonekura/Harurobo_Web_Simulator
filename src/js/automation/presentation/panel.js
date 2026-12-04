// v14 UI bindings; inserted before original project initialization.
function autoModeChanged() { const strategy = autoEl('autoMode').value === 'strategy'; autoEl('autoRouteFields').hidden = strategy; autoEl('autoEnemyFields').hidden = !strategy; autoEl('enemySchedulePanel').hidden = !strategy; autoEl('allySchedulePanel').hidden = !strategy; autoSelect(); duelRefreshUI(); enemyScheduleRender(); allyScheduleRender(); autoRefreshEnemy(); autoPreview(); }
const autoPanel = autoEl('autoPanel');
let autoPicking = false;
function autoOpen() { autoPanel.hidden = !autoPanel.hidden; if (!autoPanel.hidden) {
    autoRefreshRobots();
    if (!autoState.running && !autoState.replay)
        autoModeChanged();
} }
autoEl('autoOpen').addEventListener('click', autoOpen);
autoEl('autoClose').onclick = () => { autoPanel.hidden = true; autoPicking = false; };
autoEl('autoHelpOpen').onclick = () => autoEl('autoHelp').showModal();
autoEl('autoRobot').onchange = () => { if (!autoState.running)
    autoModeChanged(); };
autoEl('autoMode').onchange = () => { if (!autoState.running)
    autoModeChanged(); };
autoEl('autoPreview').onclick = autoPreview;
autoEl('autoStart').onclick = autoStart;
autoEl('autoStop').onclick = () => { if (autoState.replay)
    autoReplayExit(); autoStop('ユーザー停止'); };
autoEl('autoPause').onclick = () => { if (!autoState.running)
    return; matchState.timerRunning = !matchState.timerRunning; updateTimerUI(); autoStatus(matchState.timerRunning ? '再開：' + autoState.task?.label : '一時停止中'); };
autoEl('autoShowTrace').onchange = ()=>{autoDraw();if(autoState.replay&&autoState.log.length)replayCanvasShow(replaySample(autoState.log,replayPosition));};
autoEl('autoEnemySupplyApply').onclick = () => autoStatus('敵の行動はK・数字・Fキーで入力してください');
autoEl('autoEnemyFrontApply').onclick = () => autoStatus('敵の行動はK・数字・Fキーで入力してください');
autoEl('autoExport').onclick = autoDownload;
autoEl('autoImport').onclick=()=>{autoEl('autoImportInput').value='';autoEl('autoImportInput').click();};
autoEl('autoImportInput').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{importReplayData(JSON.parse((await file.text()).replace(/^\uFEFF/,'')));}catch(err){console.error(err);showToast('ログ読込失敗：'+err.message);}};

autoEl('autoReplayRange').oninput = e => { autoReplayPlaying = false; autoEl('autoReplayPlay').textContent = '再生'; autoReplayAt(e.target.value); };
autoEl('autoReplayPlay').onclick = () => { if (autoState.running || !autoState.log.length)
    return; if (autoReplayPlaying) {
    autoReplayPlaying = false;
    autoEl('autoReplayPlay').textContent = '再生';
    return;
} if (!autoState.replay || autoReplayIndex === autoState.log.length - 1)
    autoReplayAt(0); autoReplayPlaying = true; replayTimeStart=replayPosition; replayWallStart=performance.now(); autoEl('autoReplayPlay').textContent = '一時停止'; };
autoEl('autoReplayExit').onclick = autoReplayExit;
autoEl('autoPick').onclick = () => { if (autoState.running || autoState.replay)
    return; autoPicking = true; autoStatus('右側のメインフィールド上の目標点をクリックしてください'); };
cadSvg.addEventListener('pointerdown', e => { if (autoState.running || autoState.replay) {
    e.stopImmediatePropagation();
    e.preventDefault();
    return;
} if (!autoPicking)
    return; const p = clientToSvgCoords(e.clientX, e.clientY); if (p.x < FIELD_ORIGIN_X || p.x > 1246 || p.y < FIELD_TOP_Y || p.y > FIELD_BOTTOM_Y)
    return; autoPicking = false; e.stopImmediatePropagation(); e.preventDefault(); const m = svgToFieldMm(p.x, p.y); autoEl('autoX').value = m.xMm; autoEl('autoY').value = m.yMm; autoPreview(); }, true);
cadSvg.addEventListener('contextmenu', e => { if (autoState.running || autoState.replay) {
    e.preventDefault();
    e.stopImmediatePropagation();
} }, true);
