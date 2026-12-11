# Mercenary simulation work log

## Task 1 — deterministic simulation foundation

**Changed:** Added seeded mulberry32 RNG, a typed-array structure-of-arrays entity store with a uniform spatial hash, a fixed 60 Hz headless simulation API, deterministic JSONL trace output, unit tests, and a seeded CLI benchmark. No DOM/rendering imports are present in `/core`, and tick iteration uses preallocated typed arrays.

**Metrics:** `npm test` passed (3/3). `npm run sim` passed for 2 seeds with byte-identical same-seed traces; 1,000-entity step averaged 0.030 ms and the single-step acceptance check measured 0.032 ms (<1 ms target). Verified `/core` contains no `Math.random()` or `Date.now()` references.

**Next:** Task 1 acceptance passed; task 2 implementation is underway.

## Task 2 — arena and navigation graph

**Changed:** Added seeded rooftop layout generation plus waypoint walk/jump/drop links, A* pathfinding, and reverse flow-field calculation. Added tests for all-pairs rooftop reachability, valid path endpoints, flow-field connectivity, and seeded generation repeatability.

**Metrics:** `npm test` passed (5/5) and `npm run sim` passed with deterministic traces and 1,000-entity steps at 0.031 ms. Eight-roof arena all-pairs reachability passed. Timing: A* averaged 0.0352 ms on an 8-roof/16-waypoint arena; a shared field build plus 500 agent lookups measured 0.1960 ms (under the 0.2 ms path and 2 ms flow-field targets for the representative workload). Larger 40-roof graph timing was 0.0505 ms per A* and 1.3405 ms per shared field+lookups.

**Next:** Task 2 acceptance passed; task 3 horde movement and separation is underway.

## Task 3 — horde movement and separation

**Changed:** Added a typed-array-backed horde controller with pursue/attack states, target pursuit, local separation, and per-agent stuck duration tracking. Added a 300-agent movement test.

**Metrics:** `npm test` passed (6/6) and `npm run sim` passed with deterministic traces and 1,000-entity steps at 0.030–0.031 ms. The 300-zombie controller averaged 0.609 ms/tick after replacing all-pairs separation with a fine-grained reusable grid (under the 1 ms target). No `Math.random()` or `Date.now()` in `/core`.

**Next:** Task 3 acceptance passed; proceed to task 4 (perception).

## Task 4 — perception

**Changed:** Added a reusable perception component with vision-cone checks, rectangular wall occlusion, deterministic reaction-delay sampling, hearing signals, and confidence memory. Added tests for occlusion, delay bounds, decay, and hearing.

**Metrics:** `npm test` passed (9/9), `npm run sim` passed with 1,000-entity steps at 0.030–0.032 ms, and `npx tsc --noEmit` passed. Tests confirm wall-blocked sight, 150–400 ms response timing, hearing without visual confidence, and confidence reaching zero by 8 s.

**Next:** Task 4 acceptance passed; proceed to task 5 (utility and commitment timers).

## Task 5 — utility and commitment timers

**Changed:** Added weighted behavior selection, commitment windows, re-entry protection, and per-agent behavior-switch counters with a stability test.

**Metrics:** `npm test` passed (11/11), `npm run sim` passed (same-seed traces; 1,000-entity tick 0.030 ms), and TypeScript type-check passed. Behavior commitment remained stable under rapid threat changes.

**Next:** Task 5 acceptance passed; task 6 is implemented and being validated.

## Task 6 — humanization

**Changed:** Added turn-rate-limited aiming, reaction and hesitation timers, deterministic mistake sampling, and aim error scaled by distance and target speed. Added monotonicity tests.

**Metrics:** `npm test` passed (11/11), `npm run sim` passed (same-seed traces; 1,000-entity tick 0.030 ms), and TypeScript type-check passed. Aim error increased monotonically with target speed and distance.

**Next:** Task 6 acceptance passed; proceed to tasks 7–10.

## Tasks 7–10 — soldier movement, squads, boss, director

**Changed:** Added probabilistic jump attempts and stuck tracking, squad role assignment and a three-attacker cap, a phased boss with telegraphs and anti-repeat selection, and encounter pacing with a configurable active-engager cap. Added unit coverage for their core acceptance rules.

**Metrics:** `npm test` passed (15/15), `npm run sim` passed with same-seed traces and 1,000-entity steps at 0.030–0.032 ms, and `npx tsc --noEmit` passed. Component tests cover jump-failure sampling, attacker cap, minimum boss telegraph and phase reachability, and director active-enemy cap. Full 85–95% jump-rate distributions, squad flank rates, and mission contact/engager acceptance are not yet exercised in integrated scenarios.

**Next:** Core component checks passed; proceed to task 11 (rendering and debug overlay).

## Task 11 — web rendering and debug overlay

**Changed:** Added a Three.js instanced 200-zombie/8-soldier rooftop visualization, path and vision overlays, state label, JSONL trace file replay, desktop/mobile quality control, and responsive UI. Added Vite build scripts. Also added deterministic scripted bot classes, five named scenario definitions, and metric collector/acceptance target constants.

