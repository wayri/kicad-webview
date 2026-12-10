/* SPDX-License-Identifier: MPL-2.0 */
// Keep offline and classic builds self-contained, while leaving the engine
// uninitialized until the first 3D view. The vendored bundle is an IIFE.
export function inline3DEngine(bundle) {
  return `let engine;
export async function loadThree() {
  if (!engine) {
${bundle}
    engine = SpikeBoard3D;
  }
  return engine;
}
`;
}
