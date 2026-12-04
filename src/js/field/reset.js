      // 既存機体を作り直さず、試合中に変化する状態だけを初期化する。
      function resetExistingRobotMatchStates() {
        cancelSupplyActions();
        const sideCounts = { red: 0, blue: 0 };
        for (const r of robots) {
          const side = r.startSide === 'blue' || r.startSide === 'red'
            ? r.startSide : (r.team === 'blue' ? 'blue' : 'red');
          const center = side === 'red' ? RED_START_CENTER : BLUE_START_CENTER;
          const index = sideCounts[side]++;
          r.x = center.x;
          r.y = center.y + (index % 3) * 14 - (index > 0 ? 14 : 0);
          r.angle = side === 'red' ? 0 : 180;
          r.vxMm = 0;
          r.vyMm = 0;
          r.omegaDeg = 0;
          r.isBraking = false;
          r.carriedFrontId = null;
          (r.holders || []).forEach(h => { h.heldSupplyId = null; });
          (r.frontHolders || []).forEach(h => { h.heldFrontId = null; });
        }
        if (!robots.some(r => r.id === selectedRobotId)) {
          selectedRobotId = robots[0]?.id ?? null;
        }
      }

      resetObjectsBtn.addEventListener('click', () => {
        const init = getInitialObjects();
        basketsState = init.baskets;
        suppliesState = init.supplies;
        resetExistingRobotMatchStates();
        pressedDriveKeys.clear();
        pressedDigits.length = 0;
        if (activeDragEl) activeDragEl.classList.remove('dragging');
        activeDragEl = null;
        activeDragData = null;
        matchState = {
          redTouchedSupply: false,
          blueTouchedSupply: false,
          redFouls: 0,
          blueFouls: 0,
          redFrontLifts: 0,
          blueFrontLifts: 0,
          possessionWinner: null,
          possessionTimeText: '',
          possessionDismissed: false,
          timerRemainingSec: 180,
          timerRunning: false,
          timerMode: 'match3',
          timerElapsedSec: 0
        };
        renderHeadZones();
        renderWallsLayer();
        renderFieldObjects();
        syncInspectorUI();
        renderRobots();
        updateScoreboard();
        updateTimerUI();
        const selected = getSelectedRobot();
        if (selected) updateCoordHUD(selected, selected.x, selected.y);
        else {
          selectedObjName.textContent = 'オブジェクト未選択';
          selectedObjCoords.textContent = 'フィールド左下基準: X: --- mm, Y: --- mm';
          selectedObjSpeed.textContent = 'V: 0 mm/s';
        }
        saveActiveProjectState();
        showToast('機体設定を保持し、盤面・点数・タイマーを初期化しました');
      });

