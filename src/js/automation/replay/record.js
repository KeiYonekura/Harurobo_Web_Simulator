function autoRecord(force = false) { if(duelInController){duelRecordRequested ||= force;return;} if (!force && autoState.elapsed - autoState.lastSample < 1/30 - .002)
    return; autoState.lastSample = autoState.elapsed; const r = autoRobot(); if (r) {
    if(force || !autoState.trace.length || Math.hypot(r.x-autoState.trace.at(-1).x,r.y-autoState.trace.at(-1).y)>3) autoState.trace.push({ x: r.x, y: r.y });
    if (autoState.trace.length > 3000)
        autoState.trace.shift();
} if(duelActive())duelTraceSample(); const rep = computeCurrentScoreReport(); scoreHistoryAdd(autoState.elapsed,rep.red.total,rep.blue.total); if (autoState.log.length < 12000)
    autoState.log.push({ time: +autoState.elapsed.toFixed(3), score: { red: rep.red.total, blue: rep.blue.total }, board: captureBoardSnapshot(), ...(duelLastIds.length===2?{duelRobotIds:duelIds()}: {}) }); autoEl('autoReplayRange').max = Math.max(0, autoState.log.length - 1); autoEl('autoReplayRange').value = Math.max(0, autoState.log.length - 1); autoDraw(); }
