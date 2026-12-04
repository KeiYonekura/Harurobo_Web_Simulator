// Collapsible editor. Definitions live in projectsStore, progress is never persisted.
function allyScheduleLabel(a){const text=a.type==='pickup'?'サプライ取得'+(a.supply?' #'+a.supply:'（自動選択）'):a.type==='camp'?'キャンプに1個収納'+(a.supply?' #'+a.supply:''): `第${a.front}${a.type==='move'?'フロント移動':'フロントに1個収納'+(a.supply?' #'+a.supply:'')}`;const index=(autoRobot()?.holders||[]).findIndex(h=>h.id===a.holderId);return text+(a.type!=='move'&&a.holderId?' / '+(index>=0?'保持円 #'+(index+1):'保持円（未登録）'):'');}
const allyScheduleOpen=new Set();
const allyScheduleText={waiting:'待機',running:'実行中',done:'完了',failed:'失敗',cancelled:'中止'};
function allyScheduleUpdateStatuses(){
    if(duelSecondaryContext){enemyScheduleUpdateStatuses();return;}
    for(const row of autoEl('allyScheduleList').children){const s=allySchedule.status.get(row.dataset.id)||{state:'waiting',message:''};const badge=row.querySelector('.schedule-state');badge.textContent=allyScheduleText[s.state];badge.dataset.state=s.state;const msg=row.querySelector('.schedule-message');msg.textContent=s.message||'';msg.hidden=!s.message;}
    const run=allySchedule.run,n=allySchedule.rows.length,done=[...allySchedule.status.values()].filter(s=>s.state==='done').length,failed=[...allySchedule.status.values()].filter(s=>s.state==='failed').length;
    autoEl('allyScheduleCount').textContent=n+'件';autoEl('allyScheduleStatus').textContent=run?`${run.index}/${n}件処理済（完了${done}・失敗${failed}）${run.active?' / '+allyScheduleLabel(run.active)+' 実行中':''}`:n?`登録 ${n}件${allySchedule.status.size?' / 完了'+done+'・失敗'+failed:''}`:'行動を追加してください';
}
function allyScheduleLock(locked){allySchedule.locked=locked;for(const el of autoEl('allySchedulePanel').querySelectorAll('button,input,select'))el.disabled=locked;}
function allyScheduleRender(){
    const root=autoEl('allyScheduleList');if(!root)return;
    root.replaceChildren();autoEl('allyScheduleEnabled').checked=allySchedule.enabled;
    for(const a of allyScheduleSort(allySchedule.rows)){
        const row=document.createElement('details');row.className='schedule-row';row.dataset.id=a.id;row.open=allyScheduleOpen.has(a.id);
        const summary=document.createElement('summary'),time=document.createElement('span'),name=document.createElement('strong'),badge=document.createElement('span');time.className='schedule-time';time.textContent=`${a.start.toFixed(1)}–${(a.start+a.duration).toFixed(1)}秒`;name.textContent=allyScheduleLabel(a);badge.className='schedule-state';summary.append(time,name,badge);row.append(summary);
        row.addEventListener('toggle',()=>{if(row.open)allyScheduleOpen.add(a.id);else allyScheduleOpen.delete(a.id);});
        const form=document.createElement('div');form.className='schedule-form auto-grid';
        function field(label,el){const l=document.createElement('label');l.append(document.createTextNode(label),el);form.append(l);return el;}
        function change(sort=false){
            allySchedule.status.clear();time.textContent=`${a.start.toFixed(1)}–${(a.start+a.duration).toFixed(1)}秒`;name.textContent=allyScheduleLabel(a);front.parentElement.hidden=!['move','deposit'].includes(a.type);supply.parentElement.hidden=a.type==='move';holder.parentElement.hidden=a.type==='move';
            if(sort){allyScheduleSort(allySchedule.rows);const children=new Map([...root.children].map(e=>[e.dataset.id,e]));allySchedule.rows.forEach((v,i)=>{const node=children.get(v.id);if(root.children[i]!==node)root.insertBefore(node,root.children[i]||null);});}
            allyScheduleSave();allyScheduleUpdateStatuses();
        }
        for(const [key,label] of [['start','開始（秒）'],['duration','所要時間（秒）']]){const el=document.createElement('input');el.type='number';el.min='0';el.max='180';el.step='0.1';el.value=a[key];el.dataset.field=key;field(label,el);el.onchange=()=>{if(Number.isFinite(el.valueAsNumber))a[key]=Math.round(Math.max(0,Math.min(180,el.valueAsNumber))*10)/10;el.value=a[key];change(key==='start');};}
        const type=field('行動',document.createElement('select'));type.dataset.field='type';for(const [v,label] of Object.entries(allyScheduleTypes))type.add(new Option(label,v));type.value=a.type;type.onchange=()=>{a.type=type.value;change();};
        const front=field('フロント番号',document.createElement('select'));front.dataset.field='front';for(let i=1;i<=4;i++)front.add(new Option('第'+i,i));front.value=a.front;front.parentElement.hidden=!['move','deposit'].includes(a.type);front.onchange=()=>{a.front=+front.value;change();};
        const supply=field('サプライ番号',document.createElement('select'));supply.dataset.field='supply';supply.add(new Option('自動選択',0));for(let i=1;i<=15;i++)supply.add(new Option('#'+i,i));supply.value=a.supply||0;supply.parentElement.hidden=a.type==='move';supply.onchange=()=>{a.supply=+supply.value;change();};
        const holder=field('把持機構（保持円）',document.createElement('select'));holder.dataset.field='holderId';holder.parentElement.hidden=a.type==='move';
        function refreshHolder(){const hs=autoRobot()?.holders||[];holder.replaceChildren(new Option('自動選択',''));hs.forEach((h,i)=>holder.add(new Option(`保持円 #${i+1}（X ${h.offsetXMm} / Y ${h.offsetYMm} mm）`,h.id)));if(a.holderId&&!hs.some(h=>h.id===a.holderId))holder.add(new Option('未登録の保持円（選び直してください）',a.holderId));holder.value=a.holderId||'';}
        refreshHolder();holder.addEventListener('focus',refreshHolder);holder.onchange=()=>{a.holderId=holder.value;change();};
        const contact=field('サプライとの接触',document.createElement('select'));contact.dataset.field='avoidSupplies';contact.add(new Option('許可（既定）','false'));contact.add(new Option('回避','true'));contact.value=String(a.avoidSupplies===true);contact.onchange=()=>{a.avoidSupplies=contact.value==='true';change();};
        const del=document.createElement('button');del.type='button';del.textContent='削除';del.className='schedule-delete';del.onclick=()=>{allySchedule.rows=allySchedule.rows.filter(b=>b.id!==a.id);allyScheduleOpen.delete(a.id);allySchedule.status.clear();allyScheduleSave();allyScheduleRender();};form.append(del);
        const msg=document.createElement('small');msg.className='schedule-message';row.append(form,msg);root.append(row);
    }
    allyScheduleUpdateStatuses();allyScheduleLock(allySchedule.locked);
}
autoEl('allyScheduleAdd').onclick=()=>{
    if(allySchedule.rows.length>=200)return showToast('キューは200件まで登録できます');
    const order=Math.max(-1,...allySchedule.rows.map(a=>a.order))+1,id='ally-'+order,start=Math.min(180,Math.max(0,...allySchedule.rows.map(a=>a.start+a.duration)));
    allySchedule.rows.push({id,order,start,duration:Math.min(1,180-start),type:'camp',front:1,supply:0,holderId:'',avoidSupplies:false});allyScheduleOpen.add(id);allySchedule.status.clear();allyScheduleSave();allyScheduleRender();
};
autoEl('allyScheduleClear').onclick=()=>{if(allySchedule.rows.length&&!window.confirm('登録した味方行動をすべて削除しますか？'))return;allySchedule.rows=[];allyScheduleOpen.clear();allySchedule.status.clear();allyScheduleSave();allyScheduleRender();};
autoEl('allyScheduleEnabled').onchange=e=>{allySchedule.enabled=e.target.checked;allyScheduleSave();};
