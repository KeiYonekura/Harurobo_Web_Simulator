      function createCircleOffsetControl(labelText, value, min, max, accentClass, textColorClass, focusBorderClass, onChange) {
        const wrap = document.createElement('div');
        wrap.innerHTML = `
          <div class="flex justify-between text-gray-400 text-[10px] mb-0.5">
            <span>${labelText}</span>
            <span class="font-mono ${textColorClass}">${value} mm</span>
          </div>
          <div class="flex items-center gap-2">
            <input type="range" min="${min}" max="${max}" step="5" value="${value}" class="flex-1 ${accentClass} cursor-pointer">
            <input type="number" min="${min}" max="${max}" step="5" value="${value}" class="w-16 bg-gray-800 border border-gray-600 rounded px-1.5 py-0.5 font-mono text-right text-gray-100 ${focusBorderClass} focus:outline-none">
          </div>
        `;
        const valLabel = wrap.querySelector('.font-mono');
        const rangeEl = wrap.querySelector('input[type="range"]');
        const numEl = wrap.querySelector('input[type="number"]');

        function handleVal(v) {
          const parsed = Math.max(min, Math.min(max, parseFloat(v) || 0));
          rangeEl.value = parsed;
          numEl.value = parsed;
          valLabel.textContent = `${parsed} mm`;
          onChange(parsed);
        }
        rangeEl.addEventListener('input', (e) => handleVal(e.target.value));
        numEl.addEventListener('input', (e) => handleVal(e.target.value));
        return wrap;
      }

      function renderSupplyHoldersInspector(robot) {
        supplyHoldersList.innerHTML = '';
        if (!robot || !robot.holders || robot.holders.length === 0) {
          supplyHoldersList.innerHTML = `<div class="text-[11px] text-gray-500 text-center py-2 border border-dashed border-gray-700 rounded">保持円はありません（「+ 保持円を追加」で作成）</div>`;
          return;
        }

        robot.holders.forEach((h, idx) => {
          const heldSup = h.heldSupplyId ? suppliesState.find((s) => s.id === h.heldSupplyId) : null;
          const card = document.createElement('div');
          card.className = 'bg-gray-900/90 border border-gray-700 rounded-md p-2.5 space-y-2';

          const header = document.createElement('div');
          header.className = 'flex items-center justify-between gap-1.5 border-b border-gray-800 pb-1.5';
          const statusHtml = heldSup
            ? `<span class="px-1.5 py-0.5 rounded bg-emerald-900/80 text-emerald-300 border border-emerald-700 text-[10px] font-semibold">保持中: ${heldSup.label}</span>`
            : `<span class="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700 text-[10px]">空き</span>`;

          header.innerHTML = `
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-bold text-cyan-300 text-[11px]">保持円 #${idx + 1}</span>
              <span class="px-1 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800 text-[9px] font-mono">キー${idx + 1}</span>
              ${statusHtml}
            </div>
            <div class="flex items-center gap-1 shrink-0">
              ${heldSup ? `<button type="button" data-action="release" class="px-1.5 py-0.5 rounded bg-amber-700/80 hover:bg-amber-600 text-white text-[10px]">解除</button>` : ''}
              <button type="button" data-action="remove" class="px-1.5 py-0.5 rounded bg-gray-700 hover:bg-rose-700 text-gray-300 hover:text-white text-[10px]">削除</button>
            </div>
          `;

          const releaseBtn = header.querySelector('[data-action="release"]');
          if (releaseBtn) {
            releaseBtn.addEventListener('click', () => {
              const sup = suppliesState.find((s) => s.id === h.heldSupplyId);
              h.heldSupplyId = null;
              if (sup) {
                const stored = tryStoreSupplyInBasket(sup);
                if (stored) {
                  renderFieldObjects();
                  updateScoreboard();
                }
              }
              syncInspectorUI();
              renderRobots();
              showToast(`保持円 #${idx + 1} のサプライ保持を解除しました`);
            });
          }

          const removeBtn = header.querySelector('[data-action="remove"]');
          removeBtn.addEventListener('click', () => {
            robot.holders.splice(idx, 1);
            syncInspectorUI();
            renderRobots();
            showToast(`保持円 #${idx + 1} を削除しました`);
          });

          card.appendChild(header);
          card.appendChild(createCircleOffsetControl('前後位置 X (前方+ / 後方-)', h.offsetXMm, -600, 800, 'accent-cyan-500', 'text-cyan-300', 'focus:border-cyan-500', (v) => { h.offsetXMm = v; renderRobots(); }));
          card.appendChild(createCircleOffsetControl('左右位置 Y (右+ / 左-)', h.offsetYMm, -600, 600, 'accent-cyan-500', 'text-cyan-300', 'focus:border-cyan-500', (v) => { h.offsetYMm = v; renderRobots(); }));
          card.appendChild(createCircleOffsetControl('保持円の直径 D', h.diameterMm, 60, 300, 'accent-cyan-500', 'text-cyan-300', 'focus:border-cyan-500', (v) => { h.diameterMm = v; renderRobots(); }));

          supplyHoldersList.appendChild(card);
        });
      }

      function renderSupplyReleasersInspector(robot) {
        supplyReleasersList.innerHTML = '';
        if (!robot || !robot.releasers || robot.releasers.length === 0) {
          supplyReleasersList.innerHTML = `<div class="text-[11px] text-gray-500 text-center py-2 border border-dashed border-gray-700 rounded">排出円はありません（「+ 排出円を追加」で作成）</div>`;
          return;
        }

        const hasHeldSupply = robot.holders && robot.holders.some((h) => Boolean(h.heldSupplyId));

        robot.releasers.forEach((rel, idx) => {
          const card = document.createElement('div');
          card.className = 'bg-gray-900/90 border border-gray-700 rounded-md p-2.5 space-y-2';

          const header = document.createElement('div');
          header.className = 'flex items-center justify-between gap-1.5 border-b border-gray-800 pb-1.5';

          header.innerHTML = `
            <div class="flex items-center gap-1.5 min-w-0">
              <span class="font-bold text-purple-300 text-[11px]">排出円 #${idx + 1}</span>
              <span class="px-1 py-0.2 rounded bg-purple-950/80 text-purple-300 border border-purple-800/80 text-[9px] font-mono">キー${idx + 1}</span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-action="release-here"
                class="px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${hasHeldSupply ? 'bg-purple-600 hover:bg-purple-500 text-white' : 'bg-gray-800 text-gray-500 cursor-not-allowed'}"
                ${hasHeldSupply ? '' : 'disabled'}>
                ここへ放出
              </button>
              <button type="button" data-action="remove" class="px-1.5 py-0.5 rounded bg-gray-700 hover:bg-rose-700 text-gray-300 hover:text-white text-[10px]">削除</button>
            </div>
          `;

          const releaseHereBtn = header.querySelector('[data-action="release-here"]');
          if (releaseHereBtn && hasHeldSupply) {
            releaseHereBtn.addEventListener('click', () => executeReleaseAction(false, idx));
          }

          const removeBtn = header.querySelector('[data-action="remove"]');
          removeBtn.addEventListener('click', () => {
            robot.releasers.splice(idx, 1);
            syncInspectorUI();
            renderRobots();
            showToast(`排出円 #${idx + 1} を削除しました`);
          });

          card.appendChild(header);
          card.appendChild(createCircleOffsetControl('前後位置 X (前方+ / 後方-)', rel.offsetXMm, -600, 800, 'accent-purple-500', 'text-purple-300', 'focus:border-purple-500', (v) => { rel.offsetXMm = v; renderRobots(); }));
          card.appendChild(createCircleOffsetControl('左右位置 Y (右+ / 左-)', rel.offsetYMm, -600, 600, 'accent-purple-500', 'text-purple-300', 'focus:border-purple-500', (v) => { rel.offsetYMm = v; renderRobots(); }));
          card.appendChild(createCircleOffsetControl('排出円の直径 D', rel.diameterMm, 60, 300, 'accent-purple-500', 'text-purple-300', 'focus:border-purple-500', (v) => { rel.diameterMm = v; renderRobots(); }));

          supplyReleasersList.appendChild(card);
        });
      }

      function syncInspectorUI() {
        robotCountBadge.textContent = `${robots.length} 台稼働中`;
        robotSelectorList.innerHTML = '';

        robots.forEach((r) => {
          const isSel = r.id === selectedRobotId;
          const dotColor = r.team === 'red' ? 'bg-red-500' : r.team === 'blue' ? 'bg-blue-500' : r.team === 'emerald' ? 'bg-emerald-500' : 'bg-amber-500';
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = isSel
            ? 'px-2 py-1.5 rounded bg-indigo-600 text-white font-semibold text-[11px] flex items-center gap-1.5 truncate border border-indigo-400 shadow-xs'
            : 'px-2 py-1.5 rounded bg-gray-900 hover:bg-gray-700 text-gray-300 font-medium text-[11px] flex items-center gap-1.5 truncate border border-gray-700';
          btn.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor} shrink-0"></span><span class="truncate"></span>`;
          btn.lastElementChild.textContent = r.name;
          btn.addEventListener('click', () => {
            selectedRobotId = r.id;
            syncInspectorUI();
            renderRobots();
            updateCoordHUD(r, r.x, r.y);
          });
          robotSelectorList.appendChild(btn);
        });

        const current = robots.find((r) => r.id === selectedRobotId);
        if (!current) {
          robotInspectorFields.classList.add('opacity-40', 'pointer-events-none');
          supplyHoldersList.innerHTML = '';
          supplyReleasersList.innerHTML = '';
          return;
        }
        robotInspectorFields.classList.remove('opacity-40', 'pointer-events-none');

        inpRobotVisible.checked = current.visible;
        inpRobotName.value = current.name;
        inpRobotTeam.value = current.team;

        const { xMm, yMm } = svgToFieldMm(current.x, current.y);
        inpRobotX.value = xMm;
        inpRobotY.value = yMm;

        const roundedAngle = Math.round(current.angle);
        inpRobotAngleRange.value = Math.max(-180, Math.min(180, roundedAngle));
        inpRobotAngle.value = roundedAngle;
        lblRobotAngle.textContent = `${roundedAngle}°`;

        inpRobotWidthRange.value = current.widthMm;
        inpRobotWidth.value = current.widthMm;
        inpRobotLengthRange.value = current.lengthMm;
        inpRobotLength.value = current.lengthMm;

        inpArmReachRange.value = current.armReachMm;
        inpArmReach.value = current.armReachMm;
        lblArmReach.textContent = `${current.armReachMm} mm`;

        inpRobotShape.value = current.shape;
        inpShowRobotDims.checked = current.showDims;
        inpShowTurnCircle.checked = current.showTurnCircle;

        const fitsStartZone = current.widthMm <= 700 && (current.lengthMm + current.armReachMm) <= 700;
        if (fitsStartZone) {
          startZoneFitBadge.textContent = '700×700 適合';
          startZoneFitBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-900/80 text-emerald-300 border border-emerald-700';
        } else {
          startZoneFitBadge.textContent = '700枠超過 (展開時)';
          startZoneFitBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-amber-900/80 text-amber-300 border border-amber-700';
        }

        // 力学・慣性パラメータ同期
        const maxSpd = current.maxSpeedMm ?? 1800;
        const maxAcc = current.maxAccelMm ?? 3000;
        const brk = current.brakePowerMm ?? 5000;
        const mu = current.frictionMu ?? 0.60;
        const mass = current.massKg ?? 12.0;

        inpDriveSpeed.value = maxSpd;
        inpRotSpeed.value = current.maxRotSpeedDeg ?? 150;
        lblRotSpeed.textContent = `${inpRotSpeed.value} °/s`;
        document.getElementById('inpPickupSec').value = supplyActionSeconds(current,'pickup');
        document.getElementById('inpReleaseSec').value = supplyActionSeconds(current,'deposit');
        inpPhysMaxSpeedRange.value = Math.max(200, Math.min(5000, maxSpd));
        inpPhysMaxSpeed.value = maxSpd;
        lblPhysMaxSpeed.textContent = `${maxSpd} mm/s`;

        inpPhysMaxAccelRange.value = Math.max(200, Math.min(15000, maxAcc));
        inpPhysMaxAccel.value = maxAcc;
        lblPhysMaxAccel.textContent = `${maxAcc} mm/s²`;

        inpPhysBrakeRange.value = Math.max(500, Math.min(20000, brk));
        inpPhysBrake.value = brk;
        lblPhysBrake.textContent = `${brk} mm/s²`;

        inpPhysFrictionRange.value = Math.max(0, Math.min(2, mu));
        inpPhysFriction.value = mu.toFixed(2);
        lblPhysFriction.textContent = mu.toFixed(2);

        inpPhysMassRange.value = Math.max(1, Math.min(30, mass));
        inpPhysMass.value = mass.toFixed(1);
        lblPhysMass.textContent = `${mass.toFixed(1)} kg`;

        if (mass <= 20.0) {
          massRuleBadge.textContent = '20kg以下 適合';
          massRuleBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-900/80 text-emerald-300 border border-emerald-700';
        } else {
          massRuleBadge.textContent = '20kg超過 (規定外)';
          massRuleBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-rose-900/80 text-rose-300 border border-rose-700';
        }

        updatePhysicsTelemetryUI(current);
        renderSupplyHoldersInspector(current);
        renderSupplyReleasersInspector(current);
        if (btnToggleCarryFrontText) {
          if (current.carriedFrontId) {
            const cf = basketsState.find((b) => b.id === current.carriedFrontId);
            btnToggleCarryFrontText.textContent = cf ? `${cf.shortLabel}を設置` : 'フロント設置';
          } else {
            btnToggleCarryFrontText.textContent = 'フロント搭載';
          }
        }
      }

      function updatePhysicsTelemetryUI(robot) {
        if (!teleSpeed || !teleOmega || !teleState) return;
        if (!robot) {
          teleSpeed.textContent = '0 mm/s';
          teleOmega.textContent = '0 °/s';
          teleState.textContent = '停止';
          teleState.className = 'text-gray-400 font-bold font-sans';
          return;
        }
        const spd = Math.round(Math.hypot(robot.vxMm || 0, robot.vyMm || 0));
        const omg = Math.round(robot.omegaDeg || 0);
        teleSpeed.textContent = `${spd} mm/s`;
        teleOmega.textContent = `${omg} °/s`;

        if (robot.isBraking && (spd > 5 || Math.abs(omg) > 2)) {
          teleState.textContent = 'ブレーキ';
          teleState.className = 'text-rose-400 font-bold font-sans';
        } else if (spd >= (robot.maxSpeedMm || 1800) - 15) {
          teleState.textContent = '最高速';
          teleState.className = 'text-amber-300 font-bold font-sans';
        } else if (spd > 15 || Math.abs(omg) > 2) {
          const thrusting = isControlMode && (
            pressedDriveKeys.has('w') || pressedDriveKeys.has('a') ||
            pressedDriveKeys.has('s') || pressedDriveKeys.has('d') ||
            pressedDriveKeys.has('q') || pressedDriveKeys.has('e')
          );
          teleState.textContent = thrusting ? '加速/走行' : '慣性滑走';
          teleState.className = thrusting ? 'text-emerald-300 font-bold font-sans' : 'text-sky-300 font-bold font-sans';
        } else {
          teleState.textContent = '停止';
          teleState.className = 'text-gray-400 font-bold font-sans';
        }
      }

