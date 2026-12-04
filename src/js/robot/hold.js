      // v14.7: full containment in the visible holding circle (SVG units).
      function pickupRadius(slot, object) {
        return Math.max(0, Number(slot.diameterMm) || 0) * PX_PER_MM / 2 - object.radius;
      }
      function pickupContact(robot, slot, object) {
        const p = getLocalCircleWorldPos(robot, slot);
        const clearance = pickupRadius(slot, object);
        return clearance >= -1e-7 && Math.hypot(p.x-object.x,p.y-object.y) <= clearance + 1e-7;
      }
      function frontLiftCredits(team) {
        const camp = basketsState.find(b=>b.type==='camp' && b.team===team);
        return Math.max(0, (camp?.storedSupplyIds?.filter(id=>suppliesState.some(s=>s.id===id&&s.team===team)).length || 0) - (matchState[team+'FrontLifts'] || 0));
      }
      function robotHasFront(r) {
        return Boolean(r.carriedFrontId || (r.frontHolders||[]).some(h=>h.heldFrontId) || (r.holders||[]).some(h=>basketsState.some(b=>b.type==='front'&&b.id===h.heldSupplyId)));
      }
      // =========================================================================
      // サプライ収納（保持）実行：specificHolderIdx 指定対応
      // =========================================================================
      function executeHoldAction(specificHolderIdx = null) {
        const r = getSelectedRobot();
        if (!r || !r.visible) {
          showToast('表示中のロボットを選択してください');
          return;
        }
        if (!r.holders || r.holders.length === 0) {
          showToast(`${r.name} には保持円 (Supply Holder) がありません`);
          return;
        }

        let targetHolders = [];
        if (specificHolderIdx !== null) {
          if (specificHolderIdx < 0 || specificHolderIdx >= r.holders.length) {
            showToast(`${r.name} に保持円 #${specificHolderIdx + 1} は存在しません（全${r.holders.length}個）`);
            return;
          }
          const targetH = r.holders[specificHolderIdx];
          if (targetH.heldSupplyId) {
            showToast(`保持円 #${specificHolderIdx + 1} はすでにサプライを保持中です`);
            return;
          }
          targetHolders = [{ holder: targetH, idx: specificHolderIdx }];
        } else {
          targetHolders = r.holders
            .map((h, idx) => ({ holder: h, idx }))
            .filter((item) => !item.holder.heldSupplyId);
          if (targetHolders.length === 0) {
            showToast(`${r.name} の保持円はすべて満杯です`);
            return;
          }
        }

        const newlyHeld = [];

        targetHolders.forEach(({ holder, idx }) => {
          const pos = getHolderWorldPos(r, holder);


          let nearestSup = null;
          let nearestDist = Infinity;

          suppliesState.forEach((s) => {
            if (s.team !== r.team || s.strategyReservedBy || isSupplyHeldByAnyRobot(s.id)) return;
            if (findBasketStoringSupply(s.id)) return;
            const dist = Math.hypot(s.x - pos.x, s.y - pos.y);
            if (pickupContact(r, holder, s) && dist < nearestDist) {
              nearestDist = dist;
              nearestSup = s;
            }
          });

          if (nearestSup) {
            holder.heldSupplyId = nearestSup.id;
            nearestSup.vxMm=nearestSup.vyMm=0;
            nearestSup.x = pos.x;
            nearestSup.y = pos.y;
            const mainSupEl = suppliesLayer.querySelector(`[data-id="${nearestSup.id}"]`);
            if (mainSupEl) {
              mainSupEl.setAttribute('transform', `translate(${nearestSup.x}, ${nearestSup.y})`);
            }
            newlyHeld.push({ label: nearestSup.label, holderNum: idx + 1 });
          }
        });

        if (newlyHeld.length > 0) {
          syncInspectorUI();
          renderRobots();
          if (newlyHeld.length === 1) {
            showToast(`[収納] ${r.name} 保持円 #${newlyHeld[0].holderNum}: ${newlyHeld[0].label} を収納しました`);
          } else {
            showToast(`[収納] ${r.name}: ${newlyHeld.length} 個のサプライを収納しました`);
          }
        } else {
          const slotStr = specificHolderIdx !== null ? `保持円 #${specificHolderIdx + 1}` : '保持円';
          showToast(`[収納] ${r.name} の${slotStr}の範囲内に未保持サプライがありません`);
        }
      }

