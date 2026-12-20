import { FrameSelector, frameQuality, type Candidate } from './frame';
import { inspectMask, minClearance } from './fit';
import { loadPose } from './pose';
import { assessYaw, type Tilt, type View } from './camera';

// For an upright portrait phone with the selfie camera, earth-up in
// device coordinates is the last row of Rz(alpha) Rx(beta) Ry(gamma).
// The unmirrored selfie frame reverses both the optical and horizontal
// axes relative to the rear camera. Positive pitch looks down. Positive roll
// puts the top of a vertical edge to the right in the captured frame.
export function phoneTilt(beta: number | null, gamma: number | null): Tilt | undefined {
  if (beta === null || gamma === null || !Number.isFinite(beta + gamma)) return;
  const rad = Math.PI / 180;
  const b = beta * rad,
    g = gamma * rad;
  const pitch = -Math.asin(Math.cos(b) * Math.cos(g)) / rad;
  const roll = Math.atan2(Math.cos(b) * Math.sin(g), Math.sin(b)) / rad;
  if (Math.max(Math.abs(pitch), Math.abs(roll)) > 15.00001) return;
  return { pitch: Math.round(pitch * 10) / 10, roll: Math.round(roll * 10) / 10 };
}

// Only count separate pose inferences. Device orientation events can
// fire many times between video frames and must never advance the streak.
export class Alignment {
  private recent: number[] = [];
  private last = -Infinity;
  reset() {
    this.recent = [];
    this.last = -Infinity;
  }
  update(yaw: number | undefined, tilt: Tilt | undefined, now: number) {
    if (
      yaw === undefined ||
      !Number.isFinite(yaw) ||
      Math.abs(yaw) > 5 ||
      !tilt ||
      Math.abs(tilt.pitch) > 2 ||
      Math.abs(tilt.roll) > 2
    ) {
      this.reset();
      return;
    }
    if (now - this.last > 750) this.reset();
    if (now <= this.last) return;
    this.last = now;
    this.recent = [...this.recent.slice(-2), yaw];
  }
  get ready() {
    return this.recent.length === 3 && Math.max(...this.recent) - Math.min(...this.recent) <= 5;
  }
}

export function turnPrompt(view: View, yaw: number) {
  if (Math.abs(yaw) > 45)
    return view === 'front'
      ? 'Face the camera squarely.'
      : 'Turn side-on, facing the right edge of the image.';
  if (view === 'side')
    return yaw > 0
      ? 'Turn shoulders and hips slightly away from the camera.'
      : 'Turn shoulders and hips slightly towards the camera.';
  return (
    'Turn shoulders and hips slightly towards the ' + (yaw > 0 ? 'right' : 'left') + ' edge of the image.'
  );
}

