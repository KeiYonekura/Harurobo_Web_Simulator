      // ルール3準拠 リトライ実行
      function executeRetryForSelected() {
        cancelSupplyActions();
        const r = getSelectedRobot();
        if (!r) {
          showToast('リトライするロボットを選択してください');
          return;
        }
        const wasInTrench = isRobotInAnyTrench(r);

        // 搭載中のフロント処理（ルール3.10）
        if (r.carriedFrontId) {
          const front = basketsState.find((b) => b.id === r.carriedFrontId);
          r.carriedFrontId = null;
          if (front) {
            const hzOwner = getFrontHeadZoneOwner(front);
            if (!hzOwner) {
              const num = parseInt(front.id.replace('front-', ''), 10) || 1;
              const defaultY = [132.7, 325.0, 513.5, 705.8][num - 1] || 325.0;
              front.x = 903;
              front.y = defaultY;
            }
          }
        }

        // 保持中のサプライはプラントへ戻す（ルール3.12）
        if (r.holders) {
          r.holders.forEach((h) => {
            if (!h.heldSupplyId) return;
            const sup = suppliesState.find((s) => s.id === h.heldSupplyId);
            h.heldSupplyId = null;
            if (sup) {
              const initSup = getInitialObjects().supplies.find((x) => x.id === sup.id);
              if (initSup) {
                sup.x = initSup.x;
                sup.y = initSup.y;
              }
            }
          });
        }

        const isRed = r.team === 'red' || r.startSide === 'red';
        const center = isRed ? RED_START_CENTER : BLUE_START_CENTER;
        r.x = center.x;
        r.y = center.y;
        r.angle = isRed ? 0 : 180;
        r.vxMm = 0;
        r.vyMm = 0;
        r.omegaDeg = 0;
        r.isBraking = false;

        if (wasInTrench) {
          if (r.team === 'red') matchState.redFouls += 1;
          else if (r.team === 'blue') matchState.blueFouls += 1;
        }

        renderFieldObjects();
        syncInspectorUI();
        renderRobots();
        updateScoreboard();
        updateCoordHUD(r, r.x, r.y);

        if (wasInTrench) {
          showToast(`⚠ [リトライ＋ファール 2.10.1(1)] ${r.name} がトレンチ内でリトライ（相手へ+5点）`);
        } else {
          showToast(`[リトライ] ${r.name} をスタートゾーンへ戻しました`);
        }
      }

