      // フロントが第1〜第4トレンチエリア内のヘッドゾーンに完全進入しているか判定
      function getFrontHeadZoneOwner(basket) {
        if (basket.strategyHeldBy || basket.type !== 'front') return null;

        // 番号に対応するトレンチエリア（Y方向）に完全進入しているか判定（ルール2.7.6準拠）
        const tol = (duelActive()||duelLastIds?.length===2) ? 1e-6 : 2.5;
        const frontNum = parseInt((basket.id || '').replace('front-', ''), 10);
        const targetBands = (frontNum >= 1 && frontNum <= 4)
          ? TRENCH_BANDS.filter((b) => b.num === frontNum)
          : TRENCH_BANDS;

        const inTrenchY = targetBands.some((band) =>
          (basket.y - basket.radius >= band.yMin - tol) &&
          (basket.y + basket.radius <= band.yMax + tol)
        );
        if (!inTrenchY) return null;

        const inLeftHead = (basket.x - basket.radius >= LEFT_HEAD_ZONE_MIN_X - tol) && (basket.x + basket.radius <= LEFT_HEAD_ZONE_MAX_X + tol);
        const inRightHead = (basket.x - basket.radius >= RIGHT_HEAD_ZONE_MIN_X - tol) && (basket.x + basket.radius <= RIGHT_HEAD_ZONE_MAX_X + tol);

        const isPushEnemy = scoreConfig.headZoneRule === 'push_enemy';
        if (inRightHead) return isPushEnemy ? 'red' : 'blue';
        if (inLeftHead) return isPushEnemy ? 'blue' : 'red';
        return null;
      }

      // 公式ルール 2.12 勝敗判定（ポゼッション -> 総得点 -> D -> C -> B -> A -> ファール少 -> 審判）
      function evaluateMatchVerdict(rScore, bScore) {
        if (rScore.possession && !bScore.possession) return { winner: 'red', label: 'RED 勝利 (ポゼッション)' };
        if (bScore.possession && !rScore.possession) return { winner: 'blue', label: 'BLUE 勝利 (ポゼッション)' };
        if (rScore.total > bScore.total) return { winner: 'red', label: `RED 優勢 (+${rScore.total - bScore.total}pt)` };
        if (bScore.total > rScore.total) return { winner: 'blue', label: `BLUE 優勢 (+${bScore.total - rScore.total}pt)` };
        // 同点時 2.12.1(3) 下位項目 D -> C -> B -> A
        if (rScore.d !== bScore.d) return rScore.d > bScore.d ? { winner: 'red', label: 'RED 優勢 (同点・D点差)' } : { winner: 'blue', label: 'BLUE 優勢 (同点・D点差)' };
        if (rScore.c !== bScore.c) return rScore.c > bScore.c ? { winner: 'red', label: 'RED 優勢 (同点・C点差)' } : { winner: 'blue', label: 'BLUE 優勢 (同点・C点差)' };
        if (rScore.b !== bScore.b) return rScore.b > bScore.b ? { winner: 'red', label: 'RED 優勢 (同点・B点差)' } : { winner: 'blue', label: 'BLUE 優勢 (同点・B点差)' };
        if (rScore.a !== bScore.a) return rScore.a > bScore.a ? { winner: 'red', label: 'RED 優勢 (同点・A点差)' } : { winner: 'blue', label: 'BLUE 優勢 (同点・A点差)' };
        // 2.12.1(4) ファール数が少ないチーム
        if (rScore.foulsCommitted !== bScore.foulsCommitted) {
          return rScore.foulsCommitted < bScore.foulsCommitted
            ? { winner: 'red', label: 'RED 優勢 (同点・反則少)' }
            : { winner: 'blue', label: 'BLUE 優勢 (同点・反則少)' };
        }
        return { winner: 'draw', label: '完全同点 (審判判定)' };
      }

      // 現在の盤面から公式スコア詳細を計算
      function computeCurrentScoreReport() {
        const red = { a: 0, b: 0, c: 0, d: 0, foulBonus: 0, total: 0, campCount: 0, hzFronts: 0, hzFrontsWithOwnSupply: 0, hzOwnSupplyCount: 0, foulsCommitted: matchState.redFouls, robotOutOfHz: true, possession: false };
        const blue = { a: 0, b: 0, c: 0, d: 0, foulBonus: 0, total: 0, campCount: 0, hzFronts: 0, hzFrontsWithOwnSupply: 0, hzOwnSupplyCount: 0, foulsCommitted: matchState.blueFouls, robotOutOfHz: true, possession: false };

        // サプライ接触(A)の自動判定：ロボットが保持中 or キャンプ/フロントに自色サプライが入っている場合も接触済みとみなす
        robots.forEach((r) => {
          if (!r.visible) return;
          if (r.holders && r.holders.some((h) => Boolean(h.heldSupplyId))) {
            if (r.team === 'red') matchState.redTouchedSupply = true;
            if (r.team === 'blue') matchState.blueTouchedSupply = true;
          }
          if (isRobotInAnyHeadZone(r)) {
            if (r.team === 'red') red.robotOutOfHz = false;
            if (r.team === 'blue') blue.robotOutOfHz = false;
          }
        });

        const summaryLines = [];

        basketsState.forEach((b) => {
          const ids = b.storedSupplyIds || [];
          let rCnt = 0;
          let bCnt = 0;
          ids.forEach((id) => {
            const sup = suppliesState.find((s) => s.id === id);
            if (!sup) return;
            if (sup.team === 'red') rCnt++;
            else if (sup.team === 'blue') bCnt++;
          });

          if (b.type === 'camp') {
            if (b.team === 'red') {
              red.campCount = ids.length;
              if (ids.length > 0) matchState.redTouchedSupply = true;
            } else if (b.team === 'blue') {
              blue.campCount = ids.length;
              if (ids.length > 0) matchState.blueTouchedSupply = true;
            }
          } else if (b.type === 'front') {
            const isCarried = robots.some((rob) => rob.carriedFrontId === b.id);
            const headOwner = isCarried ? null : getFrontHeadZoneOwner(b);
            if (headOwner === 'red') {
              red.hzFronts += 1;
              red.hzOwnSupplyCount += rCnt;
              if (rCnt > 0) {
                red.hzFrontsWithOwnSupply += 1;
                matchState.redTouchedSupply = true;
              }
            } else if (headOwner === 'blue') {
              blue.hzFronts += 1;
              blue.hzOwnSupplyCount += bCnt;
              if (bCnt > 0) {
                blue.hzFrontsWithOwnSupply += 1;
                matchState.blueTouchedSupply = true;
              }
            }
          }

          const isCarriedNow = robots.some((rob) => rob.carriedFrontId === b.id);
          const headOwner = isCarriedNow ? null : getFrontHeadZoneOwner(b);
          const headBadge = isCarriedNow
            ? '<span class="text-amber-300 font-bold ml-1">[搭載中]</span>'
            : headOwner === 'red'
              ? '<span class="text-red-400 font-bold ml-1">[赤HZ+20]</span>'
              : headOwner === 'blue'
                ? '<span class="text-blue-400 font-bold ml-1">[青HZ+20]</span>'
                : '';

          summaryLines.push(
            `<div class="flex items-center justify-between">
              <span class="text-gray-300">${b.label}${headBadge}</span>
              <span><span class="text-red-400">赤:${rCnt}</span> <span class="text-blue-400 ml-1">青:${bCnt}</span></span>
            </div>`
          );
        });

        // A: サプライ接触 (5点)
        red.a = matchState.redTouchedSupply ? scoreConfig.touchSupply : 0;
        blue.a = matchState.blueTouchedSupply ? scoreConfig.touchSupply : 0;

        // B: キャンプ収納 (上限5点)
        red.b = red.campCount > 0 ? scoreConfig.campBonus : 0;
        blue.b = blue.campCount > 0 ? scoreConfig.campBonus : 0;

        // C: 相手側HZ完全進入 (20点/個)
        red.c = red.hzFronts * scoreConfig.headZoneBonus;
        blue.c = blue.hzFronts * scoreConfig.headZoneBonus;

        // D: 相手側HZ完全進入フロント内の自色サプライ (5点/個)
        red.d = red.hzOwnSupplyCount * scoreConfig.frontPerSupply;
        blue.d = blue.hzOwnSupplyCount * scoreConfig.frontPerSupply;

        // ファール得点 (相手チームのファール回数 × 5点)
        red.foulBonus = matchState.blueFouls * scoreConfig.foulPenalty;
        blue.foulBonus = matchState.redFouls * scoreConfig.foulPenalty;

        red.total = red.a + red.b + red.c + red.d + red.foulBonus;
        blue.total = blue.a + blue.b + blue.c + blue.d + blue.foulBonus;

        // 2.9 ポゼッション判定
        red.possession = (red.hzFronts === 4 && red.hzFrontsWithOwnSupply === 4 && red.robotOutOfHz);
        blue.possession = (blue.hzFronts === 4 && blue.hzFrontsWithOwnSupply === 4 && blue.robotOutOfHz);

        const verdict = evaluateMatchVerdict(red, blue);
        return { red, blue, verdict, summaryLines };
      }

      function updateScoreboard() {
        const report = computeCurrentScoreReport();
        lastScoreReport = report;
        const { red, blue, verdict, summaryLines } = report;

        redTotalScoreEl.textContent = String(red.total);
        blueTotalScoreEl.textContent = String(blue.total);
        const focusRedScoreEl = document.getElementById('focusRedScore');
        const focusBlueScoreEl = document.getElementById('focusBlueScore');
        if (focusRedScoreEl) focusRedScoreEl.textContent = String(red.total);
        if (focusBlueScoreEl) focusBlueScoreEl.textContent = String(blue.total);
        redScoreDetailEl.textContent = `A:${red.a} B:${red.b} C:${red.c} D:${red.d} F:+${red.foulBonus}`;
        blueScoreDetailEl.textContent = `A:${blue.a} B:${blue.b} C:${blue.c} D:${blue.d} F:+${blue.foulBonus}`;

        if (matchVerdictBadge) {
          matchVerdictBadge.textContent = verdict.label;
          matchVerdictBadge.className = verdict.winner === 'red'
            ? 'text-[9px] font-bold text-red-300 mt-0.5 truncate max-w-[135px]'
            : verdict.winner === 'blue'
              ? 'text-[9px] font-bold text-blue-300 mt-0.5 truncate max-w-[135px]'
              : 'text-[9px] font-semibold text-gray-300 mt-0.5 truncate max-w-[135px]';
        }

        if (chkRedTouched) chkRedTouched.checked = matchState.redTouchedSupply;
        if (chkBlueTouched) chkBlueTouched.checked = matchState.blueTouchedSupply;
        if (lblRedFouls) lblRedFouls.textContent = String(matchState.redFouls);
        if (lblBlueFouls) lblBlueFouls.textContent = String(matchState.blueFouls);
        if (lblRedFrontQuota) {
          lblRedFrontQuota.textContent = `${matchState.redFrontLifts}/${red.campCount}回`;
          lblRedFrontQuota.className = matchState.redFrontLifts > red.campCount ? 'text-rose-400 font-bold' : 'text-amber-300';
        }
        if (lblBlueFrontQuota) {
          lblBlueFrontQuota.textContent = `${matchState.blueFrontLifts}/${blue.campCount}回`;
          lblBlueFrontQuota.className = matchState.blueFrontLifts > blue.campCount ? 'text-rose-400 font-bold' : 'text-amber-300';
        }

        // ポゼッション達成検知 & 表示
        if (redPossessionTag) redPossessionTag.classList.toggle('hidden', !red.possession);
        if (bluePossessionTag) bluePossessionTag.classList.toggle('hidden', !blue.possession);

        if (red.possession || blue.possession) {
          const winnerTeam = red.possession ? 'red' : 'blue';
          if (matchState.possessionWinner !== winnerTeam) {
            matchState.possessionWinner = winnerTeam;
            matchState.possessionTimeText = formatTimerText(180 - matchState.timerRemainingSec);
            matchState.possessionDismissed = false;
            matchState.timerRunning = false;
            updateTimerUI();
            showToast(`🏆 ${winnerTeam === 'red' ? '赤' : '青'}チームがポゼッション達成！勝利確定！`);
          }
          if (possessionBanner && !matchState.possessionDismissed) {
            possessionBannerText.textContent = `${winnerTeam === 'red' ? 'RED TEAM' : 'BLUE TEAM'} ポゼッション達成！勝利確定（経過 ${matchState.possessionTimeText}）`;
            possessionBanner.classList.remove('hidden');
          }
        } else {
          matchState.possessionWinner = null;
          if (possessionBanner) possessionBanner.classList.add('hidden');
        }

        if (possessionStatusBox) {
          possessionStatusBox.innerHTML = `
            <div class="flex items-center justify-between text-[10px]">
              <span class="font-bold text-gray-300">ポゼッション進捗 (2.9)</span>
              <span class="text-gray-400">4HZ＋各1球＋HZ外</span>
            </div>
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[9.5px]">
              <div class="px-1.5 py-1 rounded ${red.possession ? 'bg-amber-500/30 border border-amber-400 text-amber-200' : 'bg-gray-800 text-gray-300'}">
                <span class="text-red-400 font-bold">RED:</span> HZ ${red.hzFronts}/4 | 球 ${red.hzFrontsWithOwnSupply}/4 | ${red.robotOutOfHz ? '外OK' : 'HZ内'}
              </div>
              <div class="px-1.5 py-1 rounded ${blue.possession ? 'bg-amber-500/30 border border-amber-400 text-amber-200' : 'bg-gray-800 text-gray-300'}">
                <span class="text-blue-400 font-bold">BLUE:</span> HZ ${blue.hzFronts}/4 | 球 ${blue.hzFrontsWithOwnSupply}/4 | ${blue.robotOutOfHz ? '外OK' : 'HZ内'}
              </div>
            </div>
          `;
        }

        if (basketStorageSummary) {
          basketStorageSummary.innerHTML = summaryLines.join('');
        }
      }

