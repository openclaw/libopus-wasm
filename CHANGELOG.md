# Changelog

## Unreleased

- Schedule weekly dependency updates with the existing two-day npm cooldown and a seven-day cooldown for GitHub Actions.
- Keep documentation links with underscores intact and wrap reference tables on narrow screens.
- Reject blank browser smoke test directories and show help without copying fixtures.

## 0.5.2 - 2026-12-21

**Highlights:** Empty packets and missing FEC packets now raise `RangeError` even under memory pressure. This release also removes broken TypeScript source links and includes security fixes for development tools.

- Reject empty packets and missing FEC packets before allocating decoder scratch space so allocation failures cannot mask the expected `RangeError`.
- Omit declaration maps that point to unpublished TypeScript sources. Both entry points still ship their type declarations.
- Update Vite, Node.js and the native benchmark installer to address security advisories. The npm package still has no runtime dependencies.

Thanks to @vincentkoc for the declaration map fix and @joshavant for the Vite and Node.js updates.

## 0.5.1 - 2026-12-05

**Highlights:** Keep encoder application state accurate and reject empty batches on freed codecs, with clearer browser capture diagnostics.

- Keep `encoder.application` in sync with successful raw application changes.
- Empty PCM and packet batches now reject calls on a freed codec handle, matching single-frame operations.
- Report silent capture in the browser tone example when the decoded packets contain no audible signal.
- Correct the numeric Opus bandwidth constants in the encoder tuning guide.
- Retry GitHub Pages deployments using the site artifact from the successful build. A full rebuild uploads a new artifact for that attempt.
- Pin the reusable npm release workflow so retries find existing drafts and validate every release/asset listing page before writing.

## 0.5.0 - 2026-11-03

- Add encoder/decoder `reset()` for independent streams without reallocating codec handles; preserve configured settings.
- Support module Workers explicitly in the WASM build, with a Chromium-tested AudioWorklet capture/Worker example and a Prism demux-to-PCM example.
- Add zero-dependency and browser bundle size guards, plus an allocation/latency profiling command. Clarify asynchronous Discord compatibility.
- Resolve canonical URLs relative to each generated page when building nested documentation without a CNAME.
- Bound encoder scratch capacity to libopus's effective packet budget so large `maxPacketBytes` ceilings cannot exhaust the WebAssembly stack on long frames.

## 0.4.1 - 2026-09-24

**Highlights:** Safer numeric settings and codec initialization, with accurate guidance for decoder output formats.

