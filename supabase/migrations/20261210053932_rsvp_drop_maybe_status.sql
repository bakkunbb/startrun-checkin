-- RSVP 상태에서 'maybe' 제거: going / not_going 둘 중 하나로만

update public.rsvps set status = 'not_going' where status = 'maybe';

alter table public.rsvps drop constraint rsvps_status_check;
alter table public.rsvps add constraint rsvps_status_check
  check (status in ('going', 'not_going'));
