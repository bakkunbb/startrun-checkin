// 그룹·분류 설정 저장소가 해야 하는 일. 구현은 ../data 에 있다
import type { Category, CategoryValues, Group, GroupValues } from "./types";

export interface SettingsRepository {
  /** 정렬 순서대로 */
  listGroups(): Promise<Group[]>;
  deleteGroups(ids: string[]): Promise<boolean>;
  renameGroup(id: string, name: string): Promise<boolean>;
  updateGroup(id: string, values: GroupValues): Promise<boolean>;
  insertGroup(values: GroupValues): Promise<boolean>;
  /** 회원(운영진 제외)마다 속한 그룹 */
  listMemberGroupIds(): Promise<(string | null)[]>;

  /** 숨긴 것까지, 정렬 순서대로 */
  listCategories(): Promise<Category[]>;
  countSessions(categoryId: string): Promise<number>;
  /** 훈련마다 고른 분류 */
  listSessionCategoryIds(): Promise<(string | null)[]>;
  archiveCategory(id: string): Promise<boolean>;
  deleteCategory(id: string): Promise<boolean>;
  renameCategory(id: string, name: string): Promise<boolean>;
  /** 숨긴 분류였으면 다시 꺼낸다 */
  updateCategory(id: string, values: CategoryValues): Promise<boolean>;
  insertCategory(values: CategoryValues): Promise<boolean>;
}
