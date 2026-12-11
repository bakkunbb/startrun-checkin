-- 훈련 분류 · 훈련 일정 · 체크인(출석) · 참석(RSVP)
--
-- 공개 범위가 다른 정보는 테이블을 나눈다 (RLS는 행 단위라 컬럼 하나만 숨길 수 없음):
--   training_sessions     장소·타이틀·분류      → 정회원·운영진 (준회원은 출석한 훈련만)
--   session_slots (뷰)    날짜·시간·취소 여부   → 모두 (지난 훈련은 장소 포함)
--   session_details       추가 내용             → 출석한 사람·운영진
--   session_group_values  그룹별 값             → 출석한 사람의 본인 그룹·운영진

-- ───────── 훈련 분류 ─────────

create table public.training_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

comment on column public.training_categories.archived_at is '훈련에 이미 쓰인 분류는 삭제 대신 보관(선택 목록에서만 숨김)';

insert into public.training_categories (name, sort_order) values
  ('인터벌', 1), ('지속주', 2), ('파틀렉', 3), ('오르막', 4), ('보강운동', 5), ('기타', 6);

alter table public.training_categories enable row level security;

create policy "training_categories_select_authenticated"
  on public.training_categories for select to authenticated
  using (true);

create policy "training_categories_write_staff"
  on public.training_categories for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── 훈련 일정 ─────────

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  location text not null,
  title text not null,
  category_id uuid not null references public.training_categories (id) on delete restrict,
  cancelled_at timestamptz,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.training_sessions.title is '기본 타이틀 (예: 400m 인터벌). 정회원에게 공개';
comment on column public.training_sessions.cancelled_at is 'null = 정상, 값 = 취소됨. 지우면 복구';

create index training_sessions_starts_at_idx on public.training_sessions (starts_at);

create trigger training_sessions_set_updated_at
  before update on public.training_sessions
  for each row execute function public.set_updated_at();

-- ───────── 출석 (QR 체크인 결과) ─────────

create table public.attendances (
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

create index attendances_member_id_idx on public.attendances (member_id);

-- RLS 안에서 쓰는 헬퍼 (attendances RLS를 거치지 않도록 security definer)
create function public.has_attended(p_session_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.attendances
    where session_id = p_session_id and member_id = auth.uid()
  );
$$;

alter table public.training_sessions enable row level security;

create policy "training_sessions_select_member"
  on public.training_sessions for select to authenticated
  using (public.is_staff() or public.is_active_member() or public.has_attended(id));

create policy "training_sessions_write_staff"
  on public.training_sessions for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- 준회원도 볼 수 있는 최소 정보. 뷰 소유자 권한으로 읽어서 training_sessions RLS를 우회한다
create view public.session_slots
with (security_invoker = false) as
  select
    id,
    starts_at,
    cancelled_at is not null as cancelled,
    case when starts_at < now() then location end as location
  from public.training_sessions;

comment on view public.session_slots is '모든 멤버용 훈련 목록: 날짜·시간·취소 여부, 지난 훈련만 장소';

revoke all on public.session_slots from anon;
grant select on public.session_slots to authenticated;

alter table public.attendances enable row level security;

create policy "attendances_select_own_or_staff"
  on public.attendances for select to authenticated
  using (member_id = auth.uid() or public.is_staff());

-- 멤버는 check_in()으로만 생성. 운영진은 직접 수정 가능(누락 보정 등)
create policy "attendances_write_staff"
  on public.attendances for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── 추가 내용 · 그룹별 값 (체크인 후 공개) ─────────

create table public.session_details (
  session_id uuid primary key references public.training_sessions (id) on delete cascade,
  details text not null
);

comment on table public.session_details is '추가 내용 (예: 10set / 회복 200m). 체크인한 사람에게만 공개';

alter table public.session_details enable row level security;

create policy "session_details_select_attended_or_staff"
  on public.session_details for select to authenticated
  using (public.is_staff() or public.has_attended(session_id));

create policy "session_details_write_staff"
  on public.session_details for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create table public.session_group_values (
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade,
  value text not null,
  primary key (session_id, group_id)
);

comment on table public.session_group_values is '그룹별 값 (예: 95초, 5''00"). 행이 없으면 그룹별 값 없는 훈련';

alter table public.session_group_values enable row level security;

create policy "session_group_values_select_own_group_or_staff"
  on public.session_group_values for select to authenticated
  using (
    public.is_staff()
    or (group_id = public.my_group_id() and public.has_attended(session_id))
  );

create policy "session_group_values_write_staff"
  on public.session_group_values for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── QR 체크인 토큰 ─────────

create table public.session_checkin_tokens (
  session_id uuid primary key references public.training_sessions (id) on delete cascade,
  token text not null default gen_random_uuid()::text,
  created_at timestamptz not null default now()
);

alter table public.session_checkin_tokens enable row level security;

create policy "session_checkin_tokens_select_staff"
  on public.session_checkin_tokens for select to authenticated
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

-- QR 체크인: 토큰 + 정회원 + 시작 ±1시간 + 취소 안 됨 → 출석 기록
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
  if v_session.id is null then
    raise exception '존재하지 않는 훈련입니다';
  end if;

  select token into v_token from public.session_checkin_tokens where session_id = p_session_id;
  if v_token is null or v_token <> p_token then
    raise exception '체크인 코드가 올바르지 않습니다';
  end if;

  if not (public.is_active_member() or public.is_staff()) then
    raise exception '정회원만 체크인할 수 있습니다';
  end if;

  if v_session.cancelled_at is not null then
    raise exception '취소된 훈련입니다';
  end if;

  if now() < v_session.starts_at - interval '1 hour'
     or now() > v_session.starts_at + interval '1 hour' then
    raise exception '체크인 가능한 시간이 아닙니다 (시작 1시간 전 ~ 1시간 후)';
  end if;

  insert into public.attendances (session_id, member_id)
  values (p_session_id, auth.uid())
  on conflict (session_id, member_id) do update set checked_in_at = attendances.checked_in_at
  returning * into v_row;

  return v_row;
end;
$$;

revoke all on function public.check_in(uuid, text) from public, anon;
grant execute on function public.check_in(uuid, text) to authenticated;

-- ───────── 참석 (RSVP) ─────────
-- 행이 있으면 참석. 참석 취소 = 행 삭제

create table public.rsvps (
  session_id uuid not null references public.training_sessions (id) on delete cascade,
  member_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, member_id)
);

create index rsvps_member_id_idx on public.rsvps (member_id);

-- 시작 전이고 취소되지 않은 훈련만
create function public.is_rsvp_open(p_session_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.training_sessions
    where id = p_session_id and cancelled_at is null and starts_at > now()
  );
$$;

alter table public.rsvps enable row level security;

create policy "rsvps_select_active_or_staff"
  on public.rsvps for select to authenticated
  using (public.is_active_member() or public.is_staff());

create policy "rsvps_insert_own_active"
  on public.rsvps for insert to authenticated
  with check (
    member_id = auth.uid()
    and public.is_active_member()
    and public.is_rsvp_open(session_id)
  );

create policy "rsvps_delete_own"
  on public.rsvps for delete to authenticated
  using (member_id = auth.uid() and public.is_rsvp_open(session_id));

create policy "rsvps_all_staff"
  on public.rsvps for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());
