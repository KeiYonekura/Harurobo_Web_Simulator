      // フロント搭載・設置トグル（Fキー / ボタン）
      function syncCarriedFronts() {
        robots.forEach((r) => {
          if (!r.carriedFrontId) return;
          const front = basketsState.find((b) => b.id === r.carriedFrontId);
          if (!front) {
            r.carriedFrontId = null;
            return;
          }
          const rad = ((r.angle || 0) * Math.PI) / 180;
          const distPx = ((r.lengthMm || 650) * 0.5 + (r.armReachMm || 0) + 170) * PX_PER_MM;
          front.x = r.x + Math.cos(rad) * distPx;
          front.y = r.y + Math.sin(rad) * distPx;
          front.vxMm = front.vyMm = 0;
          const el = basketsLayer.querySelector(`[data-id="${front.id}"]`);
          if (el) el.setAttribute('transform', `translate(${front.x}, ${front.y})`);
        });
        syncStoredSupplies();
      }

      function toggleCarryFrontForSelected() {
        const r = getSelectedRobot();
        if (!r || !r.visible) {
          showToast('表示中のロボットを選択してください');
          return;
        }
        if (r.carriedFrontId) {
          const f = basketsState.find((b) => b.id === r.carriedFrontId);
          r.carriedFrontId = null;
          if (f) {
            clampCircleOutsideWalls(f);
            showToast(`[フロント設置] ${f.label} を接地しました`);
          }
          renderFieldObjects();
          renderRobots();
          syncInspectorUI();
          updateScoreboard();
          return;
        }

        // 近くのフロントを探索
        let nearest = null;
        let bestDist = Infinity;
        const reachPx = ((Math.max(r.lengthMm, r.widthMm) * 0.5) + (r.armReachMm || 0) + 340) * PX_PER_MM;
        basketsState.forEach((b) => {
          if (b.strategyHeldBy || b.type !== 'front') return;
          const alreadyCarried = robots.some((other) => other.carriedFrontId === b.id);
          if (alreadyCarried) return;
          const d = Math.hypot(b.x - r.x, b.y - r.y);
          if (d <= reachPx + b.radius && d < bestDist) {
            bestDist = d;
            nearest = b;
          }
        });

        if (!nearest) {
          showToast('搭載範囲内にフロントがありません（フロントへ近づいてFキー）');
          return;
        }

        // 2.6.2 / 2.7.2 キャンプ収納回数チェック（警告表示しつつシミュレーションは許容）
        const teamCamp = basketsState.find((b) => b.type === 'camp' && b.team === r.team);
        const campCount = teamCamp && teamCamp.storedSupplyIds ? teamCamp.storedSupplyIds.length : 0;
        const usedLifts = r.team === 'red' ? matchState.redFrontLifts : (r.team === 'blue' ? matchState.blueFrontLifts : 0);

        r.carriedFrontId = nearest.id;
        if (r.team === 'red') matchState.redFrontLifts += 1;
        else if (r.team === 'blue') matchState.blueFrontLifts += 1;

        syncCarriedFronts();
        renderFieldObjects();
        renderRobots();
        syncInspectorUI();
        updateScoreboard();

        if (usedLifts + 1 > campCount && (r.team === 'red' || r.team === 'blue')) {
          showToast(`⚠ [2.7.2注意] ${nearest.label} を搭載（キャンプ収納${campCount}回に対し${usedLifts + 1}回目）`);
        } else {
          showToast(`[フロント搭載] ${r.name} が ${nearest.label} を搭載しました（Fで設置）`);
        }
      }

