import type { Point } from '../geom/types';

export interface DartItem {
  label: string;
  legs: readonly Point[];
  angle?: number;
  slide?: (dx: number, dy: number) => { finish: () => void; error?: string };
  shift?: { value: number; min: number; max: number; apply: (mm: number) => string | undefined };
  edit?: () => void;
  remove?: () => void;
  hint?: string;
}

/** Selection belongs to the tool, never to the pattern history. An item can
 * represent a drafted seam or a user cut on any pattern drawn in SVG. */
export function dartToolbar(bar: HTMLElement, drawing: HTMLElement, cancelPreview: () => void, onSelect: (item?: DartItem) => void) {
  bar.innerHTML = `<select aria-label="Selected dart"></select>
    <button id="fit-edit">Edit</button><button id="fit-remove">Remove dart</button>
    <small role="status"></small>`;
  const list = bar.querySelector('select')!;
  const edit = bar.querySelector<HTMLButtonElement>('#fit-edit')!;
  const remove = bar.querySelector<HTMLButtonElement>('#fit-remove')!;
  const hint = bar.querySelector('small')!;
  let items: DartItem[] = [];
  let selected = 0;
  function select(index: number) {
    selected = Math.max(0, Math.min(index, items.length - 1));
    list.selectedIndex = selected;
    const item = items[selected];
    drawing.classList.toggle('sliding-added', !!item?.slide);
    onSelect(item);
    edit.hidden = !item?.edit;
    remove.disabled = !item?.remove;
    hint.textContent = item?.hint ?? '';
    drawing.querySelectorAll('[data-dart]').forEach((element, i) => {
      element.classList.toggle('selected', i === selected);
    });
  }
  list.onchange = () => select(list.selectedIndex);
  edit.onclick = () => items[selected]?.edit?.();
  remove.onclick = () => items[selected]?.remove?.();
  let drag: { id: number; move: (e: PointerEvent) => void; finish?: () => void } | undefined;
  function end(save: boolean) {
    if (!drag) return;
    const { id, finish } = drag;
    drag = undefined;
    drawing.releasePointerCapture(id);
    if (save && finish) finish();
    else cancelPreview();
  }
  drawing.addEventListener('pointerdown', e => {
    const target = (e.target as Element).closest<SVGElement>('[data-dart]');
    if (!target || e.button) return;
    e.preventDefault();
    select(Number(target.dataset.dart));
    drawing.focus({ preventScroll: true });
    const slide = items[selected]?.slide;
    const inverse = drawing.querySelector('svg')?.getScreenCTM()?.inverse();
    if (!slide || !inverse || drag) return;
    const local = (ev: PointerEvent) => new DOMPoint(ev.clientX, ev.clientY).matrixTransform(inverse);
    const start = local(e);
    drawing.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, move(ev) {
      if (!drag) return;
      const p = local(ev);
      const result = slide(p.x - start.x, p.y - start.y);
      if (result.error) hint.textContent = result.error;
      else drag.finish = result.finish;
    } };
  });
  drawing.addEventListener('pointermove', e => { if (drag?.id === e.pointerId) drag.move(e); });
  drawing.addEventListener('pointerup', e => {
    if (drag?.id !== e.pointerId) return;
    drag.move(e);
    end(true);
  });
  for (const event of ['pointercancel', 'lostpointercapture'] as const) drawing.addEventListener(event, e => {
    if (drag?.id === e.pointerId) end(false);
  });
  drawing.addEventListener('keydown', e => {
    if (e.key === 'Escape') end(false);
    if (drag || e.key !== 'Delete' && e.key !== 'Backspace') return;
    e.preventDefault();
    if (!e.repeat && !bar.hidden) items[selected]?.remove?.();
  });
  return {
    select,
    setShift(mm: number) {
      const shift = items[selected]?.shift;
      if (!shift) return false;
      const error = shift.apply(mm);
      if (error) {
        hint.textContent = error;
        onSelect(items[selected]);
      }
      return true;
    },
    cancel: () => end(false),
    render(next: DartItem[]) {
      items = next;
      bar.hidden = !items.length;
      list.replaceChildren(...items.map(item => new Option(item.label)));
      const svg = drawing.querySelector('svg');
      svg?.querySelectorAll('[data-dart]').forEach(el => el.remove());
      items.forEach((item, i) => {
        const path = 'M ' + item.legs.map(p => p.x + ' ' + p.y).join(' L ');
        const a = item.legs[0]!, b = item.legs.at(-1)!;
        const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
        svg?.insertAdjacentHTML('beforeend', `<g data-dart="${i}" fill="none" stroke-linejoin="round">
          <path d="${path}" stroke="transparent" stroke-width="3"/>
          <path d="${path}" class="dart-line"/>
          ${item.slide ? `<g class="dart-grip" transform="translate(${x} ${y}) rotate(${item.angle ?? 0})" style="cursor:${Math.abs(Math.sin((item.angle ?? 0) * Math.PI / 180)) > .7 ? 'ns-resize' : 'ew-resize'}">
            <circle r="3.2" fill="transparent"/>
            <rect x="-2.9" y="-1.9" width="5.8" height="3.8" rx="1.9" fill="#00766e" stroke="white" stroke-width=".25"/>
            <path d="M -1.65 0 H 1.65 M -.85 -.8 L -1.65 0 -.85 .8 M .85 -.8 L 1.65 0 .85 .8" stroke="white" stroke-width=".25"/>
          </g>` : ''}
        </g>`);
      });
      const original = svg?.querySelector('[data-cut="dart"]');
      if (original) svg?.append(original);
      if (items.length) select(selected);
      else drawing.classList.remove('sliding-added');
    },
  };
}
