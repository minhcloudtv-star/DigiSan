import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  admissionCookie,
  deviceCookie,
  groupOptions,
} from "@/lib/participation/access";
import { enterCode, selectGroup } from "./actions";
import { CodeEntry } from "./scanner";
export default async function Join({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; error?: string }>;
}) {
  const query = await searchParams,
    jar = await cookies();
  const groups =
    query.step === "group"
      ? await groupOptions(
          jar.get(admissionCookie)?.value || "",
          jar.get(deviceCookie)?.value || "",
        )
      : [];
  return (
    <main className="heritage">
      <Link href="/">‹ AI Heritage</Link>
      <header>
        <small>THIẾT BỊ NHÓM</small>
        <h1>{groups.length ? "Chọn nhóm của bạn" : "Tham gia chuyến đi"}</h1>
        <p>{displayLabel(groups[0]?.trip || "Mỗi nhóm dùng chung một thiết bị.")}</p>
      </header>
      {query.error && <p role="alert">{query.error}</p>}
      {groups.length ? (
        <form action={selectGroup}>
          <label>
            Nhóm của bạn
            <select name="group">
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {displayLabel(g.name)}
                  {g.occupied ? " · đã có thiết bị" : ""}
                </option>
              ))}
            </select>
          </label>
          <label>
            Số học sinh trong nhóm
            <input
              type="number"
              name="size"
              min={1}
              defaultValue={1}
              required
            />
          </label>
          <label>
            Mã đổi thiết bị (nếu nhóm đã tham gia)
            <input name="recovery" maxLength={16} />
          </label>
          <button>Vào nhóm</button>
        </form>
      ) : (
        <form action={enterCode}>
          {query.step === "group" && (
            <p>Chưa có nhóm khả dụng hoặc phiếu chọn nhóm đã hết hạn.</p>
          )}
          <CodeEntry />
          <button>Tìm chuyến đi</button>
        </form>
      )}
      <Link href="/group">Mở phiên nhóm hiện tại</Link>
    </main>
  );
}
