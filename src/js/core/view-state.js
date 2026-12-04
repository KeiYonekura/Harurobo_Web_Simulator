      // View-only turning-radius guide (hidden at launch). Mechanism circles are always visible.
      var showRobotGuides=false;
      const detailVisibility = {red:true,blue:true};
      const COMMENT_STORAGE_KEY = 'kantou_harurobo_2027_comments_v7';

      let showDimensions = false;
      let inspectorOpen = true;
      let isControlMode = false; // false: 編集モード, true: ロボット操作モード
      let scale = 1;
      let translateX = 0;
      let translateY = 0;

      const SCENARIO_STORAGE_KEY = 'kantou_harurobo_2027_scenarios_v10';

