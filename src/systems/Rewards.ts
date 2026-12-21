export const items = [
 {id:'jade',name:'Jubah Zamrud',cost:25,desc:'Kostum hijau',color:'#16786d'},
 {id:'cap',name:'Peci Samudra',cost:15,desc:'Peci biru',color:'#265eb1'},
 {id:'bag',name:'Tas Anggur',cost:20,desc:'Tas ungu',color:'#79318d'},
 {id:'ray',name:'Blaster Surya',cost:35,desc:'Kristal jingga',color:'#ff7300'},
 {id:'trail',name:'Jejak Bintang',cost:30,desc:'Kilau emas saat menembak',color:'#ffce40'},
 {id:'hint',name:'Kunci Huruf',cost:10,desc:'Petunjuk huruf berikutnya di Word Builder',color:'#53edcb'}
];
export const tasks=[
 {key:'right',title:'Jawab benar 5 kali',goal:5,coins:10},
 {key:'unique',title:'Latih 8 kata berbeda',goal:8,coins:15},
 {key:'perfect',title:'Jawab benar 3 kali beruntun',goal:3,coins:5}
] as const;
export interface Rewards {
 owned:string[]; worn:string[]; day:number; last:number; streak:number;
 right:number; unique:string[]; chain:number; perfect:number; claimed:string[];
}
export const today=(ms=Date.now())=>{
 const d=new Date(ms);
 return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);
};
export function recover(r?:Partial<Rewards>,now=Date.now()):Rewards{
 const valid=(v:unknown):string[]=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))]:[];
 const num=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:0;
 const owned=valid(r?.owned).filter(x=>items.some(i=>i.id===x));
 const day=today(now), last=num(r?.last);
 const same=day===r?.day;
 return {owned,worn:valid(r?.worn).filter(x=>owned.includes(x)),day,last,
 streak:day-last>1?0:num(r?.streak),right:same?num(r?.right):0,
 unique:same?valid(r?.unique):[],chain:same?num(r?.chain):0,
 perfect:same?num(r?.perfect):0,claimed:same?valid(r?.claimed):[]};
}
export function practice(r:Rewards,id:string,correct:boolean,now:number){
 const day=today(now);
 if(day!==r.day)Object.assign(r,recover(r,now));
 if(r.last!==day){r.streak=r.last===day-1?r.streak+1:1;r.last=day}
 if(!r.unique.includes(id))r.unique.push(id);
 r.chain=correct?r.chain+1:0;
 r.perfect=Math.max(r.perfect,r.chain);
 if(correct)r.right++;
}
export const count=(r:Rewards,k:typeof tasks[number]['key'])=>k==='unique'?r.unique.length:r[k];
