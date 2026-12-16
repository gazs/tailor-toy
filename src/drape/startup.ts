// Let Safari paint each label before starting synchronous work on the main
// thread. Background tabs can suspend animation frames, so don't wait on them.
function paint() {
  if (document.hidden) return Promise.resolve();
  return new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

export async function startViewer(
  graphics: () => void,
  garment: () => Promise<{ triangles: number; source: 'static' | 'cached' | 'live' }>,
  render: () => Promise<void>,
) {
  const cover = document.getElementById('startup')!;
  const viewer = document.getElementById('drape')!;
  viewer.inert = true;
  const timings: [string, number][] = [];
  let previous = 0;
  function record(label: string) {
    const now = performance.now();
    timings.push([label, now - previous]);
    previous = now;
  }
  async function step(number: number, label: string, detail: string) {
    cover.querySelector('span')!.textContent = `${number} of 4 · ${label}`;
    cover.querySelector('small')!.textContent = detail;
    await paint();
  }

  try {
    record('Open page and load viewer');
    await step(2, 'Preparing 3D graphics', 'Setting up the lighting and fabric shaders on this device.');
    graphics();
    record('Prepare 3D graphics');
    await step(3, 'Preparing the garment', 'Fitting the cloth panels to the mannequin and matching their seams.');
    const { triangles, source } = await garment();
    record({ static: 'Load precomputed garment', cached: 'Prepare garment (cached mesh)', live: 'Build garment' }[source]);
    await step(4, 'Drawing the first view', `Preparing the mannequin and drawing ${triangles.toLocaleString()} cloth triangles.`);
    await render();
    await paint();
    record('Draw first view');

    const details = document.createElement('details');
    details.id = 'startup-times';
    const summary = document.createElement('summary');
    const seconds = (ms: number) => ms < 100 ? Math.round(ms) + ' ms' : (ms / 1000).toFixed(1) + ' s';
    summary.textContent = 'Loading time · ' + seconds(previous);
    details.append(summary);
    const longest = Math.max(...timings.map(([, duration]) => duration));
    for (const [label, duration] of timings) {
      const row = document.createElement('div');
      const time = document.createElement('span');
      time.textContent = seconds(duration);
      row.append(label, time);
      if (duration === longest) row.className = 'longest';
      details.append(row);
    }
    document.getElementById('outfit')!.after(details);
    viewer.inert = false;
    cover.remove();
  } catch (error) {
    console.error(error);
    cover.dispatchEvent(new Event('startup-failed'));
  }
}
