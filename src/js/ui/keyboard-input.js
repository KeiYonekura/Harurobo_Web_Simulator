      // =========================================================================
      // キーボードイベント
      // =========================================================================
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (isCommentWindowOpen) setCommentWindowOpen(false);
          if (isScenarioWindowOpen) setScenarioWindowOpen(false);
          return;
        }
        if (isTypingInForm()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        // 数字キー 1〜9 の同時押し追跡（保持円/排出円の特定用）
        const digit = parseDigitFromKeyEvent(e);
        if (digit !== null) {
          if (!pressedDigits.includes(digit)) {
            pressedDigits.push(digit);
            updateActiveDigitHUD();
            renderRobots();
          }
          return;
        }

        const pressed = e.code === 'Space' ? ' ' : e.key.toLowerCase();

        if (isControlMode) {
          // 操作モード時：WASD移動・Q左回転・E右回転・Spaceブレーキ・Fフロント搭載/設置
          if (pressed === 'f' && !e.repeat) {
            e.preventDefault();
            toggleCarryFrontForSelected();
            return;
          }
          if (['w', 'a', 's', 'd', 'q', 'e', ' '].includes(pressed)) {
            e.preventDefault();
            pressedDriveKeys.add(pressed);
            return;
          }
        } else {
          // 編集モード時：Rキーでサプライ放出、Hキーで収納
          if (e.repeat) return;
          const slotIdx = getActiveDigitSlotIndex();
          if (pressed === 'r') {
            e.preventDefault();
            executeReleaseAction(e.shiftKey, slotIdx);
            return;
          }
          if (pressed === 'h') {
            e.preventDefault();
            executeHoldAction(slotIdx);
            return;
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        const digit = parseDigitFromKeyEvent(e);
        if (digit !== null) {
          const idx = pressedDigits.indexOf(digit);
          if (idx !== -1) {
            pressedDigits.splice(idx, 1);
            updateActiveDigitHUD();
            renderRobots();
          }
        }
        const key = e.code === 'Space' ? ' ' : e.key.toLowerCase();
        pressedDriveKeys.delete(key);
      });

      window.addEventListener('blur', () => {
        pressedDriveKeys.clear();
        if (pressedDigits.length > 0) {
          pressedDigits.length = 0;
          updateActiveDigitHUD();
          renderRobots();
        }
      });

