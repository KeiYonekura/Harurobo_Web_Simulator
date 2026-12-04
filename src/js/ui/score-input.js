      // 配点・ヘッドゾーン設定イベント
      function updateScoreConfigFromInputs() {
        scoreConfig.touchSupply = Math.max(0, parseInt(inpScoreA.value, 10) || 0);
        scoreConfig.campBonus = Math.max(0, parseInt(inpScoreCamp.value, 10) || 0);
        scoreConfig.frontPerSupply = Math.max(0, parseInt(inpScoreFront.value, 10) || 0);
        scoreConfig.headZoneBonus = Math.max(0, parseInt(inpScoreHead.value, 10) || 0);
        scoreConfig.headZoneRule = inpHeadZoneRule.value;
        renderHeadZones();
        renderDetailAView();
        updateScoreboard();
        updateWhatifPreview();
      }
      inpScoreCamp.addEventListener('input', updateScoreConfigFromInputs);
      inpScoreFront.addEventListener('input', updateScoreConfigFromInputs);
      inpScoreHead.addEventListener('input', updateScoreConfigFromInputs);
      inpHeadZoneRule.addEventListener('change', updateScoreConfigFromInputs);

