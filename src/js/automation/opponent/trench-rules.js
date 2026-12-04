// v14.3: keyboard adversary, temporary trench reservation, cropped field, supply contact.
const enemyKeys = {digits:new Set(), holding:null, pending:null, message:'K：キャンプ収納 / 1〜4 → F → F解除 → 数字解除'};
let autoViewBefore=null;
function autoFrontNum(b) { return Number(b.id.split('-').pop()); }
function autoBandLocked(n,team) {
    return basketsState.some(b=>b.type==='front' && autoFrontNum(b)===n && (b.strategyHeldBy===autoOther(team)||(duelActive()&&robots.some(r=>r.team===autoOther(team)&&(r.carriedFrontId===b.id||(r.frontHolders||[]).some(h=>h.heldFrontId===b.id))))));
}
function autoUpdateKeyStatus() {
    const r=autoRobot(), root=autoEl('autoKeyBands'); if(!r||!root)return;
    root.replaceChildren();
    for(let n=1;n<=4;n++){
        const b=basketsState.find(b=>b.id==='front-'+n), enemy=autoOther(r.team), held=b?.strategyHeldBy===enemy, locked=autoBandLocked(n,r.team), selected=enemyKeys.digits.has(n);
        const e=document.createElement('span'); e.className='auto-band-chip'+(locked?' blocked':'')+(selected?' selected':'');
        e.textContent=n+' '+(held?'搭載中':locked?'進入禁止':getFrontHeadZoneOwner(b||{})===enemy?'敵設置':'空き'); root.append(e);
    }
    autoEl('autoKeyStatus').textContent=enemyKeys.message;
    const q=autoEl('autoEnemyCredits');if(q)q.textContent='敵の残り搭載可能回数：'+frontLiftCredits(autoOther(r.team));
}
function autoDrawRestrictions(layer){
    if(!autoState.running || autoState.kind!=='strategy')return;
    if(duelActive()){
        for(const band of TRENCH_BANDS)for(const team of ['red','blue']){
            const full=autoBandLocked(band.num,team),partial=duelOwnHeadBlocked(band.num,team);if(!full&&!partial)continue;
            const x=full||team==='blue'?750.42:LEFT_HEAD_ZONE_MAX_X,end=full||team==='red'?1055.58:RIGHT_HEAD_ZONE_MIN_X,color=duelTraceColor(team);
            layer.append(createSvgEl('rect',{x,y:band.yMin,width:end-x,height:band.yMax-band.yMin,fill:color,'fill-opacity':.08,stroke:color,'stroke-width':1.4,'stroke-dasharray':'6 4','pointer-events':'none'}));
            const label=createSvgEl('text',{x:(x+end)/2,y:band.yMin+(team==='red'?12:23),'text-anchor':'middle','font-size':9,'font-weight':'700',fill:color,stroke:'#fff','stroke-width':1.5,'paint-order':'stroke','pointer-events':'none'});label.textContent=(team==='red'?'赤':'青')+' 進入禁止'+(full?'':'（自陣HZ除く）');layer.append(label);
        }return;
    }
    const r=autoRobot(); if(!r)return;
    for(const b of TRENCH_BANDS){
        const locked=autoBandLocked(b.num,r.team), selected=enemyKeys.digits.has(b.num);
        if(!locked&&!selected)continue;
        layer.append(createSvgEl('rect',{x:750.42,y:b.yMin,width:305.16,height:b.yMax-b.yMin,fill:locked?'#ef4444':'#f59e0b','fill-opacity':locked?.12:.08,stroke:locked?'#dc2626':'#d97706','stroke-width':1.4,'stroke-dasharray':'6 4'}));
        const label=createSvgEl('text',{x:903,y:b.yMin+13,'text-anchor':'middle','font-size':9,'font-weight':'700',fill:locked?'#b91c1c':'#b45309'}); label.textContent='第'+b.num+' '+(locked?'進入禁止':'敵選択中');layer.append(label);
    }
}
function autoOverlapBand(r,band){
    return autoFoot(r).some(p=>r.x+p.r>=750.42 && r.x+p.l<=1055.58 && r.y+p.b>=band.yMin && r.y+p.t<=band.yMax);
}
function autoEscapePlan(r){
    const band=TRENCH_BANDS.find(b=>(autoBandLocked(b.num,r.team)&&autoOverlapBand(r,b))||duelForbiddenOverlap(r,b)); if(!band)return null;
    // Only the occupied band is relaxed, and only for a monotone exit towards our own court.
    const foot=autoFoot(r), x=r.team==='red'?750.42-Math.max(...foot.map(p=>p.r))-2:1055.58-Math.min(...foot.map(p=>p.l))+2;
    const world=autoWorld(r,null,band.num), start={x:r.x,y:r.y}, goal={x,y:r.y};
    // The selected band's lock is relaxed only during this exit. Other obstacles remain active.
    const path=AutoPath.find(start,goal,world);
    if(path && path.every((p,i)=>!i || (r.team==='red'?p.x<=path[i-1].x+.01:p.x>=path[i-1].x-.01)))return {path,kind:'evacuate',band:band.num,label:'第'+band.num+'トレンチから退出を最優先'};
    // Prefer a nearby clear exit with a small lateral detour, still moving toward our court.
    for(const dy of [7,-7,14,-14,21,-21,28,-28]){
        const q={x,y:r.y+dy}, p=AutoPath.find(start,q,world);
        if(p && p.every((v,i)=>!i || (r.team==='red'?v.x<=p[i-1].x+.01:v.x>=p[i-1].x-.01)))return {path:p,kind:'evacuate',band:band.num,label:'第'+band.num+'トレンチから退出を最優先'};
    }
    return {error:'第'+band.num+'トレンチから退避できません：障害物により待機'};
}
