alter table public.affiliate_links
  add column image_url text check (image_url is null or (length(image_url) <= 4096 and image_url ~ '^https://[^[:space:]]+$')),
  add column original_price numeric(10,2) check (original_price is null or (price is not null and original_price > price and original_price < 100000000)),
  drop constraint affiliate_links_category_check,
  add constraint affiliate_links_category_check check(category in ('sauce','pack','tool','dry','clean','other'));
grant insert(image_url,original_price), update(image_url,original_price) on public.affiliate_links to authenticated;

