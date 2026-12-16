type Point = { x: number; y: number };
type Mark = { start: Point; end: Point };

/** Mark a frozen view. The live camera, simulation and garment stay independent. */
export function markFit(view: HTMLCanvasElement, redraw: () => void) {
  const dialog = document.createElement('dialog');
  dialog.id = 'fit-marks';
  dialog.setAttribute('aria-label', 'Mark fitting issues');
  dialog.innerHTML = `
    <div class="mark-tools">
      <strong>Drag around a fitting issue</strong>
      <button data-undo>Undo</button><button data-clear>Clear</button>
      <button data-save>Save PNG</button><button data-close>Close</button>
    </div>
    <canvas aria-label="Frozen garment view. Drag to circle an area."></canvas>`;
  const canvas = dialog.querySelector('canvas')!;
  const undo = dialog.querySelector<HTMLButtonElement>('[data-undo]')!;
  const clear = dialog.querySelector<HTMLButtonElement>('[data-clear]')!;
  const save = dialog.querySelector<HTMLButtonElement>('[data-save]')!;
  const photo = document.createElement('canvas');
  // Copy immediately after drawing, before WebGL discards the frame.
  redraw();
  photo.width = canvas.width = view.width;
  photo.height = canvas.height = view.height;
  const background = photo.getContext('2d')!;
  background.fillStyle = '#b5bcb3';
  background.fillRect(0, 0, photo.width, photo.height);
  background.drawImage(view, 0, 0);

  const ctx = canvas.getContext('2d')!;
  const marks: Mark[] = [];
  let drag: (Mark & { pointer: number }) | undefined;

  function draw() {
    undo.disabled = clear.disabled = marks.length === 0;
    ctx.drawImage(photo, 0, 0);
    const unit = canvas.width / canvas.getBoundingClientRect().width;
    const radius = 11 * unit;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + 13 * unit + 'px system-ui';
    (drag ? [...marks, drag] : marks).forEach(({ start, end }, i) => {
      const x = (start.x + end.x) / 2,
        y = (start.y + end.y) / 2;
      const rx = Math.abs(start.x - end.x) / 2,
        ry = Math.abs(start.y - end.y) / 2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 4 * unit;
      ctx.stroke();
      ctx.strokeStyle = '#b52c19';
      ctx.lineWidth = 2.3 * unit;
      ctx.stroke();
      const bx = Math.max(radius + unit, Math.min(canvas.width - radius - unit, x - rx * Math.SQRT1_2));
      const by = Math.max(radius + unit, Math.min(canvas.height - radius - unit, y - ry * Math.SQRT1_2));
      ctx.beginPath();
      ctx.arc(bx, by, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#b52c19';
      ctx.fill();
      ctx.lineWidth = 1.4 * unit;
      ctx.strokeStyle = '#fffaf0';
      ctx.stroke();
      ctx.fillStyle = 'white';
      ctx.fillText(String(i + 1), bx, by, radius * 1.6);
    });
  }

  function point(ev: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    return {
      x: canvas.width * Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)),
      y: canvas.height * Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height)),
    };
  }
  canvas.onpointerdown = (ev) => {
    if (drag || ev.button !== 0) return;
    canvas.setPointerCapture(ev.pointerId);
    drag = { start: point(ev), end: point(ev), pointer: ev.pointerId };
  };
  canvas.onpointermove = (ev) => {
    if (drag?.pointer !== ev.pointerId) return;
    drag.end = point(ev);
    draw();
  };
  canvas.onpointerup = (ev) => {
    if (drag?.pointer !== ev.pointerId) return;
    const { start } = drag,
      end = point(ev);
    const min = (5 * canvas.width) / canvas.getBoundingClientRect().width;
    if (Math.min(Math.abs(start.x - end.x), Math.abs(start.y - end.y)) >= min) marks.push({ start, end });
    drag = undefined;
    draw();
  };
  canvas.onlostpointercapture = (ev) => {
    if (drag?.pointer !== ev.pointerId) return;
    drag = undefined;
    draw();
  };
  undo.onclick = () => {
    marks.pop();
    draw();
  };
  clear.onclick = () => {
    marks.length = 0;
    draw();
  };
  save.onclick = () => {
    const link = document.createElement('a');
    link.download = 'fitting-marks.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };
  dialog.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  draw();
}
