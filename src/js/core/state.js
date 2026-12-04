      // 公式ルール2.00 配点・ヘッドゾーン設定
      let scoreConfig = {
        touchSupply: 5,      // A: サプライ接触 (5点)
        campBonus: 5,        // B: キャンプ収納 (上限5点)
        headZoneBonus: 20,   // C: 相手側HZ完全進入 (20点/個)
        frontPerSupply: 5,   // D: HZ完全進入フロント内の自色サプライ (5点/個)
        foulPenalty: 5,      // 2.10 ファール (相手へ+5点/回)
        headZoneRule: 'push_enemy' // 'push_enemy': 右=赤/左=青
      };

      // 試合状態（接触フラグ・ファール・フロント搭載回数・3分タイマー・ポゼッション）
      let matchState = {
        redTouchedSupply: false,
        blueTouchedSupply: false,
        redFouls: 0,
        blueFouls: 0,
        redFrontLifts: 0,
        blueFrontLifts: 0,
        possessionWinner: null,
        possessionTimeText: '',
        possessionDismissed: false,
        timerRemainingSec: 180,
        timerRunning: false
      };

      let scenariosState = [];
      let lastScoreReport = null;

      // 操縦キー＆数字キー押下状態
      const pressedDriveKeys = new Set();
      const pressedDigits = []; // 押下中の数字キー（1〜9）を順に保持
      let lastFrameTime = performance.now();

      // 背景パン移動用状態
      let isPanning = false;
      let panStartX = 0;
      let panStartY = 0;

      // オブジェクトドラッグ用状態
      let activeDragEl = null;
      let activeDragData = null;
      let activeDragIsDetailA = false;
      let activeDragDetailTeam = null;
      let dragStartPointerSvg = { x: 0, y: 0 };
      let dragStartObjMain = { x: 0, y: 0 };

      // 管理状態配列
      let basketsState = [];
      let suppliesState = [];
      let robots = [];
      let commentsState = [];
      let selectedRobotId = null;
      let robotSeq = 1;
      let holderSeq = 1;
      let releaserSeq = 1;
      let toastTimer = null;

      function createSvgEl(tag, attrs) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [k, v] of Object.entries(attrs)) {
          el.setAttribute(k, v);
        }
        return el;
      }

