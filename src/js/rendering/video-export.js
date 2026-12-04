      // v14.3 clean video export. Rasterize a copy of the live SVG, not the screen.
      // This is intentionally independent of the project snapshots and of the simulation loop.
      const videoButtons = ['videoRecordBtn','focusVideoRecordBtn'].map(id => document.getElementById(id));
      const VIDEO_WIDTH = 1280, VIDEO_HEIGHT = 960, VIDEO_FPS = 60, VIDEO_MAX_SECONDS = 600;
      let videoSession = null;
      function videoFormatTime(seconds) {
        return `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(Math.floor(seconds % 60)).padStart(2,'0')}`;
      }
      function videoUpdateButtons() {
        const s = videoSession;
        const running = s?.phase === 'recording';
        const elapsed = running ? (performance.now() - s.startTime) / 1000 : 0;
        autoEl('autoVideoExport').disabled=!!s;
        for (const button of videoButtons) {
          button.dataset.recording = String(running);
          button.disabled = !!s && !running;
          button.setAttribute('aria-pressed', String(running));
          button.querySelector('.video-label').textContent = running ? `停止 ${videoFormatTime(elapsed)}` : s?.phase === 'starting' ? '準備中…' : s?.phase === 'stopping' ? '保存中…' : '録画';
          button.title = running ? '録画停止・動画保存' : 'フィールド・得点・タイマーを60fps目標で録画（MP4優先、音声なし、最大10分）';
        }
      }
      function videoSnapshot() {
        const clone = cadSvg.cloneNode(true);
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.setAttribute('viewBox', cadSvg.getAttribute('viewBox'));
        clone.setAttribute('width', '1280');
        clone.setAttribute('height', '864');
        clone.querySelector('#dimensions-layer')?.remove();
        clone.querySelectorAll('.robot-selected-ring').forEach(el => el.remove());
        return {
          svg: new XMLSerializer().serializeToString(clone),
          red: document.getElementById('redTotalScore').textContent,
          blue: document.getElementById('blueTotalScore').textContent,
          clock: matchTimerDisplay.textContent,
          mode: cycleTimerModeBtn.textContent,
          verdict: document.getElementById('matchVerdictBadge').textContent
        };
      }
      async function videoPaint(s) {
        if(videoSession!==s||s.phase==='stopping')return;
        let frame,team=null;
        if(s.replayFrames){const t=Math.min(s.replayFrames.at(-1).time,s.replayFrames[0].time+(s.startTime?(performance.now()-s.startTime)/1000:0));frame=replaySample(s.replayFrames,t);team=frame.board.robots.find(r=>r.id===s.replayRobotId)?.team;}
        else if(autoState.replay&&autoState.log.length){frame=replaySample(autoState.log,replayPosition);team=frame.board.robots.find(r=>r.id===autoState.robotId)?.team;}
        else {const rep=computeCurrentScoreReport();frame={score:{red:rep.red.total,blue:rep.blue.total},board:{robots,basketsState,suppliesState,matchState,selectedRobotId},duelRobotIds:duelActive()?duelIds():undefined};if(autoState.running)team=autoRobot()?.team;}
        if(frame.duelRobotIds?.length===2||duelActive())team=null;
        const trace=autoEl('autoShowTrace').checked?(s.replayFrames?duelReplayTraces(s.replayFrames,frame,s.replayRobotId):autoState.replay?duelReplayTraces(autoState.log,frame,autoState.robotId):duelActive()?duelTraces():autoState.running?autoState.trace:[]):[];
        cleanFieldPaint(s.ctx,{...frame,detailRobotId:s.replayFrames?s.replayRobotId:(autoState.running||autoState.replay?autoState.robotId:selectedRobotId)},team,trace,true);s.frames++;
      }
      function videoCleanup(s) {
        cancelAnimationFrame(s.raf);
        s.stream?.getTracks().forEach(track => track.stop());
        if (videoSession === s) { videoSession = null; videoUpdateButtons(); }
      }
      function videoFail(s, err) {
        console.error('Video recording:',err);
        s.failed = true;
        if (s.recorder && s.recorder.state !== 'inactive') {
          try { s.recorder.stop(); } catch (_) {}
        }
        videoCleanup(s);
        showToast('動画録画に失敗しました。Edge / Chrome の対応状況をご確認ください');
      }
      function videoStop(reason = '') {
        const s = videoSession;
        if (!s || s.phase !== 'recording') return;
        s.phase = 'stopping'; s.reason = reason;
        cancelAnimationFrame(s.raf); videoUpdateButtons();
        try { s.recorder.stop(); } catch (err) { videoFail(s,err); }
      }
      async function videoStart(replayFrames=null) {
        if (videoSession) return;
        if (typeof MediaRecorder !== 'function' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') {
          showToast('このブラウザは動画録画に対応していません。Edge / Chrome で開いてください'); return;
        }
        const canvas = document.createElement('canvas'); canvas.width = VIDEO_WIDTH; canvas.height = VIDEO_HEIGHT;
        const s = {canvas, ctx:canvas.getContext('2d'), phase:'starting', chunks:[], frames:0, busy:false, failed:false, replayFrames, replayRobotId:autoState.robotId};
        videoSession = s; videoUpdateButtons();
        try {
          await videoPaint(s);
          s.stream = canvas.captureStream(VIDEO_FPS);
          const mime = ['video/mp4;codecs=avc1.42002A','video/mp4;codecs=avc1.42001f','video/mp4','video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t => MediaRecorder.isTypeSupported(t));
          const options = {videoBitsPerSecond:6000000}; if (mime) options.mimeType = mime;
          s.recorder = new MediaRecorder(s.stream,options);
          s.recorder.ondataavailable = e => { if (e.data.size) s.chunks.push(e.data); };
          s.recorder.onerror = e => videoFail(s,e.error || new Error('MediaRecorder error'));
          s.recorder.onstop = () => {
            try {
              if (s.failed) return;
              const type = s.recorder.mimeType || s.chunks[0]?.type || 'video/webm';
              const blob = new Blob(s.chunks,{type});
              if (!blob.size) { showToast('録画データがありません。少し長めに録画してください'); return; }
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a'); link.href = url;
              link.download = `harurobo2027_${new Date().toISOString().replace(/[:.]/g,'-')}.${type.includes('mp4')?'mp4':'webm'}`;
              document.body.appendChild(link); link.click(); link.remove();
              setTimeout(() => URL.revokeObjectURL(url),60000);
              showToast((s.reason ? s.reason+'：' : '')+'動画を保存しました');
            } catch (err) { videoFail(s,err); }
            finally { videoCleanup(s); }
          };
          s.recorder.start(1000); s.phase = 'recording'; s.startTime = performance.now(); videoUpdateButtons();
          const draw = () => {
            if (s.phase !== 'recording') return;
            if (performance.now()-s.startTime >= VIDEO_MAX_SECONDS*1000) { videoStop('録画上限10分'); return; }
            if(s.replayFrames && performance.now()-s.startTime >= (s.replayFrames.at(-1).time-s.replayFrames[0].time)*1000+150){videoStop('リプレイ動画');return;}
            if(s.frames%30===0)videoUpdateButtons(); videoPaint(s).catch(err => videoFail(s,err));
            s.raf=requestAnimationFrame(draw);
          };s.raf=requestAnimationFrame(draw);
          showToast('録画開始：停止ボタンで動画保存（音声なし）');
        } catch (err) { videoFail(s,err); }
      }
      for (const button of videoButtons) button.addEventListener('click', () => videoSession?.phase === 'recording' ? videoStop() : videoStart());
      autoEl('autoVideoExport').addEventListener('click',()=>{
        if(videoSession)return showToast('録画中です。停止してから動画保存してください');
        if(autoState.running)return showToast('自動走行を停止してから動画保存してください');
        if(autoState.log.length<2||autoState.log.at(-1).time<=autoState.log[0].time)return showToast('動画にできる記録がありません');
        autoReplayPlaying=false;autoEl('autoReplayPlay').textContent='再生';
        videoStart(autoState.log.slice());showToast('リプレイ動画を生成中：終了時に自動保存。タブを開いたままにしてください');
      });
      // Avoid silently losing an active capture when navigating away.
      window.addEventListener('beforeunload', e => { if (videoSession) { e.preventDefault(); e.returnValue = ''; } });
