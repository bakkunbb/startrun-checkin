// SettingsRepository의 Supabase 구현. DB 행 모양은 이 파일 밖으로 나가지 않는다.
// 연결은 로그인한 사용자별(RLS)이므로 요청마다 만든다
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import type { SettingsRepository } from "../domain/repository";
import type { GroupValues } from "../domain/types";

const toGroupRow = (v: GroupValues) => ({ name: v.name, max_10k_s: v.max10kS, sort_order: v.order });

export function makeSettingsRepository(db: SupabaseClient<Database>): SettingsRepository {
  return {
    async listGroups() {
      const { data } = await db.from("groups").select("id, name, max_10k_s").order("sort_order");
      return (data ?? []).map((g) => ({ id: g.id, name: g.name, max10kS: g.max_10k_s }));
    },

    async deleteGroups(ids) {
      const { error } = await db.from("groups").delete().in("id", ids);
      return !error;
    },

    async renameGroup(id, name) {
      const { error } = await db.from("groups").update({ name }).eq("id", id);
      return !error;
    },

    async updateGroup(id, values) {
      const { error } = await db.from("groups").update(toGroupRow(values)).eq("id", id);
      return !error;
    },

    async insertGroup(values) {
      const { error } = await db.from("groups").insert(toGroupRow(values));
      return !error;
    },

    async listMemberGroupIds() {
      const { data } = await db.from("profiles").select("group_id").eq("role", "member");
      return (data ?? []).map((p) => p.group_id);
    },

    async listCategories() {
      const { data } = await db.from("training_categories").select("id, name, archived_at").order("sort_order");
      return (data ?? []).map((c) => ({ id: c.id, name: c.name, archivedAt: c.archived_at }));
    },

    async countSessions(categoryId) {
      const { count } = await db.from("training_sessions").select("id", { count: "exact", head: true }).eq("category_id", categoryId);
      return count ?? 0;
    },

    async listSessionCategoryIds() {
      const { data } = await db.from("training_sessions").select("category_id");
      return (data ?? []).map((s) => s.category_id);
    },

    async archiveCategory(id) {
      const { error } = await db.from("training_categories").update({ archived_at: new Date().toISOString() }).eq("id", id);
      return !error;
    },

    async deleteCategory(id) {
      const { error } = await db.from("training_categories").delete().eq("id", id);
      return !error;
    },

    async renameCategory(id, name) {
      const { error } = await db.from("training_categories").update({ name }).eq("id", id);
      return !error;
    },

    async updateCategory(id, { name, order }) {
      const { error } = await db.from("training_categories").update({ name, sort_order: order, archived_at: null }).eq("id", id);
      return !error;
    },

    async insertCategory({ name, order }) {
      const { error } = await db.from("training_categories").insert({ name, sort_order: order });
      return !error;
    },
  };
}
