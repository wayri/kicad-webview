/* SPDX-License-Identifier: MPL-2.0 */
const utf8 = new TextDecoder('utf-8', {ignoreBOM:true});

class PackedBoardSource {
  #bytes;
  constructor(bytes) { this.#bytes = bytes; }
  text() { return utf8.decode(this.#bytes); }
  equals(other) {
    const a=this.#bytes,b=other.#bytes;
    if(a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
    return true;
  }
}

export function retainBoardSource(text, threshold) {
  // A caller can supply JS text that has no exact UTF-8 representation.
  return text.length>threshold && text.isWellFormed?.() ? new PackedBoardSource(new TextEncoder().encode(text)) : text;
}
// The transport hands over its private byte buffer. Match TextDecoder's
// default treatment of a single leading UTF-8 BOM on downloaded text.
export function retainDownloadedBoard(bytes) {
  const bom = bytes[0]===0xef && bytes[1]===0xbb && bytes[2]===0xbf;
  return new PackedBoardSource(bom ? bytes.subarray(3) : bytes);
}
export function savedSourceText(source) {
  return source instanceof PackedBoardSource ? source.text() : source;
}
export function sameSavedSource(a,b) {
  if(a===b)return true;
  if(a instanceof PackedBoardSource && b instanceof PackedBoardSource)return a.equals(b);
  return savedSourceText(a)===savedSourceText(b);
}
export function viewerSourceValue(viewer) {
  return viewer.sourcePayload ?? viewer.source;
}
