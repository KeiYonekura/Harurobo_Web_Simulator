// v14: offline, single friendly robot, heading-aware supply approach.
let autoState = { running: false, kind: 'route', robotId: null, path: [], goal: null, task: null, trace: [], log: [], lastSample: 0, elapsed: 0, replay: false };
const autoEl = id => document.getElementById(id);
const autoOther = t => t === 'red' ? 'blue' : 'red';
const autoRobot = () => robots.find(r => r.id === autoState.robotId && r.visible);
const autoHeldFront = b => b.strategyHeldBy || robots.some(r => r.carriedFrontId === b.id || (r.frontHolders || []).some(h => h.heldFrontId === b.id) || (r.holders || []).some(h => h.heldSupplyId === b.id));
const autoFreeSupply = s => !s.strategyReservedBy && !isSupplyHeldByAnyRobot(s.id) && !findBasketStoringSupply(s.id);
const autoLen = p => p.slice(1).reduce((sum, q, i) => sum + AutoPath.distance(p[i], q), 0);
