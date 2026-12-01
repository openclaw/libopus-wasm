#include <opus.h>

int oc_reset_encoder(OpusEncoder *encoder) {
  return opus_encoder_ctl(encoder, OPUS_RESET_STATE);
}

int oc_encoder_ctl(OpusEncoder *encoder, int request, int value) {
  switch (request) {
    case OPUS_SET_APPLICATION_REQUEST:
    case OPUS_SET_BITRATE_REQUEST:
    case OPUS_SET_MAX_BANDWIDTH_REQUEST:
    case OPUS_SET_VBR_REQUEST:
    case OPUS_SET_BANDWIDTH_REQUEST:
    case OPUS_SET_COMPLEXITY_REQUEST:
    case OPUS_SET_INBAND_FEC_REQUEST:
    case OPUS_SET_PACKET_LOSS_PERC_REQUEST:
    case OPUS_SET_DTX_REQUEST:
    case OPUS_SET_VBR_CONSTRAINT_REQUEST:
    case OPUS_SET_FORCE_CHANNELS_REQUEST:
    case OPUS_SET_SIGNAL_REQUEST:
    case OPUS_SET_LSB_DEPTH_REQUEST:
    case OPUS_SET_EXPERT_FRAME_DURATION_REQUEST:
    case OPUS_SET_PREDICTION_DISABLED_REQUEST:
    case OPUS_SET_PHASE_INVERSION_DISABLED_REQUEST:
      return opus_encoder_ctl(encoder, request, (opus_int32)value);
    default:
      return OPUS_UNIMPLEMENTED;
  }
}

static int encoder_ctl_get_int(OpusEncoder *encoder, int request) {
  opus_int32 value = 0;
  int error = opus_encoder_ctl(encoder, request, &value);
  return error == OPUS_OK ? value : error;
}

int oc_encoder_ctl_get_bitrate(OpusEncoder *encoder) {
  return encoder_ctl_get_int(encoder, OPUS_GET_BITRATE_REQUEST);
}

int oc_encoder_ctl_get_lookahead(OpusEncoder *encoder) {
  return encoder_ctl_get_int(encoder, OPUS_GET_LOOKAHEAD_REQUEST);
}

int oc_encoder_ctl_get_in_dtx(OpusEncoder *encoder) {
  return encoder_ctl_get_int(encoder, OPUS_GET_IN_DTX_REQUEST);
}

int oc_reset_decoder(OpusDecoder *decoder) {
  return opus_decoder_ctl(decoder, OPUS_RESET_STATE);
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
    case OPUS_SET_PHASE_INVERSION_DISABLED_REQUEST:
      return opus_decoder_ctl(decoder, request, (opus_int32)value);
    default:
      return OPUS_UNIMPLEMENTED;
  }
}
