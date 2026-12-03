"use client";
import { useActionState } from "react";
import { recoverDevice } from "./actions";
export function DeviceRecovery({
  trip,
  group,
}: {
  trip: string;
  group: string;
}) {
  const [result, action, pending] = useActionState(recoverDevice, "");
  return (
    <details>
      <summary>Đổi thiết bị</summary>
      <form action={action}>
        <input type="hidden" name="trip" value={trip} />
        <input type="hidden" name="group" value={group} />
        <p>
          Chỉ đưa mã này cho nhóm đã xác nhận. Phiên cũ kết thúc khi thiết bị
          mới nhận nhóm.
        </p>
        <button disabled={pending}>Cấp mã đổi thiết bị</button>
        {result && <output className="block">{result}</output>}
      </form>
    </details>
  );
}
