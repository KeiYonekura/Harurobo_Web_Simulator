      // 数字キー（1〜9）の現在指定スロット取得（0-indexed、未押下なら null）
      function getActiveDigitSlotIndex() {
        if (pressedDigits.length === 0) return null;
        const lastDigit = pressedDigits[pressedDigits.length - 1];
        return lastDigit - 1;
      }

      function updateActiveDigitHUD() {
        const slotIdx = getActiveDigitSlotIndex();
        if (slotIdx === null) {
          activeDigitBadge.classList.add('hidden');
        } else {
          activeDigitValue.textContent = `#${slotIdx + 1}`;
          activeDigitBadge.classList.remove('hidden');
        }
      }

      function parseDigitFromKeyEvent(e) {
        if (e.code && e.code.startsWith('Digit')) {
          const n = parseInt(e.code.replace('Digit', ''), 10);
          if (n >= 1 && n <= 9) return n;
        }
        if (e.code && e.code.startsWith('Numpad')) {
          const n = parseInt(e.code.replace('Numpad', ''), 10);
          if (n >= 1 && n <= 9) return n;
        }
        if (/^[1-9]$/.test(e.key)) {
          return parseInt(e.key, 10);
        }
        return null;
      }

