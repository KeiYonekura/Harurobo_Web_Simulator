      // =========================================================================
      // ドラッグ＆操作モードクリックイベント
      // =========================================================================
      function attachDragEvents(el) {
        el.addEventListener('pointerdown', (e) => {
          // 操作モード時はドラッグせず、SVG側の左/右クリック処理に委譲する
          if (isControlMode) {
            return;
          }
          // 編集モード時は左クリックのみドラッグ許可
          if (e.button !== 0) return;

          e.stopPropagation();
          e.preventDefault();

          activeDragEl = el;
          activeDragData = el._objData;
          activeDragIsDetailA = el.getAttribute('data-detail-a') === '1';
          activeDragDetailTeam = el.getAttribute('data-detail-team') || null;
          el.classList.add('dragging');

          if (activeDragData && activeDragData.type === 'robot') {
            selectedRobotId = activeDragData.id;
            syncInspectorUI();
            renderRobots();
            const selector = `[data-id="${activeDragData.id}"][data-detail-a="${activeDragIsDetailA ? '1' : '0'}"]`;
            const updatedEl = (activeDragIsDetailA ? document.getElementById(activeDragDetailTeam==='blue'?'detail-b-objects-layer':'detail-a-objects-layer') : robotsLayer).querySelector(selector);
            if (updatedEl) {
              activeDragEl = updatedEl;
              activeDragEl.classList.add('dragging');
            }
          } else if (activeDragData && activeDragData.type === 'supply') {
            const wasHeld = releaseSupplyFromAllHolders(activeDragData.id);
            const removedBasket = removeSupplyFromAllBaskets(activeDragData.id);
            if (wasHeld || removedBasket) {
              if (removedBasket) {
                renderFieldObjects();
                updateScoreboard();
              }
              syncInspectorUI();
              renderRobots();
              const selector = `[data-id="${activeDragData.id}"][data-detail-a="${activeDragIsDetailA ? '1' : '0'}"]`;
              const updatedEl = (activeDragIsDetailA ? document.getElementById(activeDragDetailTeam==='blue'?'detail-b-objects-layer':'detail-a-objects-layer') : suppliesLayer).querySelector(selector);
              if (updatedEl) {
                activeDragEl = updatedEl;
                activeDragEl.classList.add('dragging');
              }
            } else if (el.parentNode) {
              el.parentNode.appendChild(el);
            }
          } else if (el.parentNode) {
            el.parentNode.appendChild(el);
          }

          dragStartPointerSvg = clientToSvgCoords(e.clientX, e.clientY);
          dragStartObjMain = { x: activeDragData.x, y: activeDragData.y };

          updateCoordHUD(activeDragData, activeDragData.x, activeDragData.y);

          if (activeDragEl && activeDragEl.setPointerCapture) {
            try {
              activeDragEl.setPointerCapture(e.pointerId);
            } catch (_) {}
          }
        });
      }

      // 操作モード時：フィールド上の左クリックで収納、右クリックで放出（数字キー同時入力で円を特定）
      cadSvg.addEventListener('contextmenu', (e) => {
        if (isControlMode) {
          e.preventDefault();
        }
      });

      cadSvg.addEventListener('pointerdown', (e) => {
        if (isControlMode) {
          e.preventDefault();
          const slotIdx = getActiveDigitSlotIndex();
          if (e.button === 0) {
            // 左クリック：サプライ収納
            executeHoldAction(slotIdx);
          } else if (e.button === 2) {
            // 右クリック：サプライ放出（Shift同時押しで全放出）
            executeReleaseAction(e.shiftKey, slotIdx);
          }
          return;
        }

        // 編集モード時のパン移動
        if (activeDragEl || scale <= 1 || e.button !== 0) return;
        isPanning = true;
        panStartX = e.clientX - translateX;
        panStartY = e.clientY - translateY;
        cadSvg.style.cursor = 'grabbing';
      });

      window.addEventListener('pointermove', (e) => {
        if (activeDragEl && activeDragData) {
          e.preventDefault();
          const pointerSvg = clientToSvgCoords(e.clientX, e.clientY);
          const factor = activeDragIsDetailA ? DETAIL_A_SCALE : 1;
          const dxMain = (pointerSvg.x - dragStartPointerSvg.x) / factor;
          const dyMain = (pointerSvg.y - dragStartPointerSvg.y) / factor;

          let nextMainX = dragStartObjMain.x + dxMain;
          let nextMainY = dragStartObjMain.y + dyMain;

          nextMainX = Math.max(545, Math.min(1260, nextMainX));
          nextMainY = Math.max(65, Math.min(775, nextMainY));

          activeDragData.x = nextMainX;
          activeDragData.y = nextMainY;
          if (wallConfig.enabled) {
            if (activeDragData.type === 'robot') {
              resolveRobotWallCollisions(activeDragData, false);
              nextMainX = activeDragData.x;
              nextMainY = activeDragData.y;
            } else {
              clampCircleOutsideWalls(activeDragData);
              nextMainX = activeDragData.x;
              nextMainY = activeDragData.y;
            }
          }

          if (activeDragData.type === 'supply') {
            const mainEl = suppliesLayer.querySelector(`[data-id="${activeDragData.id}"]`);
            if (mainEl) {
              mainEl.setAttribute('transform', `translate(${nextMainX}, ${nextMainY})`);
            }
          } else if (activeDragData.type === 'robot') {
            const mainEl = robotsLayer.querySelector(`[data-id="${activeDragData.id}"]`);
            if (mainEl) {
              mainEl.setAttribute('transform', `translate(${nextMainX}, ${nextMainY})`);
            }
            syncHeldSupplies();
          } else {
            const mainEl = basketsLayer.querySelector(`[data-id="${activeDragData.id}"]`);
            if (mainEl) {
              mainEl.setAttribute('transform', `translate(${nextMainX}, ${nextMainY})`);
            }
            syncStoredSupplies();
            updateScoreboard();
          }

          renderDetailAView();
          updateCoordHUD(activeDragData, nextMainX, nextMainY);

          if (activeDragData.type === 'robot' && activeDragData.id === selectedRobotId) {
            const { xMm, yMm } = svgToFieldMm(nextMainX, nextMainY);
            inpRobotX.value = xMm;
            inpRobotY.value = yMm;
          }
          return;
        }

        if (isPanning) {
          translateX = e.clientX - panStartX;
          translateY = e.clientY - panStartY;
          updateTransform();
        }
      });

      window.addEventListener('pointerup', (e) => {
        if (activeDragEl) {
          activeDragEl.classList.remove('dragging');
          if (activeDragEl.releasePointerCapture) {
            try {
              activeDragEl.releasePointerCapture(e.pointerId);
            } catch (_) {}
          }
          if (activeDragData && activeDragData.type === 'supply') {
            const snappedToHolder = trySnapSupplyToHolder(activeDragData);
            if (!snappedToHolder) {
              const storedBasket = tryStoreSupplyInBasket(activeDragData);
              if (storedBasket) {
                showToast(`[バスケット収納] ${activeDragData.label} を ${storedBasket.label} に投入しました！`);
              }
            }
            renderFieldObjects();
            syncInspectorUI();
            renderRobots();
            updateScoreboard();
          } else if (activeDragData) {
            if (activeDragData.type === 'camp' || activeDragData.type === 'front') {
              renderFieldObjects();
              updateScoreboard();
            } else {
              renderDetailAView();
            }
          }
          activeDragEl = null;
          activeDragData = null;
          activeDragIsDetailA = false;
          activeDragDetailTeam = null;
        }
        if (isPanning) {
          isPanning = false;
          cadSvg.style.cursor = scale > 1 ? 'grab' : 'default';
        }
      });

      function isTypingInForm() {
        const activeTag = document.activeElement ? document.activeElement.tagName : '';
        return ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) || (document.activeElement && document.activeElement.isContentEditable);
      }

