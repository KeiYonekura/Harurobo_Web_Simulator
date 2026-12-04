      // =========================================================================
      // コメント記録機能（localStorage 永続化・TXT出力・コピー）
      // =========================================================================
      function loadComments() {
        try {
          const raw = localStorage.getItem(COMMENT_STORAGE_KEY);
          commentsState = raw ? JSON.parse(raw) : [];
          if (!Array.isArray(commentsState)) commentsState = [];
        } catch (_) {
          commentsState = [];
        }
        renderCommentsList();
      }

      function persistComments() {
        try {
          localStorage.setItem(COMMENT_STORAGE_KEY, JSON.stringify(commentsState));
        } catch (_) {}
      }

      function escapeHtml(str) {
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function renderCommentsList() {
        const count = commentsState.length;
        commentCountBadge.textContent = String(count);
        modalCommentCount.textContent = `${count} 件`;

        if (count === 0) {
          commentListContainer.innerHTML = `
            <div class="text-center py-8 text-gray-400 text-xs">
              まだコメントは記録されていません。<br>上のフォームから作戦や検証メモを記録できます。
            </div>`;
          return;
        }

        const tagColors = {
          '作戦': 'bg-indigo-100 text-indigo-800 border-indigo-200',
          '機構・寸法': 'bg-amber-100 text-amber-800 border-amber-200',
          'ルート検証': 'bg-emerald-100 text-emerald-800 border-emerald-200',
          '課題・改善': 'bg-rose-100 text-rose-800 border-rose-200',
          'メモ': 'bg-gray-100 text-gray-700 border-gray-200'
        };

        commentListContainer.innerHTML = '';
        commentsState.forEach((c) => {
          const card = document.createElement('div');
          card.className = 'p-3 rounded-lg border border-gray-200 bg-gray-50/70 hover:bg-gray-50 transition-colors space-y-1.5';
          const badgeCls = tagColors[c.tag] || tagColors['メモ'];

          card.innerHTML = `
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}">${escapeHtml(c.tag)}</span>
                <span class="text-[11px] font-mono text-gray-500">${escapeHtml(c.timestamp)}</span>
              </div>
              <button type="button" data-del-id="${c.id}" class="text-[11px] text-gray-400 hover:text-rose-600 px-1.5 py-0.5 rounded hover:bg-rose-50 transition-colors">
                削除
              </button>
            </div>
            <p class="text-xs sm:text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">${escapeHtml(c.text)}</p>
            ${c.meta ? `<div class="text-[10px] font-mono text-gray-500 bg-white border border-gray-200 rounded px-2 py-1">${escapeHtml(c.meta)}</div>` : ''}
          `;

          card.querySelector('[data-del-id]').addEventListener('click', () => {
            commentsState = commentsState.filter((item) => item.id !== c.id);
            persistComments();
            renderCommentsList();
            showToast('コメントを削除しました');
          });
          commentListContainer.appendChild(card);
        });
      }

      function addComment() {
        const text = inpCommentText.value.trim();
        if (!text) {
          showToast('コメント内容を入力してください');
          inpCommentText.focus();
          return;
        }
        const now = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        const timestamp = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

        let meta = '';
        if (inpCommentIncludeState.checked) {
          const r = getSelectedRobot();
          const rInfo = r
            ? (() => {
                const { xMm, yMm } = svgToFieldMm(r.x, r.y);
                const spd = Math.round(Math.hypot(r.vxMm || 0, r.vyMm || 0));
                return `${r.name} (X:${xMm}mm, Y:${yMm}mm, ${Math.round(r.angle)}°, V:${spd}mm/s, ${r.massKg}kg)`;
              })()
            : '機体未選択';
          meta = `SCORE: RED ${redTotalScoreEl.textContent}pt - BLUE ${blueTotalScoreEl.textContent}pt | ${rInfo}`;
        }

        commentsState.unshift({
          id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tag: inpCommentTag.value,
          timestamp,
          text,
          meta
        });

        persistComments();
        renderCommentsList();
        inpCommentText.value = '';
        showToast('コメントを記録しました');
      }

      let isCommentWindowOpen = false;
      let isCommentWindowMinimized = false;

      function setCommentWindowOpen(open) {
        isCommentWindowOpen = open;
        if (open) {
          commentWindow.classList.remove('hidden');
          openCommentModalBtn.classList.remove('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
          openCommentModalBtn.classList.add('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          if (!isCommentWindowMinimized) {
            setTimeout(() => inpCommentText.focus(), 40);
          }
        } else {
          commentWindow.classList.add('hidden');
          openCommentModalBtn.classList.remove('bg-slate-800', 'text-white', 'border-slate-800', 'hover:bg-slate-700');
          openCommentModalBtn.classList.add('bg-white', 'text-gray-700', 'border-gray-300', 'hover:bg-gray-100');
        }
      }

      function toggleCommentWindow() {
        setCommentWindowOpen(!isCommentWindowOpen);
      }

      openCommentModalBtn.addEventListener('click', toggleCommentWindow);
      closeCommentModalBtn.addEventListener('click', () => setCommentWindowOpen(false));
      minimizeCommentWindowBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isCommentWindowMinimized = !isCommentWindowMinimized;
        if (isCommentWindowMinimized) {
          commentWindowBody.classList.add('hidden');
        } else {
          commentWindowBody.classList.remove('hidden');
        }
      });

      // コメントウィンドウのドラッグ移動
      let isDraggingCommentWin = false;
      let commentWinOffsetX = 0;
      let commentWinOffsetY = 0;

      commentWindowHeader.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        isDraggingCommentWin = true;
        const rect = commentWindow.getBoundingClientRect();
        commentWindow.style.left = `${rect.left}px`;
        commentWindow.style.top = `${rect.top}px`;
        commentWindow.style.right = 'auto';
        commentWinOffsetX = e.clientX - rect.left;
        commentWinOffsetY = e.clientY - rect.top;
        e.preventDefault();
      });

      window.addEventListener('pointermove', (e) => {
        if (!isDraggingCommentWin) return;
        const maxLeft = Math.max(0, window.innerWidth - commentWindow.offsetWidth);
        const maxTop = Math.max(0, window.innerHeight - 44);
        const nextLeft = Math.max(0, Math.min(maxLeft, e.clientX - commentWinOffsetX));
        const nextTop = Math.max(0, Math.min(maxTop, e.clientY - commentWinOffsetY));
        commentWindow.style.left = `${nextLeft}px`;
        commentWindow.style.top = `${nextTop}px`;
      });

      window.addEventListener('pointerup', () => {
        isDraggingCommentWin = false;
      });
      saveCommentBtn.addEventListener('click', addComment);
      inpCommentText.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          addComment();
        }
      });

      function formatCommentsPlainText() {
        return commentsState.map((c, i) => {
          const lines = [
            `#${commentsState.length - i} [${c.tag}] ${c.timestamp}`,
            c.text
          ];
          if (c.meta) lines.push(`  (${c.meta})`);
          return lines.join('\n');
        }).join('\n\n');
      }

      exportCommentsTxtBtn.addEventListener('click', () => {
        if (commentsState.length === 0) {
          showToast('出力するコメントがありません');
          return;
        }
        const blob = new Blob([formatCommentsPlainText()], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = '関東春ロボコン2027_作戦コメントログ.txt';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('コメントログをTXT出力しました');
      });

      copyCommentsBtn.addEventListener('click', () => {
        if (commentsState.length === 0) {
          showToast('コピーするコメントがありません');
          return;
        }
        navigator.clipboard.writeText(formatCommentsPlainText())
          .then(() => showToast('コメント一覧をクリップボードにコピーしました'))
          .catch(() => showToast('コピーに失敗しました'));
      });

      clearAllCommentsBtn.addEventListener('click', () => {
        if (commentsState.length === 0) return;
        commentsState = [];
        persistComments();
        renderCommentsList();
        showToast('コメントを全件削除しました');
      });

