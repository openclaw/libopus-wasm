type LibopusModule = {
  HEAP32: Int32Array;
  HEAP16: Int16Array;
  HEAPF32: Float32Array;
  HEAPU8: Uint8Array;
  UTF8ToString: (ptr: number) => string;
  _free: (ptr: number) => void;
  _malloc: (size: number) => number;
  _opus_decoder_create: (sampleRate: number, channels: number, errorPtr: number) => number;
  _opus_encoder_create: (
    sampleRate: number,
    channels: number,
    application: number,
    errorPtr: number,
  ) => number;
  _opus_decode: (
    decoderPtr: number,
    packetPtr: number,
    packetLength: number,
    pcmPtr: number,
    frameSize: number,
    decodeFec: number,
  ) => number;
  _opus_decode_float: (
    decoderPtr: number,
    packetPtr: number,
    packetLength: number,
    pcmPtr: number,
    frameSize: number,
    decodeFec: number,
  ) => number;
  _opus_decoder_destroy: (decoderPtr: number) => void;
  _opus_encoder_destroy: (encoderPtr: number) => void;
  _oc_reset_encoder: (encoderPtr: number) => number;
  _oc_reset_decoder: (decoderPtr: number) => number;
  _oc_decoder_ctl: (decoderPtr: number, request: number, value: number) => number;
  _opus_encode: (
    encoderPtr: number,
    pcmPtr: number,
    frameSize: number,
    packetPtr: number,
    maxPacketBytes: number,
  ) => number;
  _opus_encode_float: (
    encoderPtr: number,
    pcmPtr: number,
    frameSize: number,
    packetPtr: number,
    maxPacketBytes: number,
  ) => number;
  _oc_encoder_ctl: (encoderPtr: number, request: number, value: number) => number;
  _oc_encoder_ctl_get_bitrate: (encoderPtr: number) => number;
  _oc_encoder_ctl_get_in_dtx: (encoderPtr: number) => number;
  _oc_encoder_ctl_get_lookahead: (encoderPtr: number) => number;
  _opus_get_version_string: () => number;
  _opus_packet_get_bandwidth: (packetPtr: number) => number;
  _opus_packet_get_nb_channels: (packetPtr: number) => number;
  _opus_packet_get_nb_samples: (
    packetPtr: number,
    packetLength: number,
    sampleRate: number,
  ) => number;
  _opus_packet_get_samples_per_frame: (packetPtr: number, sampleRate: number) => number;
  _oc_packet_parse: (packetPtr: number, packetLength: number) => number;
  _oc_packet_validate_decode: (
    packetPtr: number,
    packetLength: number,
    sampleRate: number,
  ) => number;
  _opus_strerror: (code: number) => number;
};

export default function createLibopusModule(): Promise<LibopusModule>;
