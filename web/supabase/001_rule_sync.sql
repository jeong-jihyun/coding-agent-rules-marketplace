-- Rule Keeper(PRJ-0252): 로그인한 사람의 저장. 공용 DB(noshow-zero)를 함께 쓰므로 이름은 모두 rule_로 시작한다.
-- 화면은 읽기만 직접 하고, 쓰기는 아래 함수로만 한다. 동의한 사람의 자료만 받고 한 사람이 쓸 수 있는 양을 막는다.
create table public.rule_consents (
  owner uuid primary key references auth.users(id) on delete cascade,
  version text not null check (char_length(version) <= 20),
  agreed_at timestamptz not null default now()
);
create table public.rule_data (
  owner uuid not null references auth.users(id) on delete cascade,
  key text not null check (key ~ '^(set|r:[0-9A-Za-z_-]{8,64})$'),
  data jsonb,
  rev integer not null default 1,
  bytes integer not null default 0 check (bytes <= 1000000),
  updated_at timestamptz not null default now(),
  primary key (owner, key)
);
comment on table public.rule_data is 'Rule Keeper(PRJ-0252) 로그인한 사람의 규칙(r:)과 설정(set). data가 비면 지운 것. 비밀 값이 있는 글은 화면이 올리지 않는다';
alter table public.rule_consents enable row level security;
alter table public.rule_data enable row level security;
revoke all on public.rule_consents, public.rule_data from anon, authenticated;
grant select on public.rule_consents, public.rule_data to authenticated;
create policy rule_consents_select on public.rule_consents for select to authenticated using (owner = (select auth.uid()));
create policy rule_data_select on public.rule_data for select to authenticated using (owner = (select auth.uid()));

create function public.rule_agree(p_version text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'RULE_LOGIN' using errcode = '42501'; end if;
  insert into public.rule_consents (owner, version) values (auth.uid(), p_version) on conflict (owner) do update set version = excluded.version;
end $$;

-- p_items: [{key, data(null이면 지움), rev(내가 본 번호, 처음이면 0)}]. 다른 기기가 먼저 고쳤으면 덮어쓰지 않고 rev를 null로 준다
create function public.rule_put(p_items jsonb) returns table (key text, rev integer) language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); it jsonb; k text; d jsonb; r integer; n integer; used bigint;
begin
  if u is null or not exists (select 1 from public.rule_consents c where c.owner = u) then raise exception 'RULE_CONSENT' using errcode = '42501'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then raise exception 'RULE_ITEMS' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('rule:' || u::text, 0));
  for it in select value from jsonb_array_elements(p_items) loop
    k := it->>'key'; d := nullif(it->'data', 'null'::jsonb); r := null;
    if coalesce((it->>'rev')::integer, 0) = 0 then
      insert into public.rule_data as t (owner, key, data, bytes) values (u, k, d, coalesce(octet_length(d::text), 0)) on conflict on constraint rule_data_pkey do nothing returning t.rev into r;
    else
      update public.rule_data t set data = d, bytes = coalesce(octet_length(d::text), 0), rev = t.rev + 1, updated_at = now() where t.owner = u and t.key = k and t.rev = (it->>'rev')::integer returning t.rev into r;
    end if;
    key := k; rev := r; return next;
  end loop;
  select count(*), coalesce(sum(t.bytes), 0) into n, used from public.rule_data t where t.owner = u;
  if n > 1000 or used > 10000000 then raise exception 'RULE_FULL' using errcode = 'P0001'; end if;
end $$;

-- 서버에 저장한 자료와 동의를 모두 지운다. 로그인 계정은 다른 앱과 함께 써서 남긴다
create function public.rule_erase() returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.rule_data where owner = auth.uid(); delete from public.rule_consents where owner = auth.uid();
end $$;
revoke all on function public.rule_agree(text), public.rule_put(jsonb), public.rule_erase() from public, anon;
grant execute on function public.rule_agree(text), public.rule_put(jsonb), public.rule_erase() to authenticated;
