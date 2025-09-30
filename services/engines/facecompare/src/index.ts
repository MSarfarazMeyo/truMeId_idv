import { RekognitionClient, CompareFacesCommand } from "@aws-sdk/client-rekognition";

export interface FaceCompareResult {
  similarity: number;
  raw?: any;
}

export class FaceCompareEngine {
  private client = new RekognitionClient({});

  async compare(idHeadshotBytes: Uint8Array, selfieBytes: Uint8Array, threshold = 80): Promise<FaceCompareResult> {
    const res = await this.client.send(new CompareFacesCommand({
      SourceImage: { Bytes: idHeadshotBytes },
      TargetImage: { Bytes: selfieBytes },
      SimilarityThreshold: threshold
    }));
    const similarity = res.FaceMatches?.[0]?.Similarity ?? 0;
    return { similarity, raw: res };
  }
}