type Shot = { file: File; tilt?: Tilt };
export function phoneCapture(onFrontChange: () => void) {
  const poseInfo = document.getElementById('poseInfo')!;
  let clearance: number | undefined;
  const video = document.querySelector<HTMLVideoElement>('#preview')!;
  const open = document.querySelector<HTMLButtonElement>('#openPhone')!;
  const stop = document.querySelector<HTMLButtonElement>('#closePhone')!;
  const info = document.getElementById('phoneInfo')!;
  const snap = document.querySelector<HTMLButtonElement>('#snap')!;
  const auto = document.querySelector<HTMLInputElement>('#autoFrame')!;
  const selection = document.getElementById('selection')!;
  const review = document.getElementById('review')!;
  const chosen = document.querySelector<HTMLCanvasElement>('#chosen')!;
  const accept = document.querySelector<HTMLButtonElement>('#acceptFrame')!;
  const retry = document.querySelector<HTMLButtonElement>('#retryFrame')!;
  const burst = document.querySelector<HTMLProgressElement>('#burst')!;
  const frameInfo = document.getElementById('frameInfo')!;
  const selector = new FrameSelector();
  const frame = document.createElement('canvas'),
    small = document.createElement('canvas');
  const ctx = small.getContext('2d', { willReadFrequently: true })!;
  let best: Candidate | undefined,
    saving = false,
    lastVideoTime = -1;
  function resetBurst(message = 'Waiting for a steady pose…') {
    best = undefined;
    selector.reset();
    burst.value = 0;
    frameInfo.textContent = message;
    chosen.width = 0;
    review.hidden = true;
    if (stream) guides.hidden = false;
    auto.disabled = false;
    if (stream && !saving) {
      video.hidden = false;
      snap.hidden = false;
      if (video.paused && video.srcObject)
        void video.play().catch(() => {
          info.textContent = 'Restart camera to resume.';
        });
    }
  }
  auto.onchange = () => {
    resetBurst();
    selection.hidden = !auto.checked || !stream;
  };
  retry.onclick = () => {
    resetBurst();
    alignment.reset();
    showGuide();
  };
  const shots: Partial<Record<View, Shot>> = {};
  let generation = 0;
  let target: View = 'front';
  let latest: { tilt: Tilt; time: number } | undefined;
  let stream: MediaStream | undefined;
  const guides = document.getElementById('guides')!;
  let model: Awaited<ReturnType<typeof loadPose>> | undefined;
  let timer: number | undefined;
  let yaw: number | undefined;
  const alignment = new Alignment();
  let poseState = 'Loading pose detection…';
  function showGuide() {
    if (!review.hidden || saving) return;
    if (latest && performance.now() - latest.time > 1000) {
      latest = undefined;
      yaw = undefined;
    }
    const tilt = latest?.tilt;
    if (burst.value && (!tilt || Math.abs(tilt.pitch) > 2 || Math.abs(tilt.roll) > 2))
      resetBurst('Level the phone to restart.');
    if (!tilt || Math.abs(tilt.roll) > 2 || Math.abs(tilt.pitch) > 2 || yaw === undefined) alignment.reset();
    const put = (name: string, value: number | undefined, limit: number) => {
      const cell = document.getElementById(name)!;
      cell.textContent = value === undefined ? '—' : value.toFixed(1) + '°';
      cell.parentElement!.dataset.state =
        value === undefined ? 'unknown' : Math.abs(value) <= limit ? 'good' : 'adjust';
    };
    put('liveRoll', tilt?.roll, 2);
    put('livePitch', tilt?.pitch, 2);
    put('liveYaw', yaw, 5);
    if (yaw !== undefined && Math.abs(yaw) <= 5 && !alignment.ready)
      document.getElementById('liveYaw')!.parentElement!.dataset.state = 'checking';
    snap.disabled = !tilt;
    poseInfo.textContent =
      target === 'side'
        ? 'Side · Face the right edge of the preview and let your arms hang naturally.'
        : clearance !== undefined && clearance < minClearance
          ? 'Front · Move both arms farther out until there is a visible gap at the waist.'
          : 'Front · Hold both arms slightly out from the waist.';
    const aim = target === 'front' ? 'Face the camera squarely.' : 'Stand side-on, facing right.';
    if (!tilt) info.textContent = 'Hold the phone upright in portrait, within 15° of level.';
    else if (Math.abs(tilt.roll) > 2) info.textContent = 'Rotate the phone until roll is near zero.';
    else if (Math.abs(tilt.pitch) > 2)
      info.textContent = tilt.pitch > 0 ? 'Aim the camera up slightly.' : 'Aim the camera down slightly.';
    else if (target === 'front' && clearance !== undefined && clearance < minClearance)
      info.textContent = 'Check arm clearance before capture.';
    else if (yaw === undefined) info.textContent = poseState + ' ' + aim;
    else if (Math.abs(yaw) > 5) info.textContent = turnPrompt(target, yaw);
    else if (!alignment.ready) info.textContent = 'Hold steady while the angle settles.';
    else info.textContent = 'All three angles look good. Hold steady.';
  }
  function orientation(event: DeviceOrientationEvent) {
    const angle = screen.orientation?.angle ?? 0;
    const tilt = angle === 0 ? phoneTilt(event.beta, event.gamma) : undefined;
    if (!tilt) yaw = undefined;
    latest = tilt ? { tilt, time: performance.now() } : undefined;
    showGuide();
  }
  async function trackYaw(id: number) {
    try {
      const pose = await loadPose();
      if (id !== generation) {
        pose.close();
        return;
      }
      model = pose;
      const tick = () => {
        if (generation !== id) return;
        timer = window.setTimeout(tick, 240);
        if (saving || !review.hidden) return;
        if (lastVideoTime === video.currentTime) {
          if (best && performance.now() - best.time > 1500) resetBurst('Waiting for new camera frames…');
          showGuide();
          return;
        }
        lastVideoTime = video.currentTime;
        try {
          yaw = undefined;
          clearance = undefined;
          const now = performance.now();
          if (video.readyState >= 2 && latest && now - latest.time < 1000 && video.videoWidth > 0) {
            const tilt = latest.tilt;
            const scale = Math.min(1, 1536 / Math.max(video.videoWidth, video.videoHeight));
            const w = Math.round(video.videoWidth * scale),
              h = Math.round(video.videoHeight * scale);
            if (frame.width !== w || frame.height !== h) {
              frame.width = w;
              frame.height = h;
            }
            frame.getContext('2d')!.drawImage(video, 0, 0, w, h);
            const factor = Math.min(1, 768 / Math.max(w, h));
            const sw = Math.round(w * factor),
              sh = Math.round(h * factor);
            if (small.width !== sw || small.height !== sh) {
              small.width = sw;
              small.height = sh;
            }
            ctx.drawImage(frame, 0, 0, sw, sh);
            const detected = pose.detect(small);
            try {
              const mask = detected.segmentationMasks?.[0];
              if (target === 'front' && mask) {
                try {
                  clearance = inspectMask(mask.getAsFloat32Array(), mask.width, mask.height, 0.5).clearance;
                } catch {
                  /* Incomplete frame. Keep the angle guide available. */
                }
              }
              const reading = assessYaw(detected.worldLandmarks?.[0] ?? [], target, latest.tilt);
              yaw = reading.yaw;
              if (auto.checked) {
                if (
                  !mask ||
                  yaw === undefined ||
                  Math.abs(yaw) > 5 ||
                  Math.max(Math.abs(tilt.roll), Math.abs(tilt.pitch)) > 2
                ) {
                  resetBurst('Waiting for all three angles and a clear outline…');
                } else {
                  const quality = frameQuality(
                    mask.getAsFloat32Array(),
                    sw,
                    sh,
                    ctx.getImageData(0, 0, sw, sh).data,
                    target,
                  );
                  if (typeof quality === 'string') resetBurst(quality);
                  else {
                    const candidate = { ...quality, time: now, tilt, yaw };
                    const { keep, count } = selector.add(candidate);
                    if (keep) {
                      best = candidate;
                      chosen.width = w;
                      chosen.height = h;
                      chosen.getContext('2d')!.drawImage(frame, 0, 0);
                    }
                    burst.value = count;
                    frameInfo.textContent = 'Hold still · ' + count + ' of 5 steady frames';
                    if (count === 5 && best) {
                      auto.disabled = true;
                      video.hidden = snap.hidden = true;
                      review.hidden = false;
                      guides.hidden = true;
                      accept.textContent = 'Use ' + target + ' frame';
                      frameInfo.textContent =
                        'Best ' + target + ' frame selected. Check head, feet and waist.';
                      info.textContent =
                        'Pitch ' +
                        best.tilt.pitch.toFixed(1) +
                        '° · Roll ' +
                        best.tilt.roll.toFixed(1) +
                        '° · Yaw ' +
                        best.yaw.toFixed(1) +
                        '°';
                    }
                  }
                }
              }
              poseState =
                reading.state === 'twisted'
                  ? 'Shoulders and hips disagree. Turn the whole body together.'
                  : 'Keep both shoulders and hips visible.';
            } finally {
              detected.close();
            }
          }
          alignment.update(yaw, latest?.tilt, performance.now());
          showGuide();
        } catch {
          resetBurst('Frame unavailable. Trying again…');
          poseState = 'Yaw unavailable. Check alignment visually.';
          showGuide();
        }
      };
      tick();
    } catch {
      if (id !== generation) return;
      resetBurst('Automatic selection unavailable. Use manual capture.');
      poseState = 'Yaw unavailable. Check alignment visually.';
      showGuide();
    }
  }
  function close() {
    generation++;
    clearTimeout(timer);
    model?.close();
    model = undefined;
    yaw = undefined;
    alignment.reset();
    guides.hidden = true;
    window.removeEventListener('deviceorientation', orientation);
    stream?.getTracks().forEach((t) => t.stop());
    stream = undefined;
    saving = false;
    accept.disabled = retry.disabled = false;
    lastVideoTime = -1;
    resetBurst();
    frame.width = small.width = 0;
    selection.hidden = true;
    latest = undefined;
    video.srcObject = null;
    video.hidden = stop.hidden = snap.hidden = true;
    open.disabled = false;
    info.textContent = '';
    poseInfo.textContent = '';
    clearance = undefined;
  }
  stop.onclick = close;
  for (const panel of document.querySelectorAll('details')) {
    if (panel.contains(open))
      panel.addEventListener('toggle', () => {
        if (!panel.open) close();
      });
  }
  document.getElementById('clearShots')!.onclick = () => {
    close();
    for (const view of ['front', 'side'] as const) {
      if (view === 'front') onFrontChange();
      delete shots[view];
      document.getElementById(view + 'Reading')!.textContent = '';
      (document.getElementById(view) as HTMLInputElement).value = '';
    }
    info.textContent = 'Photos cleared.';
  };
  window.addEventListener('pagehide', close);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) close();
  });
  for (const view of ['front', 'side'] as const) {
    document.getElementById(view)!.addEventListener('change', () => {
      if (view === 'front') onFrontChange();
      delete shots[view];
      document.getElementById(view + 'Reading')!.textContent = '';
    });
  }
  // On a LAN HTTP origin iOS only exposes the system camera via a file picker.
  // Open it synchronously from the tap so Safari retains user activation.
  const picker = document.querySelector<HTMLInputElement>('#nativeCamera')!;
  const frontButton = document.querySelector<HTMLButtonElement>('#nativeFront')!;
  const sideButton = document.querySelector<HTMLButtonElement>('#nativeSide')!;
  const help = document.getElementById('tiltHelp')!;
  const title = document.getElementById('cameraTitle')!;
  function nativeMode(reason: string) {
    open.hidden = true;
    document.getElementById('autoLabel')!.hidden = true;
    frontButton.hidden = sideButton.hidden = false;
    title.textContent = 'Take photos with your phone';
    help.textContent = reason + ' Use the phone camera without live tilt readings. Hold the phone level.';
    document.querySelector<HTMLDetailsElement>('#cameraPanel')!.open = true;
  }
  function take(view: View) {
    picker.value = '';
    info.textContent = 'Opening camera for the ' + view + ' view…';
    picker.onchange = () => {
      const file = picker.files?.[0];
      if (!file) return;
      if (view === 'front') onFrontChange();
      shots[view] = { file };
      const input = document.getElementById(view) as HTMLInputElement;
      input.value = '';
      input.dispatchEvent(new Event('input'));
      picker.value = '';
      document.getElementById(view + 'Reading')!.textContent = 'Captured with phone camera · no tilt reading';
      const missing = (['front', 'side'] as const).find(
        (v) => !shots[v] && !(document.getElementById(v) as HTMLInputElement).files?.length,
      );
      info.textContent = missing
        ? '1 of 2 photos ready. Take the ' + missing + ' photo.'
        : '2 of 2 photos ready. Check height and select Segment and fit.';
    };
    picker.click();
  }
  picker.addEventListener('cancel', () => {
    info.textContent = 'Capture cancelled. Previous photos kept.';
  });
  frontButton.onclick = () => take('front');
  sideButton.onclick = () => take('side');
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.DeviceOrientationEvent) {
    nativeMode(!window.isSecureContext ? 'Live preview requires HTTPS.' : 'Live sensors unavailable.');
  }
  open.onclick = async () => {
    const id = ++generation;
    open.disabled = true;
    stop.hidden = false;
    info.textContent = 'Waiting for camera and orientation access…';
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.DeviceOrientationEvent)
        throw Error('Use a secure page on a phone with orientation sensors, or choose files below.');
      const orientationAPI = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<string>;
      };
      if (orientationAPI.requestPermission && (await orientationAPI.requestPermission()) !== 'granted')
        throw Error('Motion access unavailable.');
      if (id !== generation) return;
      const source = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: 'user' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      if (id !== generation) {
        source.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = source;
      source.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (generation === id) close();
      });
      video.srcObject = stream;
      snap.disabled = true;
      video.hidden = false;
      window.addEventListener('deviceorientation', orientation);
      await video.play();
      if (id !== generation) return;
      video.hidden = snap.hidden = false;
      snap.disabled = true;
      target = 'front';
      selection.hidden = !auto.checked;
      resetBurst();
      snap.textContent = 'Capture front';
      info.textContent = 'Waiting for tilt readings. Use file inputs if sensors are unavailable.';
      guides.hidden = false;
      poseState = 'Loading pose detection…';
      showGuide();
      void trackYaw(id);
    } catch (e) {
      if (id !== generation) return;
      close();
      nativeMode(
        (e as Error).name === 'NotAllowedError'
          ? 'Camera or motion access was denied.'
          : (e as Error).message,
      );
    }
  };
  snap.onclick = () => {
    if (
      !latest ||
      (screen.orientation?.angle ?? 0) !== 0 ||
      performance.now() - latest.time > 1000 ||
      video.videoWidth >= video.videoHeight ||
      !video.videoWidth
    ) {
      info.textContent = 'Check portrait framing and wait for a fresh tilt reading.';
      return;
    }
    const { tilt } = latest;
    const capturedYaw = yaw;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')!.drawImage(video, 0, 0);
    storeFrame(canvas, tilt, capturedYaw);
  };
  accept.onclick = () => {
    if (best && !review.hidden) storeFrame(chosen, best.tilt, best.yaw);
  };
  function storeFrame(canvas: HTMLCanvasElement, tilt: Tilt, capturedYaw: number | undefined) {
    if (saving) return;
    saving = true;
    accept.disabled = retry.disabled = auto.disabled = true;
    const id = generation;
    snap.hidden = true;
    canvas.toBlob(
      (blob) => {
        if (id !== generation) return;
        saving = false;
        accept.disabled = retry.disabled = false;
        auto.disabled = !review.hidden;
        snap.hidden = !review.hidden;
        if (!blob) {
          info.textContent = 'Capture failed. Please retry.';
          return;
        }
        if (target === 'front') {
          onFrontChange();
          delete shots.side;
          document.getElementById('sideReading')!.textContent = '';
        }
        shots[target] = { file: new File([blob], target + '.jpg', { type: 'image/jpeg' }), tilt };
        const fileInput = document.getElementById(target) as HTMLInputElement;
        fileInput.value = '';
        fileInput.dispatchEvent(new Event('input'));
        document.getElementById(target + 'Reading')!.textContent =
          'Captured · pitch ' +
          tilt.pitch +
          '°, roll ' +
          tilt.roll +
          '° · yaw ' +
          (capturedYaw === undefined ? 'unavailable' : '≈ ' + capturedYaw.toFixed(1) + '°');
        if (target === 'front') {
          target = 'side';
          resetBurst();
          alignment.reset();
          clearance = undefined;
          yaw = undefined;
          showGuide();
          snap.textContent = 'Capture side';
        } else {
          close();
          info.textContent = 'Both views captured. Check height and select Segment and fit.';
        }
      },
      'image/jpeg',
      0.95,
    );
  }
  return shots;
}
