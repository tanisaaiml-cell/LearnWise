begin;
create table public.learnwise_plans (
 owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 data jsonb not null check (jsonb_typeof(data)='object' and octet_length(data::text)<=600000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
alter table public.learnwise_plans enable row level security;
revoke all on public.learnwise_plans from public,anon,authenticated;
grant select,insert(data),update(data,revision,updated_at) on public.learnwise_plans to authenticated;
create policy own_read on public.learnwise_plans for select to authenticated using ((select auth.uid())=owner_id);
create policy own_insert on public.learnwise_plans for insert to authenticated with check ((select auth.uid())=owner_id);
create policy own_update on public.learnwise_plans for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
create table public.learnwise_calls (
 owner_id uuid references auth.users(id) on delete cascade,
 call_day date not null, used int not null, primary key(owner_id,call_day)
);
alter table public.learnwise_calls enable row level security;
revoke all on public.learnwise_calls from public,anon,authenticated;
create function public.learnwise_take_call() returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then return false; end if;
 insert into public.learnwise_calls as c values(auth.uid(),(now() at time zone 'UTC')::date,1)
 on conflict(owner_id,call_day) do update set used=c.used+1 where c.used<20;
 return found;
end;
$$;
revoke all on function public.learnwise_take_call() from public,anon;
grant execute on function public.learnwise_take_call() to authenticated;
commit;
