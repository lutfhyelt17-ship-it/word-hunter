import type { ProgressData } from './ProgressStore';

export function rank(data:Readonly<ProgressData>) {
  const words=Object.values(data.words);
  const right=words.reduce((a,s)=>a+s.correct,0);
  const attempts=words.reduce((a,s)=>a+s.correct+s.wrong,0);
  const crystals=Object.values(data.levels).filter(l=>l.bossCleared).length;
  const xp=right*10+crystals*50;
  return {xp, level:1+Math.floor(xp/200), remaining:200-xp%200, crystals,
    accuracy:attempts ? Math.round(right/attempts*100)+'%' : '—'};
}
