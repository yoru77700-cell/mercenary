import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

interface RoleAsset { model?: string; variants?: string[]; scale?: number; forward?: string; primitive?: string; animationFallback?: string }
export interface NormalizedModel { readonly source: string; readonly scene: THREE.Group; readonly clips: THREE.AnimationClip[]; readonly clipForState: Readonly<Record<string, string | null>>; readonly scale: number }
export interface ModelLibrary { player: NormalizedModel | null; soldiers: NormalizedModel[]; boss: NormalizedModel | null; roles: Record<string, RoleAsset> }
const states = ['idle','run','jump','fall','land','attack','hit','death'];

export async function preloadModels(onProgress: (percent: number, filename: string) => void): Promise<ModelLibrary> {
  const rolesUrl=resolveAssetUrl('web/assets/roles.json');
  const response = await fetch(rolesUrl);
  if (!response.ok) throw new Error(`Failed to load ${rolesUrl} (${response.status})`);
  const roles = await response.json() as Record<string, RoleAsset>;
  const loader = new GLTFLoader();
  const cache = new Map<string, Promise<GLTF>>();
  const paths = new Set<string>();
  for (const role of Object.values(roles)) { if (role.model) paths.add(role.model); for (const variant of role.variants ?? []) paths.add(variant); }
  let completed = 0; const total = paths.size;
  const load = (path: string): Promise<GLTF> => {
    let pending = cache.get(path);
    if (!pending) {
      const url=resolveAssetUrl(path);
      pending = new Promise<GLTF>((resolve, reject) => loader.load(url,
        value => { completed++; onProgress(Math.round(completed / total * 100), path); resolve(value); },
        event => { if (event.total > 0) onProgress(Math.min(99, Math.round((completed + event.loaded / event.total) / total * 100)), path); },
        error => reject(new Error(`Failed to load model ${path}: ${error instanceof Error ? error.message : String(error)}`))));
      cache.set(path, pending);
    }
    return pending;
  };
  const models = new Map<string, NormalizedModel>();
  for (const path of paths) {
    const gltf = await load(path);
    const scale = Object.values(roles).find(role => role.model === path)?.scale ?? 1;
    models.set(path, normalizeModel(gltf, path, scale));
  }
  const modelFor = (role: string): NormalizedModel | null => {
    const path = roles[role]?.model;
    return path ? models.get(path) ?? null : null;
  };
  const soldierPaths = [roles.soldier?.model, ...(roles.soldier?.variants ?? [])].filter((path): path is string => Boolean(path));
  return {
    player: modelFor('player'), soldiers: soldierPaths.map(path => models.get(path)!).filter(Boolean),
    boss: modelFor('boss'), roles
  };
}

function normalizeModel(gltf: GLTF, source: string, targetHeight: number): NormalizedModel {
  const scene = cloneSkinned(gltf.scene) as THREE.Group;
  scene.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(scene);
  const size = bounds.getSize(new THREE.Vector3());
  const factor = targetHeight / Math.max(size.y, 0.0001);
  scene.scale.multiplyScalar(factor);
  scene.position.x -= (bounds.min.x + bounds.max.x) * 0.5 * factor;
  scene.position.y -= bounds.min.y * factor;
  scene.position.z -= (bounds.min.z + bounds.max.z) * 0.5 * factor;
  scene.updateMatrixWorld(true);
  const clipForState: Record<string, string | null> = {};
  for (const state of states) {
    const match = gltf.animations.find(clip => clip.name.toLowerCase().includes(state));
    clipForState[state] = match?.name ?? null;
  }
  return { source, scene, clips: gltf.animations, clipForState, scale: factor };
}

export function cloneModel(model: NormalizedModel): THREE.Group { return cloneSkinned(model.scene) as THREE.Group; }

function resolveAssetUrl(path:string):string {
  const base=new URL(import.meta.env.BASE_URL,document.baseURI);
  return new URL(path.replace(/^\/+/,''),base).href;
}
