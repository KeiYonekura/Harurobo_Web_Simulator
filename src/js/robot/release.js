      // =========================================================================
      // サプライ放出（排出）実行：specificReleaserIdx 指定対応
      // =========================================================================
      function executeReleaseAction(releaseAll = false, specificReleaserIdx = null) {
        const r = getSelectedRobot();
        if (!r || !r.visible) {
          showToast('表示中のロボットを選択してください');
          return;
        }
        if (!r.holders || r.holders.length === 0) {
          showToast(`${r.name} はサプライを保持していません`);
          return;
        }

        const heldItems = r.holders
          .map((h, idx) => ({ holder: h, holderIdx: idx }))
          .filter((item) => Boolean(item.holder.heldSupplyId));

        if (heldItems.length === 0) {
          showToast(`[放出] ${r.name} はサプライを保持していません`);
          return;
        }

        const hasReleasers = r.releasers && r.releasers.length > 0;

        if (specificReleaserIdx !== null) {
          if (!hasReleasers || specificReleaserIdx < 0 || specificReleaserIdx >= r.releasers.length) {
            showToast(`${r.name} に排出円 #${specificReleaserIdx + 1} は存在しません（全${r.releasers ? r.releasers.length : 0}個）`);
            return;
          }
        }

        // 数字キー指定時は、同じ番号の保持円にサプライがあればそれを優先、なければ先頭の保持サプライを放出
        let targets;
        if (releaseAll) {
          targets = heldItems;
        } else if (specificReleaserIdx !== null) {
          const matchingHolder = heldItems.find((item) => item.holderIdx === specificReleaserIdx);
          targets = [matchingHolder || heldItems[0]];
        } else {
          targets = [heldItems[0]];
        }

        const releasedLabels = [];
        const storedBasketNames = [];
        let lastReleaserNum = null;
        const usedReleaserCounts = {};

        targets.forEach((item, seqIdx) => {
          const sup = suppliesState.find((s) => s.id === item.holder.heldSupplyId);
          item.holder.heldSupplyId = null;
          if (!sup) return;

          if (hasReleasers) {
            const relIdx = specificReleaserIdx !== null
              ? specificReleaserIdx
              : (item.holderIdx < r.releasers.length ? item.holderIdx : seqIdx % r.releasers.length);
            const releaser = r.releasers[relIdx];
            const pos = getReleaserWorldPos(r, releaser);

            const countOnThis = usedReleaserCounts[relIdx] || 0;
            usedReleaserCounts[relIdx] = countOnThis + 1;

            let offsetX = 0;
            let offsetY = 0;
            if (countOnThis > 0) {
              const spreadAngle = ((countOnThis - 1) * 2 * Math.PI) / Math.max(3, targets.length);
              offsetX = Math.cos(spreadAngle) * 7;
              offsetY = Math.sin(spreadAngle) * 7;
            }

            sup.x = Math.max(545, Math.min(1260, pos.x + offsetX));
            sup.y = Math.max(65, Math.min(775, pos.y + offsetY));
            lastReleaserNum = relIdx + 1;
          }

          sup.vxMm = sup.vyMm = 0;
          const storedBasket = tryStoreSupplyInBasket(sup);
          if (storedBasket) {
            storedBasketNames.push(storedBasket.label);
            if (storedBasket.type === 'front') {
              const hzOwner = getFrontHeadZoneOwner(storedBasket);
              if (hzOwner !== sup.team) {
                showToast(`⚠ [2.7.8注意] ${storedBasket.label}は相手HZ外のためD得点対象外です`);
              }
            }
          }

          const mainSupEl = suppliesLayer.querySelector(`[data-id="${sup.id}"]`);
          if (mainSupEl) {
            mainSupEl.setAttribute('transform', `translate(${sup.x}, ${sup.y})`);
            if (mainSupEl.parentNode) {
              mainSupEl.parentNode.appendChild(mainSupEl);
            }
          }
          releasedLabels.push(sup.label);
        });

        renderFieldObjects();
        syncInspectorUI();
        renderRobots();
        updateScoreboard();

        if (storedBasketNames.length > 0) {
          const uniqueBaskets = [...new Set(storedBasketNames)].join('・');
          const relNote = lastReleaserNum ? `（排出円 #${lastReleaserNum}）` : '';
          showToast(`[バスケット収納] ${releasedLabels.length}個を ${uniqueBaskets} に投入しました！${relNote}`);
        } else if (releasedLabels.length === 1) {
          const destText = hasReleasers ? `排出円 #${lastReleaserNum} へ放出しました` : 'その場で放出しました';
          showToast(`[放出] ${r.name}: ${releasedLabels[0]} を${destText}`);
        } else {
          const destText = hasReleasers ? '排出円へ一括放出しました' : 'すべて放出しました';
          showToast(`[全放出] ${r.name}: ${releasedLabels.length} 個のサプライを${destText}`);
        }
      }

