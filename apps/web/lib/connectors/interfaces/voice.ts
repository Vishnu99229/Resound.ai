import type { BaseConnector } from './base';
import type { CallOutcome, CallResult, VoiceCallParams } from './types';

export interface VoiceConnector extends BaseConnector {
  readonly type: 'voice';
  readonly capabilities: ('place_call' | 'get_status' | 'get_recording')[];

  placeCall(params: VoiceCallParams): Promise<CallResult>;
  getCallStatus(callId: string): Promise<CallOutcome>;
}
