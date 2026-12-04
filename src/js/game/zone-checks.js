      // 選択ロボットがヘッドゾーンに進入しているか判定（ポゼッション2.9.1用）
      function isRobotInAnyHeadZone(robot) {
        if (!robot || !robot.visible) return false;
        const pts = robot.shape === 'round'
          ? [
              { x: robot.x, y: robot.y },
              { x: robot.x - (robot.lengthMm / 2) * PX_PER_MM, y: robot.y },
              { x: robot.x + (robot.lengthMm / 2) * PX_PER_MM, y: robot.y },
              { x: robot.x, y: robot.y - (robot.widthMm / 2) * PX_PER_MM },
              { x: robot.x, y: robot.y + (robot.widthMm / 2) * PX_PER_MM }
            ]
          : [...getRobotObbCorners(robot), { x: robot.x, y: robot.y }];

        return TRENCH_BANDS.some((band) => {
          const leftHz = { x: LEFT_HEAD_ZONE_MIN_X, y: band.yMin, w: LEFT_HEAD_ZONE_MAX_X - LEFT_HEAD_ZONE_MIN_X, h: band.yMax - band.yMin };
          const rightHz = { x: RIGHT_HEAD_ZONE_MIN_X, y: band.yMin, w: RIGHT_HEAD_ZONE_MAX_X - RIGHT_HEAD_ZONE_MIN_X, h: band.yMax - band.yMin };
          if (robot.shape === 'round') {
            return Boolean(collideCircleWithAabb(robot, leftHz) || collideCircleWithAabb(robot, rightHz));
          }
          return Boolean(collideObbWithAabb(robot, leftHz) || collideObbWithAabb(robot, rightHz));
        });
      }

      // ロボットがトレンチエリア内にいるか判定（リトライ時ファール2.10.1(1)用）
      function isRobotInAnyTrench(robot) {
        if (!robot || !robot.visible) return false;
        return TRENCH_BANDS.some((band) => {
          const trenchRect = { x: 750.42, y: band.yMin, w: 1055.58 - 750.42, h: band.yMax - band.yMin };
          if (robot.shape === 'round') return Boolean(collideCircleWithAabb(robot, trenchRect));
          return Boolean(collideObbWithAabb(robot, trenchRect));
        });
      }

