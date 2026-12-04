      // =========================================================================
      // 初期オブジェクト・ロボット定義
      // =========================================================================
      function initDefaultRobots() {
        holderSeq = 1;
        releaserSeq = 1;
        robots = [
          {
            id: 'robot-1',
            type: 'robot',
            name: '赤ロボット 1号機',
            team: 'red',
            startSide: 'red',
            x: RED_START_CENTER.x,
            y: RED_START_CENTER.y,
            angle: 0,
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
          },
          {
            id: 'robot-2',
            type: 'robot',
            name: '青ロボット 1号機',
            team: 'blue',
            startSide: 'blue',
            x: BLUE_START_CENTER.x,
            y: BLUE_START_CENTER.y,
            angle: 180,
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
          }
        ];
        robotSeq = 3;
        selectedRobotId = 'robot-1';
      }

      function getInitialObjects() {
        const baskets = [];
        const supplies = [];

        baskets.push({
          id: 'camp-red',
          type: 'camp',
          team: 'red',
          label: '赤キャンプ',
          shortLabel: 'キャンプ',
          radius: 14.455,
          massKg: 0.750,
          vxMm: 0,
          vyMm: 0,
          x: 728.35,
          y: 419.28,
          storedSupplyIds: []
        });
        baskets.push({
          id: 'camp-blue',
          type: 'camp',
          team: 'blue',
          label: '青キャンプ',
          shortLabel: 'キャンプ',
          radius: 14.455,
          massKg: 0.750,
          vxMm: 0,
          vyMm: 0,
          x: 1077.65,
          y: 419.28,
          storedSupplyIds: []
        });

        const trenchCentersY = [
          { num: 1, y: 132.7, x: 903 },
          { num: 2, y: 325.0, x: 903 },
          { num: 3, y: 513.5, x: 903 },
          { num: 4, y: 705.8, x: 903 }
        ];
        trenchCentersY.forEach((t) => {
          baskets.push({
            id: `front-${t.num}`,
            type: 'front',
            team: 'neutral',
            label: `第${t.num}フロント`,
            shortLabel: `第${t.num}フロント`,
            radius: 14.455, massKg: 0.750, vxMm: 0, vyMm: 0,
            x: t.x,
            y: t.y,
            storedSupplyIds: []
          });
        });

        const leftPlantCoords = [
          { x: 578.42, y: 370.28 },
          { x: 607.82, y: 370.28 },
          { x: 637.22, y: 370.28 },
          { x: 666.62, y: 370.28 },
          { x: 666.62, y: 382.53 },
          { x: 666.62, y: 394.78 },
          { x: 666.62, y: 407.03 },
          { x: 666.62, y: 419.28 },
          { x: 666.62, y: 431.53 },
          { x: 666.62, y: 443.78 },
          { x: 666.62, y: 456.03 },
          { x: 578.42, y: 468.28 },
          { x: 607.82, y: 468.28 },
          { x: 637.22, y: 468.28 },
          { x: 666.62, y: 468.28 }
        ];
        leftPlantCoords.forEach((pt, idx) => {
          supplies.push({
            id: `supply-red-${idx + 1}`,
            type: 'supply',
            team: 'red',
            label: `赤サプライ #${idx + 1}`,
            radius: 3.185, massKg: 0.030, vxMm: 0, vyMm: 0,
            x: pt.x,
            y: pt.y
          });
        });

        const rightPlantCoords = [
          { x: 1227.58, y: 370.28 },
          { x: 1198.18, y: 370.28 },
          { x: 1168.78, y: 370.28 },
          { x: 1139.38, y: 370.28 },
          { x: 1139.38, y: 382.53 },
          { x: 1139.38, y: 394.78 },
          { x: 1139.38, y: 407.03 },
          { x: 1139.38, y: 419.28 },
          { x: 1139.38, y: 431.53 },
          { x: 1139.38, y: 443.78 },
          { x: 1139.38, y: 456.03 },
          { x: 1227.58, y: 468.28 },
          { x: 1198.18, y: 468.28 },
          { x: 1168.78, y: 468.28 },
          { x: 1139.38, y: 468.28 }
        ];
        rightPlantCoords.forEach((pt, idx) => {
          supplies.push({
            id: `supply-blue-${idx + 1}`,
            type: 'supply',
            team: 'blue',
            label: `青サプライ #${idx + 1}`,
            radius: 3.185, massKg: 0.030, vxMm: 0, vyMm: 0,
            x: pt.x,
            y: pt.y
          });
        });

        return { baskets, supplies };
      }

