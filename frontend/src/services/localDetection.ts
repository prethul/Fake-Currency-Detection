type Side = "front" | "back";
export type Prediction = {
  side: Side;
  result: "real" | "fake";
  warning: "framing" | "unsupported" | "uncertain" | null;
}[];
export async function predict(
  images: Partial<Record<Side, Blob>>,
  signal: AbortSignal,
): Promise<Prediction> {
  const results: Prediction = [];
  for (const side of ["front", "back"] as const) {
    const image = images[side];
    if (!image) continue;
    const response = await fetch("/api/predict", {
      method: "POST",
      body: image,
      signal,
    });
    if (!response.ok) throw Error("Prediction failed");
    const data = await response.json();
    if (
      data.model !== "EfficientNet-B0" ||
      !["real", "fake"].includes(data.result) ||
      ![null, "framing", "uncertain", "unsupported"].includes(data.warning)
    )
      throw Error("Invalid response");
    results.push({ side, result: data.result, warning: data.warning });
  }
  if (!results.length) throw Error("Missing image");
  return results;
}
