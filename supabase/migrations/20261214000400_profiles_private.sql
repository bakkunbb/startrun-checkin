-- 프로필(실명·최고 기록·역할)은 본인과 운영진만 읽는다.
-- 가입만 하면 전 회원 정보를 읽을 수 있었다. 참석 명단의 이름은 rsvp_people 뷰로 본다.
-- 주의: rsvp_people을 쓰는 코드를 배포하기 직전에 적용한다. 이전 코드는 명단 이름이 비어 보인다.
drop policy "profiles_select_authenticated" on public.profiles;

create policy "profiles_select_own_or_staff"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
