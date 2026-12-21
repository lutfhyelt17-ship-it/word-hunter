import {items} from '../systems/Rewards';

// Masks share the rig coordinates, so equipment follows the animated layer.
const masks:Record<string,string>={
 cap:'M158 133L151 0H349L360 56Q271 51 178 138Z',
 bag:'M99 376L132 230L234 240L199 379L137 392Z',
 jade:'M232 281L240 223L289 214L354 223L343 277L324 284L343 303L345 330L245 318L178 379L182 350ZM184 390L261 346L337 359L414 397L318 466L280 497L223 480L140 448L86 481L91 405Z',
 ray:'M380 193L421 165L441 132L489 128L477 156L552 144L600 143V206L538 209L514 185L441 201L395 202Z'
};
export function costume(image:HTMLImageElement,worn:string[]){
 const c=document.createElement('canvas');c.width=900;c.height=935;
 const ctx=c.getContext('2d')!;
 ctx.scale(1.5,1.5);ctx.drawImage(image,0,0,600,623);
 for(const item of items){
   if(!worn.includes(item.id)||!masks[item.id])continue;
   ctx.save();ctx.clip(new Path2D(masks[item.id]));
   ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=.54;
   ctx.fillStyle=item.color;ctx.fillRect(0,0,600,623);
   ctx.globalCompositeOperation='color';ctx.globalAlpha=.86;
   ctx.drawImage(c,0,0,600,623);
   ctx.restore();
 }
 return c;
}
export function model(parent:HTMLElement,worn:string[]){
 const img=parent.querySelector<HTMLImageElement>('img.hunter-cover, img.outfit')!;
 if(!worn.length)return;
 img.decode().then(()=>{
   if(!img.isConnected)return;
   const c=costume(img,worn);c.className=img.className;
   c.setAttribute('aria-label','Hunter dengan perlengkapan pilihan');
   img.replaceWith(c);
 }).catch(()=>{});
}
