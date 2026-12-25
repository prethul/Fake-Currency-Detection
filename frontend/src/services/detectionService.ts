import type { Scan, Input } from "../types";
// Future POST /api/predict adapter should send front/back as multipart files.
// Outcome is a demo control only. Give real predictions a separate response type.
export interface DetectionService<T = Scan> {
  analyze(
    input: Input,
    progress: (percent: number) => void,
    signal: AbortSignal,
  ): Promise<T>;
}
