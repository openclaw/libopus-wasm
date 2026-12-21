# Errors & validation

Argument validation uses `RangeError`. Negative return codes from libopus
become `OpusError`. A failed scratch allocation or a call on a freed handle
raises a plain `Error`.

## RangeError: bad arguments

Codec methods throw synchronously for invalid arguments. Async factories
and `getPacketInfo` reject their promises.

```ts
encoder.encode(new Int16Array(123)); // RangeError: wrong sample count
await createEncoder({ frameSize: 123 }); // rejected with RangeError
```

## OpusError: the codec rejected it

When libopus itself returns an error code — a malformed packet handed to
`decode` or `getPacketInfo`, for example — it surfaces as an `OpusError`:

```ts
import { OpusErrorCode, isOpusError } from "libopus-wasm";

try {
  decoder.decode(corruptPacket);
} catch (err) {
  if (!isOpusError(err) || err.operation !== "decode" || err.code !== OpusErrorCode.InvalidPacket) throw err;
  decoder.decodePacketLoss();
}
```

| Member | Type | Description |
| --- | --- | --- |
| `code` | `number` | The raw libopus error code (negative). |
| `codeName` | `string \| undefined` | Named libopus error code, such as `"InvalidPacket"`, when known. |
| `operation` | `string \| undefined` | The call that failed — `"decode"`, `"encode"`, `"getPacketInfo"`, … |
| `message` | `string` | libopus's own error text, prefixed with the operation and code. |

`OpusError extends Error`, so `instanceof Error` matches it too. Use
`isOpusError()` when errors may cross package or realm boundaries.

## Empty vs. lost packets

Both `decode` and `decodeFloat` reject an empty buffer or `null` with
`decodeFec: true` before allocating any scratch space. Frame size validation
runs first. To signal a lost packet, pass `null` alone or call
`decodePacketLoss` for [packet-loss concealment](packet-loss.md).

```ts
decoder.decode(new Uint8Array(0)); // RangeError — don't do this
decoder.decode(null);              // concealed frame — the right way
```

## Using a freed handle

Calling `free()` again is safe. Codec operations after disposal throw a plain
`Error`. Create a fresh handle for further work. See
[resource cleanup](quickstart.md#3-clean-up-deterministically).

## Next

- [Decoding](decoding.md#invalid-packets) — where decode errors come from.
- [Packet inspection](packet-info.md) — validate a packet and read its metadata.
- [API reference](api-reference.md#errors) — the error surface at a glance.