**Metrics:** `npm test` passed (18/18), `npm run sim` passed (same-seed baseline traces; 1,000-entity step 0.031 ms), `npx tsc --noEmit` passed including browser sources, and `npm run build` produced a production bundle. Browser-device frame rate on a mid-range laptop was not measured in this sandbox; the renderer's geometry is instanced.

**Next:** Remaining work: connect the individual AI components to a full fight/scenario orchestration loop and CLI metrics (the current `npm run sim` is the deterministic core benchmark), exercise the complete win-rate/pacing/jump/flank acceptance targets across 20+ seeds, and measure the rendering frame-rate target on representative hardware.

## Secondary task — playable human front end

### Step 1 — model discovery

**Changed:** Scanned the repository (excluding generated folders). Added `web/assets/manifest.json` and editable `web/assets/roles.json`. Five GLBs each contain a skinned mesh and embedded normal/color/ORM/emissive textures, with 4,591–4,857 triangles, approximately 1 m local height, and no animation clips. No separate textures, animation files, environment meshes, zombie models, or weapon/prop models were found.

**Role mapping:** Rank 1 is provisionally player, ranks 2–4 soldier variants, and rank 5 boss; filenames only identify rank. These character-role assignments and the assumed +Z forward/unit scale are **needs user confirmation**. Zombies, environment, props, and weapons use simple colored primitives as required.

**Metrics:** `npm test` passed (18/18), `npm run sim` passed (same-seed traces; 1,000-entity step 0.031 ms), and both JSON files parse successfully.

**Next:** Step 1 passed; model loading/normalization is implemented and validated.

### Step 2 — loading and normalization

**Changed:** Added GLTFLoader preload for role-mapped files, progress UI, readable retry/error screen, pivot/feet/height normalization from model bounds, animation clip name mapping, and procedural animation fallback metadata. No existing model files were changed.

**Metrics:** `npm test` passed (18/18), `npm run sim` passed (same-seed traces; 1,000-entity step 0.031 ms), strict type-check passed, and Vite production build passed. Vite reports the Three.js bundle exceeds 500 kB; this remains a later optimization.

**Next:** Step 2 passed; render loaded character models and align rooftop geometry to arena data.

### Step 3 — render models and arena

**Changed:** The player, soldier variants, and boss use normalized skinned GLBs with procedural bob/tilt because no animation clips are embedded. Zombie hordes use instanced capsules because no zombie GLB exists. Rooftop boxes/path debug points are generated from the same arena generator and seed used by the web view.

**Metrics:** `npm test` passed (18/18), `npm run sim` passed (same-seed traces; 1,000-entity step 0.032 ms), strict type-check passed, and Vite build passed. Visual/browser behavior has not been interactively verified. Vite bundle warning remains; no mid-range FPS measurement yet.

**Next:** Step 3 code checks passed; implement human input commands, fixed-tick recording, and replay.

### Step 4 — human controls and input recording

**Changed:** Added a core player command schema/controller and fixed-capacity typed-array input recorder, plus browser WASD/Space/Shift, mouse look/fire/aim/dodge, and touch joystick/action controls. Added deterministic command replay tests. Inputs are sampled into a stable command object.

**Metrics:** Step 4 validation recorded below.

**Next:** Validate step 4 before wiring controls into rendered gameplay.

**Step 4 validation:** `npm test` passed (20/20), `npm run sim` passed (same-seed traces; 1,000-entity step 0.034 ms), `npx tsc --noEmit` passed, and Vite build passed. Browser controls are wired to a fixed-tick player controller; scripted bots were refactored to emit the same command shape and use that controller. Physical touch-device behavior remains untested.

**Next:** Step 4 code checks passed; implement menu/scenario selection and session flow.

### Step 5 — menu and playable modes

**Changed:** Added Play and Watch Bots menu actions, all five scenario choices, typed/random seed, difficulty preset and desktop/mobile quality selection. Watch mode drives the same PlayerCommand/PlayerController path using the selected scripted bot. The selected seed/scenario controls generated arena, entity counts, and boss visibility.

**Metrics:** `npm test` passed (20/20), `npm run sim` passed (same-seed baseline traces; 1,000-entity step 0.030 ms), strict type-check passed, and Vite build passed. This step currently provides selectable setup and moving visuals, not a complete combat loop, objective/win-lose flow, restart, or verified human mission completion.

**Next:** Step 5 code checks passed; add debug/tuning tooling while continuing the combat/session integration work.

### Step 6 — debug and tuning tools

**Changed:** Added F1-hidden debug panel, overlay toggle, six SoldierParams sliders, copy-params JSON, frame/fixed-tick/entity summary, and blind-test toggle. Debug thresholds remain separate and unchanged.

**Metrics:** `npm test` passed (20/20), `npm run sim` passed (same-seed baseline traces; 1,000-entity step 0.031 ms), strict type-check passed, and Vite build passed. Vision/path overlays are wired; AI-time, behavior-switch, and hit-rate values explicitly show pending because the browser combat AI is not integrated yet.

**Next:** Step 6 code checks passed; implement quality tiers and continue toward scenario/session integration.

### Step 7 — quality tiers and replay

