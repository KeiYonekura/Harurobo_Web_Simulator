      // =========================================================================
      // v10 拡張モジュール: 壁設定・公式ルール操作・ケース検討ウィンドウ・JSON保存/読込
      // =========================================================================
      inpScoreA.addEventListener('input', updateScoreConfigFromInputs);

      chkRedTouched.addEventListener('change', () => {
        matchState.redTouchedSupply = chkRedTouched.checked;
        updateScoreboard();
      });
      chkBlueTouched.addEventListener('change', () => {
        matchState.blueTouchedSupply = chkBlueTouched.checked;
        updateScoreboard();
      });
      btnRedFoulMinus.addEventListener('click', () => {
        matchState.redFouls = Math.max(0, matchState.redFouls - 1);
        updateScoreboard();
      });
      btnRedFoulPlus.addEventListener('click', () => {
        matchState.redFouls += 1;
        updateScoreboard();
        showToast('赤チーム ファール +1（青チームに +5点）');
      });
      btnBlueFoulMinus.addEventListener('click', () => {
        matchState.blueFouls = Math.max(0, matchState.blueFouls - 1);
        updateScoreboard();
      });
      btnBlueFoulPlus.addEventListener('click', () => {
        matchState.blueFouls += 1;
        updateScoreboard();
        showToast('青チーム ファール +1（赤チームに +5点）');
      });

      dismissPossessionBannerBtn.addEventListener('click', () => {
        matchState.possessionDismissed = true;
        possessionBanner.classList.add('hidden');
      });

      function handleTimerTriggerAction() {
        if (!matchState.timerRunning) {
          if (matchState.timerRemainingSec <= 0 && matchState.timerMode !== 'stopwatch') {
            matchState.timerRemainingSec = matchState.timerMode === 'setting1' ? 60 : 180;
          }
          matchState.timerRunning = true;
          updateTimerUI();
          if (!isControlMode) {
            setControlMode(true);
          }
        } else {
          matchState.timerRunning = false;
          updateTimerUI();
        }
      }
      toggleTimerBtn.addEventListener('click', handleTimerTriggerAction);
      if (matchTimerDisplay) {
        matchTimerDisplay.addEventListener('click', handleTimerTriggerAction);
      }
      resetTimerBtn.addEventListener('click', () => {
        matchState.timerRunning = false;
        matchState.timerRemainingSec = 180;
        updateTimerUI();
        showToast('試合タイマーを 03:00 にリセットしました');
      });

      retryRobotBtn.addEventListener('click', executeRetryForSelected);
      btnInspectorRetry.addEventListener('click', executeRetryForSelected);
      btnToggleCarryFront.addEventListener('click', toggleCarryFrontForSelected);

      // 壁物理設定 UI イベント
      chkWallPhysics.addEventListener('change', () => {
        wallConfig.enabled = chkWallPhysics.checked;
        if (wallConfig.enabled) {
          robots.forEach((r) => { if (r.visible) resolveRobotWallCollisions(r, false); });
          renderRobots();
        }
        showToast(wallConfig.enabled ? '木枠の壁物理衝突を ON にしました' : '木枠の壁物理衝突を OFF にしました');
      });
      chkRobotCollision.addEventListener('change', () => {
        wallConfig.robotCollision = chkRobotCollision.checked;
      });
      inpWallStyle.addEventListener('change', () => {
        wallConfig.style = inpWallStyle.value;
        renderWallsLayer();
        renderDetailAView();
      });
      inpWallRestitution.addEventListener('input', () => {
        wallConfig.restitution = parseFloat(inpWallRestitution.value) || 0;
        lblWallRestitution.textContent = wallConfig.restitution.toFixed(2);
      });