- Reject CTL values and numeric bitrates outside signed 32-bit bounds and invalid application modes before WebAssembly can coerce them into different settings; correct the Q8 decoder gain examples. (#19)
- Free partially initialized Discord adapters when either codec fails, and reject failed WASM error-buffer allocations before creating native codecs. (#20)
- Correct decoder documentation to describe selectable output sample rates and mono/stereo conversion, and clarify that source builds recompile cached libopus sources. (#23)

## 0.4.0 - 2026-09-13

- Reserve enough WebAssembly stack for 40 ms and 60 ms stereo frames so encoding cannot corrupt later codec operations. (#18)

## 0.3.0 - 2026-09-05

**Highlights:** Safer encoder initialization and packet-size handling, plus reliable documentation navigation. This release requires Node.js 22 or newer.

- Reject `maxPacketBytes` values outside signed 32-bit bounds so WASM allocation cannot wrap and poison the packet scratch buffer. (#11) Thanks @SebTardif.
- Free native encoders when post-create option setters fail, and validate `complexity`, `packetLossPercent`, and `signal` before native encoder creation. (#10) Thanks @SebTardif.
- Generate documentation table-of-contents links from rendered headings so code-formatted, repeated, and punctuated headings link correctly. (#7) Thanks @vincentkoc.
- Raise the minimum supported Node.js version from 20 to 22.
- Refresh pnpm to 11.25.0, TypeScript to 7.0.2, Node.js types to 26.4.1, Vite to 8.2.2, and Vitest and V8 coverage to 5.0.0; refresh transitive dependencies and GitHub Actions, build with Emscripten 6.0.9, and test through Node.js 26. Running the test suite requires Node.js 22.12 or newer.
- Reject dependency releases with downgraded publisher trust evidence while preserving the 48-hour release-age policy. (#8) Thanks @anupamme.

## 0.2.0 - 2026-06-01

- Add named Opus error codes, `codeName` metadata, and `isOpusError()` for structured libopus error handling.
- Add coverage tooling and broaden validation-path tests.
- Add dedicated docs pages for packet inspection (`getPacketInfo`) and error handling, list `getPacketInfo` in the API reference, and wire both into the site navigation.

## 0.1.0 - 2026-05-26

- Initial npm release of `libopus-wasm`, a small ESM-only WebAssembly wrapper around libopus 1.6.1 for raw Opus packet encode/decode in Node 20+ and browsers.
- Ship a self-contained single-file WASM module with browser and Node support, no `locateFile` hook, no second `.wasm` request, and no native install-time build.
- Add Discord/WebRTC-ready defaults: 48 kHz, stereo, 20 ms frames, raw packets, `Application.Audio`, 64 kbps, and complexity 10.
- Add async `loadLibopus()`, `createEncoder()`, `createDecoder()`, and `getPacketInfo()` top-level APIs with one lazily shared WASM module.
- Add Int16 PCM encode/decode via `encode()` and `decode()`, including `Int16Array` input and `Uint8Array` little-endian PCM input support.
- Add Float32 PCM encode/decode via `encodeFloat()` and `decodeFloat()` for Web Audio and DSP pipelines.
- Add batch helpers `encodeFrames()`, `encodeFloatFrames()`, `decodeFrames()`, and `decodeFloatFrames()`.
- Add raw packet metadata inspection with validation, returning bandwidth, channel count, frame count, sample count, samples per frame, duration, and sample rate.
- Add packet-loss concealment APIs `decodePacketLoss()`, `decodePacketLossFloat()`, and `decode(null, { frameSize })`.
- Add in-band FEC support through encoder `fec` / `packetLossPercent` options and decoder `decodeFec` recovery.
- Add encoder tuning options and setters for application, bitrate, complexity, DTX, FEC, max bandwidth, packet loss percentage, signal, VBR, and constrained VBR.
- Add encoder state readers `getBitrate()`, `getLookahead()`, and `getInDtx()`.
- Add curated integer CTL passthroughs with `EncoderCtl`, `DecoderCtl`, `encoderCtl()`, and `decoderCtl()` while rejecting pointer-style getter CTLs at the JS boundary.
- Add exported constants and types for `Application`, `Signal`, `Bitrate`, `Bandwidth`, `SampleRate`, `ChannelCount`, encoder/decoder options, packet info, handle types, and `OpusError`.
- Add strict argument validation for supported sample rates, mono/stereo channels, Opus frame durations, packet sizes, PLC/FEC frame sizes, CTL requests, and freed handles.
- Add deterministic cleanup through `free()` and `[Symbol.dispose]()` on encoder, decoder, and Discord-compatible handles.
- Add `libopus-wasm/discordjs`, a Node-only async-ready `@discordjs/opus` adapter with `OpusEncoder.create()`, `ready`, `encode()`, `decode()`, CTL methods, bitrate/FEC/PLP helpers, and `Buffer` output.
- Add reproducible source builds that download libopus 1.6.1 from Xiph.Org, verify the pinned SHA-256, compile with Emscripten, and emit generated bindings into `dist/generated/`.
- Add Vitest coverage for version reporting, defaults, encode/decode paths, non-48 kHz frame derivation, CTLs, bitrate sentinels, Float32, packet metadata, PLC/FEC, invalid packets, Discord adapter behavior, and disposal.
- Add native comparison benchmark tooling against `@discordjs/opus` plus a manual GitHub Actions benchmark workflow.
- Add CI for Node 22 and Node 24 that installs with pnpm, builds WASM, runs tests, and verifies `pnpm pack --dry-run`.
- Add generated documentation site content for install, quickstart, encoding, decoding, packet loss, encoder tuning, CTLs, Discord compatibility, browser usage, building, benchmark, and API reference.
