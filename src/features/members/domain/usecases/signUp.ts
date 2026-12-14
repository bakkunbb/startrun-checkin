import { readRecords } from "@/lib/time";
import type { MemberRepository } from "../repository";
import type { SignupResult } from "../types";

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  /** 기록 입력칸(`k10_h` 등) 값 */
  record: (key: string) => string;
  redirectTo: string;
};

export async function signUp(repo: Pick<MemberRepository, "signUp">, input: SignupInput): Promise<SignupResult> {
  const { name, email, password, redirectTo } = input;
  const fail = (error: string): SignupResult => ({ ok: false, error });

  if (!name) return fail("실명을 입력해 주세요.");
  if (!email) return fail("이메일을 입력해 주세요.");
  if (password.length < 6) return fail("비밀번호는 6자 이상으로 정해주세요.");

  const parsed = readRecords(input.record);
  if (!parsed.records) return fail(parsed.error);

  return repo.signUp({ name, email, password, bests: parsed.records, redirectTo });
}
