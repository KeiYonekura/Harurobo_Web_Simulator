      // フィールド座標変換定数（1mm = 0.098px）
      const FIELD_ORIGIN_X = 560;
      const FIELD_TOP_Y = 80;
      const FIELD_BOTTOM_Y = 758.55;
      const PX_PER_MM = 0.098;

      // 第1〜第4トレンチエリアのY範囲（木枠エンクロージャーで分割された4本の通路）
      const TRENCH_BANDS = [
        { num: 1, yMin: 83.72,  yMax: 181.72 }, // 第1トレンチエリア
        { num: 2, yMin: 279.72, yMax: 370.28 }, // 第2トレンチエリア
        { num: 3, yMin: 468.28, yMax: 558.83 }, // 第3トレンチエリア
        { num: 4, yMin: 656.83, yMax: 754.83 }  // 第4トレンチエリア
      ];

      // ヘッドゾーンのX範囲（各トレンチエリアの両端区画：添付図面準拠 内法350mm = 34.30px）
      const LEFT_HEAD_ZONE_MIN_X = 754.14;
      const LEFT_HEAD_ZONE_MAX_X = 788.44;
      const RIGHT_HEAD_ZONE_MIN_X = 1017.56;
      const RIGHT_HEAD_ZONE_MAX_X = 1051.86;

      // スタートゾーン中心座標
      const RED_START_CENTER = { x: 612.72, y: 419.28 };
      const BLUE_START_CENTER = { x: 1193.28, y: 419.28 };

      // 詳細図 A (1:20) のロボット追従パラメータ
      const DETAIL_A_SCALE = 2.35;
      const DETAIL_A_CLIP_CENTER = { x: 235, y: 430 };
      const DETAIL_A_CLIP_RADIUS = 145;

