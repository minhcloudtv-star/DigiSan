import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { emitKeypressEvents } from "node:readline";

if (!process.stdin.isTTY) {
  console.error("Hãy chạy trong terminal tương tác để nhập mật khẩu kín.");
  process.exit(1);
}
emitKeypressEvents(process.stdin);
process.stdin.setRawMode(true);
process.stdin.resume();
let password = "";
process.stdout.write("Nhập mật khẩu (không hiển thị): ");
process.stdin.on("keypress", async (text, key) => {
  if (key?.ctrl && key.name === "c") process.exit(130);
  if (key?.name === "return") {
    process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdin.removeAllListeners("keypress");
    process.stdout.write("\n");
    if (password.length < 12 || password.length > 1024) {
      console.error("Mật khẩu cần từ 12 đến 1024 ký tự.");
      process.exitCode = 1;
      return;
    }
    const salt = randomBytes(16).toString("hex");
    const hash = await promisify(scrypt)(password, salt, 64);
    console.log(`${salt}:${hash.toString("hex")}`);
    password = "";
  } else if (key?.name === "backspace") password = password.slice(0, -1);
  else if (text && !key?.ctrl && !key?.meta) password += text;
});
