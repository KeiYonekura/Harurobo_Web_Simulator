function autoReplayAt(i) { if (autoState.running || !autoState.log.length)
    return; autoReplayIndex = Math.max(0, Math.min(autoState.log.length - 1, Number(i) || 0)); if (!autoState.replay) {
    if (isControlMode)
        setControlMode(false);
    autoReplayOriginal = captureBoardSnapshot();
    autoState.replay = true;
    setUiLockForControlMode(true);
    autoEl('autoReplayExit').disabled = false;
    autoEl('autoStart').disabled = true;
    autoEl('autoPreview').disabled = true;
    autoEl('autoEnemySupplyApply').disabled = true;
    autoEl('autoEnemyFrontApply').disabled = true;
} const f = autoState.log[autoReplayIndex]; applyBoardSnapshot(f.board, true); replayPosition=f.time; replayCanvasShow({...f,index:autoReplayIndex}); autoEl('autoReplayRange').value = autoReplayIndex; autoStatus(`リプレイ ${f.time.toFixed(2)}秒 ｜ RED ${f.score.red} / BLUE ${f.score.blue}`); autoDraw(); }
function autoReplayExit() { if (!autoState.replay)
    return; autoReplayPlaying = false; replayCanvasHide(); autoState.replay = false; setUiLockForControlMode(false); const snapshot = autoReplayOriginal; autoReplayOriginal = null; applyBoardSnapshot(snapshot, true); autoEl('autoReplayExit').disabled = true; for (const id of ['autoStart', 'autoPreview', 'autoEnemySupplyApply', 'autoEnemyFrontApply'])
    autoEl(id).disabled = false; autoEl('autoReplayPlay').textContent = '再生'; autoRefreshRobots(); autoStatus('リプレイ終了・現在の盤面に復帰'); }
function autoReplayTick(now) {
    if(!autoReplayPlaying||!autoState.log.length)return;
    const end=autoState.log.at(-1).time;
    replayPosition=Math.min(end,replayTimeStart+(now-replayWallStart)/1000);
    const f=replaySample(autoState.log,replayPosition);autoReplayIndex=f.index;
    replayCanvasShow(f);autoEl('autoReplayRange').value=f.index;
    autoStatus(`リプレイ ${f.time.toFixed(2)}秒 ｜ RED ${f.score.red} / BLUE ${f.score.blue}`);
    if(replayPosition>=end){autoReplayPlaying=false;autoEl('autoReplayPlay').textContent='再生';}
}
