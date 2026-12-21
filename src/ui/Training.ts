import { VOCABULARY as words, CATEGORY_LABELS, CATEGORIES, type VocabEntry as Word } from '../data/vocabulary';
import { EXAMPLES } from '../data/examples';
import { shuffle } from '../core/random';
import { selectQuestions } from '../systems/AdaptiveSelector';
import { conflicts, makeChoices } from '../systems/ChoiceGenerator';
import { progress } from '../systems/ProgressStore';
import { rank } from '../systems/Rank';
import { pronunciation } from '../systems/PronunciationManager';
import { settings } from '../systems/Settings';
import { audio } from '../systems/AudioManager';
import { getItemSvgMarkup } from '../art/itemArt';
import { ICON } from './icons';

const modes=[
 ['Picture Hunt','Tebak gambar','cat'],['Word Translation','Terjemahkan kata','book'],
 ['Listening Hunt','Dengar lalu pilih','ear'],['Word Builder','Susun huruf','pencil'],
 ['Word Match','Pasangkan gambar dan kata','apple'],['Memory Challenge','Buka pasangan kartu','star'],
 ['Sentence Quest','Lengkapi kalimat','notebook']
];
const picture=(w:Word)=>`<span class="quest-art">${getItemSvgMarkup(w.icon)}</span>`;
const level=()=>rank(progress.get());
const sample=(pool:Word[],n:number)=>selectQuestions(pool,n,progress.get().words,Math.random);
const mix=<T>(a:T[])=>shuffle(a,Math.random);
export function training(root:HTMLElement,close:()=>void) {
  let mode=0, theme='', pool=words.slice(), queue:Word[]=[], missed:Word[]=[];
  let total=0, successes=0, before=level(), start=0;
  function bind(id:string,fn:()=>void){
    const b=root.querySelector<HTMLButtonElement>('#'+id);
    if(b) b.onclick=fn;
  }
  function frame(title:string,html:string,home=false){
    pronunciation.stop();
    root.innerHTML=`<section class="quest" aria-label="Latihan">
      <header><button id="qback">‹ ${home?'Menu':'Latihan'}</button><strong>${title}</strong><span>Lv ${level().level} · ${level().xp} XP</span></header>
      ${html}</section>`;
    bind('qback',home?close:lobby);
    root.querySelector<HTMLElement>('.quest')!.scrollTop=0;
  }
  function lobby(){
    frame('Misi Kata',`<div class="qpick"><label for="qtheme">Pilih tema</label>
    <select id="qtheme"><option value="">Semua tema</option>${CATEGORIES.map(c=>`<option value="${c}" ${theme===c?'selected':''}>${CATEGORY_LABELS[c].id}</option>`).join('')}</select></div>
    <div class="qmodes">${modes.map(([name,sub,id],i)=>`<button data-mode="${i}">${picture(words.find(w=>w.id===id)!)}<span>${name}<small>${sub}</small></span></button>`).join('')}</div>
    <p>10 XP per jawaban benar · 200 XP per level</p>`,true);
    root.querySelector<HTMLSelectElement>('#qtheme')!.onchange=e=>{theme=(e.target as HTMLSelectElement).value};
    root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b,i)=>b.onclick=()=>{
      mode=i;
      pool=words.filter(w=>(!theme||theme===w.category) && (i!==0&&i!==4&&i!==5 || !['brother','sister','boy','girl'].includes(w.id)));
      begin(sample(pool,5));
    });
  }
  function begin(set:Word[]){
    successes=0; missed=[];before=level(); queue=set.slice(); total=queue.length;
    if(mode===4 || mode===5) pairs(); else next();
  }
  function mark(w:Word,ok:boolean){
    progress.recordAnswer(w.id,ok,Date.now()-start);
    start=Date.now();
    if(ok) successes++;
    else if(!missed.includes(w)) missed.push(w);
    audio.play(ok?'hit':'wrong');
  }
  function finish(){
    const now=level(), up=now.level>before.level;
    audio.play(up?'win':'reward');
    frame(modes[mode][0],`<div class="qend ${up&&!settings.get().quick?'rank-rise':''}">${ICON.star}<h2>${up?'Naik ke level '+now.level+'!':'Misi selesai!'}</h2>
    <b>${successes} dari ${total} ${mode===4||mode===5?'pasangan ditemukan':'jawaban benar'} · +${now.xp-before.xp} XP</b>
    <p>${now.remaining} XP lagi ke level ${now.level+1}</p>
    ${missed.length?`<p>Perlu diulang · ${missed.map(w=>w.english).join(', ')}</p><button id="retry">Ulang kata sulit</button>`:''}
    <button id="again">Main lagi</button><button id="done">Pilih misi</button></div>`);
    bind('retry',()=>begin(missed));bind('again',()=>begin(sample(pool,5)));bind('done',lobby);
  }
  function next(){
    const w=queue.shift();
    if(!w){finish();return}
    const options=makeChoices(w,pool,words,Math.random);
    const content=[
      picture(w),w.indonesian,
      `<button id="listen">${ICON.speaker} Dengar kata</button><button id="hint">Lihat arti</button><small id="clue"></small>`,
      w.indonesian,'','',
      `${EXAMPLES[w.id].replace('_','_____')}<small>Petunjuk · ${w.indonesian}</small>`
    ][mode];
    frame(modes[mode][0],`<p>Soal ${total-queue.length} dari ${total} · ${modes[mode][1]}</p>
      <div class="qprompt">${content}</div>
      <div class="qwork">${mode===3?'':`<div class="qopts">${options.map(c=>`<button data-answer="${c.id}">${c.english}</button>`).join('')}</div>`}</div>
      <div role="status" class="qnote"></div>`);
    start=Date.now();
    const work=root.querySelector<HTMLElement>('.qwork')!;
    function check(ok:boolean){
      if(!w||!work.isConnected||work.dataset.locked)return;
      work.dataset.locked='1';
      mark(w,ok);
      work.querySelectorAll('button').forEach(b=>b.disabled=true);
      root.querySelector<HTMLElement>('.qnote')!.innerHTML=`<b>${ok?'Benar! +10 XP':'Pelajari lagi'} · ${w.english} — ${w.indonesian}</b>
      <small>${EXAMPLES[w.id].replace('_',w.english)}</small><button id="next">${queue.length?'Lanjut':'Hasil'}</button>`;
      bind('next',next);
      root.querySelector<HTMLElement>('#next')!.focus();
      void pronunciation.speak(w.english);
    }
    if(mode===2){
      const clue=root.querySelector<HTMLElement>('#clue')!;
      const hint=()=>{clue.textContent='Arti · '+w.indonesian};
      const listen=()=>{
        if(!pronunciation.supported||settings.get().muted||!settings.get().voiceVolume)hint();
        else void pronunciation.speak(w.english,'en-US',hint);
      };
      bind('listen',listen);bind('hint',hint);listen();
    }
    if(mode===3){
      const letters=mix([...w.english]);
      if(letters.join('')===w.english)letters.push(letters.shift()!);
      const used:number[]=[];
      const build=()=>{
        const answer=used.map(i=>letters[i]).join('');
        work.innerHTML=`<div class="qletters">${answer.padEnd(letters.length,'_')}</div>
        <div class="qkeys">${letters.map((l,i)=>`<button data-letter="${i}" ${used.includes(i)?'disabled':''}>${l}</button>`).join('')}</div>
        ${progress.get().rewards.worn.includes('hint')?'<button id="letterHint">Petunjuk</button>':''}
        <button id="undo" ${!used.length?'disabled':''}>Hapus</button><button id="check" ${used.length<letters.length?'disabled':''}>Periksa</button>`;
        work.querySelectorAll<HTMLButtonElement>('[data-letter]').forEach((b,i)=>b.onclick=()=>{used.push(i);build()});
        bind('letterHint',()=>{
          const clue=root.querySelector<HTMLElement>('.qnote')!;
          clue.textContent=!w.english.startsWith(answer)?'Coba hapus huruf yang keliru.':answer===w.english?'Sudah lengkap. Tekan Periksa.':'Huruf berikutnya · '+w.english[answer.length].toUpperCase();
        });
        bind('undo',()=>{used.pop();build()});bind('check',()=>check(answer===w.english));
      };build();
    }
    work.querySelectorAll<HTMLButtonElement>('[data-answer]').forEach(b=>b.onclick=()=>check(b.dataset.answer===w.id));
  }

  function pairs(){
    const hidden=mode===5;
    const set:Word[]=[];
    for(const w of [...queue,...mix(pool)]){
      if(!set.some(v=>conflicts(w,v))) set.push(w);
      if(set.length===4)break;
    }
    total=set.length;
    const images=set.map(w=>({w,pic:true})), labels=mix(set).map(w=>({w,pic:false}));
    const deck=hidden?mix([...images,...labels]):[...images,...labels];
    frame(modes[mode][0],`<p>${hidden?'Buka dua kartu untuk menemukan pasangan.':'Pilih gambar dan kata yang sesuai.'}</p>
      <div class="qcards">${deck.map((_,i)=>`<button data-card="${i}"></button>`).join('')}</div>
      <p class="qnote" role="status">0 / ${total} pasangan</p>`);
    const board=root.querySelector<HTMLElement>('.qcards')!;
    const note=root.querySelector<HTMLElement>('.qnote')!;
    const buttons=[...board.querySelectorAll('button')];
    let first=-1,busy=false;
    function show(i:number,open:boolean){
      const {w,pic}=deck[i];
      buttons[i].innerHTML=open?(pic?picture(w):w.english):'✦';
      buttons[i].setAttribute('aria-label',open?(pic?w.indonesian:w.english):'Kartu '+(i+1));
      buttons[i].classList.toggle('back',!open);
    }
    start=Date.now();
    buttons.forEach((button,i)=>{
      show(i,!hidden);
      button.onclick=()=>{
        if(busy||i===first||button.disabled)return;
        show(i,true);
        if(first<0){first=i;button.classList.add('picked');return}
        const j=first;
        const a=deck[j],b=deck[i];
        first=-1;buttons[j].classList.remove('picked');
        if(a.w.id===b.w.id){
          button.disabled=buttons[j].disabled=true;
          mark(a.w,true);
          void pronunciation.speak(a.w.english);
          note.textContent=`${a.w.english} · ${a.w.indonesian} · ${successes}/${total}${successes===total?'':' · +10 XP'}`;
          if(successes===total){note.innerHTML+=' <button id="next">Hasil</button>';bind('next',finish)}
        }else{
          // Random flips are memory exploration, not evidence of vocabulary mistakes.
          if(!hidden && a.pic!==b.pic)mark(a.pic?a.w:b.w,false);
          note.textContent='Belum cocok. Coba lagi.';
          busy=true;
          button.classList.add('miss');buttons[j].classList.add('miss');
          window.setTimeout(()=>{
            if(!board.isConnected)return;
            if(hidden){show(i,false);show(j,false)}
            button.classList.remove('miss');buttons[j].classList.remove('miss');busy=false;
          },hidden?850:420);
        }
      };
    });
  }
  lobby();
}
