      // タイマー強化（競技3分 / 準備1分 / 計測UP）
      updateTimerUI = function () {
        const mode = matchState.timerMode || 'match3';
        if (cycleTimerModeBtn) {
          cycleTimerModeBtn.textContent = mode === 'match3' ? '競技3分' : mode === 'setting1' ? '準備1分' : '計測UP';
        }
        if (mode === 'stopwatch') {
          const el = Math.max(0, matchState.timerElapsedSec || 0);
          const m = Math.floor(el / 60);
          const s = Math.floor(el % 60);
          const d = Math.floor((el * 10) % 10);
          matchTimerDisplay.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${d}`;
        } else {
          matchTimerDisplay.textContent = formatTimerText(matchState.timerRemainingSec);
        }
        if (toggleTimerBtn) toggleTimerBtn.textContent = matchState.timerRunning ? '❚❚' : '▶';
        const focusMirror = document.getElementById('focusViewTimerMirror');
        if (focusMirror && matchTimerDisplay) {
          focusMirror.textContent = matchTimerDisplay.textContent;
        }
      };

      if (cycleTimerModeBtn) {
        cycleTimerModeBtn.addEventListener('click', () => {
          if (isControlMode) return;
          matchState.timerRunning = false;
          matchState.timerMode = matchState.timerMode === 'match3'
            ? 'setting1'
            : matchState.timerMode === 'setting1' ? 'stopwatch' : 'match3';
          matchState.timerRemainingSec = matchState.timerMode === 'setting1' ? 60 : 180;
          matchState.timerElapsedSec = 0;
          updateTimerUI();
        });
      }

