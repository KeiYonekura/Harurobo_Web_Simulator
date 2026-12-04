      // 図面拡大表示時のフローティングバー「操作開始 / 操作終了」ボタン＆タイマー連動
      function syncFloatingControlButton(enabled) {
        const focusControlStatusPill = document.getElementById('focusControlStatusPill');
        const focusControlHintText = document.getElementById('focusControlHintText');
        if (focusControlStatusPill) focusControlStatusPill.classList.toggle('hidden', !enabled);
        if (focusControlHintText) focusControlHintText.classList.toggle('hidden', !enabled);
        if (!focusToggleControlBtn) return;
        if (enabled) {
          focusToggleControlBtn.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors';
          if (focusControlModeIcon) focusControlModeIcon.textContent = '■';
          if (focusToggleControlText) focusToggleControlText.textContent = '操作終了';
        } else {
          focusToggleControlBtn.className = 'inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors';
          if (focusControlModeIcon) focusControlModeIcon.textContent = '▶';
          if (focusToggleControlText) focusToggleControlText.textContent = '操作開始';
        }
      }

      if (focusToggleControlBtn) {
        focusToggleControlBtn.addEventListener('click', () => {
          setControlMode(!isControlMode);
        });
      }

      if (focusViewTimerMirror) {
        focusViewTimerMirror.addEventListener('click', handleTimerTriggerAction);
      }

