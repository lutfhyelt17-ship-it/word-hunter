import {costume} from './wardrobe';
import {progress} from '../systems/ProgressStore';
import type Phaser from 'phaser';

// Paths in the menu illustration's 600 × 623 coordinate system.
// Keep the painted hands on the weapon so neither can slip during recoil.
const k = .625;
const point = (x:number,y:number) => ({x:x*k,y:y*k});
const shoulder = {x:274,y:246};
const barrel = Math.atan2(20,198);
const dx = 598-shoulder.x, dy = 177-shoulder.y;
export const menuPoints = {
  feet:point(226,614), neck:point(279,190), scarfKnot:point(248,207),
  aimPivot:point(shoulder.x,shoulder.y),
  muzzle:point(shoulder.x+dx*Math.cos(barrel)-dy*Math.sin(barrel),
    shoulder.y+dx*Math.sin(barrel)+dy*Math.cos(barrel))
};
const scarf = 'M0 124 H155 L182 180 Q203 194 252 192 L268 212 Q196 264 126 232 L95 322 H0Z';
const head = 'M145 0H410V123L359 138L368 185L341 197Q288 190 260 185L220 190L150 170Z';
const gun = 'M239 263 Q241 208 286 213 L345 222L382 215L368 118H600V315H367L343 280Q322 296 303 278Q243 289 239 263Z';
const back = 'M0 622V444L145 451L245 476L196 622Z';
const front = 'M310 461L397 403L460 435L560 623H341Z';
const body = 'M96 329L115 278L129 238L207 238L252 195L263 183L346 200L346 313L370 373L463 448L428 437L394 413L313 463L280 504L219 507L234 475L143 449L81 489Z';
const shapes:Record<string,[number,number,number,number,string]> = {
  scarf:[0,124,270,200,scarf],head:[145,0,267,200,head],
  'leg-back':[0,444,247,179,back],'leg-front':[310,403,250,220,front],
  body:[80,180,385,328,body],weapon:[236,118,364,198,gun]
};
let outfit = "";
export function prepareHunter(scene: Phaser.Scene) {
  const textures=scene.textures;
  const worn=progress.get().rewards.worn;
  const next=worn.join(',');
  if(!textures.exists('menu-hunter') || (textures.exists('kid-weapon') && outfit===next)) return;
  outfit=next;
  const image=textures.get('menu-hunter').getSourceImage() as HTMLImageElement;
  const source=worn.length?costume(image,worn):image;
  for(const [key,[x,y,w,h,path]] of Object.entries(shapes)){
    const canvas=document.createElement('canvas');
    canvas.width=w*1.5; canvas.height=h*1.5;
    const ctx=canvas.getContext('2d')!;
    ctx.scale(1.5,1.5); ctx.translate(-x,-y);
    ctx.clip(new Path2D(path));
    ctx.drawImage(source,0,0,600,623);
    if(key==='body'){
      // Continue the tunic behind the sleeve when the shoulder rotates.
      ctx.clip(new Path2D(gun));
      const silk=ctx.createLinearGradient(241,253,337,268);
      silk.addColorStop(0,'#bd8758');silk.addColorStop(.65,'#ffe6be');silk.addColorStop(1,'#d7a26d');
      ctx.fillStyle=silk;ctx.fillRect(235,208,114,94);
    }
    if(textures.exists('kid-'+key))textures.remove('kid-'+key);
    textures.addCanvas('kid-'+key,canvas);
  }
}

export function menuPart(scene:Phaser.Scene,parent:Phaser.GameObjects.Container,
  key:string,anchor:{x:number;y:number}) {
  const name=key.slice('hunter-'.length);
  const box=shapes[name];
  // Face, hat and hands are painted into their parent layers.
  if(!box) {
    const empty=scene.add.image(0,0,'__DEFAULT').setAlpha(0);
    parent.add(empty);
    return empty;
  }
  const [x,y]=box;
  const layer=scene.add.image(0,0,'kid-'+name);
  layer.setOrigin((anchor.x/k-x)*1.5/layer.width,(anchor.y/k-y)*1.5/layer.height);
  layer.setScale(k/1.5);
  if(name==='weapon') layer.setRotation(barrel);
  parent.add(layer);
  return layer;
}
