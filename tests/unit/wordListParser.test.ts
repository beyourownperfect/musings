import { describe, expect, it } from 'vitest';
import {
  estimateSyllables,
  exportWordListToTxt,
  parseWordListText,
} from '../../src/domain/hinglish/wordListParser.ts';

describe('wordListParser (.txt upload & export)', () => {
  it('parses bare line-by-line and comma-separated word lists with deduplication', () => {
    const words = parseWordListText(`
      # comment line
      raftaar
      khwaab, jawaab
      RAFTAAR
      smash
    `);
    expect(words.map((w) => w.word)).toEqual(['raftaar', 'khwaab', 'jawaab', 'smash']);
    expect(words[0]?.syllables).toBeGreaterThanOrEqual(1);
    expect(estimateSyllables('zindagi')).toBe(3);
  });

  it('parses tagged word | syllables | vowel syntax and round-trips to .txt', () => {
    const words = parseWordListText('raftaar | 2 | aa\nzindagi | 3 | ee\nsmash | 1 | ae');
    expect(words[0]?.syllables).toBe(2);
    expect(words[0]?.vowelSound).toBe('aa');
    expect(words[1]?.syllables).toBe(3);
    expect(words[1]?.vowelSound).toBe('ee');
    expect(words[2]?.vowelSound).toBe('ae');

    const exported = exportWordListToTxt(words);
    expect(exported).toContain('raftaar | 2 | aa');
    expect(exported).toContain('smash | 1 | ae');
  });
});
