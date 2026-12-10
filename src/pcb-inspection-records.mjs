/* SPDX-License-Identifier: MPL-2.0 */
// Dense PCB saved records borrow renderer primitives. Object properties are
// materialized on inspection, without retaining S-expressions for the board.
export function createPCBRecordIndex(path, capacity, geometry, ambiguous) {
  const indexByUuid = new Map();
  const textFields = new Array(capacity * 3);
  const numbers = new Float64Array(capacity * 7);
  const inspected = new Map();

  function add(uuid, type, net, layer, at, end, width, size, drill) {
    const index = indexByUuid.has(uuid) ? indexByUuid.get(uuid) : indexByUuid.size;
    indexByUuid.set(uuid, index);
    const t = index * 3, n = index * 7;
    textFields[t] = type;
    textFields[t + 1] = net;
    textFields[t + 2] = layer;
    numbers[n] = at?.x ?? NaN;
    numbers[n + 1] = at?.y ?? NaN;
    numbers[n + 2] = end?.x ?? NaN;
    numbers[n + 3] = end?.y ?? NaN;
    numbers[n + 4] = width ?? NaN;
    numbers[n + 5] = size ?? NaN;
    numbers[n + 6] = drill ?? NaN;
  }

  function get(uuid) {
    const index = indexByUuid.get(uuid);
    if (index === undefined) return null;
    if (inspected.has(index)) return inspected.get(index);
    const t = index * 3, n = index * 7;
    const point = offset => Number.isNaN(numbers[offset]) ? null
      : {x:numbers[offset], y:numbers[offset + 1]};
    const number = offset => Number.isNaN(numbers[offset]) ? undefined : numbers[offset];
    const primitives = geometry(uuid);
    const record = {
      id:path + '#' + uuid, uuid, type:textFields[t], net:textFields[t+1], layer:textFields[t+2],
      layers:[...new Set(primitives.map(p=>p.layer).filter(Boolean))],
      position:point(n), end:point(n+2), width:number(n+4), size:number(n+5), drill:number(n+6),
      primitives, path,
    };
    inspected.set(index,record);
    return record;
  }

  const prefix = path + '#';
  return {
    add,
    byId: id => typeof id==='string' && id.startsWith(prefix) ? get(id.slice(prefix.length)) : null,
    byUuid: uuid => ambiguous.has(uuid) ? null : get(uuid),
  };
}
