---
title: Overview
permalink: /
---

## Try it

The default encoder takes 20 ms frames of 48 kHz stereo PCM. Each call
returns a raw Opus packet. Demux Ogg or WebM before decoding.

```ts
import { createEncoder, createDecoder } from "libopus-wasm";

const encoder = await createEncoder(); // 48 kHz, stereo, 20 ms, audio
const decoder = await createDecoder();

const pcm = new Int16Array(960 * 2); // one 20 ms stereo frame
const packet = encoder.encode(pcm);  // -> Uint8Array, a raw Opus packet
const frame = decoder.decode(packet); // -> Int16Array, interleaved PCM

encoder.free();
decoder.free();
```

## What it does

Use Int16 or Float32 PCM, one frame at a time or in batches. Set bitrate,
complexity and bandwidth on the encoder. For lossy networks, enable in-band
forward error correction or let the decoder conceal missing packets.

## Pick your path

- **Just trying it.** [Install](install.md) then [Quickstart](quickstart.md) —
  a full encode/decode roundtrip in a couple of minutes.
- **Encoding audio.** [Encoding](encoding.md) covers Int16 vs Float32, frame
  sizes, and batches.
- **Decoding audio.** [Decoding](decoding.md) covers output capacity and
  variable packet durations.
- **Handling loss.** [Packet loss](packet-loss.md) walks through FEC and PLC for
  realtime streams.
- **Inspecting packets.** [Packet inspection](packet-info.md) reads a packet's
  duration, frames, and bandwidth after validating it with a temporary decoder.
- **Tuning quality and bitrate.** [Encoder tuning](encoder-tuning.md) and the
  [CTL reference](ctl.md).
- **Coming from Discord.** [discord.js compatibility](discordjs.md) shows
  how to await the Node adapter before using it.
- **Shipping to the web.** [Browser usage](browser.md) covers bundlers and Web
  Audio capture.
- **Looking up a method.** The [API reference](api-reference.md) lists every
  function, option, and constant.
- **Handling failures.** [Errors & validation](errors.md) explains when a call
  throws `RangeError` versus `OpusError`.

## Project

Wraps libopus 1.6.1 from Xiph.Org. Released under the
[MIT license](https://github.com/openclaw/libopus-wasm/blob/main/LICENSE);
libopus carries its own BSD license, reproduced in
[THIRD_PARTY_NOTICES](https://github.com/openclaw/libopus-wasm/blob/main/THIRD_PARTY_NOTICES.md).
Source and issues live on [GitHub](https://github.com/openclaw/libopus-wasm).
Not affiliated with Xiph.Org or the Opus authors.
