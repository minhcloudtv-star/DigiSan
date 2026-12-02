"use server";
import { randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  admissionCookie,
  checkCode,
  claimGroup,
  deviceCookie,
  sessionCookie,
} from "@/lib/participation/access";

const options = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
export async function enterCode(form: FormData) {
  const jar = await cookies();
  const existing = jar.get(deviceCookie)?.value;
  const device =
    existing && /^[a-f0-9]{32}$/.test(existing)
      ? existing
      : randomBytes(16).toString("hex");
  jar.set(deviceCookie, device, { ...options, maxAge: 86400 });
  const network =
    process.env.TRUST_JOIN_PROXY === "1"
      ? (await headers()).get("x-real-ip") || "local"
      : "local";
  const result = await checkCode(
    String(form.get("code") ?? ""),
    device,
    network,
  );
  if (!result.ticket)
    redirect(
      "/join?error=" + encodeURIComponent(result.error || "Mã không hợp lệ."),
    );
  jar.set(admissionCookie, result.ticket, { ...options, maxAge: 600 });
  redirect("/join?step=group");
}
export async function selectGroup(form: FormData) {
  const jar = await cookies();
  const session = await claimGroup(
    jar.get(admissionCookie)?.value || "",
    jar.get(deviceCookie)?.value || "",
    String(form.get("group") ?? ""),
    String(form.get("recovery") ?? ""),
    Number(form.get("size")),
  );
  if (!session)
    redirect(
      "/join?step=group&error=" +
        encodeURIComponent(
          "Không thể nhận nhóm. Hãy kiểm tra mã đổi thiết bị hoặc nhập lại mã chuyến.",
        ),
    );
  jar.set(sessionCookie, session, { ...options, maxAge: 90 * 86400 });
  jar.delete(admissionCookie);
  redirect("/group");
}
