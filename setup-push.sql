-- Izvedi samo v Supabase SQL Editorju, ne objavljaj na GitHubu.
-- Zamenjaj REPLACE_TOKEN_SHA256 z izpisanim TOKEN_SHA256 (64 šestnajstiških znakov).
-- Zamenjaj REPLACE_TRIP_ID z ID-jem svoje skupine iz public.trips.
begin;

alter table public.events
  add column if not exists event_timezone text;

-- Ne omejuj drugih že obstoječih dogodkov; prazna vrednost pomeni neznan pas.
alter table public.events
  drop constraint if exists events_timezone_allowed;
alter table public.events
  add constraint events_timezone_allowed
  check (event_timezone is null or event_timezone in
    ('Europe/Ljubljana','Europe/Helsinki','Asia/Tokyo'));

-- Dostop je samo za namenski skrivni žeton + eno določeno potovalno skupino.
-- Ne potrebuje service_role ključa v GitHub Actions.
create or replace function public.japan_push_digest(p_token text)
returns table (endpoint text, subscription jsonb, events jsonb)
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_trip constant uuid := '8318c733-43a5-433d-a158-658669432800'::uuid;
  expected_hash constant text := '2f55029f33e4c04a53017afe82d2dff80e9f5ac8f37717bf612283b91c3027ed';
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$'
     or expected_hash !~ '^[0-9a-f]{64}$'
     or encode(sha256(convert_to(p_token,'UTF8')), 'hex') <> expected_hash then
    raise exception 'Neveljaven posiljatelj' using errcode = '42501';
  end if;
  return query
    select s.endpoint, s.subscription,
      coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', e.name,
          'event_date', e.event_date,
          'event_time', e.event_time,
          'event_timezone', e.event_timezone
        ) order by e.event_date, e.event_time nulls last)
        from public.events e
        where e.trip_id = allowed_trip
      ), '[]'::jsonb)
    from public.push_subscriptions s
    join public.trip_members m on m.trip_id = s.trip_id and m.user_id = s.user_id
    where s.trip_id = allowed_trip;
end;
$$;

revoke all on function public.japan_push_digest(text) from public, anon, authenticated;
grant execute on function public.japan_push_digest(text) to anon;

commit;
