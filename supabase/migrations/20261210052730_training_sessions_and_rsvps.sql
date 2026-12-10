-- 훈련 스케줄 공지 + 참여 선택(RSVP)

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text not null,
  description text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

comment on column public.training_sessions.description is '훈련 내용 (예: 인터벌 1km x 5)';

alter table public.training_sessions enable row level security;

create policy "training_sessions_select_authenticated"
  on public.training_sessions for select
  to authenticated
  using (true);

create policy "training_sessions_insert_staff_only"
  on public.training_sessions for insert
  to authenticated
  with check (public.is_staff());

create policy "training_sessions_update_staff_only"
  on public.training_sessions for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "training_sessions_delete_staff_only"
  on public.training_sessions for delete
  to authenticated
  using (public.is_staff());

-- 정회원 여부 체크용 헬퍼 (is_staff와 같은 패턴)
create function public.is_active_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and grade = 'active'
  );
$$;

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  status text not null check (status in ('going', 'not_going', 'maybe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, member_id)
);

create index rsvps_session_id_idx on public.rsvps (session_id);

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger rsvps_set_updated_at
  before update on public.rsvps
  for each row execute function public.set_updated_at();

alter table public.rsvps enable row level security;

create policy "rsvps_select_authenticated"
  on public.rsvps for select
  to authenticated
  using (true);

create policy "rsvps_insert_active_member_or_staff"
  on public.rsvps for insert
  to authenticated
  with check (
    (member_id = auth.uid() and public.is_active_member())
    or public.is_staff()
  );

create policy "rsvps_update_active_member_or_staff"
  on public.rsvps for update
  to authenticated
  using (member_id = auth.uid() or public.is_staff())
  with check (
    (member_id = auth.uid() and public.is_active_member())
    or public.is_staff()
  );

create policy "rsvps_delete_own_or_staff"
  on public.rsvps for delete
  to authenticated
  using (member_id = auth.uid() or public.is_staff());
