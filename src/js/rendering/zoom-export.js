      function updateTransform() {
        cadSvg.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
        cadSvg.style.transformOrigin = 'center center';
      }

      cadSvg.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomIntensity = 0.12;
        const direction = e.deltaY < 0 ? 1 : -1;
        const newScale = Math.min(Math.max(0.8, scale + direction * zoomIntensity), 3.8);
        scale = newScale;
        if (scale === 1) {
          translateX = 0;
          translateY = 0;
        }
        cadSvg.style.cursor = scale > 1 ? 'grab' : 'default';
        updateTransform();
      }, { passive: false });

      resetZoomBtn.addEventListener('click', () => {
        scale = 1;
        translateX = 0;
        translateY = 0;
        updateTransform();
        cadSvg.style.cursor = 'default';
      });

      downloadPngBtn.addEventListener('click', () => {
        try {
          const clonedSvg = cadSvg.cloneNode(true);
          clonedSvg.style.transform = '';
          const clonedDimLayer = clonedSvg.querySelector('#dimensions-layer');
          if (clonedDimLayer) {
            clonedDimLayer.style.display = showDimensions ? 'inline' : 'none';
          }

          const serializer = new XMLSerializer();
          const svgString = serializer.serializeToString(clonedSvg);
          const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
          const url = URL.createObjectURL(svgBlob);

          const img = new Image();
          img.onload = function () {
            const canvas = document.createElement('canvas');
            canvas.width = 2410;
            canvas.height = 1624;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(url);

            const pngUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            const suffix = showDimensions ? '寸法あり' : '寸法なし';
            link.download = `フィールド平面図_作戦ボード_${suffix}.png`;
            link.href = pngUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast(`PNG画像を保存しました（${suffix}）`);
          };
          img.src = url;
        } catch (err) {
          console.error(err);
          showToast('画像の保存中にエラーが発生しました');
        }
      });

