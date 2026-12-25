import { useRef, useState, useEffect } from "react";
import { Camera as Lens, SwitchCamera } from "lucide-react";
import { useText } from "../../locales";
import Modal from "../common/Modal";
import { usePreview } from "../../hooks/usePreview";
export default function Camera({
  close,
  select,
}: {
  close: () => void;
  select: (file: Blob) => void;
}) {
  const t = useText(),
    video = useRef<HTMLVideoElement>(null);
  const [device, setDevice] = useState(""),
    [devices, list] = useState<MediaDeviceInfo[]>([]),
    [shot, capture] = useState<Blob>(),
    [error, fail] = useState(""),
    [ready, set] = useState(false);
  const url = usePreview(shot);
  useEffect(() => {
    if (shot) return;
    let stopped = false,
      stream: MediaStream | undefined;
    set(false);
    fail("");
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error();
        stream = await navigator.mediaDevices.getUserMedia({
          video: device
            ? { deviceId: { exact: device } }
            : { facingMode: { ideal: "environment" } },
        });
        if (stopped) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.current!.srcObject = stream;
        list(
          (await navigator.mediaDevices.enumerateDevices()).filter(
            (d) => d.kind === "videoinput",
          ),
        );
      } catch (e) {
        if (!stopped) fail(e instanceof DOMException ? e.name : "Unavailable");
      }
    }
    start();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [shot, device]);
  function take() {
    const v = video.current!,
      canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob(
      (b) => (b ? capture(b) : fail("Capture")),
      "image/jpeg",
      0.94,
    );
  }
  return (
    <Modal title={t("Camera", "ক্যামেরা")} close={close}>
      {error ? (
        <p role="alert">
          {error === "NotAllowedError"
            ? t(
                "Allow camera access in your browser settings, then reopen the camera.",
                "ব্রাউজার সেটিংসে অনুমতি দিয়ে আবার ক্যামেরা খুলুন।",
              )
            : t(
                "Camera unavailable. Use HTTPS or localhost, check your camera, or upload a photo.",
                "ক্যামেরা পাওয়া যায়নি। HTTPS বা localhost ব্যবহার করুন অথবা ছবি দিন।",
              )}
        </p>
      ) : shot ? (
        <>
          <img src={url || undefined} alt={t("Capture", "তোলা ছবি")} />
          <div className="row">
            <button onClick={() => capture(undefined)}>
              {t("Retake", "আবার তুলুন")}
            </button>
            <button className="primary" onClick={() => select(shot)}>
              {t("Use photo", "ছবি নিন")}
            </button>
          </div>
        </>
      ) : (
        <>
          <video
            autoPlay
            muted
            playsInline
            ref={video}
            onLoadedData={() => set(true)}
          />
          <div className="row">
            {devices.length > 1 && (
              <button
                onClick={() => {
                  const id = (video.current!.srcObject as MediaStream)
                    .getVideoTracks()[0]
                    .getSettings().deviceId;
                  setDevice(
                    devices[
                      (devices.findIndex((d) => d.deviceId === id) + 1) %
                        devices.length
                    ].deviceId,
                  );
                }}
              >
                <SwitchCamera />
                {t("Switch", "বদলান")}
              </button>
            )}
            <button className="primary" disabled={!ready} onClick={take}>
              <Lens />
              {t("Capture", "ছবি তুলুন")}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
