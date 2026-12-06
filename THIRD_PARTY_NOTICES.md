# Third-party notices

This `feature/mit-js` branch uses a clean-room JS G2P and does not ship the espeak-ng/Piper G2P WASM in the npm package.

The npm tarball contains only `dist/index.js`, `dist/g2p.js`, `dist/snt_voice.js`, `dist/snt_voice.wasm`, voice config/data files, and README. No `snt_g2p.*` files are included.

The voice WASM runtime is MIT (Kapas/Piper runtime kernel). Model weights are MIT. Permissive transitive build/runtime packages are not bundled.
