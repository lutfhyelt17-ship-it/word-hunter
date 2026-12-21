import {describe,it,expect} from 'vitest';
import {rank} from './Rank';
import {emptyProgress,emptyWordStat} from './ProgressStore';
import {VOCABULARY} from '../data/vocabulary';
import {EXAMPLES} from '../data/examples';
import {makeChoices,conflicts} from './ChoiceGenerator';
import {seededRng} from '../core/random';

describe('Misi Kata',()=>{
  it('membaca riwayat lama tanpa mengubah saldo, skor atau level wilayah',()=>{
    const d=emptyProgress();
    d.words.cat={...emptyWordStat(),correct:15,wrong:5,seen:20};
    d.levels[1]={bossCleared:true,huntCleared:true,best:90,bossStars:2,stars:3};
    d.coins=70;
    const original=JSON.stringify(d);
    expect(rank(d)).toEqual({level:2,xp:200,remaining:200,crystals:1,accuracy:'75%'});
    expect(JSON.stringify(d)).toBe(original);
  });
  it('memiliki satu konteks untuk setiap kata',()=>{
    expect(Object.keys(EXAMPLES)).toHaveLength(VOCABULARY.length);
    for(const w of VOCABULARY){
      expect(EXAMPLES[w.id].split('_')).toHaveLength(2);
      expect(EXAMPLES[w.id].replace('_',w.english)).toContain(w.english);
    }
  });
  it('menyediakan empat pilihan termasuk hanya satu jawaban benar',()=>{
    for(const w of VOCABULARY){
      const options=makeChoices(w,VOCABULARY.filter(v=>v.category===w.category),VOCABULARY,seededRng(21));
      expect(options).toHaveLength(4);
      expect(options.filter(v=>conflicts(w,v))).toEqual([w]);
    }
  });
});
