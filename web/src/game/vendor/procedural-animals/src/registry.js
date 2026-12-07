// LOCAL MODIFICATION (Veyrmarch): only the species the game uses are listed, so the bundle carries four
// species and not twenty-four. Re-add a line here to use another species.
// Species registry. String ids resolve through loaders (dynamic imports), so a bundler only pulls in
// the species a game actually asks for. Species modules can also be imported and registered
// directly: `import wolf from 'procedural-animals/species/wolf'; createAnimal(wolf, ...)`.
const loaders = {
  deer: () => import('./species/deer/index.js'),
  dog: () => import('./species/dog/index.js'),
  horse: () => import('./species/horse/index.js'),
  wolf: () => import('./species/wolf/index.js'),
};
const loaded = new Map();

export function registerSpecies(mod) {
  const s = mod.default || mod;
  loaded.set(s.id, s);
  return s;
}

export async function loadSpecies(id) {
  if (typeof id === 'object' && id) return registerSpecies(id);
  if (loaded.has(id)) return loaded.get(id);
  const l = loaders[id];
  if (!l) throw new Error(`procedural-animals: unknown species "${id}". Known: ${listSpecies().join(', ')}`);
  return registerSpecies(await l());
}

export function getLoadedSpecies(id) { return loaded.get(id); }
export function listSpecies() { return [...new Set([...Object.keys(loaders), ...loaded.keys()])]; }
export function addLoader(id, fn) { loaders[id] = fn; }
