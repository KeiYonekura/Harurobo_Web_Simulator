function autoKeyMessage(text){enemyKeys.message=text;autoUpdateKeyStatus();autoDraw();}
function autoEnemyBall(team){return suppliesState.find(s=>s.team===team && s.strategyReservedBy===team)||suppliesState.find(s=>s.team===team&&autoFreeSupply(s));}
function autoEnemyStore(s,b,team){delete s.strategyReservedBy;removeSupplyFromAllBaskets(s.id);(b.storedSupplyIds??=[]).push(s.id);s.vxMm=s.vyMm=0;matchState[team+'TouchedSupply']=true;}
function autoKeyHold(n){
    const r=autoRobot(), team=autoOther(r.team), b=basketsState.find(b=>b.id==='front-'+n); if(!b)return false;
    if(b.strategyHeldBy===team){enemyKeys.holding=n;autoKeyMessage('第'+n+'フロント搭載中');return true;}
    if(autoHeldFront(b)||basketsState.some(o=>o.strategyHeldBy===team)){autoKeyMessage('そのフロントは搭載できません（他機体が保持中）');return false;}
    if(!frontLiftCredits(team)){autoKeyMessage('搭載不可：Kで敵キャンプにサプライを収納してください');return false;}
    for(const other of basketsState)if(other.strategyLockBy===team)delete other.strategyLockBy;
    b.strategyHeldBy=team;b.vxMm=b.vyMm=0;
    matchState[team+'FrontLifts']=(matchState[team+'FrontLifts']||0)+1;
    enemyKeys.holding=n;enemyKeys.pending=null;
    autoKeyMessage('第'+n+'フロント搭載中：進入禁止');autoEnemyChanged('敵：第'+n+'フロント搭載・進入禁止');return true;
}
function autoKeyPlace(n){
    const r=autoRobot(),team=autoOther(r.team), b=basketsState.find(b=>b.id==='front-'+n);if(!b||b.strategyHeldBy!==team)return false;
    // Enemy scores in the head zone on our own side (official push-enemy convention).
    const band=TRENCH_BANDS.find(t=>t.num===n), x=team==='red'?(RIGHT_HEAD_ZONE_MIN_X+RIGHT_HEAD_ZONE_MAX_X)/2:(LEFT_HEAD_ZONE_MIN_X+LEFT_HEAD_ZONE_MAX_X)/2;
    b.x=x;b.y=(band.yMin+band.yMax)/2;delete b.strategyHeldBy;b.strategyPlacedBy=team;delete b.strategyLockBy;b.vxMm=b.vyMm=0;
    enemyKeys.holding=null;enemyKeys.pending=enemyKeys.digits.has(n)?n:null;
    autoKeyMessage('第'+n+'設置済・進入解禁：数字を離すと1個収納');autoEnemyChanged('敵：第'+n+'フロント設置');return true;
}
function autoKeyDeposit(n){
    const r=autoRobot(),team=autoOther(r.team),b=basketsState.find(b=>b.id==='front-'+n);enemyKeys.pending=null;
    if(!b||b.strategyPlacedBy!==team||getFrontHeadZoneOwner(b)!==team||autoHeldFront(b))return false;
    const s=autoEnemyBall(team);if(!s){autoKeyMessage('敵サプライがありません');return false;}
    autoEnemyStore(s,b,team);autoKeyMessage('第'+n+'にサプライ1個収納・進入可能');autoEnemyChanged('敵：第'+n+'フロントにサプライ1個収納');return true;
}
function autoKeyCamp(){
    const r=autoRobot();if(!r)return false;
    const team=autoOther(r.team),camp=basketsState.find(b=>b.type==='camp'&&b.team===team),s=autoEnemyBall(team);
    if(!camp||!s){autoKeyMessage('敵キャンプまたは未取得サプライがありません');return false;}
    autoEnemyStore(s,camp,team);
    autoKeyMessage('敵キャンプに1個収納：残り搭載 '+frontLiftCredits(team)+' 回');
    autoEnemyChanged('敵：キャンプにサプライ1個収納');return true;
}
function autoClearKeys(){enemyKeys.digits.clear();enemyKeys.holding=null;enemyKeys.pending=null;enemyKeys.message='K：キャンプ収納 / 1〜4 → F → F解除 → 数字解除';pressedDriveKeys.clear();pressedDigits.length=0;}
function autoKeyDigit(e){const m=/^(?:Digit|Numpad)([1-4])$/.exec(e.code||'');return m?+m[1]:/^[1-4]$/.test(e.key)?+e.key:null;}
window.addEventListener('keydown',e=>{
    if(!autoState.running&&!autoState.replay)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(autoState.replay)autoReplayExit();else autoStop('ユーザー停止');return;}
    const k=e.key.toLowerCase(), n=autoKeyDigit(e), managed=n!==null||/^[0-9]$/.test(k)||['w','a','s','d','q','e','r','f','h','k',' '].includes(k);
    if(!managed)return;
    e.stopImmediatePropagation();if(isTypingInForm()||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();
    if(enemyScheduleOwnsKeys()||autoState.replay||autoState.kind!=='strategy'||e.repeat||!matchState.timerRunning)return;
    if(k==='k'){autoKeyCamp();return;}
    if(n!==null){enemyKeys.digits.add(n);autoKeyMessage('第'+n+'トレンチ選択');}
    if(k==='f'&&enemyKeys.digits.size===1&&enemyKeys.holding===null&&enemyKeys.pending===null)autoKeyHold([...enemyKeys.digits][0]);
},true);
window.addEventListener('keyup',e=>{
    if(!autoState.running&&!autoState.replay)return;
    const k=e.key.toLowerCase(),n=autoKeyDigit(e);if(n===null&&!/^[0-9]$/.test(k)&&!['w','a','s','d','q','e','r','f','h','k',' '].includes(k))return;
    e.stopImmediatePropagation();if(!isTypingInForm())e.preventDefault();
    if(enemyScheduleOwnsKeys()||autoState.replay||autoState.kind!=='strategy')return;
    if(k==='f'&&enemyKeys.holding!==null)autoKeyPlace(enemyKeys.holding);
    if(n!==null){enemyKeys.digits.delete(n);if(enemyKeys.pending===n)autoKeyDeposit(n);autoUpdateKeyStatus();autoDraw();}
},true);
window.addEventListener('blur',()=>{if(autoState.running){autoClearKeys();autoUpdateKeyStatus();autoDraw();}},true);
