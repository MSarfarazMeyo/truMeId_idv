import { RekognitionClient, GetFaceLivenessSessionResultsCommand, CreateFaceLivenessSessionCommand } from "@aws-sdk/client-rekognition";

export interface LivenessSession {
  sessionId: string;
  region: string;
  startUrl?: string; // if using web capture
}

export interface LivenessResult {
  score: number;
  resultId: string;
  bestFrameBytes?: Uint8Array;
  raw?: any;
}

export class LivenessEngine {
  private client = new RekognitionClient({});

  async createSession(): Promise<LivenessSession> {
    const out = await this.client.send(new CreateFaceLivenessSessionCommand({}));
    return { sessionId: out.SessionId!, region: process.env.AWS_REGION || 'us-east-1' };
  }

  async getResult(livenessResultId: string): Promise<LivenessResult> {
    const res = await this.client.send(new GetFaceLivenessSessionResultsCommand({ SessionId: livenessResultId }));
    const score = res.Confidence || 0;
    const bestFrame = res?.ReferenceImage?.Bytes ? new Uint8Array(res.ReferenceImage.Bytes as Uint8Array) : undefined;
    return { score, resultId: livenessResultId, bestFrameBytes: bestFrame, raw: res };
  }
}
