// Friendly commands use the same physical planner and mechanism checks as free strategy.
let allySchedule={rows:[],enabled:false,run:null,status:new Map(),locked:false};
const allyScheduleTypes={camp:'キャンプ収納',move:'フロント移動',deposit:'フロント収納',pickup:'サプライ取得'};
function allyScheduleSort(rows){return rows.sort((a,b)=>a.start-b.start||a.order-b.order);}
function allyScheduleSave(){const p=projectsStore.projects.find(p=>p.id===projectsStore.activeProjectId);if(p){p.allySchedule={enabled:allySchedule.enabled,rows:deepClone(allySchedule.rows)};persistProjectsStore();}}
function allyScheduleLoad(p){allyScheduleOpen.clear();allySchedule.rows=allyScheduleSort((Array.isArray(p.allySchedule?.rows)?p.allySchedule.rows:[]).slice(0,200).filter(a=>a&&Object.hasOwn(allyScheduleTypes,a.type)&&Number.isFinite(a.start)&&Number.isFinite(a.duration)&&a.start>=0&&a.duration>=0&&a.start+a.duration<=180&&Number.isInteger(a.front)&&a.front>=1&&a.front<=4).map((a,i)=>({...a,id:'ally-'+i,order:i,supply:Number.isInteger(a.supply)&&a.supply>=0&&a.supply<=15?a.supply:0,holderId:typeof a.holderId==='string'?a.holderId:'',avoidSupplies:a.avoidSupplies===true})));allySchedule.enabled=p.allySchedule?.enabled===true;allySchedule.run=null;allySchedule.status.clear();allySchedule.locked=false;allyScheduleRender();}
function allyScheduleValidate(){if(autoState.kind!=='strategy'||!allySchedule.enabled)return '';let end=0;for(const [i,a] of allyScheduleSort([...allySchedule.rows]).entries()){if(!Number.isFinite(a.start)||!Number.isFinite(a.duration)||a.start<0||a.duration<0||a.start+a.duration>180+1e-8)return `味方キュー${i+1}：0〜180秒の範囲で設定してください`;if(a.type!=='move'&&a.holderId&&!(autoRobot()?.holders||[]).some(h=>h.id===a.holderId))return `味方キュー${i+1}：指定した保持円が選択機体にありません`;if(a.start<end-1e-8)return `味方キュー${i+1}：前の行動と時間が重複しています`;end=a.start+a.duration;}return '';}
function allyScheduleBegin(){allySchedule.status.clear();allySchedule.run=autoState.kind==='strategy'&&allySchedule.enabled?{rows:deepClone(allyScheduleSort([...allySchedule.rows])),index:0,active:null,finished:false}:null;allyScheduleRender();}
function allyScheduleEnd(){const run=allySchedule.run;if(!run)return;for(const a of run.rows.slice(run.index))allySchedule.status.set(a.id,run.active?.id===a.id&&run.finished?{state:'done',message:'行動完了・試合停止'}:{state:'cancelled',message:'試合停止'});allySchedule.run=null;allyScheduleUpdateStatuses();}
function allyScheduleResetStatus(){allySchedule.status.clear();allyScheduleRender();}
function allyScheduleSet(a,state,message=''){allySchedule.status.set(a.id,{state,message});allyScheduleUpdateStatuses();}
function allyWait(label,until){return {error:label,waitUntil:until};}
function allyPlan(r){
    const escape=autoEscapePlan(r);if(escape)return escape;
    const run=allySchedule.run,now=autoState.elapsed;
    while(run.index<run.rows.length){
        const a=run.rows[run.index];
        if(now+1e-8<a.start)return allyWait('味方キュー：'+a.start.toFixed(1)+'秒まで待機',a.start);
        if(!run.active){run.active=a;run.finished=false;allyScheduleSet(a,'running',now>a.start+.1?'開始遅延':'');autoEvent('味方キュー開始：'+allyScheduleLabel(a));}
        if(run.finished){if(now+1e-8<a.start+a.duration){allyScheduleSet(a,'running','動作完了・予定終了時刻まで待機');return allyWait('味方キュー：指定時間まで待機',a.start+a.duration);}allyScheduleSet(a,'done',now>a.start+a.duration+.1?'実際の完了 '+now.toFixed(2)+'秒':'');autoEvent('味方キュー完了：'+allyScheduleLabel(a));run.index++;run.active=null;autoState.recovery=null;continue;}
        if(now>=a.start+a.duration+15&&!robotHasFront(r)&&autoRecoveryState().attempts>=2){allyScheduleSet(a,'failed','停滞：指定命令の期限超過');run.index++;run.active=null;autoState.recovery=null;continue;}
        if(autoRecoveryState().attempts>=2&&now-(run.retreatedAt??-Infinity)>=3){const retreat=autoRecoveryPlan(r);if(retreat){run.retreatedAt=now;return retreat;}}
        const t=allyCommandPlan(r,a);
        if(t.error){
            if(run.finished)continue;
            // A carried front is never dropped or teleported on timeout. Continue attempting legal placement.
            if(now>=a.start+a.duration+15&&!robotHasFront(r)){allyScheduleSet(a,'failed',t.error);autoEvent('味方キュー失敗：'+allyScheduleLabel(a)+' / '+t.error);run.index++;run.active=null;autoState.recovery=null;continue;}
            allyScheduleSet(a,'running',t.error);return allyWait(t.error,now+.4);
        }
        t.allyCommand=a.id;return t;
    }
    if(duelActive()&&isRobotInAnyHeadZone(r)){const path=AutoPath.find({x:r.x,y:r.y},{x:r.team==='red'?700:1100,y:r.y},autoWorld(r));if(path)return {path,kind:'exit',label:'ヘッドゾーンから退出'};}
    return allyWait('味方キュー完了：次の命令なし・待機',now+1);
}
function allyCommandPlan(r,a){
    const fail=error=>({error});
    const b=basketsState.find(b=>b.id==='front-'+a.front),camp=basketsState.find(b=>b.type==='camp'&&b.team===r.team);
    const holders=(r.holders||[]).filter(h=>!a.holderId||h.id===a.holderId);
    if(a.type!=='move'&&!holders.length)return fail('指定保持円なし');
    const held=holders.find(h=>suppliesState.some(s=>s.id===h.heldSupplyId&&s.team===r.team&&(!a.supply||s.id===`supply-${r.team}-${a.supply}`)));
    const empty=holders.filter(h=>!h.heldSupplyId),rel=(r.releasers||[])[0];
    const fh=(r.frontHolders||[]).find(h=>h.heldFrontId),slot=(r.frontHolders||[]).find(h=>!h.heldFrontId);
    if(a.type==='move'){
        if(!b)return fail('対象フロントなし');
        if(fh?.heldFrontId===b.id){const hz=autoHZ(b,r.team),p=getLocalCircleWorldPos(r,fh),goal={x:hz.x-p.x+r.x,y:hz.y-p.y+r.y},world=autoWorld(r),path=autoPreferSupplyPath(r,AutoPath.find({x:r.x,y:r.y},goal,world),world);return path?{path,kind:'place',id:b.id,slot:fh.id,label:b.label+' を設置'}:fail('設置地点へ到達不可');}
        if(robotHasFront(r))return fail('別のフロントを保持中');
        if(autoHeldFront(b)||autoBandLocked(a.front,r.team))return fail('敵の搭載・進入制限解除待ち');
        if(getFrontHeadZoneOwner(b)===r.team){allySchedule.run.finished=true;return fail('既に得点HZに設置済み');}
        if(!frontLiftCredits(r.team))return fail('搭載権不足：先にキャンプ収納を命令してください');
        if(!slot)return fail('空きフロント保持円なし');
        const align=autoAlignForFront(r,b,slot);if(align)return align;
        const path=autoApproach(r,b,slot,'lift');return path?{path,kind:'lift',id:b.id,slot:slot.id,label:b.label+' を搭載'}:fail('フロントに接近不可');
    }
    if(robotHasFront(r))return fail('先に保持中フロントを設置してください');
    if(a.type==='pickup'&&held){allySchedule.run.finished=true;return fail('指定サプライ保持済み');}
    const target=a.type==='camp'?camp:b;
    if(a.type!=='pickup'){
        if(!target||!rel)return fail('収納先または排出円なし');
        if(target.type==='front'&&(autoHeldFront(target)||getFrontHeadZoneOwner(target)!==r.team||autoBandLocked(a.front,r.team)))return fail('指定フロントが味方の得点HZにありません');
        if(held){const path=autoApproach(r,target,rel,'deposit');return path?{path,kind:'deposit',id:target.id,slot:held.id,release:rel.id,label:target.label+' に収納'}:fail('収納先へ到達不可');}
    }
    if(!empty.length)return fail(a.holderId?'指定保持円が使用中（別のサプライを保持）':'空き保持円なし');
    const supplies=suppliesState.filter(s=>s.team===r.team&&autoFreeSupply(s)&&(!a.supply||s.id===`supply-${r.team}-${a.supply}`)).sort((x,y)=>AutoPath.distance(r,x)-AutoPath.distance(r,y));
    for(const s of supplies){for(const slot of empty){const path=autoApproach(r,s,slot,'pickup');if(path)return {path,kind:'pickup',id:s.id,slot:slot.id,label:s.label+' を取得'};}}
    return fail('指定または空きサプライへ到達不可');
}
function allyTaskCompleted(t){const run=allySchedule.run,a=run?.active;if(!a||t.allyCommand!==a.id)return;if((a.type==='pickup'&&t.kind==='pickup')||(a.type==='move'&&t.kind==='place')||(['camp','deposit'].includes(a.type)&&t.kind==='deposit'))run.finished=true;}
