// Enemy schedule: project-local definitions; transient execution state uses simulation elapsed seconds.
const enemySchedule={rows:[],enabled:true,physical:false,robotId:'',run:null,status:new Map(),locked:false};
const enemyScheduleTypes={camp:'キャンプ収納',move:'フロント移動',deposit:'フロント収納',pickup:'サプライ取得'};
function enemyScheduleSort(rows){return rows.sort((a,b)=>a.start-b.start||a.order-b.order);}
function enemyScheduleNormalize(data){
    const rows=Array.isArray(data?.rows)?data.rows:[];
    return enemyScheduleSort(rows.slice(0,200).filter(a=>a&&Object.hasOwn(enemyScheduleTypes,a.type)&&Number.isFinite(a.start)&&Number.isFinite(a.duration)&&a.start>=0&&a.start<=180&&a.duration>=0&&a.duration<=180&&Number.isInteger(a.front)&&a.front>=1&&a.front<=4).map((a,i)=>({id:'queue-'+i,order:i,type:a.type,start:a.start,duration:a.duration,front:a.front,supply:Number.isInteger(a.supply)&&a.supply>=0&&a.supply<=15?a.supply:0,holderId:typeof a.holderId==='string'?a.holderId:'',avoidSupplies:a.avoidSupplies===true})));
}
function enemyScheduleSave(){const p=projectsStore.projects.find(p=>p.id===projectsStore.activeProjectId);if(p){p.enemySchedule={enabled:enemySchedule.enabled,physical:enemySchedule.physical,robotId:enemySchedule.robotId,rows:deepClone(enemySchedule.rows)};persistProjectsStore();}}
function enemyScheduleLoad(p){enemyScheduleOpen.clear();enemySchedule.rows=enemyScheduleNormalize(p.enemySchedule);enemySchedule.enabled=p.enemySchedule?.enabled!==false;enemySchedule.physical=p.enemySchedule?.physical===true;enemySchedule.robotId=p.enemySchedule?.robotId||'';enemySchedule.run=null;enemySchedule.status.clear();enemySchedule.locked=false;duelRefreshUI();enemyScheduleRender();}
function enemyScheduleValidate(r){
    if(duelModeEnabled())return duelValidate(r);
    if(autoState.kind!=='strategy'||!enemySchedule.enabled||!enemySchedule.rows.length)return '';
    if(enemySchedule.rows.some(a=>a.type==='pickup'))return 'サプライ取得命令は両機体自動対戦モードで実行してください';
    if(basketsState.some(b=>b.strategyHeldBy===autoOther(r.team)))return '敵がフロントを保持中です。盤面をリセットしてからキューを実行してください。';
    let end=0;
    for(const [i,a] of enemyScheduleSort([...enemySchedule.rows]).entries()){
        if(!Number.isFinite(a.start)||!Number.isFinite(a.duration)||a.start<0||a.duration<0||a.start+a.duration>180+1e-8)return `キュー${i+1}：0〜180秒の範囲で設定してください`;
        if(a.start<end-1e-8)return `キュー${i+1}：前の行動と時間が重複しています`;
        end=a.start+a.duration;
    }
    return '';
}
function enemyScheduleOwnsKeys(){return duelActive()||!!enemySchedule.run;}
function enemyScheduleBegin(){
    if(duelActive()){enemyScheduleUpdateStatuses();return;}
    enemySchedule.status.clear();enemySchedule.run=null;
    if(autoState.kind==='strategy'&&enemySchedule.enabled&&enemySchedule.rows.length){enemySchedule.run={rows:deepClone(enemyScheduleSort([...enemySchedule.rows])),index:0,active:null};autoClearKeys();autoKeyMessage('敵行動キュー実行中');}
    enemyScheduleRender();
}
function enemyScheduleSet(a,state,message=''){enemySchedule.status.set(a.id,{state,message});enemyScheduleUpdateStatuses();}
function enemyScheduleTick(){
    if(duelActive())return;
    const run=enemySchedule.run;if(!run||!autoState.running||run.index>=run.rows.length)return;
    const now=autoState.elapsed+1e-8;
    // Zero-duration actions and adjacent time slots are processed in stable queue order.
    while(run.index<run.rows.length&&autoState.running){
        const a=run.rows[run.index];if(now<a.start)return;
        if(!run.active){
            if(a.type==='move'&&!autoKeyHold(a.front)){enemyScheduleSet(a,'failed',enemyKeys.message);autoEvent('キュー失敗：'+enemyScheduleLabel(a)+' / '+enemyKeys.message);run.index++;continue;}
            run.active=a;enemyScheduleSet(a,'running');autoEvent('キュー開始：'+enemyScheduleLabel(a));
        }
        if(now<a.start+a.duration)return;
        let ok=false;
        if(a.type==='move')ok=autoKeyPlace(a.front);
        else if(a.type==='camp')ok=autoKeyCamp();
        else ok=autoKeyDeposit(a.front);
        const reason=ok?'':a.type==='deposit'?'敵側の得点HZに設置済みのフロントと未収納サプライが必要です':enemyKeys.message;
        enemyScheduleSet(a,ok?'done':'failed',reason);autoEvent((ok?'キュー完了：':'キュー失敗：')+enemyScheduleLabel(a)+(reason?' / '+reason:''));run.active=null;run.index++;
    }
    enemyScheduleUpdateStatuses();
}
function enemyScheduleEnd(){
    const run=enemySchedule.run;if(!run)return;
    // Cancel an unfinished lift without teleporting it to the destination. The lift credit stays consumed.
    if(run.active?.type==='move'){
        const r=autoRobot(),b=basketsState.find(b=>b.id==='front-'+run.active.front);
        if(r&&b?.strategyHeldBy===autoOther(r.team)){delete b.strategyHeldBy;delete b.strategyLockBy;b.vxMm=b.vyMm=0;enemyKeys.holding=null;enemyKeys.pending=null;renderFieldObjects();renderRobots();updateScoreboard();autoUpdateKeyStatus();}
    }
    for(const a of run.rows.slice(run.index))enemySchedule.status.set(a.id,{state:'cancelled',message:'試合停止'});
    enemySchedule.run=null;enemyScheduleUpdateStatuses();
}
function enemyScheduleResetStatus(){enemySchedule.status.clear();enemyScheduleRender();}
