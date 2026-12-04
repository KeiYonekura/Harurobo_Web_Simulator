// Pure A* regression tests without a browser or third-party dependencies.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const A=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/js/automation/navigation/pathfinder.js'),'utf8')+'\nAutoPath;');
const world={minX:0,maxX:100,minY:0,maxY:100,obstacles:[{x:40,y:0,w:20,h:70}]};
const start={x:10,y:20},goal={x:90,y:20};
assert.equal(A.free(start,goal,world),false);
const route=A.find(start,goal,world,5);assert.ok(route&&route.length>2);assert.ok(route.slice(1).every((p,i)=>A.free(route[i],p,world)));
assert.equal(A.find(start,{x:50,y:20},world),null);
assert.equal(A.find(start,{x:-1,y:20},world),null);
assert.equal(A.find(start,goal,{...world,obstacles:[{x:40,y:0,w:20,h:100}]}),null);
assert.ok(A.find(start,{x:20,y:20},world));
console.log('PASS: detour, swept collision checks, blocked goal, out-of-bounds, unreachable, direct path.');
