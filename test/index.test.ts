import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { OpusEncoder as DiscordOpusEncoder } from "../src/discordjs.js";
import {
  Application,
  Bandwidth,
  Bitrate,
  DecoderCtl,
  EncoderCtl,
  OpusError,
  OpusErrorCode,
  Signal,
  createDecoder,
  createEncoder,
  getPacketInfo,
  isOpusError,
  loadLibopus,
} from "../src/index.js";

describe("libopus-wasm", () => {
  it("reports the bundled libopus version", async () => {
    const info = await loadLibopus();

    expect(info.version).toContain("libopus");
    expect(info.version).toContain("1.6.1");
  });

  it("uses Discord-ready defaults", async () => {
    using encoder = await createEncoder();
    using decoder = await createDecoder();
    const pcm = makeSineFrame(encoder.frameSize, encoder.channels);

    const packet = encoder.encode(pcm);
    const decoded = decoder.decode(packet);

    expect(encoder.application).toBe(Application.Audio);
    expect(encoder.channels).toBe(2);
    expect(encoder.frameSize).toBe(960);
    expect(encoder.sampleRate).toBe(48_000);
    expect(packet.byteLength).toBeGreaterThan(0);
    expect(packet.byteLength).toBeLessThan(4000);
    expect(decoded.length).toBe(encoder.frameSize * encoder.channels);
  });

  it.each([false, true])("preserves batch order and output ownership (float=%s)", async (float) => {
    const options = {
      bitrate: 64_000,
      channels: 2,
      complexity: 7,
      frameSize: 960,
      fec: true,
      maxBandwidth: Bandwidth.Fullband,
      packetLossPercent: 5,
      sampleRate: 48_000,
      signal: Signal.Music,
      vbr: true,
      vbrConstraint: true,
    } as const;
    using encoder = await createEncoder(options);
    using referenceEncoder = await createEncoder(options);
    using decoder = await createDecoder();
    using referenceDecoder = await createDecoder();
    const first = makeSineFrame(960, 2);
    const frames = [first, Int16Array.from(first, (sample) => -sample)];
    const floatFrames = frames.map((frame) => Float32Array.from(frame, (sample) => sample / 32768));
    const packets = float ? encoder.encodeFloatFrames(floatFrames) : encoder.encodeFrames(frames);
    // Copy each reference result before the next call can reuse native scratch.
    const expectedPackets = frames.map((frame, i) =>
      (float ? referenceEncoder.encodeFloat(floatFrames[i]!) : referenceEncoder.encode(frame)).slice(),
    );
    expect(packets).toEqual(expectedPackets);
    expect(packets[0]).not.toEqual(packets[1]);
    const decoded = float ? decoder.decodeFloatFrames(packets) : decoder.decodeFrames(packets);
    const expectedFrames = expectedPackets.map((packet) =>
      (float ? referenceDecoder.decodeFloat(packet) : referenceDecoder.decode(packet)).slice(),
    );
    expect(decoded).toEqual(expectedFrames);
    expect(decoded.map((frame) => frame.length)).toEqual([1920, 1920]);
    expect(decoded[0]!.some((sample) => sample !== 0)).toBe(true);
    encoder.encode(first);
    decoder.decode(expectedPackets[0]!);
    expect(packets).toEqual(expectedPackets);
    expect(decoded).toEqual(expectedFrames);
    expect(encoder.getBitrate()).toBe(64_000);
    expect(encoder.getLookahead()).toBeGreaterThan(0);
    expect(encoder.getInDtx()).toBe(false);
  });

  it("derives 20 ms default frames from non-48 kHz sample rates", async () => {
    using encoder = await createEncoder({ channels: 1, sampleRate: 8000 });
    using decoder = await createDecoder({ channels: 1, sampleRate: 8000 });
    const packet = encoder.encode(makeSineFrame(encoder.frameSize, encoder.channels));
    const decoded = decoder.decode(packet);

    expect(encoder.frameSize).toBe(160);
    expect(decoder.maxFrameSize).toBe(960);
    expect(decoded.length).toBe(160);
  });

  it("reports the application accepted by the native encoder", async () => {
    using encoder = await createEncoder();
    encoder.encoderCtl(EncoderCtl.SetApplication, Application.RestrictedLowDelay);
    expect(encoder.application).toBe(Application.RestrictedLowDelay);

    encoder.encode(makeSineFrame(encoder.frameSize, encoder.channels));
    expect(() => encoder.encoderCtl(EncoderCtl.SetApplication, Application.Voip)).toThrow(OpusError);
    expect(encoder.application).toBe(Application.RestrictedLowDelay);
  });

  it("accepts Opus bitrate sentinels", async () => {
    using encoder = await createEncoder({ bitrate: "auto" });
    expect(encoder.getBitrate()).toBeGreaterThan(0);

    encoder.setBitrate("max");
    expect(encoder.getBitrate()).toBeGreaterThan(0);

    encoder.setBitrate(Bitrate.Auto);
    expect(encoder.getBitrate()).toBeGreaterThan(0);
  });

  it.each([120, 240, 480, 960, 1920, 2880])(
    "roundtrips %i-sample stereo frames without corrupting codec state",
    async (frameSize) => {
      using encoder = await createEncoder({ frameSize });
      using decoder = await createDecoder();
      const packet = encoder.encode(makeSineFrame(frameSize, 2));
      {
        using nextEncoder = await createEncoder();
        using nextDecoder = await createDecoder();
        expect(nextDecoder.decode(nextEncoder.encode(makeSineFrame(960, 2)))).toHaveLength(1920);
      }

      const floatPacket = encoder.encodeFloat(makeSineFloatFrame(frameSize, 2));
      expect(decoder.decode(packet)).toHaveLength(frameSize * 2);
      const decodedFloat = decoder.decodeFloat(floatPacket);
      expect(decodedFloat).toBeInstanceOf(Float32Array);
      expect(decodedFloat).toHaveLength(frameSize * 2);
      expect(decoder.decodeFloatFrames([floatPacket])[0]).toHaveLength(frameSize * 2);
      expect(await getPacketInfo(packet)).toMatchObject({ samples: frameSize });

      const following = encoder.encode(makeSineFrame(960, 2), { frameSize: 960 });
      expect(decoder.decode(following)).toHaveLength(1920);
    },
  );

  it("validates raw packets and reports their metadata", async () => {
    using encoder = await createEncoder({ frameSize: 960, sampleRate: 48_000 });
    const packet = encoder.encode(makeSineFrame(encoder.frameSize, encoder.channels));
    const info = await getPacketInfo(packet);

    expect(Object.values(Bandwidth)).toContain(info.bandwidth);
    expect(info.channels).toBe(2);
    expect(info.durationMs).toBe(20);
    expect(info.frames).toBe(1);
    expect(info.samples).toBe(960);
    expect(info.samplesPerFrame).toBe(960);
    expect(info.sampleRate).toBe(48_000);
  });

  it("reports multi-frame packet metadata at the caller-selected sample rate", async () => {
    // Two equal-size 20 ms mono silence frames in a single Opus packet.
    const packet = Uint8Array.of(0xf9, 0xff, 0xfe, 0xff, 0xfe);
    for (const sampleRate of [8000, 12000, 16000, 24000, 48000] as const) {
      const info = await getPacketInfo(packet, { sampleRate });
      expect(info).toMatchObject({
        channels: 1,
        durationMs: 40,
        frames: 2,
        samples: sampleRate / 25,
        samplesPerFrame: sampleRate / 50,
        sampleRate,
      });
    }
  });

  it("rejects invalid packet metadata requests", async () => {
    await expect(getPacketInfo(new Uint8Array())).rejects.toThrow(RangeError);
    await expect(getPacketInfo(new Uint8Array([1]), { sampleRate: 44_100 as 48_000 })).rejects.toThrow(
      RangeError,
    );
    await expect(getPacketInfo(new Uint8Array([1, 2, 3, 4]))).rejects.toThrow(OpusError);
  });

  it("synthesizes packet-loss concealment frames", async () => {
    using encoder = await createEncoder({ fec: true, packetLossPercent: 15 });
    using decoder = await createDecoder();
    const packet = encoder.encode(makeSineFrame(encoder.frameSize, encoder.channels));
    decoder.decode(packet);

    const concealed = decoder.decodePacketLoss(encoder.frameSize);
    const concealedViaNull = decoder.decode(null, { frameSize: encoder.frameSize });
    const concealedThirtyMs = decoder.decodePacketLoss(1440);
    const concealedFloat = decoder.decodePacketLossFloat(encoder.frameSize);

    expect(concealed.length).toBe(encoder.frameSize * encoder.channels);
    expect(concealedViaNull.length).toBe(encoder.frameSize * encoder.channels);
    expect(concealedThirtyMs.length).toBe(1440 * encoder.channels);
    expect(concealedFloat.length).toBe(encoder.frameSize * encoder.channels);
  });

  it.each([false, true])("recovers a missing frame from in-band FEC (float=%s)", async (float) => {
    using encoder = await createEncoder({
      application: Application.Voip,
      channels: 1,
      sampleRate: 16_000,
      bitrate: 20_000,
      fec: true,
      packetLossPercent: 30,
    });
    using recoveredDecoder = await createDecoder({ channels: 1, sampleRate: 16_000 });
    using concealedDecoder = await createDecoder({ channels: 1, sampleRate: 16_000 });
    using normalDecoder = await createDecoder({ channels: 1, sampleRate: 16_000 });
    const packets = encoder.encodeFrames(Array.from({ length: 6 }, () => makeSineFrame(320, 1)));
    const decode = (decoder: typeof recoveredDecoder, packet: Uint8Array | null, decodeFec = false) =>
      float ? decoder.decodeFloat(packet, { frameSize: 320, decodeFec })
        : decoder.decode(packet, { frameSize: 320, decodeFec });
    for (const packet of packets.slice(0, 4)) {
      decode(recoveredDecoder, packet);
      decode(concealedDecoder, packet);
      decode(normalDecoder, packet);
    }
    // Packet 4 is lost; packet 5 must recover it before decoding packet 5 normally.
    const recovered = decode(recoveredDecoder, packets[5]!, true);
    const concealed = decode(concealedDecoder, null);
    expect(recovered).toHaveLength(320);
    expect(recovered).not.toEqual(concealed);
    expect(recovered).not.toEqual(decode(normalDecoder, packets[5]!));
    expect(decode(recoveredDecoder, packets[5]!)).toHaveLength(320);
  });

  it("rejects pointer-style CTL requests at the JS boundary", async () => {
    using encoder = await createEncoder();
    using decoder = await createDecoder();
    decoder.decoderCtl(DecoderCtl.SetGain, 0);

    expect(() => encoder.encoderCtl(4003, 0)).toThrow(RangeError);
    expect(() => decoder.decoderCtl(4045, 0)).toThrow(RangeError);
  });

  it("returns JS errors for invalid packets", async () => {
    using decoder = await createDecoder();
    expect(() => decoder.decode(new Uint8Array())).toThrow(RangeError);
    expect(() => decoder.decode(null, { decodeFec: true })).toThrow(RangeError);
    let error: unknown;
    try {
      decoder.decode(new Uint8Array([1, 2, 3, 4]));
    } catch (err) {
      error = err;
    }

    expect(error).toBeInstanceOf(OpusError);
    expect(isOpusError(error)).toBe(true);
    expect(error).toMatchObject({
      code: OpusErrorCode.InvalidPacket,
      codeName: "InvalidPacket",
      operation: "decode",
    });
    expect(
      isOpusError({
        name: "OpusError",
        message: "libopus decode failed (-4): corrupted stream",
        code: OpusErrorCode.InvalidPacket,
        codeName: "InvalidPacket",
        operation: "decode",
      }),
    ).toBe(true);
  });

  it("rejects invalid frame sizes before touching wasm", async () => {
    using encoder = await createEncoder({ channels: 1, sampleRate: 8000 });
    expect(() => encoder.encode(new Uint8Array(319))).toThrow(/319 bytes; expected 320/);
    expect(() => encoder.encode(new Int16Array(161))).toThrow(/322 bytes; expected 320/);
    expect(() => encoder.encode(new Int16Array(0), { frameSize: 0 })).toThrow(RangeError);
    expect(() => encoder.encode(new Int16Array(5760), { frameSize: 5760 })).toThrow(
      /samples at 8000 Hz/,
    );
    expect(() => encoder.encode(makeSineFrame(160, 1), { maxPacketBytes: 0 })).toThrow(RangeError);
    expect(() => encoder.encodeFloat(new Float32Array(0), { frameSize: 160 })).toThrow(RangeError);
  });

  it("recognizes errors from other realms without requiring a known code", () => {
    const error = new OpusError(-999, "unknown");
    expect(error.codeName).toBeUndefined();
    const copy = { name: error.name, code: error.code, message: error.message };
    expect(isOpusError(copy)).toBe(true);
    expect(isOpusError({ ...copy, codeName: 0 })).toBe(false);
    expect(isOpusError({ ...copy, operation: null })).toBe(false);
    expect(isOpusError(null)).toBe(false);
  });

  it("rejects invalid codec and tuning options", async () => {
    await expect(createEncoder({ sampleRate: 44_100 as 48_000 })).rejects.toThrow(RangeError);
    await expect(createDecoder({ channels: 3 as 2 })).rejects.toThrow(RangeError);
    await expect(createEncoder({ frameSize: 123 })).rejects.toThrow(RangeError);
    await expect(createDecoder({ maxFrameSize: 0 })).rejects.toThrow(RangeError);
    await expect(createEncoder({ maxBandwidth: 9999 as Bandwidth })).rejects.toThrow(RangeError);

    using encoder = await createEncoder();
    expect(() => encoder.setComplexity(11)).toThrow(RangeError);
    expect(() => encoder.setPacketLossPercent(101)).toThrow(RangeError);
    expect(() => encoder.setMaxBandwidth(9999 as Bandwidth)).toThrow(RangeError);
    expect(() => encoder.setSignal(9999 as Signal)).toThrow(RangeError);
    expect(() => encoder.setBitrate(0)).toThrow(RangeError);
    expect(() => encoder.encoderCtl(EncoderCtl.SetBitrate + 0.5, 32_000)).toThrow(RangeError);
    expect(() => encoder.encoderCtl(EncoderCtl.SetBitrate, 32_000.5)).toThrow(RangeError);
  });

  it("validates decode capacity and freed decoders", async () => {
    using encoder = await createEncoder();
    using decoder = await createDecoder();
    const packet = encoder.encode(makeSineFrame(encoder.frameSize, encoder.channels));
    expect(() => decoder.decode(packet, { maxFrameSize: 0 })).toThrow(RangeError);
    expect(() => decoder.decode(null, { frameSize: 119 })).toThrow(RangeError);
    expect(() => decoder.decoderCtl(DecoderCtl.SetGain + 0.5, 0)).toThrow(RangeError);
    expect(() => decoder.decoderCtl(DecoderCtl.SetGain, 0.5)).toThrow(RangeError);
    decoder[Symbol.dispose]();
    decoder.free();
    expect(() => decoder.decode(packet)).toThrow(/freed/);
  });

  it("offers an async @discordjs/opus-compatible adapter", async () => {
    using opus = await DiscordOpusEncoder.create(48_000, 2);
    const pcm = Buffer.from(makeSineFrame(960, 2).buffer);

    const packet = opus.encode(pcm);
    using reference = await createDecoder({ channels: 2 });
    const unscaled = reference.decode(packet);
    opus.applyDecoderCTL(DecoderCtl.SetGain, 6 * 256); // Opus gain is in Q8 dB.
    const decoded = opus.decode(packet);
    opus.applyEncoderCTL(EncoderCtl.SetBandwidth, 1105);
    opus.applyEncoderCTL(EncoderCtl.SetForceChannels, 2);
    opus.setBitrate(48_000);
    opus.setFEC(true);
    opus.setPLP(10);

    expect(packet).toBeInstanceOf(Buffer);
    expect(decoded).toBeInstanceOf(Buffer);
    expect(decoded.byteLength).toBe(960 * 2 * 2);
    const peak = Math.max(...unscaled);
    expect(decoded.readInt16LE(unscaled.indexOf(peak) * 2) / peak).toBeCloseTo(10 ** (6 / 20), 2);
    expect(opus.getBitrate()).toBe(48_000);
  });

  it("surfaces async discord adapter init failures from sync methods", async () => {
    const opus = new DiscordOpusEncoder(44_100, 2);
    const cause = await opus.ready.catch((error: unknown) => error);
    expect(cause).toBeInstanceOf(RangeError);

    for (const call of [
      () => opus.encode(Buffer.alloc(960 * 2 * 2)),
      () => opus.decode(Buffer.from([1, 2, 3])),
    ]) {
      expect(call).toThrow(/failed to initialize/);
      try {
        call();
      } catch (error) {
        expect((error as Error).cause).toBe(cause);
      }
    }
  });

  it("guards discord adapter readiness, frame sizing, and disposal", async () => {
    const pending = new DiscordOpusEncoder();
    try {
      expect(() => pending.encode(Buffer.alloc(960 * 2 * 2))).toThrow(/not ready/);
      expect(() => pending.decode(Buffer.from([1, 2, 3]))).toThrow(/not ready/);
    } finally {
      pending.free();
      await pending.ready;
    }

    const opus = await DiscordOpusEncoder.create();
    expect(() => opus.encode(Buffer.alloc(1))).toThrow(RangeError);
    opus[Symbol.dispose]();
    opus.free();
    expect(() => opus.encode(Buffer.alloc(960 * 2 * 2))).toThrow(/not ready/);
    expect(() => opus.decode(Buffer.from([1, 2, 3]))).toThrow(/not ready/);
  });

  it("rejects empty batches after disposal", async () => {
    using encoder = await createEncoder();
    using decoder = await createDecoder();
    expect(encoder.encodeFrames([])).toEqual([]);
    expect(encoder.encodeFloatFrames([])).toEqual([]);
    expect(decoder.decodeFrames([])).toEqual([]);
    expect(decoder.decodeFloatFrames([])).toEqual([]);

    encoder.free();
    decoder.free();
    expect(() => encoder.encodeFrames([])).toThrow(/freed/);
    expect(() => encoder.encodeFloatFrames([])).toThrow(/freed/);
    expect(() => decoder.decodeFrames([])).toThrow(/freed/);
    expect(() => decoder.decodeFloatFrames([])).toThrow(/freed/);
  });

  it("supports explicit disposal", async () => {
    const encoder = await createEncoder();
    encoder[Symbol.dispose]();

    expect(() => encoder.encode(makeSineFrame(960, 2))).toThrow(/freed/);
  });
});

function makeSineFrame(frameSize: number, channels: 1 | 2): Int16Array {
  const pcm = new Int16Array(frameSize * channels);
  for (let sample = 0; sample < frameSize; sample += 1) {
    const value = Math.round(Math.sin((sample / 48_000) * Math.PI * 2 * 200) * 8000);
    for (let channel = 0; channel < channels; channel += 1) {
      pcm[sample * channels + channel] = value;
    }
  }
  return pcm;
}

function makeSineFloatFrame(frameSize: number, channels: 1 | 2): Float32Array {
  return Float32Array.from(makeSineFrame(frameSize, channels), (sample) => sample / 32768);
}
