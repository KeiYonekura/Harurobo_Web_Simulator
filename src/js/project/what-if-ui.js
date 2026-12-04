      // What-If シミュレータ計算 & 盤面再現
      function getWhatifParams() {
        const redC = parseInt(wiRedC.value, 10) || 0;
        const blueC = Math.min(4 - redC, parseInt(wiBlueC.value, 10) || 0);
        return {
          redA: wiRedA.checked,
          redB: parseInt(wiRedB.value, 10) || 0,
          redC,
          redD: parseInt(wiRedD.value, 10) || 0,
          redFoul: parseInt(wiRedFoul.value, 10) || 0,
          redOutHz: wiRedOutHz.checked,
          blueA: wiBlueA.checked,
          blueB: parseInt(wiBlueB.value, 10) || 0,
          blueC,
          blueD: parseInt(wiBlueD.value, 10) || 0,
          blueFoul: parseInt(wiBlueFoul.value, 10) || 0,
          blueOutHz: wiBlueOutHz.checked
        };
      }

      function updateWhatifPreview() {
        if (!wiRedBVal) return;
        const p = getWhatifParams();
        wiBlueC.value = p.blueC; // 4フロント合計上限を整合

        wiRedBVal.textContent = `${p.redB}個`;
        wiRedCVal.textContent = `${p.redC}個`;
        wiRedDVal.textContent = `${p.redD}個`;
        wiRedFoulVal.textContent = `${p.redFoul}回`;
        wiBlueBVal.textContent = `${p.blueB}個`;
        wiBlueCVal.textContent = `${p.blueC}個`;
        wiBlueDVal.textContent = `${p.blueD}個`;
        wiBlueFoulVal.textContent = `${p.blueFoul}回`;

        const rEffD = p.redC > 0 ? Math.min(p.redD, Math.max(0, 15 - p.redB)) : 0;
        const bEffD = p.blueC > 0 ? Math.min(p.blueD, Math.max(0, 15 - p.blueB)) : 0;

        const r = {
          a: (p.redA || p.redB > 0 || rEffD > 0) ? scoreConfig.touchSupply : 0,
          b: p.redB > 0 ? scoreConfig.campBonus : 0,
          c: p.redC * scoreConfig.headZoneBonus,
          d: rEffD * scoreConfig.frontPerSupply,
          foulBonus: p.blueFoul * scoreConfig.foulPenalty,
          foulsCommitted: p.redFoul,
          possession: (p.redC === 4 && rEffD >= 4 && p.redOutHz)
        };
        r.total = r.a + r.b + r.c + r.d + r.foulBonus;

        const b = {
          a: (p.blueA || p.blueB > 0 || bEffD > 0) ? scoreConfig.touchSupply : 0,
          b: p.blueB > 0 ? scoreConfig.campBonus : 0,
          c: p.blueC * scoreConfig.headZoneBonus,
          d: bEffD * scoreConfig.frontPerSupply,
          foulBonus: p.redFoul * scoreConfig.foulPenalty,
          foulsCommitted: p.blueFoul,
          possession: (p.blueC === 4 && bEffD >= 4 && p.blueOutHz)
        };
        b.total = b.a + b.b + b.c + b.d + b.foulBonus;

        const verdict = evaluateMatchVerdict(r, b);
        wiRedTotalBadge.textContent = `${r.total} pt${r.possession ? ' ★POSSESSION' : ''}`;
        wiBlueTotalBadge.textContent = `${b.total} pt${b.possession ? ' ★POSSESSION' : ''}`;

        wiResultSummary.innerHTML = `
          <div class="font-mono">
            <span class="text-red-300 font-bold">RED ${r.total}pt</span>
            <span class="text-gray-400 text-[10px]">(A:${r.a} B:${r.b} C:${r.c} D:${r.d} F:+${r.foulBonus})</span>
            <span class="mx-2 text-gray-500">vs</span>
            <span class="text-blue-300 font-bold">BLUE ${b.total}pt</span>
            <span class="text-gray-400 text-[10px]">(A:${b.a} B:${b.b} C:${b.c} D:${b.d} F:+${b.foulBonus})</span>
          </div>
          <div class="font-bold px-2.5 py-1 rounded ${verdict.winner === 'red' ? 'bg-red-600 text-white' : verdict.winner === 'blue' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-200'}">
            ${escapeHtml(verdict.label)}
          </div>
        `;
      }

      [wiRedA, wiRedB, wiRedC, wiRedD, wiRedFoul, wiRedOutHz, wiBlueA, wiBlueB, wiBlueC, wiBlueD, wiBlueFoul, wiBlueOutHz].forEach((el) => {
        el.addEventListener('input', updateWhatifPreview);
        el.addEventListener('change', updateWhatifPreview);
      });

      btnApplyWhatifToBoard.addEventListener('click', () => {
        const snap = buildSnapshotFromWhatifParams(getWhatifParams());
        applyBoardSnapshot(snap, true);
        showToast('試算条件をフィールド盤面に自動再現しました！');
      });

      btnSaveWhatifAsCase.addEventListener('click', () => {
        const p = getWhatifParams();
        const snap = buildSnapshotFromWhatifParams(p);
        applyBoardSnapshot(snap, true);
        const name = inpWhatifSaveName.value.trim() || `試算ケース (赤C${p.redC}D${p.redD} vs 青C${p.blueC}D${p.blueD})`;
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        scenariosState.unshift({
          id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name,
          note: `What-If自動生成: 赤(B${p.redB}/C${p.redC}/D${p.redD}/F${p.redFoul}) vs 青(B${p.blueB}/C${p.blueC}/D${p.blueD}/F${p.blueFoul})`,
          timestamp: `${now.getMonth() + 1}/${now.getDate()} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
          snapshot: captureBoardSnapshot()
        });
        persistScenarios();
        renderScenarioViews();
        inpWhatifSaveName.value = '';
        showToast(`試算盤面を再現し、ケース「${name}」として保存しました`);
      });

