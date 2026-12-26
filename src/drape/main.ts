/// <reference types="vite/client" />
import { enablePatternSearch } from '../ui/patternSearch';
import { isRafGreatcoat } from '../draft/cpg/uniforms/backPleat';
import { sleeveCurveFit } from './sleeveCurveFit';
import type { Path as SleeveCurvePath } from '../geom/types';
/**
 * The Drape page: a draft sewn up and hung on a form under its own weight, and the
 * figures a tailor checks it by — each seam measured on the form against the pattern, the band,
 * the hem, stitches left open, cloth inside the form.
 *
 * A checking instrument like the others: the guesses it rests on (the form's shape, the
 * band, the buttons, the creases) are listed beside the figures.
 */

import './mobile.css';
import './viewerTools.css';
import { draftHud } from './draftHud';
import { REFERENCE_OZ, thicknessInches } from './clothThickness';
import { CANVAS_BENDING, seamBending, shoulderSupport } from './seamBending';
import { customFigure, draftFigure, dressFigure, figureTitle, formFromSettings, mtocStandard, type FigureInput } from './customFigure';
import { shoulderMeasures, type ShoulderMeasure } from './shoulderMeasures';
import { figurePanel } from './figurePanel';
import { hasAlteration, type WaistcoatFit } from '../draft/muller/waistcoatAlteration';
import { waistcoatFit } from './waistcoatFit';
import { waistcoatPanel } from './waistcoatPanel';
import { blockPeakCollar, collarPattern, fitCollar } from './automaticCollar';
import { trimBlank, pressBlank, rollChords } from './universalCollar';
import { undercollarGrain, undercollarRoll, softenStand, easeLoungeCollar } from './undercollar';
import { poseKey, loadPose, savePose } from './poseCache';
import { startViewer } from './startup';
import { greatcoatBackDetails } from './greatcoatBackDetails';
import { cutFlaps } from './flaps';
import { frogging } from './frogging';
import { ironEdges } from './ironwork';
import { uniformTexture } from './patrolCuffs';
import { flyStitching } from './buttonFly';
import { pocketTexture } from './pockets';
import { draftPrint } from './draftPrint';
import { FABRICS, feltUndercollar, liningBack } from './fabrics';
import { quickLookButton, type SnapshotLayer } from './quickLook';
import { fittingRoom } from './fittingRoom';
import { BUTTONS, buttonFabric, defaultButtons, frontButtons, type ButtonChoice } from './buttons';
import { bracePairs, fitBraces, shirtUnderBraces, type Braces } from './braces';
import { braceSurface } from './braceSurface';
import { plainFrontPress, trouserMaking } from './trouserMaking';
import { turnUpPlies, withTurnUps } from './turnUp';
import { bandTargets, garterTargets, seatTuck, tuckTargets } from './tuck';
import { insideCoatSleeves, shirtUnderJacket, trousersUnderJacket } from './underJacket';
import { threadSleeves, type Shell } from './layers';
import { draftInHash, pageNav, refreshPageNav, setDraftInHash } from '../pages';
import { readWheel } from '../view/viewport';
import { CM_PER_IN, formatInches, formatLength } from '../units';
import type { SeamFigure } from '../draft/figures';
import type { PleatLay } from '../draft/sewingPlan';
import { crotchTape, formLandmarks, formForHim, scaleGirth, type Form } from './body';
import { CANVAS_MM, CANVASES, canvasWeight, canvasBending, type CanvasSettings } from './lapelRoll';
import { capeButtonLine, collarSet, loungeStandStrips, garterHeight, shapeCollar, sleevePress, liftShirtCollar, dress, useLocalLap, jacketLayers, IN, neckPoints, torsoSupport, turnFolds } from './dress';
import type { Vent } from './vents';
import type { DrapeGarment, Landmarks } from './garments';
import { viewerData } from './viewerData';
import { isReviewed, loadReviews, reviewControl } from './review';
import { buildMesh, cropMesh, fittingParts, fittingStage, type DrapeMesh, type MeshSeam } from './mesh';
import { waistcoatPlan } from '../draft/muller/waistcoatInsert';
import { transferWaistcoatPose } from './waistcoatRemesh';
import { cutFacings, cutTopcollar, shawlFacing, withFacing, type Facing } from './facing';
import { clothLayout, insideOut, outseamDistance } from './onTheCloth';
import { measureTool } from './measureTool';
import { createGlView, onScreen, pleatLighting, rgb, splitPresses, type Camera, type Fabric, type Surface } from './glView';
import { NEWTON_SCHEDULE, TORSO_SCHEDULE, newtonInWorker, type Hand, type WorkerDrape } from './newton';
import { precomputedForm, preloadForm } from './precomputedForm';
import { sampleForm } from './formGeometry';
import { sportsBelt } from './sportsBelt';
import { hemLayers, bandEdges, dressOverlap, plusFourHardware, shootingSocks } from './shootingKit';
import { skiStirrups } from './skiStirrups';
import { shoeFinishes, type ShoeFinish, withShoes } from './shoes';
import { preloadCut, staticCut } from './staticCut';
import { garmentMesh, restoreGarments } from './garmentCache';
import { backWedge } from './backWedge';
import { nearestStitch, releaseRange, separatePieces, unpick, type Stitch } from './unpick';
import { cutCloth, traceCut, type ClothPose } from './clothCut';
import { moveGrip, pinchGrip, gripStep, gripPreview, strokePull } from './clothGrip';
import { markFit } from './fitMarks';
import { RopeFits } from './ropeFits';
import { fittingMesh } from './crownEase';
import { domette, marshHead } from './marsh';
import { balancedTrial, marshTrial } from './crownPresets';
import { crownPanel } from './crownPanel';
import type { CrownRequest } from './crownWorker';
import { coatArmhole, isCoatFront } from './coatSleeves';
import { bandCoverage, backNeckStay, backScyeStay, canvasLayers, canvasStack, collarCanvas, collarFallStrips, canvasView, hemBands, hemHeights, interliningColours, shoulderPads, shoulderContact, sleeveContact, sleeveHeadRoll, sleeveHeadShape, shapeLoungeChest } from './interlining';
import type { Cloth } from './solver';
import { isCollarCentre, unmirrored } from '../draft/sewingPlan';

const COLOURS = ['#5b7fa6', '#a6735b', '#7fa65b', '#a65b8c', '#8c8c5b', '#5ba6a0'];

/**
 * A pinned band, N/m per band vertex. The solver's friction creeps, so a band on the form
 * slides down the hips under the trousers' weight however snug; a tailor pins it to the stand.
 * At the end of sewing every band vertex is pinned where it is, moved up or down so the band
 * seam is at the form's waist, the natural waist, or where the draft puts it (`bandSeamBelowWaist`).
 */
const BAND_PIN = 300;
/**
 * How hard a torso garment's neck points are held (`neckPoints`) under Newton, as `BAND_PIN`.
 * Held as hard as a stitch, the stitches would drag them 2 cm back while the panels are sewn.
 */
const NECK_PIN = 300;
/**
 * Canvas adds bending stiffness from the start and shares the cloth's stretch.
 * Estimated multipliers for the main canvas and the extra chest piece.
 */
const CHEST_PIECE = 2.5;
/** Estimated bending of the collar assembly at reference thickness.
 * The lapel uses the front canvas and a second ply of shell cloth. */
const COLLAR_BENDING = 60;

/** A cloth's weight as the trade states it, ounces per running yard at 58in wide, per kg/m². */
const OZ_PER_YARD = (36 * 58 * (CM_PER_IN / 100) ** 2) / 0.028349523125;
/**
 * Stitch spring, N/m: how hard the solver holds a sewn seam shut. The Müller waistcoat, centre
 * back top: 149.8cm at 4000 and 149.9 at 20000, the seams 5mm and 3mm open.
 */
const STITCH = 20000;

/** Seconds per step. At 1/600 the drape test (`cusick.html`) no longer moves with the step on this mesh. */
const TIMESTEP = 1 / 600;

interface Controls extends CanvasSettings {
  /** Oz per yard, `OZ_PER_YARD`. */
  weight: number;
  shear: number;
  bulk: number;
  threads: number;
  bend: number;
  pressed: boolean;
  creaseStiffness: number;
  band: number;
  canvas: number;
  neckStay: number;
  scyeStay: number;
  scyeDraw: number;
  rope: number;
  backSeam: number;
  collarBending: number;
  interfacing: number;
}

const ropeQuery = new URLSearchParams(location.search);
const requestedRope = ropeQuery.get('sleevehead') === 'off' ? 0 : Number(ropeQuery.get('rope') ?? domette.bite);
const controls: Controls = {
  rope: Number.isFinite(requestedRope) ? Math.max(0, Math.min(6, Math.round(requestedRope*16)))/16 : domette.bite,
  // 0.3 kg/m², the drape test's (`cusick.html`).
  weight: REFERENCE_OZ,
  // A worsted on the drape test (`cusick.html`): shear soft, as a weave trellises.
  // Drape coefficient 38% at ⅜in and ¼in mesh, inside worsted's 30–40%; 46% at ½in and 47% at
  // ¾in, where the mesh is too coarse for the folds.
  shear: 30,
  bulk: 6000,
  // A guess: worsted's low-load modulus along warp and weft is thousands of N/m.
  threads: 2000,
  bend: 0.000002,
  pressed: true,
  creaseStiffness: 200,
  band: 10,
  canvas: CANVAS_BENDING,
  neckStay: 0.625,
  scyeStay: 0.625,
  scyeDraw: 0.25,
  backSeam: 0,
  collarBending: COLLAR_BENDING,
  canvasMM: CANVAS_MM,
  chestMM: CANVASES.chestMM.mm,
  collarMM: CANVASES.collarMM.mm,
  interfacing: 120, // Estimated fused poplin, relative to a single ply.
};

// Material defaults for the two cuts. Keep the user's adjustments when
// moving back and forth between shirt and tailoring in an outfit.
const tailoring = { weight: controls.weight, bend: controls.bend };
const shirting = { weight: 0.125 * OZ_PER_YARD, bend: 0.0000007 };
let activeMaterial = tailoring;
const materialSliders: (() => void)[] = [];

