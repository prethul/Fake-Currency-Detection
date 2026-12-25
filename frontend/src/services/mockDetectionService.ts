import type { DetectionService } from "./detectionService";
export const mockDetection: DetectionService = {
  analyze({ outcome }, progress, signal) {
    return new Promise((resolve, reject) => {
      const start = performance.now(),
        ms = 5000;
      const id = setInterval(() => {
        const percent = Math.min(
          100,
          Math.floor(((performance.now() - start) / ms) * 100),
        );
        progress(percent);
        if (percent === 100) {
          clearInterval(id);
          const good = outcome === "genuine";
          resolve({
            id: Date.now().toString(36).toUpperCase(),
            date: Date.now(),
            ms,
            amount: 500,
            result: outcome,
            confidence: good ? 97.8 : 94.2,
            features: good ? [98, 95, 99] : [22, 41, 16],
            demo: true,
          });
        }
      }, 50);
      signal.addEventListener(
        "abort",
        () => {
          clearInterval(id);
          reject(signal.reason);
        },
        { once: true },
      );
    });
  },
};
