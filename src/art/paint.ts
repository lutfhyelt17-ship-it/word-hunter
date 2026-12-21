// Atlas keys are independent of curriculum sort order.
const items = ["1F408","1F415","1F426","1F41F","1F407","1F981","1F418","1F412","1F405","1F40E","1F34E","1F34C","1F34A","1F347","1F96D","1F349","1F34D","1F353","C-PAPAYA","1F951","1F955","1F954","1F345","1F9C5","C-CABBAGE","1F952","1F966","1F33D","1F346","1F336","1F35A","1F35E","1F95A","1F95B","C-WATER","C-JUICE","1F414","C-FISH-FOOD","1F9C0","C-SOUP","C-HEAD","C-HAIR","1F441","1F442","1F443","1F444","270B","C-ARM","1F9B5","1F9B6","1F468","1F469","1F466","1F467","1F476","1F474","1F475","C-BOY","C-GIRL","1F91D","1F4D5","270F","1F58A","1F4CF","C-ERASER","1F392","1FA91","C-TABLE","2702","1F4D3","1F6AA","1FA9F","1F6CF","1F4A1","23F0","1FAAD","1F4FA","C-FRIDGE","1F6CB","1FA9E","1F697","1F68C","1F6B2","1F3CD","1F686","2708","1F6A2","1F6E5","1F69A","1F681","2600","1F319","2B50","2601","1F327","1F308","1F333","1F33C","26F0","C-RIVER"];
const bosses = ["fangrath","fruitarax","vegmor","chef-bumbro","bodyrock","familor","schoowise","homeguard","transbot","stormrix"];

function tile(icon: string) {
  const boss = bosses.indexOf(icon);
  const i = boss >= 0 ? boss : items.indexOf(icon);
  if (i < 0) throw new Error('Unknown illustration');
  return {url: './paint/' + (boss >= 0 ? 'boss' : 1 + Math.floor(i/10)) + '.webp',
    x: i%5 * 280, y: Math.floor(i%10/5)*280, boss: boss >= 0};
}

export function illustration(icon: string): string {
  const {x,y,url,boss} = tile(icon);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x+1} ${y+1} 278 278" style="overflow:hidden;${boss?'':'background:white;border-radius:22%'}"><image href="${url}" width="1400" height="560"/></svg>`;
}

export async function paintedCanvas(icon: string, px: number) {
  const {x,y,url,boss} = tile(icon);
  const img = new Image();
  img.src = url;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext('2d')!;
  if (!boss) {
    ctx.beginPath();
    ctx.roundRect(0,0,px,px,px*.18);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,px,px);
  }
  ctx.drawImage(img,x+1,y+1,278,278,0,0,px,px);
  return canvas;
}
