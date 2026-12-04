      // 操作中の他ボタン・入力ロック（リトライ・リセット・タイマー再生/一時停止・図面拡大表示は操作中も有効）
      const UNLOCKED_DURING_CONTROL = new Set([
        'toggleControlModeBtn',
        'autoOpen',
        'addProjectBtn',
        'videoRecordBtn',
        'focusVideoRecordBtn',
        'toggleInspectorBtn',
        'closeInspectorBtn',
        'toggleAllInspectorSectionsBtn',
        'inspectorTabRobot',
        'inspectorTabMechanism',
        'inspectorTabField',
        'focusToggleControlBtn',
        'retryRobotBtn',
        'btnInspectorRetry',
        'resetObjectsBtn',
        'toggleTimerBtn',
        'resetTimerBtn',
        'cycleTimerModeBtn',
        'toggleFocusViewBtn',
        'toggleRedDetailBtn', 'toggleBlueDetailBtn',
        'exitFocusViewBtn',
        'focusTimerToggleBtn',
        'focusRetryBtn',
        'focusResetBtn'
      ]);

      function setUiLockForControlMode(locked) {
        if (locked) {
          if (scenarioWindow) scenarioWindow.classList.add('hidden');
          if (commentWindow) commentWindow.classList.add('hidden');
        }
        document.querySelectorAll('header button, aside button, aside input, aside select, #possessionBanner button').forEach((el) => {
          if (UNLOCKED_DURING_CONTROL.has(el.id)) return;
          el.disabled = locked;
          el.classList.toggle('opacity-45', locked);
          el.classList.toggle('pointer-events-none', locked);
          el.classList.toggle('cursor-not-allowed', locked);
        });
      }

      const _origSetControlMode = setControlMode;
      setControlMode = function (enabled) {
        _origSetControlMode(enabled);
        setUiLockForControlMode(enabled);
        if (typeof syncFloatingControlButton === 'function') {
          syncFloatingControlButton(enabled);
        }
        if (!enabled) {
          matchState.timerRunning = false;
        }
        updateTimerUI();
      };

