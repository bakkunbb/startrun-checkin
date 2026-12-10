-- 훈련 기록 (기존 StartRun 앱의 로컬 SQLite 스키마를 서버로)

create table public.activities (
  -- 앱의 로컬 id를 그대로 재사용 (uuid 아님, "act_<timestamp36>_<random>" 형식 텍스트)
  id text primary key,
  member_id uuid not null references public.profiles (id) on delete cascade,
  source text not null check (source in ('gps', 'strava', 'health', 'ai_import')),
  started_at timestamptz not null,
  distance_m integer not null,
  duration_s integer not null,
  calories integer,
  note text,
  external_id text,
  split_unit_m integer,
  avg_hr integer,
  synced_at timestamptz not null default now(),
  unique (member_id, source, external_id)
);

comment on table public.activities is '앱에서 동기화된 운동 기록. 페이스·자투리 여부는 저장하지 않고 항상 거리/시간에서 파생 계산 (기존 앱 원칙 유지)';

create index activities_member_id_started_at_idx on public.activities (member_id, started_at desc);

create table public.activity_segments (
  activity_id text not null references public.activities (id) on delete cascade,
  kind text not null check (kind in ('split', 'lap')),
  idx integer not null,
  distance_m integer not null,
  duration_s integer not null,
  hr integer,
  primary key (activity_id, kind, idx)
);

alter table public.activities enable row level security;

-- 기록은 멤버끼리 서로 공유 (네이버 카페 피드와 같은 성격)
create policy "activities_select_authenticated"
  on public.activities for select
  to authenticated
  using (true);

create policy "activities_insert_own_or_staff"
  on public.activities for insert
  to authenticated
  with check (member_id = auth.uid() or public.is_staff());

create policy "activities_update_own_or_staff"
  on public.activities for update
  to authenticated
  using (member_id = auth.uid() or public.is_staff())
  with check (member_id = auth.uid() or public.is_staff());

create policy "activities_delete_own_or_staff"
  on public.activities for delete
  to authenticated
  using (member_id = auth.uid() or public.is_staff());

alter table public.activity_segments enable row level security;

create policy "activity_segments_select_authenticated"
  on public.activity_segments for select
  to authenticated
  using (true);

create policy "activity_segments_insert_own_or_staff"
  on public.activity_segments for insert
  to authenticated
  with check (
    exists (
      select 1 from public.activities a
      where a.id = activity_id and (a.member_id = auth.uid() or public.is_staff())
    )
  );

create policy "activity_segments_update_own_or_staff"
  on public.activity_segments for update
  to authenticated
  using (
    exists (
      select 1 from public.activities a
      where a.id = activity_id and (a.member_id = auth.uid() or public.is_staff())
    )
  )
  with check (
    exists (
      select 1 from public.activities a
      where a.id = activity_id and (a.member_id = auth.uid() or public.is_staff())
    )
  );

create policy "activity_segments_delete_own_or_staff"
  on public.activity_segments for delete
  to authenticated
  using (
    exists (
      select 1 from public.activities a
      where a.id = activity_id and (a.member_id = auth.uid() or public.is_staff())
    )
  );
