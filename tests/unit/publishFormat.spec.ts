import { describe, expect, it } from 'vitest';
import {
  formatHashtagsInput,
  getCounterTone,
  parseHashtagsInput,
} from '../../src/helpers/publishFormat';

describe('publishFormat helpers', () => {
  it('classifies character count tone accurately', () => {
    expect(getCounterTone(20, 100)).toBe('ok');
    expect(getCounterTone(85, 100)).toBe('near');
    expect(getCounterTone(100, 100)).toBe('near');
    expect(getCounterTone(101, 100)).toBe('over');
  });

  it('parses comma and space separated hashtags without duplicates', () => {
    expect(parseHashtagsInput('#Shorts, fyp  #VIRAL, #shorts  ##reels')).toEqual([
      'Shorts',
      'fyp',
      'VIRAL',
      'reels',
    ]);
    expect(parseHashtagsInput('   ,  #  ')).toEqual([]);
  });

  it('formats tag arrays with leading hash prefixes', () => {
    expect(formatHashtagsInput(['shorts', '#fyp', 'shorts', 'viral'])).toBe('#shorts #fyp #viral');
    expect(formatHashtagsInput([])).toBe('');
  });
});
