      // フィールド図面 1.1.3 準拠の木枠壁コライダー定義（幅38mm=3.72px、高さ89mm）
      const FIELD_INNER_MIN_X = 563.72;
      const FIELD_INNER_MAX_X = 1242.28;
      const FIELD_INNER_MIN_Y = 83.72;
      const FIELD_INNER_MAX_Y = 754.83;

      const FIELD_WALLS = [
        { id: 'wall-top', label: '外周木枠(上)', x: 560, y: 80, w: 686, h: 3.72, kind: 'outer' },
        { id: 'wall-bottom', label: '外周木枠(下)', x: 560, y: 754.83, w: 686, h: 3.72, kind: 'outer' },
        { id: 'wall-left', label: '外周木枠(左)', x: 560, y: 80, w: 3.72, h: 678.55, kind: 'outer' },
        { id: 'wall-right', label: '外周木枠(右)', x: 1242.28, y: 80, w: 3.72, h: 678.55, kind: 'outer' },
        { id: 'wall-enc-1', label: '中央木枠1(第1-2間)', x: 754.14, y: 181.72, w: 297.72, h: 98.0, kind: 'enclosure' },
        { id: 'wall-enc-2', label: '中央木枠2(第2-3間)', x: 754.14, y: 370.28, w: 297.72, h: 98.0, kind: 'enclosure' },
        { id: 'wall-enc-3', label: '中央木枠3(第3-4間)', x: 754.14, y: 558.83, w: 297.72, h: 98.0, kind: 'enclosure' }
      ];

      // 壁物理設定
      let wallConfig = {
        enabled: true,
        robotCollision: true,
        style: 'wood', // 'wood' or 'cad'
        restitution: 0.22,
        wallFriction: 0.35
      };

      const wallHitTimestamps = {};
      let lastRobotContactFoulMs = 0;
      let wallImpactAlertTimer = null;

