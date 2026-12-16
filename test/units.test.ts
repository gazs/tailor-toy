import { describe, expect, it } from 'vitest';
import { formatInches, parseInches } from '../src/units';

describe('formatInches', () => {
  it('formats a mixed fraction the way a rule is marked', () => {
    expect(formatInches(10.375)).toBe('10 3/8"');
    expect(formatInches(2.25)).toBe('2 1/4"');
    expect(formatInches(19.5)).toBe('19 1/2"');
  });

  it('drops the whole part when there is none, and the fraction when there is none', () => {
    expect(formatInches(0.5)).toBe('1/2"');
    expect(formatInches(0.0625)).toBe('1/16"');
    expect(formatInches(3)).toBe('3"');
    expect(formatInches(0)).toBe('0"');
    expect(formatInches(-0.01)).toBe('0"');
  });

  it('reduces the fraction rather than showing sixteenths of everything', () => {
    expect(formatInches(0.25)).toBe('1/4"');
    expect(formatInches(0.75)).toBe('3/4"');
    expect(formatInches(0.125)).toBe('1/8"');
  });

  it('keeps the sign', () => {
    expect(formatInches(-2.25)).toBe('-2 1/4"');
    expect(formatInches(-0.5)).toBe('-1/2"');
  });

  it('rounds to the nearest tick, carrying into the whole number', () => {
    // 15.999 is within half a sixteenth of 16, so it reads as 16 — never 15 16/16.
    expect(formatInches(15.999)).toBe('16"');
    expect(formatInches(0.3751)).toBe('3/8"');
    expect(formatInches(0.99)).toBe('1"');
  });

  it('honours a coarser or finer denominator', () => {
    expect(formatInches(0.375, 8)).toBe('3/8"');
    expect(formatInches(0.375, 2)).toBe('1/2"'); // nearest half
    expect(formatInches(1 / 64, 64)).toBe('1/64"');
  });

  it('does not pretend a non-finite value is a measurement', () => {
    expect(formatInches(Number.NaN)).toBe('—');
    expect(formatInches(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('parseInches', () => {
  it('reads the forms a tailor would actually type', () => {
    expect(parseInches('10 3/8')).toBe(10.375);
    expect(parseInches('10-3/8')).toBe(10.375);
    expect(parseInches('3/8')).toBe(0.375);
    expect(parseInches('10.375')).toBe(10.375);
    expect(parseInches('10')).toBe(10);
    expect(parseInches('.5')).toBe(0.5);
  });

  it('tolerates unit suffixes and stray whitespace', () => {
    expect(parseInches('  10 3/8"  ')).toBe(10.375);
    expect(parseInches('19 in')).toBe(19);
    expect(parseInches('19ins')).toBe(19);
    expect(parseInches('2 1 / 2')).toBe(2.5);
  });

  it('handles signs', () => {
    expect(parseInches('-2 1/4')).toBe(-2.25);
    expect(parseInches('-3/8')).toBe(-0.375);
    expect(parseInches('+5')).toBe(5);
  });

  it('returns null rather than NaN for anything unreadable', () => {
    // NaN would propagate silently into the geometry and produce a draft that
    // is broken but still renders, so the failure has to be explicit.
    expect(parseInches('')).toBeNull();
    expect(parseInches('   ')).toBeNull();
    expect(parseInches('abc')).toBeNull();
    expect(parseInches('3/')).toBeNull();
    expect(parseInches('1/0')).toBeNull();
    expect(parseInches('10 3/8 extra')).toBeNull();
  });

  it('round-trips every sixteenth through format and back', () => {
    for (let ticks = -64; ticks <= 64; ticks++) {
      const value = ticks / 16;
      const shown = formatInches(value);
      expect(parseInches(shown)).toBeCloseTo(value, 12);
    }
  });
});
