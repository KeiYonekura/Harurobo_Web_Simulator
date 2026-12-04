      // -------------------------------------------------------------------------
      // ケース検討ウィンドウ 管理・プリセット・比較表・CSV
      // -------------------------------------------------------------------------
      function createDefaultPresetScenarios() {
        const nowStr = 'プリセット';
        const savedCur = captureBoardSnapshot();
        const presets = [
          {
            id: 'sc-preset-init',
            name: '初期配置（試合開始前）',
            note: 'セッティングタイム完了時の標準盤面',
            timestamp: nowStr,
            snapshot: buildSnapshotFromWhatifParams({ redA: false, redB: 0, redC: 0, redD: 0, redFoul: 0, redOutHz: true, blueA: false, blueB: 0, blueC: 0, blueD: 0, blueFoul: 0, blueOutHz: true })
          },
          {
            id: 'sc-preset-possession',
            name: '赤：速攻ポゼッション型',
            note: 'キャンプ4球→4フロント全て右HZ進入＋各1球投入で即勝利確定（計110pt）',
            timestamp: nowStr,
            snapshot: buildSnapshotFromWhatifParams({ redA: true, redB: 4, redC: 4, redD: 4, redFoul: 0, redOutHz: true, blueA: true, blueB: 2, blueC: 0, blueD: 0, blueFoul: 0, blueOutHz: true })
          },
          {
            id: 'sc-preset-highd',
            name: '赤：高得点D集中型 vs 青1フロント',
            note: '赤は3フロント確保＋残り12球を集中投入（計130pt）',
            timestamp: nowStr,
            snapshot: buildSnapshotFromWhatifParams({ redA: true, redB: 3, redC: 3, redD: 12, redFoul: 0, redOutHz: true, blueA: true, blueB: 2, blueC: 1, blueD: 5, blueFoul: 0, blueOutHz: true })
          },
          {
            id: 'sc-preset-tiebreak',
            name: '赤青拮抗・同点タイブレーク検証',
            note: '総得点70pt同点だが、赤がD得点差（2.12.1(3)）で勝利するケース',
            timestamp: nowStr,
            snapshot: buildSnapshotFromWhatifParams({ redA: true, redB: 2, redC: 2, redD: 4, redFoul: 0, redOutHz: true, blueA: true, blueB: 3, blueC: 2, blueD: 3, blueFoul: 0, blueOutHz: true })
          }
        ];
        // タイブレークプリセットの青にファール加点を入れて完全同点(70 vs 70, D: 20 vs 15)に調整
        presets[3].snapshot.matchState.redFouls = 1;
        // 元の盤面を壊さないよう復元
        applyBoardSnapshot(savedCur, true);
        return presets;
      }

      function persistScenarios() {
        try {
          localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(scenariosState));
        } catch (_) {}
      }

      function loadScenarios() {
        try {
          const raw = localStorage.getItem(SCENARIO_STORAGE_KEY);
          scenariosState = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(scenariosState) || scenariosState.length === 0) {
            scenariosState = createDefaultPresetScenarios();
            persistScenarios();
          }
        } catch (_) {
          scenariosState = createDefaultPresetScenarios();
        }
        renderScenarioViews();
      }

      function renderScenarioViews() {
        const count = scenariosState.length;
        scenarioCountBadge.textContent = String(count);
        scenarioWindowCount.textContent = `${count} 件`;

        // タブ1：一覧カード
        if (count === 0) {
          scenarioListContainer.innerHTML = `<div class="text-center py-8 text-gray-400 text-xs">ケースがありません。上のボタンから現在盤面を保存してください。</div>`;
        } else {
          scenarioListContainer.innerHTML = '';
          scenariosState.forEach((sc, idx) => {
            const sum = computeSnapshotSummary(sc.snapshot);
            const card = document.createElement('div');
            card.className = 'p-3 rounded-lg border border-gray-200 bg-gray-50/80 hover:bg-violet-50/30 transition-colors space-y-1.5';
            card.innerHTML = `
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-1.5 py-0.5 rounded bg-gray-800 text-white text-[10px] font-mono">#${idx + 1}</span>
                    <span class="font-bold text-xs text-gray-900 truncate">${escapeHtml(sc.name)}</span>
                    <span class="text-[10px] text-gray-400 font-mono">${escapeHtml(sc.timestamp || '')}</span>
                  </div>
                  ${sc.note ? `<p class="text-[11px] text-gray-600 mt-0.5">${escapeHtml(sc.note)}</p>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-act="load" class="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold">盤面へ読込</button>
                  <button type="button" data-act="overwrite" class="px-2 py-1 rounded bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 text-[10px]" title="現在の盤面でこのケースを上書き">上書き</button>
                  <button type="button" data-act="delete" class="px-2 py-1 rounded bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-[10px]">削除</button>
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 text-[10.5px] bg-white border border-gray-200 rounded px-2.5 py-1.5 font-mono">
                <span><strong class="text-red-600">RED ${sum.red.total}pt</strong> <span class="text-gray-400">(A:${sum.red.a} B:${sum.red.b} C:${sum.red.c} D:${sum.red.d} F:+${sum.red.foulBonus})</span></span>
                <span><strong class="text-blue-600">BLUE ${sum.blue.total}pt</strong> <span class="text-gray-400">(A:${sum.blue.a} B:${sum.blue.b} C:${sum.blue.c} D:${sum.blue.d} F:+${sum.blue.foulBonus})</span></span>
                <span class="font-sans font-bold ${sum.verdict.winner === 'red' ? 'text-red-600' : sum.verdict.winner === 'blue' ? 'text-blue-600' : 'text-gray-600'}">${escapeHtml(sum.verdict.label)}</span>
              </div>
            `;

            card.querySelector('[data-act="load"]').addEventListener('click', () => {
              applyBoardSnapshot(sc.snapshot, true);
              showToast(`ケース「${sc.name}」を盤面に読み込みました`);
            });
            card.querySelector('[data-act="overwrite"]').addEventListener('click', () => {
              sc.snapshot = captureBoardSnapshot();
              sc.timestamp = new Date().toLocaleTimeString('ja-JP');
              persistScenarios();
              renderScenarioViews();
              showToast(`ケース「${sc.name}」を現在の盤面で上書きしました`);
            });
            card.querySelector('[data-act="delete"]').addEventListener('click', () => {
              scenariosState = scenariosState.filter((item) => item.id !== sc.id);
              persistScenarios();
              renderScenarioViews();
              showToast(`ケース「${sc.name}」を削除しました`);
            });

            scenarioListContainer.appendChild(card);
          });
        }

        // タブ2：横並び比較表
        scenarioCompareTbody.innerHTML = '';
        scenariosState.forEach((sc) => {
          const sum = computeSnapshotSummary(sc.snapshot);
          const tr = document.createElement('tr');
          tr.className = 'border-b border-gray-200 hover:bg-gray-50';
          tr.innerHTML = `
            <td class="p-2 border border-gray-200 font-bold text-gray-900">
              <div>${escapeHtml(sc.name)}</div>
              ${sc.note ? `<div class="text-[9.5px] font-normal text-gray-500">${escapeHtml(sc.note)}</div>` : ''}
            </td>
            <td class="p-2 border border-gray-200 text-center font-mono">
              <div class="font-extrabold text-red-600 text-xs">${sum.red.total} pt${sum.red.possession ? ' ★' : ''}</div>
              <div class="text-[9.5px] text-gray-500">${sum.red.a}/${sum.red.b}/${sum.red.c}/${sum.red.d}/+${sum.red.foulBonus}</div>
            </td>
            <td class="p-2 border border-gray-200 text-center font-mono">
              <div class="font-extrabold text-blue-600 text-xs">${sum.blue.total} pt${sum.blue.possession ? ' ★' : ''}</div>
              <div class="text-[9.5px] text-gray-500">${sum.blue.a}/${sum.blue.b}/${sum.blue.c}/${sum.blue.d}/+${sum.blue.foulBonus}</div>
            </td>
            <td class="p-2 border border-gray-200 text-center font-bold ${sum.verdict.winner === 'red' ? 'text-red-600 bg-red-50/50' : sum.verdict.winner === 'blue' ? 'text-blue-600 bg-blue-50/50' : 'text-gray-600'}">
              ${escapeHtml(sum.verdict.label)}
            </td>
            <td class="p-2 border border-gray-200 font-mono text-[10px] text-gray-700">${escapeHtml(sum.botSpec)}</td>
            <td class="p-2 border border-gray-200 text-center">
              <button type="button" class="px-2 py-1 rounded bg-violet-600 hover:bg-violet-700 text-white text-[10px] font-bold">適用</button>
            </td>
          `;
          tr.querySelector('button').addEventListener('click', () => {
            applyBoardSnapshot(sc.snapshot, true);
            showToast(`比較表から「${sc.name}」を盤面に適用しました`);
          });
          scenarioCompareTbody.appendChild(tr);
        });
      }

      // 現在の盤面を新規ケース保存
      btnSaveCurrentScenario.addEventListener('click', () => {
        const name = inpScenarioName.value.trim() || `検討ケース #${scenariosState.length + 1}`;
        const note = inpScenarioNote.value.trim();
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const ts = `${now.getMonth() + 1}/${now.getDate()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        scenariosState.unshift({
          id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name,
          note,
          timestamp: ts,
          snapshot: captureBoardSnapshot()
        });
        persistScenarios();
        renderScenarioViews();
        inpScenarioName.value = '';
        inpScenarioNote.value = '';
        showToast(`ケース「${name}」を保存しました`);
      });

      btnResetPresetScenarios.addEventListener('click', () => {
        const presets = createDefaultPresetScenarios();
        const existingIds = new Set(scenariosState.map((s) => s.id));
        presets.forEach((p) => {
          if (!existingIds.has(p.id)) scenariosState.push(p);
        });
        persistScenarios();
        renderScenarioViews();
        showToast('公式ルール向けプリセットケースを追加しました');
      });

      // 比較表 CSV 出力（UTF-8 BOM付き）
      btnExportScenariosCsv.addEventListener('click', () => {
        if (scenariosState.length === 0) {
          showToast('出力するケースがありません');
          return;
        }
        const headers = ['ケース名', 'メモ', 'RED合計', 'RED_A', 'RED_B', 'RED_C', 'RED_D', 'RED_ファール得', 'REDポゼッション', 'BLUE合計', 'BLUE_A', 'BLUE_B', 'BLUE_C', 'BLUE_D', 'BLUE_ファール得', 'BLUEポゼッション', '公式2.12判定', '赤機体スペック'];
        const csvEsc = (v) => `"${String(v).replace(/"/g, '""')}"`;
        const rows = [headers.map(csvEsc).join(',')];
        scenariosState.forEach((sc) => {
          const sum = computeSnapshotSummary(sc.snapshot);
          rows.push([
            sc.name, sc.note || '',
            sum.red.total, sum.red.a, sum.red.b, sum.red.c, sum.red.d, sum.red.foulBonus, sum.red.possession ? '達成' : '-',
            sum.blue.total, sum.blue.a, sum.blue.b, sum.blue.c, sum.blue.d, sum.blue.foulBonus, sum.blue.possession ? '達成' : '-',
            sum.verdict.label, sum.botSpec
          ].map(csvEsc).join(','));
        });
        const blob = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = '関東春ロボコン2027_ケース比較表.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('ケース比較表をCSVファイルで保存しました');
      });

      // タブ切替
      document.querySelectorAll('.sc-tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tab = btn.getAttribute('data-sc-tab');
          document.querySelectorAll('.sc-tab-btn').forEach((b) => {
            if (b.getAttribute('data-sc-tab') === tab) {
              b.className = 'sc-tab-btn px-3 py-1.5 rounded-t-lg bg-white text-violet-800 border-t border-x border-gray-200 -mb-px';
            } else {
              b.className = 'sc-tab-btn px-3 py-1.5 rounded-t-lg text-gray-600 hover:text-gray-900';
            }
          });
          document.getElementById('scTabList').classList.toggle('hidden', tab !== 'list');
          document.getElementById('scTabCompare').classList.toggle('hidden', tab !== 'compare');
          document.getElementById('scTabWhatif').classList.toggle('hidden', tab !== 'whatif');
          if (tab === 'whatif') updateWhatifPreview();
        });
      });

