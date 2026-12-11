-- 멤버 · 그룹 · 분기 회비
-- 정회원 여부는 저장하지 않고 "이번 분기에 승인된 회비가 있는가"로 계산한다 (is_active_member).

-- ───────── 공통 헬퍼 ─────────

create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 분기 문자열: '2026-Q4'. 분기 경계는 한국 시간 기준 달력 분기(1~3 / 4~6 / 7~9 / 10~12월)
create function public.quarter_of(p_at timestamptz)
returns text
language sql
immutable
as $$
  select to_char(p_at at time zone 'Asia/Seoul', 'YYYY-"Q"Q');
$$;

create function public.current_quarter()
returns text
language sql
stable
as $$
  select public.quarter_of(now());
$$;

-- '2026-Q4' → 2026-10-01
create function public.quarter_start(p_quarter text)
returns date
language sql
immutable
as $$
  select make_date(
    split_part(p_quarter, '-Q', 1)::int,
    (split_part(p_quarter, '-Q', 2)::int - 1) * 3 + 1,
    1
  );
$$;

-- ───────── 그룹 ─────────

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  max_10k_s integer check (max_10k_s > 0),
  sort_order integer not null,
  created_at timestamptz not null default now()
);

comment on column public.groups.max_10k_s is '10km 기록이 이 값(초) 미만이면 이 그룹. null = 상한 없음(마지막 그룹)';

insert into public.groups (name, max_10k_s, sort_order) values
  ('A',  40 * 60, 1),
  ('B1', 45 * 60, 2),
  ('B2', 50 * 60, 3),
  ('C1', 55 * 60, 4),
  ('C2', 60 * 60, 5),
  ('D',  65 * 60, 6),
  ('E',  70 * 60, 7),
  ('F',  null,    8);

-- 10km 기록(초)으로 그룹 고르기. 기록이 없으면 null
create function public.group_for_10k(p_10k_s integer)
returns uuid
language sql
stable
set search_path = public
as $$
  select coalesce(
    (select id from public.groups
      where max_10k_s is not null and p_10k_s < max_10k_s
      order by sort_order limit 1),
    (select id from public.groups
      where max_10k_s is null
      order by sort_order limit 1)
  )
  where p_10k_s is not null;
$$;

-- ───────── 프로필 ─────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  role text not null default 'member' check (role in ('member', 'staff')),
  group_id uuid references public.groups (id) on delete set null,
  pb_10k_s integer check (pb_10k_s > 0),
  pb_half_s integer check (pb_half_s > 0),
  pb_full_s integer check (pb_full_s > 0),
  created_at timestamptz not null default now()
);

comment on column public.profiles.name is '실명';
comment on column public.profiles.role is 'member(일반) / staff(운영진·코치)';
comment on column public.profiles.group_id is '페이스 그룹. 가입 시 10km 기록으로 자동 배정, 이후 운영진만 변경';

create function public.is_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'staff');
$$;

create function public.my_group_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select group_id from public.profiles where id = auth.uid();
$$;

-- 가입 정보(raw_user_meta_data)의 숫자를 안전하게 정수로
create function public.meta_int(p_meta jsonb, p_key text)
returns integer
language sql
immutable
as $$
  select case when (p_meta ->> p_key) ~ '^[0-9]{1,6}$' then (p_meta ->> p_key)::int end;
$$;

-- 새 계정 → 프로필 생성 + 10km 기록으로 그룹 자동 배정
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_10k integer := nullif(public.meta_int(v_meta, 'pb_10k_s'), 0);
begin
  insert into public.profiles (id, name, group_id, pb_10k_s, pb_half_s, pb_full_s)
  values (
    new.id,
    coalesce(nullif(trim(v_meta ->> 'name'), ''), split_part(new.email, '@', 1)),
    public.group_for_10k(v_10k),
    v_10k,
    nullif(public.meta_int(v_meta, 'pb_half_s'), 0),
    nullif(public.meta_int(v_meta, 'pb_full_s'), 0)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- role·group_id는 운영진만 변경. 단, 운영진이 한 명도 없을 때는 최초 운영진 지정을 허용(부트스트랩)
create function public.protect_profile_fields()
returns trigger
language plpgsql
as $$
begin
  if (new.role is distinct from old.role or new.group_id is distinct from old.group_id)
     and not public.is_staff()
     and exists (select 1 from public.profiles where role = 'staff') then
    raise exception '역할과 그룹은 운영진만 변경할 수 있습니다';
  end if;
  return new;
end;
$$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

alter table public.profiles enable row level security;

create policy "profiles_select_authenticated"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles_update_own_or_staff"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_staff())
  with check (id = auth.uid() or public.is_staff());

alter table public.groups enable row level security;

create policy "groups_select_authenticated"
  on public.groups for select to authenticated
  using (true);

create policy "groups_write_staff"
  on public.groups for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- ───────── 분기 회비 ─────────
-- 멤버가 입금 후 "승인 요청"(pending) → 운영진이 승인(approved)/반려(rejected).
-- 운영진은 요청 없이 바로 승인 행을 만들 수도 있다.

create table public.dues_payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  quarter text not null check (quarter ~ '^[0-9]{4}-Q[1-4]$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  note text,
  unique (member_id, quarter)
);

create index dues_payments_quarter_status_idx on public.dues_payments (quarter, status);

-- 승인 요청 가능 기간: 분기 시작 1개월 전 ~ 분기 끝 (한국 시간 기준)
create function public.can_request_quarter(p_quarter text)
returns boolean
language sql
stable
as $$
  select (now() at time zone 'Asia/Seoul')::date
    between (public.quarter_start(p_quarter) - interval '1 month')::date
        and (public.quarter_start(p_quarter) + interval '3 months' - interval '1 day')::date;
$$;

-- 처리자·처리 시각은 서버가 채운다
create function public.stamp_dues_review()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'pending' then
    new.reviewed_by := null;
    new.reviewed_at := null;
    if tg_op = 'UPDATE' and old.status is distinct from 'pending' then
      new.requested_at := now();
    end if;
  elsif tg_op = 'INSERT' or new.status is distinct from old.status then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  end if;
  return new;
end;
$$;

create trigger stamp_dues_review
  before insert or update on public.dues_payments
  for each row execute function public.stamp_dues_review();

-- 이번 분기에 승인된 회비가 있으면 정회원
create function public.is_active_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.dues_payments
    where member_id = auth.uid()
      and quarter = public.current_quarter()
      and status = 'approved'
  );
$$;

alter table public.dues_payments enable row level security;

create policy "dues_select_own_or_staff"
  on public.dues_payments for select to authenticated
  using (member_id = auth.uid() or public.is_staff());

create policy "dues_insert_own_request"
  on public.dues_payments for insert to authenticated
  with check (
    member_id = auth.uid()
    and status = 'pending'
    and public.can_request_quarter(quarter)
  );

-- 반려된 요청을 본인이 다시 요청(pending)으로 되돌리기
create policy "dues_update_own_rerequest"
  on public.dues_payments for update to authenticated
  using (member_id = auth.uid() and status = 'rejected')
  with check (member_id = auth.uid() and status = 'pending' and public.can_request_quarter(quarter));

-- 승인 전 요청 취소
create policy "dues_delete_own_pending"
  on public.dues_payments for delete to authenticated
  using (member_id = auth.uid() and status = 'pending');

create policy "dues_all_staff"
  on public.dues_payments for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());