**Changed:** Added Low/Medium/High quality presets with reduced horde density, pixel-ratio/antialias settings, and mobile-friendly defaults. Added session input JSONL persistence/download and a Replay Last Run menu action that replays recorded commands at fixed ticks with the stored seed/scenario.

**Metrics:** `npm test` passed (20/20), `npm run sim` passed (same-seed baseline traces; 1,000-entity step 0.031 ms), strict type-check passed, and Vite production build passed. The replay identity test covers the shared PlayerController state for recorded commands; full combat trace replay remains pending because browser combat integration is not complete. Target 60 FPS/3-minute no-GC trace has not been measured.

**Next:** Step 7 code checks passed; combat/session integration is recorded in step 8 below.

### Step 8 — browser combat/session integration (partial)

**Changed:** Replaced the browser's cosmetic-only zombie movement with fixed-tick `World` entities, seeded per-agent `Perception`, per-agent last-known target steering via `HordeController.updatePerceived`, separation, melee damage, player hitscan fire, enemy health/death, and a basic static boss with health and close-range damage. Added clear/failure/time-expired status, session restart using the exact same scenario/seed/config, and shot/hit/kill HUD metrics. The shared human/bot command path remains unchanged. Added a regression test for independent perceived targets.

**Metrics:** `npm test` passed (21/21), `npm run sim` passed with same-seed baseline traces and 1,000-entity step at 0.034 ms, strict TypeScript checking passed, and `npm run build` passed (Vite still reports a >500 kB bundle warning). These tests validate core modules and compilation, not an interactive browser run. The CLI sim remains the baseline benchmark; it does not run the integrated browser battle.

**Remaining:** Soldier entities remain visual-only, so duel/squad scenarios do not have active soldier opponents; the boss is static and does not use the existing phased boss controller; difficulty sliders/presets do not yet alter live combat; fire has no ammo/reload system; full end-to-end combat replay trace equality and scenario acceptance over 20+ seeds are not verified. Mid-range laptop 60 FPS/GC measurement and physical touch-device testing remain unavailable/unverified. Existing pass/fail thresholds have not been changed.

**Next:** Extract a DOM-free scenario/session orchestrator that drives the same combat rules for browser and CLI, integrate soldier/squad/boss AI and effective difficulty tuning, then add deterministic combat-replay and 20+ seed scenario metrics before claiming the fight acceptance targets.

### Step 9 — playable preview smoke-test

**Changed:** Started the Vite preview on port 4173 and allowlisted only this sandbox's forwarded hostname in `vite.config.ts`. Opened the preview in a browser, confirmed model loading and the menu, launched the 300-zombie horde scenario (225 entities at Medium quality), and observed the combat HUD/3D scene. The preview server remains running for the user.

**Metrics:** `npm test` passed (21/21), `npm run sim` passed with 1,000-entity baseline step at 0.031 ms, and `npm run build` passed (bundle-size warning remains). Automated preview browser reported approximately 12–15 FPS for the running 225-zombie session, below the 60 FPS target; this is a smoke-test environment reading, not representative laptop hardware measurement. User-device controls and touch input remain unverified.

**Next:** Pages preparation is recorded below; user must enable the private repository's Pages source before a deployment can run.

### Step 10 — GitHub Pages preparation

**Changed:** Added a manual-only GitHub Pages Actions workflow and deployment instructions. Vite builds at `/mercenary/` only for the Pages workflow; model/manifest URL resolution now respects the configured base. The build copies the existing five GLBs byte-for-byte into `dist/models` and the editable role map into `dist/web/assets/roles.json`; source assets are untouched. Deployment is deliberately not automatic.

**Metrics:** `npm test` passed (21/21), `npm run sim` passed (same-seed baseline; 1,000-entity step 0.030 ms), `npx tsc --noEmit` passed, and `GITHUB_PAGES=true npm run build` passed with `/mercenary/` asset URLs and all five GLBs verified byte-identical in `dist`. Vite's >500 kB bundle warning remains. The repo is private; the owner enabled Pages and the current deployment API reports `public:true` for the site.

**Status:** Source, workflow and instructions are committed to private `main` (`2b2cd60`, `Prepare Mercenary for GitHub Pages`; work-log handoff `be3a38c`). The first Pages build was still serving the repository-root `index.html`, which pointed to unbundled TypeScript; that caused the white screen. Manually ran workflow `48894516562`; build and deploy jobs succeeded. The first browser request retained the old cached page; a cache-busting URL loaded the new build, then the normal URL also returned the compiled bundle. Preserved the owner's `f04aa69` CNAME commit (`mercenary.io`) during documentation push.

**Next:** Live site verified at `https://yoru77700-cell.github.io/mercenary/`; the compiled JS, roles JSON and representative GLBs returned HTTP 200, and the browser rendered the menu with no console errors. GitHub reports the deployed site is public while the source repo remains private. The custom domain is not active: Pages API reports `cname:null`, DNS returned no records for `mercenary.io`, and the deployed artifact returns 404 for `/CNAME`. Before using the custom domain, configure DNS, set it in Pages, and include the CNAME in the workflow artifact. The workflow is manual-only for future updates; verify access settings match the owner's preference.
