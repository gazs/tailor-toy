import { carrySeams } from '../draft/englishSeams';
import {
  dressWaistcoatDetails,
  DB_WAIST_INTAKE,
  dbWaistcoatDetails,
  SB_FRONT_LENGTH,
  WAISTCOATS, waistcoatRings,
  sbWaistcoatDetails,
} from '../draft/cpg/waistcoats';
import { draftLandmarks } from './customFigure';
import { garmentSewingPlan, type PieceRun } from '../draft/sewingPlan';
import { flipRing, FLIP } from '../draft/pieces';
import { applyToPath } from '../geom/mat';
import { reverseRun } from '../geom/path';
import { dist } from '../geom/vec';
import { along } from '../draft/bookGeometry';
import type { Path, Point, Segment } from '../geom/types';
import type { AllowedRing } from '../draft/allowances';
import type { DrapeEntry, SewingHelpers } from './garments';
import { hisWaistcoatMeasures } from './body';
import { tuned, type SeamFigure } from '../draft/figures';

// Use the same estimated point length as the flat draft.
const frontLength: SeamFigure = {
  key: 'cpgSbFrontLength',
  label: 'S.B. waistcoat front length',
  unit: 'in',
  min: 23.5,
  max: 25.5,
  step: 0.125,
  value: SB_FRONT_LENGTH,
  basis: 'guessed',
  why: 'Shorter point for the fitting. The printed example uses 25½ inches.',
};

