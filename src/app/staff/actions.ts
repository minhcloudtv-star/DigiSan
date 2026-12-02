"use server";
import { redirect } from "next/navigation";
import { endSession, requireAccount } from "@/lib/auth/session";
export async function logout() {
  await requireAccount();
  await endSession();
  redirect("/login");
}
