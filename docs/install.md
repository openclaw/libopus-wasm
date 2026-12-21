# Install

`libopus-wasm` ships precompiled WebAssembly. Installing it pulls no native
toolchain and runs no build step — the `.wasm` is inlined into the published
JavaScript.

## Add the package

```bash
npm install libopus-wasm
# or
pnpm add libopus-wasm
# or
yarn add libopus-wasm
```

## Requirements

- **Node:** 22 or newer. The package is ESM-only (`"type": "module"`).
- **Browsers:** any engine with WebAssembly and ES2022 — every current
  evergreen browser qualifies.
- **No cross-origin isolation.** The module is single-threaded and needs neither
  `SharedArrayBuffer` nor COOP/COEP headers.

## Entry points

| Import | Runtime | Use it for |
| --- | --- | --- |
| `libopus-wasm` | Browser + Node | The full encoder/decoder API. Browser-safe. |
| `libopus-wasm/discordjs` | Node only | Async `@discordjs/opus`-style adapter using `Buffer`. |

```ts
import { createEncoder, createDecoder } from "libopus-wasm";
import { OpusEncoder } from "libopus-wasm/discordjs";
```

The main entry is browser-safe and self-contained. The `discordjs` adapter
imports `node:buffer`, so it is Node-only by design — see
[discord.js compatibility](discordjs.md).

## Module format

The package is pure ESM with bundled TypeScript declarations:

```json
{
  "exports": {
    ".": { "types": "./dist/index.d.ts", "browser": "./dist/index.js", "import": "./dist/index.js" },
    "./discordjs": { "types": "./dist/discordjs.d.ts", "import": "./dist/discordjs.js" }
  }
}
```

From a CommonJS file, use a dynamic `import()`. This example prints the bundled libopus version:

```js
import("libopus-wasm")
  .then(({ loadLibopus }) => loadLibopus())
  .then(({ version }) => console.log(version));
```

## TypeScript

The package exports `OpusEncoderHandle` and `OpusDecoderHandle` types.
`Application`, `Signal`, `Bitrate` and `Bandwidth` have both type and value
exports. `EncoderCtl` and `DecoderCtl` are objects of request codes.
Include `ESNext.Disposable` or a newer equivalent in your TypeScript libraries
for `Symbol.dispose`. The Discord adapter also needs Node types for `Buffer`.

## Building from source

The npm package is all you need to use the codec. If you want to compile
libopus yourself — to pin a different version or audit the toolchain — see
[Building from source](building.md). It requires Emscripten (`emcc`) on `PATH`.

## Next

- [Quickstart](quickstart.md) — encode and decode a frame.
- [Browser usage](browser.md) — bundlers and Web Audio capture.
