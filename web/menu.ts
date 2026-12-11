import { SOLDIER_PRESETS } from '../core/params.js';
import { SCENARIOS, type ScenarioDefinition } from '../sim/scenarios.js';
import type { ModelLibrary } from './assets/model-loader.js';
import './menu.css';

export interface SessionConfig { scenario: ScenarioDefinition; seed: number; difficulty: string; mode: 'play'|'watch'|'replay'; quality: 'low'|'medium'|'high'; replayInputs?: string }
export function showMainMenu(root: HTMLElement, models: ModelLibrary, onStart: (config: SessionConfig) => void): void {
  root.innerHTML='';root.className='menu-shell';
  const modelCount=[models.player,...models.soldiers,models.boss].filter(Boolean).length;
  const options=SCENARIOS.map(s=>`<option value="${s.id}">${s.title}</option>`).join('');
  const difficulties=Object.keys(SOLDIER_PRESETS).map(n=>`<option value="${n}">${n[0].toUpperCase()+n.slice(1)}</option>`).join('');
  const autoQuality=matchMedia('(pointer:coarse)').matches?'low':'medium';
  root.innerHTML=`<section class="main-menu"><div class="menu-brand"><span class="eyebrow">SEEDED COMBAT SIMULATOR</span><h1>MERCENARY</h1><p>Parkour the rooftops. Survive the hunt.</p></div><div class="menu-card"><label>Scenario<select class="scenario">${options}</select></label><label>Seed<input class="seed" value="42" inputmode="numeric"><span class="seed-random"><input type="checkbox" class="random-seed"> Random seed</span></label><label>Difficulty<select class="difficulty">${difficulties}</select></label><label>Quality<select class="quality"><option value="low" ${autoQuality==='low'?'selected':''}>Low · mobile-friendly</option><option value="medium" ${autoQuality==='medium'?'selected':''}>Medium</option><option value="high">High</option></select></label><div class="menu-actions"><button class="play">Play</button><button class="watch">Watch bots</button></div><button class="replay" ${localStorage.getItem('mercenary.lastInputs')?'':'disabled'}>Replay last run</button><p class="menu-keys">WASD move · Space jump · Shift sprint · Mouse look/fire · Right click aim (double-click to dodge) · R reload</p><p class="menu-assets">${modelCount} character GLBs loaded. Zombie and environment roles use primitives because no matching assets are present.</p></div></section>`;
  const start=(mode:'play'|'watch'):void=>{
    const scenario=SCENARIOS.find(s=>s.id===root.querySelector<HTMLSelectElement>('.scenario')!.value)??SCENARIOS[0];
    const random=root.querySelector<HTMLInputElement>('.random-seed')!.checked;
    let seed=Number(root.querySelector<HTMLInputElement>('.seed')!.value);
    if(random||!Number.isFinite(seed)){const words=new Uint32Array(1);crypto.getRandomValues(words);seed=words[0];}
    const difficulty=root.querySelector<HTMLSelectElement>('.difficulty')!.value;
    const quality=root.querySelector<HTMLSelectElement>('.quality')!.value as 'low'|'medium'|'high';
    onStart({scenario,seed:seed>>>0,difficulty,mode,quality});
  };
  root.querySelector<HTMLButtonElement>('.play')!.addEventListener('click',()=>start('play'));
  root.querySelector<HTMLButtonElement>('.watch')!.addEventListener('click',()=>start('watch'));
  root.querySelector<HTMLButtonElement>('.replay')!.addEventListener('click',()=>{const saved=localStorage.getItem('mercenary.lastInputs');if(!saved)return;const meta=JSON.parse(localStorage.getItem('mercenary.lastSession')??'{"seed":42,"scenario":"mission"}') as {seed:number;scenario:string;difficulty?:string};const scenario=SCENARIOS.find(s=>s.id===meta.scenario)??SCENARIOS[0];onStart({scenario,seed:meta.seed,difficulty:meta.difficulty??'standard',mode:'replay',quality:root.querySelector<HTMLSelectElement>('.quality')!.value as 'low'|'medium'|'high',replayInputs:saved});});
}
