import {it,expect} from 'vitest';
import {MemoryStore,SaveStorage} from '../core/Storage';
import {ProgressStore,emptyProgress} from './ProgressStore';
import {items} from './Rewards';

function player(coins=100){
 const db=new SaveStorage(new MemoryStore());
 db.save('progress',{...emptyProgress(),coins});
 return {p:new ProgressStore(db),db};
}
it('migrasi data lama mempertahankan saldo dan statistik',()=>{
 const db=new SaveStorage(new MemoryStore());
 db.save('progress',{coins:82,unlocked:4,words:{cat:{correct:6,wrong:1}}});
 const d=new ProgressStore(db).get();
 expect([d.coins,d.unlocked,d.words.cat.seen,d.rewards.owned]).toEqual([82,4,7,[]]);
});
it.each(items)('pembelian satu kali dan perlengkapan persisten $id',i=>{
 const {p,db}=player(i.cost);
 expect(p.equip(i.id)).toBe(false);
 expect(p.equip(i.id,true)).toBe(true);
 expect(p.get().coins).toBe(0);
 expect(p.equip(i.id,true)).toBe(false);
 expect(new ProgressStore(db).daily().worn).toContain(i.id);
 expect(p.equip(i.id)).toBe(true);
 expect(p.daily().worn).not.toContain(i.id);
 expect(p.equip(i.id)).toBe(true);
 expect(p.get().coins).toBe(0);
});
it('menolak saldo kurang dan barang asing',()=>{
 const {p}=player(1);
 expect(p.equip('jade',true)).toBe(false);expect(p.equip('free',true)).toBe(false);
 expect(p.get().coins).toBe(1);
});
it('target hanya diklaim sekali, rentetan berhenti setelah absen',()=>{
 const {p,db}=player(0),t=(day:number)=>new Date(2026,11,day,12).getTime();
 for(let i=0;i<5;i++)p.recordAnswer('cat',true,100,t(1));
 expect(p.claim('unique',t(1))).toBe(false);
 expect(p.claim('right',t(1))).toBe(true);
 expect(p.claim('right',t(1))).toBe(false);
 expect(p.get().coins).toBe(10);
 expect(p.get().badges).toContain('five-right');
 expect(new ProgressStore(db).get().coins).toBe(10);
 p.recordAnswer('bird',false,0,t(2));p.recordAnswer('cat',true,0,t(3));
 expect(p.daily(t(3)).streak).toBe(3);
 expect(p.daily(t(3)).right).toBe(1);
 expect(p.get().badges).toContain('three-days');
 p.recordAnswer('cat',false,0,t(5));
 expect(p.daily(t(5)).streak).toBe(1);
});
it('impor, penolakan berkas rusak, dan pemulihan',()=>{
 const {p}=player();const original=p.backup();
 p.equip('jade',true);
 expect(p.restore('{')).toBe(false);expect(p.restore('{}')).toBe(false);
 expect(p.get().coins).toBe(75);
 expect(p.restore(original)).toBe(true);expect(p.get().coins).toBe(100);
 expect(p.undoImport()).toBe(true);expect(p.daily().worn).toContain('jade');
 expect(p.undoImport()).toBe(false);
});
