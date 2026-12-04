// View-only preference; does not modify physics, object IDs, or saved boards.
let showSupplyNumbers=false;
function supplyNumber(s){return String(s.id||'').split('-').at(-1);}
function toggleSupplyNumbers(){showSupplyNumbers=!showSupplyNumbers;const b=autoEl('toggleSupplyNumbersBtn');b.textContent='サプライの番号: '+(showSupplyNumbers?'ON':'OFF');b.setAttribute('aria-pressed',String(showSupplyNumbers));renderFieldObjects();if(autoState.replay&&autoState.log.length)replayCanvasShow(replaySample(autoState.log,replayPosition));}

function toggleRobotGuides(){showRobotGuides=!showRobotGuides;const b=autoEl('toggleRobotGuidesBtn');b.textContent='機体の補助円（旋回半径）: '+(showRobotGuides?'ON':'OFF');b.setAttribute('aria-pressed',String(showRobotGuides));renderRobots();if(autoState.replay&&autoState.log.length)replayCanvasShow(replaySample(autoState.log,replayPosition));}

function syncDetailButton(team){const b=document.getElementById(team==='red'?'toggleRedDetailBtn':'toggleBlueDetailBtn');if(b){b.textContent=(team==='red'?'赤':'青')+'機体の拡大図: '+(detailVisibility[team]?'ON':'OFF');b.setAttribute('aria-pressed',String(detailVisibility[team]));}}
function toggleTeamDetail(team){
    detailVisibility[team]=!detailVisibility[team];syncDetailButton(team);
    const solo=autoState.running&&!duelActive()?autoRobot()?.team:null;
    cadSvg.setAttribute('viewBox',detailCamera(solo,autoState.running));renderDetailAView();
    if(autoState.replay&&autoState.log.length)replayCanvasShow(replaySample(autoState.log,replayPosition));
}
