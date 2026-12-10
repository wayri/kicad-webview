/* SPDX-License-Identifier: MPL-2.0 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {inline3DEngine} from '../scripts/inline-3d-engine.mjs';

test('a self-contained viewer initializes the vendored engine only once on demand', async () => {
  const fakeBundle = "var SpikeBoard3D = (() => ({ receiver: globalThis.webView3DProbe() }))();";
  let calls = 0;
  globalThis.webView3DProbe = () => ++calls;
  try {
    const bytes = Buffer.from(inline3DEngine(fakeBundle)).toString('base64');
    const {loadThree} = await import('data:text/javascript;base64,' + bytes);
    assert.equal(calls, 0);
    const [first, second] = await Promise.all([loadThree(), loadThree()]);
    assert.strictEqual(first, second);
    assert.equal(calls, 1);
  } finally {
    delete globalThis.webView3DProbe;
  }
});
