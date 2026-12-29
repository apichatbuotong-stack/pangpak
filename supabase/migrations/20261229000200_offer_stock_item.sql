-- The storefront and place_stock_order use kind='vegetable' for sellable stock.
-- Keep the ingredient ID and unit so existing recipes and purchase history still work.
create or replace function public.offer_stock_item(
  p_item_id text, p_expected jsonb, p_quantity numeric, p_cost numeric,
  p_price numeric, p_category text
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  title text;
  outside boolean;
begin
  if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  if p_quantity is null or p_quantity not between 0.001 and 10000000 or p_quantity<>round(p_quantity,3)
    or p_cost is null or p_cost not between 0 and 10000000 or p_cost<>round(p_cost,2)
    or p_price is null or p_price not between 0.01 and 10000000 or p_price<>round(p_price,2)
    or p_category is null or p_category not in ('G','S','L','P','D','O') then
    raise exception 'ตรวจจำนวน ราคาต่อหน่วย และหมวดสินค้าอีกครั้ง';
  end if;
  -- Lock both linked IDs in the same order when two devices reopen a pair.
  perform 1 from public.stock_items s where s.updated_by=auth.uid()
    and (s.id=p_item_id or s.id=p_expected->>'replacesArchived' or s.data->>'replacesArchived'=p_item_id)
    order by s.id for update;
  select data into item from public.stock_items where id=p_item_id and updated_by=auth.uid() for update;
  if not found or item is distinct from p_expected then
    raise exception 'ข้อมูลสินค้าเปลี่ยน กรุณาปิดตารางแล้วเปิดใหม่';
  end if;
  outside := coalesce(item->>'src'='external',false) or coalesce((item->>'externalOnly')::boolean,false);
  if not outside and not coalesce((item->>'archived')::boolean,false) then
    raise exception 'สินค้านี้อยู่ในร้านแล้ว';
  end if;
  title := btrim(regexp_replace(item->>'n', ' *[(]ร้านอื่น[)] *$', ''));
  if coalesce(title,'')='' or coalesce(item->>'u','')='' then raise exception 'ชื่อหรือหน่วยไม่ครบ'; end if;
  if exists(select 1 from public.stock_items s where s.updated_by=auth.uid() and s.id<>p_item_id
    and not coalesce((s.data->>'archived')::boolean,false)
    and coalesce(s.data->>'src','')<>'external' and not coalesce((s.data->>'externalOnly')::boolean,false)
    and s.data->>'u'=item->>'u'
    and (btrim(s.data->>'n')=title or ((s.id=item->>'replacesArchived' or s.data->>'replacesArchived'=p_item_id)
      and (s.data->>'ok'='1' or (s.data->>'s')::numeric>0)))) then
    raise exception 'มีสินค้าหน่วยเดียวกันในร้านแล้ว กรุณาตรวจรายการเดิม';
  end if;
  perform public.adjust_stock_quantity(p_item_id,p_quantity,'เปิดขายจากตารางตรวจนับ');
  update public.stock_items set kind='vegetable',updated_at=now(),
    data=(data-'pricePending') || jsonb_build_object(
      'n',title,'ok',1,'archived',false,'externalOnly',false,
      'src',case when item->>'src'='home' then 'home' else 'market' end,
      'c',p_category,'p',p_price,'bp',p_cost,'clr',0)
    where id=p_item_id and updated_by=auth.uid();
  if not found then raise exception 'ไม่สามารถบันทึกสินค้าได้'; end if;
  return p_item_id;
end $$;
revoke all on function public.offer_stock_item(text,jsonb,numeric,numeric,numeric,text) from public,anon;
grant execute on function public.offer_stock_item(text,jsonb,numeric,numeric,numeric,text) to authenticated;
