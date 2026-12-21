# libopus-wasm

![libopus-wasm banner](docs/assets/readme-banner.jpg)

[![CI](https://github.com/openclaw/libopus-wasm/actions/workflows/ci.yml/badge.svg)](https://github.com/openclaw/libopus-wasm/actions/workflows/ci.yml)
[![Docs](https://img.shields.io/badge/docs-libopus--wasm.dev-6d4aff)](https://libopus-wasm.dev)

Encode Int16 or Float32 PCM into raw Opus packets and decode them in Node
or a browser. The ES module embeds [libopus](https://opus-codec.org/) as
WebAssembly. It needs no native build or separate `.wasm` download.

Defaults are 48 kHz stereo and 20 ms frames. For Ogg or WebM, demux the
container before decoding. See the [Prism example](https://libopus-wasm.dev/discordjs.html#prism-pipelines).

## Install

```bash
npm install libopus-wasm
```

The package ships ESM and TypeScript declarations. Use Node 22+ or a modern browser.

## Quick start

```ts
import { createDecoder, createEncoder, getPacketInfo } from "libopus-wasm";

const encoder = await createEncoder(); // 48 kHz, stereo, 20 ms, audio
const decoder = await createDecoder();

const pcm = new Int16Array(encoder.frameSize * encoder.channels); // 960 * 2
const packet = encoder.encode(pcm);    // Uint8Array — one raw Opus packet
const info = await getPacketInfo(packet); // duration, frames, bandwidth
const frame = decoder.decode(packet);  // Int16Array — interleaved PCM

encoder.free();
decoder.free();
```

Both factories share one lazily loaded WASM module. Keep the handles for
the stream's lifetime and call `free()` when finished.

## Examples

### Float32 PCM

Encode and decode floats directly — ideal for Web Audio:

```ts
const frame = new Float32Array(encoder.frameSize * encoder.channels); // [-1, 1]
const packet = encoder.encodeFloat(frame);
const decoded = decoder.decodeFloat(packet); // Float32Array
```

### Batches

```ts
const packets = encoder.encodeFrames([frameA, frameB, frameC]); // Uint8Array[]
const frames = decoder.decodeFrames(packets);                   // Int16Array[]
```

### Packet loss: FEC + concealment

```ts
const encoder = await createEncoder({ fec: true, packetLossPercent: 15 });

const recovered = nextPacket
  ? decoder.decode(nextPacket, { decodeFec: true, frameSize: 960 })
  : decoder.decodePacketLoss(960);
if (nextPacket) {
  const current = decoder.decode(nextPacket);
}
```

See [Packet loss](https://libopus-wasm.dev/packet-loss.html) for the full receive loop.

### Tuning the encoder

```ts
import { Application, Bandwidth, Signal, createEncoder } from "libopus-wasm";

const encoder = await createEncoder({
  application: Application.Audio,
  bitrate: 96000,        // or "auto" / "max"
  complexity: 10,        // 0..10
  signal: Signal.Music,
  vbr: true,
});

encoder.setBitrate(128000);
encoder.setMaxBandwidth(Bandwidth.Wideband);
encoder.getBitrate();    // 128000
```

### Deterministic cleanup with `using`

```ts
{
  using encoder = await createEncoder();
  using decoder = await createDecoder();
  decoder.decode(encoder.encode(new Int16Array(960 * 2)));
} // both freed automatically at scope exit
```

## discord.js compatibility

`libopus-wasm/discordjs` matches the [`@discordjs/opus`](https://github.com/discordjs/opus)
method shape, minus the native toolchain. It is Node-only (uses `Buffer`) and
loads asynchronously:

```ts
import { OpusEncoder } from "libopus-wasm/discordjs";

const opus = await OpusEncoder.create(48000, 2);
const pcmBuffer = Buffer.alloc(960 * 2 * 2);
const packet = opus.encode(pcmBuffer);
const decoded = opus.decode(packet);
opus.setBitrate(64000);
opus.setFEC(true);
opus.free();
```

Or construct directly and await `ready` to keep existing call sites:

```ts
const opus = new OpusEncoder(48000, 2);
await opus.ready;
```

More in [discord.js compatibility](https://libopus-wasm.dev/discordjs.html).

## Browser

The main entry inlines the WASM, so it bundles with no plugins and needs no
cross-origin isolation. Web Audio delivers Float32 samples that go straight into
`encodeFloat` — see [Browser usage](https://libopus-wasm.dev/browser.html) for a
microphone-capture walkthrough.

## API overview

Full reference with every option and constant lives at
[libopus-wasm.dev/api-reference](https://libopus-wasm.dev/api-reference.html).

### Top-level

| Function | Returns | Description |
| --- | --- | --- |
| `loadLibopus()` | `Promise<{ version }>` | Loads the module; returns the bundled libopus version. |
| `createEncoder(options?)` | `Promise<OpusEncoderHandle>` | Create a raw-packet encoder. |
| `createDecoder(options?)` | `Promise<OpusDecoderHandle>` | Create a raw-packet decoder. |
| `getPacketInfo(packet, options?)` | `Promise<OpusPacketInfo>` | Validate a raw packet and return duration, frame count, channels, and bandwidth. |

### Encoder

| Member | Description |
| --- | --- |
| `encode(pcm, options?)` | Encode one Int16 frame (`Int16Array \| Uint8Array`) → `Uint8Array`. |
| `encodeFloat(pcm, options?)` | Encode one `Float32Array` frame → `Uint8Array`. |
| `encodeFrames` / `encodeFloatFrames` | Batch variants → `Uint8Array[]`. |
| `setBitrate` / `getBitrate` | Bitrate (`number \| "auto" \| "max"`). |
| `setComplexity` `setSignal` `setMaxBandwidth` | Quality and bandwidth controls. |
| `setVbr` `setVbrConstraint` `setDtx` | Rate-mode controls. |
| `setFec` `setPacketLossPercent` | Loss-resilience controls. |
| `getLookahead` `getInDtx` | Encoder state. |
| `encoderCtl(request, value)` | Curated integer-setter [CTL passthrough](https://libopus-wasm.dev/ctl.html). |
| `reset()` | Clear stream history and keep encoder settings. |
| `free()` / `[Symbol.dispose]()` | Release WASM memory. |

Read-only: `application`, `channels`, `frameSize`, `sampleRate`.

### Decoder

| Member | Description |
| --- | --- |
| `decode(packet, options?)` | Decode a packet (or `null` for PLC) → `Int16Array`. |
| `decodeFloat(packet, options?)` | Decode → `Float32Array`. |
| `decodeFrames` / `decodeFloatFrames` | Batch variants; `null` entries are concealed. |
| `decodePacketLoss(frameSize?)` | Synthesize one concealment frame. |
| `decodePacketLossFloat(frameSize?)` | Float32 variant. |
| `decoderCtl(request, value)` | Integer-setter CTL passthrough. |
| `reset()` | Clear stream history for a new stream. |
| `free()` / `[Symbol.dispose]()` | Release WASM memory. |

Read-only: `channels`, `maxFrameSize`, `sampleRate`.

### Constants

`Application` (`Voip`, `Audio`, `RestrictedLowDelay`) ·
`Signal` (`Auto`, `Voice`, `Music`) ·
`Bitrate` (`Auto`, `Max`) ·
`Bandwidth` (`Narrowband`…`Fullband`) ·
`EncoderCtl` / `DecoderCtl` request codes ·
`OpusError` (`code`, `codeName`, `operation`) ·
`OpusErrorCode` · `isOpusError`.

### Supported formats

| Constraint | Allowed values |
| --- | --- |
| Sample rate | `8000`, `12000`, `16000`, `24000`, `48000` Hz |
| Channels | `1` (mono), `2` (stereo) |
| Encode frame duration | `2.5`, `5`, `10`, `20`, `40`, `60` ms |
| Decode output capacity | up to `120` ms |
| PLC / FEC frame size | multiples of `2.5` ms, up to `120` ms |

Validation errors (wrong frame size, out-of-range option, empty packet,
non-allow-listed CTL) throw a `RangeError` before reaching WASM; libopus errors
surface as `OpusError`.

## Build from source

The npm package ships compiled output, so using it needs no toolchain. Building
from source requires Emscripten (`emcc`) on `PATH`:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm exec vitest run
```

`pnpm build` downloads `libopus 1.6.1` from Xiph.Org, verifies the pinned
SHA-256, compiles it with Emscripten, and emits a single-file ES module under
`dist/generated/`. See [Building from source](https://libopus-wasm.dev/building.html).

## Benchmark

Compare against the native `@discordjs/opus` addon on your machine.

```bash
pnpm benchmark
```

See [Benchmark](https://libopus-wasm.dev/benchmark.html) for sample results,
the manual CI workflow and allocation profiling.

## Documentation & license

Full docs: **[libopus-wasm.dev](https://libopus-wasm.dev)**. Released under the
[MIT license](LICENSE); libopus carries its own BSD license, reproduced in
[THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md). Not affiliated with Xiph.Org.
