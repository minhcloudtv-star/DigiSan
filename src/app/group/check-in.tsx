"use client";
import { useState } from "react";
import { groupAction } from "./actions";
export function CheckIn({ stage }: { stage: number }) {
  const [message, setMessage] = useState(""),
    [pending, setPending] = useState(false);
  function locate() {
    if (!navigator.geolocation) {
      setMessage("Trình duyệt chưa hỗ trợ vị trí.");
      return;
    }
    setPending(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const data = new FormData();
        for (const [key, value] of Object.entries({
          operation: "gps",
          stage,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
        }))
          data.set(key, String(value));
        try {
          await groupAction(data);
        } finally {
          setPending(false);
        }
      },
      () => {
        setPending(false);
        setMessage(
          "Chưa thể lấy vị trí. Kiểm tra quyền vị trí, kết nối HTTPS và thử lại tại điểm.",
        );
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
  }
  if (process.env.NODE_ENV === "development") {
    return <form action={groupAction}>
      <input type="hidden" name="operation" value="gps" />
      <input type="hidden" name="stage" value={stage} />
      <button>Check-in GPS</button>
    </form>;
  }
  return (
    <>
      <button onClick={locate} disabled={pending}>
        {pending ? "Đang xác định vị trí…" : "Check-in GPS"}
      </button>
      {message && <p role="alert">{message}</p>}
    </>
  );
}
