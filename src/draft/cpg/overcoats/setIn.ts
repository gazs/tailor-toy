import { edgeLength } from '../../../geom/arclen';
import { evalCubic, splitCubic } from '../../../geom/bezier';
import { insetRing } from '../../../geom/offset';
import type { Path, Point, Segment } from '../../../geom/types';
import { flipRing } from '../../pieces';
import { curve, type Drawing } from './drawing';

// Both runs go from shoulder to side. Diagram 34A takes the front
// chord from 30, but walks the underscye from P, below and behind 30.
export function measureSetIn(front: Path, back: Path, marks?: { frontX: number; backY: number }) {
  function divide(p0: Point, edge: Segment, axis: 'x' | 'y', value: number) {
    if (edge.kind !== 'cubic') throw Error('Expected a curved scye');
    const cubic = { p0, c1: edge.c1, c2: edge.c2, p3: edge.to };
    let lo = 0, hi = 1;
    for (let i = 0; i < 48; i++) {
      const t = (lo + hi) / 2;
      if ((evalCubic(cubic, t)[axis] < value) === (p0[axis] < edge.to[axis])) lo = t;
      else hi = t;
    }
    return splitCubic(cubic, hi).map(c => curve(c.c1, c.c2, c.p3));
  }
  // On service coats the rear pitch is inside one curve. On the
  // civilian overcoats it is the junction of the two back curves.
  const station = front.segments[0]!.to;
  const [f, g] = divide(station, front.segments[1]!, 'x', marks?.frontX ?? station.x - 0.625);
  const [b, c] = marks ? divide(back.start, back.segments[0]!, 'y', marks.backY) : back.segments;
  const upperFront = { start: front.start, segments: [front.segments[0]!, f!] };
  const upperBack = { start: back.start, segments: [b!] };
  const lowerFront = { start: f!.to, segments: [g!, ...front.segments.slice(2)] };
  const lowerBack = { start: b!.to, segments: [c!, ...back.segments.slice(marks ? 1 : 2)] };
  const under = edgeLength(lowerFront) + edgeLength(lowerBack);
  return {
    upperFront, upperBack, lowerFront, lowerBack,
    scye: edgeLength(upperFront) + edgeLength(upperBack) + under,
    front: station, frontPitch: f!.to, backPitch: b!.to,
    frontShoulder: front.start, backShoulder: back.start, under,
  };
}

// Diagram 34B measures to the finished wrist. The 1½″ added at A
// is squared back up at 10. Use drawing order before reversing winding.
export function setInRing(path: Path) {
  return flipRing({
    start: path.start,
    stretches: path.segments.map((seg, i) => ({ by: i === 2 ? 0 : 0.25, segments: [seg] })),
  });
}

export function setInLines(d: Drawing) {
  return Object.fromEntries(['topsleeve', 'undersleeve'].map(label => {
    const rim = setInRing(d.outline(label));
    return [label, insetRing(rim.start, rim.stretches)];
  }));
}
