import { loadPose } from './pose';
import { torsoYaw, type Tilt, type View } from './camera';

// For a rear-facing camera on an upright portrait phone, earth-up in
// device coordinates is the last row of Rz(alpha) Rx(beta) Ry(gamma).
// Compass heading cancels. Positive pitch looks down. Positive roll
// puts the top of a vertical edge to the right in the captured frame.
export function phoneTilt(beta: number | null, gamma: number | null): Tilt | undefined {
  if (beta === null || gamma === null || !Number.isFinite(beta + gamma)) return;
  const rad = Math.PI / 180;
  const b = beta * rad,
    g = gamma * rad;
  const pitch = Math.asin(Math.cos(b) * Math.cos(g)) / rad;
  const roll = Math.atan2(-Math.cos(b) * Math.sin(g), Math.sin(b)) / rad;
  if (Math.max(Math.abs(pitch), Math.abs(roll)) > 15.00001) return;
  return { pitch: Math.round(pitch * 10) / 10, roll: Math.round(roll * 10) / 10 };
}

type Shot = { file: File; tilt: Tilt };
export function phoneCapture() {
  const video = document.querySelector<HTMLVideoElement>('#preview')!;
  const open = document.querySelector<HTMLButtonElement>('#openPhone')!;
  const stop = document.querySelector<HTMLButtonElement>('#closePhone')!;
  const info = document.getElementById('phoneInfo')!;
  const snap = document.querySelector<HTMLButtonElement>('#snap')!;
  const shots: Partial<Record<View, Shot>> = {};
  let generation = 0;
  let target: View = 'front';
  let latest: { tilt: Tilt; time: number } | undefined;
  let stream: MediaStream | undefined;
  const guides = document.getElementById('guides')!;
  let model: Awaited<ReturnType<typeof loadPose>> | undefined;
  let timer: number | undefined;
  let yaw: number | undefined;
  let poseState = 'Loading pose detection…';
  function showGuide() {
    if (latest && performance.now() - latest.time > 1000) {
      latest = undefined;
      yaw = undefined;
    }
    const tilt = latest?.tilt;
    const put = (name: string, value: number | undefined, limit: number) => {
      const cell = document.getElementById(name)!;
      cell.textContent = value === undefined ? '—' : value.toFixed(1) + '°';
      cell.parentElement!.dataset.state =
        value === undefined ? 'unknown' : Math.abs(value) <= limit ? 'good' : 'adjust';
    };
    put('liveRoll', tilt?.roll, 2);
    put('livePitch', tilt?.pitch, 2);
    put('liveYaw', yaw, 5);
    snap.disabled = !tilt;
    const aim = target === 'front' ? 'Face the camera squarely.' : 'Stand side-on, facing right.';
    if (!tilt) info.textContent = 'Hold the phone upright in portrait, within 15° of level.';
    else if (Math.abs(tilt.roll) > 2) info.textContent = 'Rotate the phone until roll is near zero.';
    else if (Math.abs(tilt.pitch) > 2)
      info.textContent = tilt.pitch > 0 ? 'Aim the camera up slightly.' : 'Aim the camera down slightly.';
    else if (yaw === undefined) info.textContent = poseState + ' ' + aim;
    else if (Math.abs(yaw) > 5) info.textContent = aim + ' Turn shoulders and hips together.';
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
      const pose = await loadPose(false);
      if (id !== generation) {
        pose.close();
        return;
      }
      model = pose;
      const tick = () => {
        if (generation !== id) return;
        try {
          yaw = undefined;
          if (video.readyState >= 2 && latest) {
            const detected = pose.detect(video);
            try {
              yaw = torsoYaw(detected.worldLandmarks?.[0] ?? [], target, latest.tilt);
            } finally {
              detected.close();
            }
          }
          poseState = 'Keep both shoulders and hips visible.';
          showGuide();
          timer = window.setTimeout(tick, 300);
        } catch {
          poseState = 'Yaw unavailable. Check alignment visually.';
          showGuide();
        }
      };
      tick();
    } catch {
      if (id !== generation) return;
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
    guides.hidden = true;
    window.removeEventListener('deviceorientation', orientation);
    stream?.getTracks().forEach((t) => t.stop());
    stream = undefined;
    latest = undefined;
    video.srcObject = null;
    video.hidden = stop.hidden = snap.hidden = true;
    open.disabled = false;
    info.textContent = '';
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
      delete shots[view];
      document.getElementById(view + 'Reading')!.textContent = '';
    });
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
        throw Error('Orientation unavailable. You can still use the file inputs.');
      if (id !== generation) return;
      const source = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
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
      await video.play();
      if (id !== generation) return;
      video.hidden = snap.hidden = false;
      snap.disabled = true;
      target = 'front';
      snap.textContent = 'Capture front';
      info.textContent = 'Waiting for tilt readings. Use file inputs if sensors are unavailable.';
      guides.hidden = false;
      poseState = 'Loading pose detection…';
      showGuide();
      window.addEventListener('deviceorientation', orientation);
      void trackYaw(id);
    } catch (e) {
      if (id !== generation) return;
      close();
      info.textContent = (e as Error).message;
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
    const id = generation;
    snap.hidden = true;
    canvas.toBlob(
      (blob) => {
        if (id !== generation) return;
        snap.hidden = false;
        if (!blob) {
          info.textContent = 'Capture failed. Please retry.';
          return;
        }
        if (target === 'front') {
          delete shots.side;
          document.getElementById('sideReading')!.textContent = '';
        }
        shots[target] = { file: new File([blob], target + '.jpg', { type: 'image/jpeg' }), tilt };
        (document.getElementById(target) as HTMLInputElement).value = '';
        document.getElementById(target + 'Reading')!.textContent =
          'Captured · pitch ' +
          tilt.pitch +
          '°, roll ' +
          tilt.roll +
          '° · yaw ' +
          (capturedYaw === undefined ? 'unavailable' : '≈ ' + capturedYaw.toFixed(1) + '°');
        if (target === 'front') {
          target = 'side';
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
  };
  return shots;
}
