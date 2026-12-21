import {progress} from '../systems/ProgressStore';
import {items,tasks,count} from '../systems/Rewards';
import {BADGES} from '../data/badges';
import {audio} from '../systems/AudioManager';
import {model} from '../art/wardrobe';
import {isFaceless} from '../art/artStyle';
import {ICON} from './icons';

export function camp(root:HTMLElement,initial:string,close:()=>void){
 let tab=initial,preview='';
 const titles:Record<string,string>={shop:'Toko',daily:'Harian',awards:'Lencana',backup:'Cadangan'};
 function render(message=''){
   const r=progress.daily(),d=progress.get(),worn=r.worn;
   const item=items.find(i=>i.id===preview);
   let content='';
   if(tab==='shop'){
     content=`<div class="armory"><aside><img class="outfit" src="./paint/hero.webp" alt="Hunter">
       <small>${isFaceless?'Perlengkapan tidak menambah kekuatan tembakan.':'Pilih gaya Tanpa wajah untuk melihat kostum di arena.'}</small>
       </aside><div class="shelf">${items.map(i=>{
       const have=r.owned.includes(i.id),on=worn.includes(i.id);
       return `<article><i style="background:${i.color}"></i><div>${i.name}<small>${i.desc}</small></div>
         <button data-item="${i.id}" class="${on?'worn':''}" ${!have&&d.coins<i.cost?'disabled':''}>${have?(on?'Lepas':'Pakai'):i.cost+' koin'}</button></article>`
       }).join('')}</div></div>
       <p>Kumpulkan koin dari Hunt, boss, atau misi harian.</p>
       ${item?`<div class="cash" role="dialog" aria-label="Konfirmasi pembelian"><div><h3>${item.name}</h3>
       <p>Beli dan pakai seharga ${item.cost} koin?</p><p>Sisa saldo ${d.coins-item.cost} koin</p>
       <button id="no">Batal</button> <button id="buy">Beli dan pakai</button></div></div>`:''}`;
   }else if(tab==='daily'){
     content=`<h2>${r.streak} hari beruntun</h2><p>Latihan tiap hari untuk menjaga rentetan. Target baru muncul setiap tengah malam waktu perangkat.</p>
       ${tasks.map(t=>{
         const n=Math.min(t.goal,count(r,t.key)),claimed=r.claimed.includes(t.key);
         return `<article><div>${t.title}<small>${n} dari ${t.goal} · +${t.coins} koin</small><progress max="${t.goal}" value="${n}"></progress></div>
         <button data-claim="${t.key}" ${n<t.goal||claimed?'disabled':''}>${claimed?'Diambil':'Klaim'}</button></article>`
       }).join('')}`;
   }else if(tab==='awards'){
     content=`<p>${BADGES.filter(b=>d.badges.includes(b.id)).length} dari ${BADGES.length} lencana · Rekor waktu ${d.highScores.time} poin</p>
     <div class="prizes">${BADGES.map(b=>`<article class="${d.badges.includes(b.id)?'earned':'locked'}">${ICON.star}<div>${b.name}<small>${b.desc}</small><small>${d.badges.includes(b.id)?'Diraih':'Belum diraih'}</small></div></article>`).join('')}</div>`;
   }else{
     content=`<h2>Cadangan progres</h2><p>Simpan wilayah, skor, koin, riwayat kata, misi dan perlengkapan dalam satu file JSON. Pengaturan perangkat tetap terpisah.</p>
     <button id="export">Ekspor progres</button> <button id="import">Impor progres</button>
     <input id="savefile" type="file" hidden accept=".json,application/json">
     <p>Impor menggantikan progres saat ini. Salinan sebelumnya bisa dipulihkan satu kali.</p>
     <button id="undoSave">Batalkan impor terakhir</button>`;
   }
   root.innerHTML=`<section class="quest camp">
    <header><button id="leave">‹ Menu</button><strong>${titles[tab]}</strong><span>${ICON.coin} ${d.coins}</span></header>
    <nav>${Object.entries(titles).map(([k,v])=>`<button data-tab="${k}" aria-pressed="${k===tab}">${v}</button>`).join('')}</nav>
    <div role="status">${message}</div>${content}</section>`;
   if(tab==='shop')model(root,item?[...worn,item.id]:worn);
   const bind=(selector:string,f:(b:HTMLButtonElement)=>void)=>root.querySelectorAll<HTMLButtonElement>(selector).forEach(b=>b.onclick=()=>f(b));
   bind('#leave',close);
   bind('[data-tab]',b=>{preview='';tab=b.dataset.tab!;render()});
   bind('[data-item]',b=>{
     const id=b.dataset.item!;
     if(!r.owned.includes(id)){preview=id;render();return}
     render(progress.equip(id)?'Perlengkapan diperbarui.':'Gagal menyimpan perubahan.');
   });
   bind('#no',()=>{preview='';render()});
   bind('#buy',()=>{
     const ok=progress.equip(preview,true);preview='';
     if(ok)audio.play('reward');
     render(ok?'Dibeli dan dipakai.':'Saldo kurang atau perubahan gagal disimpan.');
   });
   bind('[data-claim]',b=>{
     const ok=progress.claim(b.dataset.claim!);
     if(ok)audio.play('reward');
     render(ok?'Koin masuk ke saldo.':'Periksa kembali target hari ini.');
   });
   bind('#export',()=>{
     const a=document.createElement('a');
     a.href=URL.createObjectURL(new Blob([progress.backup()],{type:'application/json'}));
     a.download='Word-Hunter-'+new Date().toISOString().slice(0,10)+'.json';a.click();
     setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   });
   const input=root.querySelector<HTMLInputElement>('#savefile');
   bind('#import',()=>input?.click());
   if(input)input.onchange=async()=>{
     const f=input.files?.[0];if(!f)return;
     if(f.size>1000000){render('Berkas terlalu besar.');return}
     try{
       const text=await f.text();
       if(!input.isConnected||!confirm('Ganti progres dengan isi cadangan ini?'))return;
       render(progress.restore(text)?'Progres dipulihkan.':'Cadangan tidak valid atau penyimpanan gagal.');
     }catch{render('Berkas tidak terbaca.')}
   };
   bind('#undoSave',()=>{if(confirm('Pulihkan progres sebelum impor terakhir?'))render(progress.undoImport()?'Impor dibatalkan.':'Salinan sebelumnya tidak tersedia.')});
   if(item)root.querySelector<HTMLButtonElement>('#no')?.focus();
 }
 render();
}
