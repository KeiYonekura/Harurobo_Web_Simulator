      // 3分間競技タイマー管理
      function formatTimerText(sec) {
        const clamped = Math.max(0, Math.ceil(sec));
        const m = Math.floor(clamped / 60);
        const s = clamped % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }

      function updateTimerUI() {
        if (!matchTimerDisplay) return;
        matchTimerDisplay.textContent = formatTimerText(matchState.timerRemainingSec);
        if (matchState.timerRemainingSec <= 30) {
          matchTimerDisplay.className = 'font-mono font-extrabold text-sm text-rose-400 tracking-wider';
        } else if (matchState.timerRunning) {
          matchTimerDisplay.className = 'font-mono font-extrabold text-sm text-amber-300 tracking-wider';
        } else {
          matchTimerDisplay.className = 'font-mono font-extrabold text-sm text-emerald-300 tracking-wider';
        }
        if (toggleTimerBtn) {
          toggleTimerBtn.textContent = matchState.timerRunning ? '❚❚' : '▶';
        }
      }

