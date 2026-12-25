export type Prediction = "real" | "fake" | "review";
export async function predict(
  images: Blob[],
  signal: AbortSignal,
): Promise<Prediction> {
  if (!images.length) throw Error("Missing image");
  const results: Prediction[] = [];
  for (const image of images) {
    const response = await fetch("/api/predict", {
      method: "POST",
      body: image,
      signal,
    });
    if (!response.ok) throw Error("Prediction failed");
    const data = await response.json();
    if (
      data.model !== "EfficientNet-B0" ||
      !["real", "fake", "review"].includes(data.result)
    )
      throw Error("Invalid response");
    results.push(data.result);
  }
  return results.every((r) => r === results[0]) ? results[0] : "review";
}
