# discord.js compatibility

`libopus-wasm/discordjs` provides a Node adapter for code using
[`@discordjs/opus`](https://github.com/discordjs/opus). It accepts PCM bytes
and returns Node buffers. Await initialization before calling codec methods.

This entry point uses `node:buffer` and is **Node-only**. For browsers, use the
main [`libopus-wasm`](api-reference.md) entry directly.

## Asynchronous initialization

`@discordjs/opus` builds its encoder synchronously in the constructor. WASM
compiles asynchronously, so the adapter has to as well. There are two ways to
wait for it.

### Recommended: the async factory

```ts
import { OpusEncoder } from "libopus-wasm/discordjs";

const opus = await OpusEncoder.create(48000, 2);

const packet = opus.encode(pcmBuffer); // Buffer
const frame = opus.decode(packet);     // Buffer
opus.free();
```

### Or construct and await `ready`

This keeps `new OpusEncoder(...)` calls compatible with existing code:

```ts
const opus = new OpusEncoder(48000, 2);
await opus.ready;

opus.encode(pcmBuffer);
```

Codec calls before initialization finishes throw. If initialization fails
(for example, an unsupported sample rate), `ready` rejects and the methods throw an error whose
`cause` is the original failure.

If only one of the two underlying codecs initializes successfully, it is freed
before `ready` rejects. Calling `free()` while initialization is pending also
releases any codecs that finish initializing later.

## API

| Member | Description |
| --- | --- |
| `new OpusEncoder(rate?, channels?)` | Construct; defaults `48000`, `2`. Then `await ready`. |
| `OpusEncoder.create(rate?, channels?)` | Async factory; resolves when ready. |
| `encode(buf)` | Encode a PCM `Buffer`/`Uint8Array` to an Opus `Buffer`. |
| `decode(buf)` | Decode an Opus `Buffer`/`Uint8Array` to a PCM `Buffer`. |
| `setBitrate(bitrate)` / `getBitrate()` | Bits per second. |
| `setFEC(enabled)` | Toggle in-band FEC. |
| `setPLP(percentage)` | Set expected packet-loss percentage (`0`–`100`). |
| `applyEncoderCTL(ctl, value)` | Supported integer encoder setters. |
| `applyDecoderCTL(ctl, value)` | Supported integer decoder setters. |
| `free()` | Release the underlying encoder and decoder. |
| `ready` | `Promise<void>` that resolves when the codec is usable. |

`encode` infers frame size from the buffer length and channel count. Pass
one complete frame of interleaved signed 16-bit PCM per call.

## Migrating

Replace synchronous construction with the async factory. This example sets
the bitrate and expected packet loss before encoding a 20 ms stereo frame.

```ts
import { EncoderCtl } from "libopus-wasm";
import { OpusEncoder } from "libopus-wasm/discordjs";

const opus = await OpusEncoder.create(48000, 2);
opus.applyEncoderCTL(EncoderCtl.SetBitrate, 64000);
opus.setFEC(true);
opus.setPLP(10);
const packet = opus.encode(Buffer.alloc(960 * 2 * 2));
const pcm = opus.decode(packet);
opus.free();
```

The CTL codes are the same integers as `@discordjs/opus`; import the
[`EncoderCtl` / `DecoderCtl`](ctl.md) constants from `libopus-wasm` for readable
names.

## Prism pipelines

Prism's built-in encoder/decoder loader constructs codecs synchronously. This
asynchronous adapter cannot be substituted by renaming an npm package.
Keep Prism's container demuxer and initialize the codec before connecting streams:

```js
import prism from "prism-media";
import { pipeline } from "node:stream/promises";
import { createPacketDecoder } from "./packet-decoder.mjs";

await pipeline(input, new prism.opus.OggDemuxer(),
  await createPacketDecoder({ sampleRate: 48000, channels: 2 }), output);
```

Copy [`examples/packet-decoder.mjs`](https://github.com/openclaw/libopus-wasm/blob/main/examples/packet-decoder.mjs)
into your app. It maps one demuxed packet to PCM and frees the codec on stream
destruction, including errors. `pnpm test:integrations` checks this path through
Prism with fragmented Ogg pages and a failing packet. Container pre-skip,
end trimming, resampling and stream selection remain application concerns.
The example is not a full Ogg player or a replacement for Prism's codec loader.

## When to use the main API instead

The adapter trades flexibility for familiarity. If you are writing new code, or
need Float32 PCM, explicit frame sizes, batch helpers, or browser support, use
the main [`libopus-wasm`](encoding.md) API — it is a superset of what the
adapter offers.

## Next

- [Encoding](encoding.md) and [Decoding](decoding.md) — the full native API.
- [CTL reference](ctl.md) — the request codes used by `applyEncoderCTL`.
