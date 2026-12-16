import { expect, it } from 'vitest';
import { PatternFitting } from '../../src/drape/patternFitting';

it('keeps one undo entry per drag and protects the original cut', () => {
  const original = Float64Array.of(0, 0, .1, 0, 0, .2);
  let width = .1;
  const fitting = new PatternFitting(original, cut => {
    if (cut[2]! <= 0) throw new Error('inverted panel');
    width = cut[2]!;
  });
  const edit = fitting.committed;
  edit[2] = .101;
  fitting.preview(edit);
  edit[2] = .103;
  fitting.preview(edit);
  edit[2] = -.1;
  expect(() => fitting.preview(edit)).toThrow(/inverted/);
  expect(width).toBe(.103);
  expect(fitting.committed).toEqual(original);
  fitting.commit();
  expect(fitting.committed[2]).toBe(.103);
  fitting.undo();
  expect(width).toBe(.1);
  expect(fitting.canUndo).toBe(false);
  expect(fitting.canRedo).toBe(true);
  edit[2] = .104;
  fitting.preview(edit);
  fitting.cancel();
  expect(width).toBe(.1);
  fitting.redo();
  expect(width).toBe(.103);
  fitting.undo();
  fitting.preview(edit);
  fitting.commit();
  expect(fitting.canRedo).toBe(false);
  expect(fitting.original).toEqual(original);
  expect(fitting.original[2]).toBe(.1);
});
