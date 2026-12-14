// 운영진 계정 만들기·비밀번호 재발급. 개발자 컴퓨터에서만 실행한다(관리 키 사용).
//   npm run staff -- create <아이디> <이름>
//   npm run staff -- reset <아이디>
// 비밀번호는 무작위 임시값을 만들어 한 번만 보여준다. 운영진이 로그인해 바꾼다.
import { randomInt } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isStaffId, toLoginEmail } from "../src/lib/login-id.ts";

const USAGE = "사용법: npm run staff -- create <아이디> <이름>  |  npm run staff -- reset <아이디>";

function fail(message) {
  console.error(message);
  process.exit(1);
}

// 헷갈리는 글자(0/O, 1/l/I)를 뺀 16자
function temporaryPassword() {
  const chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 16 }, () => chars[randomInt(chars.length)]).join("");
}

const [command, id, name] = process.argv.slice(2);
if (!["create", "reset"].includes(command) || !id) fail(USAGE);
if (!isStaffId(id)) fail("아이디는 영문 소문자로 시작하는 3~20자(소문자, 숫자, _ - .)여야 합니다.");
if (command === "create" && !name?.trim()) fail(USAGE);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) fail(".env.local에 NEXT_PUBLIC_SUPABASE_URL과 SUPABASE_SECRET_KEY가 필요합니다.");

const db = createClient(url, key, { auth: { persistSession: false } });
const email = toLoginEmail(id);
const password = temporaryPassword();

async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`계정 조회 실패: ${error.message}`);
    const user = data.users.find((u) => u.email === email);
    if (user || data.users.length < 200) return user;
  }
}

if (command === "create") {
  if (await findUser()) fail(`'${id}'는 이미 있습니다. 비밀번호를 다시 받으려면 reset을 쓰세요.`);

  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name: name.trim() },
  });
  if (error) fail(`계정 생성 실패: ${error.message}`);

  const { error: roleError } = await db.from("profiles").update({ role: "staff", must_change_password: true }).eq("id", data.user.id).select("id").single();
  if (roleError) {
    // 운영진이 아닌 계정이 남지 않게 되돌린다
    await db.auth.admin.deleteUser(data.user.id);
    fail(`운영진 지정 실패: ${roleError.message}`);
  }
} else {
  const user = await findUser();
  if (!user) fail(`'${id}' 계정이 없습니다.`);

  const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "staff") fail(`'${id}'는 운영진 계정이 아닙니다.`);

  const { error } = await db.auth.admin.updateUserById(user.id, { password });
  if (error) fail(`비밀번호 재발급 실패: ${error.message}`);

  // 비밀번호가 바뀌면 DB가 표시를 끄므로, 바꾼 다음에 켠다
  const { error: flagError } = await db.from("profiles").update({ must_change_password: true }).eq("id", user.id).select("id").single();
  if (flagError) fail(`비밀번호는 바뀌었지만 변경 요구 표시에 실패했습니다. reset을 다시 실행하세요: ${flagError.message}`);
}

console.log(`${command === "create" ? "운영진 계정을 만들었습니다." : "비밀번호를 재발급했습니다."}
  아이디: ${id}
  임시 비밀번호: ${password}
이 비밀번호는 다시 볼 수 없습니다. 운영진에게 전달하세요.`);
