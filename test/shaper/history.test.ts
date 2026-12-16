import { describe, expect, it } from 'vitest';
import { RUN_MS, forget, newTrail, redo, remember, settle, undo } from '../../src/shaper/history';

/**
 * A step is a settled gesture. The part that can be wrong quietly is the coalescing: too eager
 * and a swing and a size become one undo, too shy and holding an arrow for a second costs the
 * tailor twenty presses to walk back.
 */
describe('the trail', () => {
  it('makes one step of a held key, and another of a different one', () => {
    const t = newTrail<number>();
    remember(t, 0, 'ArrowLeft', 0);
    remember(t, 2, 'ArrowLeft', 100);
    remember(t, 4, 'ArrowLeft', 200);
    expect(t.past).toEqual([0]);
    remember(t, 6, 'ArrowRight', 250);
    expect(t.past).toEqual([0, 6]);
  });

  it('starts a new step after a pause, and after the hand comes off', () => {
    const t = newTrail<number>();
    remember(t, 0, 'ArrowLeft', 0);
    remember(t, 2, 'ArrowLeft', RUN_MS + 1);
    expect(t.past).toEqual([0, 2]);
    settle(t);
    remember(t, 4, 'ArrowLeft', RUN_MS + 2);
    expect(t.past).toEqual([0, 2, 4]);
  });

  it('walks back and forward over the same steps', () => {
    const t = newTrail<number>();
    remember(t, 1, 'a', 0);
    remember(t, 2, 'b', 1000);
    expect(undo(t, 3)).toBe(2);
    expect(undo(t, 2)).toBe(1);
    expect(undo(t, 1)).toBeNull();
    expect(redo(t, 1)).toBe(2);
    expect(redo(t, 2)).toBe(3);
    expect(redo(t, 3)).toBeNull();
  });

  it('throws the branch ahead away once the hand does something else', () => {
    const t = newTrail<number>();
    remember(t, 1, 'a', 0);
    expect(undo(t, 2)).toBe(1);
    remember(t, 1, 'c', 2000);
    expect(t.future).toEqual([]);
    expect(redo(t, 9)).toBeNull();
  });

  it('lets the oldest step go rather than growing forever', () => {
    const t = newTrail<number>();
    for (let i = 0; i < 250; i++) remember(t, i, `k${i}`, i * 1000);
    expect(t.past).toHaveLength(200);
    expect(t.past[0]).toBe(50);
  });

  it('has nothing to walk back into once it is forgotten', () => {
    const t = newTrail<number>();
    remember(t, 1, 'a', 0);
    forget(t);
    expect(undo(t, 2)).toBeNull();
  });
});
