      // =========================================================================
      // トースト・座標変換
      // =========================================================================
      function showToast(text) {
        toastMsg.textContent = text;
        toastMsg.classList.remove('opacity-0');
        toastMsg.classList.add('opacity-100');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          toastMsg.classList.remove('opacity-100');
          toastMsg.classList.add('opacity-0');
        }, 2300);
      }

      function clientToSvgCoords(clientX, clientY) {
        const pt = cadSvg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const ctm = cadSvg.getScreenCTM();
        if (!ctm) return { x: 0, y: 0 };
        const svgPt = pt.matrixTransform(ctm.inverse());
        return { x: svgPt.x, y: svgPt.y };
      }

      function svgToFieldMm(svgX, svgY) {
        const xMm = Math.round((svgX - FIELD_ORIGIN_X) / PX_PER_MM);
        const yMm = Math.round((FIELD_BOTTOM_Y - svgY) / PX_PER_MM);
        return { xMm, yMm };
      }

      function fieldMmToSvg(xMm, yMm) {
        const svgX = FIELD_ORIGIN_X + xMm * PX_PER_MM;
        const svgY = FIELD_BOTTOM_Y - yMm * PX_PER_MM;
        return { svgX, svgY };
      }

      function updateCoordHUD(objData, svgX, svgY) {
        if (!objData) return;
        const { xMm, yMm } = svgToFieldMm(svgX, svgY);
        selectedObjName.textContent = objData.label || objData.name;
        selectedObjCoords.textContent = `フィールド左下基準: X: ${xMm} mm, Y: ${yMm} mm`;
        if (selectedObjSpeed) {
          if (objData.type === 'robot') {
            const spd = Math.round(Math.hypot(objData.vxMm || 0, objData.vyMm || 0));
            selectedObjSpeed.textContent = `V: ${spd} mm/s (${(objData.massKg ?? 12).toFixed(1)}kg)`;
          } else {
            selectedObjSpeed.textContent = 'V: ---';
          }
        }
      }

