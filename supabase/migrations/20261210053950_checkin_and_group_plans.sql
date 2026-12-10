-- training_sessions의 공개 타이틀과 그룹별 실제 훈련 내용을 분리
alter table public.training_sessions rename column description to title;
comment on column public.training_sessions.title is '공개 타이틀 (예: 400m 인터벌). 그룹별 실제 내용은 session_group_plans에서 체크인 후 공개';

-- 체크인 토큰(QR에 들어가는 값). staff만 조회 가능 — 멤버에게는 절대 노출하지 않음
create table public.session_checkin_tokens (
  session_id uuid primary key references public.training_sessions (id) on delete cascade,
  token text not null default gen_random_uuid()::text,
  created_at timestamptz not null default now()
);

alter table public.session_checkin_tokens enable row level security;

create policy "session_checkin_tokens_select_staff_only"
  on public.session_checkin_tokens for select
  to authenticated
  using (public.is_staff());

create function public.create_checkin_token()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.session_checkin_tokens (session_id) values (new.id);
  return new;
end;
$$;

create trigger training_sessions_create_checkin_token
  after insert on public.training_sessions
  for each row execute function public.create_checkin_token();

-- 실제 출석 (QR 체크인 결과)
create table public.attendances (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  unique (session_id, member_id)
);

create index attendances_session_id_idx on public.attendances (session_id);

alter table public.attendances enable row level security;

create policy "attendances_select_authenticated"
  on public.attendances for select
  to authenticated
  using (true);

-- 직접 insert는 막고 check_in() 함수로만 생성 (토큰·시간 검증을 거치도록)
create policy "attendances_insert_blocked"
  on public.attendances for insert
  to authenticated
  with check (false);

create policy "attendances_update_staff_only"
  on public.attendances for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "attendances_delete_staff_only"
  on public.attendances for delete
  to authenticated
  using (public.is_staff());

-- QR 체크인: 토큰 검증 + 시간 범위 검증 후 출석 기록
create function public.check_in(p_session_id uuid, p_token text)
returns public.attendances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.training_sessions;
  v_token text;
  v_row public.attendances;
begin
  select * into v_session from public.training_sessions where id = p_session_id;
  if v_session is null then
    raise exception '존재하지 않는 훈련 스케줄입니다';
  end if;

  select token into v_token from public.session_checkin_tokens where session_id = p_session_id;
  if v_token is null or v_token <> p_token then
    raise exception '체크인 코드가 올바르지 않습니다';
  end if;

  if not (public.is_active_member() or public.is_staff()) then
    raise exception '정회원만 체크인할 수 있습니다';
  end if;

  if now() < v_session.starts_at - interval '30 minutes'
     or now() > coalesce(v_session.ends_at, v_session.starts_at + interval '3 hours') + interval '30 minutes' then
    raise exception '체크인 가능한 시간이 아닙니다';
  end if;

  insert into public.attendances (session_id, member_id)
  values (p_session_id, auth.uid())
  on conflict (session_id, member_id) do update set checked_in_at = attendances.checked_in_at
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.check_in(uuid, text) from public;
grant execute on function public.check_in(uuid, text) to authenticated;

-- 그룹별 실제 훈련 내용. 체크인한 본인 그룹만 조회 가능 (staff는 항상)
create table public.session_group_plans (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  plan text not null,
  unique (session_id, group_id)
);

alter table public.session_group_plans enable row level security;

create policy "session_group_plans_select_checked_in_or_staff"
  on public.session_group_plans for select
  to authenticated
  using (
    public.is_staff()
    or (
      group_id = (select group_id from public.profiles where id = auth.uid())
      and exists (
        select 1 from public.attendances a
        where a.session_id = session_group_plans.session_id
          and a.member_id = auth.uid()
      )
    )
  );

create policy "session_group_plans_insert_staff_only"
  on public.session_group_plans for insert
  to authenticated
  with check (public.is_staff());

create policy "session_group_plans_update_staff_only"
  on public.session_group_plans for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy "session_group_plans_delete_staff_only"
  on public.session_group_plans for delete
  to authenticated
  using (public.is_staff());
