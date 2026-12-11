import { createRenderer } from './render.js';
import { preloadModels, type ModelLibrary } from './assets/model-loader.js';
import { InputController } from './input.js';
import { showMainMenu } from './menu.js';
import './style.css';
import './assets/touch.css';

const root = document.querySelector<HTMLElement>('#app');
if (!root) throw new Error('Missing #app root');
const loading = document.createElement('section');
loading.className = 'loading-screen';
loading.innerHTML = '<div class="loading-card"><strong>Loading mercenary assets</strong><progress max="100" value="0"></progress><span class="loading-status">Preparing model list…</span></div>';
root.appendChild(loading);
const progress = loading.querySelector<HTMLProgressElement>('progress')!;
const status = loading.querySelector<HTMLElement>('.loading-status')!;

void preloadModels((percent, filename) => {
  progress.value = percent;
  status.textContent = `${percent}% · ${filename.split('/').pop() ?? filename}`;
}).then((models: ModelLibrary) => {
  loading.remove();
  let activeRenderer:ReturnType<typeof createRenderer>|null=null;
  const launch=(config:Parameters<Parameters<typeof showMainMenu>[2]>[0]):void=>{
    activeRenderer?.dispose();
    activeRenderer=createRenderer({ root, quality: config.quality, models, seed: config.seed, scenario: config.scenario,
      zombieCount: config.scenario.zombies, soldierCount: config.scenario.soldiers, mode: config.mode, botKind: config.scenario.bot, difficulty: config.difficulty, replayInputs: config.replayInputs, onRestart:()=>launch(config) });
    if (config.mode === 'play') { const controls = new InputController(root, () => root.querySelector('canvas')); activeRenderer.setInput(controls); }
  };
  showMainMenu(root, models, launch);
}).catch(error => {
  loading.classList.add('loading-error');
  const message = error instanceof Error ? error.message : String(error);
  loading.innerHTML = `<div class="loading-card"><strong>Asset loading failed</strong><p>${escapeHtml(message)}</p><button type="button">Retry</button></div>`;
  loading.querySelector('button')?.addEventListener('click', () => location.reload());
});

function escapeHtml(value: string): string {
  const div = document.createElement('div'); div.textContent = value; return div.innerHTML;
}
