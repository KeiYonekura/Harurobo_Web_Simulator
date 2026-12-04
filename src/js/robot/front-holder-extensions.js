      // =========================================================================
      // v12 拡張モジュール:
      // 1. 図面拡大表示時の「操作開始 / 操作終了」ボタン連動
      // 2. フローティングバーのタイマー押下でもロボット操作開始＆拡大表示連動
      // 3. インスペクター各セクションの折りたたみ＆一括開閉
      // 4. フロント保持円 (Front Holders) 設定・描画・搭載追従
      // =========================================================================
      const focusToggleControlBtn = document.getElementById('focusToggleControlBtn');
      const focusControlModeIcon = document.getElementById('focusControlModeIcon');
      const focusToggleControlText = document.getElementById('focusToggleControlText');
      const focusViewTimerMirror = document.getElementById('focusViewTimerMirror');
      const toggleAllInspectorSectionsBtn = document.getElementById('toggleAllInspectorSectionsBtn');
      const btnAddFrontHolder = document.getElementById('btnAddFrontHolder');
      const frontHoldersList = document.getElementById('frontHoldersList');

      let frontHolderSeq = 1;

      function ensureRobotFrontHolders(robot) {
        if (!robot) return;
        if (!Array.isArray(robot.frontHolders)) {
          robot.frontHolders = [
            {
              id: `fholder-${frontHolderSeq++}`,
              offsetXMm: 480,
              offsetYMm: 0,
              diameterMm: 300,
              heldFrontId: robot.carriedFrontId || null
            }
          ];
        }
        if (robot.carriedFrontId) {
          const linked = robot.frontHolders.some((fh) => fh.heldFrontId === robot.carriedFrontId);
          if (!linked && robot.frontHolders.length > 0) {
            robot.frontHolders[0].heldFrontId = robot.carriedFrontId;
          }
        }
      }

      const _origInitDefaultRobots = initDefaultRobots;
      initDefaultRobots = function () {
        _origInitDefaultRobots();
        frontHolderSeq = 1;
        robots.forEach((r) => ensureRobotFrontHolders(r));
      };

      const _origSpawnRobot = spawnRobot;
      spawnRobot = function (side) {
        _origSpawnRobot(side);
        const r = getSelectedRobot();
        if (r) {
          ensureRobotFrontHolders(r);
          syncInspectorUI();
          renderRobots();
        }
      };

      const _origBuildRobotSvgGroup = buildRobotSvgGroup;
      buildRobotSvgGroup = function (r, isDetailA, detailTeam) {
        ensureRobotFrontHolders(r);
        const g = _origBuildRobotSvgGroup(r, isDetailA, detailTeam);
        const rotGroup = g.querySelector('g');
        if (rotGroup && r.frontHolders && r.frontHolders.length > 0) {
          const scaleFactor = isDetailA ? DETAIL_A_SCALE : 1;
          r.frontHolders.forEach((fh, fIdx) => {
            const fx = fh.offsetXMm * PX_PER_MM * scaleFactor;
            const fy = fh.offsetYMm * PX_PER_MM * scaleFactor;
            const fr = (fh.diameterMm / 2) * PX_PER_MM * scaleFactor;
            const isHoldingFront = Boolean(fh.heldFrontId);

            rotGroup.appendChild(createSvgEl('circle', {
              cx: fx, cy: fy, r: fr,
              fill: isHoldingFront ? '#fef3c7' : '#fffbeb',
              'fill-opacity': isHoldingFront ? '0.45' : '0.32',
              stroke: isHoldingFront ? '#b45309' : '#d97706',
              'stroke-width': isDetailA ? '2.2' : '1.4',
              class: 'robot-front-circle'
            }));

            const fLabel = createSvgEl('text', {
              x: fx,
              y: fy - fr - (isDetailA ? 3 : 1.5),
              'text-anchor': 'middle',
              fill: isHoldingFront ? '#92400e' : '#b45309',
              'font-size': isDetailA ? '9.5' : '6.5',
              'font-weight': '800',
              'font-family': "'Inter', sans-serif"
            });
            fLabel.textContent = `F${fIdx + 1}`;
            rotGroup.appendChild(fLabel);
          });
        }
        return g;
      };

      function renderFrontHoldersInspector(robot) {
        if (!frontHoldersList) return;
        ensureRobotFrontHolders(robot);
        frontHoldersList.innerHTML = '';
        if (!robot || !robot.frontHolders || robot.frontHolders.length === 0) {
          frontHoldersList.innerHTML = `<div class="text-[11px] text-gray-500 text-center py-2 border border-dashed border-gray-700 rounded">フロント保持円はありません（「+ フロント円を追加」で作成）</div>`;
          return;
        }

        robot.frontHolders.forEach((fh, idx) => {
          const heldFront = fh.heldFrontId ? basketsState.find((b) => b.id === fh.heldFrontId) : null;
          const card = document.createElement('div');
          card.className = 'bg-gray-900/90 border border-gray-700 rounded-md p-2.5 space-y-2';

          const header = document.createElement('div');
          header.className = 'flex items-center justify-between gap-1.5 border-b border-gray-800 pb-1.5';
          const statusHtml = heldFront
            ? `<span class="px-1.5 py-0.5 rounded bg-amber-900/80 text-amber-200 border border-amber-700 text-[10px] font-semibold">搭載中: ${heldFront.shortLabel}</span>`
            : `<span class="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700 text-[10px]">空き</span>`;

          header.innerHTML = `
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-bold text-amber-300 text-[11px]">フロント保持円 #${idx + 1}</span>
              ${statusHtml}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-action="toggle-front" class="px-1.5 py-0.5 rounded ${heldFront ? 'bg-amber-700 hover:bg-amber-600' : 'bg-gray-700 hover:bg-amber-700'} text-white text-[10px] font-semibold">
                ${heldFront ? '設置' : '搭載'}
              </button>
              <button type="button" data-action="remove" class="px-1.5 py-0.5 rounded bg-gray-700 hover:bg-rose-700 text-gray-300 hover:text-white text-[10px]">削除</button>
            </div>
          `;

          header.querySelector('[data-action="toggle-front"]').addEventListener('click', () => {
            toggleCarryFrontOnSlot(robot, idx);
          });

          header.querySelector('[data-action="remove"]').addEventListener('click', () => {
            if (fh.heldFrontId && robot.carriedFrontId === fh.heldFrontId) {
              robot.carriedFrontId = null;
            }
            robot.frontHolders.splice(idx, 1);
            syncInspectorUI();
            renderRobots();
            updateScoreboard();
            showToast(`フロント保持円 #${idx + 1} を削除しました`);
          });

          card.appendChild(header);
          card.appendChild(createCircleOffsetControl('前後位置 X (前方+ / 後方-)', fh.offsetXMm, -800, 1000, 'accent-amber-500', 'text-amber-300', 'focus:border-amber-500', (v) => {
            fh.offsetXMm = v;
            syncCarriedFronts();
            renderRobots();
          }));
          card.appendChild(createCircleOffsetControl('左右位置 Y (右+ / 左-)', fh.offsetYMm, -800, 800, 'accent-amber-500', 'text-amber-300', 'focus:border-amber-500', (v) => {
            fh.offsetYMm = v;
            syncCarriedFronts();
            renderRobots();
          }));
          card.appendChild(createCircleOffsetControl('フロント保持円の直径 D', fh.diameterMm, 150, 500, 'accent-amber-500', 'text-amber-300', 'focus:border-amber-500', (v) => {
            fh.diameterMm = v;
            renderRobots();
          }));

          frontHoldersList.appendChild(card);
        });
      }

      if (btnAddFrontHolder) {
        btnAddFrontHolder.addEventListener('click', () => {
          const r = getSelectedRobot();
          if (!r) return;
          ensureRobotFrontHolders(r);
          const count = r.frontHolders.length;
          const presets = [
            { x: 480, y: 0 },
            { x: -480, y: 0 },
            { x: 0, y: 480 },
            { x: 0, y: -480 }
          ];
          const p = presets[count % presets.length];
          r.frontHolders.push({
            id: `fholder-${frontHolderSeq++}`,
            offsetXMm: p.x,
            offsetYMm: p.y,
            diameterMm: 300,
            heldFrontId: null
          });
          syncInspectorUI();
          renderRobots();
          showToast(`${r.name} にフロント保持円 #${r.frontHolders.length} を追加しました`);
        });
      }

      syncCarriedFronts = function () {
        robots.forEach((r) => {
          ensureRobotFrontHolders(r);
          let hasAnyFront = false;
          if (r.frontHolders && r.frontHolders.length > 0) {
            r.frontHolders.forEach((fh) => {
              if (!fh.heldFrontId) return;
              const front = basketsState.find((b) => b.id === fh.heldFrontId);
              if (!front) {
                fh.heldFrontId = null;
                return;
              }
              hasAnyFront = true;
              r.carriedFrontId = front.id;
              const pos = getLocalCircleWorldPos(r, fh);
              front.x = pos.x;
              front.y = pos.y;
              front.vxMm = front.vyMm = 0;
              const el = basketsLayer.querySelector(`[data-id="${front.id}"]`);
              if (el) el.setAttribute('transform', `translate(${front.x}, ${front.y})`);
            });
          }
          if (!hasAnyFront && r.carriedFrontId) {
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
          }
        });
        syncStoredSupplies();
      };

      function toggleCarryFrontOnSlot(r, slotIdx = null) {
        if (!r || !r.visible) {
          showToast('表示中のロボットを選択してください');
          return;
        }
        ensureRobotFrontHolders(r);

        if (slotIdx !== null && r.frontHolders[slotIdx] && r.frontHolders[slotIdx].heldFrontId) {
          const fh = r.frontHolders[slotIdx];
          const f = basketsState.find((b) => b.id === fh.heldFrontId);
          fh.heldFrontId = null;
          const nextHeld = r.frontHolders.find((x) => x.heldFrontId);
          r.carriedFrontId = nextHeld ? nextHeld.heldFrontId : null;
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

        if (slotIdx === null && (r.carriedFrontId || r.frontHolders.some((fh) => fh.heldFrontId))) {
          const releasedNames = [];
          r.frontHolders.forEach((fh) => {
            if (!fh.heldFrontId) return;
            const f = basketsState.find((b) => b.id === fh.heldFrontId);
            fh.heldFrontId = null;
            if (f) {
              clampCircleOutsideWalls(f);
              releasedNames.push(f.label);
            }
          });
          if (r.carriedFrontId) {
            const f = basketsState.find((b) => b.id === r.carriedFrontId);
            r.carriedFrontId = null;
            if (f && !releasedNames.includes(f.label)) {
              clampCircleOutsideWalls(f);
              releasedNames.push(f.label);
            }
          }
          renderFieldObjects();
          renderRobots();
          syncInspectorUI();
          updateScoreboard();
          showToast(`[フロント設置] ${releasedNames.join('・') || 'フロント'} を接地しました`);
          return;
        }

        if (robotHasFront(r)) { showToast("フロントは同時に1個まで搭載できます"); return; }
        if (!frontLiftCredits(r.team)) { showToast("キャンプ収納が不足しています（1個につき1回搭載）"); return; }
        const candidateSlots = slotIdx !== null
          ? [r.frontHolders[slotIdx]].filter(Boolean)
          : r.frontHolders.filter((fh) => !fh.heldFrontId);

        let targetSlot = null;
        let nearest = null;
        let bestDist = Infinity;

        if (candidateSlots.length > 0) {
          candidateSlots.forEach((fh) => {
            const pos = getLocalCircleWorldPos(r, fh);
            basketsState.forEach((b) => {
              if (b.strategyHeldBy || b.type !== 'front') return;
              const alreadyCarried = robots.some((other) =>
                other.carriedFrontId === b.id ||
                (other.frontHolders && other.frontHolders.some((x) => x.heldFrontId === b.id)) ||
                (other.holders && other.holders.some((x) => x.heldSupplyId === b.id))
              );
              if (alreadyCarried) return;
              const d = Math.hypot(b.x - pos.x, b.y - pos.y);
              if (pickupContact(r, fh, b) && circleWallFree(pos.x,pos.y,b.radius) && d < bestDist) {
                bestDist = d;
                nearest = b;
                targetSlot = fh;
              }
            });
          });
        }

        if (!nearest) {
          showToast('フロント保持円の範囲内にフロントがありません（保持円位置を調整するか近づいてFキー）');
          return;
        }

        const teamCamp = basketsState.find((b) => b.type === 'camp' && b.team === r.team);
        const campCount = teamCamp && teamCamp.storedSupplyIds ? teamCamp.storedSupplyIds.length : 0;
        const usedLifts = r.team === 'red' ? matchState.redFrontLifts : (r.team === 'blue' ? matchState.blueFrontLifts : 0);

        if (targetSlot) {
          targetSlot.heldFrontId = nearest.id;
        }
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

      toggleCarryFrontForSelected = function () {
        toggleCarryFrontOnSlot(getSelectedRobot(), null);
      };

      const _origSyncInspectorUI = syncInspectorUI;
      syncInspectorUI = function () {
        _origSyncInspectorUI();
        const current = getSelectedRobot();
        renderFrontHoldersInspector(current);
      };

      const _origExecuteRetryForSelected = executeRetryForSelected;
      executeRetryForSelected = function () {
        const r = getSelectedRobot();
        if (r && r.frontHolders) {
          r.frontHolders.forEach((fh) => { fh.heldFrontId = null; });
        }
        _origExecuteRetryForSelected();
      };

