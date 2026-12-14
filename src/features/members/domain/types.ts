import type { DuesStatus } from "@/features/dues/domain/types";
import type { GroupThreshold, RecordKind } from "@/lib/time";

export type { GroupThreshold };

/** 최고 기록(초). 없으면 null */
export type PersonalBests = Record<RecordKind, number | null>;

export type Group = { id: string; name: string };

export type Member = {
  id: string;
  name: string;
  groupId: string | null;
  groupName: string | null;
  pb10kS: number | null;
};

export type { DuesStatus };

export type MemberDues = { memberId: string; quarter: string; status: DuesStatus };

export type NewAccount = {
  name: string;
  email: string;
  password: string;
  bests: PersonalBests;
  /** 인증 메일의 링크가 돌아올 주소 */
  redirectTo: string;
};

export type SignupResult =
  /** signedIn이 false면 메일 인증을 해야 로그인된다 */
  | { ok: true; signedIn: boolean }
  | { ok: false; error: string };
