import { makePlayerCommand, PlayerController, type PlayerCommand } from '../core/player.js';
export type BotKind = 'Runner' | 'Camper' | 'Aggressor' | 'Kiter' | 'Idle';
export interface BotState { x: number; y: number; vx: number; vy: number; jumps: number; shots: number }
/** Bots and the human use the same command schema and movement controller. */
export class PlayerBot {
  readonly state: BotState = { x: 0, y: 0, vx: 0, vy: 0, jumps: 0, shots: 0 };
  readonly command: PlayerCommand = makePlayerCommand();
  readonly controller = new PlayerController();
  constructor(readonly kind: BotKind, _seed: number) {}
  tick(tick: number, dt: number, threatX = 0, threatY = 0): BotState {
    const c=this.command,s=this.state,t=tick*dt;c.moveX=0;c.moveY=0;c.jump=0;c.jumpHeld=0;c.fire=0;c.sprint=0;
    if(this.kind==='Runner'){c.moveX=Math.cos(t*1.3);c.moveY=Math.sin(t*1.7);c.sprint=1;if(tick%90===0){c.jump=1;s.jumps++;}}
    else if(this.kind==='Camper'){if(tick%600<30)c.moveX=1;}
    else if(this.kind==='Aggressor'){const dx=threatX-s.x,dy=threatY-s.y,d=Math.hypot(dx,dy)||1;c.moveX=dx/d;c.moveY=dy/d;c.sprint=1;c.fire=1;}
    else if(this.kind==='Kiter'){const dx=s.x-threatX,dy=s.y-threatY,d=Math.hypot(dx,dy)||1;c.moveX=dx/d+Math.sin(t);c.moveY=dy/d+Math.cos(t);c.sprint=1;c.fire=Number(tick%5===0);if(tick%120===0){c.jump=1;s.jumps++;}}
    const oldX=this.controller.x,oldY=this.controller.z;
    this.controller.tick(c,dt);
    s.x=this.controller.x;s.y=this.controller.z;s.vx=(s.x-oldX)/dt;s.vy=(s.y-oldY)/dt;s.shots+=c.fire;
    return s;
  }
}
