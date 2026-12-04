// v14 runtime and route overlay. No network / physical robot output.
let autoCountdownToken = 0, autoReplayOriginal = null, autoReplayIndex = 0, autoReplayPlaying = false, autoReplayClock = 0;
const autoStatus = text => { if(!duelSecondaryContext)autoEl('autoStatus').textContent = text; };
const autoEvent = text => { if(duelSecondaryContext){duelEvents.push({time:+autoState.elapsed.toFixed(2),text:'敵：'+text.replace(/^味方/,'')});return;} const item = { time: +autoState.elapsed.toFixed(2), text }; autoState.events.push(item); autoEl('autoEvents').textContent = autoState.events.slice(-12).map(e => `${e.time.toFixed(1)}s  ${e.text}`).join('\n'); };
autoState.events = [];
