// Collapsible editor. Definitions live in projectsStore, progress is never persisted.
function enemyScheduleLabel(a){const text=a.type==='pickup'?'サプライ取得'+(a.supply?' #'+a.supply:'（自動選択）'):a.type==='camp'?'キャンプに1個収納'+(a.supply?' #'+a.supply:''): `第${a.front}${a.type==='move'?'フロント移動':'フロントに1個収納'+(a.supply?' #'+a.supply:'')}`;const index=(duelSelectedEnemy()?.holders||[]).findIndex(h=>h.id===a.holderId);return text+(a.type!=='move'&&a.holderId?' / '+(index>=0?'保持円 #'+(index+1):'保持円（未登録）'):'');}
const enemyScheduleOpen=new Set();
const enemyScheduleText={waiting:'待機',running:'実行中',done:'完了',failed:'失敗',cancelled:'中止'};
function enemyScheduleUpdateStatuses(){
    for(const row of autoEl('enemyScheduleList').children){const s=enemySchedule.status.get(row.dataset.id)||{state:'waiting',message:''};const badge=row.querySelector('.schedule-state');badge.textContent=enemyScheduleText[s.state];badge.dataset.state=s.state;const msg=row.querySelector('.schedule-message');msg.textContent=s.message||'';msg.hidden=!s.message;}
    const run=enemySchedule.run,n=enemySchedule.rows.length,done=[...enemySchedule.status.values()].filter(s=>s.state==='done').length,failed=[...enemySchedule.status.values()].filter(s=>s.state==='failed').length;
    autoEl('enemyScheduleCount').textContent=n+'件';autoEl('enemyScheduleStatus').textContent=run?`${run.index}/${n}件処理済（完了${done}・失敗${failed}）${run.active?' / '+enemyScheduleLabel(run.active)+' 実行中':''}`:n?`登録 ${n}件${enemySchedule.status.size?' / 完了'+done+'・失敗'+failed:''}`:'行動を追加してください';
}
function enemyScheduleLock(locked){enemySchedule.locked=locked;for(const el of autoEl('enemySchedulePanel').querySelectorAll('button,input,select'))el.disabled=locked;}
function enemyScheduleRender(){
    const root=autoEl('enemyScheduleList');if(!root)return;
    root.replaceChildren();autoEl('enemyScheduleEnabled').checked=enemySchedule.enabled;
    for(const a of enemyScheduleSort(enemySchedule.rows)){
        const row=document.createElement('details');row.className='schedule-row';row.dataset.id=a.id;row.open=enemyScheduleOpen.has(a.id);
        const summary=document.createElement('summary'),time=document.createElement('span'),name=document.createElement('strong'),badge=document.createElement('span');time.className='schedule-time';time.textContent=`${a.start.toFixed(1)}–${(a.start+a.duration).toFixed(1)}秒`;name.textContent=enemyScheduleLabel(a);badge.className='schedule-state';summary.append(time,name,badge);row.append(summary);
        row.addEventListener('toggle',()=>{if(row.open)enemyScheduleOpen.add(a.id);else enemyScheduleOpen.delete(a.id);});
        const form=document.createElement('div');form.className='schedule-form auto-grid';
        function field(label,el){const l=document.createElement('label');l.append(document.createTextNode(label),el);form.append(l);return el;}
        function change(sort=false){
            enemySchedule.status.clear();time.textContent=`${a.start.toFixed(1)}–${(a.start+a.duration).toFixed(1)}秒`;name.textContent=enemyScheduleLabel(a);front.parentElement.hidden=!['move','deposit'].includes(a.type);supply.parentElement.hidden=!duelModeEnabled()||a.type==='move';holder.parentElement.hidden=!duelModeEnabled()||a.type==='move';
            if(sort){enemyScheduleSort(enemySchedule.rows);const children=new Map([...root.children].map(e=>[e.dataset.id,e]));enemySchedule.rows.forEach((v,i)=>{const node=children.get(v.id);if(root.children[i]!==node)root.insertBefore(node,root.children[i]||null);});}
            enemyScheduleSave();enemyScheduleUpdateStatuses();
        }
        for(const [key,label] of [['start','開始（秒）'],['duration','所要時間（秒）']]){const el=document.createElement('input');el.type='number';el.min='0';el.max='180';el.step='0.1';el.value=a[key];el.dataset.field=key;field(label,el);el.onchange=()=>{if(Number.isFinite(el.valueAsNumber))a[key]=Math.round(Math.max(0,Math.min(180,el.valueAsNumber))*10)/10;el.value=a[key];change(key==='start');};}
        const type=field('行動',document.createElement('select'));type.dataset.field='type';for(const [v,label] of Object.entries(duelModeEnabled()?enemyScheduleTypes:Object.fromEntries(Object.entries(enemyScheduleTypes).filter(([k])=>k!=='pickup'))))type.add(new Option(label,v));type.value=a.type;type.onchange=()=>{a.type=type.value;change();};
        const front=field('フロント番号',document.createElement('select'));front.dataset.field='front';for(let i=1;i<=4;i++)front.add(new Option('第'+i,i));front.value=a.front;front.parentElement.hidden=!['move','deposit'].includes(a.type);front.onchange=()=>{a.front=+front.value;change();};
        const supply=field('サプライ番号',document.createElement('select'));supply.dataset.field='supply';supply.add(new Option('自動選択',0));for(let i=1;i<=15;i++)supply.add(new Option('#'+i,i));supply.value=a.supply||0;supply.parentElement.hidden=!duelModeEnabled()||a.type==='move';supply.onchange=()=>{a.supply=+supply.value;change();};
        const holder=field('把持機構（保持円）',document.createElement('select'));holder.dataset.field='holderId';holder.parentElement.hidden=!duelModeEnabled()||a.type==='move';
        function refreshHolder(){const hs=duelSelectedEnemy()?.holders||[];holder.replaceChildren(new Option('自動選択',''));hs.forEach((h,i)=>holder.add(new Option(`保持円 #${i+1}（X ${h.offsetXMm} / Y ${h.offsetYMm} mm）`,h.id)));if(a.holderId&&!hs.some(h=>h.id===a.holderId))holder.add(new Option('未登録の保持円（選び直してください）',a.holderId));holder.value=a.holderId||'';}
        refreshHolder();holder.addEventListener('focus',refreshHolder);holder.onchange=()=>{a.holderId=holder.value;change();};
        const contact=field('サプライとの接触',document.createElement('select'));contact.dataset.field='avoidSupplies';contact.add(new Option('許可（既定）','false'));contact.add(new Option('回避','true'));contact.value=String(a.avoidSupplies===true);contact.parentElement.hidden=!duelModeEnabled();contact.onchange=()=>{a.avoidSupplies=contact.value==='true';change();};
        const del=document.createElement('button');del.type='button';del.textContent='削除';del.className='schedule-delete';del.onclick=()=>{enemySchedule.rows=enemySchedule.rows.filter(b=>b.id!==a.id);enemyScheduleOpen.delete(a.id);enemySchedule.status.clear();enemyScheduleSave();enemyScheduleRender();};form.append(del);
        const msg=document.createElement('small');msg.className='schedule-message';row.append(form,msg);root.append(row);
    }
    enemyScheduleUpdateStatuses();enemyScheduleLock(enemySchedule.locked);
}
autoEl('enemyScheduleAdd').onclick=()=>{
    if(enemySchedule.rows.length>=200)return showToast('キューは200件まで登録できます');
    const order=Math.max(-1,...enemySchedule.rows.map(a=>a.order))+1,id='queue-'+order,start=Math.min(180,Math.max(0,...enemySchedule.rows.map(a=>a.start+a.duration)));
    enemySchedule.rows.push({id,order,start,duration:Math.min(1,180-start),type:'camp',front:1,supply:0,holderId:'',avoidSupplies:false});enemyScheduleOpen.add(id);enemySchedule.status.clear();enemyScheduleSave();enemyScheduleRender();
};
autoEl('enemyScheduleClear').onclick=()=>{if(enemySchedule.rows.length&&!window.confirm('登録した敵行動をすべて削除しますか？'))return;enemySchedule.rows=[];enemyScheduleOpen.clear();enemySchedule.status.clear();enemyScheduleSave();enemyScheduleRender();};
autoEl('enemyScheduleEnabled').onchange=e=>{enemySchedule.enabled=e.target.checked;enemyScheduleSave();};
