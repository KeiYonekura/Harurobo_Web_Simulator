      // -------------------------------------------------------------------------
      // 盤面スナップショット作成 & 復元（ケース検討 & JSON保存共通）
      // -------------------------------------------------------------------------
      function deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
      }

      function captureBoardSnapshot() {
        return {
          basketsState: deepClone(basketsState),
          suppliesState: deepClone(suppliesState),
          robots: deepClone(robots),
          selectedRobotId,
          scoreConfig: deepClone(scoreConfig),
          wallConfig: deepClone(wallConfig),
          matchState: deepClone({ ...matchState, timerRunning: false })
        };
      }

      function applyBoardSnapshot(snap, silent = false) {
        if (!snap) return;
        cancelSupplyActions();
        if (snap.scoreConfig) {
          scoreConfig = { ...scoreConfig, ...deepClone(snap.scoreConfig) };
          inpScoreA.value = scoreConfig.touchSupply;
          inpScoreCamp.value = scoreConfig.campBonus;
          inpScoreHead.value = scoreConfig.headZoneBonus;
          inpScoreFront.value = scoreConfig.frontPerSupply;
          inpHeadZoneRule.value = scoreConfig.headZoneRule || 'push_enemy';
        }
        if (snap.wallConfig) {
          wallConfig = { ...wallConfig, ...deepClone(snap.wallConfig) };
          chkWallPhysics.checked = wallConfig.enabled;
          chkRobotCollision.checked = wallConfig.robotCollision;
          inpWallStyle.value = wallConfig.style;
          inpWallRestitution.value = wallConfig.restitution;
          lblWallRestitution.textContent = Number(wallConfig.restitution).toFixed(2);
        }
        if (snap.basketsState) basketsState = deepClone(snap.basketsState);
        if (snap.suppliesState) suppliesState = deepClone(snap.suppliesState);
        if (snap.robots) {
          robots = deepClone(snap.robots);
          robots.forEach((r) => {
            r.vxMm = 0; r.vyMm = 0; r.omegaDeg = 0; r.isBraking = false;
            if (typeof r.carriedFrontId === 'undefined') r.carriedFrontId = null;
          });
        }
        // Recompute sequence numbers to avoid duplicate IDs after loading a saved project.
        const nextSeq=(items,prefix)=>1+Math.max(0,...items.map(o=>o.id?.startsWith(prefix)?Number(o.id.slice(prefix.length))||0:0));
        robotSeq=Math.max(robotSeq,nextSeq(robots,'robot-'));
        holderSeq=Math.max(holderSeq,nextSeq(robots.flatMap(r=>r.holders||[]),'holder-'));
        releaserSeq=Math.max(releaserSeq,nextSeq(robots.flatMap(r=>r.releasers||[]),'releaser-'));
        frontHolderSeq=Math.max(frontHolderSeq,nextSeq(robots.flatMap(r=>r.frontHolders||[]),'fholder-'));
        selectedRobotId = robots.some(r=>r.id===snap.selectedRobotId) ? snap.selectedRobotId : (robots[0]?.id||null);
        if (snap.matchState) {
          matchState = { ...matchState, ...deepClone(snap.matchState), timerRunning: false };
        }
        renderHeadZones();
        renderWallsLayer();
        renderFieldObjects();
        syncInspectorUI();
        renderRobots();
        updateScoreboard();
        updateTimerUI();
        if (!silent) showToast('盤面状態を復元しました');
      }

