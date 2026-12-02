"use client";
import { useRef, useState, useEffect } from "react";

export function CodeEntry() {
  const [value, setValue] = useState("");
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!scanning) return;
    let ended = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setTimeout>;
    async function start() {
      try {
        const { default: decode } = await import("jsqr");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });
        const player = video.current;
        if (ended || !player) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        player.srcObject = stream;
        await player.play();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d", { willReadFrequently: true });
        function scan() {
          if (ended || !player || !ctx) return;
          if (player.videoWidth) {
            canvas.width = 480;
            canvas.height = Math.round(
              (480 * player.videoHeight) / player.videoWidth,
            );
            ctx.drawImage(player, 0, 0, canvas.width, canvas.height);
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = decode(pixels.data, pixels.width, pixels.height)
              ?.data.trim()
              .toUpperCase();
            if (code && /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/.test(code)) {
              setValue(code);
              setScanning(false);
              setMessage("Đã đọc mã. Chọn Tìm chuyến đi để tiếp tục.");
              return;
            }
          }
          timer = setTimeout(scan, 180);
        }
        scan();
      } catch {
        if (!ended) {
          setMessage(
            "Chưa mở được camera. Hãy cấp quyền hoặc nhập mã trên phiếu.",
          );
          setScanning(false);
        }
      }
    }
    void start();
    return () => {
      ended = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning]);
  return (
    <>
      <label>
        Mã chuyến đi
        <input
          name="code"
          required
          maxLength={8}
          minLength={8}
          autoComplete="off"
          value={value}
          placeholder="8 ký tự"
          onChange={(e) => setValue(e.target.value.toUpperCase())}
        />
      </label>
      <button
        type="button"
        className="secondary"
        onClick={() => setScanning(!scanning)}
      >
        {scanning ? "Đóng camera" : "Quét mã QR"}
      </button>
      {scanning && (
        <video ref={video} muted playsInline aria-label="Khung quét QR" />
      )}
      <p role="status">{message}</p>
    </>
  );
}
