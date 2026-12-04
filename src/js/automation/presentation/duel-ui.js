// Observer-only controls and symmetric team telemetry.
function duelRefreshUI(){
    const select=autoEl('duelRobot'),label=autoEl('duelRobotLabel');if(!select)return;
    const r=autoRobot()||robots.find(r=>r.id===autoEl('autoRobot').value), enemy=duelSelectedEnemy();
    select.replaceChildren();if(r)robots.filter(o=>o.visible&&o.team!==r.team).forEach(o=>select.add(new Option(o.name,o.id)));
    if(enemy)select.value=enemy.id;
    autoEl('duelPhysical').checked=enemySchedule.physical;label.hidden=!enemySchedule.physical;
    autoEl('duelStatus').hidden=!duelModeEnabled();autoEl('duelTelemetry').hidden=!duelModeEnabled();
    autoEl('duelQueueHint').textContent=enemySchedule.physical?'敵も実走行。番号・保持円・時刻を指定。時間不足なら遅延。キューOFFまたは未登録なら自動作戦。':'簡易モード：指定時刻で状態を反映（従来の練習仕様）。';
    autoEl('duelTraceLegend').textContent=enemySchedule.physical?'実走行動線：赤＝濃い赤、青＝濃い青。予定経路は非表示。':'紫破線：予定経路　水色：走行動線';
    autoEl('autoEnemyFields').hidden=enemySchedule.physical||autoState.kind!=='strategy';duelTelemetry();
}
function duelTelemetry(){
    const ids=duelLastIds.length===2?duelLastIds:[autoRobot()?.id,duelSelectedEnemy()?.id];
    for(const [i,id] of ids.entries()){
        const r=robots.find(v=>v.id===id),root=autoEl(i?'duelEnemyTelemetry':'duelAllyTelemetry');if(!root)continue;
        if(!r){root.hidden=true;continue;}root.hidden=false;root.dataset.team=r.team;
        root.querySelector('strong').textContent=(i?'敵 / ':'味方 / ')+r.name;
        const speed=Math.hypot(r.vxMm||0,r.vyMm||0),n=(r.holders||[]).filter(h=>suppliesState.some(s=>s.id===h.heldSupplyId)).length,front=carriedBasketPositions(r).find(v=>v.b.type==='front');
        root.querySelector('.duel-speed').textContent=Math.round(speed)+' mm/s ｜ '+Math.round(r.angle||0)+'°';
        root.querySelector('.duel-holds').textContent='保持 '+n+'個 ｜ 搭載権 '+frontLiftCredits(r.team)+'回';
        const state=i?duelOpponent?.state:autoState;root.querySelector('.duel-task').textContent=state?.task?.label||'待機';
        root.querySelector('.duel-front').textContent=front?front.b.label+' 搭載中':'フロント保持なし';
        const restricted=TRENCH_BANDS.filter(b=>autoBandLocked(b.num,r.team)||duelOwnHeadBlocked(b.num,r.team)).map(b=>b.num+(autoBandLocked(b.num,r.team)?'':' (HZ除く)'));root.querySelector('.duel-bands').textContent='進入制限：'+(restricted.join('・')||'なし');
    }
}
function duelLock(locked){for(const id of ['duelPhysical','duelRobot'])autoEl(id).disabled=locked;}

autoEl('duelPhysical').onchange=e=>{enemySchedule.physical=e.target.checked;duelRefreshUI();enemyScheduleSave();enemyScheduleRender();};
autoEl('duelRobot').onchange=e=>{enemySchedule.robotId=e.target.value;enemyScheduleSave();enemyScheduleRender();duelTelemetry();};
