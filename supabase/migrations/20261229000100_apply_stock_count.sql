-- Only the signed-in stock owner may reconcile a reviewed count.
create or replace function public.apply_stock_count(p_counts jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare
  entry record;
  item jsonb;
  changed integer := 0;
begin
  if auth.uid() is null then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  if jsonb_typeof(p_counts) is distinct from 'array' or jsonb_array_length(p_counts) not between 1 and 1000 then
    raise exception 'รายการตรวจนับไม่ถูกต้อง';
  end if;
  if (select count(distinct value->>'id') from jsonb_array_elements(p_counts)) <> jsonb_array_length(p_counts) then
    raise exception 'มีรหัสซ้ำหรือไม่ครบ';
  end if;
  for entry in select * from jsonb_to_recordset(p_counts)
    as x(id text, expected numeric, actual numeric, unit text, name text) order by id
  loop
    select s.data into item from public.stock_items s
    where s.id=entry.id and s.updated_by=auth.uid() for update;
    if not found or coalesce((item->>'archived')::boolean,false)
       or coalesce((item->>'externalOnly')::boolean,false) or item->>'src'='external'
       or item->>'u' is distinct from entry.unit or item->>'n' is distinct from entry.name
       or (item->>'s')::numeric is distinct from entry.expected then
      raise exception 'ข้อมูลเปลี่ยน กรุณาโหลดใหม่และตรวจนับอีกครั้ง';
    end if;
    if entry.actual is null or entry.actual not between 0 and 10000000 or entry.actual<>round(entry.actual,3) then
      raise exception 'จำนวนไม่ถูกต้อง';
    end if;
    if entry.actual <> entry.expected then
      perform public.adjust_stock_quantity(entry.id, entry.actual, 'ตรวจนับสต๊อกจริง');
      changed := changed+1;
    end if;
  end loop;
  return changed;
end $$;
revoke all on function public.apply_stock_count(jsonb) from public, anon;
grant execute on function public.apply_stock_count(jsonb) to authenticated;
