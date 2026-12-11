-- 훈련 기록: 출석한 훈련에 내 기록 1개 (스크린샷 / Garmin / Suunto)
-- 본인과 운영진만 본다. 멤버 간 공유는 추후.

create table public.activity_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  source text not null check (source in ('screenshot', 'garmin', 'suunto')),
  distance_m integer check (distance_m > 0),
  duration_s integer check (duration_s > 0),
  avg_hr integer check (avg_hr between 30 and 250),
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, member_id),
  -- 스크린샷은 숫자를 추출하지 않는다
  check (source <> 'screenshot' or (distance_m is null and duration_s is null and avg_hr is null and raw is null))
);

comment on column public.activity_records.raw is 'Garmin/Suunto 원본(파싱 전) JSON. 랩·심박 그래프 등 추후 활용';

create index activity_records_member_id_idx on public.activity_records (member_id);

create trigger activity_records_set_updated_at
  before update on public.activity_records
  for each row execute function public.set_updated_at();

-- 멤버가 기록을 쓸 수 있는 조건: 본인 + 정회원 + 출석한 훈련
create function public.can_write_record(p_session_id uuid, p_member_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select p_member_id = auth.uid()
    and public.is_active_member()
    and public.has_attended(p_session_id);
$$;

alter table public.activity_records enable row level security;

create policy "activity_records_select_own_or_staff"
  on public.activity_records for select to authenticated
  using (member_id = auth.uid() or public.is_staff());

create policy "activity_records_insert_own"
  on public.activity_records for insert to authenticated
  with check (public.can_write_record(session_id, member_id));

create policy "activity_records_update_own"
  on public.activity_records for update to authenticated
  using (public.can_write_record(session_id, member_id))
  with check (public.can_write_record(session_id, member_id));

create policy "activity_records_delete_own"
  on public.activity_records for delete to authenticated
  using (public.can_write_record(session_id, member_id));

create policy "activity_records_all_staff"
  on public.activity_records for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── 스크린샷 파일 (기록당 최대 5장) ─────────

create table public.activity_record_files (
  record_id uuid not null references public.activity_records (id) on delete cascade,
  idx smallint not null check (idx between 1 and 5),
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  primary key (record_id, idx)
);

comment on column public.activity_record_files.storage_path is 'activity-screenshots 버킷 안 경로: <member_id>/<record_id>/<idx>.<ext>';

create function public.owns_record(p_record_id uuid, p_write boolean)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.activity_records r
    where r.id = p_record_id
      and r.member_id = auth.uid()
      and (not p_write or public.can_write_record(r.session_id, r.member_id))
  );
$$;

alter table public.activity_record_files enable row level security;

create policy "activity_record_files_select_own_or_staff"
  on public.activity_record_files for select to authenticated
  using (public.is_staff() or public.owns_record(record_id, false));

create policy "activity_record_files_insert_own"
  on public.activity_record_files for insert to authenticated
  with check (public.owns_record(record_id, true));

create policy "activity_record_files_delete_own"
  on public.activity_record_files for delete to authenticated
  using (public.owns_record(record_id, true));

create policy "activity_record_files_all_staff"
  on public.activity_record_files for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── Storage: 스크린샷 비공개 버킷 ─────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'activity-screenshots',
  'activity-screenshots',
  false,
  10 * 1024 * 1024,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic']
);

-- 경로 첫 폴더가 본인 id인 파일만. 올리기·지우기는 정회원만
create policy "activity_screenshots_select_own_or_staff"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'activity-screenshots'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );

create policy "activity_screenshots_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'activity-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_member()
  );

create policy "activity_screenshots_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'activity-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_active_member()
  );
