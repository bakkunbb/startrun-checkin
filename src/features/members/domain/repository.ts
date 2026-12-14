// 회원 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { Group, GroupThreshold, Member, MemberDues, NewAccount, PersonalBests, SignupResult } from "./types";

export interface MemberRepository {
  signUp(account: NewAccount): Promise<SignupResult>;

  /** 운영진을 뺀 회원, 이름 순 */
  listMembers(): Promise<Member[]>;
  /** 없거나 운영진이면 null */
  findMember(id: string): Promise<Member | null>;
  /** 회비 상태. memberId를 주면 그 회원 것만 */
  listDues(quarters: string[], memberId?: string): Promise<MemberDues[]>;
  /** 정해진 순서대로 */
  listGroups(): Promise<Group[]>;
  listGroupThresholds(): Promise<GroupThreshold[]>;

  findPersonalBests(memberId: string): Promise<PersonalBests | null>;
  updatePersonalBests(memberId: string, bests: PersonalBests): Promise<boolean>;
  /** null = 미정 */
  setGroup(memberId: string, groupId: string | null): Promise<boolean>;
}
