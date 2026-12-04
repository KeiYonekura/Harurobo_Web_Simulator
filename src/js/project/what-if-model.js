      // What-If 条件から実際のフィールド盤面を自動構築する関数
      function buildSnapshotFromWhatifParams(p) {
        const init = getInitialObjects();
        const bList = init.baskets;
        const sList = init.supplies;

        initDefaultRobots();
        const rList = deepClone(robots);
        // 赤・青ロボットをスタートゾーン外（HZ外）またはHZ内に配置
        if (!p.redOutHz) {
          rList[0].x = RIGHT_HEAD_ZONE_MIN_X + 17;
          rList[0].y = TRENCH_BANDS[0].yMin + 45;
        }
        if (!p.blueOutHz) {
          rList[1].x = LEFT_HEAD_ZONE_MIN_X + 17;
          rList[1].y = TRENCH_BANDS[3].yMin + 45;
        }

        const redCamp = bList.find((b) => b.id === 'camp-red');
        const blueCamp = bList.find((b) => b.id === 'camp-blue');
        const fronts = bList.filter((b) => b.type === 'front');

        const redSups = sList.filter((s) => s.team === 'red');
        const blueSups = sList.filter((s) => s.team === 'blue');
        let rIdx = 0;
        let bIdx = 0;

        // キャンプ収納（最大15個のうち指定数）
        for (let i = 0; i < Math.min(p.redB, redSups.length); i++) {
          redCamp.storedSupplyIds.push(redSups[rIdx++].id);
        }
        for (let i = 0; i < Math.min(p.blueB, blueSups.length); i++) {
          blueCamp.storedSupplyIds.push(blueSups[bIdx++].id);
        }

        // フロント配置（赤は右HZ、青は左HZ。合計4フロントまで排他的に割当）
        const redFrontCnt = Math.min(4, p.redC);
        const blueFrontCnt = Math.min(4 - redFrontCnt, p.blueC);
        const redHzFronts = [];
        const blueHzFronts = [];

        for (let i = 0; i < redFrontCnt; i++) {
          fronts[i].x = (RIGHT_HEAD_ZONE_MIN_X + RIGHT_HEAD_ZONE_MAX_X) / 2;
          fronts[i].y = (TRENCH_BANDS[i].yMin + TRENCH_BANDS[i].yMax) / 2;
          redHzFronts.push(fronts[i]);
        }
        for (let i = 0; i < blueFrontCnt; i++) {
          const fIdx = 3 - i;
          fronts[fIdx].x = (LEFT_HEAD_ZONE_MIN_X + LEFT_HEAD_ZONE_MAX_X) / 2;
          fronts[fIdx].y = (TRENCH_BANDS[fIdx].yMin + TRENCH_BANDS[fIdx].yMax) / 2;
          blueHzFronts.push(fronts[fIdx]);
        }

        // HZ内フロントへの自色サプライ均等配分
        const availRedForFront = Math.min(p.redD, redSups.length - rIdx);
        if (redHzFronts.length > 0) {
          for (let i = 0; i < availRedForFront; i++) {
            redHzFronts[i % redHzFronts.length].storedSupplyIds.push(redSups[rIdx++].id);
          }
        }
        const availBlueForFront = Math.min(p.blueD, blueSups.length - bIdx);
        if (blueHzFronts.length > 0) {
          for (let i = 0; i < availBlueForFront; i++) {
            blueHzFronts[i % blueHzFronts.length].storedSupplyIds.push(blueSups[bIdx++].id);
          }
        }

        // サプライ座標をバスケット中心へ同期
        bList.forEach((b) => {
          b.storedSupplyIds.forEach((supId, idx) => {
            const sup = sList.find((s) => s.id === supId);
            if (!sup) return;
            const off = getStoredSlotOffset(idx, b.storedSupplyIds.length, b.radius, sup.radius);
            sup.x = b.x + off.dx;
            sup.y = b.y + off.dy;
          });
        });

        return {
          basketsState: bList,
          suppliesState: sList,
          robots: rList,
          selectedRobotId: rList[0].id,
          scoreConfig: deepClone(scoreConfig),
          wallConfig: deepClone(wallConfig),
          matchState: {
            redTouchedSupply: Boolean(p.redA || p.redB > 0 || availRedForFront > 0),
            blueTouchedSupply: Boolean(p.blueA || p.blueB > 0 || availBlueForFront > 0),
            redFouls: p.redFoul || 0,
            blueFouls: p.blueFoul || 0,
            redFrontLifts: redFrontCnt,
            blueFrontLifts: blueFrontCnt,
            possessionWinner: null,
            possessionTimeText: '',
            possessionDismissed: false,
            timerRemainingSec: 180,
            timerRunning: false
          }
        };
      }

      // スナップショット単体のスコア計算（比較表用）
      function computeSnapshotSummary(snap) {
        const sc = snap.scoreConfig || scoreConfig;
        const ms = snap.matchState || {};
        const bList = snap.basketsState || [];
        const sList = snap.suppliesState || [];
        const rList = snap.robots || [];

        const isPush = (sc.headZoneRule || 'push_enemy') === 'push_enemy';
        const red = { a: ms.redTouchedSupply ? (sc.touchSupply ?? 5) : 0, b: 0, c: 0, d: 0, foulBonus: (ms.blueFouls || 0) * (sc.foulPenalty ?? 5), foulsCommitted: ms.redFouls || 0, hzFronts: 0, hzWithBall: 0, possession: false };
        const blue = { a: ms.blueTouchedSupply ? (sc.touchSupply ?? 5) : 0, b: 0, c: 0, d: 0, foulBonus: (ms.redFouls || 0) * (sc.foulPenalty ?? 5), foulsCommitted: ms.blueFouls || 0, hzFronts: 0, hzWithBall: 0, possession: false };

        bList.forEach((b) => {
          const ids = b.storedSupplyIds || [];
          let rCnt = 0, bCnt = 0;
          ids.forEach((id) => {
            const s = sList.find((x) => x.id === id);
            if (!s) return;
            if (s.team === 'red') rCnt++;
            else if (s.team === 'blue') bCnt++;
          });
          if (b.type === 'camp') {
            if (b.team === 'red' && ids.length > 0) red.b = sc.campBonus ?? 5;
            if (b.team === 'blue' && ids.length > 0) blue.b = sc.campBonus ?? 5;
          } else if (b.type === 'front') {
            const tol = 2.5;
            const num = parseInt((b.id || '').replace('front-', ''), 10);
            const band = TRENCH_BANDS.find((tb) => tb.num === num);
            const inY = band ? (b.y - b.radius >= band.yMin - tol && b.y + b.radius <= band.yMax + tol) : false;
            if (inY) {
              const inL = (b.x - b.radius >= LEFT_HEAD_ZONE_MIN_X - tol && b.x + b.radius <= LEFT_HEAD_ZONE_MAX_X + tol);
              const inR = (b.x - b.radius >= RIGHT_HEAD_ZONE_MIN_X - tol && b.x + b.radius <= RIGHT_HEAD_ZONE_MAX_X + tol);
              const owner = inR ? (isPush ? 'red' : 'blue') : (inL ? (isPush ? 'blue' : 'red') : null);
              if (owner === 'red') {
                red.hzFronts++;
                red.d += rCnt * (sc.frontPerSupply ?? 5);
                if (rCnt > 0) red.hzWithBall++;
              } else if (owner === 'blue') {
                blue.hzFronts++;
                blue.d += bCnt * (sc.frontPerSupply ?? 5);
                if (bCnt > 0) blue.hzWithBall++;
              }
            }
          }
        });

        red.c = red.hzFronts * (sc.headZoneBonus ?? 20);
        blue.c = blue.hzFronts * (sc.headZoneBonus ?? 20);
        red.total = red.a + red.b + red.c + red.d + red.foulBonus;
        blue.total = blue.a + blue.b + blue.c + blue.d + blue.foulBonus;

        const redOutHz = !rList.some((r) => r.visible && r.team === 'red' && isRobotInAnyHeadZone(r));
        const blueOutHz = !rList.some((r) => r.visible && r.team === 'blue' && isRobotInAnyHeadZone(r));
        red.possession = (red.hzFronts === 4 && red.hzWithBall === 4 && redOutHz);
        blue.possession = (blue.hzFronts === 4 && blue.hzWithBall === 4 && blueOutHz);

        const verdict = evaluateMatchVerdict(red, blue);
        const redBot = rList.find((r) => r.team === 'red') || rList[0];
        const botSpec = redBot ? `${redBot.widthMm}×${redBot.lengthMm} / ${redBot.massKg}kg / ${redBot.maxSpeedMm}mm/s` : '---';
        return { red, blue, verdict, botSpec };
      }

