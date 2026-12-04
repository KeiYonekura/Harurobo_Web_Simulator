      function findHoldableItemById(id) {
        if (!id) return null;
        return suppliesState.find((s) => s.id === id)
          || basketsState.find((b) => b.id === id && b.type === 'front')
          || null;
      }

      function getFrontTotalMassKg(front) {
        const cnt = front && front.storedSupplyIds ? front.storedSupplyIds.length : 0;
        return 0.750 + cnt * 0.030;
      }

      function getEffectiveRobotMassKg(robot) {
        let m = Math.max(0.5, robot.massKg ?? 12.0);
        if (robot.holders) {
          robot.holders.forEach((h) => {
            const it = findHoldableItemById(h.heldSupplyId);
            if (!it) return;
            m += it.type === 'front' ? getFrontTotalMassKg(it) : (it.massKg ?? 0.030);
          });
        }
        if (robot.carriedFrontId) {
          const cf = basketsState.find((b) => b.id === robot.carriedFrontId);
          if (cf) m += getFrontTotalMassKg(cf);
        }
        return m;
      }

      // 保持円への収納（サプライ＆フロント両対応）
      const _origExecuteHoldAction = executeHoldAction;
      executeHoldAction = function (specificHolderIdx = null) {
        const r = getSelectedRobot();
        if (!r || !r.visible || !r.holders || r.holders.length === 0) {
          return _origExecuteHoldAction(specificHolderIdx);
        }
        const indices = specificHolderIdx !== null
          ? [specificHolderIdx]
          : r.holders.map((_, i) => i).filter((i) => !r.holders[i].heldSupplyId);

        let heldFrontCount = 0;
        indices.forEach((idx) => {
          const h = r.holders[idx];
          if (!h || h.heldSupplyId || robotHasFront(r) || !frontLiftCredits(r.team)) return;
          const pos = getHolderWorldPos(r, h);
          let nearestFront = null;
          let bestD = Infinity;
          basketsState.forEach((b) => {
            if (b.strategyHeldBy || b.type !== 'front' || isSupplyHeldByAnyRobot(b.id)) return;
            if (robots.some((other) => other.carriedFrontId === b.id || (other.frontHolders||[]).some(f=>f.heldFrontId===b.id))) return;
            const d = Math.hypot(b.x - pos.x, b.y - pos.y);
            if (pickupContact(r,h,b) && circleWallFree(pos.x,pos.y,b.radius) && d < bestD) { bestD = d; nearestFront = b; }
          });
          if (nearestFront) {
            h.heldSupplyId = nearestFront.id;
            nearestFront.x = pos.x;
            nearestFront.y = pos.y;
            nearestFront.vxMm = 0;
            nearestFront.vyMm = 0;
            matchState[r.team+'FrontLifts'] = (matchState[r.team+'FrontLifts']||0)+1;
            heldFrontCount++;
          }
        });
        if (heldFrontCount > 0) {
          syncHeldSupplies();
          syncInspectorUI();
          renderRobots();
          updateScoreboard();
          showToast(`[収納] ${r.name}: フロントを保持円に収納しました`);
          return;
        }
        return _origExecuteHoldAction(specificHolderIdx);
      };

      // 保持中サプライ＆フロント追従同期
      const _origSyncHeldSupplies = syncHeldSupplies;
      syncHeldSupplies = function () {
        _origSyncHeldSupplies();
        let movedFront = false;
        robots.forEach((r) => {
          if (!r.holders) return;
          r.holders.forEach((h) => {
            if (!h.heldSupplyId) return;
            const front = basketsState.find((b) => b.id === h.heldSupplyId && b.type === 'front');
            if (!front) return;
            const pos = getHolderWorldPos(r, h);
            front.x = pos.x;
            front.y = pos.y;
            front.vxMm = front.vyMm = 0;
            const el = basketsLayer.querySelector(`[data-id="${front.id}"]`);
            if (el) el.setAttribute('transform', `translate(${front.x}, ${front.y})`);
            movedFront = true;
          });
        });
        if (movedFront) syncStoredSupplies();
      };

      // 排出円への放出（サプライ＆フロント両対応）
      const _origExecuteReleaseAction = executeReleaseAction;
      executeReleaseAction = function (releaseAll = false, specificReleaserIdx = null) {
        const r = getSelectedRobot();
        if (r && r.holders) {
          const heldFrontSlots = r.holders
            .map((h, idx) => ({ h, idx }))
            .filter(({ h }) => basketsState.some((b) => b.id === h.heldSupplyId && b.type === 'front'));
          if (heldFrontSlots.length > 0) {
            const targets = releaseAll ? heldFrontSlots : [heldFrontSlots[0]];
            targets.forEach(({ h, idx }, seq) => {
              const front = basketsState.find((b) => b.id === h.heldSupplyId);
              h.heldSupplyId = null;
              if (!front) return;
              if (r.releasers && r.releasers.length > 0) {
                const relIdx = specificReleaserIdx !== null
                  ? Math.min(specificReleaserIdx, r.releasers.length - 1)
                  : (idx < r.releasers.length ? idx : seq % r.releasers.length);
                const pos = getReleaserWorldPos(r, r.releasers[relIdx]);
                if(circleWallFree(pos.x,pos.y,front.radius)){front.x = pos.x;front.y = pos.y;}
              }
              const rad = ((r.angle || 0) * Math.PI) / 180;
              front.vxMm = (r.vxMm || 0) * 0.6 + Math.cos(rad) * 65;
              front.vyMm = (r.vyMm || 0) * 0.6 + Math.sin(rad) * 65;
              front.vxMm = front.vyMm = 0;
            });
            syncStoredSupplies();
            renderFieldObjects();
            syncInspectorUI();
            renderRobots();
            updateScoreboard();
            showToast(`[放出] ${r.name}: フロントを排出円位置へ放出しました`);
            if (!releaseAll) return;
          }
        }
        return _origExecuteReleaseAction(releaseAll, specificReleaserIdx);
      };

