import type { Form } from './body';
import type { Camera } from './glView';
import './fittingRoom.css';

// Inches, at ten CSS pixels per inch before projection.
const halfWidth = 60;
const halfHeight = 48;

// Each mirror is a vertical plane. The wings pivot about the central frame.
const wing = 0.45;
const mirrors = [
  { x: 0, z: -56, angle: 0, width: 42 },
  ...[-1, 1].map(side => ({
    x: side * (21 + 16 * Math.cos(wing)), z: -56 + 16 * Math.sin(wing),
    angle: -side * wing, width: 32,
  })),
  { x: -59, z: -39, angle: Math.PI / 2, width: 34 },
];

export function fittingRoom(stage: HTMLElement, canvas: HTMLCanvasElement) {
  const room = document.createElement('div');
  room.className = 'fitting-room';
  room.setAttribute('aria-hidden', 'true');
  const cube = document.createElement('div');
  cube.style.setProperty('--radius', halfWidth * 10 + 'px');
  cube.style.setProperty('--half-height', halfHeight * 10 + 'px');
  room.append(cube);
  stage.prepend(room);
  // Inward-facing planes. The near walls disappear as the camera orbits.
  for (const [i, rotation] of ['rotateY(0deg)', 'rotateY(-90deg)', 'rotateY(180deg)',
    'rotateY(90deg)', 'rotateX(90deg)', 'rotateX(-90deg)'].entries()) {
    const face = document.createElement('div');
    face.style.transform = rotation + ` translateZ(-${(i < 4 ? halfWidth : halfHeight) * 10}px)`;
    if (i < 4) face.className = ['wall', 'wall', 'wall door', 'wall patterns'][i]!;
    else face.className = i === 4 ? 'carpet' : 'ceiling';
    // Repeat the carpet quadrant at a finer scale than the wall panels.
    if (i === 4) {
      for (let n = 0; n < 16; ++n) face.append(document.createElement('div'));
    }
    cube.append(face);
  }

  // Sample the form just above the carpet once per figure. Distance from the
  // soles determines the falloff, including the gap beneath each arch.
  const shadow = document.createElement('canvas');
  const contact = document.createElement('div');
  contact.className = 'foot-shadow';
  contact.append(shadow);
  canvas.before(contact);
  const resolution = 8; // samples per inch
  const left = -14, back = -8;
  shadow.width = 28 * resolution;
  shadow.height = 28 * resolution;
  let sampled: Form | undefined;
  function sampleSoles(form: Form) {
    const ctx = shadow.getContext('2d')!;
    const pixels = ctx.createImageData(shadow.width, shadow.height);
    for (let j = 0; j < shadow.height; ++j) {
      for (let i = 0; i < shadow.width; ++i) {
        const x = left + (i + 0.5) / resolution;
        const z = back + (j + 0.5) / resolution;
        const gap = Math.max(0, form.distance({ x, y: 0.2, z }));
        const opacity = 0.5 * Math.exp(-gap / 0.42) + 0.18 * Math.exp(-gap / 1.6);
        pixels.data[4 * (j * shadow.width + i) + 3] = 255 * opacity;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    sampled = form;
  }

  return (cam: Camera, visible: boolean, soleY: number, form?: Form) => {
    room.hidden = !visible;
    contact.hidden = !visible || !form;
    if (!visible) return null;
    // CSS uses downward y and ten pixels per inch. Both planes share the
    // WebGL camera pivot, pan and focal length, including when tilted.
    const scale = cam.scale / 10;
    const transform = `translate3d(${cam.panX}px,${cam.panY}px,0)
      scale3d(${scale},${scale},${scale}) rotateX(${-cam.elevation}rad)
      rotateY(${cam.azimuth}rad) translateY(${cam.midY * 10}px)`;
    for (const layer of [room, contact]) {
      layer.style.perspective = cam.distance ? cam.scale * cam.distance + 'px' : 'none';
      layer.style.perspectiveOrigin = `calc(50% + ${cam.panX}px) calc(50% + ${cam.panY}px)`;
    }
    cube.style.transform = `${transform} translateY(${-halfHeight * 10}px)`;
    if (form) {
      if (form !== sampled) sampleSoles(form);
      // Rotate the entire sole map onto the floor before perspective division.
      // A 2D affine transform would make the toes drift away from the shoes.
      shadow.style.transform = `${transform} translate3d(${left * 10}px,${-soleY * 10}px,${back * 10}px)
        rotateX(90deg) scale(${10 / resolution})`;
      const slope = Math.sin(cam.elevation) + (cam.distance ? (cam.midY - soleY) / cam.distance : 0);
      contact.style.opacity = String(Math.min(1, Math.max(0, slope / 0.14)));
      contact.style.filter = `blur(${Math.max(0.65, cam.scale * 0.085)}px)`;
    }
    // Parallel rays in technical views only need a direction toward the eye.
    const distance = cam.distance ?? 1;
    const horizontal = distance * Math.cos(cam.elevation);
    const eye = {
      x: -horizontal * Math.sin(cam.azimuth),
      y: (cam.distance ? cam.midY : 0) + distance * Math.sin(cam.elevation),
      z: horizontal * Math.cos(cam.azimuth),
      distance,
    };
    const panes = mirrors.filter(pane =>
      (eye.x - (cam.distance ? pane.x : 0)) * Math.sin(pane.angle) +
      (eye.z - (cam.distance ? pane.z : 0)) * Math.cos(pane.angle) > 1e-6);
    return { ...eye, panes, halfWidth, halfHeight, footprint: form ? { form, shadow, left, back, resolution } : null };
  };
}

export type RoomEye = NonNullable<ReturnType<ReturnType<typeof fittingRoom>>>;
