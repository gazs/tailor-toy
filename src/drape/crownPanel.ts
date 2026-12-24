import type { backScyeStay } from './interlining';
import { showSewing } from './crownDiagram';
import { frontCount, backCount, underCount, crownAmount, lowerWalk, underAmounts, moveUnder, initialShares, redistribute, transferEase, type Distribution, type Rates } from './crownEase';
import { crownRuns } from './coatSleeves';
import type { DrapeMesh } from './mesh';
import { balancedTrial, crownPresets, smoothCrown, marshTrial, type CrownPreset } from './crownPresets';
import './crownPanel.css';

type Side = 'front' | 'back';
type XY = [number,number];
type Project = (v: number) => [number,number,number];

export function crownPanel(root: HTMLElement, change: (value: Distribution, preset: boolean) => void, compare: (on: boolean) => void, reverseLight: () => void, switchStage: (bodiceOnly: boolean) => void, redraw: () => void, ropeRow: HTMLLabelElement) {
  root.classList.add('sleeve-preview', 'crown-fit');
  document.title = 'Sleeve fit · CPG mess jacket';

  const panel = document.createElement('div');
  panel.className = 'crown-panel';
  root.querySelector('#stage')!.append(panel);
  panel.innerHTML = `
    <header><small>CPG Mess jacket · Left sleeve</small><h1>Crown ease</h1><div class="split"></div>
    <div class="under-total"></div><div role="status">Sewing the jacket…</div>
    <label class="body-toggle"><input type="checkbox" autocomplete="off"> Bodice only</label>
    <label class="body-toggle"><input class="stay-switch" type="checkbox" autocomplete="off" disabled> Back scye interfacing</label>
    <label class="body-toggle roll-toggle"><input class="roll-switch" type="checkbox" autocomplete="off"> Sleevehead roll</label>
    <div class="roll-note">
      <strong>Lee Marsh · Folded domette</strong>
      <svg viewBox="0 0 232 88" width="232" height="88" role="img" aria-label="Schematic at the curve. Two layers of domette turn back under the seam. The attachment catches a quarter inch of the fold.">
        <path d="M4 45 H82" stroke="#529de6" stroke-width="9"/>
        <path d="M228 55 H64 Q45 55 45 43 Q45 30 64 30 H116" stroke="#db9315" stroke-width="5"/>
        <path d="M172 48 H64 Q52 48 52 43 Q52 37 64 37 H109" stroke="#007783" stroke-width="5"/>
        <path class="seam" d="M73 20 V63" stroke="#341925" stroke-width="2" stroke-dasharray="3 3"/>
        <path class="measure" d="M45 16 H73 M45 13 V19 M73 13 V19" stroke="#341925"/>
        <g fill="#173d40" font-size="11"><text class="bite" x="59" y="11" text-anchor="middle">¼″ bite</text>
          <text x="124" y="25">⅝″ fold</text><text x="5" y="79">Canvas</text>
          <text class="stitch" x="73" y="76" text-anchor="middle">Stitch</text><text x="172" y="76">Free tails</text></g>
      </svg>
      <div><i style="background:#529de6"></i> Bias canvas · body side</div>
      <div><i style="background:linear-gradient(90deg,#007783,#ffb52e)"></i> Domette · thin to thick</div>
      <div>Angled at FP · cut square at hindarm</div>
      <a class="source-link" href="https://youtu.be/eIhatMDDOLo?t=1740" target="_blank" rel="noopener">Making the roll</a> ·
      <a class="source-link" href="https://youtu.be/eIhatMDDOLo?t=2394" target="_blank" rel="noopener">Sewing it in</a>
    </div>
    <div class="stay-note"></div>
    <button class="source-link sewing" disabled>2D sewing diagram</button></header>
    <svg class="roll-line" width="100%" height="100%" aria-label="Sleevehead attachment"></svg>
    <div class="walk"><svg width="100%" height="100%"></svg></div>
    <svg class="stay-map" width="100%" height="100%" aria-label="Back scye interfacing"></svg>
    <footer><div class="presets">
      <select aria-label="Ease preset" disabled></select>
      <div class="preset-note"></div>
      <a class="source-link marsh-link" hidden href="https://youtu.be/eIhatMDDOLo?t=1180" target="_blank" rel="noopener">Lee Marsh · Basting the sleeve</a>
      <button class="source-link" hidden>View Sytner · pp. 31–32 · Photos 54–55</button>
      <dialog aria-label="Sytner sleeve fitting source">
        <form method="dialog"><strong>Sytner · Chapter VI · pp. 31–32</strong><button>Close</button></form>
        <p><em>The Art of Fitting Gentlemen’s Garments</em></p>
        <p>Photos 54 and 55 show sleeves cut alike and basted differently. Too much fullness low down creates a hollow. Moving too much to the top leaves the front short of drape.</p>
        <p><strong>Balanced trial</strong> · The viewer allocates ⅔ to the front and ⅓ to the back. From FP to shoulder the six weights are 1, 2, 4, 5, 5, 3. From shoulder to BP they are 4, 3, 2, 1. These numbers are an interpretation of the two faults.</p>
        <img loading="lazy" src="/docs/sources/sytner/sleeves-31.jpg" alt="Page 31, photographs 54 and 55 and diagrams 6 and 7">
        <img loading="lazy" src="/docs/sources/sytner/sleeves-32.jpg" alt="Page 32, correction for photo 55 and guidance on keeping pitch levels fixed">
      </dialog>
    </div><div class="transfer" aria-live="polite"></div>
    Drag cloth to orbit · Drag an unpaired dot to rebalance<br>
    Hold Space for balanced fit · H hide ease · L flip light · R reset</footer>`;
  const bodyOnly = panel.querySelector('input')!;
  bodyOnly.onchange = () => {
    panel.classList.toggle('bodice-only', bodyOnly.checked);
    refresh();
    switchStage(bodyOnly.checked);
  };
  const staySwitch = panel.querySelector<HTMLInputElement>('.stay-switch')!;
  const rollSwitch = panel.querySelector<HTMLInputElement>('.roll-switch')!;
  const ropeSlider = ropeRow.querySelector('input')!;
  const ropeTools = document.createElement('div');
  ropeTools.className = 'rope-tools';
  const previous = document.createElement('button');
  previous.type = 'button';
  previous.hidden = true;
  previous.setAttribute('aria-keyshortcuts','B');
  ropeTools.append(ropeRow,previous);
  panel.append(ropeTools);
  let previousLabel: string | undefined;
  let comparingRope = false;
  function previewPrevious(on: boolean) {
    if (on === comparingRope || (on && (previous.hidden || previous.disabled || active || comparing))) return;
    comparingRope = on;
    picker.disabled = on || !ready;
    refresh();
    redraw();
  }
  previous.onpointerdown = ev => {
    if (ev.button !== 0) return;
    previous.setPointerCapture(ev.pointerId);
    previewPrevious(true);
  };
  previous.onlostpointercapture = previous.onpointercancel = previous.onpointerup = () => previewPrevious(false);
  previous.onkeydown = ev => {
    if (ev.code === 'Space' || ev.code === 'Enter') {
      ev.preventDefault();
      ev.stopPropagation();
      previewPrevious(true);
    }
  };
  previous.onblur = () => previewPrevious(false);
  rollSwitch.checked = new URLSearchParams(location.search).has('show-roll');

  rollSwitch.onchange = () => {
    const url = new URL(location.href);
    if (rollSwitch.checked) url.searchParams.set('show-roll','1');
    else url.searchParams.delete('show-roll');
    history.replaceState(history.state, '', url);
    rollSwitch.blur();
    refresh();
    redraw();
  };
  const showRoll = () => rollSwitch.checked && !bodyOnly.checked && !staySwitch.checked && !comparing && !comparingRope;
  const stayMap = panel.querySelector<SVGSVGElement>('.stay-map')!;
  const stayNote = panel.querySelector<HTMLElement>('.stay-note')!;
  let stayEdges: number[][] = [];
  let stayScreen: Project | undefined;
  let strip: [number,number,number][][] = [];
  let pitchLevel = 0;
  let stayPitch = 0;
  staySwitch.onchange = () => {
    panel.classList.toggle('show-stay', staySwitch.checked);
    refresh();
    if (stayScreen) projectStay(stayScreen);
    if (rollSwitch.checked) redraw();
  };
  function setStay(mesh: DrapeMesh, stay: ReturnType<typeof backScyeStay>, width: number) {
    const back = mesh.panels.indexOf('back');
    const side = mesh.panels.indexOf('sidebody');
    stayEdges = [back,side].flatMap(p => stay?.edges.filter(edge => mesh.panelOf[edge[0]!] === p) ?? []);
    stayScreen = undefined;
    stayMap.replaceChildren();
    if (!stayEdges.length || !stay) return;
    // Clip the same flat triangles used for the solver's area weights.
    // Store edge fractions so the patch follows the cloth during orbit.
    strip = [];
    const {faces, panelOf} = mesh;
    for (let t=0; t<stay.coverage.length; t++) {
      const p = panelOf[faces[3*t]!]!;
      if ((p!==back && p!==side) || !stay.coverage[t]) continue;
      const polygon: [number,number,number][] = [];
      for (let k=0; k<3; k++) {
        const a=faces[3*t+k]!, b=faces[3*t+(k+1)%3]!;
        const u=stay.margin[a]!, v=stay.margin[b]!;
        if (u>=0) polygon.push([a,a,0]);
        if ((u>=0)!==(v>=0)) polygon.push([a,b,u/(u-v)]);
      }
      strip.push(polygon);
    }
    const length = stay.lengths.get(back)! + stay.lengths.get(side)!;
    stayNote.innerHTML = `<strong>${width === 0.5 ? "½" : width}″ wide · no draw-in</strong><br>${length.toFixed(2)}″ from shoulder to underarm`;
    const bp = mesh.seams.find(s => s.a === 'back' && s.b === 'topsleeve' && s.join === 'armhole')?.pairs.at(-1)?.[0];
    if (bp !== undefined) pitchLevel = mesh.rest[2*bp+1]!;
    // Removing the sleeve renumbers the same back boundary.
    const off = (v:number) => Math.abs(mesh.rest[2*v+1]!-pitchLevel);
    stayPitch = bp ?? stayEdges.flat().reduce((a,b) => off(a)<off(b) ? a : b);
  }
  function projectStay(screen: Project) {
    if (!staySwitch.checked || !stayEdges.length) return;
    const path = stayEdges.map(edge => 'M'+edge.map(v=>screen(v).slice(0,2).join(',')).join('L')).join('');
    const marks = [stayEdges[0]![0]!, stayPitch, stayEdges.at(-1)![0]!, stayEdges.at(-1)!.at(-1)!].map(screen);
    const width = panel.clientWidth, height = panel.clientHeight;
    const right = marks[1]![0] < width-164;
    const column = right ? Math.min(width-66, Math.max(...marks.map(p=>p[0]))+85)
      : Math.max(66, Math.min(...marks.map(p=>p[0]))-85);
    const order = marks[0]![1] < marks[3]![1] ? 1 : -1;
    const mid = Math.min(height-90, Math.max(90, marks[1]![1]));
    let lines='', labels='';
    let previous = mid - order*68;
    marks.forEach(([x,y],i) => {
      const row = i===0 ? mid - order*Math.max(34,order*(mid-y)) :
        i===1 ? mid : previous + order*Math.max(34,order*(y-previous));
      previous = row;
      const text = ['Shoulder','BP · 17','Blade · 27','Underarm · 26'][i];
      lines += `<path d="M${x},${y} L${column},${row}" stroke="#674310" stroke-width="3"/><path d="M${x},${y} L${column},${row}" stroke="#ffcd54" stroke-width="1.5"/>`;
      labels += `<circle cx="${x}" cy="${y}" r="4.3" fill="${i===1?'white':'#ffcd54'}" stroke="#382909" stroke-width="2"/>
        <rect x="${column-52}" y="${row-12}" width="104" height="24" rx="5" fill="#fff9e9"/>
        <text x="${column}" y="${row+4}" fill="#362706" text-anchor="middle" font-weight="650">${text}</text>`;
    });
    const patch = strip.map(poly => 'M'+poly.map(([a,b,t]) => {
      const [x,y]=screen(a), [u,v]=screen(b);
      return [x+(u-x)*t,y+(v-y)*t];
    }).join('L')+'Z').join('');
    stayMap.innerHTML = `<path d="${patch}" fill="#ffcd54" fill-opacity=".55"/>`+lines+`<path d="${path}" stroke="#422e0c" stroke-width="9"/><path d="${path}" stroke="#ffcd54" stroke-width="5"/>`+labels;
  }
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const walk = panel.querySelector<HTMLElement>('.walk')!;
  const svg = walk.querySelector('svg')!;
  const label = (name: string) => {
    const tag = document.createElement('span');
    tag.textContent = name;
    walk.append(tag);
    return tag;
  };
  const shoulder = label('Shoulder');
  const place = (el: HTMLElement, [x,y]: XY) => {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  };
  const split = panel.querySelector<HTMLElement>('.split')!;
  const lower = panel.querySelector<HTMLElement>('.under-total')!;
  let underOriginal: Rates = [], underValue: Rates = [];
  let amount = 0;
  const index = (side: Side, i: number) => side === 'front' ? i : frontCount+backCount-1-i;
  let original: Rates = [], value: Rates = [];
  let ready = false, comparing = false, hidden = new URLSearchParams(location.search).has('profile');
  let last: { mesh: DrapeMesh; project: Project } | undefined;
  let message = 'Sewing the jacket…';
  let active: HTMLButtonElement | undefined;
  const picker = panel.querySelector('select')!;
  const note = panel.querySelector<HTMLElement>('.preset-note')!;
  let presets: CrownPreset[] = [];
  const sewing = panel.querySelector<HTMLButtonElement>('.sewing')!;
  sewing.onclick = () => { if (last) showSewing(panel, last.mesh, bodyOnly.checked); };
  const source = panel.querySelector<HTMLButtonElement>('.presets button.source-link')!;
  const dialog = panel.querySelector('dialog')!;
  source.onclick = () => { dialog.showModal(); dialog.scrollTop = 0; };
  dialog.onclose = () => source.blur();
  let selected = 0;
  function describe(preset: CrownPreset) {
    picker.value = String(presets.indexOf(preset));
    note.textContent = preset.note;
    panel.querySelector<HTMLElement>('.marsh-link')!.hidden = preset !== marshTrial;
    source.hidden = !preset.name.startsWith('Sytner');
  }
  function loadPreset(i: number) {
    const preset = presets[i]!;
    const url = new URL(location.href);
    if (preset === smoothCrown) url.searchParams.set('preset', 'smooth');
    else if (preset === marshTrial) url.searchParams.set('preset', 'marsh');
    else url.searchParams.delete('preset');
    if (url.href !== location.href) history.replaceState(history.state, '', url);
    selected = i;
    describe(preset);
    select();
    value = preset.shares ?? original;
    underValue = underOriginal;
    apply(true);
  }
  picker.onchange = () => {
    loadPreset(Number(picker.value));
    picker.blur();
  };
  const hint = panel.querySelector<HTMLElement>('.transfer')!;
  let partner: { dot: HTMLButtonElement; under: boolean; zone: number } | undefined;
  function select(next?: typeof partner) {
    partner?.dot.classList.remove('selected');
    partner = partner?.dot === next?.dot ? undefined : next;
    partner?.dot.classList.add('selected');
    hint.textContent = partner
      ? 'Drag another ' + (partner.under ? 'purple' : 'crown') + ' dot ↑ to tilt toward it · ↓ away · Esc clears'
      : 'Click a dot, then drag another to tilt ease across that span';
  }
  select();
  function refresh() {
    previous.hidden = previousLabel === undefined || bodyOnly.checked || staySwitch.checked || rollSwitch.checked;
    previous.disabled = !ready || comparing || message !== 'Settled';
    previous.textContent = (comparingRope ? 'Showing ' : 'Hold for ') + previousLabel + ' · B';
    previous.setAttribute('aria-pressed',String(comparingRope));
    sewing.disabled = comparingRope || !ready || comparing || (!bodyOnly.checked && message !== 'Settled');
    bodyOnly.disabled = !bodyOnly.checked && (comparingRope || !ready || comparing || message !== 'Settled');
    staySwitch.disabled = comparingRope || !ready || comparing || !stayEdges.length;
    rollSwitch.disabled = comparingRope || !ready || comparing;
    ropeSlider.disabled = comparingRope || !ready || comparing || bodyOnly.checked;
    panel.classList.toggle('show-roll', showRoll());
    walk.hidden = showRoll() || staySwitch.checked || !ready || hidden || comparingRope || comparing || bodyOnly.checked;
    status.textContent = comparingRope ? 'Previous rope · ' + previousLabel : comparing ? 'Sytner · Balanced trial' : message;
    const front = amount * (comparing ? balancedTrial.shares : value).slice(0,frontCount).reduce((a,b) => a+b,0);
    if (ready) split.textContent = `FP → shoulder ${front.toFixed(2)}″ · shoulder → BP ${(amount-front).toFixed(2)}″`;
    if ((!walk.hidden || showRoll()) && last) project(last.mesh, last.project);
  }
  function apply(preset = false) {
    message = 'Adjusting ease…';
    refresh();
    change({ crown: value === original ? null : value,
      plainShoulder: presets[selected] === marshTrial ? marshTrial.plainShoulder : 0,
      under: underValue === underOriginal ? null : underValue.map((x,i) => x-underOriginal[i]!) }, preset);
  }

  const runs = [false,true].flatMap(under => (['front','back'] as const).map(side => {
    const position = (i:number) => under ? (side === 'back' ? i : 2*underCount-1-i) : index(side,i);
    const current = () => under ? underValue : value;
    const pitch = under ? null : label(side === 'front' ? 'FP' : 'BP');
    const dots = Array.from({length: under ? underCount : side === 'front' ? frontCount : backCount}, (_,i) => {
      const zone = position(i);
      let start: Rates | undefined;
      const dot = document.createElement('button');
      dot.setAttribute('role','slider');
      dot.setAttribute('aria-orientation','vertical');
      dot.setAttribute('aria-label', (under ? 'Undersleeve ' : '') + (side === 'front' ? 'FP' : 'BP') + ' section ' + (i+1));
      dot.className = under ? 'lower' : side;
      walk.append(dot);
      const edit = (fraction: number) => {
        const base = start ?? current();
        if (partner && (partner.under !== under || partner.zone === zone)) return;
        const next = partner ? transferEase(base, partner.zone, zone, fraction, under)
          : under ? moveUnder(base, zone, fraction) : redistribute(base, zone, fraction);
        if (next.every((v,k) => v === current()[k])) return;
        picker.value = 'custom';
        note.textContent = 'Adjusted from ' + presets[selected]!.name + '. Choosing a preset resets both runs.';
        if (under) underValue = next;
        else value = next;
        apply();
      };
      let startY = 0, initial = 0, moved = false;
      const toggle = () => select({dot, under, zone});
      dot.onpointerdown = ev => {
        if (active || ev.button !== 0) return;
        dot.setPointerCapture(ev.pointerId);
        active = dot;
        moved = false;
        startY = ev.clientY;
        start = current();
        initial = start[zone]!;
        dot.classList.add('active');
      };
      dot.onpointermove = ev => {
        if (!dot.hasPointerCapture(ev.pointerId)) return;
        const dy = startY - ev.clientY;
        if (!moved && Math.abs(dy) < 3) return;
        moved = true;
        edit(initial + dy/(ev.shiftKey ? 1500 : 300));
      };
      dot.onpointerup = ev => {
        if (dot.hasPointerCapture(ev.pointerId) && !moved) toggle();
      };
      dot.onlostpointercapture = () => {
        start = undefined;
        active = undefined;
        dot.classList.remove('active');
      };
      dot.onkeydown = ev => {
        if (ev.key === 'Enter' && !ev.repeat) { ev.preventDefault(); toggle(); return; }
        if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.key)) return;
        ev.preventDefault();
        edit(current()[zone]! + (['ArrowUp','ArrowRight'].includes(ev.key) ? 0.01 : -0.01));
      };
      return dot;
    });
    return {side, pitch, dots, under, position, current};
  }));

  const stitchLine = panel.querySelector<SVGSVGElement>('.roll-line')!;
  function project(mesh: DrapeMesh, screen: Project) {
    stayScreen = screen;
    projectStay(screen);
    if (bodyOnly.checked) return;
    last = {mesh, project:screen};
    if (showRoll()) {
      const front = getRun(mesh,'front').pairs;
      const back = getRun(mesh,'back').pairs;
      const xy = [...front,...back.slice(1)].map(([,v]) => screen(v).slice(0,2));
      const line = 'M'+xy.join('L');
      stitchLine.innerHTML = `<path d="${line}" stroke="#321e29" stroke-width="3"/>
        <path d="${line}" stroke="white" stroke-width="1.6" stroke-dasharray="4 5"/>` +
        [0, front.length-1, xy.length-1].map((j,i) => {
          const [x,y] = xy[j]!;
          return `<circle cx="${x}" cy="${y}" r="4" fill="white" stroke="#321e29" stroke-width="2"/>
            <text x="${x}" y="${y!-10}" text-anchor="middle" stroke="#fffdf3" stroke-width="4" paint-order="stroke" fill="#183631" font-weight="700">${['FP','Shoulder','Hindarm'][i]}</text>`;
        }).join('');
    }
    if (walk.hidden) return;
    let paths = '', leaders = '';
    const lowerEdge: XY[] = [];
    const right = screen(getRun(mesh,'front').pairs[0]![0])[0] >
      screen(getRun(mesh,'back').pairs.at(-1)![0])[0];
    const lastUpper = { front:0, back:0 };
    for (const {side, pitch, dots, under, position, current} of runs) {
      const front = side === 'front';
      const lower = under ? lowerWalk(mesh, front) : undefined;
      const ids = lower ? lower.sleeve : getRun(mesh,side).pairs.map(([v]) => v);
      // Trace the same shared pitch vertex used by the bending solver.
      if (lower) {
        const pitch = front ? ids.length-1 : 0;
        ids[pitch] = lower.body[pitch]!;
      }
      if (under === front) ids.reverse();
      const lengths = [0];
      const points = ids.map((v,i) => {
        if (i && lower) {
          const d = lower.walk;
          lengths.push(front ? d.at(-1)! - d[d.length-1-i]! : d[i]!);
        } else if (i) {
          const u = ids[i-1]!;
          lengths.push(lengths[i-1]! + Math.hypot(mesh.rest[2*v]!-mesh.rest[2*u]!,
            mesh.rest[2*v+1]!-mesh.rest[2*u+1]!));
        }
        return screen(v);
      });
      if (under) {
        for (const [x,y] of front ? points : points.slice(0,-1).reverse()) lowerEdge.push([x,y]);
      }
      const at = (t: number): XY => {
        const d = t*lengths.at(-1)!;
        let k = 1;
        while (k < lengths.length-1 && lengths[k]! < d) k++;
        const a = points[k-1]!, b = points[k]!;
        const f = (d-lengths[k-1]!)/(lengths[k]!-lengths[k-1]!);
        return [a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f];
      };
      const [x,y] = at(0);
      if (pitch) place(pitch,[x+(front !== right ? -34 : 34),y]);
      if (front && !under) {
        const [sx,sy] = at(1);
        place(shoulder,[sx,sy-34]);
      }
      const colour = under ? '#52408c' : front ? '#007469' : '#aa4516';
      const toLeft = front !== right;
      const edge = toLeft ? Math.min(...points.map(p => p[0])) : Math.max(...points.map(p => p[0]));
      const column = Math.max(30, Math.min(panel.clientWidth-30, edge + (toLeft ? -70 : 70)));
      const centres = dots.map((_,i) => at((i+0.5)/dots.length));
      const rows = centres.map(p => p[1]);
      // On a nearly horizontal section, fan the labels below the seam
      // instead of crossing the seam with horizontal leaders.
      const below = under && Math.abs(centres.at(-1)![0]-centres[0]![0]) >
        Math.abs(centres.at(-1)![1]-centres[0]![1]);
      const order = rows.map((_,i) => i).sort((a,b) => rows[a]!-rows[b]!);
      // Push labels away from the pitch on both sides of the seam.
      if (under) {
        let previous = Math.max(lastUpper[side], y);
        for (const i of dots.keys()) {
          rows[i] = Math.max(rows[i]!, previous + 29);
          previous = rows[i]!;
        }
      } else {
        let previous = y;
        for (const i of order.reverse()) {
          rows[i] = Math.min(rows[i]!, previous - 29);
          previous = rows[i]!;
        }
        lastUpper[side] = Math.max(...rows);
      }
      dots.forEach((dot,i) => {
        const fraction = current()[position(i)]!;
        const inches = under ? fraction : amount*fraction;
        const text = inches.toFixed(2)+'″';
        const rate = Math.abs(inches)*dots.length/lengths.at(-1)!;
        if (!under) {
          const width = 2 + Math.min(25, rate*54);
          const samples = Array.from({length:9}, (_,j) => at((i+j/8)/dots.length));
          const path = 'M'+samples.join(' L');
          paths += `<path d="${path}" stroke="white" stroke-width="${width+2}"/>
            <path d="${path}" stroke="${colour}" stroke-width="${width}"/>`;
        }
        const [cx,cy] = centres[i]!;
        place(dot,[cx,cy]);
        const row = below ? Math.max(...points.map(p => p[1]))+58 : rows[i]!;
        const labelX = below ? cx : column;
        dot.style.setProperty('--dx', (labelX-cx)+'px');
        dot.style.setProperty('--dy', (row-cy)+'px');
        leaders += `<path d="M${cx},${cy} L${labelX},${row}" stroke="${colour}" stroke-width="1.5"/>`;
        dot.style.setProperty('--size', Math.min(28,12+rate*32)+'px');
        dot.dataset.amount = text;
        dot.setAttribute('aria-valuemin',under ? '-28' : '0');
        dot.setAttribute('aria-valuemax',under ? '48' : '100');
        dot.setAttribute('aria-valuenow', (100*fraction).toFixed(1));
        dot.setAttribute('aria-valuetext', inches < 0 ? Math.abs(inches).toFixed(2)+'″ short' : text+' ease');
      });
    }
    // One continuous sleeve edge through the side join. Keep the line
    // weight fixed here, with signed amounts on the individual handles.
    let line = 'M'+lowerEdge[0];
    for (let i=1; i<lowerEdge.length-1; i++) {
      const [x,y] = lowerEdge[i]!, [u,v] = lowerEdge[i+1]!;
      line += ` Q${x},${y} ${(x+u)/2},${(y+v)/2}`;
    }
    line += ' L'+lowerEdge.at(-1);
    svg.innerHTML = leaders + paths + `<path d="${line}" stroke="white" stroke-width="6"/>
      <path d="${line}" stroke="#52408c" stroke-width="4"/>`;
  }

  function getRun(mesh: DrapeMesh, side: Side) {
    return crownRuns(mesh.seams).find(r => r.a === (side === 'front' ? 'forepart' : 'back'))!;
  }
  function showOriginal(on: boolean) {
    if (comparing === on) return;
    comparing = on;
    picker.disabled = on || !ready;
    refresh();
    compare(on);
  }
  window.addEventListener('keydown', ev => {
    if (comparingRope) return;
    if (ev.code === 'KeyB' && !ev.repeat && !ev.metaKey && !ev.ctrlKey && !ev.altKey && !panel.querySelector('dialog[open]') && ev.target !== picker) previewPrevious(true);
    if (ev.target === ropeSlider || staySwitch.checked || ev.target === staySwitch || panel.querySelector('dialog[open]') || bodyOnly.checked || (ev.target === bodyOnly && ev.code === 'Space') || ev.target === source || ev.target === sewing || ev.target === picker || !ready || ev.metaKey || ev.ctrlKey || ev.altKey || active) return;
    if (ev.code === 'Space') { ev.preventDefault(); showOriginal(true); }
    if (ev.repeat || comparing) return;
    if (ev.code === 'Escape') select();
    if (ev.code === 'KeyH') {
      hidden = !hidden;
      const url = new URL(location.href);
      if (hidden) url.searchParams.set('profile','');
      else url.searchParams.delete('profile');
      history.replaceState(history.state,'',url);
      refresh();
    }
    if (ev.code === 'KeyL') reverseLight();
    if (ev.code === 'KeyR') loadPreset(presets.indexOf(balancedTrial));
  });
  window.addEventListener('keyup', ev => { if (ev.code === 'Space') showOriginal(false);
    if (['KeyB','Space','Enter'].includes(ev.code)) previewPrevious(false); });
  window.addEventListener('blur', () => { showOriginal(false); previewPrevious(false); });
  refresh();
  return {
    setStay,
    get comparingRope() { return comparingRope; },
    setPrevious(label?: string) { previousLabel = label; refresh(); },
    get bodiceOnly() { return bodyOnly.checked; },
    setRope(amount: number, label: string, settling = true) {
      panel.classList.toggle('no-roll', !amount);
      if (!amount) rollSwitch.checked = false;
      const diagram = panel.querySelector<SVGSVGElement>('.roll-note svg')!;
      const x = 45 + 112*amount;
      diagram.setAttribute('aria-label', 'Folded domette with ' + label + ' caught at the crown');
      diagram.querySelector('.bite')!.textContent = label+' bite';
      diagram.querySelector('.seam')!.setAttribute('d', 'M'+x+' 20 V63');
      diagram.querySelector('.measure')!.setAttribute('d', 'M45 16 H'+x+' M45 13 V19 M'+x+' 13 V19');
      diagram.querySelector('.stitch')!.setAttribute('x', String(x));
      if (settling) message = 'Settling…';
      refresh();
    },
    get showRoll() { return showRoll(); },
    setBaseline(mesh: DrapeMesh) { original = initialShares(mesh); },
    ready(mesh: DrapeMesh) {
      ready = true;
      amount = crownAmount(mesh);
      panel.querySelector('h1')!.textContent = 'Crown ease · ' + amount.toFixed(2) + '″';
      value = balancedTrial.shares;
      presets = crownPresets(mesh);
      presets.forEach((preset,i) => picker.add(new Option(preset.name,String(i))));
      const custom = new Option('Custom fit','custom');
      custom.disabled = true;
      picker.add(custom);
      picker.disabled = false;
      selected = presets.indexOf(balancedTrial);
      describe(balancedTrial);
      underOriginal = underValue = underAmounts(mesh);
      lower.textContent = 'Undersleeve · ' + underValue.reduce((a,b) => a+b,0).toFixed(2) + '″ net · − means short';
      refresh();
      // Keep the settled balanced pose available for Space before fitting.
      const requested = new URLSearchParams(location.search).get('preset');
      if (requested === 'smooth' || requested === 'marsh') {
        loadPreset(presets.indexOf(requested === 'marsh' ? marshTrial : smoothCrown));
      }
    },
    project,
    status(text: string) { message = text; refresh(); },
  };
}
