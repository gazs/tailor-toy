import { dartGuide, dartTravel } from '../draft/muller/waistcoatDart';
import { dist, dot, sub } from '../geom/vec';
import { frontAlteration, slashGeometry, slashLimits, wedgeStation, type WaistcoatBlock, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';

export const maxIntake = 12;

/** Capture on the container because the preview SVG is replaced on every move. */
export function waistcoatSlash(
  drawing: HTMLElement,
  current: () => { block: WaistcoatBlock | undefined; fit: WaistcoatFit },
  preview: (fit: WaistcoatFit) => void,
  finishDrag: (fit?: WaistcoatFit) => void,
) {
  let drag: { id: number; move: (event: PointerEvent) => void; next: WaistcoatFit } | undefined;
  function finish(save: boolean) {
    if (!drag) return;
    const { id, next } = drag;
    drag = undefined;
    drawing.releasePointerCapture(id);
    finishDrag(save ? next : undefined);
  }
  drawing.onpointerdown = event => {
    const tool = (event.target as Element).closest<SVGElement>('[data-cut]')?.dataset.cut;
    const { block, fit } = current();
    const transform = drawing.querySelector('svg')?.getScreenCTM()?.inverse();
    if (!block || !tool || !transform || drag || event.button !== 0) return;
    event.preventDefault();
    drawing.focus({ preventScroll: true });
    drawing.setPointerCapture(event.pointerId);
    const { min, max } = slashLimits(block);
    const local = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(transform);
    const start = local(event);
    const { tip } = block;
    const radius = dist(tip, slashGeometry(block, fit).origin);
    const guide = tool === 'dart' ? dartGuide(block, frontAlteration(block, fit)) : undefined;
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const p = local(e);
      if (guide) {
        const mm = fit.dart + 10 * dot(sub(p, start), guide.direction);
        const dart = Math.max(-dartTravel, Math.min(dartTravel, Math.round(mm)));
        drag.next = { ...fit, dart };
      } else if (tool === 'slash') {
        const height = Math.max(min, Math.min(max, Math.round(10 * (block.top.y - p.y))));
        // Keep the chosen station if the pointer moves inwards to the apex.
        if (e !== event && dist(p, wedgeStation(block, height)) > 2.5) return;
        drag.next = { ...fit, height };
      } else {
        // Signed angle from the initial grab to the pointer, in y-down coordinates.
        // The separate precision handle gives the full 12 mm a 60 px travel.
        const ax = start.x - tip.x, ay = start.y - tip.y;
        const bx = p.x - tip.x, by = p.y - tip.y;
        const angle = Math.atan2(ay * bx - ax * by, ax * bx + ay * by);
        const mm = fit.wedge + (tool === 'fine' ? (event.clientY - e.clientY) / 5 : angle * radius * 10);
        drag.next = { ...fit, wedge: Math.max(0, Math.min(maxIntake, Math.round(mm * 10) / 10)) };
      }
      preview(drag.next);
    };
    drag = { id: event.pointerId, move, next: fit };
    move(event);
  };
  drawing.onpointermove = e => { if (drag?.id === e.pointerId) drag.move(e); };
  drawing.onpointerup = e => {
    if (drag?.id !== e.pointerId) return;
    drag.move(e);
    finish(true);
  };
  drawing.onlostpointercapture = drawing.onpointercancel = e => { if (drag?.id === e.pointerId) finish(false); };
  drawing.onkeydown = e => { if (e.key === 'Escape') finish(false); };
  return () => finish(false);
}
