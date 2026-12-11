import { makePlayerCommand, type PlayerCommand } from '../core/player.js';

/** Browser-only input adapter. poll() writes into a stable command object with no per-call allocation. */
export class InputController {
  readonly command: PlayerCommand = makePlayerCommand();
  private readonly keys = new Set<string>();
  private readonly touch: HTMLDivElement;
  private readonly stick: HTMLDivElement;
  private readonly knob: HTMLDivElement;
  private readonly buttons: { jump: HTMLButtonElement; fire: HTMLButtonElement };
  private moveX = 0; private moveY = 0; private aimX = 0; private aimY = 1;
  private jump = 0; private jumpHeld = 0; private fire = 0; private aimHeld = 0; private dodge = 0;
  private lastRightDown = 0;
  constructor(private readonly root: HTMLElement, private readonly canvas: () => HTMLCanvasElement | null) {
    this.touch = document.createElement('div'); this.touch.className = 'touch-controls';
    this.touch.innerHTML = '<div class="touch-stick"><div class="touch-knob"></div></div><div class="touch-actions"><button data-action="jump">JUMP</button><button data-action="fire">FIRE</button></div>';
    root.appendChild(this.touch); this.stick=this.touch.querySelector('.touch-stick')!; this.knob=this.touch.querySelector('.touch-knob')!;
    this.buttons={jump:this.touch.querySelector('[data-action="jump"]')!,fire:this.touch.querySelector('[data-action="fire"]')!};
    window.addEventListener('keydown',this.onKeyDown); window.addEventListener('keyup',this.onKeyUp); window.addEventListener('blur',this.clearKeys);
    window.addEventListener('mousemove',this.onMouseMove); window.addEventListener('mousedown',this.onMouseDown); window.addEventListener('mouseup',this.onMouseUp);
    window.addEventListener('contextmenu',this.preventContext);
    this.canvas()?.addEventListener('click',this.requestPointerLock);
    this.stick.addEventListener('pointerdown',this.onStickDown); this.stick.addEventListener('pointermove',this.onStickMove); this.stick.addEventListener('pointerup',this.onStickUp); this.stick.addEventListener('pointercancel',this.onStickUp);
    this.touch.querySelector('.touch-actions')!.addEventListener('pointerdown',this.onTouchButtonDown); this.touch.querySelector('.touch-actions')!.addEventListener('pointerup',this.onTouchButtonUp);
  }
  poll(): PlayerCommand {
    const c=this.command;
    c.moveX=this.moveX+(this.keys.has('KeyD')?1:0)-(this.keys.has('KeyA')?1:0);
    c.moveY=this.moveY+(this.keys.has('KeyW')?1:0)-(this.keys.has('KeyS')?1:0);
    c.jump=this.jump||Number(this.keys.has('Space')); c.jumpHeld=this.jumpHeld||Number(this.keys.has('Space'));
    c.sprint=Number(this.keys.has('ShiftLeft')||this.keys.has('ShiftRight'));
    c.aim=Number(this.aimHeld); c.aimX=this.aimX; c.aimY=this.aimY; c.fire=this.fire;
    c.dodge=this.dodge; c.reload=Number(this.keys.has('KeyR'));
    this.jump=0; this.dodge=0;
    return c;
  }
  dispose():void {
    window.removeEventListener('keydown',this.onKeyDown); window.removeEventListener('keyup',this.onKeyUp); window.removeEventListener('blur',this.clearKeys);
    window.removeEventListener('mousemove',this.onMouseMove); window.removeEventListener('mousedown',this.onMouseDown); window.removeEventListener('mouseup',this.onMouseUp); window.removeEventListener('contextmenu',this.preventContext);
    this.canvas()?.removeEventListener('click',this.requestPointerLock); this.touch.remove();
  }
  private onKeyDown=(e:KeyboardEvent):void=>{this.keys.add(e.code);if(e.code==='Space')e.preventDefault();};
  private onKeyUp=(e:KeyboardEvent):void=>{this.keys.delete(e.code);};
  private clearKeys=():void=>{this.keys.clear();};
  private onMouseMove=(e:MouseEvent):void=>{if(document.pointerLockElement===this.canvas()){this.aimX+=e.movementX*0.002;this.aimY-=e.movementY*0.002;const n=Math.hypot(this.aimX,this.aimY)||1;this.aimX/=n;this.aimY/=n;}};
  private onMouseDown=(e:MouseEvent):void=>{if(e.button===0)this.fire=1;if(e.button===2){this.aimHeld=1;const now=performance.now();if(now-this.lastRightDown<280)this.dodge=1;this.lastRightDown=now;}};
  private onMouseUp=(e:MouseEvent):void=>{if(e.button===0)this.fire=0;if(e.button===2)this.aimHeld=0;};
  private onTouchButtonDown=(e:Event):void=>{const target=e.target as HTMLElement;if(target.dataset.action==='jump'){this.jump=1;this.jumpHeld=1;}if(target.dataset.action==='fire')this.fire=1;};
  private onTouchButtonUp=(e:Event):void=>{const target=e.target as HTMLElement;if(target.dataset.action==='jump')this.jumpHeld=0;if(target.dataset.action==='fire')this.fire=0;};
  private onStickDown=(e:PointerEvent):void=>{this.stick.setPointerCapture(e.pointerId);this.updateStick(e);};
  private onStickMove=(e:PointerEvent):void=>{if(this.stick.hasPointerCapture(e.pointerId))this.updateStick(e);};
  private onStickUp=():void=>{this.moveX=0;this.moveY=0;this.knob.style.transform='translate(0,0)';};
  private updateStick(e:PointerEvent):void{const r=this.stick.getBoundingClientRect();let x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2);const limit=r.width*.34,d=Math.hypot(x,y);if(d>limit){x=x/d*limit;y=y/d*limit;}this.moveX=x/limit;this.moveY=-y/limit;this.knob.style.transform=`translate(${x}px,${y}px)`;}
  private requestPointerLock=():void=>{if(this.canvas()&&matchMedia('(pointer:fine)').matches)this.canvas()?.requestPointerLock();};
  private preventContext=(e:Event):void=>e.preventDefault();
}