export function cpgWaistcoatPlans(h: SewingHelpers): Record<string, DrapeEntry> {
  const entries: Record<string, DrapeEntry> = {};
  for (const mod of WAISTCOATS) {
    const sb = mod.key === 'cpg-sb-waistcoat';
    const db = mod.key === 'cpg-db-waistcoat',
      corp = mod.key === 'cpg-corpulent-waistcoat';
    const strap = mod.key === 'cpg-backless-dress-waistcoat',
      dress = strap || mod.key === 'cpg-dress-waistcoat';
    const example = mod.exampleMeasures;
    entries[mod.key] = {
      family: 'torso',
      figures: sb ? [frontLength] : [],
      form: () => (corp ? 'corpulentWaistcoat' : 'plain'),
      ...(corp && { landmarks: () => draftLandmarks('corpulentWaistcoat') }),
      drafted: (t) =>
        mod.source.at +
        ' · ' +
        (corp ? 'worked example' : 'figure measures') +
        (sb ? ' · front length ' + tuned(frontLength, t) + ' in (book example 25½ in)' : '') +
        (corp ? ' · net neck and hem · estimated button row and wedge' : ' · provisional dart, button positions and seam allowances'),
      build(t) {
        const length = sb ? tuned(frontLength, t) : (example.length ?? 25.5);
        const measures = corp ? example : hisWaistcoatMeasures(example.opening ?? 12, length, t);
        const points = Object.fromEntries(mod.points(measures).map((r) => [r.id, r.at]));
        const p = (id: string | number) => points[id]!;
        const { pieces, annotations } = mod.draft(measures);
        const paths: Record<string, Path> = {};
        const rings: Record<string, AllowedRing> = {}, drafted = waistcoatRings(pieces);
        const cut = p(strap || db ? 'cut' : corp ? 32 : dress ? 35 : 34);
        const dartWidth = corp ? dist(p(22), p(23)) : dress ? 0.25 : DB_WAIST_INTAKE;
        const dbDetails = db ? dbWaistcoatDetails(p(10), p(11), cut) : undefined;
        const details = sb ? sbWaistcoatDetails(p(10), p(11), cut) : dbDetails;
        const dartTip = strap
          ? p('dartTip')
          : details
            ? details.dartTip
            : corp
              ? p(33)
              : { x: cut.x + 0.5, y: cut.y + 6 };

        for (const piece of pieces) {
          const label = piece.label === 'neck strap' ? 'back' : piece.label!;
          const path = applyToPath(FLIP, piece.path);
          const stretches: AllowedRing['stretches'][number][] = [];
          const segs = [...path.segments];
          for (let i = 0; i < segs.length; i++) {
            const seg = segs[i]!;
            const push = (s: Segment) => stretches.push({ by: 0, segments: [s] });
            if (label === 'forepart' && dist(seg.to, cut) < 1e-6) {
              // Open the marked hem cut into two lips, closing to the pocket on 11.
              const right = along(cut, segs[i - 1]!.to, dartWidth / 2);
              const left = along(cut, segs[i + 1]!.to, dartWidth / 2);
              push({ ...seg, to: right });
              stretches.push({
                by: 0,
                dart: 'wedge',
                segments: [
                  { kind: 'line', to: dartTip },
                  { kind: 'line', to: left },
                ],
              });
            } else push(seg);
          }
          paths[label] = { start: path.start, segments: stretches.flatMap((s) => s.segments) };
          rings[label] = carrySeams(flipRing({ start: path.start, stretches }), drafted[piece.label!]!);
        }
        function edge(piece: string, from: Point, to: Point, reverse = false): PieceRun {
          const path = paths[piece]!;
          const i =
            dist(path.start, from) < 1e-6 ? 0 : path.segments.findIndex((s) => dist(s.to, from) < 1e-6) + 1;
          const j = path.segments.findIndex((s) => dist(s.to, to) < 1e-6) + 1;
          if (j <= i) throw Error(mod.key + ' missing ' + piece + ' edge');
          const run = { start: from, segments: path.segments.slice(i, j) };
          return { piece, run: reverse ? reverseRun(run) : run };
        }
        const band = paths['waist strap'];
        const side = band
          ? edge('waist strap', p('strapSide'), p(27))
          : edge('back', p(corp ? 37 : dress ? 24 : db ? 33 : 35), p(corp ? 30 : dress ? 31 : db ? 28 : 32));
        const centre = p(corp ? 21 : dress ? 21 : 11);
        // Six buttons as in the measurement illustration on p. 9. Estimate
        // equal spacing inside the two ends of the stand (26 and 27).
        const dressFront = dress ? dressWaistcoatDetails(centre) : undefined;
        const row = dressFront
          ? dressFront.buttons
          : dbDetails
            ? dbDetails.eyes
            : sb
              ? Array.from({ length: 6 }, (_, i) => {
                  const first = p(26).y - 0.375,
                    last = p(27).y + 0.25;
                  return { x: centre.x, y: first + ((last - first) * i) / 5 };
                })
              : [4.8, 3.2, 1.6, 0, -1.6].map((dy) => ({
                  x: centre.x,
                  y: centre.y + dy,
                }));
        const plan = garmentSewingPlan(rings, {
          seams: [
            {
              join: 'shoulderSeam',
              onto: edge('back', p(6), p(strap ? 37 : dress ? 17 : 18)),
              moving: edge('forepart', p(strap ? 36 : dress ? 19 : 20), p(dress ? 12 : 17), true),
            },
            {
              join: 'sideSeam',
              onto: side,
              moving: edge(
                'forepart',
                p(strap ? 26 : corp ? 28 : dress ? 30 : db ? 27 : 31),
                p(strap ? 'strapJoin' : corp ? 36 : dress ? 23 : db ? 32 : 22),
                true,
              ),
            },
          ],
          mirrors: [
            {
              join: 'centreBackSeam',
              edge: edge('back', p(strap ? 38 : corp ? 31 : dress ? 32 : db ? 29 : 33), p(strap ? 40 : 'O')),
            },
            ...(band
              ? [{ join: 'centreBackSeam' as const, edge: edge('waist strap', p(3), p('strapBack')) }]
              : []),
          ],
          ties: [{ piece: 'forepart', at: row }],
        });
        const pockets = details && {
          style: 'welts' as const,
          hip: details.lowerWelt,
          breast: details.upper.map(([a]) => a).reverse(),
        };
        if (dbDetails) {
          const buttons = dbDetails.buttons;
          return {
            plan: h.buttonDoubleBreasted(plan, buttons, row),
            draftPrint: { forepart: annotations.filter((a) => a.kind === 'guide' && a.role === 'marking') },
            ...(pockets && { pockets }),
            waist: centre.y,
            buttonMarks: [
              ...h.singleBreasted(row, row.length),
              ...buttons.map((p) => ({ ...p, buttonhole: false, mirrored: false })),
            ],
          };
        }
        return {
          plan,
          waist: p(2).y,
          ...(dressFront && {
            pockets: { style: 'welts' as const, hip: dressFront.welt },
            draftPrint: {
              forepart: annotations.filter((a) => a.kind === 'guide' &&
                ('detail' in a ? a.detail !== 'buckle' : a.role === 'marking')),
              ...(strap && { 'waist strap': annotations.filter(
                (a) => a.kind === 'guide' && 'detail' in a && a.detail === 'buckle',
              ) }),
            },
          }),
          buttonMarks: h.singleBreasted(row, row.length),
          ...(pockets && { pockets }),
        };
      },
    };
  }
  return entries;
}
