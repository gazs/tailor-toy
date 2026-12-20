// Controlled stress test, not a measured MediaPipe error distribution.
// Generate world landmarks in camera coordinates, never pass the target
// yaw itself to the fitter. Use a separate stream to preserve matched pairs.
export function simulateLandmarks(id, view, camera, frame = 0) {
  let state = (0x51ac0249 ^ Math.imul(id + 1, 0x9e3779b9) ^ (view === 'side' ? 0x1234abcd : 0)) >>> 0;
  function random() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  }
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const rad = Math.PI / 180;
  const pitch = camera.pitch * rad,
    roll = camera.roll * rad;
  const points = Array(25);
  const mode = (id + (view === 'side' ? 5 : 0)) % 10;
  const condition = mode === 0 ? 'hidden' : mode === 1 ? 'twisted' : 'noisy';
  const heading = camera.yaw + (view === 'side' ? -90 : 0) + normal() * 2;
  // Keep the same heading bias and twist over successive frames.
  const twist = condition === 'twisted' ? (random() < 0.5 ? -30 : 30) : 0;
  state ^= Math.imul(frame, 0x85ebca6b);
  for (const [index, width] of [
    [11, 0.4],
    [23, 0.3],
  ]) {
    const turn = index === 11 ? twist : 0;
    const a = (heading + turn) * rad;
    for (const [j, sign] of [
      [index, 1],
      [index + 1, -1],
    ]) {
      const across = (sign * width * Math.cos(a)) / 2;
      const depth = (sign * width * Math.sin(a)) / 2;
      const down = index === 11 ? -0.45 : 0;
      const y = down * Math.cos(pitch) + depth * Math.sin(pitch);
      points[j] = {
        x: across * Math.cos(roll) - y * Math.sin(roll) + 0.01 * normal(),
        y: across * Math.sin(roll) + y * Math.cos(roll) + 0.01 * normal(),
        z: down * Math.sin(pitch) - depth * Math.cos(pitch) + 0.01 * normal(),
        visibility: condition === 'hidden' && j === 23 ? 0.1 : 1,
      };
    }
  }
  return { condition, points };
}
