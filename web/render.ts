import * as THREE from 'three';
import { generateArena } from '../sim/arena.js';
import { cloneModel, type ModelLibrary } from './assets/model-loader.js';
import { InputRecorder, makePlayerCommand, PlayerController } from '../core/player.js';
import type { InputController } from './input.js';
import { PlayerBot, type BotKind } from '../sim/bots.js';
import type { ScenarioDefinition } from '../sim/scenarios.js';
import { SOLDIER_PRESETS } from '../core/params.js';
import { World, EntityKind } from '../core/world.js';
import { HordeController } from '../core/horde.js';
import { Perception } from '../core/perception.js';
import { mulberry32 } from '../core/rng.js';

export interface RenderOptions { root: HTMLElement; zombieCount?: number; soldierCount?: number; quality?: 'low'|'medium'|'high'; models?: ModelLibrary; seed?: number; scenario?: ScenarioDefinition; mode?: 'play'|'watch'|'replay'; botKind?: BotKind; difficulty?: string; replayInputs?: string; onRestart?:()=>void }
interface TraceRow { tick?: number; id?: number; kind?: number; x?: number; y?: number; state?: number; target?: number; behavior?: number; aimError?: number }
const SIM_DT = 1 / 60;

/** Browser-only renderer; simulation modules remain DOM/Three.js free. */
export function createRenderer(options: RenderOptions): { dispose(): void; setInput(input: InputController): void } {
  const { root } = options;
  const quality = options.quality ?? 'medium';
  const mobile = quality === 'low';
  const qualityScale = quality === 'low' ? 0.5 : quality === 'medium' ? 0.75 : 1;
  const zombieCount = Math.max(0, Math.floor((options.zombieCount ?? (mobile ? 80 : 200)) * qualityScale));
  const soldierCount = Math.max(0, options.soldierCount ?? 8);
  root.innerHTML = ''; root.className = 'sim-shell';
  const panel = document.createElement('div'); panel.className = 'sim-panel';
  panel.innerHTML = '<strong>Mercenary · Combat Simulation</strong><span class="sim-stats">Starting…</span><span class="sim-assets"></span><span class="sim-controls">WASD move · Space jump · Shift sprint · Mouse aim/fire · R reload · F1 debug</span><button class="sim-save">Save input replay</button><button class="sim-restart">Restart mission</button><label class="sim-debug"><input type="checkbox"> Debug overlay</label><label class="sim-quality"><input type="checkbox"> Mobile quality</label><button class="sim-blind">Blind test</button><label class="sim-trace">Load trace <input type="file" accept=".jsonl,.txt,application/jsonl"></label>';
  const loaded = [options.models?.player, ...(options.models?.soldiers ?? []), options.models?.boss].filter(Boolean).length;
  panel.querySelector<HTMLElement>('.sim-assets')!.textContent = `${loaded} skinned character models loaded · ${loaded ? 'procedural motion (assets contain no clips)' : 'character model fallback'}`;
  root.appendChild(panel);
  const stats = panel.querySelector<HTMLElement>('.sim-stats')!;
  const saveButton = panel.querySelector<HTMLButtonElement>('.sim-save')!;
  const debugToggle = panel.querySelector<HTMLInputElement>('.sim-debug input')!;
  const mobileToggle = panel.querySelector<HTMLInputElement>('.sim-quality input')!; mobileToggle.checked = mobile;
  const debugPanel = document.createElement('aside'); debugPanel.className='debug-panel'; debugPanel.hidden=true;
  const debugParams={...SOLDIER_PRESETS.standard};
  debugPanel.innerHTML='<strong>F1 · AI tuning (parameters only)</strong><div class="tuning-sliders"></div><button class="copy-params">Copy params JSON</button><pre class="debug-metrics">Initializing metrics…</pre>';
  const sliderHost=debugPanel.querySelector<HTMLElement>('.tuning-sliders')!;
  const ranges:[keyof typeof debugParams,string,number,number,number][]=[['reactionMs','Reaction (ms)',150,400,1],['aimNoiseDeg','Aim noise (deg)',0,5,.05],['aggression','Aggression',0,1,.01],['patience','Patience',0,1,.01],['awareness','Awareness',0,1,.01],['jumpFailBase','Jump fail base',.03,.12,.005]];
  for(const [key,label,min,max,step] of ranges){const row=document.createElement('label');row.className='tuning-row';row.innerHTML=`<span>${label} <output>${debugParams[key]}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${debugParams[key]}">`;const range=row.querySelector<HTMLInputElement>('input')!,out=row.querySelector<HTMLOutputElement>('output')!;range.addEventListener('input',()=>{(debugParams[key] as number)=Number(range.value);out.value=range.value;});sliderHost.appendChild(row);}
  debugPanel.querySelector<HTMLButtonElement>('.copy-params')!.addEventListener('click',()=>{void navigator.clipboard?.writeText(JSON.stringify(debugParams,null,2));});
  root.appendChild(debugPanel);
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#101721'); scene.fog = new THREE.Fog('#101721', 85, 240);
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500); camera.position.set(0, 45, 72); camera.lookAt(0, 0, 0);
  const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1 : quality === 'high' ? 1.75 : 1.35)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled=quality==='high'; root.appendChild(renderer.domElement);
  scene.add(new THREE.HemisphereLight('#d7e8ff', '#20232d', 2));
  const key = new THREE.DirectionalLight('#ffffff', 3); key.position.set(-25, 55, 35); scene.add(key);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: '#182330', roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.4; scene.add(ground);
  const grid = new THREE.GridHelper(240, 48, '#3d5268', '#253443'); grid.position.y = -0.35; scene.add(grid);
  const roofGeo = new THREE.BoxGeometry(16, 1.2, 12), roofMat = new THREE.MeshStandardMaterial({ color: '#35495a', roughness: 0.78 });
  const roofCount = options.scenario?.roofs ?? 9;
  const arena = generateArena(options.seed ?? 42, Math.max(1, roofCount));
  for (let roof = 0; roof < arena.roofs; roof++) {
    const left = arena.graph.points[roof * 2], right = arena.graph.points[roof * 2 + 1];
    const building = new THREE.Mesh(roofGeo, roofMat);
    building.position.set((left.x + right.x) * 0.5, roof * 0.2, (left.y + right.y) * 0.5); scene.add(building);
    const vent = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2), new THREE.MeshStandardMaterial({ color: '#617080' }));
    vent.position.set(building.position.x + 3, building.position.y + 1.7, building.position.z - 1); scene.add(vent);
  }
  const zombieMesh = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.42, 0.8, 3, 6), new THREE.MeshStandardMaterial({ color: '#a1b475', roughness: 0.8 }), zombieCount);
  zombieMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(zombieMesh);
  const dummy = new THREE.Object3D();
  const playerVisual = options.models?.player ? cloneModel(options.models.player) : null;
  if (playerVisual) scene.add(playerVisual);
  const soldierVisuals: THREE.Group[] = [];
  for (let i = 0; i < soldierCount; i++) {
    const source = options.models?.soldiers.length ? options.models.soldiers[i % options.models.soldiers.length] : null;
    if (source) { const clone = cloneModel(source); soldierVisuals.push(clone); scene.add(clone); }
  }
  const bossVisual = options.models?.boss && (options.scenario?.bosses ?? 1) > 0 ? cloneModel(options.models.boss) : null;
  if (bossVisual) scene.add(bossVisual);
  const pathPoints = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#65d6a6', size: 0.8 }));
  const linePositions = new Float32Array(arena.graph.points.length * 3);
  for (let i = 0; i < arena.graph.points.length; i++) { const p = arena.graph.points[i]; linePositions[i * 3] = p.x; linePositions[i * 3 + 1] = p.roof * 0.2 + 0.8; linePositions[i * 3 + 2] = p.y; }
  const pathGeometry = new THREE.BufferGeometry(); pathGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const pathLine = new THREE.Line(pathGeometry, new THREE.LineBasicMaterial({ color: '#65d6a6', transparent: true, opacity: 0.8 })); scene.add(pathLine); pathPoints.geometry.dispose();
  const vision = new THREE.Mesh(new THREE.ConeGeometry(10, 0.08, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ffdb79', transparent: true, opacity: 0.11, side: THREE.DoubleSide }));
  vision.rotation.x = -Math.PI / 2; vision.position.set(0, 0.55, 0); scene.add(vision);
  const traceLabel = document.createElement('div'); traceLabel.className = 'sim-label'; traceLabel.textContent = 'SOLDIER · PATROL'; root.appendChild(traceLabel);
  const bossCount=options.scenario?.bosses??0;
  const world = new World(zombieCount + bossCount + 1), playerId = world.add(EntityKind.Player, 0, 0, 100);
  const bossId=bossCount?world.add(EntityKind.Boss,55,0,500):-1;
  const zombieIds = new Int32Array(zombieCount), zombieYaw = new Float32Array(zombieCount), attackCooldown = new Uint8Array(zombieCount);
  const perceptionTargetsX = new Float32Array(world.capacity), perceptionTargetsY = new Float32Array(world.capacity);
  const perception = new Perception(world.capacity, { viewDistance: 48, halfAngleRad: 1.15, reactionMin: .15, reactionMax: .4, memorySeconds: 8 });
  const perceptionRng = new Array<() => number>(zombieCount), walls = arena.graph.points;
  const perceptionWalls = new Array<{minX:number;minY:number;maxX:number;maxY:number}>(arena.roofs);
  for(let i=0;i<arena.roofs;i++){const p=walls[i*2];perceptionWalls[i]={minX:p.x-8,minY:p.y-6,maxX:p.x+8,maxY:p.y+6};}
  const horde = new HordeController(world.capacity);
  for (let i = 0; i < zombieCount; i++) { const a = i * 2.399, r = 12 + Math.sqrt(i) * 0.6, x=Math.cos(a)*r, z=Math.sin(a)*r; zombieIds[i]=world.add(EntityKind.Zombie,x,z,100); zombieYaw[i]=Math.atan2(-x,-z); perceptionRng[i]=mulberry32(((options.seed??42)^Math.imul(i+1,0x9e3779b1))>>>0); }
  const zombiePrevX = new Float32Array(zombieCount), zombiePrevZ = new Float32Array(zombieCount), zombieX = new Float32Array(zombieCount), zombieZ = new Float32Array(zombieCount);
  const player = new PlayerController(), inputLog = new InputRecorder(216000), command = makePlayerCommand();
  let kills=0, shots=0, hits=0, weaponCooldown=0, bossAttackCooldown=0, missionState='IN PROGRESS';
  panel.querySelector<HTMLButtonElement>('.sim-restart')!.addEventListener('click',()=>options.onRestart?.());
  const bot = options.mode === 'watch' ? new PlayerBot(options.botKind ?? options.scenario?.bot ?? 'Runner', options.seed ?? 42) : null;
  const replayLog=options.replayInputs?decodeInputLog(options.replayInputs):null;
  let inputController: InputController | null = null;
  let traceRows: TraceRow[] | null = null, frame = 0, tick = 0, accumulator = 0, lastTime = 0, disposed = false;
  const observer = new ResizeObserver(resize); observer.observe(root); resize();
  const fileInput = panel.querySelector<HTMLInputElement>('.sim-trace input')!;
  fileInput.addEventListener('change', () => { const file = fileInput.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { traceRows = String(reader.result).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line) as TraceRow); frame = 0; }; reader.readAsText(file); });
  let blind=false;
  const setDebug=(enabled:boolean):void=>{debugToggle.checked=enabled&&!blind;debugPanel.hidden=!enabled||blind;pathLine.visible=enabled&&!blind;vision.visible=enabled&&!blind;traceLabel.style.display=enabled&&!blind?'block':'none';};
  debugToggle.addEventListener('change', () => setDebug(debugToggle.checked));
  panel.querySelector<HTMLButtonElement>('.sim-blind')!.addEventListener('click',()=>{blind=!blind;setDebug(false);panel.querySelector<HTMLElement>('.sim-assets')!.hidden=blind;panel.querySelector<HTMLElement>('.sim-controls')!.hidden=blind;});
  const onDebugKey=(event:KeyboardEvent):void=>{if(event.code==='F1'){event.preventDefault();if(!blind)setDebug(debugPanel.hidden);}};
  window.addEventListener('keydown',onDebugKey);
  setDebug(false);
  mobileToggle.addEventListener('change', () => { renderer.setPixelRatio(Math.min(devicePixelRatio, mobileToggle.checked ? 1 : 1.75)); resize(); });
  saveButton.addEventListener('click', () => {
    const jsonl=inputLog.toJSONL(options.seed ?? 42);
    try { localStorage.setItem('mercenary.lastInputs',jsonl);localStorage.setItem('mercenary.lastSession',JSON.stringify({seed:options.seed??42,scenario:options.scenario?.id??'mission',difficulty:options.difficulty??'standard'})); } catch { /* download still works when browser storage is full */ }
    const blob = new Blob([jsonl], { type: 'application/x-ndjson' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href=url; link.download=`mercenary-seed-${options.seed ?? 42}-inputs.jsonl`; link.click(); URL.revokeObjectURL(url);
  });
  function resize(): void { const width = Math.max(1, root.clientWidth), height = Math.max(1, root.clientHeight); camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height, false); }
  function simStep(): void {
    const simStart=performance.now();
    tick++;
    if (replayLog && tick - 1 < replayLog.count) replayLog.commandAt(tick - 1, command);
    else if (replayLog) { command.moveX=0;command.moveY=0;command.jump=0;command.jumpHeld=0;command.sprint=0;command.aim=0;command.fire=0;command.dodge=0;command.reload=0; }
    else if (bot) bot.tick(tick - 1, SIM_DT, 0, 0);
    else if (inputController) {
      const sampled = inputController.poll();
      command.moveX=sampled.moveX; command.moveY=sampled.moveY; command.jump=sampled.jump; command.jumpHeld=sampled.jumpHeld;
      command.sprint=sampled.sprint; command.aim=sampled.aim; command.aimX=sampled.aimX; command.aimY=sampled.aimY;
      command.fire=sampled.fire; command.dodge=sampled.dodge; command.reload=sampled.reload;
    }
    inputLog.record(tick - 1, command); player.tick(command, SIM_DT);
    world.x[playerId]=player.x;world.y[playerId]=player.z;
    for(let i=0;i<zombieCount;i++){
      const id=zombieIds[i];zombiePrevX[i]=world.x[id];zombiePrevZ[i]=world.y[id];
      const fx=Math.sin(zombieYaw[i]),fy=Math.cos(zombieYaw[i]);
      perception.tick(SIM_DT,perceptionWalls,world.x[id],world.y[id],fx,fy,player.x,player.z,false,perceptionRng[i](),id);
      if(perception.confidence[id]>0){perceptionTargetsX[id]=perception.lastX[id];perceptionTargetsY[id]=perception.lastY[id];}
      else {perceptionTargetsX[id]=world.x[id];perceptionTargetsY[id]=world.y[id];}
    }
    horde.updatePerceived(world,SIM_DT,perceptionTargetsX,perceptionTargetsY);
    for(let i=0;i<zombieCount;i++){
      const id=zombieIds[i];if(!world.active[id])continue;
      world.x[id]+=world.vx[id]*SIM_DT;world.y[id]+=world.vy[id]*SIM_DT;
      zombieX[i]=world.x[id];zombieZ[i]=world.y[id];
      if(Math.hypot(world.vx[id],world.vy[id])>.01)zombieYaw[i]=Math.atan2(world.vx[id],world.vy[id]);
      if(attackCooldown[i]>0)attackCooldown[i]--;
      if(perception.aware[id]&&attackCooldown[i]===0&&Math.hypot(world.x[id]-player.x,world.y[id]-player.z)<1.25){player.takeDamage(8);attackCooldown[i]=60;}
    }
    if(bossId>=0&&world.active[bossId]){if(bossAttackCooldown>0)bossAttackCooldown--;if(bossAttackCooldown===0&&Math.hypot(world.x[bossId]-player.x,world.y[bossId]-player.z)<2.5){player.takeDamage(12);bossAttackCooldown=60;}}
    if(weaponCooldown>0)weaponCooldown--;
    if(command.fire&&weaponCooldown===0&&player.health>0){
      shots++;weaponCooldown=9;
      const ax=command.aim?command.aimX:Math.sin(player.yaw),ay=command.aim?command.aimY:Math.cos(player.yaw),alen=Math.hypot(ax,ay)||1;
      let target=-1,best=32*32;
      for(let i=0;i<zombieCount;i++){const id=zombieIds[i];if(!world.active[id])continue;const dx=world.x[id]-player.x,dy=world.y[id]-player.z,d2=dx*dx+dy*dy;if(d2>=best||d2<.01)continue;if((dx*ax+dy*ay)/(Math.sqrt(d2)*alen)<.965)continue;target=id;best=d2;}
      if(bossId>=0&&world.active[bossId]){const dx=world.x[bossId]-player.x,dy=world.y[bossId]-player.z,d2=dx*dx+dy*dy;if(d2<best&&d2>.01&&(dx*ax+dy*ay)/(Math.sqrt(d2)*alen)>=.965){target=bossId;best=d2;}}
      if(target>=0){hits++;world.health[target]-=target===bossId?25:50;if(world.health[target]<=0){world.remove(target);if(target!==bossId)kills++;}}
    }
    if(player.health<=0)missionState='MISSION FAILED';else if(options.scenario?.durationSeconds&&tick*SIM_DT>=options.scenario.durationSeconds&&missionState==='IN PROGRESS')missionState='TIME EXPIRED';
    else if(zombieCount>0&&kills>=zombieCount&&(bossId<0||!world.active[bossId]))missionState='AREA CLEARED';
    else if(zombieCount===0&&bossId<0)missionState='SOLDIER AI NOT ACTIVE';
    lastSimMs=performance.now()-simStart;
  }
  function animate(timeMs: number): void {
    if (disposed) return;
    const now = timeMs * 0.001;
    if (lastTime === 0) lastTime = now;
    accumulator += Math.min(0.1, Math.max(0, now - lastTime)); lastTime = now;
    while (accumulator >= SIM_DT) { simStep(); accumulator -= SIM_DT; }
    const alpha = accumulator / SIM_DT;
    for (let i = 0; i < zombieCount; i++) {
      const x = zombiePrevX[i] + (zombieX[i] - zombiePrevX[i]) * alpha;
      const z = zombiePrevZ[i] + (zombieZ[i] - zombiePrevZ[i]) * alpha;
      dummy.position.set(x, world.active[zombieIds[i]]?0.65 + 0.08 * Math.sin(now * 4 + i):-100, z); dummy.rotation.set(0, zombieYaw[i], 0); dummy.scale.setScalar(world.active[zombieIds[i]]?0.8 + 0.14 * Math.sin(now + i):0); dummy.updateMatrix(); zombieMesh.setMatrixAt(i, dummy.matrix);
    }
    zombieMesh.instanceMatrix.needsUpdate = true;
    if (playerVisual) { playerVisual.position.set(player.x, player.height + 0.035 * Math.sin(now * 3), player.z); playerVisual.rotation.y = player.yaw; }
    for (let i = 0; i < soldierVisuals.length; i++) {
      const a = now * 0.12 + i * Math.PI * 2 / soldierVisuals.length;
      const rootModel = soldierVisuals[i]; rootModel.position.set(Math.cos(a) * 30, 0.6 + 0.025 * Math.sin(now * 2 + i), Math.sin(a) * 25);
      rootModel.rotation.y = Math.atan2(-rootModel.position.x, -rootModel.position.z) + 0.04 * Math.sin(now + i);
    }
    if (bossVisual) { bossVisual.visible=bossId>=0&&world.active[bossId]===1;bossVisual.position.set(55, 0, 0); bossVisual.rotation.y = Math.PI + 0.05 * Math.sin(now * 0.7); }
    if(frame%10===0){
      const fps=lastFrameDelta>0?1000/lastFrameDelta:0;
      stats.textContent=`${missionState} · ${options.mode==='watch'?'WATCH':options.mode==='replay'?'REPLAY':'PLAY'} · ${options.scenario?.title??'Freeplay'} · ${kills}/${zombieCount} kills · HP ${player.health} · ${soldierCount} soldiers · ${fps.toFixed(0)} fps · tick ${tick}`;
      const row=traceRows?.length?traceRows[frame%traceRows.length]:null;
      if(row)traceLabel.textContent=`TRACE · tick ${row.tick??frame} · state ${row.state??'-'} · behavior ${row.behavior??'-'}`;
      else traceLabel.textContent='SOLDIER · PROCEDURAL IDLE';
      const metrics=debugPanel.querySelector<HTMLElement>('.debug-metrics')!;
      metrics.textContent=`frame: ${lastFrameDelta.toFixed(2)} ms\nfixed sim tick: ${lastSimMs.toFixed(3)} ms\nentities: ${world.count+soldierCount}\nshots / hits: ${shots} / ${hits}\nhit rate: ${shots?((100*hits)/shots).toFixed(1):'0.0'}%\nzombie kills: ${kills}\nbehavior switches: n/a (soldier AI integration pending)`;
    }
    const camX=player.x-Math.sin(player.yaw)*8, camZ=player.z-Math.cos(player.yaw)*8;
    camera.position.set(camX,player.height+5,camZ); camera.lookAt(player.x+player.vx*0.3,player.height+1.1,player.z+player.vz*0.3); renderer.render(scene, camera);
    lastFrameDelta=(now-lastFrameTime)*1000;lastFrameTime=now;frame++;
  }
  let lastFrameDelta=0,lastFrameTime=0,lastSimMs=0;
  renderer.setAnimationLoop(animate);
  return { setInput(input: InputController) { inputController=input; }, dispose() { disposed = true; window.removeEventListener('keydown',onDebugKey);inputController?.dispose();observer.disconnect();renderer.setAnimationLoop(null);renderer.dispose();scene.clear();root.innerHTML=''; } };
}

function decodeInputLog(jsonl:string):InputRecorder {
  const lines=jsonl.split(/\r?\n/);const capacity=Math.max(1,lines.length-2);const log=new InputRecorder(capacity);const command=makePlayerCommand();
  for(let i=1;i<lines.length;i++){
    if(!lines[i])continue;
    const row=JSON.parse(lines[i]) as {tick:number;moveX:number;moveY:number;jump:number;jumpHeld:number;sprint:number;aim?:number;aimX:number;aimY:number;fire:number;dodge:number;reload:number};
    command.moveX=row.moveX;command.moveY=row.moveY;command.jump=row.jump;command.jumpHeld=row.jumpHeld;command.sprint=row.sprint;command.aim=row.aim??0;
    command.aimX=row.aimX;command.aimY=row.aimY;command.fire=row.fire;command.dodge=row.dodge;command.reload=row.reload;log.record(row.tick,command);
  }
  return log;
}
