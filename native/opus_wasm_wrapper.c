#include <opus.h>

int oc_reset_encoder(OpusEncoder *encoder) {
  return opus_encoder_ctl(encoder, OPUS_RESET_STATE);
}

int oc_encoder_ctl(OpusEncoder *encoder, int request, int value) {
  switch (request) {
    case OPUS_SET_APPLICATION_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_APPLICATION(value));
    case OPUS_SET_BITRATE_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_BITRATE(value));
    case OPUS_SET_MAX_BANDWIDTH_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_MAX_BANDWIDTH(value));
    case OPUS_SET_VBR_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_VBR(value));
    case OPUS_SET_BANDWIDTH_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_BANDWIDTH(value));
    case OPUS_SET_COMPLEXITY_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_COMPLEXITY(value));
    case OPUS_SET_INBAND_FEC_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_INBAND_FEC(value));
    case OPUS_SET_PACKET_LOSS_PERC_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_PACKET_LOSS_PERC(value));
    case OPUS_SET_DTX_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_DTX(value));
    case OPUS_SET_VBR_CONSTRAINT_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_VBR_CONSTRAINT(value));
    case OPUS_SET_FORCE_CHANNELS_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_FORCE_CHANNELS(value));
    case OPUS_SET_SIGNAL_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_SIGNAL(value));
    case OPUS_SET_LSB_DEPTH_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_LSB_DEPTH(value));
    case OPUS_SET_EXPERT_FRAME_DURATION_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_EXPERT_FRAME_DURATION(value));
    case OPUS_SET_PREDICTION_DISABLED_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_PREDICTION_DISABLED(value));
    case OPUS_SET_PHASE_INVERSION_DISABLED_REQUEST:
      return opus_encoder_ctl(encoder, OPUS_SET_PHASE_INVERSION_DISABLED(value));
    default:
      return OPUS_UNIMPLEMENTED;
  }
}

int oc_encoder_ctl_get_bitrate(OpusEncoder *encoder) {
  opus_int32 bitrate = 0;
  int error = opus_encoder_ctl(encoder, OPUS_GET_BITRATE(&bitrate));
  if (error != OPUS_OK) {
    return error;
  }
  return bitrate;
}

int oc_encoder_ctl_get_lookahead(OpusEncoder *encoder) {
  int lookahead = 0;
  int error = opus_encoder_ctl(encoder, OPUS_GET_LOOKAHEAD(&lookahead));
  if (error != OPUS_OK) {
    return error;
  }
  return lookahead;
}

int oc_encoder_ctl_get_in_dtx(OpusEncoder *encoder) {
  int in_dtx = 0;
  int error = opus_encoder_ctl(encoder, OPUS_GET_IN_DTX(&in_dtx));
  if (error != OPUS_OK) {
    return error;
  }
  return in_dtx;
}

int oc_reset_decoder(OpusDecoder *decoder) {
  return opus_decoder_ctl(decoder, OPUS_RESET_STATE);
}

int oc_packet_parse(const unsigned char *data, opus_int32 len) {
  unsigned char toc = 0;
  const unsigned char *frames[48] = {0};
  opus_int16 frame_sizes[48] = {0};
  int payload_offset = 0;
  return opus_packet_parse(data, len, &toc, frames, frame_sizes, &payload_offset);
}

int oc_packet_validate_decode(const unsigned char *data, opus_int32 len, opus_int32 sample_rate) {
  int channels = opus_packet_get_nb_channels(data);
  if (channels != 1 && channels != 2) {
    return OPUS_INVALID_PACKET;
  }
  int error = OPUS_OK;
  OpusDecoder *decoder = opus_decoder_create(sample_rate, channels, &error);
  if (error != OPUS_OK || decoder == 0) {
    return error;
  }
  opus_int16 pcm[5760 * 2] = {0};
  int max_frame_size = (sample_rate / 1000) * 120;
  int decoded = opus_decode(decoder, data, len, pcm, max_frame_size, 0);
  opus_decoder_destroy(decoder);
  return decoded;
}

int oc_decoder_ctl(OpusDecoder *decoder, int request, int value) {
  switch (request) {
    case OPUS_SET_GAIN_REQUEST:
      return opus_decoder_ctl(decoder, OPUS_SET_GAIN(value));
    case OPUS_SET_PHASE_INVERSION_DISABLED_REQUEST:
      return opus_decoder_ctl(decoder, OPUS_SET_PHASE_INVERSION_DISABLED(value));
    default:
      return OPUS_UNIMPLEMENTED;
  }
}
