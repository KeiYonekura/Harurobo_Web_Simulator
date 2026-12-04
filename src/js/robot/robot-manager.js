      function spawnRobot(side) {
        const isRed = side === 'red';
        const center = isRed ? RED_START_CENTER : BLUE_START_CENTER;
        const existingSameSide = robots.filter((r) => r.startSide === side).length;
        const offsetY = (existingSameSide % 3) * 14 - (existingSameSide > 0 ? 14 : 0);

        const newRobot = {
          id: `robot-${robotSeq++}`,
          type: 'robot',
          name: `${isRed ? '赤' : '青'}ロボット ${existingSameSide + 1}号機`,
          team: isRed ? 'red' : 'blue',
          startSide: side,
          x: center.x,
          y: center.y + offsetY,
          angle: isRed ? 0 : 180,
          widthMm: 650,
          lengthMm: 650,
          armReachMm: 0,
          shape: 'rect',
          visible: true,
          showDims: true,
          showTurnCircle: false,
          maxSpeedMm: 1800,
          maxAccelMm: 3000,
          brakePowerMm: 5000,
          frictionMu: 0.60,
          massKg: 12.0,
          vxMm: 0,
          vyMm: 0,
          omegaDeg: 0,
          isBraking: false,
          carriedFrontId: null,
          holders: [
            { id: `holder-${holderSeq++}`, offsetXMm: 360, offsetYMm: 0, diameterMm: 120, heldSupplyId: null }
          ],
          releasers: [
            { id: `releaser-${releaserSeq++}`, offsetXMm: 360, offsetYMm: 0, diameterMm: 120 }
          ]
        };
        robots.push(newRobot);
        selectedRobotId = newRobot.id;
        syncInspectorUI();
        renderRobots();
        updateCoordHUD(newRobot, newRobot.x, newRobot.y);
        showToast(`${newRobot.name} を${isRed ? '赤' : '青'}スタートゾーンに出現させました`);
      }

      spawnRedRobotBtn.addEventListener('click', () => spawnRobot('red'));
      spawnBlueRobotBtn.addEventListener('click', () => spawnRobot('blue'));

      deleteSelectedRobotBtn.addEventListener('click', () => {
        if (!selectedRobotId) return;
        const idx = robots.findIndex((r) => r.id === selectedRobotId);
        if (idx === -1) return;
        const removedName = robots[idx].name;
        robots.splice(idx, 1);
        selectedRobotId = robots.length > 0 ? robots[Math.max(0, idx - 1)].id : null;
        syncInspectorUI();
        renderRobots();
        showToast(`${removedName} を削除しました`);
      });

      function getSelectedRobot() {
        return robots.find((r) => r.id === selectedRobotId);
      }

