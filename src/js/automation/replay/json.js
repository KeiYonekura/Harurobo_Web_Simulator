function autoDownload() {
    if(!autoState.log.length) return autoStatus('記録がありません');
    try {
        const data={format:'harurobo-replay',version:14,schemaVersion:1,savedAt:new Date().toISOString(),robotId:autoState.robotId,events:autoState.events,frames:autoState.log};
        downloadDataFile(JSON.stringify(data),`harurobo-replay-${saveFileStamp()}.json`,'application/json;charset=utf-8');
        autoStatus('ログJSON保存完了：'+data.frames.length+'フレーム');
    } catch(err){ console.error(err);autoStatus('ログ保存失敗：'+err.message); }
}
function importReplayData(data){
    const frames=data?.frames, events=data?.events??[];
    if(!Array.isArray(frames)||!frames.length||frames.length>12000||!frames.every((f,i)=>f&&Number.isFinite(f.time)&&f.time>=0&&(!i||f.time>=frames[i-1].time)&&Number.isFinite(f.score?.red)&&Number.isFinite(f.score?.blue)&&validBoardData(f.board))||!Array.isArray(events)||!events.every(e=>e&&Number.isFinite(e.time)&&typeof e.text==='string')) throw new Error('リプレイJSONの形式が不正です');
    if(autoState.running||(!autoState.replay&&autoEl('autoStart').disabled))throw new Error('自動走行を停止してから読み込んでください');
    if(autoState.replay)autoReplayExit();
    duelClear();autoState.log=frames;scoreHistoryFromReplay(frames);autoState.events=events;autoState.path=[];autoState.goal=null;autoState.task=null;
    autoState.robotId=data.robotId||frames[0].board.selectedRobotId||frames[0].board.robots[0]?.id;
    autoState.trace=frames.map(f=>f.board.robots.find(r=>r.id===autoState.robotId)).filter(Boolean).map(r=>({x:r.x,y:r.y}));
    autoEl('autoEvents').textContent=events.slice(-12).map(e=>`${e.time.toFixed(1)}s  ${e.text}`).join('\n');
    autoEl('autoReplayRange').max=frames.length-1;autoEl('autoReplayRange').value=0;autoPanel.hidden=false;
    autoReplayAt(0);
    showToast(`ログJSONを読み込みました（${frames.length}フレーム）`);
}
