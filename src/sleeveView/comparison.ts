import { pageNav } from '../pages';
import './comparison.css';
const root = document.querySelector<HTMLElement>('#comparison')!;
root.innerHTML = `<header><div id="nav"></div><h1>Sleeve fitting comparison</h1><p>Original and recut are sewn and settled separately on the same figure. Drag either jacket to rotate both; scroll to pan.</p></header><div class="comparison-grid"><section><div class="heading"><div><h2>Original</h2><p>Unaltered sleeve head</p></div><span class="status">Dressing…</span></div><iframe title="Original sleeve in 3D" src="/drape.html?sleeve-compare#mtoc-lounge-jacket"></iframe></section><section><div class="heading"><div><h2>Recut</h2><p>Crown lowered ¼″ · front ease shifted</p></div><span class="status">Dressing…</span></div><iframe title="Recut sleeve in 3D" src="/drape.html?sleeve-compare&amp;sleeve-trial=lower-quarter&amp;sleeve-ease=shoulder#mtoc-lounge-jacket"></iframe></section></div><p class="note">Both are fresh drapes, not deformations of a previous preview. Allow both jackets to settle before comparing the front armhole.</p>`;
document.querySelector('#nav')!.append(pageNav('/sleeve-comparison.html'));
const frames = [...document.querySelectorAll<HTMLIFrameElement>('iframe')];
window.addEventListener('message', event => {
  if (event.origin !== location.origin) return;
  const index = frames.findIndex(frame => frame.contentWindow === event.source);
  if(index < 0) return;
  if(event.data?.type === 'sleeve-camera') frames[1-index]!.contentWindow?.postMessage(event.data, location.origin);
  if(event.data?.type === 'sleeve-status') document.querySelectorAll('.status')[index]!.textContent=event.data.text.replace(' · drag a handle to update','');
});
