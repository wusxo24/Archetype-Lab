export const coreTypes = Array.from({length:9}, (_, i) => String(i+1));

export function wings(core:string) {
  const i = coreTypes.indexOf(core);
  return i < 0 ? [] : [coreTypes[(i+8)%9], coreTypes[(i+1)%9]];
}

export function readEnneagram(label:string) {
  const match = /^([1-9])(?:w([1-9]))?$/i.exec(label.trim());
  if (!match) return undefined;
  const [,core,wing=""] = match;
  if (wing && !wings(core).includes(wing)) return undefined;
  return {core,wing};
}
