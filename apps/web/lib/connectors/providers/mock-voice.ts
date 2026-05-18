import type { VoiceConnector } from '../interfaces/voice';
import type {
  CallOutcome,
  CallResult,
  ConnectorConfig,
  TestResult,
  VoiceCallParams,
} from '../interfaces/types';

export class MockVoiceConnector implements VoiceConnector {
  readonly provider = 'mock-voice';
  readonly type = 'voice' as const;
  readonly capabilities = [
    'place_call' as const,
    'get_status' as const,
    'get_recording' as const,
  ];
  private config: ConnectorConfig | null = null;

  init(config: ConnectorConfig): void {
    this.config = config;
  }

  async testConnection(): Promise<TestResult> {
    if (!this.config?.credentials.apiKey?.trim()) {
      return { success: false, message: 'API key is required' };
    }
    return {
      success: true,
      message: 'Mock Voice AI connected successfully',
    };
  }

  async placeCall(params: VoiceCallParams): Promise<CallResult> {
    const toDigits = params.to.replace(/\D/g, '') || 'unknown';
    return {
      callId: `mock-call-${toDigits}-${Date.now()}`,
      status: 'initiated',
    };
  }

  async getCallStatus(callId: string): Promise<CallOutcome> {
    return {
      callId,
      status: 'completed',
      durationSeconds: 45,
      transcript:
        "Hi, this is a test call. The prospect said they're interested. Meeting booked for next Tuesday.",
      outcome: 'booked',
    };
  }
}
