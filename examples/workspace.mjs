/* SPDX-License-Identifier: MPL-2.0 */
import { WorkspaceViewer } from '../src/index.mjs';

const params = new URLSearchParams(location.search);
const viewer = new WorkspaceViewer('#workspace', {
  theme: params.get('theme') === 'light' ? 'light' : 'dark',
});
window.addEventListener('pagehide', () => viewer.dispose(), {once:true});
try {
  const ready = await viewer.loadProject(params.get('src') || '../fixtures/kero-encoder/project.json');
  const tab = params.get('tab');
  if (ready && tab) await viewer.showTab(tab);
} catch (error) {
  const panel = document.querySelector('#error');
  panel.textContent = error.message;
  panel.hidden = false;
}
