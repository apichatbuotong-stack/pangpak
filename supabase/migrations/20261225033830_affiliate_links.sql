-- Capture the single existing shop owner once. New signups cannot grant themselves access.
create table public.affiliate_managers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.affiliate_managers enable row level security;
revoke all on public.affiliate_managers from public, anon, authenticated;
grant select on public.affiliate_managers to authenticated;
create policy manager_self on public.affiliate_managers for select to authenticated
  using (user_id = (select auth.uid()));
do $$
begin
  if (select count(distinct updated_by) from public.stock_items) <> 1 then
    raise exception 'Select an affiliate manager explicitly';
  end if;
  insert into public.affiliate_managers select distinct updated_by from public.stock_items where updated_by is not null;
end $$;

create table public.affiliate_links (
 id uuid primary key default gen_random_uuid(),
 store text not null check(store in ('s711','bigc','makro')),
 category text not null check(category in ('sauce','pack','tool','dry','other')),
 title text not null check(char_length(btrim(title)) between 1 and 120),
 price numeric(10,2) check(price > 0 and price < 100000000),
 url text not null unique check(char_length(url) <= 4096 and url ~ '^https://[A-Za-z0-9.-]+[.][A-Za-z]{2,}([/?#]|$)' and url !~ '[[:space:][:cntrl:]]'),
 featured boolean not null default false,
 active boolean not null default false,
 created_at timestamptz not null default now()
);
alter table public.affiliate_links enable row level security;
revoke all on public.affiliate_links from public, anon, authenticated;
grant select on public.affiliate_links to anon, authenticated;
grant insert(store,category,title,price,url,featured,active), update(store,category,title,price,url,featured,active)
  on public.affiliate_links to authenticated;
create policy published_links on public.affiliate_links for select to anon, authenticated using(active);
create policy manage_links on public.affiliate_links for all to authenticated
 using (exists(select 1 from public.affiliate_managers))
 with check (exists(select 1 from public.affiliate_managers));

-- Aggregate totals only. Do not store customer identity, location or browsing history.
create table public.affiliate_clicks (
 link_id uuid primary key references public.affiliate_links(id) on delete cascade,
 clicks bigint not null default 0,
 last_clicked_at timestamptz not null default now()
);
alter table public.affiliate_clicks enable row level security;
revoke all on public.affiliate_clicks from public, anon, authenticated;
grant select on public.affiliate_clicks to authenticated;
create policy manager_stats on public.affiliate_clicks for select to authenticated
 using (exists(select 1 from public.affiliate_managers));
create function public.record_affiliate_click(p_link_id uuid)
returns void language sql security definer set search_path = '' as $$
 insert into public.affiliate_clicks as totals (link_id, clicks)
 select id,1 from public.affiliate_links where id=p_link_id and active
 on conflict(link_id) do update set clicks=totals.clicks+1,last_clicked_at=now();
$$;
revoke all on function public.record_affiliate_click(uuid) from public,anon,authenticated;
grant execute on function public.record_affiliate_click(uuid) to anon,authenticated;
notify pgrst,'reload schema';
