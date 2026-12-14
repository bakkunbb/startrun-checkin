import { redirect } from "next/navigation";
import { requireMember } from "@/lib/member";

export default async function Home() {
  const member = await requireMember();
  redirect(member.isStaff ? "/admin/sessions" : "/sessions");
}
