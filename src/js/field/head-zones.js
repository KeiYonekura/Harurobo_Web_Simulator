      // =========================================================================
      // ヘッドゾーン描画（資料に基づき第1〜第4トレンチエリア内の両端8区画に限定）
      // =========================================================================
      function renderHeadZones() {
        if (!headZonesLayer) return;
        headZonesLayer.innerHTML = '';

        const isPushEnemy = scoreConfig.headZoneRule === 'push_enemy';
        // 左側ヘッドゾーンの得点チームと色
        const leftTeam = isPushEnemy ? 'blue' : 'red';
        const rightTeam = isPushEnemy ? 'red' : 'blue';

        const leftFill = leftTeam === 'red' ? 'url(#headZoneHatchRed)' : 'url(#headZoneHatchBlue)';
        const leftStroke = leftTeam === 'red' ? '#ef4444' : '#3b82f6';
        const leftLabel = leftTeam === 'red' ? '赤H' : '青H';

        const rightFill = rightTeam === 'red' ? 'url(#headZoneHatchRed)' : 'url(#headZoneHatchBlue)';
        const rightStroke = rightTeam === 'red' ? '#ef4444' : '#3b82f6';
        const rightLabel = rightTeam === 'red' ? '赤H' : '青H';

        const leftW = LEFT_HEAD_ZONE_MAX_X - LEFT_HEAD_ZONE_MIN_X;
        const rightW = RIGHT_HEAD_ZONE_MAX_X - RIGHT_HEAD_ZONE_MIN_X;

        TRENCH_BANDS.forEach((band) => {
          const h = band.yMax - band.yMin;
          const cy = band.yMin + h / 2;

          // 左側ヘッドゾーン（トレンチ内）
          headZonesLayer.appendChild(createSvgEl('rect', {
            x: LEFT_HEAD_ZONE_MIN_X,
            y: band.yMin,
            width: leftW,
            height: h,
            fill: leftFill,
            stroke: leftStroke,
            'stroke-width': '1',
            'stroke-opacity': '0.55'
          }));

          const lTxt = createSvgEl('text', {
            x: LEFT_HEAD_ZONE_MIN_X + leftW / 2,
            y: cy + 2.5,
            'text-anchor': 'middle',
            fill: leftStroke,
            'fill-opacity': '0.82',
            'font-size': '7.5',
            'font-weight': '700',
            'font-family': "'Inter', 'Noto Sans JP', sans-serif"
          });
          lTxt.textContent = `${leftLabel}${band.num}`;
          headZonesLayer.appendChild(lTxt);

          // 右側ヘッドゾーン（トレンチ内）
          headZonesLayer.appendChild(createSvgEl('rect', {
            x: RIGHT_HEAD_ZONE_MIN_X,
            y: band.yMin,
            width: rightW,
            height: h,
            fill: rightFill,
            stroke: rightStroke,
            'stroke-width': '1',
            'stroke-opacity': '0.55'
          }));

          const rTxt = createSvgEl('text', {
            x: RIGHT_HEAD_ZONE_MIN_X + rightW / 2,
            y: cy + 2.5,
            'text-anchor': 'middle',
            fill: rightStroke,
            'fill-opacity': '0.82',
            'font-size': '7.5',
            'font-weight': '700',
            'font-family': "'Inter', 'Noto Sans JP', sans-serif"
          });
          rTxt.textContent = `${rightLabel}${band.num}`;
          headZonesLayer.appendChild(rTxt);
        });
      }

