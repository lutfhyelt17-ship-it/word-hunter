import { describe, it, expect } from 'vitest';
import { VOCABULARY } from './vocabulary';
import { EXAMPLES } from './examples';
import { hasItemArt } from '../art/itemArt';

describe('Final curriculum checks', () => {
  it('every vocabulary ID has exactly one fill-in blank and an illustration', () => {
    expect(Object.keys(EXAMPLES).sort()).toEqual(VOCABULARY.map(w=>w.id).sort());
    for(const w of VOCABULARY){
      expect(EXAMPLES[w.id].split('_')).toHaveLength(2);
      expect(EXAMPLES[w.id].replace('_',w.english)).toContain(w.english);
      expect(hasItemArt(w.icon), w.id).toBe(true);
    }
  });
});
