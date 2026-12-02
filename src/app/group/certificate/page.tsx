import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadLearning, LearningError } from "@/lib/learning/repository";
import { sessionCookie } from "@/lib/participation/access";
import { PrintCertificate } from "./print";

export default async function Certificate() {
  const session = (await cookies()).get(sessionCookie)?.value ?? "";
  const { group, work } = await loadLearning(session).catch(error => {
    if (error instanceof LearningError) redirect("/join");
    throw error;
  });
  if (group.status !== "completed" || work.filter(w => w.submitted_at).length !== group.script.tasks.length) redirect("/group");
  return <main className="heritage certificate"><Link href="/group">‹ Kết quả của nhóm</Link><article>
    <small>AI HERITAGE · THÀNH CỔ QUẢNG TRỊ</small><h1>Ghi nhận trải nghiệm di sản</h1><p>Nhóm học tập</p><h2>{displayLabel(group.name)}</h2>
    <p>đã hoàn thành {work.length} chặng của hành trình</p><h2>{group.script.title}</h2><p>{displayLabel(group.tripName)}</p>
    <p>{group.completedAt?.toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</p></article><PrintCertificate/></main>;
}
