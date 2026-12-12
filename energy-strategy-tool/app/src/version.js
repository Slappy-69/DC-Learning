// The program's version (owner, 2026-12-10, through the coordinating session: "just build everything you can and get it
// on your version of 1.0"). It names the program the owner installs and the files it saves; the model engine keeps its
// own version (engine/run.js ENGINE_VERSION), raised when results change. index.html carries the same number in
// <meta name="program-version">, where the Windows packaging reads it (packaging/lib/common.mjs); Node test 111 checks
// that the two agree.
export const APP_VERSION = '1.0.0';
export const APP_VERSION_LABEL = '1.0';