function toolIcon(path: string) {
  return `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}

const clothTools = [
  ['orbit', 'Orbit', 'O', 'M8 7a6 9 0 1 1 0 10 M18 7c3 1 4 3 4 5 0 3-5 5-10 5S2 15 2 12c0-2 2-4 6-5 M5 5l3 2-2 3'],
  ['drag', 'Drag', 'D', 'M6 12V9.5a1.7 1.7 0 0 1 3.4 0V11 8.5a1.7 1.7 0 0 1 3.4 0V11 8.8a1.7 1.7 0 0 1 3.4 0V11 10a1.7 1.7 0 0 1 3.4 0v4a7 7 0 0 1-7 7h-1.6a6 6 0 0 1-5-2.7l-1.7-2.6a2 2 0 0 1 .5-2.8L6 12v2.5'],
  ['smooth', 'Smooth', 'S', 'M7 13V5a1.7 1.7 0 0 1 3.4 0v6-8a1.7 1.7 0 0 1 3.4 0v8-6.5a1.7 1.7 0 0 1 3.4 0V12 8a1.7 1.7 0 0 1 3.4 0v6a8 8 0 0 1-8 8c-3.5 0-5.3-1.7-7-4l-3.3-5.5a1.8 1.8 0 0 1 2.9-2.1L7 13Z'],
  ['pinch', 'Pinch', 'P', 'M2 8h6l-3-3 M8 8l-3 3 M22 8h-6l3-3 M16 8l3 3 M2 19h5c4 0 2-12 5-12s1 12 5 12h5'],
  ['pin', 'Pin', 'I', 'M14 3l7 7 M15 4l-6 5-4 1 9 9 1-4 5-6 M9.5 14.5 3 21'],
  ['cut', 'Cut', 'C', 'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M8 8l13 12 M8 16 21 4'],
  ['unpick', 'Unpick', 'U', 'M3 18l7-7 3 3-7 7z M12 12l3-3 M13 4l2 5 6-6 M3 6h3 M8 6h2 M18 15h3'],
] as const;

const root = document.getElementById('drape')!;
root.innerHTML = `
  <div class="drape-side" id="drape-settings">
    <div id="nav"></div>
    <details id="figure-editor"></details>
    <section id="outfit">
      <div class="outfit-heading"><strong>Garments</strong><span>Inside → outside</span></div>
      <label><input type="checkbox" id="unreviewed-only"> Unreviewed patterns only <span id="unreviewed-count"></span></label>
      <button type="button" id="copy-cpg"></button>
      <small id="copy-cpg-status" role="status"></small>
      <textarea id="cpg-list" aria-label="Unreviewed CPG drafts" rows="6" readonly hidden></textarea>
      <div id="layers"><select id="draft"></select><select id="fabric"></select></div>
      <label class="shoe-row">Shoes <select id="shoes"></select></label>
      <div id="fit-stage-row" hidden>
        <label>Fitting stage <select id="fit-stage" autocomplete="off">
          <option value="">Complete garment</option>
          <option value="without-collar">Without collar</option>
          <option value="without-sleeves">Without sleeves</option>
          <option value="bodice">Without collar or sleeves</option>
        </select></label>
      </div>
      <div id="fit-length-row" hidden>
        <label>Fitting length <select id="fit-length" autocomplete="off">
          <option value="">Full length</option>
          <option value="14">14″ · Upper body</option>
          <option value="18">18″ · Below waist</option>
          <option value="22">22″ · Upper hip</option>
        </select></label>
        <label title="Sytner, Diagram 45. Lower the back neck, tapering to zero at the shoulder ends.">Back neck wedge <select id="back-wedge" autocomplete="off">
          <option value="0">None · original</option>
          <option value="0.25">¼″ · Diagram 45</option>
          <option value="0.5">½″ · Diagram 45</option>
        </select></label>
        <div id="pitch-row"><label>Back sleeve pitch <select id="back-pitch" autocomplete="off">
          <option value="">B · Standard</option>
          <option value="E">E · ¾″ lower</option>
        </select></label>
        <label title="Adjust the sleeve crown while keeping the front and back pitch ends fixed">Sleeve crown <select id="front-crown" autocomplete="off">
          <option value="0">Original</option>
          <option value="-0.125">Take out ⅛″</option>
          <option value="0.125">Add ⅛″</option>
          <option value="local-quarter">Add ¼″ · earlier cut</option>
          <option value="lower-quarter">Lower crown ¼″ · trial</option>
          <option value="0.25">Add ¼″ · rounded</option>
          <option value="0.375">Add ⅜″ · rounded</option>
        </select></label>
        <label title="Build then taper adjusts both halves of the crown. All trials keep the pitch and shoulder matches.">Front crown ease <select id="front-ease" autocomplete="off"><option value="">Original distribution</option><option value="toward-shoulder">More toward shoulder · trial</option><option value="fine-shoulder">Fine crown · shoulder bias</option><option value="fine-taper">Fine crown · build then taper</option></select></label>
        <label title="Keep the shoulder match fixed and place 65% of the rear ease in the half nearest B">Back crown ease <select id="back-ease" autocomplete="off">
          <option value="">Even</option>
          <option value="B" selected>More toward B</option>
        </select></label>
      </div>
        <div id="fit-length-note" hidden></div>
      </div>
      <div id="outfit-note" hidden>Run dresses the figure in order. Tucked shirts settle again after the trousers. Compare figures is available with one garment.</div>
      <div class="drape-buttons"><button id="run">Run</button> <button id="reset">Reset</button> <button id="mark-fit" title="Circle fitting issues on a snapshot">Mark fit</button></div>
      <div id="fit-quality" role="status"></div>
      <div id="waistcoat-fit" hidden></div>
    </section>
    <div id="fabric-note"></div>
    <label><input type="checkbox" id="fitting-room" autocomplete="off"> Fitting room backdrop</label>
    <label><input type="checkbox" id="compare"> Compare figures</label>
    <div id="girth-row" hidden><label>Second figure girths <input id="girth" type="range" min="90" max="110" value="103"><output>103%</output></label>
      Same garment and height</div>
    <label><input type="checkbox" id="quick"> Quick preview</label>
    <div id="quick-note" hidden>Coarser panels. Turn off to check fit.</div>
    <label id="pleat-row">Pleats <select id="pleats"><option value="forward">forward, the fold facing the fly</option><option value="reverse">reverse, the fold facing the side seam</option></select></label>
    <div id="structure" hidden>
      <label><input type="checkbox" id="structure-only" autocomplete="off"> <span id="structure-label">Canvas and shoulder pads only</span></label>
      <div id="structure-key" hidden>
        <span style="--swatch:${interliningColours.canvas}">Canvas</span>
        <span style="--swatch:${interliningColours.chest}">Chest piece</span>
        <span id="collar-canvas-key" hidden style="--swatch:${interliningColours.collar}">Collar canvas</span>
        <span style="--swatch:${interliningColours.pads}">Pads</span>
        <span id="scye-key" hidden style="--swatch:${interliningColours.scye}">Back scye stays</span>
        <span id="neck-key" hidden style="--swatch:${interliningColours.neck}">Back neck stay</span>
        <span id="trouser-key" hidden style="--swatch:${interliningColours.linen}">Fork, fly, pocket stays and bags</span>
        <span id="tail-key" hidden style="--swatch:${interliningColours.linen}">Skirt and back waist stays</span>
        <span id="hem-key" hidden style="--swatch:${interliningColours.hem}">Hems and vents</span>
        <span id="roll-key" hidden style="--swatch:${interliningColours.roll}">Sleeve heads</span>
      </div>
    </div>
    <fieldset id="show"></fieldset>
    <div id="sliders"></div>
    <div class="drape-buttons">
      <label class="drape-ruler"><input type="checkbox" id="landmarks"> Landmarks and tapes</label></div>
    <pre id="readout">loading…</pre>
    <details open><summary>Guesses</summary><ul id="guesses"></ul></details>
  </div>
  <div id="stage"><div id="figure-name" hidden></div><canvas id="view"></canvas><svg id="ruler-line"></svg>
    <details id="draft-hud" hidden><summary>Drafts</summary><section></section></details>
    <div id="viewer-tools" role="group" aria-label="Viewer controls">
      <div class="tool-strip">
        <div id="cloth-tools" role="group" aria-label="Cloth tools">
          ${clothTools.map(([id, label, key, path]) => `<button data-tool="${id}" aria-pressed="${id === 'orbit'}"
            aria-label="${label}" aria-keyshortcuts="${key}" title="${label} (${key})">${toolIcon(path)}</button>`).join('')}
        </div>
        <label title="Measure along the surface"><input type="checkbox" id="ruler" aria-label="Measure along the surface" autocomplete="off">
          ${toolIcon('M2 16 16 2l6 6-14 14z M6 12l3 3 M9 9l2 2 M12 6l3 3')}
        </label>
      </div>
      <div class="cloth-tools" id="cut-tools" hidden>
        <button id="separate-pieces" hidden title="Release all seams between these pieces" aria-label="Separate pieces">${toolIcon('M12 2v3m0 4v6m0 4v3 M2 12h7 M6 8l-4 4 4 4 M22 12h-7 M18 8l4 4-4 4')}</button>
        <button id="cut-undo" disabled>${toolIcon('M9 5 3 11l6 6 M3 11h11q7 0 7 8')}</button>
        <span id="cut-count"></span>
      </div>
      <div class="cloth-tools" id="pin-tools" hidden>
        <button id="cloth-release" title="Release pins" aria-label="Release pins" disabled>${toolIcon('M14 3l7 7 M15 4l-3 3 M20 9l-3 3 M6 10l-2 1 9 9 1-2 M9 15l-6 6 M3 3l18 18')}</button>
        <label title="Place pins together"><input type="checkbox" id="pin-batch" aria-label="Place pins together" autocomplete="off">${toolIcon('M2 9l10-6 10 6-10 6z M2 14l10 6 10-6')}</label>
        <button id="pin-apply" title="Apply pins" aria-label="Apply pins" disabled>${toolIcon('M4 12l6 6L21 6')}</button>
        <button id="pin-undo" title="Undo last pin" aria-label="Undo last pin" disabled>${toolIcon('M9 5 3 11l6 6 M3 11h11q7 0 7 8')}</button>
        <span id="pin-count"></span>
      </div>
      <div id="cloth-hint" role="status"></div>
      <div class="cloth-tools" id="measure-tools" hidden>
        <button id="tape-snap" aria-pressed="true" title="Snap to landmarks and draft points (Alt bypasses)" aria-label="Snap to landmarks">
          ${toolIcon('M4 4v9a8 8 0 0 0 16 0V4h-5v9a3 3 0 0 1-6 0V4z M4 8h5 M15 8h5')}</button>
        <button id="tape-undo" title="Remove last point" aria-label="Remove last point">${toolIcon('M9 5 3 11l6 6 M3 11h11q7 0 7 8')}</button>
        <button id="tape-finish" title="Finish tape" aria-label="Finish tape">${toolIcon('M4 12l6 6L21 6')}</button>
      </div>
      <pre id="ruler-readout"></pre>
    </div>
  </div>
  <div id="drape-tools">
    <div id="drape-caption"><strong></strong><span></span></div>
    <button id="controls-toggle" aria-controls="drape-settings" aria-expanded="false">Controls</button>
    <button id="mobile-run">Run</button>
    <button id="quick-look" title="Export the original figure’s visible layers in solid colours">USDZ</button>
  </div>`;
declare const __DRAPE_STANDALONE__: boolean | undefined;
const standalone = typeof __DRAPE_STANDALONE__ !== 'undefined' && __DRAPE_STANDALONE__;
if (standalone) document.getElementById('nav')!.innerHTML =
  '<nav class="page-nav"><strong>Tailor Toy</strong><a href="./diary/">Development diary ↗</a></nav>';
else document.getElementById('nav')!.replaceChildren(pageNav('/drape.html'));
const updateDraftHud = draftHud(document.querySelector<HTMLDetailsElement>('#draft-hud')!, standalone);
const canvas = document.getElementById('view') as HTMLCanvasElement;
const readout = document.getElementById('readout')!;
const buttonFrontRow = document.createElement('label');
buttonFrontRow.id = 'button-front-row';
const collarRow = document.createElement('label');
collarRow.id = 'collar-row';
collarRow.hidden = true;
const collarUp = Object.assign(document.createElement('input'), { id: 'collar-up', type: 'checkbox' });
const collarHint = document.createElement('small');
collarRow.append(collarUp, 'Collar and lapels up', collarHint);
buttonFrontRow.hidden = true;
const buttonFront = Object.assign(document.createElement('input'), { id: 'button-front', type: 'checkbox', checked: true, disabled: true });
const buttonHint = document.createElement('small');
const buttonHelp = 'In Orbit, click a button or buttonhole to toggle it.';
const buttonLabel = document.createTextNode('Button front');
buttonFrontRow.append(buttonFront, buttonLabel, buttonHint);
const runButton = document.getElementById('run') as HTMLButtonElement;

const mobileRun = document.getElementById('mobile-run')!;
mobileRun.onclick = () => runButton.click();
const toggle = document.getElementById('controls-toggle')!;
toggle.onclick = () => {
  const open = root.classList.toggle('controls-open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Done' : 'Controls';
};

const DRAPE_KEYS = Object.keys(viewerData);

const drapeName = (key: string) => viewerData[key]!.name;
const defaultVent = (key: string) => viewerData[key]!.vent;
const select = document.getElementById('draft') as HTMLSelectElement;
const unreviewedOnly = document.getElementById('unreviewed-only') as HTMLInputElement;
const unreviewedCount = document.getElementById('unreviewed-count')!;
// Keep the book and pattern order from the Drafts page.
const patternKeys = [...DRAPE_KEYS].sort((a, b) => viewerData[a]!.order - viewerData[b]!.order);
const copyCpg = document.getElementById('copy-cpg') as HTMLButtonElement;
const copyStatus = document.getElementById('copy-cpg-status')!;
const cpgList = document.getElementById('cpg-list') as HTMLTextAreaElement;
const cpgKeys = patternKeys.filter(k => /^cpg\d*-/.test(viewerData[k]!.draft))
  .sort((a, b) => viewerData[a]!.book.localeCompare(viewerData[b]!.book));
copyCpg.onclick = async () => {
  const keys = cpgKeys.filter(k => !isReviewed(k));
  const lines = keys.map(k => `- ${drapeName(k)} (${k})`);
  const report = [`Unreviewed CPG drafts (${keys.length})`, ...lines].join('\n');
  try {
    await navigator.clipboard.writeText(report);
    cpgList.hidden = true;
    copyStatus.textContent = 'Copied';
  } catch {
    copyStatus.textContent = 'Copy the selected text below.';
    cpgList.value = report;
    cpgList.hidden = false;
    cpgList.select();
  }
};
function fillPatterns(menu: HTMLSelectElement, current: string) {
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const k of patternKeys) {
    const done = isReviewed(k);
    // Keep the current garment visible even when it has just been reviewed.
    if (unreviewedOnly.checked && done && k !== current) continue;
    const book = viewerData[k]!.book;
    if (!groups.has(book)) groups.set(book, Object.assign(document.createElement('optgroup'), { label: book }));
    groups.get(book)!.append(new Option(drapeName(k) + (done ? ' · Reviewed' : ' · Draft'), k));
  }
  menu.replaceChildren(...groups.values());
  if (menu === add) menu.prepend(new Option(groups.size ? '+ Add outer layer…' : 'No unreviewed patterns', ''));
  menu.value = current;
}

function refreshPatterns() {
  const remaining = cpgKeys.filter(k => !isReviewed(k)).length;
  copyCpg.textContent = `Copy unreviewed CPG drafts (${remaining})`;
  copyCpg.disabled = remaining === 0;
  copyStatus.textContent = '';
  cpgList.hidden = true;
  unreviewedCount.textContent = '(' + patternKeys.filter(k => !isReviewed(k)).length + ')';
  for (const menu of list.querySelectorAll<HTMLSelectElement>('select.pattern')) fillPatterns(menu, menu.value);
  fillPatterns(add, add.value);
}
// Prefer an exact garment link, then match the Viewer's base pattern
// (the Müller jackets have separate keys for their sleeved versions).
const byDraft = new Map(DRAPE_KEYS.map(k => [viewerData[k]!.draft, k]));
const requested = draftInHash(location.hash, [...DRAPE_KEYS, ...byDraft.keys()], '');
let key = DRAPE_KEYS.includes(requested) ? requested : byDraft.get(requested) ?? DRAPE_KEYS[0]!;
select.className = 'pattern';
select.onchange = () => changeDraft(worn.length, select.value);

const pleatSelect = document.getElementById('pleats') as HTMLSelectElement;
pleatSelect.onchange = () => {
  const value = pleatSelect.value;
  void changePattern(loadDrafting, () => {
    outfit[worn.length]!.pleats = value;
    reset();
  });
};

const chesterfield = 'cpg-db-chesterfield';
const huntCoat = (key: string) => key === 'cpg-hunt-tail-coat' || key === 'cpg-hunt-frock-coat';
const dinnerSuit = (key: string) => key === 'cpg-dress-coat' || key === 'cpg-corpulent-dress-coat' || key === 'cpg-sb-dinner-jacket' || key === 'cpg-db-tuxedo' || key === 'cpg-db-roll-collar-tuxedo';
const blazerKey = 'mtoc-single-breasted-blazer';
const adjustableShoulder = (key: string) => ['cpg18-sb-jacket', 'cpg-sb-jacket', 'cpg-jacket-sleeve'].includes(key);
const plusFours = (key: string) => key.endsWith('-plus-fours-trousers');
function fabricPreference(draft: string) {
  if (draft === 'szaboszaklap-magyaros-zako') return { storage: 'drape.magyarosFabric', initial: 'navy' };
  if (draft === 'cpg-morning-coat' || draft === 'cpg-corpulent-morning-coat') return { storage: 'drape.morningFabric', initial: 'flannel' };
  if (draft === 'cpg-clerical-frock-coat') return { storage: 'drape.clericalFabric', initial: 'blackWool' };
  if (draft === 'cpg-hunt-frock-coat') return { storage: 'drape.huntFrockFabric', initial: 'scarletWool' };
  if (draft === 'cpg-hunt-tail-coat') return { storage: 'drape.huntFabric', initial: 'scarlet' };
  if (dinnerSuit(draft)) return { storage: 'drape.dinnerFabric', initial: 'dinner' };
  if (draft === chesterfield) return { storage: 'drape.chesterfieldFabric', initial: 'camel' };
  if (draft === 'cpg-army-greatcoat') return { storage: 'drape.armyCoatFabric', initial: 'khaki' };
  if (draft === 'cpg-army-no1-jacket') return { storage: 'drape.armyNo1Fabric', initial: 'navy' };
  if (draft === 'cpg-naval-reefer-jacket') return { storage: 'drape.navalReeferFabric', initial: 'navy' };
  if (draft === 'cpg-naval-greatcoat') return { storage: 'drape.navalCoatFabric', initial: 'navy' };
  if (draft === 'cpg-raf-service-jacket') return { storage: 'drape.rafServiceFabric', initial: 'rafBlue' };
  if (isRafGreatcoat(draft)) return { storage: 'drape.rafCoatFabric', initial: 'rafBlue' };
  if (plusFours(draft)) return { storage: 'drape.plusFourFabric', initial: 'tweed' };
  if (draft === blazerKey) return { storage: 'drape.blazerFabric', initial: 'boating' };
  return undefined;
}
function preferredFabric(draft: string, fallback: string) {
  const pref = fabricPreference(draft);
  const choice = pref ? localStorage.getItem(pref.storage) ?? pref.initial : fallback;
  // Older saved outfits used two names for the same solid grey.
  return choice === 'worsted' ? 'flannel' : choice;
}
const fabricSelect = document.getElementById('fabric') as HTMLSelectElement;
for (const [k, { name }] of Object.entries(FABRICS)) fabricSelect.add(new Option(name, k));
fabricSelect.value = new URLSearchParams(location.search).has('sleeve-compare') ? 'draft' : key === 'muller-basic-shirt' ? 'poplin' : preferredFabric(key, localStorage.getItem('drape.fabric') ?? 'flannel');
if (fabricSelect.value === '') fabricSelect.value = 'flannel';
fabricSelect.onchange = () => {
  outfit[worn.length]!.fabric = fabricSelect.value;
  renderLayers();
  localStorage.setItem(fabricPreference(outfit[worn.length]!.key)?.storage ?? 'drape.fabric', fabricSelect.value);
  peer?.display(displayState());
  draw();
};

interface Layer {
  key: string;
  // Keep the pattern available even if its mesh leaves the six-cut cache.
  pattern?: Omit<DrapeGarment, 'form'> | undefined;
  shoulder?: number;
  weight?: number;
  fabric: string;
  buttons: ButtonChoice;
  buttoned?: string;
  collarUp?: boolean;
  visible: boolean;
  pleats: string;
  vent?: Vent;
  hidden: Set<string>;
  expanded?: boolean;
}

// Resets and solver transitions are synchronous. Resolve a missing or
// nonstandard pattern before committing the corresponding UI change.
let draftLive: typeof import('./garments').drapeGarment | undefined;
async function loadDrafting() {
  draftLive ??= (await import('./garments')).drapeGarment;
}

async function preparePattern(key: string) {
  const pattern = (await preloadCut(key))?.pattern;
  if (!pattern) await loadDrafting();
  return pattern;
}

async function changePattern<T>(prepare: () => Promise<T>, commit: (result: T) => void, pause = true) {
  if (pause && (running || peerRunning)) runButton.click();
  root.inert = true;
  let result: T;
  try {
    result = await prepare();
  } catch (error) {
    console.error(error);
    add.value = '';
    renderLayers();
    pleatSelect.value = outfit[worn.length]!.pleats;
    readout.textContent = 'Could not load the pattern. Please retry.';
    return;
  } finally {
    root.inert = false;
  }
  commit(result);
}

function changeDraft(index: number, next: string) {
  const layer = outfit[index]!;
  return changePattern(
    () => Promise.all([preparePattern(next), preloadForm(outfit.length > 1 ? 'outfit' : next)]),
    ([pattern]) => {
      const fallback = fabricPreference(layer.key) ? localStorage.getItem('drape.fabric') ?? 'flannel' : layer.fabric;
      layer.fabric = preferredFabric(next, fallback);
      layer.key = next;
      layer.pattern = pattern;
      delete layer.vent;
      delete layer.shoulder;
      delete layer.buttoned;
      delete layer.collarUp;
      editFrom(index);
    },
  );
}

const outfit: Layer[] = [{ key, fabric: fabricSelect.value, buttons: 'auto', visible: true, hidden: new Set(), pleats: pleatSelect.value }];
// The first key keeps ordinary draft links working. Repeated keys are intentional.
const params = new URLSearchParams(location.hash.split('?')[1]);
for (const name of params.get('over')?.split(',') ?? []) {
  if (DRAPE_KEYS.includes(name)) outfit.push({ key: name, fabric: preferredFabric(name, fabricSelect.value), buttons: 'auto', visible: true, hidden: new Set(), pleats: 'forward' });
}
const shoes = document.querySelector<HTMLSelectElement>('#shoes')!;
for (const [id, label] of Object.entries(shoeFinishes)) shoes.add(new Option(label, id));
shoes.add(new Option('None', 'none'));
const requestedShoes = params.get('shoes');
if (requestedShoes && (requestedShoes === 'none' || Object.hasOwn(shoeFinishes, requestedShoes))) shoes.value = requestedShoes;
shoes.onchange = () => {
  saveOutfit();
  peer?.display(displayState());
  draw();
};
const buttonState = params.get('buttoned');
if (outfit.length === 1 && buttonState && /^[01]+$/.test(buttonState)) outfit[0]!.buttoned = buttonState;
if (outfit.length === 1 && params.get('collar') === 'up') outfit[0]!.collarUp = true;
const vents = params.get('vents')?.split(',');
const choices = params.get('buttons')?.split(',');
const shoulders = params.get('shoulders')?.split(',');
const weights = params.get('weights')?.split(',');
const finishes = params.get('cloth')?.split(',');
outfit.forEach((item, i) => {
  const shoulder = shoulders?.[i];
  if (adjustableShoulder(item.key) && shoulder && /^[0-7]$/.test(shoulder)) item.shoulder = Number(shoulder) / 8;
  const weight = Number(weights?.[i]);
  if (weight >= 5 && weight <= 28) item.weight = Math.round(weight * 100) / 100;
  const vent = vents?.[i];
  if (defaultVent(item.key) && (vent === 'centre' || vent === 'side' || vent === 'none')) item.vent = vent;
  const choice = choices?.[i];
  if (choice && (choice === 'none' || Object.hasOwn(BUTTONS, choice))) item.buttons = choice as ButtonChoice;
  const finish = finishes?.[i];
  if (finish && Object.hasOwn(FABRICS, finish)) item.fabric = finish;
});

function saveOutfit() {
  writeOutfitHash();
  if (!standalone) refreshPageNav(document.getElementById('nav')!, viewerData[outfit[worn.length]!.key]!.draft);
}

function writeOutfitHash() {
  const first = outfit[0]!.key;
  const shoeChoice = shoes.value === 'brown' ? '' : '&shoes=' + shoes.value;
  const ventChoice = outfit.some(item => item.vent && item.vent !== defaultVent(item.key))
    ? '&vents=' + outfit.map(item => item.vent ?? '').join(',') : '';
  const shoulderChoice = outfit.some(item => item.shoulder !== undefined)
    ? '&shoulders=' + outfit.map(item => item.shoulder === undefined ? '' : item.shoulder * 8).join(',') : '';
  const weightChoice = outfit.some(item => item.weight !== undefined)
    ? '&weights=' + outfit.map(item => item.weight ?? '').join(',') : '';
  const fastening = outfit.length === 1 && outfit[0]!.buttoned ? '&buttoned=' + outfit[0]!.buttoned : '';
  const collar = outfit.length === 1 && outfit[0]!.collarUp ? '&collar=up' : '';
  if (!shoulderChoice && !collar && !fastening && !weightChoice && !ventChoice && !shoeChoice && outfit.length === 1 && outfit[0]!.buttons === 'auto') {
    if (location.hash !== '#' + first) setDraftInHash(first);
    return;
  }
  const over = outfit.slice(1).map((item) => item.key).join(',');
  const cloth = outfit.map((item) => item.fabric).join(',');
  const buttons = outfit.some((item) => item.buttons !== 'auto') ? '&buttons=' + outfit.map((item) => item.buttons).join(',') : '';
  const hash = '#' + first + '?' + (over ? 'over=' + over + '&' : '') + 'cloth=' + cloth + buttons + shoeChoice + ventChoice + weightChoice + shoulderChoice + fastening + collar;
  if (location.hash !== hash) history.replaceState(null, '', hash);
}

// Only the prefix before the live garment is frozen. Editing a cut invalidates
// everything resting on it, but never requires re-sewing the layers underneath.
const worn: ReturnType<typeof freezeLayer>[] = [];
function tuckAt(index: number) {
  return outfit[index]?.key === 'muller-basic-shirt' && !!outfit[index+1]?.key.endsWith('-trousers');
}
let tucked = false;
let tuckGuide: ReturnType<typeof tuckTargets> | undefined;
let pendingTuck: {
  index: number;
  solver: WorkerDrape;
  guide: ReturnType<typeof tuckTargets>;
  grip?: ReturnType<typeof shirtUnderBraces>;
  dropping: boolean;
  still: number;
} | undefined;
const list = document.getElementById('layers')!;
const add = document.createElement('select');
enablePatternSearch(add);
add.id = 'add-layer';
add.setAttribute('aria-label', 'Add outer layer');
list.after(add);
loadReviews(DRAPE_KEYS, refreshPatterns);
unreviewedOnly.onchange = refreshPatterns;
refreshPatterns();
select.value = key;
add.onchange = () => {
  const next = add.value;
  if (!next) return;
  // Adding an outer layer can leave the current simulation running.
  return changePattern(
    () => Promise.all([preparePattern(next), preloadForm('outfit')]),
    ([pattern]) => addLayer(next, pattern),
    false,
  );
};

function addLayer(next: string, pattern: Layer['pattern']) {
  const fabric = plusFours(next) ? preferredFabric(next, 'tweed') : next === 'muller-basic-shirt' ? 'poplin'
    : outfit.at(-1)?.key === 'muller-basic-shirt' && next.endsWith('-trousers') ? 'navy' : preferredFabric(next, fabricSelect.value);
  outfit.push({ key: next, pattern, fabric, buttons: 'auto', visible: true, hidden: new Set(), pleats: 'forward' });
  add.value = '';
  if (tuckAt(worn.length) || outfit.length === 2 && garment.family === 'trousers') {
    const resume = running;
    reset();
    if (resume) { run(true); updateRunButton(); }
  } else if (settled) advance(false);
  else {
    updateRunButton();
    renderPieces();
    draw();
  }
}

function editFrom(i: number) {
  // Changing the trousers can also release the shirt underneath them.
  if (i > 0 && outfit[i-1]?.key === 'muller-basic-shirt') i--;
  if (i <= worn.length || (outfit.length === 1 && garment.family === 'trousers')) {
    worn.length = Math.min(i, outfit.length - 1);
    reset();
  } else {
    updateRunButton();
    renderPieces();
    draw();
  }
}

function defaultWeight(layer: Layer) {
  if (isRafGreatcoat(layer.key) || layer.key === 'cpg-army-greatcoat' || layer.key === chesterfield) return 22;
  if (plusFours(layer.key)) return 16;
  return layer.key === 'muller-basic-shirt' ? shirting.weight : tailoring.weight;
}

const weightPresets = [
  { name: 'Shirting', oz: Number(shirting.weight.toFixed(2)) },
  { name: 'Lightweight suiting', oz: 10 },
  { name: 'Heavyweight suiting', oz: tailoring.weight },
  { name: 'Coating', oz: 22 },
];

function weightControl(layer: Layer, i: number) {
  const label = document.createElement('label');
  label.className = 'layer-weight';
  label.title = 'Ounces per running yard at 58 inches wide. Estimated thickness assumes 0.6 mm at 14.25 oz.';
  const defaultOz = Number(defaultWeight(layer).toFixed(2));
  const weight = layer.weight ?? defaultOz;
  // Keep an exact weight from an older outfit link as a stop on that layer.
  const stops = [...weightPresets];
  if (plusFours(layer.key)) stops.splice(stops.length - 1, 0, { name: 'Sporting tweed', oz: 16 });
  if (!stops.some(stop => stop.oz === weight)) {
    stops.push({ name: 'Custom', oz: weight });
    stops.sort((a, b) => a.oz - b.oz);
  }
  const ticks = document.createElement('datalist');
  ticks.id = 'weight-stops-' + i;
  stops.forEach((stop, index) => ticks.append(new Option(stop.name, String(index))));
  const input = Object.assign(document.createElement('input'), {
    type: 'range', min: '0', max: String(stops.length - 1), step: '1',
    value: String(stops.findIndex(stop => stop.oz === weight)),
  });
  input.setAttribute('list', ticks.id);
  input.setAttribute('aria-label', 'Weight · layer ' + (i + 1));
  const value = document.createElement('span');
  const units = document.createElement('small');
  function display() {
    const { name, oz } = stops[input.valueAsNumber]!;
    const gsm = Math.round(1000 * oz / OZ_PER_YARD);
    units.textContent = oz + ' oz · ' + gsm + ' g/m² · ≈' + (thicknessInches(oz) * CM_PER_IN * 10).toFixed(2) + ' mm';
    value.replaceChildren(name, units);
    input.setAttribute('aria-valuetext', name + ', ' + units.textContent);
  }
  display();
  input.oninput = () => { cancelRefinement(); display(); };
  input.onchange = () => {
    const { oz } = stops[input.valueAsNumber]!;
    if (oz === defaultOz) delete layer.weight;
    else layer.weight = oz;
    saveOutfit();
    // A queued layer picks up its own density when its turn arrives.
    if (i > worn.length) return;
    const focused = document.activeElement === input;
    if (outfit.length === 1) {
      controls.weight = layer.weight ?? defaultWeight(layer);
      changeCloth(true);
    } else editFrom(i);
    if (focused) list.querySelectorAll<HTMLInputElement>('.layer-weight input')[i]?.focus({ preventScroll: true });
  };
  label.append('Weight', value, input, ticks);
  return label;
}

function renderLayers() {
  saveOutfit();
  const multi = outfit.length > 1;
  if (!multi) outfit[0]!.visible = true;
  adjustBox.disabled = compareBox.checked || multi;
  refineBox.disabled = adjustBox.disabled || !refineFit;
  adjustNote.hidden = adjustBox.disabled || !adjustBox.checked;
  compareBox.disabled = multi;
  compareBox.parentElement!.title = multi ? 'Comparison is available for a single garment' : '';
  add.disabled = compareBox.checked;
  add.title = add.disabled ? 'Turn off Compare figures to add layers' : '';
  document.getElementById('outfit-note')!.hidden = !multi;
  list.replaceChildren();
  outfit.forEach((layer, i) => {
    const active = i === worn.length;
    const row = document.createElement('div');
    row.className = 'layer' + (active ? ' active' : '');
    const header = document.createElement('div');
    const visible = Object.assign(document.createElement('input'), { type: 'checkbox', checked: layer.visible });
    visible.setAttribute('aria-label', 'Show layer ' + (i + 1));
    visible.onchange = () => { layer.visible = visible.checked; draw(); };
    const status = document.createElement('strong');
    const dropping = pendingTuck?.dropping && pendingTuck.index === i;
    const held = active && pendingTuck?.dropping;
    let phase = i < worn.length ? 'Worn' : 'Queued';
    if (active) phase = settled ? 'Settled' : running ? 'Draping' : 'Current';
    if (dropping) phase = running ? 'Settling tuck' : 'Paused';
    if (held) phase = 'Held';
    status.textContent = (i + 1) + ' · ' + phase;
    if (i < worn.length && !dropping) status.title = 'Held in place while another layer is fitted';
    if (active && settled) status.title = 'Every point moved less than 1/32 inch per step for five steps';
    header.append(visible, status);
    function button(text: string, title: string, disabled: boolean, onclick: () => void) {
      const button = Object.assign(document.createElement('button'), { textContent: text, title, disabled, onclick });
      button.setAttribute('aria-label', title + ' · layer ' + (i + 1));
      header.append(button);
    }
    function move(to: number) {
      outfit.splice(i, 1);
      outfit.splice(to, 0, layer);
      editFrom(Math.min(i, to));
    }
    button('↑', 'Move inward', i === 0, () => move(i - 1));
    button('↓', 'Move outward', i === outfit.length - 1, () => move(i + 1));
    button('×', 'Remove', !multi, () => { outfit.splice(i, 1); editFrom(i); });
    if (multi) row.append(header);
    const draft = active ? select : select.cloneNode(false) as HTMLSelectElement;
    const cloth = active ? fabricSelect : fabricSelect.cloneNode(true) as HTMLSelectElement;
    if (!active) {
      draft.removeAttribute('id');
      cloth.removeAttribute('id');
      draft.onchange = () => changeDraft(i, draft.value);
      cloth.onchange = () => {
        layer.fabric = cloth.value;
        renderLayers();
        const fixed = worn[i];
        fixed?.refresh();
        draw();
      };
    }
    enablePatternSearch(draft);
    draft.title = drapeName(layer.key);
    fillPatterns(draft, layer.key);
    cloth.value = layer.fabric;
    for (const [name, input] of [['Pattern', draft], ['Fabric', cloth]] as const) {
      const label = document.createElement('label');
      label.append(name, input);
      row.append(label);
      if (input === draft) row.append(reviewControl(layer.key));
    }
    row.append(weightControl(layer, i));
    if (tuckAt(i)) row.append('Tucked with 1 in of blousing');
    if (!lowerGarment(layer.key)) {
      const buttons = document.createElement('select');
      buttons.add(new Option('Auto · ' + BUTTONS[defaultButtons(layer.key, layer.fabric)].name, 'auto'));
      for (const [id, finish] of Object.entries(BUTTONS)) buttons.add(new Option(finish.name, id));
      buttons.add(new Option('None', 'none'));
      buttons.value = layer.buttons;
      buttons.onchange = () => {
        layer.buttons = buttons.value as ButtonChoice;
        saveOutfit();
        peer?.display(displayState());
        draw();
      };
      const label = document.createElement('label');
      label.append('Buttons', buttons);
      row.append(label);
      if (active) row.append(collarRow);
    }
    if (active) row.append(buttonFrontRow);
    if (adjustableShoulder(layer.key)) {
      const input = document.createElement('select');
      for (let n = 0; n <= 8; n++) {
        input.add(new Option(n ? formatInches(n / 8) : '0″ · Diagram 14', String(n / 8)));
      }
      input.value = String(layer.shoulder ?? 1);
      input.onchange = () => {
        const shift = Number(input.value);
        void changePattern(loadDrafting, () => {
          if (shift === 1) delete layer.shoulder;
          else layer.shoulder = shift;
          if (outfit.length === 1) refitGarment();
          else editFrom(i);
        });
      };
      const label = document.createElement('label');
      label.append('Shoulder seam forward at neck', input);
      row.append(label);
    }
    const standard = defaultVent(layer.key);
    if (standard) {
      const input = document.createElement('select');
      const length = formatInches(viewerData[layer.key]!.length);
      input.add(new Option('None', 'none'));
      input.add(new Option('Centre · ' + length + (standard === 'centre' ? ' (draft)' : ''), 'centre'));
      input.add(new Option(standard === 'side' ? 'Side · seat to hem (draft)' : 'Side · ' + length, 'side'));
      input.value = layer.vent ?? standard;
      input.onchange = () => {
        const value = input.value as Vent;
        void changePattern(loadDrafting, () => {
          layer.vent = value;
          editFrom(i);
        });
      };
      const label = document.createElement('label');
      label.append('Vents', input);
      row.append(label);
    }
    list.append(row);
  });
}

function hasCoatSleeves(mesh: DrapeMesh) {
  return mesh.panels.some(name => name.startsWith('topsleeve'));
}

function shellOf(positions: Float32Array): Shell {
  const sleeve = Uint8Array.from(mesh.panelOf, (i) => Number(mesh.panels[i]!.includes('sleeve')));
  return { positions, faces: mesh.faces, ...(sleeve.includes(1) && { sleeve }) };
}

// Retain the full cut, including currently hidden pieces, when a layer
// settles. Visibility and fabric changes only rebuild its display buffers.
function freezeLayer(P: Float32Array, layer: Layer) {
  const context = surfaceContext(P);
  const pieces = activePieces();
  const band = tucked ? garment.form.levels.waist.y : undefined;
  // A band already fitted over a shirt must keep room for the tucked tails.
  const overShirt = worn.length > 0 && tuckAt(worn.length - 1);
  // Keep the full collision shell but conceal placket and buttons under
  // the waistband. Restore them if the trouser layer is switched off.
  function concealed(surface: Surface, buttons = false): Surface {
    if (band === undefined) return surface;
    const under = (v: number) => surface.positions[3*v+1]! < band + 0.25 &&
      (buttons || ['front','back'].includes(unmirrored(context.mesh.panels[context.mesh.panelOf[context.flat.drawing.source[v]!]!]!)));
    const trim = (faces: Uint32Array) => faces.filter((_, k) => {
      const i = k - k % 3;
      return !under(faces[i]!) || !under(faces[i+1]!) || !under(faces[i+2]!);
    });
    return { ...surface, faces: trim(surface.faces), ...(surface.extraFaces && {extraFaces: trim(surface.extraFaces)}) };
  }
  const fixed = {
    garment, shell: shellOf(P), pieces, coat: hasCoatSleeves(mesh),
    structure: interlining?.(P),
    braces: showBraces?.(P),
    fitted: undefined as Shell | undefined,
    fittedView: undefined as {surface: Surface; buttons: Surface | undefined; covered: Surface; coveredButtons: Surface | undefined} | undefined,
    fitUnderCoat() {
      const trousers = fixed.garment.family === 'trousers';
      if (trousers && overShirt) return { ...fixed.shell, bridgeLegs: true };
      if (!trousers && layer.key !== 'muller-basic-shirt') return fixed.shell;
      fixed.fitted ??= trousers ? trousersUnderJacket(fixed.shell, context.garment.form)
        : shirtUnderJacket(fixed.shell, context.mesh, context.garment.form, band !== undefined);
      if (!fixed.fittedView) {
        const inside = trousers ? fixed.fitted.positions : insideCoatSleeves(fixed.fitted, context.garment.form);
        const surface = clothSurface(inside, FABRICS[layer.fabric]?.fabric, context);
        const buttons = buttonsOn(surface, context.buttonLayout, layer.hidden);
        fixed.fittedView = {surface,buttons,covered:concealed(surface),coveredButtons:buttons && concealed(buttons,true)};
      }
      return fixed.fitted;
    },
    surface: clothSurface(P, FABRICS[layer.fabric]?.fabric, context),
    buttons: undefined as Surface | undefined,
    covered: undefined as Surface | undefined,
    coveredButtons: undefined as Surface | undefined,
    cover() {
      fixed.buttons = buttonsOn(fixed.surface, context.buttonLayout, layer.hidden);
      fixed.covered = concealed(fixed.surface);
      fixed.coveredButtons = fixed.buttons && concealed(fixed.buttons, true);
    },
    refresh() {
      fixed.fittedView = undefined;
      fixed.fitted = undefined;
      fixed.surface = clothSurface(P, FABRICS[layer.fabric]?.fabric, context);
      fixed.cover();
    },
  };
  fixed.cover();
  return fixed;
}

function advance(resume: boolean) {
  if (!positions || worn.length + 1 >= outfit.length) return;
  if (tucked) {
    // Settle the turned-in edges flush before the waistband is sewn.
    const { vertices, targets } = tuckTargets(mesh, positions, garment.form);
    positions = positions.slice();
    const frozen = positions;
    vertices.forEach((v, i) => frozen.set(targets.subarray(3*i, 3*i+3), 3*v));
  }
  if (tucked && drape && tuckGuide) {
    // The shirt worker retains its sewn seams, pressed folds and pins.
    pendingTuck = {index:worn.length, solver:drape, guide:tuckGuide, dropping:false, still:0};
    drape = null;
  }
  worn.push(freezeLayer(positions, outfit[worn.length]!));
  reset();
  if (resume) {
    run(true);
    updateRunButton();
  }
}

/** A slider over one of `controls`, into `box`: its row, to hide where a draft has nothing it acts on. */
function slider(k: keyof Controls, label: string, min: number, max: number, step: number, box: HTMLElement): HTMLLabelElement {
  const row = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: String(controls[k]) });
  const out = document.createElement('span');
  out.textContent = String(controls[k]);
  if (k === 'bend') materialSliders.push(() => {
    input.value = String(controls[k]);
    out.textContent = String(controls.bend);
  });
  input.oninput = () => {
    cancelRefinement();
    (controls[k] as number) = Number(input.value);
    out.textContent = input.value;
  };
  input.onchange = () => changeCloth(k === 'shear' || k === 'bulk' || k === 'threads' || k === 'bend');
  row.append(`${label} `, input, out);
  box.append(row);
  return row;
}
function changeCloth(material: boolean) {
  if (material && adjustBox.checked && !compareBox.checked && outfit.length === 1 &&
      drape && (settled || (adjusting && running))) {
    // Coalesce changes received during a step. The worker keeps its pins
    // and pressed folds, so sewing must not run again.
    adjustmentPending = adjusting = true;
    run(true);
    updateRunButton();
  } else reset();
}

const sliderBox = document.getElementById('sliders')!;

const ropeRow = slider('rope', 'Rope amount', 0, 3/8, 1/16, sliderBox);
const ropeSlider = ropeRow.querySelector('input')!;
ropeSlider.setAttribute('aria-label','Rope amount');
ropeRow.title = 'Width of folded domette caught at the crown. Zero removes the roll and retains the canvas.';
ropeRow.className = 'rope-amount';
let ropeTimer: number | undefined;
function biteLabel(amount: number) {
  return ['Off','¹⁄₁₆″','⅛″','³⁄₁₆″','¼″','⁵⁄₁₆″','⅜″'][Math.round(amount*16)]!;
}
function showBite() {
  const label = biteLabel(controls.rope);
  ropeSlider.value = String(controls.rope);
  ropeSlider.setAttribute('aria-valuetext',label);
  ropeRow.querySelector('span')!.textContent = label;
  return label;
}
showBite();
function applyRope() {
  window.clearTimeout(ropeTimer);
  ropeTimer = undefined;
  if (key !== 'cpg-mess-jacket' || crown?.bodiceOnly) return;
  const url = new URL(location.href);
  url.searchParams.delete('sleevehead');
  url.searchParams.set('rope',String(controls.rope));
  if (!controls.rope) url.searchParams.delete('show-roll');
  history.replaceState(history.state,'',url);
  if (crown) {
    crown.setRope(controls.rope,showBite());
    // A pending change of ease will build the new support on its own mesh.
    if (easeTimer !== undefined) return;
    const saved = ropeFits.get(mesh)?.recall(controls.rope);
    if (saved) {
      reset(undefined, true, false, {mesh, positions:saved});
      settled = true;
      rememberRope(saved);
      crown.status('Settled');
      updateRunButton();
      return;
    }
    // Re-sew the current stitch mapping from its cut. Starting with the
    // previous roll already crushed into the cloth traps a horizontal fold.
    sewCrown(mesh);
    return;
  }
  if (positions && dressed && !compareBox.checked && (cuts.length || grips.length)) {
    resumeFitting({mesh,positions:positions.slice()});
  } else {
    // The full jacket has a separately fitted collar. Feeding that finished
    // collar back into sewing refits it twice. Hold the visible jacket while
    // the worker sews from the original cut, including on consecutive edits.
    const hold = !!positions && (holdingFit || dressed) && !compareBox.checked;
    reset(undefined, !hold, hold);
    run(true);
    updateRunButton();
  }
}
ropeSlider.oninput = () => {
  cancelRefinement();
  controls.rope = Number(ropeSlider.value);
  showBite();
  window.clearTimeout(ropeTimer);
  ropeTimer = window.setTimeout(applyRope,180);
};
ropeSlider.onchange = () => { if (ropeTimer !== undefined) applyRope(); };

const creaseRow = slider('creaseStiffness', 'Crease stiffness, × bending', 1, 800, 1, sliderBox);
const pressedBox = Object.assign(document.createElement('input'), { type: 'checkbox', checked: controls.pressed });
pressedBox.onchange = () => {
  controls.pressed = pressedBox.checked;
  void reset();
};
const pressedRow = document.createElement('label');
pressedRow.append(pressedBox, ' Pressed creases');
sliderBox.append(pressedRow);
const bandRow = slider('band', 'Waistband stiffness, × cloth', 1, 50, 1, sliderBox);
const neckStayRow = slider('neckStay', 'Back neck stay, in', 0, 3, 0.125, sliderBox);
const scyeStayRow = slider('scyeStay', 'Back scye stay, in', 0, 2, 0.125, sliderBox);
const scyeDrawRow = slider('scyeDraw', 'Draw-in per back scye, in', 0, 0.5, 0.0625, sliderBox);
// Keep each construction's stay settings when switching garments.
const messStay = {scyeStay:1, scyeDraw:0};
const otherStay = {scyeStay:controls.scyeStay, scyeDraw:controls.scyeDraw};
let activeStay = otherStay;
function selectStay(mess: boolean) {
  const next = mess ? messStay : otherStay;
  if (next === activeStay) return;
  for (const k of ['scyeStay','scyeDraw'] as const) {
    activeStay[k] = controls[k];
    controls[k] = next[k];
    const row = k === 'scyeStay' ? scyeStayRow : scyeDrawRow;
    row.querySelector('input')!.value = row.querySelector('span')!.textContent = String(next[k]);
  }
  activeStay = next;
}
const canvasRow = slider('canvas', 'Canvas stiffness, × cloth', 1, 100, 1, sliderBox);
canvasRow.title = 'Bending stiffness at the reference canvas thickness of 0.6 mm.';
const backSeamRow = slider('backSeam', 'Along centre back, × cloth', 0, 128, 1, sliderBox);
backSeamRow.title = 'Experimental bending along each ¼″ seam allowance. Zero leaves only bending across the seam.';
const interfacingRow = slider('interfacing', 'Collar and cuff interfacing, × bending', 1, 400, 1, sliderBox);
function interliningRow(key: keyof CanvasSettings, label: string) {
  const row = slider(key, label + ', mm', 0, 1.2, 0.05, sliderBox);
  const input = row.querySelector('input')!;
  const update = () => {
    const weight = Math.round(canvasWeight(key, input.valueAsNumber));
    row.querySelector('span')!.textContent = input.value + ' · ' + weight + ' g/m²';
    row.title = 'Estimated weight at this thickness. The lower two thirds of the lapel are unpressed.';
    input.setAttribute('aria-valuetext', input.value + ' mm, ' + weight + ' g/m²');
  };
  input.addEventListener('input', update);
  update();
  input.onchange = () => {
    const restart = running || dressed;
    reset();
    if (restart) { run(true); updateRunButton(); }
  };
  return { input, row };
}
const bodyCanvas = interliningRow('canvasMM', 'Body canvas');
const chestCanvas = interliningRow('chestMM', 'Chest piece');
const collarCanvasRow = interliningRow('collarMM', 'Collar canvas');
canvasRow.after(bodyCanvas.row, chestCanvas.row, collarCanvasRow.row);
const collarBendingRow = slider('collarBending', 'Collar stiffness, × cloth', 2, 400, 1, sliderBox);

/** The cloth's own figures, set on the drape test, and the solver's: not for judging a garment by. */
const clothBox = document.createElement('details');
clothBox.innerHTML = standalone ? '<summary>Cloth and solver</summary>' : '<summary>Cloth and solver, as calibrated on the <a href="/cusick.html">drape test</a></summary>';
sliderBox.append(clothBox);
slider('shear', 'Shear, N/m', 5, 2000, 5, clothBox);
slider('bulk', 'Bulk, N/m', 100, 20000, 100, clothBox);
slider('threads', 'Warp and weft, N/m', 0, 10000, 100, clothBox);
slider('bend', 'Bending rigidity, N·m', 0.0000001, 0.00005, 0.0000001, clothBox);
const poseNote = document.createElement('small');
poseNote.textContent = 'Run with Quick preview off to save a full fit. A matching saved fit is reused. Reset skips reuse.';
const refineBox = Object.assign(document.createElement('input'), { type: 'checkbox', id: 'auto-refine' });
const refineRow = document.createElement('label');
refineRow.append(refineBox, ' Refit automatically after adjustments');
const refineNote = document.createElement('small');
refineNote.textContent = 'Two seconds after adjusted cloth comes to rest, run a fresh full fit in the background. Editing cancels it. Single garments without cuts or pins only.';
refineBox.onchange = () => {
  if (refineBox.checked) scheduleRefinement();
  else cancelRefinement();
};
clothBox.append(poseNote, refineRow, refineNote);

const adjustBox = Object.assign(document.createElement('input'), { type: 'checkbox', id: 'adjust-cloth', checked: true });
const adjustRow = document.createElement('label');
adjustRow.append(adjustBox, ' Adjust settled cloth in place');
const adjustNote = document.createElement('div');
adjustNote.hidden = !adjustBox.checked;
adjustNote.textContent = 'Weight and cloth sliders automatically resume a settled fit. Folds can settle differently. Use Reset then Run to check the fit from scratch.';
adjustBox.onchange = () => {
  adjustNote.hidden = !adjustBox.checked;
  if (!adjustBox.checked && adjusting) reset();
};
clothBox.append(adjustRow, adjustNote);

/**
 * The mesh's spacing, inches; ½in unless chosen. Newton on the Müller waistcoat at 5 s: ¾in
 * 1523 vertices in 7 s, ½in 3050 in 18 s; centre back top 149.9cm and neck point 149.1cm at
 * both, but at ¾in the fronts stand 4–5cm off the chest at the dart tips, at ½in about 2cm.
 */
let spacing = 0.5;
const spacingSelect = document.createElement('select');
// The drape coefficient each reads on the drape test; worsted is 30–40%.
for (const [label, value] of [['¾in, drape test 47%', 0.75], ['½in, drape test 46%', 0.5], ['⅜in, drape test 38%, as calibrated', 0.375]] as const) spacingSelect.add(new Option(label, String(value)));
spacingSelect.value = String(spacing);
spacingSelect.onchange = () => {
  spacing = Number(spacingSelect.value);
  void reset();
};
const spacingRow = document.createElement('label');
spacingRow.append('Mesh ', spacingSelect);
clothBox.append(spacingRow);

const fitLength = document.getElementById('fit-length') as HTMLSelectElement;
const fitStage = document.getElementById('fit-stage') as HTMLSelectElement;
const wedgeSelect = document.getElementById('back-wedge') as HTMLSelectElement;
const backPitch = document.getElementById('back-pitch') as HTMLSelectElement;
const frontCrown = document.getElementById('front-crown') as HTMLSelectElement;
const frontEase = document.getElementById('front-ease') as HTMLSelectElement;
let loungeConfigured = false;
const backEase = document.getElementById('back-ease') as HTMLSelectElement;
function showBackEase(pitch: string, bias: boolean, taper = false) {
  backEase.parentElement!.hidden = pitch === 'E' || taper;
  frontEase.parentElement!.hidden = pitch === 'E';
  backEase.value = pitch === 'E' || bias ? 'B' : '';
}
function crownEase(value: string) {
  return value === 'fine-shoulder' || value === 'fine-taper' || value === 'toward-shoulder' ? value : undefined;
}
let sleeveTrial: { pitch: string; crown: string; plan: ReturnType<typeof import('./garments').loungeSleevePlan> } | undefined;
backPitch.onchange = frontCrown.onchange = frontEase.onchange = backEase.onchange = () => {
  const pitch = backPitch.value, crown = frontCrown.value, front = frontEase.value;
  const bias = !pitch && backEase.value === 'B';
  // Restore the previous cut if loading the optional drafting module fails.
  backPitch.value = sleeveTrial?.pitch ?? '';
  showBackEase(backPitch.value, sleeveTrial?.plan.easeTowardB ?? true, sleeveTrial?.plan.frontEase === 'fine-taper');
  frontCrown.value = sleeveTrial?.crown ?? '0';
  frontEase.value = sleeveTrial?.plan.frontEase ?? '';
  void changePattern(async () => (await import('./garments')).loungeSleevePlan(pitch === 'E', crown === 'local-quarter' || crown === 'lower-quarter' ? crown : Number(crown)), plan => {
    const profile = crownEase(front);
    sleeveTrial = { pitch, crown, plan: { ...plan, easeTowardB: bias, ...(profile && { frontEase: profile }) } };
    showBackEase(pitch, bias, profile === 'fine-taper');
    backPitch.value = pitch;
    frontCrown.value = crown;
    frontEase.value = front;
    refitGarment();
  });
};
wedgeSelect.onchange = fitStage.onchange = fitLength.onchange = refitGarment;
function refitGarment() {
  reset();
  if (!figureOnly) runButton.click();
}

const compareBox = document.getElementById('compare') as HTMLInputElement;
const roomBox = document.getElementById('fitting-room') as HTMLInputElement;
roomBox.onchange = () => {
  if (roomBox.checked) view.elevation = Math.max(0, view.elevation);
  peer?.display(displayState());
  orbitChanged();
};
const quickBox = document.getElementById('quick') as HTMLInputElement;
quickBox.checked = !new URLSearchParams(location.search).has('sleeve-compare') && window.matchMedia('(max-width: 760px), (max-width: 1000px) and (pointer: coarse)').matches;
const nameTag = document.getElementById('figure-name')!;
const girthRow = document.getElementById('girth-row')!;
const girth = document.getElementById('girth') as HTMLInputElement;
let girthScale = 1;
const standardInputs = {
  mtoc: { chart: 'mtoc', chest: 36 },
  women: { chart: 'women' },
  corpulent: { chart: 'corpulent' },
  corpulentJacket: { chart: 'corpulentJacket' },
  corpulentWaistcoat: { chart: 'corpulentWaistcoat' },
  corpulentMorning: { chart: 'corpulentMorning' },
  corpulentDress: { chart: 'corpulentDress' },
} as const;
let sharedInput: FigureInput | undefined;
let standardChart: FigureInput['chart'];
let figureInput: FigureInput | undefined;
let bookStandard = false;
let custom: ReturnType<typeof customFigure> | undefined;
let appliedFigure: FigureInput | undefined;
let customDisplay: Form | undefined;
let figureOnly = false;
let shoulderTape: ShoulderMeasure | undefined;
let pendingFigure: FigureInput | undefined;
let liveFigure = false;
let previewMesh: ReturnType<typeof sampleForm> | undefined;
const structureBox = document.getElementById('structure-only') as HTMLInputElement;
let interlining: ReturnType<typeof canvasView> | undefined;
function setStructure(on: boolean) {
  structureBox.checked = on;
  document.getElementById('structure-key')!.hidden = !on;
  showBox.disabled = on;
  if (on) {
    figureOnly = editor.bare.checked = false;
    editor.clearTape();
    figurePreview = undefined;
  }
}
structureBox.onchange = () => {
  setStructure(structureBox.checked);
  peer?.display(displayState());
  draw();
};
let figurePreview: ReturnType<typeof customFigure> | undefined;
const figureName = () => embedded ? 'Girths ' + Math.round(100 * girthScale) + '%' : custom && figureInput !== sharedInput ? 'Custom figure' : standardChart ? figureTitle(standardChart) : 'Original figure';
girth.oninput = () => { girthRow.querySelector('output')!.value = girth.value + '%'; };
girth.onchange = () => {
  // A resize only invalidates the other drape. Keep the reference still.
  if (!peer) return;
  peer.configure(solveState());
  peerRunning = running || peerRunning || settled;
  if (peerRunning) peer.run(true);
  updateRunButton();
};
const embedded = window.frameElement !== null && new URLSearchParams(location.search).has('companion');
let companion: HTMLIFrameElement | undefined;
let peer: Companion | undefined;
let peerRunning = false;
let finish: (() => void) | undefined;
let orbit: ((camera: typeof view) => void) | undefined;

function displayState() {
  return {
    shoes: shoes.value, fabric: fabricSelect.value, buttons: outfit[worn.length]!.buttons,
    figureOnly, structure: structureBox.checked, landmarks: landmarksBox.checked, room: roomBox.checked, hidden: [...hidden],
  };
}

function solveState() {
  return { key, garment, mesh, figureInput, scale: Number(girth.value) / 100, controls: { ...controls }, spacing, quick: quickBox.checked, pleats: pleatSelect.value };
}

interface Companion {
  configure(state: ReturnType<typeof solveState>): void;
  display(state: ReturnType<typeof displayState>): void;
  rotate(camera: typeof view): void;
  run(start: boolean): void;
  connect(done: () => void, rotate: (camera: typeof view) => void): void;
}

compareBox.onchange = () => {
  peer = undefined;
  companion?.remove();
  companion = undefined;
  girthRow.hidden = !compareBox.checked;
  if (compareBox.checked) {
    const frame = document.createElement('iframe');
    const url = new URL(location.href);
    url.searchParams.delete('form');
    url.searchParams.set('companion', '1');
    frame.title = 'Comparison figure';
    frame.src = url.href;
    frame.onload = () => {
      if (frame !== companion) return;
      peer = (frame.contentWindow as Window & { drapeCompanion?: Companion }).drapeCompanion;
      if (!peer) {
        peerRunning = false;
        readout.textContent += '\nCould not load the second figure.';
        updateRunButton();
        return;
      }
      peer.connect(() => {
        if (frame !== companion) return;
        peerRunning = false;
        updateRunButton();
      }, (camera) => { Object.assign(view, camera); draw(); });
      peer.configure(solveState());
      peer.display(displayState());
      peer.rotate(view);
      if (peerRunning) peer.run(true);
    };
    companion = frame;
    root.append(frame);
  }
  quickBox.checked = compareBox.checked;
  void reset();
};
quickBox.onchange = () => void reset();


// ---------------------------------------------------------------------------
// THE RUN
// ---------------------------------------------------------------------------

let drape: WorkerDrape | null = null;
let running = false;
let generation = 0;
let positions: Float32Array | null = null;
let garment: DrapeGarment;
const schedule = () => garment.family === 'torso' ? TORSO_SCHEDULE : NEWTON_SCHEDULE;
let settled = false;
// The cache and Newton retain the sewn pose. Fit once from that pose on
// every path to a finished garment, including cached and layered outfits.
let finishCollar: ((p: Float32Array) => Float32Array) | undefined;
let adjusting = false;
let adjustmentPending = false;
let adjustingPattern = false;
// Fresh checks keep the last sewn pose on screen until the new solve settles.
let holdingFit = false;
let activeLoop: number | undefined;
// Only fresh, unmanipulated full solves can publish a baseline.
let baseline: Promise<string | undefined> | undefined;
let restoreSaved: (() => Promise<boolean>) | undefined;
// Where the pose came from. 'Adjusted fit' was edited in place, not draped afresh.
let fitOrigin: 'Full fit' | 'Adjusted fit' | 'Saved full fit' | 'Refined full fit' = 'Full fit';
const fitKind = () => quickBox.checked ? 'Quick preview' : fitOrigin;
let refiningStatus = '';
let refineFit: ((signal: AbortSignal) => Promise<void>) | undefined;
let refinement: AbortController | undefined;
const quality = document.getElementById('fit-quality')!;
function updateQuality() {
  const status = running ? (pendingTuck?.dropping ? 'Settling tuck' : 'Draping')
    : !settled ? (drape?.time ? 'Paused' : 'Ready')
    : refiningStatus || fitKind();
  document.querySelector('#drape-caption span')!.textContent = status;
  quality.textContent = status;
}

function cancelRefinement() {
  refinement?.abort();
  refinement = undefined;
  refiningStatus = '';
  updateQuality();
}

function scheduleRefinement() {
  const refine = refineFit;
  if (!refineBox.checked || !refine || !settled || fitOrigin !== 'Adjusted fit' || grips.length || cuts.length ||
      pendingFit || beforeDrag || drape?.fitting.previewing || refinement) return;
  const job = new AbortController();
  refinement = job;
  const timer = window.setTimeout(async () => {
    refiningStatus = 'Refining · adjusted cloth shown';
    updateQuality();
    try {
      await refine(job.signal);
    } catch (error) {
      if (!job.signal.aborted) {
        refiningStatus = 'Adjusted fit · refinement stopped';
        console.warn('Background fitting stopped', error);
        updateQuality();
      }
    } finally {
      if (refinement === job) refinement = undefined;
    }
  }, 2000);
  job.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
}
let lastShoulder: number | undefined;
let lastLay: PleatLay | undefined;
const outfitForm = formForHim();
let sharedTrouserForm = false;
let mesh: DrapeMesh;
let meshSource: 'static' | 'cached' | 'live' = 'live';
let built: { garment: DrapeGarment; pressed: boolean; resolution: number | 'comparison'; mesh: DrapeMesh } | undefined;

/** A code name as words: `sideSeam` as "side seam". */
const words = (name: string): string => name.replace(/[A-Z]/g, (c) => ` ${c.toLowerCase()}`);

/** Inches in the draft's own unit: fractions of an inch, or centimetres to a tenth. */
function len(inches: number): string {
  const unit = garment.plan.units;
  return formatLength(unit === 'cm' ? inches * CM_PER_IN : inches, unit);
}

/** Two triangles per step along each sewn seam, darts and band included; not buttons. */
let seamStrips: number[] = [];
let pocketOpenings: Set<number> | undefined;
function stripsOf(m: DrapeMesh): number[] {
  const out: number[] = [];
  for (const s of m.seams) {
    if (s.join === 'fastening' || s.join === 'ventTack') continue;
    for (let k = 1; k < s.pairs.length; k += 1) {
      const [a0, b0] = s.pairs[k - 1]!;
      const [a1, b1] = s.pairs[k]!;
      out.push(a0, a1, b1, a0, b1, b0);
    }
  }
  return out;
}

function currentCloth(): Cloth {
  return {
    density: controls.weight / OZ_PER_YARD,
    mu: controls.shear,
    lm: controls.bulk,
    threads: controls.threads,
    bend: controls.bend,
    creaseStiffness: controls.creaseStiffness,
    stitch: STITCH,
    timestep: TIMESTEP,
  };
}

// A fitting always starts from the unaltered mesh, including after Reset.
// Keep the cache and static cuts immutable for other figures and outfits.
let fitting: ReturnType<typeof waistcoatFit> | undefined;
// Keep one unsent pointer sample. Consume it only between completed Newton
// steps so a continuous drag cannot starve the renderer or queue old cuts.
let pendingFit: WaistcoatFit | undefined;
let sewnDart: WaistcoatFit['extra'];
let sewnOthers: WaistcoatFit['more'];
let releasedOriginal = false;
// Worker frames replace this array, so a settled pose can be retained by reference.
let beforeDrag: Float32Array | undefined;

function displayCut(next: DrapeMesh) {
  mesh = next;
  buttonLayout = frontButtons(garment, mesh);
  clothUV = clothLayout(mesh, garment.grain, 1 / CM_PER_IN, garment.waist, garment.sleeveMatch);
  drawingCache = undefined;
}

function previewFit(next?: WaistcoatFit) {
  if (!fitting || !drape) return;
  if (next) { cancelRefinement(); baseline = undefined; }
  if (next && !beforeDrag && settled && positions && !drape.fitting.previewing) beforeDrag = positions;
  pendingFit = next;
  if (!next) {
    const restore = beforeDrag;
    beforeDrag = undefined;
    if (!drape.fitting.previewing) return;
    drape.fitting.cancel();
    displayCut(fitting.cut(fitPanel.values));
    if (restore) {
      // Restoring the cut alone lets friction trap the cloth in a new pose.
      // Queue the saved positions after the cancel and ignore any in-flight step.
      drape.turn!(restore);
      positions = restore;
      adjustmentPending = true;
      running = adjustingPattern = adjusting = false;
      settled = true;
      fitPanel.result(fitting.clearance(restore, garment.form), fitKind());
      nameTag.textContent = figureName() + ' · Settled';
      updateRunButton();
      draw();
      return;
    }
    adjustingPattern = adjustmentPending = adjusting = true;
  }
  if (!running) {
    run(true);
    updateRunButton();
  }
}

const fitPanel = waistcoatPanel(document.getElementById('waistcoat-fit')!, () => {
  if (!fitting || !drape) return;
  beforeDrag = pendingFit = undefined;
  if (!!fitPanel.values.released === releasedOriginal && fitPanel.values.extra === sewnDart && fitPanel.values.more === sewnOthers && (settled || (adjusting && running))) {
    const next = fitting.cut(fitPanel.values);
    drape.fitting.preview(Float64Array.from(next.rest, x => x * IN));
    // The panel owns the history of measurements across fresh solves.
    drape.fitting.commit();
    displayCut(next);
    adjustingPattern = adjustmentPending = adjusting = true;
  } else reset(undefined, true, settled || holdingFit || dressed);
  fitPanel.measuring();
  run(true);
  updateRunButton();
}, () => {
  const keepFit = !quickBox.checked && (settled || holdingFit);
  quickBox.checked = false;
  reset(undefined, true, keepFit);
  run(true);
  updateRunButton();
}, () => {
  if (!positions) return;
  const top = mesh.seams.find(s => s.join === 'fastening')!.pairs[0]![0];
  if (view.zoom === 4.35 && view.azimuth === 1.16) {
    Object.assign(view, initialView);
    draw();
    return;
  }
  const azimuth = view.zoom === 4.35 && view.azimuth === 0 ? 1.16 : 0;
  Object.assign(view, { azimuth, elevation: 0, zoom: 4.35 });
  const scale = camera().scale;
  view.panY = (positions[3 * top + 1]! / IN + 2 - camera().midY) * scale;
  view.panX = -Math.sin(azimuth) * positions[3 * top + 2]! / IN * scale;
  draw();
}, draw, previewFit);

function reset(reference?: ReturnType<typeof solveState>, drawNow = true, keepFit = false, resume?: ClothPose, recut?: DrapeMesh): void {
  if (!reference) {
    const layer = outfit[worn.length]!;
    key = layer.key;
    // Let a coat determine the shared wearer ahead of waistcoat and trousers.
    const forms = outfit.map(item => viewerData[item.key]!.form);
    const special = forms.find(form => form === 'corpulentJacket' || form === 'corpulentDress' || form === 'corpulentMorning')
      ?? forms.find(form => form === 'women' || form === 'corpulentWaistcoat')
      ?? forms.find(form => form === 'corpulent');
    bookStandard = !special && outfit.some(item => item.key === 'mtoc-lounge-jacket');
    standardChart = special ?? (bookStandard ? 'mtoc' : undefined);
    editor.setStandard(standardChart);
    // A layered outfit needs one body for all layers, including the worker.
    // Single garments use their own cached mesh and precomputed dressing.
    if (!figureInput || figureInput === sharedInput) {
      sharedInput = standardChart && outfit.length > 1 ? standardInputs[standardChart] : undefined;
      figureInput = sharedInput;
      custom = figureInput && (special ? draftFigure(special) : mtocStandard());
      customDisplay = custom?.form;
    }
    const material = key === 'muller-basic-shirt' ? shirting : tailoring;
    if (activeMaterial !== material) {
      activeMaterial.bend = controls.bend;
      activeMaterial = material;
      controls.bend = material.bend;
      for (const sync of materialSliders) sync();
    }
    controls.weight = layer.weight ?? defaultWeight(layer);
    pleatSelect.value = layer.pleats;
    const showFigure = !hidden.has(FORM_LABEL);
    hidden = layer.hidden;
    if (showFigure) hidden.delete(FORM_LABEL);
    else hidden.add(FORM_LABEL);
  }
  measure.reset();
  lastOverlay = undefined;
  cancelRefinement();
  refineFit = undefined;
  const mine = ++generation;
  baseline = restoreSaved = undefined;
  fitOrigin = 'Full fit';
  stroke = undefined;
  hands = [];
  handOn = 0;
  if (!resume) {
    cuts.length = 0;
    dropGrip(true);
  } else {
    firstPick = drag = undefined;
    gripUI();
  }
  running = peerRunning = settled = false;
  pendingFigure = undefined;
  liveFigure = false;
  beforeDrag = pendingFit = undefined;
  adjustingPattern = adjustmentPending = adjusting = false;
  holdingFit = keepFit;
  if (pendingTuck && pendingTuck.index >= worn.length) {
    pendingTuck.solver.destroy();
    pendingTuck = undefined;
  }
  tuckGuide = undefined;
  drape?.destroy();
  drape = null;
  updateRunButton();
  nameTag.hidden = !embedded && !compareBox.checked;
  nameTag.textContent = figureName();
  document.getElementById('quick-note')!.hidden = !quickBox.checked;
  spacingSelect.disabled = quickBox.checked;
  tucked = tuckAt(worn.length);
  bandPinned = false;
  showBraces = undefined;
  braceFit = undefined;
  neckLetGo = false;
  foldsTurned = false;
  dressed = false;
  readout.textContent = 'sewing up…';
  const lay = pleatSelect.value as PleatLay;
  const vent = reference ? reference.garment.vent : outfit[worn.length]!.vent ?? defaultVent(key);
  const shoulder = outfit[worn.length]!.shoulder;
  const pattern = !reference && shoulder === undefined && vent === defaultVent(key) && lay === 'forward'
    ? outfit[worn.length]!.pattern : undefined;
  const mess = key === 'cpg-mess-jacket';
  if (!reference) selectStay(mess);
  // Precomputed cuts have a different shoulder match and vertex order.
  const cut = !mess && pattern && controls.pressed && !quickBox.checked && spacing === 0.5
    ? staticCut(key) : undefined;
  if (reference) {
    garment = { ...reference.garment, form: scaleGirth(reference.garment.form, girthScale) };
  } else if (!garment || appliedFigure !== figureInput || garment.key !== key || garment.vent !== vent || lastShoulder !== shoulder || lastLay !== lay || sharedTrouserForm !== (outfit.length > 1 && garment.family === 'trousers')) {
    garment = pattern
      ? { ...pattern, form: formFromSettings(viewerData[key]!.form) }
      : draftLive!(key, shoulder === undefined ? undefined : { cpgShoulderForward: shoulder }, lay, vent);
    lastShoulder = shoulder;
    // Some trouser drafts normally rescale the stand from their own tapes.
    // Keep the outfit on one figure. Coats still carry their shoulder pads.
    sharedTrouserForm = outfit.length > 1 && garment.family === 'trousers';
    if (sharedTrouserForm) garment = { ...garment, form: outfitForm };
    if (custom) garment = { ...garment, form: dressFigure(custom.form, viewerData[key]!.form) };
    appliedFigure = figureInput;
    lastLay = lay;
  }
  document.getElementById('pleat-row')!.style.display = garment.pleated ? '' : 'none';
  creaseRow.style.display = pressedRow.style.display = Object.values(garment.creases).some((lines) => lines.length > 0) ? '' : 'none';
  canvasRow.style.display = garment.canvas === undefined ? 'none' : '';
  const shirt = key === 'muller-basic-shirt';
  interfacingRow.style.display = shirt ? '' : 'none';
  collarBendingRow.style.display = shirt || Object.keys(garment.folds).length === 0 ? 'none' : '';
  // Share the immutable pattern and triangulation, never solved positions.
  const resolution = quickBox.checked ? 'comparison' : spacing;
  const canCrop = key === 'mtoc-lounge-jacket' && outfit.length === 1 && vent === 'none' && !embedded;
  backSeamRow.style.display = canCrop ? '' : 'none';
  const parts = fittingParts(garment.plan.panels.map(p => p.label));
  const showStage = !embedded && outfit.length === 1 && (parts.collar || parts.sleeves);
  document.getElementById('fit-stage-row')!.hidden = !showStage;
  for (const option of Array.from(fitStage.options)) {
    option.hidden = option.value === 'without-collar' ? !parts.collar
      : option.value === 'without-sleeves' ? !parts.sleeves
      : option.value === 'bodice' && !(parts.collar && parts.sleeves);
  }
  if (!showStage || fitStage.selectedOptions[0]?.hidden) fitStage.value = '';
  const hasSleeves = fitStage.value !== 'bodice' && fitStage.value !== 'without-sleeves';
  document.getElementById('pitch-row')!.hidden = !hasSleeves;
  if (canCrop && !loungeConfigured && !sleeveTrial && !sleevePreview && !sleeveCompare) {
    frontCrown.value = '0';
    frontEase.value = 'fine-taper';
    showBackEase('', true, true);
  }
  loungeConfigured = canCrop;
  if (!canCrop) {
    backPitch.value = '';
    showBackEase('', true);
    frontCrown.value = '0';
    frontEase.value = '';
    sleeveTrial = undefined;
    wedgeSelect.value = '0';
  }
  const wedge = Number(wedgeSelect.value);
  const trial = canCrop && hasSleeves ? sleeveTrial : undefined;
  if (recut) { mesh = recut; meshSource = 'live'; }
  else if (resume) { mesh = resume.mesh; meshSource = 'live'; }
  else if (crown?.bodiceOnly) {
    mesh = fittingMesh(garment, {crown:null, under:null}, 'bodice');
    meshSource = 'live';
  } else if (crown) {
    crown.setBaseline(fittingMesh(garment, {crown:null, under:null}));
    mesh = fittingMesh(garment, {crown:balancedTrial.shares, under:null});
    meshSource = 'live';
  } else if (reference) mesh = reference.mesh;
  else if (trial || wedge || (canCrop && (sleevePreview || sleeveCompare))) {
    const plan = backWedge(trial?.plan ?? (wedge ? { ...garment.plan, frontEase: 'fine-taper' } : garment.plan), wedge);
    const result = garmentMesh(garment, controls.pressed, resolution, plan);
    mesh = result.mesh;
    meshSource = result.cached ? 'cached' : 'live';
  } else if (cut) {
    mesh = cut.mesh;
    meshSource = 'static';
  } else if (built?.garment === garment && built.pressed === controls.pressed && built.resolution === resolution) {
    mesh = built.mesh;
  } else {
    const result = mess ? {
      mesh: fittingMesh({...garment, creases: controls.pressed ? garment.creases : {}},
        {crown:marshTrial.shares,plainShoulder:marshTrial.plainShoulder,under:null}, 'full', resolution), cached:false,
    } : garmentMesh(garment, controls.pressed, resolution);
    mesh = result.mesh;
    meshSource = result.cached ? 'cached' : 'live';
    built = { garment, pressed: controls.pressed, resolution, mesh };
  }
  // A fitting sample is cut from a copy of the complete mesh. Keep the
  // original neckline sampling even when the collar is removed.
  document.getElementById('fit-length-row')!.hidden = !canCrop;
  if (!canCrop) fitLength.value = '';
  const stage = crown ? (crown.bodiceOnly ? 'bodice' : 'without-collar') : fitStage.value;
  if (!resume && !reference && !crown && (stage === 'bodice' || stage === 'without-collar' || stage === 'without-sleeves')) {
    mesh = fittingStage(mesh, stage);
    meshSource = 'live';
  }
  const length = Number(fitLength.value);
  const lengthNote = document.getElementById('fit-length-note')!;
  lengthNote.hidden = !length;
  if (length) {
    if (!resume && !reference) mesh = cropMesh(mesh, -length, ['back', 'forepart']);
    meshSource = 'live';
    lengthNote.textContent = 'Test cut with ' + (length === 14 ? 'one fastening.' : 'both fastenings.') +
      ' The raw edge follows the mesh.';
  }
  const editing = !embedded && !compareBox.checked && outfit.length === 1 && key === 'muller-basic-waistcoat';
  const previous = fitting?.material;
  sewnOthers = editing ? fitPanel.values.more : undefined;
  sewnDart = editing ? fitPanel.values.extra : undefined;
  releasedOriginal = editing && !!fitPanel.values.released;
  if (sewnDart || releasedOriginal) {
    const plan = waistcoatPlan(garment.plan, garment.waistcoatBlock!, fitPanel.values);
    mesh = buildMesh(plan, {}, resolution);
    meshSource = 'live';
  }
  if (editing && holdingFit && positions && previous && previous !== mesh) {
    positions = transferWaistcoatPose(previous, mesh, positions);
  }
  fitting = editing ? waistcoatFit(mesh, garment.waistcoatBlock!) : undefined;
  fitPanel.configure(fitting ? garment.waistcoatBlock : undefined);
  if (fitting && hasAlteration(fitPanel.values)) mesh = fitting.cut(fitPanel.values);
  drawingCache = undefined;
  flat = null;
  buttonLabel.data = mesh.flyOpening ? 'Button fly' : 'Button front';
  buttonFrontRow.hidden = embedded || (garment.family !== 'torso' && !mesh.flyOpening) ||
    !mesh.seams.some(s => s.join === 'fastening' && s.pairs.length);
  buttonHint.textContent = peer ? 'Turn off Compare figures' : outfit.length !== 1 ? 'Single garment only'
    : fitting ? 'Unavailable in pattern editor' : '';
  buttonFront.disabled = !!buttonHint.textContent;
  buttonLayout = frontButtons(garment, mesh, buttonFront.disabled || buttonFrontRow.hidden ? false : outfit[0]!.buttoned);
  syncButtonFront();
  if (!buttonFront.disabled) buttonHint.textContent = mesh.flyOpening ? 'Concealed buttons. The waistband stays fastened.' : buttonHelp;
  peer?.configure(solveState());
  seamStrips = stripsOf(mesh);
  bandRow.style.display = mesh.braces.length || mesh.panels.some((p) => p.startsWith('waistband')) ? '' : 'none';
  collarRow.hidden = embedded || !!peer || outfit.length !== 1 || !!fitting || !mesh.folds.collar?.length;
  collarUp.checked = !collarRow.hidden && !!outfit[0]!.collarUp;
  const faceLayers = canvasLayers(garment, mesh);
  const jacket = jacketLayers(mesh, garment.key === 'mtoc-lounge-jacket', collarUp.checked, !!garment.canvas && controls.collarMM > 0);
  freeRoll = jacket.freeRoll;
  turnedCloth = jacket.faced?.map((f, v) => f || jacket.collarLayer?.[v] ? 1 : 0);
  const stack = garment.canvas && canvasStack(mesh, faceLayers, controls);
  const hasCollar = !!stack && mesh.panels.some(collarCanvas);
  bodyCanvas.row.style.display = chestCanvas.row.style.display = canvasRow.style.display;
  collarCanvasRow.row.style.display = hasCollar ? '' : 'none';
  document.getElementById('collar-canvas-key')!.hidden = !hasCollar || !controls.collarMM;
  const layout = clothLayout(mesh, garment.grain, garment.plan.units === 'cm' ? 1 / CM_PER_IN : 1, garment.waist, garment.sleeveMatch);
  facing = garment.facing && jacket.rollAngle ? cutFacings(mesh, garment.facing, jacket.rollAngle, layout.point) : undefined;
  if (facing && garment.canvas && controls.canvasMM) {
    // Only space the facing away from the shell where the cut actually
    // contains canvas. The chest piece stops at the roll line.
    const backed = new Uint8Array(mesh.panelOf.length);
    mesh.faces.forEach((v, k) => {
      const t = Math.floor(k / 3);
      if (faceLayers[t] && facing!.shellFaces[t]) backed[v] = 1;
    });
    const inches = controls.canvasMM / (10 * CM_PER_IN);
    facing = { ...facing, interlining: Float32Array.from(facing.source, v => backed[v]! * inches) };
  }
  const fallEdges = garment.key === 'mtoc-lounge-jacket' && jacket.neckline
    ? collarFallStrips(mesh, jacket.neckline, 1) : [];
  topcollar = jacket.faced && cutTopcollar(mesh, jacket.faced, layout.uv);
  finishCollar = undefined;
  const collarDraft = topcollar && jacket.collarLayer && collarPattern(mesh, jacket.collarLayer, topcollar);
  const blank = collarDraft && trimBlank(mesh, collarDraft);
  if (topcollar) {
    const layer = jacket.collarLayer;
    const rows = collarDraft?.sides.map(s => s.hem) ?? fallEdges.map(s => s.vertices);
    topcollar = { ...topcollar, fallEdges: rows,
      ...(hasCollar && { interlining: new Float32Array(topcollar.source.length).fill(controls.collarMM / (10 * CM_PER_IN)) }) };
    if (collarDraft && layer) finishCollar = pose => {
      const locked = new Set(collarDraft.locked);
      for (const grip of grips) for (const v of grip.vertices) locked.add(v);
      const pattern = { ...collarDraft, locked };
      const blocked = garment.plan.peakedLapel || pattern.raglan
        ? blockPeakCollar(mesh, layer, pattern, pose, garment.form) : pose;
      const fit = fitCollar(mesh, layer, pattern, blocked);
      // Apply the wider cut to the felt only. Keep the original pattern
      // and pose cache intact for repeat fittings and other figures.
      const felt = blank && trimBlank(mesh, collarDraft, fit.cut);
      const paper = felt?.material ?? fit.cut;
      const uv = layout.uv.slice();
      for (const v of collarDraft.vertices) uv.set(layout.point(mesh.panelOf[v]!, {
        x: paper[2*v]!, y: paper[2*v+1]!,
      }), 2*v);
      clothUV = { ...layout, uv };
      flat = null;
      topcollar!.match(fit.positions);
      drawingCache = undefined;
      readout.textContent += '\nAuto collar · ' + fit.width.toFixed(1) + ' mm extra fall at widest point' +
        (blank ? ' · Universal bias undercollar' : '');
      return fit.positions;
    };
  }
  const facingFaces = facing && topcollar
    ? facing.shellFaces.map((v, i) => v | topcollar!.shellFaces[i]!)
    : facing?.shellFaces ?? topcollar?.shellFaces;
  clothUV = layout;
  if (!embedded) renderPieces();
  listGuesses(garment.figures);
  // Live figure and pattern edits change dressing landmarks and rest coordinates.
  // Rebuild from the current cut for a fresh solve, never from preview positions.
  function preparePhysicalSetup(updateDisplay = false) {
    const initial = resume || wedge || trial || sleevePreview || sleeveCompare || stage || length || sewnDart || releasedOriginal || custom ? undefined : sharedTrouserForm ? cut?.outfit ?? cut?.single : cut?.single;
    // Dressing landmarks use intact seam runs, even after a partial release.
    // Only surviving stitches go into the live solver and render strips.
    const intact = resume && cuts.length ? { ...mesh, seams: cuts[0]!.mesh.seams } : mesh;
    const { start, pins, pleatOf } = initial ?? dress(garment.family, intact, garment.form, garment.waist, useLocalLap(garment));
    const startM = Float32Array.from(start, (v) => v * IN);
    const coat = hasCoatSleeves(mesh);
    const underlayers = worn.map((item, i) =>
      coat || worn.slice(i + 1).some(outer => outer.coat) ? item.fitUnderCoat() : item.shell);
    for (const {braces} of worn) if (braces) underlayers.push({
      positions: braces.positions.map(x => x*IN), faces: braces.faces, clearance: .0015,
    });
    const sleeved = underlayers.slice().reverse().find(shell => shell.sleeve);
    if (sleeved) threadSleeves(shellOf(startM), sleeved);
    const panelOfFace = (t: number) => mesh.panels[mesh.panelOf[mesh.faces[3 * t]!]!]!;
    const canvasRigidity = canvasBending(controls.canvas, controls.canvasMM);
    const lounge = garment.key === 'mtoc-lounge-jacket';
    // Effective bending of the assembled chest shield. The lounge
    // needs more support across the hollow below the shoulder.
    const chestBending = lounge ? 5 : CHEST_PIECE;
    const chestRigidity = canvasRigidity + CANVAS_BENDING * (chestBending - 1) * (controls.chestMM / CANVASES.chestMM.mm) ** 3;
    const collarRigidity = 2 + (controls.collarBending - 2) * (controls.collarMM / CANVASES.collarMM.mm) ** 3;
    const collarScale = collarRigidity / COLLAR_BENDING;
    const making = trouserMaking(intact, garment, mesh.seams);
    const creaseStrength = making && plainFrontPress(mesh, garment);
    const extraPlies = garment.turnUp ? turnUpPlies(mesh, garment.turnUp) : making?.plies;
    if (making && garment.turnUp) making.plies.forEach((n, t) => extraPlies![t]! += n);
    const sewn = making ? making.seams : mesh.seams;
    const tailoredSleeves = coat && intact.seams.some(coatArmhole);
    const head = mess && tailoredSleeves ? marshHead(intact, controls.rope) : undefined;
    if (updateDisplay) ropeRow.style.display = head ? '' : 'none';
    const roll = head ? (controls.rope ? head : undefined) : tailoredSleeves ? sleeveHeadRoll(intact) : undefined;
    const stays = garment.backStays;
    const neck = stays ? backNeckStay(intact, controls.neckStay) : undefined;
    // The fitting trial bonds the strip at its flat length. Keep the
    // reinforced faces and edge bending, without a separate tensioned tape.
    const scyeWidth = controls.scyeStay;
    const scye = stays ? backScyeStay(intact, scyeWidth, controls.scyeDraw) : undefined;
    const openScyes = crown ? scye?.open : mesh.openScyes;
    const hems = garment.canvas ? hemBands(mesh, garment.key) : undefined;
    if (updateDisplay && crown) {
      crown.setStay(mesh, scye, scyeWidth);
      crownRoll = head;
      appliedRope = controls.rope;
    }
    const stayCoverage = (t: number) => Math.max(neck?.coverage[t] ?? 0, scye?.coverage[t] ?? 0, hems?.linen?.coverage[t] ?? 0);
    // Treat the faced stand as two plies bending together (2³). Carry
    // the support past the last eye so it cannot hinge at that button.
    const row = garment.key === 'mtoc2-naval-cape' && capeButtonLine(mesh);
    const stand = row && bandCoverage(mesh, Float64Array.from(mesh.panelOf, (panel, v) =>
      unmirrored(mesh.panels[panel]!) === 'front' ? row(v) + 1.5 : -1));
    // Model the stay as a bonded second ply, with the canvas bending
    // multiplier. Blend both properties by the area cut on each triangle.
    const faceStiffness = Float32Array.from(faceLayers, (_, t) =>
      making ? 1 + (controls.band - 1) * making.bands.waist.coverage[t]! +
        2 * making.bands.fork.coverage[t]! + making.bands.fly.coverage[t]! + making.bands.pocket.coverage[t]! + .5 * making.bands.bag.coverage[t]!
      : panelOfFace(t).startsWith('waistband') ? controls.band : 1 + stayCoverage(t));
    // Include faces touching the roll line, so there is no unsupported strip along the hinge.
    const f3 = (t: number) => [mesh.faces[3 * t]!, mesh.faces[3 * t + 1]!, mesh.faces[3 * t + 2]!];
    const reinforced = (t: number) => /collar|cuff/.test(panelOfFace(t));
    const stiff = (t: number) => reinforced(t) || f3(t).every((v) => jacket.faced?.[v]);
    const faceBending = Float32Array.from(faceLayers, (l, t) => {
      // Pressed plies bend together but can slide against one another.
      if (making) return 1 + (extraPlies?.[t] ?? 0) + (controls.band - 1) * making.bands.waist.coverage[t]! +
        3 * making.bands.fork.coverage[t]! + 2 * making.bands.fly.coverage[t]! + making.bands.pocket.coverage[t]! + .5 * making.bands.bag.coverage[t]!;
      if (extraPlies?.[t]) return 1 + extraPlies[t]!;
      if (stand && stand.coverage[t]) return 1 + 7 * stand.coverage[t]!;
      // Let the linen move with the skirt like the sewn fly stay.
      if (hems?.linen?.coverage[t]) return 1 + 2 * hems.linen.coverage[t]! + 2 * hems.coverage[t]!;
      if (stayCoverage(t)) return 1 + stayCoverage(t) * (controls.canvas - 1);
      if (roll && roll.bending[t]! > 1) return roll.bending[t]!;
      if (stiff(t)) {
        if (hems) hems.coverage[t] = 0;
        if (shirt) return controls.interfacing;
        if (reinforced(t)) return stack && collarCanvas(panelOfFace(t)) ? collarRigidity : controls.collarBending;
        // The facing moves with the shell. Only the part backed by
        // canvas gains its additional bending resistance.
        return l === 0 ? 2 : 1 + canvasRigidity;
      }
      const coverage = hems?.coverage[t] ?? 0;
      if (coverage) {
        // Effective stiffness fitted to keep the reefer's sloping cuffs open.
        // The plate gives no construction or material for the reinforcement.
        const reinforcedBend = garment.key === 'tc-db-reefer-jacket' && panelOfFace(t).includes('sleeve') ? 40 : 3;
        const base = l === 0 ? 1 : l === 2 ? chestRigidity : canvasRigidity;
        return base + coverage * (reinforcedBend - base);
      }
      // Allow the three plies to slide as the pleat opens. The fold
      // angles themselves have their own stiffness.
      if (shirt && pleatOf && f3(t).some(v => pleatOf[v])) return 6;
      return l === 0 ? 1 : l === 2 ? chestRigidity : canvasRigidity;
    });
    if (head) {
      // The bias canvas supports the body up to the attachment.
      for (let t=0; t<faceBending.length; t++) {
        const cover = f3(t).reduce((sum,v) => sum+head.canvas[v]!,0)/3;
        faceBending[t]! += 25 * cover;
      }
    }
    if (updateDisplay) {
      neckStayRow.style.display = scyeStayRow.style.display = stays ? '' : 'none';
      document.getElementById('neck-key')!.hidden = !neck;
      scyeDrawRow.style.display = scye ? '' : 'none';
      document.getElementById('scye-key')!.hidden = !scye;
      document.getElementById('roll-key')!.hidden = !roll;
      document.getElementById('structure-label')!.textContent = stays || making || hems?.linen ? 'Show structure and interfacing only' : 'Canvas and shoulder pads only';
      pocketOpenings = making?.openings;
      document.getElementById('tail-key')!.hidden = !hems?.linen;
      document.getElementById('trouser-key')!.hidden = !making;
      interlining = garment.canvas || neck || scye || making ? canvasView(mesh, garment, roll, hems, neck, scye, controls, making?.bands) : undefined;
      const available = !!interlining || !!garment.form.unpadded || worn.some(layer => layer.structure);
      document.getElementById('structure')!.hidden = !available;
      if (!available && structureBox.checked) setStructure(false);
      document.getElementById('hem-key')!.hidden = !(hems ?? making?.bands.hem)?.coverage.some(Boolean);
    }
    const fastening = mesh.seams.filter((s) => s.join === 'fastening');
    let inverseTakeUp = tailoredSleeves ? sleeveHeadShape(intact, scye?.scale) : undefined;
    if (lounge && inverseTakeUp && controls.chestMM > 0) shapeLoungeChest(mesh, faceLayers, inverseTakeUp);
    if (!blank && inverseTakeUp && topcollar && jacket.collarLayer && controls.collarMM) {
      shapeCollar(mesh, garment.key, jacket.collarLayer, inverseTakeUp);
    }
    if (garment.ironwork) ironEdges(mesh, garment.ironwork, inverseTakeUp ??= new Float32Array(mesh.faces.length));
    const grainRotation = undercollarGrain(mesh, garment.key);
    const radius = garment.form.levels.nape.girth / (2 * Math.PI);
    const rollSet = !collarUp.checked && grainRotation && jacket.collarLayer && controls.collarMM > 0
      ? undercollarRoll(mesh, radius, !!blank) : undefined;
    if (rollSet && jacket.collarLayer) {
      softenStand(mesh, jacket.collarLayer, faceBending);
      if (blank) {
        easeLoungeCollar(mesh, jacket.collarLayer, faceStiffness, faceBending);
        inverseTakeUp ??= new Float32Array(mesh.faces.length);
        // Both hacking collars carry most of the shoulder length in the cut.
        // D24 needs a little extra to clear the neck without lifting the points.
        const fallStretch = garment.key === 'cpg-hacking-jacket' ? 0
          : garment.key === 'cpg-semi-fitting-hacking-jacket' ? 0.1 : 1;
        pressBlank(mesh, jacket.collarLayer, blank, radius, inverseTakeUp, jacket.paddedShape, faceBending, fallStretch);
      }
    }
    // The shaping springs must yield with the softer bias stand.
    const neckScale = blank && rollSet ? collarScale * 0.05 : collarScale;
    const setup = {
      ...(grainRotation && { grainRotation }),
      ...(rollSet && { undercollarRoll: rollSet }),
      sharedTrouserForm,
      ...(figureInput && { figureInput }),
      underlayers,
      ...(mesh.braces.length && { bracePairs: bracePairs(mesh) }),
      rest: Float64Array.from(mesh.rest, (v) => v * IN),
      start: resume?.positions ?? startM,
      alreadyDressed: !!resume,
      faces: mesh.faces,
      panelOf: mesh.panelOf,
      ...(stack ? {
        interliningDensity: stack.density,
        formLoft: roll ? stack.loft.map((depth, v) => depth + roll.loft[v]!) : stack.loft,
      } : roll && { formLoft: roll.loft }),
      ...(inverseTakeUp && { inverseTakeUp }),
      ...(scye && { stayScale: scye.scale }),
      // The sleeved fit already carries curvature along the stitch line.
      ...(openScyes?.length && { openScyes }),
      ...(((canCrop && !trial?.pitch) || tailoredSleeves) && { formEdgeSeeds: shoulderContact(mesh).concat(sleeveContact(mesh), mesh.seams
        .filter(s => s.join === 'armhole' && isCoatFront(s.a) && unmirrored(s.b) === 'topsleeve')
        .flatMap(s => s.pairs.flat())) }),
      ...(tailoredSleeves || scye ? { stayedEdges: [
        ...mesh.seams.filter(s => coatArmhole(s) && (!mess || isCoatFront(s.a)))
          .map(s => s.pairs.map(([body]) => body)),
        ...(mess ? [] : scye?.open ?? []),
      ] } : {}),
      ...(making?.seatLoft && { formEdgeSeeds: making.seatContact, formLoft: making.seatLoft }),
      ...(making && { interliningDensity: making.density, stayedEdges: making.stayedEdges, pocketThreads: making.threads }),
      ...(head && { headStrips: head.strips }),
      ...(head && { rollContacts: head.contacts }),
      seamBending: seamBending(sewn, canCrop ? controls.backSeam : 0, tailoredSleeves,
        shoulderSupport(garment, canvasRigidity), mess),
      stitches: sewn.filter((s) => s.join !== 'fastening').flatMap((s) => s.pairs),
      ties: buttonLayout?.ties ?? fastening.flatMap((s) => s.pairs),
      pins,
      creaseEdges: mesh.creaseEdges,
      ...(creaseStrength && { creaseStrength }),
      faceStiffness,
      ...(extraPlies && { extraPlies }),
      ...jacket,
      // The deep RAF fall reaches the back neck between the shoulder
      // contact regions. Include the back lip of the stand seam as well.
      ...(isRafGreatcoat(garment.key) && jacket.collarShoulders && {
        collarShoulders: [
          ...jacket.collarShoulders,
          ...mesh.seams.filter(s => s.join === 'collar' && s.b.startsWith('back'))
            .flatMap(s => s.pairs.map(([, v]) => v)),
        ],
      }),
      ...(jacket.neckline && hasCollar && controls.collarMM > 0 && {
        collarSet: [
          ...collarSet(mesh, jacket.neckline, garment.form.levels.nape, neckScale, lounge),
          ...(blank && collarDraft ? rollChords(collarDraft, garment.form.levels.nape.a + .08, collarScale) : []),
        ],
        ...(lounge && !blank && { collarStrips: [
          ...loungeStandStrips(mesh, jacket.neckline, collarScale),
          ...fallEdges.map(s => ({ ...s, width: s.width * collarScale })),
        ] }),
      }),
      // Reinforce the stand with the fall when turning the collar. Leave
      // the pad stitching on the fall and the canvas on the chest unchanged.
      ...(canCrop && jacket.faced && { faced: jacket.faced.map((f, v) =>
        unmirrored(mesh.panels[mesh.panelOf[v]!]!) === 'collar' ? 1 : f) }),
      ...(garment.family === 'torso' && { support: torsoSupport(mesh, garment.form, start, tailoredSleeves) }),
      ...(facingFaces && { facingFaces }),
      ...(shirt && { fused: true, sleevePress: sleevePress(mesh),
        facingFaces: Uint8Array.from(faceLayers, (_, t) => Number(reinforced(t))) }),
      ...(pleatOf && { pleatOf }),
      ...(garment.key === 'cpg-plus-fours-trousers' && { hemLayers: hemLayers(mesh, start, garment.form) }),
    };
    return { ...setup, foldEdges: collarUp.checked ? [] : mesh.foldEdges, faceBending };
  }
  const physical = preparePhysicalSetup(true);
  const startM = physical.start;
  const cloth = currentCloth();
  if (!holdingFit) positions = startM;
  function createWorker(input: typeof physical, material: Cloth) {
    return newtonInWorker(girthScale, key, { ...input, quick: quickBox.checked }, material, schedule(), (p) => {
      if (mine !== generation || holdingFit || !validPose(p)) return;
      positions = p;
      scheduleDraw();
    });
  }
  function dressFromPose(pose: Float32Array) {
    drape!.turn?.(pose, mesh.foldSides);
    foldsTurned = neckLetGo = dressed = true;
    pinBand(pose);
    topcollar?.match(pose);
    readout.textContent = report(pose, 0);
  }
  drape = createWorker(physical, cloth);
  if (resume) {
    dressFromPose(resume.positions);
    if (drawNow) draw();
    return;
  }
  if (!embedded && !reference && !compareBox.checked && !quickBox.checked && outfit.length === 1 &&
      !crown && !sleevePreview && !sleeveCompare) {
    const identify = (physical: ReturnType<typeof preparePhysicalSetup>, cloth: Cloth) =>
      poseKey({ key, girthScale, resolution, lay, vent, physical, cloth, schedule: schedule(),
        collarUp: collarUp.checked, panels: mesh.panels, seams: mesh.seams, braces: mesh.braces, folds: mesh.folds, sides: mesh.foldSides,
        waist: garment.waist, form: viewerData[key]!.form });
    const id = identify(physical, cloth);
    function showFull(pose: Float32Array, input: typeof physical, material: Cloth, message: 'Saved full fit' | 'Refined full fit') {
      const next = createWorker({ ...input, start: pose, alreadyDressed: true }, material);
      drape?.destroy();
      drape = next;
      positions = pose;
      holdingFit = running = false;
      settled = true;
      baseline = undefined;
      fitOrigin = message;
      refiningStatus = '';
      dressFromPose(pose);
      positions = finishCollar?.(pose) ?? pose;
      drawingCache = undefined;
      if (fitting) fitPanel.result(fitting.clearance(pose, garment.form), fitKind());
      nameTag.textContent = figureName() + ' · ' + message;
      readout.textContent += '\n' + message + ' · ready for adjustments';
      updateRunButton();
      draw();
      finish?.();
    }
    baseline = id;
    restoreSaved = async () => {
      const hash = await id;
      const pose = hash && await loadPose(hash, startM.length);
      if (!pose || mine !== generation || !running || !drape || grips.length || pendingFit || pendingFigure) return false;
      showFull(pose, physical, cloth, 'Saved full fit');
      return true;
    };
    refineFit = async signal => {
      const input = preparePhysicalSetup();
      const material = currentCloth();
      const hash = await identify(input, material);
      if (signal.aborted) return;
      const saved = hash && await loadPose(hash, input.start.length);
      if (signal.aborted) return;
      if (saved) return showFull(saved, input, material, 'Saved full fit');
      const worker = newtonInWorker(girthScale, key, input, material, schedule());
      const pose = await solveFull(worker, input.start, signal);
      if (signal.aborted) return;
      showFull(pose, input, material, 'Refined full fit');
      if (hash) void savePose(hash, pose);
    };
    refineBox.disabled = false;
  }
  // A pleat is already laid when the band or cuff is attached. Press
  // it from the first step so sewing cannot pull the return back out.
  if (Object.keys(mesh.pleats).length > 0) {
    drape.turn?.(startM, mesh.foldSides);
    foldsTurned = true;
  }
  holdNeck();
  readout.textContent = report(startM, 0);
  if (drawNow) draw();
}

/** A torso garment's neck points held on his shoulders (`neckPoints`), and marked on the view. */
function holdNeck(): void {
  neckMarks = [];
  neckHeld = [];
  if (garment.family !== 'torso' || drape === null) return;
  const neck = neckPoints(mesh, garment.form);
  drape.pin(neck.vertices, Float32Array.from(neck.targets, (v) => v * IN), NECK_PIN);
  for (let k = 0; k < neck.targets.length; k += 6) neckMarks.push([neck.targets[k]!, neck.targets[k + 1]!, neck.targets[k + 2]!]);
  neckHeld = neck.vertices;
}

/** Its own guides fade out over a second release interval. */
const dressedAt = () => schedule().sew + 2 * schedule().release;
let dressed = false;

/**
 * Under Newton, the neck points let go once the garment has its weight: it hangs from his
 * shoulders. Held on, they pull the draft's neck out to the form's: the Müller jacket's back
 * neck 10.5 cm on the form against 8.4 cut, 8.9 let go.
 */
let neckLetGo = false;
function letGoOfNeck(): void {
  neckLetGo = true;
  drape?.pin(neckHeld, new Float32Array(3 * neckHeld.length), 0);
}

/**
 * Under Newton, a lapel and a collar turned once the garment is sewn (`turnFolds`). Turned as
 * they start, the stitches drag them over the shoulder with the front and through it.
 */
let foldsTurned = false;
function turnTheFolds(p: Float32Array, worker: WorkerDrape): Float32Array {
  if (mesh.foldEdges.length === 0 || worker.turn === undefined) return p;
  // Still activate facing stiffness and cloth contact at the end of sewing.
  if (collarUp.checked) {
    worker.turn(p);
    return p;
  }
  const P = Float64Array.from(p, (v) => v / IN);
  const wideLapel = garment.plan.peakedLapel || garment.plan.shawlFacing || garment.key === chesterfield || isRafGreatcoat(garment.key) || garment.key === 'cpg-army-greatcoat' || garment.key === 'mtoc-evening-dress-coat' || /^mtoc-(db-|shawl-)?dinner-jacket$/.test(garment.key);
  turnFolds(mesh, garment.form, P, wideLapel);
  const turned = Float32Array.from(P, (v) => v * IN);
  worker.turn(turned);
  return turned;
}

function updateRunButton() {
  runButton.textContent = running || peerRunning ? 'Pause' : outfit.length > 1 ? 'Run outfit' : 'Run';
  document.querySelector('#drape-caption strong')!.textContent = drapeName(key);
  updateQuality();
  mobileRun.textContent = running || peerRunning ? 'Pause' : 'Run';
  if (!embedded) renderLayers();
}

function run(start: boolean) {
  if (start === running) return;
  if (start) cancelRefinement();
  running = start;
  if (!running) scheduleDraw();
  nameTag.textContent = figureName() + (running ? ' · Running' : ' · Paused');
  if (running && activeLoop !== generation) {
    if (fitOrigin !== 'Adjusted fit') fitOrigin = 'Full fit';
    settled = false;
    if (fitting) fitPanel.measuring();
    const mine = activeLoop = generation;
    void loop(mine).finally(() => { if (activeLoop === mine) activeLoop = undefined; });
  }
}

const editor = figurePanel(document.getElementById('figure-editor')!, (input, figure) => {
  figurePreview = undefined;
  figureInput = input;
  custom = figure;
  customDisplay = figure?.form;
  worn.length = 0;
  figureOnly = false;
  setStructure(false);
  reset();
  run(true);
  updateRunButton();
}, (bare, preview) => {
  figurePreview = preview;
  lastOverlay = undefined;
  if (bare) setStructure(false);
  figureOnly = bare;
  if (!preview) peer?.display(displayState());
  draw();
}, (input, figure) => {
  if (!drape || !dressed || outfit.length !== 1 || garment.family !== 'torso' ||
      holdingFit || fitting || peer || embedded || girthScale !== 1 || structureBox.checked) return false;
  figurePreview = undefined;
  custom = figure;
  customDisplay = figure.form;
  appliedFigure = figureInput = input;
  garment = { ...garment, form: dressFigure(figure.form, viewerData[key]!.form) };
  lastOverlay = undefined;
  baseline = undefined;
  pendingFigure = input;
  liveFigure = true;
  settled = false;
  if (!running) {
    run(true);
    updateRunButton();
  }
  scheduleDraw();
  return true;
}, key => {
  if (key && !shoulderTape) beforeTape = { ...view };
  shoulderTape = key;
  if (key) {
    Object.assign(view, { azimuth: key === 'width' ? Math.PI : -1.43, elevation: 0.12, zoom: 1, panX: 0, panY: 0 });
  } else if (beforeTape) {
    Object.assign(view, beforeTape);
    beforeTape = undefined;
    framed = frameMode();
  }
  lastOverlay = undefined;
});

runButton.onclick = () => {
  if (figureOnly && !running) {
    figurePreview = undefined;
    figureOnly = editor.bare.checked = false;
    editor.clearTape();
    peer?.display(displayState());
    draw();
  }
  const start = !running && !peerRunning;
  peerRunning = start && !!companion;
  peer?.run(start);
  run(start);
  updateRunButton();
};
document.getElementById('reset')!.onclick = () => {
  worn.length = 0;
  reset();
  restoreSaved = undefined;
};

let bandPinned = false;

let braceFit: Braces | undefined;
let showBraces: ReturnType<typeof braceSurface> | undefined;
function pinBraces(P: Float32Array, worker: WorkerDrape): void {
  const straps = fitBraces(mesh, garment, P, worn.some(layer => layer.garment.key === 'muller-basic-shirt'));
  if (!straps) return;
  worker.pin(mesh.braces, straps.targets, straps.stiffness, straps.lengths);
  if (worker === drape) {
    braceFit = straps;
    showBraces = braceSurface(straps);
  }
}

/**
 * How far below the form's waist the band seam goes, inches: where the draft says its waist line
 * is (`DrapeGarment.waist`), against the drafted height of the legs' side of the seam; else 0.
 */
function bandSeamBelowWaist(): number {
  if (garment.waist === undefined) return 0;
  const legs = mesh.seams.filter((s) => s.join === 'waistband').flatMap((s) => s.pairs.map(([, b]) => b));
  return legs.length === 0 ? 0 : garment.waist - legs.reduce((sum, v) => sum + mesh.rest[2 * v + 1]!, 0) / legs.length;
}

/** The band pinned to the form with its seam where the draft puts it: see `BAND_PIN`. Or the braces put on. */
function pinBand(P: Float32Array): void {
  bandPinned = true;
  if (tucked && drape) {
    tuckGuide = tuckTargets(mesh, P, garment.form, 1);
    drape.pin(tuckGuide.vertices, tuckGuide.targets, BAND_PIN);
    return;
  }
  if (drape) pinWaist(P, drape);
}

function pinWaist(P: Float32Array, drape: WorkerDrape) {
  if (garment.key === 'cpg-ski-trousers') {
    const elastic = skiStirrups(mesh, garment.form);
    if (elastic) drape.pin(elastic.vertices, elastic.targets, elastic.stiffness, elastic.lengths);
  }
  if (mesh.braces.length > 0) return pinBraces(P, drape);
  const seam = mesh.seams.filter((s) => s.join === 'waistband').flatMap((s) => s.pairs.map(([a]) => a));
  if (seam.length === 0) return;
  const lower = seam.reduce((sum, v) => sum + P[3 * v + 1]!, 0) / seam.length;
  const lift = (garment.form.levels.waist.y - bandSeamBelowWaist()) * IN - lower;
  const band: number[] = [];
  mesh.panels.forEach((label, pi) => {
    if (!label.startsWith('waistband')) return;
    for (let v = 0; v < mesh.panelOf.length; v += 1) if (mesh.panelOf[v] === pi) band.push(v);
  });
  drape.pin(band, bandTargets(garment.form, P, band, lift), BAND_PIN);
  if (mesh.fallBelowKnee) {
    const { vertices, targets } = garterTargets(garment.form, P, mesh, garterHeight(garment.form));
    drape.pin(vertices, targets, BAND_PIN);
  }
}

/**
 * Settled: once the schedule's last stage has run, no point of the cloth moves further than
 * this in a step, for `SETTLED_STEPS` steps running; the run then stops itself. Guessed. A
 * hung trouser never gets under 1/64in: it creeps 3/128in a step at the back hem and at the
 * fishtail's top, where it touches the form, so the readout names where the largest move is.
 */
const SETTLED_MOVE = IN / 32;
const SETTLED_STEPS = 5;
/** Steps an edited garment gets to settle in place before it is draped afresh. A pattern edit can move the whole front. */
const ADJUST_STEPS = 35;

/** The furthest any point moved between `a` and `b` (x,y,z per vertex), and which vertex. */
function largestMove(a: Float32Array, b: Float32Array): { by: number; at: number } {
  let most = 0;
  let at = 0;
  for (let i = 0; i < a.length; i += 3) {
    const d = (a[i]! - b[i]!) ** 2 + (a[i + 1]! - b[i + 1]!) ** 2 + (a[i + 2]! - b[i + 2]!) ** 2;
    if (d > most) [most, at] = [d, i / 3];
  }
  return { by: Math.sqrt(most), at };
}

// The sleeve editor keeps the original topology and previews a smooth rest-shape
// deformation on the dressed mesh. The latest pointer sample replaces older ones.
const sleevePreview = new URLSearchParams(location.search).has('sleeve-preview');
const sleeveCompare = new URLSearchParams(location.search).has('sleeve-compare');
let easeTimer: number | undefined;
let easeRevision = 0;
let presetRevision = -1;
function sewCrown(cut: DrapeMesh) {
  reset(undefined, false, true, undefined, cut);
  run(true);
  updateRunButton();
}
let easeWorker: Worker | undefined;
let sleevePose: ClothPose | undefined;
let bodicePose: ClothPose | undefined;
const ropeFits = new WeakMap<DrapeMesh, RopeFits>();
let appliedRope = controls.rope;
function rememberRope(pose: Float32Array) {
  if (!crown || crown.bodiceOnly) return;
  const fits = ropeFits.get(mesh) ?? new RopeFits();
  ropeFits.set(mesh, fits);
  fits.remember(appliedRope, pose);
  crown.setPrevious(fits.previous === undefined ? undefined : biteLabel(fits.previous));
}
let compareCrown = false;
let originalCrown: Surface | undefined;
let rake = -1;
let crownRoll: ReturnType<typeof marshHead> | undefined;
const crownLayers = new WeakMap<Surface, { sleeve: Surface; body: Surface; mapped?: Surface; foundation?: Surface }>();
const crown = key === 'cpg-mess-jacket' && outfit.length === 1 && params.size === 0 &&
  new URLSearchParams(location.search).has('sleeve-fit') ? crownPanel(root, (distribution, preset) => {
    const revision = ++easeRevision;
    if (preset) presetRevision = revision;
    window.clearTimeout(easeTimer);
    easeTimer = window.setTimeout(() => {
      if (!positions) return;
      if (!easeWorker) {
        easeWorker = new Worker(new URL('./crownWorker.ts', import.meta.url), { type: 'module' });
        easeWorker.onmessage = ({ data }: MessageEvent<{ revision: number; pose: ClothPose; error?: string }>) => {
          if (data.revision !== easeRevision) return;
          easeTimer = undefined;
          if (data.error) return crown?.status(data.error);
          if (data.revision === presetRevision) {
            // Display the old fit mapped to the new vertices while the
            // preset is sewn, independent of the previous ease or roll.
            positions = data.pose.positions;
            sewCrown(data.pose.mesh);
          } else resumeFitting(data.pose);
          crown?.status('Settling…');
        };
        easeWorker.onerror = () => {
          easeWorker?.terminate();
          easeWorker = undefined;
          crown?.status('Unable to refit. Adjust a slider to retry.');
        };
      }
      // Keep the displayed pose still during remeshing. Newer edits supersede
      // work in flight, and only the latest result starts a cloth worker.
      run(false);
      const { plan, creases, folds, pleatFolds, fine } = garment;
      easeWorker.postMessage({ revision, mesh, positions, distribution,
        pattern: { plan, creases, folds, pleatFolds, ...(fine && { fine }) } } satisfies CrownRequest);
    }, 160);
  }, compare => {
    compareCrown = compare;
    draw();
  }, () => {
    rake = -rake;
    draw();
  }, bodiceOnly => {
    // The open armhole needs its own solve from the undressed pattern.
    if (bodiceOnly) sleevePose = { mesh, positions: positions!.slice() };
    else if (settled) bodicePose = { mesh, positions: positions!.slice() };
    const saved = bodiceOnly ? bodicePose : sleevePose;
    reset(undefined, true, false, saved);
    if (saved) {
      settled = true;
      crown?.status('Settled');
    } else {
      crown?.status('Settling bodice…');
      run(true);
    }
    updateRunButton();
  }, draw, ropeRow) : undefined;
if (crown) {
  quickBox.checked = false;
  crown.setRope(controls.rope,showBite(),false);
}
if (sleeveCompare) root.classList.add('sleeve-preview');
let pendingSleeve: { originals: SleeveCurvePath[]; curves: SleeveCurvePath[] } | undefined;
if (sleevePreview) {
  root.classList.add('sleeve-preview');
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'sleeve-curves') return;
    pendingSleeve = event.data;
    if (dressed && drape && !running) run(true);
  });
}
function sleeveStatus(text: string) { if (sleevePreview || sleeveCompare) window.parent.postMessage({type:'sleeve-status', text}, location.origin); }

// Independent dressing state: none of the intermediate poses may touch the
// displayed garment. Mirror the single-garment stages of the interactive loop.
async function solveFull(worker: WorkerDrape, start: Float32Array, signal: AbortSignal) {
  const stop = () => worker.destroy();
  signal.addEventListener('abort', stop, { once: true });
  try {
    const pleated = Object.keys(mesh.pleats).length > 0;
    if (pleated) worker.turn?.(start, mesh.foldSides);
    let neck = garment.family === 'torso' ? neckPoints(mesh, garment.form) : undefined;
    if (neck) worker.pin(neck.vertices, Float32Array.from(neck.targets, v => v * IN), NECK_PIN);
    let sewn = false;
    let last: Float32Array | undefined;
    let still = 0;
    // Bound unattended work when a loose edge keeps fluttering.
    for (let step = 0; step < 300; step++) {
      let p = await worker.stepAndPositions();
      signal.throwIfAborted();
      if (!p.every(Number.isFinite)) throw new Error('Invalid full fit');
      if (!sewn && worker.time >= schedule().sew) {
        if (!pleated) p = turnTheFolds(p, worker);
        if (key === 'muller-basic-shirt') {
          liftShirtCollar(mesh, garment.form, p);
          worker.turn?.(p);
        }
        pinWaist(p, worker);
        sewn = true;
      }
      if (neck && worker.time >= schedule().sew + schedule().release) {
        worker.pin(neck.vertices, new Float32Array(3 * neck.vertices.length), 0);
        neck = undefined;
      }
      still = worker.time > dressedAt() && last && largestMove(last, p).by < SETTLED_MOVE ? still + 1 : 0;
      if (still >= SETTLED_STEPS) return p;
      last = p;
    }
    throw new Error('Full fit did not settle in 300 steps');
  } finally {
    signal.removeEventListener('abort', stop);
    worker.destroy();
  }
}

// A bad vertex can invalidate a whole draw, and NaN distances look stationary
// to largestMove. Keep the last drawable pose until the next one is complete.
function validPose(p: Float32Array) {
  return p.length === mesh.panelOf.length * 3 && p.every(Number.isFinite);
}

async function loop(mine: number): Promise<void> {
  const restore = restoreSaved;
  restoreSaved = undefined;
  if (restore && await restore()) return;
  let last: Float32Array | null = null;
  let still = 0;
  let adjustmentSteps = 0;
  while (running && mine === generation && drape !== null) {
    const interactive = !!(pendingFigure || pendingFit || pendingSleeve || adjustmentPending || (drag && !drag.grip.pending) || stroke);
    if (pendingSleeve && dressed) {
      const change = pendingSleeve; pendingSleeve = undefined;
      try {
        const rest = sleeveCurveFit(mesh, change.originals, change.curves);
        drape.fitting.preview(Float64Array.from(rest, x => x * IN));
        drape.fitting.commit();
        adjustingPattern = adjusting = true; adjustmentPending = true;
        sleeveStatus('Updating the cloth…');
      } catch { sleeveStatus('Change too large for the current mesh; try a smaller adjustment.'); }
    }
    if (pendingFigure) {
      drape.adjustFigure(pendingFigure);
      pendingFigure = undefined;
      last = null;
      still = adjustmentSteps = 0;
    }
    if (pendingFit && fitting && dressed) {
      const next = fitting.cut(pendingFit);
      pendingFit = undefined;
      drape.fitting.preview(Float64Array.from(next.rest, x => x * IN));
      displayCut(next);
      holdingFit = false;
      adjustingPattern = adjusting = true;
      adjustmentSteps = still = 0;
      last = null;
    }
    const changed = adjustmentPending;
    if (changed) {
      if (adjusting) drape.adjustCloth(currentCloth());
      adjustmentPending = false;
      adjustmentSteps = 0;
      still = 0;
      last = null;
    }
    let p: Float32Array;
    try {
      if (positions) {
        for (const pin of grips) {
          if (!pin.pending) drape.pin(pin.vertices, gripStep(positions, pin.vertices, pin.target, pin === drag?.grip), 300);
        }
        if (hands.length) {
          drape.smooth(hands);
          hands = [];
          handOn = HAND_STEPS;
        } else if (handOn && !stroke && --handOn === 0) {
          drape.smooth();
          still = 0;
        }
      }
      p = await drape.stepAndPositions(interactive);
      if (mine !== generation) return;
      if (adjustmentPending) continue;
      if (!validPose(p)) {
        if (adjusting) {
          reset(undefined, true, !!fitting);
          run(true);
          updateRunButton();
          return;
        }
        throw new Error('Invalid cloth positions. Showing the last valid fit. Reset to restart.');
      }
    } catch (e) {
      if (mine !== generation) return;
      crown?.status(String(e));
      readout.textContent = String(e);
      running = false;
      nameTag.textContent = figureName() + ' · Stopped';
      updateRunButton();
      finish?.();
      return;
    }
    if (!foldsTurned && drape.time >= schedule().sew) {
      p = turnTheFolds(p, drape);
      foldsTurned = true;
    }
    if (!holdingFit) positions = p;
    if (!bandPinned && drape.time >= schedule().sew) {
      if (key === 'muller-basic-shirt') {
        liftShirtCollar(mesh, garment.form, p);
        drape.turn?.(p);
      }
      pinBand(p);
    }
    if (!neckLetGo && drape.time >= schedule().sew + schedule().release) letGoOfNeck();
    if (!dressed && drape.time >= dressedAt()) {
      dressed = true;
      crown?.status('Settling…');
      sleeveStatus(sleeveCompare ? 'Settling…' : 'Drag a curve handle to update the cloth');
      if (!peer && outfit.length === 1 && !fitting) {
        buttonHint.textContent = buttonHelp;
        buttonFront.disabled = false;
      }
      if (topcollar) {
        topcollar.match(p);
        drawingCache = undefined; // New stripe coordinates on the fall.
      }
    }
    if (gripChanged) { last = null; still = 0; gripChanged = false; }
    const scheduled = drape.time > dressedAt();
    const moved = last !== null && last.length === p.length ? largestMove(last, p) : null;
    still = scheduled && moved !== null && moved.by < SETTLED_MOVE ? still + 1 : 0;
    last = p;
    if (adjusting && running && !(adjustingPattern && drape.fitting.previewing) && still < SETTLED_STEPS) {
      adjustmentSteps++;
      if ((changed && drape.diagnostics().maxSpeed === 0) || adjustmentSteps >= ADJUST_STEPS) {
        reset(undefined, true, !!fitting);
        run(true);
        updateRunButton();
        return;
      }
    }
    const where = moved === null ? '' : `, on the ${mesh.panels[mesh.panelOf[moved.at]!]}, ${formatInches(p[3 * moved.at + 1]! / IN)} up`;
    readout.textContent = report(p, drape.time) + (moved === null ? '' : `\nlargest move this step: ${formatInches(moved.by / IN, 128)}${where}`);
    if (liveFigure) readout.textContent += '\nLive figure · Apply & drape for a fresh solve';
    if (adjusting) readout.textContent += '\nAdjusted in place · Reset then Run for a fresh drape';
    // Settle the outer trousers first, then release the blousing guides.
    // Never report a settled outfit or start the next layer mid-drop.
    if (pendingTuck && (pendingTuck.dropping || still >= SETTLED_STEPS ||
        (worn.length + 1 < outfit.length && drape.time >= 5))) {
      const tuck = pendingTuck;
      const shirt = worn[tuck.index]!;
      if (!tuck.dropping) {
        const tail = seatTuck(tuck.guide,p,garment.form);
        tuck.solver.pin(tail.vertices,tail.targets,BAND_PIN);
        const free = tuck.guide.release;
        tuck.solver.pin(free,new Float32Array(3*free.length),0);
        if (braceFit) {
          tuck.grip = shirtUnderBraces(braceFit,p,shirt.shell.positions,garment.form,tail.vertices);
          tuck.solver.pin(tuck.grip.vertices,tuck.grip.targets,BAND_PIN);
        }
        tuck.dropping = true;
        updateRunButton();
      }
      const trouserReport = readout.textContent;
      while (running && tuck.still < SETTLED_STEPS) {
        let next: Float32Array;
        try {
          next = await tuck.solver.stepAndPositions();
          if (!next.every(Number.isFinite)) throw new Error('Shirt failed to settle');
        } catch (e) {
          if (mine !== generation) return;
          running = false;
          readout.textContent = String(e);
          updateRunButton();
          return;
        }
        if (mine !== generation) return;
        const movement = largestMove(shirt.shell.positions,next);
        tuck.still = movement.by < SETTLED_MOVE ? tuck.still + 1 : 0;
        readout.textContent = trouserReport + '\nSettling tuck · largest shirt movement ' + formatInches(movement.by / IN,128);
        shirt.shell.positions.set(next);
        shirt.refresh();
        scheduleDraw();
      }
      if (!running) return;
      if (tuck.grip) {
        tuck.grip.seat(shirt.shell.positions);
        shirt.refresh();
      }
      tuck.solver.destroy();
      pendingTuck = undefined;
      readout.textContent = trouserReport + '\nShirt settled at the trouser waist';
    }
    // A loose end can keep fluttering. Bound the wait for each inner layer.
    if (running && worn.length + 1 < outfit.length && (still >= SETTLED_STEPS || drape.time >= 5) && p.every(Number.isFinite)) {
      positions = finishCollar?.(p) ?? p;
      advance(true);
      return;
    }
    // A stationary pointer can leave the solver apparently settled while the
    // user is still holding the cloth. Keep it ready for the next movement.
    if (still >= SETTLED_STEPS && !pendingFit && !pendingFigure && (!drag || drag.grip.pending) && !stroke && !hands.length && !handOn) {
      const finished = finishCollar?.(p) ?? p;
      positions = finished;
      const save = fitOrigin === 'Adjusted fit' ? undefined : baseline;
      if (adjusting || liveFigure || grips.length) fitOrigin = 'Adjusted fit';
      holdingFit = adjustingPattern = adjusting = false;
      settled = true;
      baseline = undefined;
      if (save && p.every(Number.isFinite)) {
        void save.then(async hash => {
          if (!hash) return;
          const persisted = await savePose(hash, p);
          if (mine === generation && settled && positions === finished) {
            readout.textContent += persisted ? '\nFull fit saved locally' : '\nFull fit saved for this tab';
          }
        });
      }
      if (crown && easeTimer === undefined) {
        rememberRope(finished);
        if (!originalCrown) {
          draw();
          originalCrown = liveSurface;
          crown.ready(mesh);
        }
        if (easeTimer === undefined) crown.status('Settled');
      }
      sleeveStatus('Settled · drag a handle to update');
      if (!previewMesh && bookStandard && !embedded) {
        window.requestIdleCallback?.(() => { previewMesh ??= sampleForm(outfitForm); });
      }
      if (liveFigure) {
        liveFigure = false;
        drawnForm = null;
      }
      if (fitting) fitPanel.result(fitting.clearance(p, garment.form), fitKind());
      running = false;
      nameTag.textContent = figureName() + ' · Settled';
      updateRunButton();
      scheduleRefinement();
      finish?.();
      readout.textContent += `\nsettled: no point moved ${formatInches(SETTLED_MOVE / IN, 128)} in ${SETTLED_STEPS} steps`;
    }
    if (running) { if (!holdingFit) scheduleDraw(); }
    else draw();
  }
}

// ---------------------------------------------------------------------------
// WHAT A TAILOR READS OFF IT
// ---------------------------------------------------------------------------

/** A stitch further apart than this counts as open. */
const OPEN = 0.5;

function report(P: Float32Array, t: number): string {
  const at = (v: number) => ({ x: P[3 * v]! / IN, y: P[3 * v + 1]! / IN, z: P[3 * v + 2]! / IN });
  const hung = (vs: readonly number[]): number => {
    let s = 0;
    for (let k = 1; k < vs.length; k += 1) {
      const a = at(vs[k - 1]!);
      const b = at(vs[k]!);
      s += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    return s;
  };
  const flat = (vs: readonly number[]): number => {
    let s = 0;
    for (let k = 1; k < vs.length; k += 1) {
      const a = vs[k - 1]!;
      const b = vs[k]!;
      s += Math.hypot(mesh.rest[2 * b]! - mesh.rest[2 * a]!, mesh.rest[2 * b + 1]! - mesh.rest[2 * a + 1]!);
    }
    return s;
  };
  const lines: string[] = [`${t.toFixed(2)} s simulated, ${mesh.rest.length / 2} mesh points`,
    ...(custom && figureInput !== sharedInput ? ['Custom figure · unchanged garment cut', 'Original cut details'] : []), ...(garment.drafted === undefined ? [] : [garment.drafted])];
  if (pocketOpenings?.size) lines.push('Canvassed waist · stayed fork and fly · 6½″ side pockets with bags' + (garment.turnUp ? '' : garment.key === 'cpg-ski-trousers' ? ' · trial ½″ ankle facing' : ' · 2″ hem turning'));
  if (mesh.flyOpening && buttonLayout) lines.push(`Button fly · ${buttonLayout.closed.filter(Boolean).length} of ${buttonLayout.closed.length} fastened · right button catch`);
  if (garment.turnUp) lines.push('Permanent turn-ups · ' + formatInches(garment.turnUp[0]) + ' cuff · ' + formatInches(garment.turnUp[2]) + ' inlay');
  const gap = (s: MeshSeam): number => {
    let g = 0;
    for (const [a, b] of s.pairs) {
      if (s.join === 'sideSeam' && pocketOpenings?.has(a)) continue;
      const p = at(a);
      const q = at(b);
      g = Math.max(g, Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z));
    }
    return g;
  };
  // A seam and its mirror read as one: its length on the flat pattern and measured along the
  // cloth as it hangs on the form, off the right side; the widest gap off both. On the form
  // longer than on the pattern is the cloth stretched along that seam.
  lines.push('', `${'seam'.padEnd(28)} ${'pattern'.padStart(9)} ${'hung'.padStart(9)} ${'gap'.padStart(8)}`);
  const named = new Map<string, MeshSeam[]>();
  for (const s of mesh.seams) {
    if (s.join === 'fastening' && buttonLayout) {
      const pairs = buttonLayout.ties.filter(([v]) => mesh.panels[mesh.panelOf[v]!] === s.a);
      if (!pairs.length) continue;
      named.set(words('fastening ' + unmirrored(s.a)), [{ ...s, pairs }]);
      continue;
    }
    const a = unmirrored(s.a);
    const b = unmirrored(s.b);
    const name = words(a === b ? `${s.join} ${a}` : `${s.join} ${a}–${b}`);
    named.set(name, [...(named.get(name) ?? []), s]);
  }
  for (const [name, seams] of named) {
    const side = seams[0]!.join === 'garter'
      ? seams.filter(s => s.a === 'garter').flatMap(s => s.pairs.map(([a]) => a))
      : seams[0]!.pairs.map(([a]) => a);
    const g = Math.max(...seams.map(gap));
    const lengths = seams[0]!.join === 'fastening' ? `${'·'.padStart(9)} ${'·'.padStart(9)}` : `${len(flat(side)).padStart(9)} ${len(hung(side)).padStart(9)}`;
    lines.push(`${name.padEnd(28).slice(0, 28)} ${lengths} ${len(g).padStart(8)}`);
  }
  const band = mesh.seams.filter((s) => s.join === 'waistband');
  if (band.length > 0) {
    const lower = (s: MeshSeam) => s.pairs.map(([a]) => a);
    const girth = band.reduce((sum, s) => sum + hung(lower(s)), 0);
    const cut = band.reduce((sum, s) => sum + flat(lower(s)), 0);
    const ys = band.flatMap(lower).map((v) => at(v).y);
    const y = ys.reduce((a, b) => a + b, 0) / ys.length;
    const above = y - garment.form.levels.waist.y;
    lines.push('', `waistband round ${len(girth)} hung, ${len(cut)} on the pattern`, `waistband lower edge ${len(Math.abs(above))} ${above < 0 ? 'below' : 'above'} the waist`);
    if (bandPinned) lines.push(`waistband pinned at ${schedule().sew} s, its seam ${len(bandSeamBelowWaist())} below the waist`);
  }
  if (bandPinned && mesh.braces.length > 0) lines.push('', `on Y-back braces at ${schedule().sew} s, ${mesh.braces.length} buttons`);
  if (garment.family === 'trousers') {
    const { front, back } = crotchTape(garment.form, garment.form.levels.waist.y);
    lines.push(`figure, crotch to waist by tape: front ${len(front)}, back ${len(back)}, total ${len(front + back)}`);
    // How far the cloth stands off the form between the crotch and the waist, front and back.
    const { fork, waist } = garment.form.levels;
    for (const [part, label] of [['topside', 'front'], ['underside', 'back']] as const) {
      const ds: number[] = [];
      for (let v = 0; v < P.length / 3; v += 1) {
        if (!mesh.panels[mesh.panelOf[v]!]!.startsWith(part)) continue;
        const p = at(v);
        if (p.y > fork.y && p.y < waist.y) ds.push(garment.form.distance(p));
      }
      ds.sort((a, b) => a - b);
      const mean = ds.reduce((a, b) => a + b, 0) / (ds.length || 1);
      lines.push(`${label} stands off the figure, crotch to waist: average ${len(mean)}, most ${len(ds[ds.length - 1] ?? 0)}`);
    }
  }
  let low = Infinity;
  for (let v = 0; v < P.length / 3; v += 1) low = Math.min(low, at(v).y);
  const inseam = mesh.seams.find((s) => s.join === 'inseam');
  if (inseam !== undefined) {
    // The fork: the top of the inseam, against the form's crotch.
    const top = inseam.pairs.map(([a]) => a).reduce((p, q) => (mesh.rest[2 * q + 1]! > mesh.rest[2 * p + 1]! ? q : p));
    const fork = garment.form.levels.fork;
    const below = fork.y - at(top).y;
    const ahead = at(top).z - fork.z;
    lines.push(`fork ${len(Math.abs(below))} ${below < 0 ? 'above' : 'below'} the crotch, ${len(Math.abs(ahead))} ${ahead < 0 ? 'behind' : 'in front'}`);
  }
  // Each held neck vertex against its mark: behind (-) or in front, below (-) or above.
  neckHeld.forEach((v, k) => {
    const [x, y, z] = neckMarks[k >> 1]!;
    const p = at(v);
    lines.push(`neck point, ${x > 0 ? 'left' : 'right'} ${mesh.panels[mesh.panelOf[v]!]}: ${len(Math.hypot(p.x - x, p.y - y, p.z - z))} from its mark, ${len(Math.abs(p.z - z))} ${p.z < z ? 'behind' : 'in front'}, ${len(Math.abs(p.y - y))} ${p.y < y ? 'below' : 'above'}`);
  });
  lines.push(`lowest point ${low < 0 ? `${len(-low)} through` : `${len(low)} above`} the floor`);
  let open = 0;
  let widest = 0;
  let pocketGap = 0;
  for (const s of mesh.seams) {
    for (const [a, b] of s.pairs) {
      if (s.join === 'fastening' && buttonLayout && !buttonLayout.ties.some(([v,w]) => a === v && b === w)) continue;
      const p = at(a);
      const q = at(b);
      const g = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
      if (s.join === 'sideSeam' && pocketOpenings?.has(a)) {
        pocketGap = Math.max(pocketGap, g);
        continue;
      }
      if (g > OPEN) open += 1;
      widest = Math.max(widest, g);
    }
  }
  if (pocketOpenings?.size) lines.push(`widest pocket opening: ${len(pocketGap)}`);
  let inside = 0;
  let deepest = 0;
  let where = 0;
  for (let v = 0; v < P.length / 3; v += 1) {
    const d = garment.form.distance(at(v));
    if (d < -0.04) inside += 1;
    if (d < deepest) [deepest, where] = [d, v];
  }
  const deep = at(where);
  const fromWaist = deep.y - garment.form.levels.waist.y;
  lines.push(
    `stitches gaping over ${len(OPEN)}: ${open}, widest ${len(widest)}`,
    `points inside the figure: ${inside}, deepest ${len(-deepest)}` +
      (inside > 0 ? `, on the ${mesh.panels[mesh.panelOf[where]!]} ${len(Math.abs(fromWaist))} ${fromWaist < 0 ? 'below' : 'above'} the waist, ${deep.z < garment.form.levels.waist.z ? 'behind' : 'in front'}` : ''),
  );
  return lines.join('\n');
}

function listGuesses(figures: readonly SeamFigure[]): void {
  const list = document.getElementById('guesses')!;
  list.replaceChildren(
    ...figures
      .filter((f) => f.basis === 'guessed')
      .map((f) => {
        const li = document.createElement('li');
        const value = f.unit === 'in' || f.unit === 'cm' ? formatLength(f.value, f.unit) : f.unit === 'x' ? `${f.value}×` : `${f.value}°`;
        li.textContent = `${f.label}: ${value}`;
        li.title = f.why;
        return li;
      }),
  );
}

// ---------------------------------------------------------------------------
// THE VIEW: the form and the cloth lit in WebGL, orbited by dragging
// ---------------------------------------------------------------------------

const longCoat = (key: string) => key.endsWith('-morning-coat') || key.endsWith('-dress-coat') || huntCoat(key) || key === 'cpg-clerical-frock-coat' || key.endsWith('-cape') || key.endsWith('-overcoat');

function lowerGarment(key: string) { return key.endsWith('-trousers') || key.endsWith('-skirt'); }

function frameMode() {
  if (figureOnly) return 'figure';
  const visible = outfit.filter(layer => layer.visible);
  if (visible.some(layer => longCoat(layer.key))) return 'coat';
  return visible.length && visible.every(layer => !lowerGarment(layer.key)) ? 'torso' : 'figure';
}

// Measure the collar and hem once on the initial wrap and again when the
// coat is dressed. A swinging hem mustn't move the camera during fitting.
let coatFrame: { garment: DrapeGarment; dressed: boolean; midY: number; height: number } | undefined;
function frameCoat(garment: DrapeGarment, surface: Surface, dressed: boolean) {
  if (coatFrame?.garment === garment && coatFrame.dressed === dressed) return;
  let low = Infinity, high = -Infinity;
  for (let i = 1; i < surface.positions.length; i += 3) {
    const y = surface.positions[i]!;
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  if (high > low) coatFrame = { garment, dressed, midY: (low + high) / 2, height: high - low };
}

const crownProfile = crown && new URLSearchParams(location.search).has('profile');
const initialView = crown ? { azimuth: crownProfile ? 0 : -Math.PI/2, elevation: 0, zoom: 1, panX: 0, panY: 0 } : sleeveCompare ? { azimuth: -0.31, elevation: 0.12, zoom: 2.4, panX: 0, panY: 120 } : { azimuth: -0.31, elevation: 0.12, zoom: frameMode() === 'torso' ? 1.35 : 1, panX: 0, panY: 0 };
const view = { ...initialView };
let beforeTape: typeof view | undefined;
let figureMesh: Surface;
let snapshot: SnapshotLayer[] = [];
quickLookButton(document.querySelector<HTMLButtonElement>('#quick-look')!, () => snapshot);
let glView: ReturnType<typeof createGlView>;
function prepareGraphics() {
  glView = createGlView(canvas, () => { if (garment) draw(); });
}
// Mobile browsers can reclaim the drawing context while the worker continues.
// Recreate all GPU resources from the current pose, even after the loop stopped.
let graphicsLost = false;
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  graphicsLost = true;
});
canvas.addEventListener('webglcontextrestored', () => {
  prepareGraphics();
  graphicsLost = false;
  drawnForm = null;
  if (positions) draw();
});
const FORM_COLOUR = rgb('#d8cfc4');

function figureKey() {
  return outfit.length > 1 ? 'outfit' : key;
}

function formSurface(form: Form): Surface {
  const ready = !(bookStandard && figureOnly) && !figurePreview && !custom && !embedded && precomputedForm(figureKey());
  const preview = figurePreview ?? (liveFigure ? custom : undefined);
  const source = preview && (previewMesh ??= sampleForm(outfitForm));
  const { positions, faces } = preview && source
    ? { positions: preview.previewPositions(source.positions), faces: source.faces }
    : ready || sampleForm(form);
  const colours = new Float32Array(positions.length);
  for (let v = 0; v < colours.length; v += 3) colours.set(FORM_COLOUR, v);
  return { positions, faces, colours };
}

/**
 * A checkbox for the form and one per piece, both halves: an unticked piece is hung but not
 * drawn, an unticked form neither drawn nor clicked. Kept across drafts by label.
 */
const showBox = document.getElementById('show') as HTMLFieldSetElement;
const FORM_LABEL = 'figure';
const FACING_LABEL = 'lapel facing';
const BRACES_LABEL = 'braces';
const TOPCOLLAR_LABEL = 'topcollar';
let hidden = new Set<string>();
function activePieces() {
  const pieces = [...new Set(mesh.panels.map(unmirrored))];
  if (facing) pieces.push(FACING_LABEL);
  if (mesh.braces.length) pieces.push(BRACES_LABEL);
  if (topcollar) pieces.push(TOPCOLLAR_LABEL);
  return pieces;
}

function renderPieces() {
  function checkbox(label: string, excluded: Set<string>, changed: () => void) {
    const row = document.createElement('label');
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !excluded.has(label) });
    box.onchange = () => {
      if (box.checked) excluded.delete(label);
      else excluded.add(label);
      changed();
    };
    row.append(box, ' ' + label[0]!.toUpperCase() + words(label.slice(1)));
    return row;
  }
  const redraw = () => { peer?.display(displayState()); draw(); };
  showBox.replaceChildren(
    Object.assign(document.createElement('legend'), { textContent: 'Show' }),
    checkbox(FORM_LABEL, hidden, redraw),
  );
  outfit.forEach((layer, i) => {
    const group = document.createElement('details');
    const summary = document.createElement('summary');
    const prefix = outfit.length > 1 ? (i + 1) + ' · ' : '';
    summary.textContent = prefix + drapeName(layer.key);
    const items = document.createElement('div');
    group.append(summary, items);
    showBox.append(group);
    function fill(pieces: string[]) {
      items.replaceChildren(...pieces.map(label => checkbox(label, layer.hidden, () => {
        if (i > worn.length) return;
        worn[i]?.refresh();
        redraw();
      })));
    }
    const queued = i > worn.length;
    group.open = layer.expanded ?? !queued;
    // A queued garment hasn't been triangulated yet. Read the panel names
    // from its pattern only if the user actually opens its group.
    function populate() {
      if (!queued) return fill(worn[i]?.pieces ?? activePieces());
      const pattern = layer.pattern ?? draftLive!(layer.key, undefined, layer.pleats as PleatLay);
      const pieces = [...new Set(pattern.plan.panels.map(p => unmirrored(p.label)))];
      if (pattern.facing) pieces.push(FACING_LABEL);
      if (pattern.plan.ties.some(t => t.join === 'braces')) pieces.push(BRACES_LABEL);
      if (pattern.plan.seams.some(s => s.a.includes('collar') && isCollarCentre(s) && pattern.folds[s.a])) {
        pieces.push(TOPCOLLAR_LABEL);
      }
      fill(pieces);
    }
    if (group.open) populate();
    group.ontoggle = () => {
      if (!group.isConnected) return;
      layer.expanded = group.open;
      if (group.open && !items.childElementCount) populate();
    };
  });
}

/** `faces` (vertex triples) whose vertices all lie on shown pieces. */
function shownFaces(mesh: DrapeMesh, hidden: Set<string>, faces: ArrayLike<number>, source?: number[]): Uint32Array {
  if (!crown && hidden.size === 0) return Uint32Array.from(faces);
  const on = (v: number) => {
    const label = mesh.panels[mesh.panelOf[source?.[v] ?? v]!]!;
    return crown ? !label.endsWith(' mirrored') : !hidden.has(unmirrored(label));
  };
  const kept: number[] = [];
  for (let t = 0; t < faces.length; t += 3) if (on(faces[t]!) && on(faces[t + 1]!) && on(faces[t + 2]!)) kept.push(faces[t]!, faces[t + 1]!, faces[t + 2]!);
  return Uint32Array.from(kept);
}

let facing: Facing | undefined;
let topcollar: ReturnType<typeof cutTopcollar>;
let clothUV: ReturnType<typeof clothLayout>;
let freeRoll: Uint8Array | undefined;
/** Lapel and collar, which the Smooth tool leaves to their roll. */
let turnedCloth: Uint8Array | undefined;
let flat: { checked?: Float32Array; holes?: Surface['buttonholes']; of: DrapeMesh; drawing: ReturnType<typeof splitPresses>; lighting: ReturnType<typeof pleatLighting>; at: Float32Array; insideOut: Uint8Array; outseam: Float32Array | undefined } | null = null;
const fabricNote = document.getElementById('fabric-note')!;

let drawnForm: Form | null = null;
let bareForm: Surface;
let drawnSocks = false;
let drawnShoes: ShoeFinish | 'none' | undefined;
// Keep simulation and settling independent of the display refresh rate.
// A direct draw (including reset, pause or settlement) supersedes queued work.
let scheduledDraw: number | undefined;
function scheduleDraw(): void {
  scheduledDraw ??= requestAnimationFrame(draw);
}

let drawnWidth = 0, drawnHeight = 0, drawnDpr = 0;
let framed = frameMode();
function draw(): void {
  if (scheduledDraw !== undefined) {
    cancelAnimationFrame(scheduledDraw);
    scheduledDraw = undefined;
  }
  if (graphicsLost) return;
  const mode = frameMode();
  if (mode !== framed && !shoulderTape) {
    framed = mode;
    Object.assign(view, { zoom: mode === 'torso' ? 1.35 : 1, panX: 0, panY: 0 });
  }
  const bareStandard = figureOnly && bookStandard && !custom && !embedded ? mtocStandard().form : undefined;
  const figure = figurePreview?.form ?? bareStandard ?? (customDisplay && (outfit.length > 1 || figureOnly)
    ? customDisplay
    : outfit.length > 1 ? outfitForm : garment.form);
  if (figure !== drawnForm) {
    drawnForm = figure;
    bareForm = formSurface(figure);
    drawnShoes = undefined;
  }
  const hose = !figureOnly && outfit.some(layer => layer.visible && plusFours(layer.key));
  if (shoes.value !== drawnShoes || drawnSocks !== hose) {
    drawnSocks = hose;
    drawnShoes = shoes.value as ShoeFinish | 'none';
    const body = hose ? shootingSocks(bareForm, figure) : bareForm;
    const surface = drawnShoes === 'none' ? body : withShoes(body, figure, drawnShoes);
    figureMesh = surface;
    glView.setForm(surface);
  }
  const P = (crown?.comparingRope ? ropeFits.get(mesh)?.reference : undefined) ?? positions;
  if (!P) return;
  const fabric = FABRICS[fabricSelect.value]?.fabric;
  // The cloth uploaded again only when it has changed, not as the view turns.
  const upload = { P, mesh, buttonLayout, fabric, weight: controls.weight, show: [...hidden].sort().join('|') };
  if (Object.entries(upload).some(([k, v]) => uploaded[k as keyof typeof upload] !== v)) {
    uploaded = upload;
    liveSurface = clothSurface(P, fabric);
    liveButtons = buttonsOn(liveSurface, buttonLayout, hidden);
  }
  if (mode === 'coat') {
    const index = outfit.findIndex(layer => layer.visible && longCoat(layer.key));
    const fixed = worn[index];
    if (fixed) frameCoat(fixed.garment, fixed.surface, true);
    else if (index === worn.length) frameCoat(garment, liveSurface, dressed);
    else coatFrame = undefined;
  }
  const onlyStructure = structureBox.checked;
  const showFigure = !crown && !onlyStructure && (figureOnly || !hidden.has(FORM_LABEL));
  glView.showForm(showFigure);
  const visibleOutfit = outfit.filter(layer => layer.visible);
  const hasLower = visibleOutfit.some(layer => lowerGarment(layer.key));
  const hasUpper = visibleOutfit.some(layer => !lowerGarment(layer.key));
  const braces = [...worn.map(item => item.braces), showBraces?.(P)];
  const visibleBraces = braces.filter((s,i): s is Surface => !!s && outfit[i]!.visible &&
    !outfit[i]!.hidden.has(BRACES_LABEL));
  const waist = figure.levels.waist.y;
  const formFade: [number, number, number] = figureOnly || visibleBraces.length ? [0, 0, 0]
    : hasUpper && !hasLower ? [1, waist - 3, waist + 3]
    : hasLower && !hasUpper ? [-1, waist + 5, waist + 17] : [0, 0, 0];
  glView.fadeForm(formFade);
  const layers: Parameters<typeof glView.setClothes>[0] = [];
  let shown: DrapeGarment | undefined;
  let garmentCount = 0;
  function show(layer: Layer, pattern: DrapeGarment, surface: Surface, buttons: Surface | undefined) {
    if (figureOnly || onlyStructure || !layer.visible) return;
    if (surface.faces.length) {
      shown = pattern;
      garmentCount++;
    }
    const material = crown ? undefined : FABRICS[layer.fabric]?.fabric;
    const thickness = thicknessInches(layer.weight ?? defaultWeight(layer));
    if (crown) {
      if (crown.bodiceOnly) {
        layers.push({ surface, fabric: undefined });
        return;
      }
      let parts = crownLayers.get(surface);
      if (!parts) {
        const source = flat!.drawing.source;
        const split = (faces: Uint32Array) => {
          const sleeve: number[] = [], body: number[] = [];
          for (let i = 0; i < faces.length; i += 3) {
            const v = source[faces[i]!]!;
            const target = mesh.panels[mesh.panelOf[v]!]!.includes('sleeve') ? sleeve : body;
            target.push(faces[i]!, faces[i+1]!, faces[i+2]!);
          }
          return [Uint32Array.from(sleeve), Uint32Array.from(body)] as const;
        };
        const [sleeve, body] = split(surface.faces);
        const [cap, seams] = split(surface.extraFaces!);
        parts = { sleeve: { ...surface, faces:sleeve, extraFaces:cap },
          body: { ...surface, faces:body, extraFaces:seams } };
        crownLayers.set(surface, parts);
      }
      const alignment = -Math.sin(view.azimuth)*Math.cos(view.elevation);
      const opacity = 0.18 + 0.82 * Math.max(0, Math.min(1, (alignment-0.05)/0.95));
      const mapRoll = crown.showRoll && !compareCrown && crownRoll;
      if (mapRoll && !parts.mapped) {
        const colours = surface.colours.slice();
        const thin = rgb('#007783'), thick = rgb('#ffb52e'), canvasTint = rgb('#75bcff');
        flat!.drawing.source.forEach((v,i) => {
          const bias = mapRoll.canvas[v]!;
          if (bias) {
            for (let k=0; k<3; k++) colours[3*i+k] = colours[3*i+k]!*(1-bias) + canvasTint[k]!*bias;
          }
          if (!mapRoll.coverage[v]) return;
          const t = Math.min(1, mapRoll.loft[v]! / (IN * 0.125));
          // Feather the tint at the cut edge instead of outlining mesh triangles.
          const alpha = mapRoll.coverage[v]!;
          for (let k=0; k<3; k++) {
            const tint = thin[k]!*(1-t) + thick[k]!*t;
            colours[3*i+k] = colours[3*i+k]!*(1-alpha) + tint*alpha;
          }
        });
        parts.mapped = { ...parts.sleeve, colours };
        parts.foundation = { ...parts.body, colours };
      }
      layers.push({ surface: mapRoll ? parts.mapped! : parts.sleeve, fabric: undefined, rake });
      layers.push({ surface: mapRoll ? parts.foundation! : parts.body, fabric: undefined, opacity });
      return;
    }
    layers.push({ surface, fabric: material, thickness });
    if (surface.stirrups) layers.push({ surface: surface.stirrups, fabric: undefined, thickness: 0.045 });
    if (surface.belt) layers.push({ surface: surface.belt, fabric: material });
    if (surface.buckles) layers.push({ surface: surface.buckles, fabric: BUTTONS.brass });
    if (surface.backDetails) layers.push({ surface: surface.backDetails, fabric: material, thickness });
    if (surface.flaps) layers.push({ surface: surface.flaps, fabric: material, thickness });
    if (surface.cords) layers.push({ surface: surface.cords, fabric: undefined });
    if (buttons && layer.buttons !== 'none') {
      layers.push({ surface: buttons, fabric: buttonFabric(layer.key, layer.fabric, material, layer.buttons) });
    }
  }
  const liveCoat = outfit[worn.length]!.visible && hasCoatSleeves(mesh);
  worn.forEach((fixed, i) => {
    const coat = liveCoat || worn.some((outer,j)=>j>i && outer.coat && outfit[j]!.visible);
    if (coat) fixed.fitUnderCoat();
    const item = coat && fixed.fittedView ? fixed.fittedView : fixed;
    if (item.covered && outfit[i+1]?.visible) show(outfit[i]!, fixed.garment, item.covered, item.coveredButtons);
    else show(outfit[i]!, fixed.garment, item.surface, item.buttons);
  });
  const reference = compareCrown && originalCrown;
  show(outfit[worn.length]!, garment, reference || liveSurface,
    crown ? undefined : liveButtons);
  updateDraftHud(garmentCount === 1 ? shown : undefined);
  if (onlyStructure) {
    const seen = new Set<Surface>();
    function add(surface?: Surface) {
      if (!surface || seen.has(surface)) return;
      seen.add(surface);
      layers.push({ surface, fabric: undefined });
    }
    worn.forEach((item, i) => {
      if (!outfit[i]!.visible) return;
      add(item.structure);
      add(shoulderPads(item.garment.form));
    });
    if (outfit[worn.length]!.visible) {
      add(interlining?.(P));
      add(shoulderPads(garment.form));
    }
  }
  if (!figureOnly) for (const surface of visibleBraces) layers.push({ surface, fabric: undefined });
  snapshot = showFigure ? [{ surface: figureMesh }, ...layers] : layers;
  glView.setClothes(layers);
  if (drag && !drag.grip.pending) {
    glView.setGripPreview({ surfaces: liveButtons ? [liveSurface, liveButtons] : [liveSurface], ...gripPreview(P, drag.grip.vertices, drag.grip.target) });
  } else glView.setGripPreview(undefined);
  const cam = camera();
  const showFeet = showFigure && formFade[0] <= 0;
  const eye = roomBox.checked ? fittingRoom(cam, showFeet ? figure : undefined, drawnShoes === 'none') : null;
  glView.draw(cam, eye);
  if (crown && originalCrown) crown.project(mesh, v =>
    onScreen(cam, canvas, P[3*v]! / IN, P[3*v+1]! / IN, P[3*v+2]! / IN));
  drawnWidth = canvas.clientWidth;
  drawnHeight = canvas.clientHeight;
  drawnDpr = window.devicePixelRatio;
  drawRuler();
}

/** What the cloth was last uploaded with (`draw`). */
let uploaded: Record<string, unknown> = {};

let buttonLayout: ReturnType<typeof frontButtons>;
let liveButtons: Surface | undefined;
function buttonsOn(surface: Surface, buttonLayout: ReturnType<typeof frontButtons>, hidden: Set<string>) {
  const buttons = buttonLayout?.surface(surface.positions, hidden);
  return buttons?.positions.length ? buttons : undefined;
}

let liveSurface: Surface;
let drawingCache: {
  thickness: number;
  fabric: Fabric | undefined;
  show: string;
  surface: Surface;
  backDetails: ReturnType<typeof greatcoatBackDetails>;
  flaps: ReturnType<typeof cutFlaps>;
  cords: ReturnType<typeof frogging>;
  attached?: Uint32Array;
  deform: ((positions: Float32Array) => void)[];
} | undefined;
function surfaceContext(P: Float32Array) {
  // Judge inside/outside on the original dressed mesh before duplicating
  // any drawing vertices. Cache the fixed attributes across worker frames.
  if (flat?.of !== mesh) {
    const sharp = mesh.foldEdges.filter(([a, b]) => !freeRoll?.[a] && !freeRoll?.[b]);
    const drawing = splitPresses(mesh.rest, mesh.faces, [...mesh.creaseEdges, ...sharp]);
    const uv = clothUV.uv;
    const inside = insideOut(mesh, Float32Array.from(P, (v) => v / IN), garment.form);
    const at = new Float32Array(2 * drawing.source.length);
    drawing.source.forEach((v, i) => {
      at[2 * i] = uv[2 * v]!;
      at[2 * i + 1] = uv[2 * v + 1]!;
    });
    const outseam = garment.family === 'trousers' ? outseamDistance(mesh, drawing.source) : undefined;
    flat = { of: mesh, drawing, outseam, lighting: pleatLighting(mesh, drawing.source), at, insideOut: Uint8Array.from(drawing.source, (v) => inside[v]!) };
  }
  return { flat, mesh, garment, hidden, seamStrips, buttonLayout, facing, topcollar, clothUV, thickness: thicknessInches(controls.weight) };
}

function clothSurface(P: Float32Array, fabric: Fabric | undefined, frozen?: ReturnType<typeof surfaceContext>): Surface {
  const { flat, mesh, garment, hidden, seamStrips, buttonLayout, facing, topcollar, clothUV, thickness } = frozen ?? surfaceContext(P);
  const { source, faces } = flat.drawing;
  const show = [...hidden].sort().join('|');
  const cached = frozen ? undefined : drawingCache;
  const reuse = cached && cached.thickness === thickness && cached.fabric === fabric && cached.show === show;
  const inches = new Float32Array(reuse ? cached.surface.positions.length : 3 * source.length);
  for (let i = 0; i < source.length; i++) {
    const v = source[i]!;
    for (let k = 0; k < 3; k++) inches[3 * i + k] = P[3 * v + k]! / IN;
  }
  if (mesh.fallBelowKnee) dressOverlap(mesh, inches, source, thickness);
  const belt = garment.pockets?.belt && garment.pockets.buckle && fabric?.finish !== 'draft'
    && !hidden.has('forepart') && !hidden.has('back')
    ? sportsBelt(mesh, inches, source, garment.pockets.belt, garment.pockets.buckle, rgb(fabric?.colour ?? COLOURS[1]!), thickness)
    : undefined;
  const stirrups = garment.key === 'cpg-ski-trousers' && !hidden.has('topside') && !hidden.has('underside')
    ? skiStirrups(mesh, garment.form)?.surface(inches) : undefined;
  const buckles = belt?.hardware ?? plusFourHardware(mesh, inches, hidden.has('garter'), hidden.has('waistband'));
  if (reuse) {
    for (const deform of cached.deform) deform(inches);
    const lip = cached.surface.lip && flat.lighting?.(inches);
    return { ...cached.surface, positions: inches, belt: belt?.strap, buckles, stirrups, lip, backDetails: cached.backDetails?.(inches), flaps: cached.flaps?.(inches), cords: cached.cords?.(inches) };
  }
  const lined = mesh.panels.map(label => !!fabric && fabric.finish !== 'draft' && liningBack(garment.key, label));
  const unmarked = mesh.panels.filter((label, i) => !lined[i] && !label.endsWith(' mirrored') && garment.grain[label] === undefined);
  if (!frozen) fabricNote.textContent = fabric?.finish === 'draft'
    ? garment.draftPrint ? '1″ grid · red points · open rings indicate nearby marks outside the seam. Zoom in to read.'
      : '1″ grid and seam lines. Numbered draft points are available on the MTOC lounge jacket.'
    : fabric === FABRICS.scarlet!.fabric ? 'Scarlet wool with scarlet satin lapels and a self-fabric topcollar'
    : fabric?.finish === 'barathea'
    ? flat.outseam ? 'Black barathea with a ½in silk satin stripe down each outer seam'
      : mesh.shawlFacing && facing && topcollar ? 'Black barathea with a continuous silk satin shawl facing'
      : facing && topcollar ? 'Black barathea with silk satin lapels and a self-fabric topcollar'
      : facing ? 'Black barathea with silk satin lapels' : 'Black barathea'
    : fabric?.lines === undefined || unmarked.length === 0 ? '' : `Stripes run straight up the pattern on ${unmarked.join(', ')}: no grainline or crease marked`;
  const colours = new Float32Array(inches.length);
  const palette = crown
    ? mesh.panels.map(label => rgb(label.includes('sleeve') ? '#bdb4a4' : '#344247'))
    : COLOURS.map((c) => rgb(fabric?.colour ?? c));
  for (let i = 0; i < source.length; i += 1) {
    const v = source[i]!;
    colours.set(palette[mesh.panelOf[v]! % palette.length]!, 3 * i);
  }
  // Each sewn seam drawn as a strip between its stitches: a stitch settles a cloth thickness
  // open, and the strip is the seam itself, not a gap. The gap column reports it.
  const print = fabric?.finish === 'draft' ? draftPrint(mesh, garment) : undefined;
  const mapDrawing = (uv: Float32Array) => Float32Array.from(flat.at, (_, k) => uv[2 * source[k >> 1]! + k % 2]!);
  const checked = fabric?.lines?.across && (garment.sleeveMatch?.piece === 'topsleeve' || topcollar);
  if (checked && !flat.checked) {
    const scale = garment.plan.units === 'cm' ? 1 / CM_PER_IN : 1;
    flat.checked = mapDrawing(clothLayout(mesh, garment.grain, scale, garment.waist, garment.sleeveMatch, true).uv);
  }
  const mapped = print ? mapDrawing(print.uv) : checked ? flat.checked : undefined;
  const tailoring = new Float32Array(source.length);
  if (lined.some(Boolean)) {
    source.forEach((v, i) => {
      if (lined[mesh.panelOf[v]!]) tailoring[i] = 2;
    });
  } else if (garment.canvas && !print) {
    const aboveHem = hemHeights(mesh);
    source.forEach((v, i) => {
      const panel = mesh.panelOf[v]!, label = mesh.panels[panel]!;
      if (feltUndercollar(garment.key, label)) {
        tailoring[i] = topcollar && !hidden.has(TOPCOLLAR_LABEL) && unmirrored(label) === topcollar.piece
          ? topcollar.felt[v]! : 1;
      }
      else if (label.includes('sleeve') || /back|front|forepart|side/.test(label))
        tailoring[i] = -Math.max(0, Math.min(1, (aboveHem[v]! - 1) * 2));
    });
  }
  const shell = { tailoring, positions: inches, faces: shownFaces(mesh, hidden, faces, source), colours, extraFaces: shownFaces(mesh, hidden, seamStrips), flat: mapped ?? flat.at, draftAtlas: print?.atlas, insideOut: flat.insideOut, outseam: flat.outseam };
  // The facing vertices follow their source shell vertices. Carry the
  // printed draft across the fold instead of using the check-matched UVs.
  const printedFacing = (layer: Facing): Facing => print ? { ...layer,
    flat: Float32Array.from(layer.flat, (_, k) => print.uv[2 * layer.source[k >> 1]! + k % 2]!),
  } : layer;
  const shawl = mesh.shawlFacing && facing && topcollar
    && !hidden.has(FACING_LABEL) && !hidden.has(TOPCOLLAR_LABEL)
    && shawlFacing(mesh, topcollar, facing, inches);
  const fronts = !crown && !shawl && facing && garment.facing && !hidden.has(FACING_LABEL)
    ? withFacing(shell, printedFacing(facing), rgb(fabric?.colour ?? '#b58c62'), !hidden.has(garment.facing.piece), thickness)
    : shell;
  const cuffs = garment.turnUp && withTurnUps(shell, mesh, source, garment.turnUp, print?.point ?? clothUV.point, thickness);
  const collar = topcollar && (fabric?.lines?.across && !shawl
    ? { ...topcollar, flat: topcollar.checkedFlat(fabric.lines.every) } : topcollar);
  const result = cuffs ?? (collar && !hidden.has(TOPCOLLAR_LABEL)
    ? withFacing(fronts, printedFacing(shawl || collar), rgb(fabric?.colour ?? '#577c80'), !hidden.has(collar.piece), thickness)
    : fronts);
  const size = result.positions.length / 3;
  if (flat.holes?.pattern.length !== 3 * size) flat.holes = buttonLayout?.buttonholes(source, size);
  const flaps = garment.pockets?.style === 'flap' && !print
    && !hidden.has('forepart') && !hidden.has('front') && !hidden.has('side panel') && !hidden.has('sidebody')
    ? cutFlaps(garment.pockets, garment.plan.units === 'cm', mesh, clothUV.point, colours) : undefined;
  const pockets = print ? undefined
    : mesh.flyOpening ? flyStitching(mesh, source, size)
    : garment.pockets && (garment.pockets.patrol || garment.key === 'cpg-army-greatcoat')
      ? uniformTexture(garment.pockets, mesh, source, size, !!flaps)
    : garment.pockets ? pocketTexture(garment.pockets, garment.plan.units === 'cm', mesh, source, size, !!flaps) : undefined;
  const backDetails = !hidden.has('back') && !print
    ? greatcoatBackDetails(garment.key, mesh, garment.waist!, clothUV.point, colours) : undefined;
  const cords = garment.pockets?.braid && !print ? frogging(mesh, garment.pockets.braid, hidden) : undefined;
  const surface = { ...result, cords: cords?.(result.positions), belt: belt?.strap, buckles, stirrups, pockets, backDetails: backDetails?.(result.positions), flaps: flaps?.(result.positions), draftAtlas: print?.atlas, lip: flat.lighting?.(result.positions), buttonholes: flat.holes };
  if (mesh.fallBelowKnee && surface.lip) bandEdges(garment.plan, mesh, source, surface.lip);
  const deform = [];
  if ('deform' in fronts) deform.push(fronts.deform);
  if (result !== fronts && 'deform' in result) deform.push(result.deform);
  if (!frozen) drawingCache = { thickness, fabric, show, surface, deform, flaps, backDetails, cords, ...(cuffs && { attached: cuffs.attached }) };
  return surface;
}

function camera(): Camera {
  if (crown) {
    const scale = Math.min(canvas.clientHeight / 16, canvas.clientWidth / 14) * (crownProfile ? 2 : 1);
    const midY = garment.form.levels.armpit.y + (crownProfile ? 5.8 : 3);
    return { ...view, scale, midY, panX: -8 * Math.cos(view.azimuth) * scale,
      panY: 8 * Math.sin(view.azimuth) * Math.sin(view.elevation) * scale };
  }
  const frame = framing();
  // Keep shoulder measurements and comparison panes orthographic.
  if (shoulderTape || compareBox.checked || embedded || sleeveCompare) return frame;
  return { ...frame, distance: 120 };
}

function framing(): Camera {
  if (shoulderTape && figureOnly && drawnForm) {
    const { nape, armpit } = drawnForm.levels;
    return {
      ...view,
      scale: Math.min(canvas.clientHeight / 19, canvas.clientWidth / (shoulderTape === 'width' ? 27 : 23)) * view.zoom,
      midY: (nape.y + armpit.y) / 2,
    };
  }
  const fullHeight = custom ? custom.form.levels.neckTop.y + 8 : 78;
  if (framed === 'coat' && coatFrame) {
    return {
      ...view,
      scale: Math.min(canvas.clientHeight / (coatFrame.height * 1.15), canvas.clientWidth / 36) * view.zoom,
      midY: coatFrame.midY,
    };
  }
  const upper = framed === 'torso' && garment;
  return {
    ...view,
    scale: Math.min(canvas.clientHeight / (upper ? 78 : fullHeight), canvas.clientWidth / 36) * view.zoom,
    midY: upper ? garment.form.levels.waist.y + 9 : custom ? custom.form.levels.neckTop.y / 2 : 35,
  };
}

// ---------------------------------------------------------------------------
// MEASURING TAPE AND LANDMARKS
// ---------------------------------------------------------------------------

document.getElementById('mark-fit')!.onclick = () => {
  if (positions && garment) markFit(canvas, draw);
};

const rulerBox = document.getElementById('ruler') as HTMLInputElement;
const rulerLine = document.getElementById('ruler-line')!;
let tapeFrame = 0;
const measure = measureTool(canvas, rulerBox, () => ({
  cam: camera(), form: drawnForm?.unpadded ?? drawnForm ?? garment.form, garment, mesh, hidden,
  surfaces: snapshot.map(layer => layer.surface), cloth:liveSurface,
  showBody: snapshot.some(layer => layer.surface === figureMesh),
}), (cam,a,b) => glView.pickLine(cam,a,b),drawRuler,len);

/** Where the neck points are held (`neckPoints`), inches: marked on the view. */
let neckMarks: [number, number, number][] = [];
/** The held vertices, front and back piece's, two per neck point in `neckMarks`' order. */
let neckHeld: number[] = [];
const landmarksBox = document.getElementById('landmarks') as HTMLInputElement;
landmarksBox.onchange = () => { peer?.display(displayState()); draw(); };

const LANDMARK = '#1f6fb2';
const TAPE = '#b5651d';
const figureMarks = new WeakMap<DrapeGarment, Landmarks>();

/**
 * The neck points, the draft's measures as the tape lay on him, and the points they start
 * from. Drawn over the view, not in it: a stretch behind him is dashed, judged against the
 * centre of his section at that height.
 */
function shoulderSvg(cam: Camera) {
  if (!figureOnly || !shoulderTape || !drawnForm) return '';
  const tape = shoulderMeasures(drawnForm)[shoulderTape];
  const projected = tape.path.map(p => onScreen(cam, canvas, p.x, p.y, p.z));
  const points = projected.map(([x, y]) => x + ',' + y).join(' ');
  const colour = { width: '#126759', front: '#a23519', over: '#264cad' }[shoulderTape];
  const dot = (i: number, name: string) => {
    const [x, y] = projected[i]!;
    const right = x > projected[i ? 0 : projected.length - 1]![0];
    return `<circle cx="${x}" cy="${y}" r="5" fill="${colour}" stroke="white" stroke-width="2"/>
      <text x="${x+(right?9:-9)}" y="${y-7}" text-anchor="${right?'start':'end'}" font-size="13" font-weight="600" fill="${colour}" stroke="white" stroke-width="3" paint-order="stroke">${name}</text>`;
  };
  return `<g class="shoulder-tape" stroke-linejoin="round"><polyline points="${points}" fill="none" stroke="white" stroke-width="6"/>
    <polyline points="${points}" fill="none" stroke="${colour}" stroke-width="3"/>
    ${dot(0,tape.start)}${dot(projected.length-1,tape.end)}</g>`;
}

function landmarksSvg(cam: Camera, layerGarment: DrapeGarment): string {
  const form = figurePreview?.form ?? layerGarment.form;
  const facing = (p: { x: number; y: number; z: number }): boolean => {
    if (form.distance(p) > 0.5) return true;
    const c = form.centres(p.y).reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a));
    return onScreen(cam, canvas, p.x, p.y, p.z)[2] >= onScreen(cam, canvas, c.x, p.y, c.z)[2];
  };
  const cm = (v: number) => formatLength(layerGarment.plan.units === 'cm' ? v : v / CM_PER_IN, layerGarment.plan.units);
  const out: string[] = [];
  const point = (p: { x: number; y: number; z: number }, label: string) => {
    const [x, y] = onScreen(cam, canvas, p.x, p.y, p.z);
    const o = facing(p) ? 1 : 0.4;
    out.push(`<circle cx="${x}" cy="${y}" r="5" fill="${LANDMARK}" stroke="white" stroke-width="1.5" opacity="${o}"/><text x="${x + 8}" y="${y - 6}" font-size="11" fill="${LANDMARK}" opacity="${o}">${label}</text>`);
  };
  // Draft-specific tapes only fit the original figure. Otherwise measure the current form.
  let marks = figurePreview ?? (custom ? undefined : girthScale === 1 ? layerGarment.landmarks : undefined) ?? figureMarks.get(layerGarment);
  if (!marks) {
    if (custom) {
      const scale = ({x,y,z}: {x:number;y:number;z:number}) => ({x:x*girthScale,y,z:z*girthScale});
      const tapes = custom.tapes.map(tape => {
        const path = tape.path.map(scale);
        const length = path.reduce((sum,p,i)=>{
          if(!i && !tape.closed)return sum;
          const q=path[(i+path.length-1)%path.length]!;
          return sum + CM_PER_IN*Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
        },0);
        return {...tape,path,length};
      });
      marks = {tapes, marks:custom.marks.map(m=>({...m,at:scale(m.at)}))};
    } else marks = formLandmarks(form, layerGarment.family);
    figureMarks.set(layerGarment, marks);
  }
  for (const tape of marks.tapes) {
    const n = tape.path.length;
    let best = { depth: -Infinity, x: 0, y: 0 };
    for (let i = 1; i < n + (tape.closed ? 1 : 0); i++) {
      const [a, b] = [tape.path[i - 1]!, tape.path[i % n]!];
      const [pa, pb] = [onScreen(cam, canvas, a.x, a.y, a.z), onScreen(cam, canvas, b.x, b.y, b.z)];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
      const front = facing(mid);
      out.push(`<line x1="${pa[0]}" y1="${pa[1]}" x2="${pb[0]}" y2="${pb[1]}" stroke="${TAPE}" stroke-width="${front ? 2 : 1}" ${front ? '' : 'stroke-dasharray="3 3" opacity="0.5"'}/>`);
      if (front && pa[2] > best.depth) best = { depth: pa[2], x: pa[0], y: pa[1] };
    }
    if (best.depth === -Infinity) {
      const [x, y] = onScreen(cam, canvas, tape.path[0]!.x, tape.path[0]!.y, tape.path[0]!.z);
      best = { depth: 0, x, y };
    }
    out.push(`<text x="${best.x + 6}" y="${best.y + 14}" font-size="11" fill="${TAPE}">${tape.label} ${cm(tape.length)}</text>`);
  }
  for (const m of marks.marks) point(m.at, m.label);
  return out.join('');
}

rulerBox.onchange = () => {
  selectTool('orbit', rulerBox.checked);
};

/** Project the actual stitch midpoints from the displayed pose, including while
 * the solver is settling. The flat dart location never drives this overlay. */
function frontDartsSvg(cam: Camera, p: Float32Array): string {
  return mesh.seams.map(seam => {
    if (seam.join !== 'dart' || unmirrored(seam.a) !== 'front' || hidden.has('front')) return '';
    const points = seam.pairs.map(([a, b]) => {
      const mid = (k: number) => (p[3 * a + k]! + p[3 * b + k]!) / (2 * IN);
      const [x, y] = onScreen(cam, canvas, mid(0), mid(1), mid(2));
      return { x, y };
    });
    const mouth = points[0];
    if (!mouth) return '';
    const line = points.map(q => `${q.x},${q.y}`).join(' ');
    return `<g class="sewn-dart" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="${line}" stroke="white" stroke-width="4" opacity=".85"/>
      <polyline points="${line}" stroke="#00766e" stroke-width="2"/>
      <circle cx="${mouth.x}" cy="${mouth.y}" r="4" fill="#00766e" stroke="white" stroke-width="1.5"/>
    </g>`;
  }).join('');
}

// A live tape must follow the cloth even when the camera is stationary.
let lastOverlay: { garment: DrapeGarment; state: string } | undefined;
function drawRuler(): void {
  const cam = camera();
  const state = JSON.stringify([figureOnly, structureBox.checked, cam, canvas.clientWidth, canvas.clientHeight, landmarksBox.checked, neckMarks, rulerBox.checked, outfit.map((layer) => layer.visible), worn.length]);
  const trace = !structureBox.checked && !figureOnly && fitting && fitPanel.traceDarts && outfit[worn.length]!.visible && Math.cos(cam.azimuth) > 0;
  if (!rulerBox.checked && firstPick === undefined && !grips.length && !trace && lastOverlay?.garment === garment && lastOverlay.state === state) return;
  lastOverlay = trace ? undefined : { garment, state };
  rulerLine.innerHTML =
    (trace && positions ? frontDartsSvg(cam, positions) : '') +
    shoulderSvg(cam) +
    (landmarksBox.checked && !(figureOnly && shoulderTape) && !structureBox.checked ? [...new Set([
      ...worn.flatMap((layer, i) => outfit[i]!.visible ? [landmarksSvg(cam, layer.garment)] : []),
      ...(figureOnly || outfit[worn.length]!.visible ? [landmarksSvg(cam, garment)] : []),
    ])].join('') + (figureOnly ? [] : neckMarks).map(([x, y, z]) => {
      const [px, py] = onScreen(cam, canvas, x, y, z);
      return `<circle cx="${px}" cy="${py}" r="5" fill="${LANDMARK}" stroke="white" stroke-width="1.5"/><text x="${px + 8}" y="${py - 6}" font-size="11" fill="${LANDMARK}">neck point</text>`;
    }).join('') : '') +
    gripSvg(cam) + measure.svg();
}

const tools = [...document.querySelectorAll<HTMLButtonElement>('#cloth-tools button')];
let mode = 'orbit';
const cuts: (ClothPose & { action: 'cut' | 'unpick' })[] = [];
let firstStitch: Stitch | undefined;
let hoverStitch: Stitch | undefined;
function stitchAt(vertex: number, point: readonly number[]) {
  if (!positions) return;
  return nearestStitch(mesh, positions, vertex, point.map(x => x*IN), 0.85*IN, firstStitch?.seam);
}

function showStitch(stitch?: Stitch) {
  hoverStitch = stitch;
  const from = firstStitch;
  lastOverlay = undefined;
  gripHint.textContent = '';
  if (from && stitch && stitch.index !== from.index) {
    const range = releaseRange(from, stitch);
    const count = range.end - range.start;
    const name = from.seam.join.replace(/([A-Z])/g,' $1').toLowerCase();
    gripHint.textContent = name + ' · ' + count + (count === 1 ? ' stitch' : ' stitches');
  }
  drawRuler();
}
const separate = document.querySelector<HTMLButtonElement>('#separate-pieces')!;
function openStitches(opened: DrapeMesh) {
  if (!positions) return;
  cuts.push({mesh, positions, action: 'unpick'});
  resumeFitting({mesh: opened, positions});
}
separate.onclick = () => {
  if (firstStitch) openStitches(separatePieces(mesh, firstStitch.seam));
};
const undoCut = document.querySelector<HTMLButtonElement>('#cut-undo')!;
const cutTools = document.getElementById('cut-tools')!;
const cutCount = document.getElementById('cut-count')!;
const releaseGrip = document.querySelector<HTMLButtonElement>('#cloth-release')!;
const gripHint = document.getElementById('cloth-hint')!;
const pinCount = document.getElementById('pin-count')!;
const pinTools = document.getElementById('pin-tools')!;
const batch = document.querySelector<HTMLInputElement>('#pin-batch')!;
const applyPins = document.querySelector<HTMLButtonElement>('#pin-apply')!;
const undoPin = document.querySelector<HTMLButtonElement>('#pin-undo')!;
type Grip = { vertices: number[]; target: Float32Array; pending: boolean };
const grips: Grip[] = [];
let firstPick: number | undefined;
let cutPreview: number[] = [];
let previewFrame = 0;
function previewCut(ev: PointerEvent) {
  const unpicking = mode === 'unpick';
  if ((!unpicking && (mode !== 'cut' || firstPick === undefined)) || ev.buttons) return;
  cancelAnimationFrame(previewFrame);
  previewFrame = requestAnimationFrame(() => {
    if (unpicking ? mode !== 'unpick' || !dressed : mode !== 'cut' || firstPick === undefined) return;
    const box = canvas.getBoundingClientRect();
    const hit = glView.pick(camera(), ev.clientX - box.left, ev.clientY - box.top);
    const v = hit?.on === 'cloth' && hit.surface === liveSurface ? (drawingCache?.attached ?? flat?.drawing.source)?.[hit.vertex] : undefined;
    if (unpicking) {
      showStitch(v === undefined || !hit ? undefined : stitchAt(v, hit.point));
      return;
    }
    if (firstPick === undefined || (v !== undefined && v === cutPreview.at(-1))) return;
    cutPreview = [];
    gripHint.textContent = '';
    if (v !== undefined) {
      try {
        cutPreview = traceCut(mesh, firstPick, v, grips.flatMap(g => g.vertices)).path;
      } catch (error) {
        gripHint.textContent = (error as Error).message + ' Esc cancels.';
      }
    }
    drawRuler();
  });
}
canvas.addEventListener('pointermove', previewCut);
canvas.addEventListener('pointerleave', () => {
  cancelAnimationFrame(previewFrame);
  if (hoverStitch) showStitch();
  if (cutPreview.length) { cutPreview = []; gripUI(); drawRuler(); }
});
let drag: { id: number; x: number; y: number; start: Float32Array; grip: Grip; created: boolean; temporary: boolean } | undefined;
/** The Smooth tool's stroke: the vertex under it, and a point trailing the pointer. */
let stroke: { id: number; vertex: number; trail: [number, number] } | undefined;
/** Where the stroke has passed since the solver's last step. */
let hands: Hand[] = [];
/**
 * Solver steps the hand goes on drawing what it stroked once lifted, solved in full where the stroke's own are not.
 * More drags a loose waistcoat into new folds.
 */
const HAND_STEPS = 4;
/** Steps left before the solver is told the hand let go. */
let handOn = 0;
let gripChanged = false;
let gripOverlayFrame: number | undefined;

function scheduleGripOverlay() {
  gripOverlayFrame ??= requestAnimationFrame(() => {
    gripOverlayFrame = undefined;
    drawRuler();
  });
}

function gripUI() {
  collarUp.disabled = !!(cuts.length || grips.length);
  for (const item of [bodyCanvas, chestCanvas, collarCanvasRow]) item.input.disabled = collarUp.disabled;
  collarHint.textContent = collarUp.disabled ? 'Clear fitting edits first' : 'Re-drapes jacket';
  if (firstPick === undefined) {
    cutPreview = [];
    firstStitch = hoverStitch = undefined;
  }
  for (const button of tools) button.setAttribute('aria-pressed', String(!rulerBox.checked && button.dataset.tool === mode));
  cutTools.hidden = mode !== 'cut' && mode !== 'unpick' && !cuts.length;
  separate.hidden = !firstStitch || firstStitch.seam.a === firstStitch.seam.b;
  undoCut.title = (cuts.at(-1)?.action ?? mode) === 'unpick' ? 'Undo unpick' : 'Undo cut';
  undoCut.setAttribute('aria-label', undoCut.title);
  undoCut.disabled = !cuts.length;
  cutCount.textContent = cuts.length ? cuts.length + (cuts.length === 1 ? ' edit' : ' edits') : '';
  const placing = mode === 'pinch' || mode === 'pin';
  const queued = grips.filter(g => g.pending).length;
  const count = grips.length;
  pinTools.hidden = !placing && !count;
  applyPins.disabled = !queued;
  undoPin.disabled = releaseGrip.disabled = !count && firstPick === undefined;
  canvas.style.cursor = drag ? 'grabbing' : mode === 'smooth' && !rulerBox.checked ? 'grab' : placing || mode === 'cut' || mode === 'unpick' || rulerBox.checked ? 'crosshair' : '';
  pinCount.textContent = count ? count + (count === 1 ? ' pin' : ' pins') : '';
  gripHint.textContent = '';
  lastOverlay = undefined;
}

function wakeGrip() {
  fitOrigin = 'Adjusted fit';
  gripChanged = true;
  if (!running) { run(true); updateRunButton(); }
}

function removeGrip(grip: Grip) {
  grips.splice(grips.indexOf(grip), 1);
  if (drag?.grip === grip) drag = undefined;
  if (!grip.pending && drape) {
    drape.pin(grip.vertices, new Float32Array(3 * grip.vertices.length), 0);
    wakeGrip();
  }
  gripUI();
  drawRuler();
}

/** Lift the hand. The solver finishes drawing what it stroked, then moulds it. */
function endStroke() {
  if (!stroke) return;
  stroke = undefined;
  if (handOn || hands.length) wakeGrip();
}

function cancelPick() {
  endStroke();
  firstPick = undefined;
  const wasDragging = !!drag;
  if (drag?.temporary) removeGrip(drag.grip);
  drag = undefined;
  gripUI();
  drawRuler();
  if (wasDragging) scheduleDraw();
}

function dropGrip(reset = false) {
  const vertices = grips.filter(g => !g.pending).flatMap(g => g.vertices);
  grips.length = 0;
  firstPick = drag = undefined;
  if (!reset && vertices.length && drape) {
    drape.pin(vertices, new Float32Array(3 * vertices.length), 0);
    wakeGrip();
  }
  gripUI();
  if (!reset) drawRuler();
}

function selectTool(next: string, measuring = false) {
  mode = next;
  rulerBox.checked = measuring;
  measure.reset();
  cancelPick();
}
for (const button of tools) button.onclick = () => selectTool(button.dataset.tool!);

function resumeFitting(pose: ClothPose) {
  reset(undefined, true, false, pose);
  run(true);
  updateRunButton();
}
collarUp.onchange = () => {
  const restart = running || dressed;
  outfit[0]!.collarUp = collarUp.checked;
  saveOutfit();
  reset();
  if (restart) { run(true); updateRunButton(); }
};
function syncButtonFront() {
  const closed = buttonLayout?.closed ?? [];
  // From a partly buttoned front, one click opens the rest.
  buttonFront.checked = !closed.length || closed.some(Boolean);
  buttonFront.indeterminate = buttonFront.checked && !closed.every(Boolean);
}
buttonFront.onchange = () => changeButtons(buttonFront.checked ? '1' : '0');
function changeButtons(state: string) {
  if (!positions || holdingFit || adjusting || buttonFrontRow.hidden || buttonFront.disabled) {
    syncButtonFront();
    return;
  }
  outfit[0]!.buttoned = state;
  saveOutfit();
  if (dressed) {
    resumeFitting({mesh, positions});
  } else {
    // Ties are part of the solver setup. Rebuild before sewing, keeping
    // a paused start paused and an auto-started drape running.
    const restart = running;
    reset();
    if (restart) { run(true); updateRunButton(); }
  }
};
undoCut.onclick = () => {
  const previous = cuts.pop();
  if (!previous) return;
  // A pin added to a new lip has no corresponding vertex before the slit.
  for (let i = grips.length - 1; i >= 0; i--) {
    if (grips[i]!.vertices.some(v => v >= previous.mesh.panelOf.length)) grips.splice(i, 1);
  }
  resumeFitting(previous);
};
applyPins.onclick = () => {
  for (const grip of grips) grip.pending = false;
  gripUI();
  drawRuler();
  wakeGrip();
};
batch.onchange = () => { if (!batch.checked && !applyPins.disabled) applyPins.click(); };
undoPin.onclick = () => {
  if (firstPick !== undefined) cancelPick();
  else if (grips.length) removeGrip(grips[grips.length - 1]!);
};
releaseGrip.onclick = () => dropGrip();
window.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && (firstPick !== undefined || grips.length)) {
    if (firstPick !== undefined) cancelPick(); else dropGrip();
    return;
  }
  if (e.target instanceof Element && e.target.closest('input:not(#ruler), textarea, select, [contenteditable]')) return;
  const button = tools.find(b => b.getAttribute('aria-keyshortcuts') === e.key.toUpperCase());
  if (!button || embedded) return;
  e.preventDefault();
  selectTool(button.dataset.tool!);
});

function gripDown(ev: PointerEvent, moving: boolean) {
  if (mode === 'orbit' || ev.button !== 0) return false;
  if (drag || stroke) return true;
  const box = canvas.getBoundingClientRect();
  const hit = glView.pick(camera(), ev.clientX - box.left, ev.clientY - box.top);
  if (!hit || hit.on !== 'cloth') return false;
  if (!drape || !positions || !dressed || holdingFit || adjusting || peer || figureOnly || structureBox.checked ||
      roomBox.checked || hit.surface !== liveSurface || pendingTuck || worn.length + 1 !== outfit.length) {
    gripHint.textContent = 'Use the outer garment after dressing in the normal single view.';
    return true;
  }
  const v = (drawingCache?.attached ?? flat?.drawing.source)?.[hit.vertex];
  if (v === undefined || mesh.braces.includes(v) || (mode !== 'unpick' && mesh.panels[mesh.panelOf[v]!]!.startsWith('waistband')) ||
      tuckGuide?.vertices.includes(v)) {
    gripHint.textContent = 'Pick the main cloth away from fastenings and fixed supports.';
    return true;
  }
  if (mode === 'cut' || mode === 'unpick') {
    if (fitting || outfit.length !== 1) {
      gripHint.textContent = 'Use a single garment outside the waistcoat pattern editor.';
      return true;
    }
    if (mode === 'unpick') {
      const stitch = stitchAt(v, hit.point);
      if (!stitch) {
        gripHint.textContent = firstStitch ? 'Pick the same seam. Esc cancels.' : 'Pick closer to a sewn seam.';
        return true;
      }
      if (ev.shiftKey || stitch.seam.pairs.length === 1) {
        const {seam} = stitch;
        openStitches(unpick(mesh, {seam, index: 0}, {seam, index: seam.pairs.length - 1}));
        return true;
      }
      if (!firstStitch) {
        firstStitch = stitch;
        firstPick = stitch.seam.pairs[stitch.index]![0];
        gripUI();
        showStitch(stitch);
        return true;
      }
      let opened: DrapeMesh;
      try {
        opened = unpick(mesh, firstStitch, stitch);
      } catch (error) {
        gripHint.textContent = (error as Error).message + ' Esc cancels.';
        return true;
      }
      openStitches(opened);
      return true;
    }
    if (firstPick === undefined) {
      firstPick = v;
      gripUI();
      drawRuler();
      return true;
    }
    const before = {mesh, positions};
    let next: ClothPose;
    try {
      next = cutCloth(before, firstPick, v, grips.flatMap(g => g.vertices));
    } catch (error) {
      gripHint.textContent = (error as Error).message + ' Esc cancels.';
      return true;
    }
    cuts.push({...before, action: 'cut'});
    resumeFitting(next);
    return true;
  }
  if (mode === 'smooth') {
    if (turnedCloth?.[v]) {
      gripHint.textContent = 'Smooth the main cloth. The lapel and collar keep their roll.';
      return true;
    }
    gripHint.textContent = '';
    baseline = undefined;
    cancelRefinement();
    refineFit = undefined;
    refineBox.disabled = true;
    stroke = { id: ev.pointerId, vertex: v, trail: [ev.clientX, ev.clientY] };
    return true;
  }
  let grip = grips.find(g => g.vertices.includes(v));
  const newGrip = !grip;
  const temporary = mode === 'drag';
  if (grip) {
    if (ev.shiftKey) { removeGrip(grip); return true; }
    if (firstPick !== undefined) {
      gripHint.textContent = 'Pick an unpinned spot to complete the pinch.';
      return true;
    }
  } else {
    if (mode === 'pinch' && firstPick === undefined) {
      if (moving) return true;
      firstPick = v;
      gripUI();
      drawRuler();
      return true;
    }
    if (v === firstPick) {
      gripHint.textContent = 'Pick a different point to complete the pinch.';
      return true;
    }
    grip = {
      vertices: firstPick === undefined ? [v] : [firstPick, v],
      target: firstPick === undefined ? positions.slice(3*v, 3*v+3) : pinchGrip(positions, firstPick, v),
      pending: !temporary && batch.checked,
    };
    firstPick = undefined;
    baseline = undefined;
    cancelRefinement();
    refineFit = undefined;
    refineBox.disabled = true;
    grips.push(grip);
    if (!grip.pending && !temporary) wakeGrip();
  }
  drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, start: grip.target, grip, created: newGrip, temporary: temporary && newGrip };
  gripUI();
  drawRuler();
  return true;
}

function endGrip(ev: PointerEvent) {
  if (stroke?.id === ev.pointerId) endStroke();
  if (drag?.id !== ev.pointerId) return;
  const { grip, temporary } = drag;
  drag = undefined;
  if (temporary) removeGrip(grip);
  else gripUI();
  scheduleDraw();
}
function gripSvg(cam: Camera) {
  const project = (p: Float32Array, v: number) => onScreen(cam, canvas, p[3*v]! / IN, p[3*v+1]! / IN, p[3*v+2]! / IN);
  if (!positions) return '';
  const marker = (v: number, i: number, grip?: Grip) => {
    const target = grip?.target;
    const color = grip?.pending ? '#2459ae' : '#b64a21';
    const [x,y] = project(positions!, v);
    const [tx,ty] = target ? project(target, i) : [x,y];
    return `<line x1="${x}" y1="${y}" x2="${tx}" y2="${ty}" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="white" stroke-width="2"/>
      <circle cx="${tx}" cy="${ty}" r="9" fill="none" stroke="${color}" stroke-width="2"/>`;
  };
  let path = cutPreview;
  if (hoverStitch) {
    const {seam, index} = hoverStitch;
    const start = firstStitch?.index ?? index;
    path = (firstStitch ? seam.pairs.slice(Math.min(start,index),Math.max(start,index)+1) : seam.pairs).map(([a]) => a);
  }
  const line = path.map(v => project(positions!, v).slice(0, 2).join(',')).join(' ');
  const preview = line ? `<polyline points="${line}" fill="none" stroke="white" stroke-width="3"/>
    <polyline points="${line}" fill="none" stroke="#a53018" stroke-width="2" stroke-dasharray="5 3"/>` : '';
  const cursor = hoverStitch ? marker(hoverStitch.seam.pairs[hoverStitch.index]![0], 0) : '';
  return preview + cursor + grips.map(g => g.vertices.map((v,i) => marker(v,i,g)).join('')).join('') +
    (firstPick === undefined ? '' : marker(firstPick, 0));
}

const pointers = new Map<number, PointerEvent>();
let down: PointerEvent | null = null;
let gesture: 'pending' | 'tool' | 'orbit' | 'camera' = 'orbit';

// A second finger owns the view until every finger lifts. Revert a tool
// preview if the first finger had already started dragging.
function cancelToolDrag() {
  endStroke();
  if (measure.pointer !== undefined) {
    cancelAnimationFrame(tapeFrame);
    measure.end(true);
  }
  if (drag) {
    const { created, grip, start } = drag;
    drag = undefined;
    if (created) {
      if (grip.vertices.length === 2) firstPick = grip.vertices[0];
      removeGrip(grip);
    } else {
      grip.target = start;
      if (!grip.pending) wakeGrip();
      gripUI();
    }
    scheduleDraw();
  }
}

function beginSingle(ev: PointerEvent, moving = false) {
  gesture = measure.down(ev) || gripDown(ev, moving) ? 'tool' : 'orbit';
}

canvas.addEventListener('pointerdown', ev => {
  canvas.setPointerCapture(ev.pointerId);
  pointers.set(ev.pointerId, ev);
  if (pointers.size > 1) {
    down = null;
    gesture = 'camera';
    cancelToolDrag();
    return;
  }
  down = ev;
  // Wait for motion or release before a touch can edit anything.
  if (ev.pointerType === 'touch') gesture = 'pending';
  else beginSingle(ev);
});
canvas.addEventListener('pointermove', ev => {
  let prev = pointers.get(ev.pointerId);
  if (!prev) return;
  pointers.set(ev.pointerId, ev);
  if (gesture === 'camera' && pointers.size !== 2) return;
  if (gesture === 'pending' && down) {
    if (Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) < 6) return;
    // Tap-only operations must never commit before a possible second touch.
    if (mode === 'cut' || mode === 'unpick') {
      down = null;
      gesture = 'tool';
      return;
    }
    prev = down;
    beginSingle(down, true);
  }
  if (measure.pointer === ev.pointerId) {
    cancelAnimationFrame(tapeFrame);
    tapeFrame = requestAnimationFrame(() => measure.move(ev));
    return;
  }
  if (drag?.id === ev.pointerId) {
    drag.grip.target = moveGrip(drag.start, ev.clientX - drag.x, ev.clientY - drag.y, camera());
    if (!drag.grip.pending) wakeGrip();
    if (drag.grip.pending) scheduleGripOverlay();
    else scheduleDraw();
    return;
  }
  if (stroke?.id === ev.pointerId) {
    const next = strokePull(stroke.trail, ev.clientX, ev.clientY, camera());
    if (!next) return;
    stroke.trail = next.trail;
    // Off the garment's edge the hand stays where it last lay.
    const box = canvas.getBoundingClientRect();
    const hit = glView.pick(camera(), ev.clientX - box.left, ev.clientY - box.top);
    const v = hit?.on === 'cloth' && hit.surface === liveSurface ? (drawingCache?.attached ?? flat?.drawing.source)?.[hit.vertex] : undefined;
    if (v !== undefined) stroke.vertex = v;
    hands.push({ vertex: stroke.vertex, pull: next.pull });
    wakeGrip();
    return;
  }
  if (gesture === 'tool') return;
  const dx = ev.clientX - prev.clientX, dy = ev.clientY - prev.clientY;
  if (pointers.size === 1) {
    if (down && Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) > 3) down = null;
    view.azimuth += dx * 0.01;
    view.elevation = Math.max(roomBox.checked ? 0 : -1.4, Math.min(1.4, view.elevation + dy * 0.01));
  } else if (pointers.size === 2) {
    if (crown) return;
    // Keep the model point under the midpoint while pinching or panning.
    const other = [...pointers.values()].find(p => p.pointerId !== ev.pointerId)!;
    const distance = (p: PointerEvent) => Math.max(1, Math.hypot(other.clientX - p.clientX, other.clientY - p.clientY));
    const from = distance(prev), to = distance(ev);
    const zoom = Math.max(0.2, Math.min(20, view.zoom * to / from));
    // Twist around the upright figure. Ignore unstable angles when fingers meet.
    if (Math.min(from, to) > 16) {
      const x = prev.clientX - other.clientX, y = prev.clientY - other.clientY;
      view.azimuth += Math.atan2(x*dy - y*dx, x*(x+dx) + y*(y+dy));
    }
    const ratio = zoom / view.zoom;
    const box = canvas.getBoundingClientRect();
    const x = (prev.clientX + other.clientX - box.width) / 2 - box.left;
    const y = (prev.clientY + other.clientY - box.height) / 2 - box.top;
    view.panX += dx / 2 + (x - view.panX) * (1 - ratio);
    view.panY += dy / 2 + (y - view.panY) * (1 - ratio);
    view.zoom = zoom;
  }
  orbitChanged();
});
function cancelPointer(ev: PointerEvent) {
  if (!pointers.delete(ev.pointerId)) return;
  down = null;
  cancelToolDrag();
}
canvas.addEventListener('pointercancel', cancelPointer);
canvas.addEventListener('lostpointercapture', cancelPointer);
window.addEventListener('blur', () => {
  pointers.clear();
  down = null;
  cancelToolDrag();
});
canvas.addEventListener('pointerup', ev => {
  if (!pointers.delete(ev.pointerId) || gesture === 'camera') return;
  const tapSlop = ev.pointerType === 'touch' ? 6 : 3;
  const tap = down && Math.hypot(ev.clientX - down.clientX, ev.clientY - down.clientY) <= tapSlop;
  if (gesture === 'pending' && down && tap) beginSingle(down);
  down = null;
  if (measure.pointer === ev.pointerId) {
    cancelAnimationFrame(tapeFrame);
    if (!tap) measure.move(ev);
    measure.end();
    return;
  }
  endGrip(ev);
  if (!tap || gesture === 'tool' || rulerBox.checked) return;
  const fastening = !crown && mode === 'orbit' && !buttonFront.disabled && !buttonFrontRow.hidden && !roomBox.checked &&
    !figureOnly && !structureBox.checked && ev.button === 0 && buttonLayout;
  if (!fastening) return;
  const box = canvas.getBoundingClientRect();
  const hit = glView.pick(camera(), ev.clientX - box.left, ev.clientY - box.top);
  if (hit === null) return;
  const id = hit.surface === liveButtons ? fastening.buttonAt(hit.vertex)
    : hit.surface === liveSurface && hit.pattern ? fastening.holeAt(...hit.pattern) : -1;
  if (id >= 0) changeButtons(fastening.toggle(id));
});
canvas.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    if (crown) return;
    const wheel = readWheel(ev);
    if (wheel.pinch) view.zoom = Math.max(0.2, Math.min(20, view.zoom * wheel.zoom));
    else {
      view.panX -= wheel.x;
      view.panY -= wheel.y;
    }
    orbitChanged();
  },
  { passive: false },
);
function orbitChanged() {
  if (sleeveCompare) window.parent.postMessage({type:'sleeve-camera', view: {...view}}, location.origin);
  peer?.rotate(view);
  orbit?.(view);
  draw();
}

if (sleeveCompare) window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'sleeve-camera') return;
  const camera = event.data.view;
  if (!camera || !['azimuth', 'elevation', 'zoom', 'panX', 'panY'].every(k => Number.isFinite(camera[k]))) return;
  Object.assign(view, camera);
  draw();
});

// The observer also reports the initial size, often just after the first draw.
const resizeView = new ResizeObserver(() => {
  if (garment && (canvas.clientWidth !== drawnWidth || canvas.clientHeight !== drawnHeight ||
      window.devicePixelRatio !== drawnDpr)) draw();
});

if (embedded) {
  prepareGraphics();
  resizeView.observe(canvas);
  root.classList.add('companion');
  root.querySelector<HTMLElement>('.drape-side')!.hidden = true;
  const api: Companion = {
    connect(done, rotate) { finish = done; orbit = rotate; },
    configure(state) {
      key = outfit[0]!.key = state.key;
      bookStandard = key === 'mtoc-lounge-jacket';
      girthScale = state.scale;
      figureInput = state.figureInput;
      custom = figureInput && customFigure(figureInput);
      customDisplay = custom ? scaleGirth(custom.form, girthScale)
        : bookStandard ? scaleGirth(mtocStandard().form, girthScale) : undefined;
      Object.assign(controls, state.controls);
      spacing = state.spacing;
      quickBox.checked = state.quick;
      pleatSelect.value = state.pleats;
      reset(state);
    },
    display(state) {
      setStructure(state.structure);
      figureOnly = state.figureOnly;
      shoes.value = state.shoes;
      outfit[0]!.buttons = state.buttons;
      fabricSelect.value = outfit[0]!.fabric = state.fabric;
      landmarksBox.checked = state.landmarks;
      roomBox.checked = state.room;
      hidden.clear();
      for (const label of state.hidden) hidden.add(label);
      draw();
    },
    rotate(camera) { Object.assign(view, camera); draw(); },
    run,
  };
  Object.assign(window, { drapeCompanion: api });
  document.getElementById('startup')!.remove();
} else {
  // Download only the needed mannequin, in parallel with the garment work.
  // Safari can leave a storage request pending. Neither cache is required.
  const timeout = new Promise<void>(resolve => setTimeout(resolve, 1200));
  const figureReady = Promise.race([preloadForm(figureKey()), timeout]);
  const storageReady = Promise.race([restoreGarments(), timeout]);
  const cutsReady = Promise.allSettled(outfit.map(async layer => {
    if (layer.shoulder !== undefined || (layer.vent && layer.vent !== defaultVent(layer.key)) || layer.pleats !== 'forward') {
      await loadDrafting();
    } else {
      layer.pattern = await preparePattern(layer.key);
    }
  }));
  void startViewer(prepareGraphics, async () => {
    // Surface a failed live import through the viewer's retry screen.
    for (const result of await cutsReady) if (result.status === 'rejected') throw result.reason;
    if (!staticCut(key)) await storageReady;
    // A fitting link must cut and sew the altered sleeve, rather than deform a
    // previously dressed mesh. The original remains available in the selector.
    const crownTrial = new URLSearchParams(location.search).get('sleeve-trial');
    if (key === 'mtoc-lounge-jacket' && (crownTrial === '0.25' || crownTrial === 'local-quarter' || crownTrial === 'lower-quarter' || crownTrial === '0')) {
      const plan = (await import('./garments')).loungeSleevePlan(false, crownTrial === 'local-quarter' || crownTrial === 'lower-quarter' ? crownTrial : Number(crownTrial));
      const ease = new URLSearchParams(location.search).get('sleeve-ease');
      const front = crownEase(ease === 'shoulder' ? 'toward-shoulder' : ease ?? '');
      sleeveTrial = { pitch: '', crown: crownTrial, plan: { ...plan, easeTowardB: true, ...(front && { frontEase: front }) } };
      frontCrown.value = crownTrial;
      frontEase.value = front ?? '';
      showBackEase('', true, front === 'fine-taper');
    }
    reset(undefined, false);
    return { triangles: mesh.faces.length / 3, source: meshSource };
  }, async () => {
    await figureReady;
    draw();
    resizeView.observe(canvas);
    runButton.click();
  });
}
