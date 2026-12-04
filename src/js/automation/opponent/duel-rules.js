// Physical duel rule checks, independent of either command queue.
function duelValidate(r){
    const o=duelSelectedEnemy();if(!o)return '両機体自動対戦：表示中の敵機体を追加してください';
    if(scoreConfig.headZoneRule!=='push_enemy')return '両機体自動対戦：得点ルールを相手側HZに設定してください';
    if(!basketsState.filter(b=>b.type==='front').every(b=>duelFrontInside(b,b)))return 'フロントを番号に対応するトレンチ内に配置してください（2.7.6）';
    if(!basketsState.filter(b=>b.type==='camp').every(duelCampInside))return 'キャンプは自チームのベースゾーン内に配置してください（2.6.3）';
    if(robots.some(r=>r.visible&&carriedBasketPositions(r).some(({b,x,y})=>b.type!=='front'||!duelFrontInside(b,{x,y}))))return '保持中のかごが競技条件を満たしていません。盤面をリセットしてください';
    if(basketsState.some(b=>b.strategyHeldBy)||suppliesState.some(s=>s.strategyReservedBy))return '簡易敵状態が残っています。盤面をリセットしてください';
    if(!enemySchedule.enabled)return '';
    let end=0;for(const [i,a] of enemyScheduleSort([...enemySchedule.rows]).entries()){
        if(!Number.isFinite(a.start)||!Number.isFinite(a.duration)||a.start<0||a.duration<0||a.start+a.duration>180+1e-8)return `敵キュー${i+1}：0〜180秒の範囲で設定してください`;
        if(a.start<end-1e-8)return `敵キュー${i+1}：時間が重複しています`;
        if(a.type!=='move'&&a.holderId&&!o.holders?.some(h=>h.id===a.holderId))return `敵キュー${i+1}：指定保持円がありません`;
        end=a.start+a.duration;
    }return '';
}

// Base zones match the supplied field drawing. Baskets are stationary unless legally lifted.
function duelCampInside(b){const x=b.team==='red'?711.2:1060.5;return (b.team==='red'||b.team==='blue')&&b.x-b.radius>=x-1e-6&&b.x+b.radius<=x+34.3+1e-6&&b.y-b.radius>=402.13-1e-6&&b.y+b.radius<=436.43+1e-6;}
// Supply must fit in both the physical release circle and the basket opening, with a common possible drop center.
function autoDepositReach(b,rel,radius=3.185){if(!duelActive())return b.radius+radius+5.1;const a=rel.diameterMm*PX_PER_MM/2-radius,c=b.radius-radius;return a<0||c<0?-1:a+c;}
function duelFrontInside(b,p){const band=TRENCH_BANDS.find(t=>t.num===autoFrontNum(b));return !!band&&p.x-b.radius>=750.42-1e-6&&p.x+b.radius<=1055.58+1e-6&&p.y-b.radius>=band.yMin-1e-6&&p.y+b.radius<=band.yMax+1e-6;}
function duelCarriedLegal(r,next){if(!duelActive())return true;return carriedBasketPositions({...r,...next}).every(({b,x,y})=>b.type==='front'&&duelFrontInside(b,{x,y}));}
function duelOwnHeadBlocked(n,team){return duelActive()&&basketsState.some(b=>b.type==='front'&&autoFrontNum(b)===n&&!autoHeldFront(b)&&getFrontHeadZoneOwner(b)===autoOther(team));}
function duelForbiddenOverlap(r,band){if(!duelOwnHeadBlocked(band.num,r.team))return false;const min=r.team==='red'?LEFT_HEAD_ZONE_MAX_X:750.42,max=r.team==='red'?1055.58:RIGHT_HEAD_ZONE_MIN_X;return autoFoot(r).some(p=>r.x+p.r>min&&r.x+p.l<max&&r.y+p.b>band.yMin&&r.y+p.t<band.yMax);}
function duelMustEscape(r){return TRENCH_BANDS.some(b=>(autoBandLocked(b.num,r.team)&&autoOverlapBand(r,b))||duelForbiddenOverlap(r,b));}
