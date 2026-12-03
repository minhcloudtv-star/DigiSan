import { randomBytes, scryptSync } from "node:crypto";
import { mkdirSync, writeFileSync, existsSync, linkSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { resolve } from "node:path";

if (!existsSync(".env")) {
  mkdirSync(".local", {recursive: true, mode: 0o700});
  const dir = mkdtempSync(".local/accounts-");
  const password = () => randomBytes(24).toString("hex");
  const accounts = ["admin","teacher","expert"].map((role, i) => {
    const plain = password(), salt = password();
    writeFileSync(resolve(dir, role + "-password"), plain + "\n", {mode: 0o600});
    return {role, email: role + "@digisan.test", name: ["Quản trị local","Giáo viên local","Chuyên gia local"][i],
      organizationId: "bebeb9b0-4c8d-44d4-b4fd-781aae85f0b2",
      ...(role === "teacher" ? {teacherId: "2044b28a-a1f2-41a2-9066-5538ea182806"} : {}),
      passwordHash: salt + ":" + scryptSync(plain, salt, 64).toString("hex")};
  });
  const db = password(), test = password();
  const env = [
    "POSTGRES_PASSWORD=" + db, "POSTGRES_TEST_PASSWORD=" + test, "POSTGRES_PORT=15433",
    "DATABASE_URL=postgresql://heritage:" + db + "@127.0.0.1:15433/heritage",
    "TEST_DATABASE_URL=postgresql://heritage_test:" + test + "@127.0.0.1:5434/heritage_test",
    "TRIP_JOIN_CODE_SECRET=" + password(), "AUTH_ACCOUNTS='" + JSON.stringify(accounts) + "'"
  ];
  writeFileSync(resolve(dir,"environment"), env.join("\n") + "\n", {mode: 0o600});
  linkSync(resolve(dir,"environment"), ".env");
  console.log("Mật khẩu local được lưu tại " + dir);
}
