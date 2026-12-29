// The street packs inside the Windows program (owner, 2026-12-29; OPEN-QUESTIONS 420): served by the program itself from its
// own folder, piece by piece, and read like a file from the disk. [] anywhere else: the web page never asks.
export async function bundledPacks() {
  if (typeof location === 'undefined' || location.protocol !== 'app:') return [];
  const r = await fetch('streets.json');
  if (!r.ok) return [];
  return (await r.json()).map(({ file, bytes }) => ({
    name: file, size: bytes, bundled: true,
    slice: (from, to) => ({ arrayBuffer: async () => { const x = await fetch(`streets/${file}`, { headers: { Range: `bytes=${from}-${to - 1}` } }); if (x.status !== 206) throw new Error('not served'); return x.arrayBuffer(); } }),
  }));
}
