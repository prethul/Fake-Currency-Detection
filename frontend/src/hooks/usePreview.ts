import { useState, useEffect } from "react";
export function usePreview(blob?: Blob) {
  const [url, set] = useState("");
  useEffect(() => {
    if (!blob) {
      set("");
      return;
    }
    const next = URL.createObjectURL(blob);
    set(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return blob ? url : "";
}
