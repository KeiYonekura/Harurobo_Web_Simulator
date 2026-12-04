      btnAddHolder.addEventListener('click', () => {
        const r = getSelectedRobot();
        if (!r) return;
        if (!r.holders) r.holders = [];
        const count = r.holders.length;
        const defaultOffsets = [
          { x: r.lengthMm/2 + 35, y: 0 },
          { x: r.lengthMm/2 + 35, y: -140 },
          { x: r.lengthMm/2 + 35, y: 140 },
          { x: -r.lengthMm/2 - 35, y: 0 }
        ];
        const preset = defaultOffsets[count % defaultOffsets.length];
        r.holders.push({
          id: `holder-${holderSeq++}`,
          offsetXMm: preset.x,
          offsetYMm: preset.y,
          diameterMm: 120,
          heldSupplyId: null
        });
        syncInspectorUI();
        renderRobots();
        showToast(`${r.name} に保持円 #${r.holders.length} を追加しました`);
      });

      btnAddReleaser.addEventListener('click', () => {
        const r = getSelectedRobot();
        if (!r) return;
        if (!r.releasers) r.releasers = [];
        const count = r.releasers.length;
        const defaultOffsets = [
          { x: 360, y: 0 },
          { x: 360, y: -140 },
          { x: 360, y: 140 },
          { x: -360, y: 0 }
        ];
        const preset = defaultOffsets[count % defaultOffsets.length];
        r.releasers.push({
          id: `releaser-${releaserSeq++}`,
          offsetXMm: preset.x,
          offsetYMm: preset.y,
          diameterMm: 120
        });
        syncInspectorUI();
        renderRobots();
        showToast(`${r.name} に排出円 #${r.releasers.length} を追加しました`);
      });

      inpRobotVisible.addEventListener('change', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.visible = inpRobotVisible.checked;
        renderRobots();
      });

      inpRobotName.addEventListener('input', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.name = inpRobotName.value || 'ロボット';
        syncInspectorUI();
        renderRobots();
        updateCoordHUD(r, r.x, r.y);
      });

      inpRobotTeam.addEventListener('change', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.team = inpRobotTeam.value;
        syncInspectorUI();
        renderRobots();
      });

      function applyPositionInputs() {
        const r = getSelectedRobot();
        if (!r) return;
        const xMm = parseFloat(inpRobotX.value) || 0;
        const yMm = parseFloat(inpRobotY.value) || 0;
        const { svgX, svgY } = fieldMmToSvg(xMm, yMm);
        r.x = svgX;
        r.y = svgY;
        renderRobots();
        updateCoordHUD(r, r.x, r.y);
      }
      inpRobotX.addEventListener('input', applyPositionInputs);
      inpRobotY.addEventListener('input', applyPositionInputs);

      btnReturnStartZone.addEventListener('click', () => {
        const r = getSelectedRobot();
        if (!r) return;
        const isRed = r.team === 'red' || r.startSide === 'red';
        const center = isRed ? RED_START_CENTER : BLUE_START_CENTER;
        r.x = center.x;
        r.y = center.y;
        r.angle = isRed ? 0 : 180;
        r.vxMm = 0;
        r.vyMm = 0;
        r.omegaDeg = 0;
        r.isBraking = false;
        syncInspectorUI();
        renderRobots();
        updateCoordHUD(r, r.x, r.y);
        showToast(`${r.name} をスタートゾーンへ戻しました`);
      });

      // Physics & Inertia パラメータ入力イベント
      function applyPhysMaxSpeed(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const v = Math.max(200, Math.min(6000, parseFloat(val) || 1800));
        r.maxSpeedMm = v;
        inpDriveSpeed.value = v;
        inpPhysMaxSpeedRange.value = Math.min(5000, v);
        inpPhysMaxSpeed.value = v;
        lblPhysMaxSpeed.textContent = `${v} mm/s`;
      }
      inpDriveSpeed.addEventListener('input', (e) => applyPhysMaxSpeed(e.target.value));
      inpPhysMaxSpeedRange.addEventListener('input', (e) => applyPhysMaxSpeed(e.target.value));
      inpPhysMaxSpeed.addEventListener('input', (e) => applyPhysMaxSpeed(e.target.value));

      function applyPhysMaxAccel(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const v = Math.max(200, Math.min(20000, parseFloat(val) || 3000));
        r.maxAccelMm = v;
        inpPhysMaxAccelRange.value = Math.min(15000, v);
        inpPhysMaxAccel.value = v;
        lblPhysMaxAccel.textContent = `${v} mm/s²`;
      }
      inpPhysMaxAccelRange.addEventListener('input', (e) => applyPhysMaxAccel(e.target.value));
      inpPhysMaxAccel.addEventListener('input', (e) => applyPhysMaxAccel(e.target.value));

      function applyPhysBrake(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const v = Math.max(200, Math.min(30000, parseFloat(val) || 5000));
        r.brakePowerMm = v;
        inpPhysBrakeRange.value = Math.min(20000, v);
        inpPhysBrake.value = v;
        lblPhysBrake.textContent = `${v} mm/s²`;
      }
      inpPhysBrakeRange.addEventListener('input', (e) => applyPhysBrake(e.target.value));
      inpPhysBrake.addEventListener('input', (e) => applyPhysBrake(e.target.value));

      function applyPhysFriction(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const parsed = parseFloat(val);
        const v = Math.max(0, Math.min(3.0, Number.isNaN(parsed) ? 0.60 : parsed));
        r.frictionMu = v;
        inpPhysFrictionRange.value = Math.min(2.0, v);
        inpPhysFriction.value = v.toFixed(2);
        lblPhysFriction.textContent = v.toFixed(2);
      }
      inpPhysFrictionRange.addEventListener('input', (e) => applyPhysFriction(e.target.value));
      inpPhysFriction.addEventListener('input', (e) => applyPhysFriction(e.target.value));

      function applyPhysMass(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const v = Math.max(0.5, Math.min(50.0, parseFloat(val) || 12.0));
        r.massKg = v;
        inpPhysMassRange.value = Math.min(30.0, v);
        inpPhysMass.value = v.toFixed(1);
        lblPhysMass.textContent = `${v.toFixed(1)} kg`;
        if (v <= 20.0) {
          massRuleBadge.textContent = '20kg以下 適合';
          massRuleBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-900/80 text-emerald-300 border border-emerald-700';
        } else {
          massRuleBadge.textContent = '20kg超過 (規定外)';
          massRuleBadge.className = 'text-[10px] px-1.5 py-0.5 rounded font-semibold bg-rose-900/80 text-rose-300 border border-rose-700';
        }
        updateCoordHUD(r, r.x, r.y);
      }
      inpPhysMassRange.addEventListener('input', (e) => applyPhysMass(e.target.value));
      inpPhysMass.addEventListener('input', (e) => applyPhysMass(e.target.value));

      document.querySelectorAll('.preset-phys-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = getSelectedRobot();
          if (!r) return;
          const [spd, acc, brk, mu, mass] = btn.getAttribute('data-phys-preset').split(',').map(Number);
          r.maxSpeedMm = spd;
          r.maxAccelMm = acc;
          r.brakePowerMm = brk;
          r.frictionMu = mu;
          r.massKg = mass;
          syncInspectorUI();
          updateCoordHUD(r, r.x, r.y);
          showToast(`${r.name} の力学パラメータを変更しました（${mass}kg / μ=${mu}）`);
        });
      });

      function applyAngle(val) {
        const r = getSelectedRobot();
        if (!r) return;
        const deg = Math.max(-360, Math.min(360, parseFloat(val) || 0));
        r.angle = deg;
        inpRobotAngleRange.value = Math.max(-180, Math.min(180, deg));
        inpRobotAngle.value = deg;
        lblRobotAngle.textContent = `${deg}°`;
        renderRobots();
      }
      inpRobotAngleRange.addEventListener('input', (e) => applyAngle(e.target.value));
      inpRobotAngle.addEventListener('input', (e) => applyAngle(e.target.value));

      function applyWidth(val) {
        const r = getSelectedRobot();
        if (!r) return;
        r.widthMm = Math.max(150, Math.min(1500, parseFloat(val) || 650));
        syncInspectorUI();
        renderRobots();
      }
      inpRobotWidthRange.addEventListener('input', (e) => applyWidth(e.target.value));
      inpRobotWidth.addEventListener('input', (e) => applyWidth(e.target.value));

      function applyLength(val) {
        const r = getSelectedRobot();
        if (!r) return;
        r.lengthMm = Math.max(150, Math.min(1500, parseFloat(val) || 650));
        syncInspectorUI();
        renderRobots();
      }
      inpRobotLengthRange.addEventListener('input', (e) => applyLength(e.target.value));
      inpRobotLength.addEventListener('input', (e) => applyLength(e.target.value));

      function applyArmReach(val) {
        const r = getSelectedRobot();
        if (!r) return;
        r.armReachMm = Math.max(0, Math.min(1000, parseFloat(val) || 0));
        syncInspectorUI();
        renderRobots();
      }
      inpArmReachRange.addEventListener('input', (e) => applyArmReach(e.target.value));
      inpArmReach.addEventListener('input', (e) => applyArmReach(e.target.value));

      inpRobotShape.addEventListener('change', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.shape = inpRobotShape.value;
        renderRobots();
      });

      inpShowRobotDims.addEventListener('change', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.showDims = inpShowRobotDims.checked;
        renderRobots();
      });

      inpShowTurnCircle.addEventListener('change', () => {
        const r = getSelectedRobot();
        if (!r) return;
        r.showTurnCircle = inpShowTurnCircle.checked;
        renderRobots();
      });

      document.querySelectorAll('.preset-size-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = getSelectedRobot();
          if (!r) return;
          const [w, l, a] = btn.getAttribute('data-preset').split(',').map(Number);
          r.widthMm = w;
          r.lengthMm = l;
          r.armReachMm = a;
          syncInspectorUI();
          renderRobots();
          showToast(`サイズを ${w}×${l}mm (アーム+${a}mm) に変更しました`);
        });
      });

