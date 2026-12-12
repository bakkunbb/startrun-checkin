import { headers } from "next/headers";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { requireStaff } from "@/lib/member";
import { formatSessionTime } from "@/lib/format";
import { Logo } from "@/components/ui";
import { AdminHeader } from "../../../AdminHeader";
import { PrintButton } from "./PrintButton";

// 훈련장에 띄우거나 인쇄해 붙이는 체크인 QR.
// QR 안에는 체크인 주소가 들어 있어서, 멤버는 휴대폰 기본 카메라로 비추고 링크만 누르면 된다.
export default async function SessionQrPage({ params }: PageProps<"/admin/sessions/[id]/qr">) {
  const { id } = await params;
  const { supabase } = await requireStaff();

  const [{ data: s }, { data: tok }] = await Promise.all([
    supabase.from("training_sessions").select("starts_at, location, title, cancelled_at, training_categories(name)").eq("id", id).maybeSingle(),
    supabase.from("session_checkin_tokens").select("token").eq("session_id", id).maybeSingle(),
  ]);
  if (!s || !tok) notFound();

  // 배포 후에는 SITE_URL(예: https://startrun.example)을 쓰고, 개발 중에는 지금 접속한 주소를 쓴다
  const h = await headers();
  const origin = process.env.SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const url = `${origin}/checkin?s=${id}&t=${tok.token}`;
  const qr = await QRCode.toDataURL(url, { width: 720, margin: 1, color: { dark: "#1c2420", light: "#ffffff" } });

  return (
    <>
      <AdminHeader title="체크인 QR" back="/admin/sessions" />
      <main className="mx-auto flex w-full max-w-[520px] flex-col items-center px-6 text-center print:max-w-none print:pt-10">
        <div className="hidden print:block"><Logo size={120} /></div>
        <p className="mt-2 text-body text-muted print:text-display">
          {formatSessionTime(s.starts_at)} · {s.location}
        </p>
        <h2 className="mt-1 text-display font-strong print:text-[40px]">
          {s.training_categories?.name && <span className="mr-2 text-brand">{s.training_categories.name}</span>}
          {s.title}
        </h2>
        {s.cancelled_at && (
          <p className="mt-3 rounded-full bg-warn-bg px-3 py-1 text-caption font-strong text-warn-ink print:hidden">취소된 훈련이라 체크인할 수 없어요</p>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element -- 서버에서 만든 data URL */}
        <img src={qr} alt="체크인 QR 코드" width={720} height={720} className="mt-6 w-full max-w-[360px] rounded-card border border-line bg-white p-3 print:max-w-[520px] print:border-0" />

        <p className="mt-5 text-title font-strong print:text-[28px]">휴대폰 카메라로 비추고, 뜨는 링크를 눌러주세요</p>
        <p className="mt-1 text-body text-muted print:text-title">체크인은 훈련 시작 1시간 전부터 1시간 후까지 돼요</p>

        <div className="mt-8 w-full print:hidden">
          <PrintButton />
          <p className="mt-3 break-all text-caption text-muted">{url}</p>
        </div>
      </main>
    </>
  );
}
