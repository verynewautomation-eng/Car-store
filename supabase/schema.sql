create table public.parts (
  code text primary key check (code ~ '^KH-[0-9]{3,}$'),
  name text not null, also text not null default '', category text not null,
  models text[] not null default '{}' check (models <@ array['old','faster','dmax1','dmax2','new']),
  "desc" text not null default '', price integer check (price > 0),
  available boolean not null default true, image text not null
);
create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.parts enable row level security;
alter table public.admins enable row level security;
create policy read_parts on public.parts for select using (true);
create policy see_self on public.admins for select to authenticated using (user_id = (select auth.uid()));
create policy add_parts on public.parts for insert to authenticated
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy edit_parts on public.parts for update to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
revoke all on public.parts, public.admins from anon, authenticated;
grant select on public.parts to anon, authenticated;
grant insert, update on public.parts to authenticated;
grant select on public.admins to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('parts', 'parts', true, 2097152, array['image/webp','image/jpeg']);
create policy upload_photos on storage.objects for insert to authenticated
  with check (bucket_id = 'parts' and exists (select 1 from public.admins where user_id = (select auth.uid())));
insert into public.parts select * from jsonb_populate_recordset(null::public.parts, $j$[{"code": "KH-201", "name": "باب قدام أحمر 3.0", "also": "ضلفة قدام", "category": "أبواب", "models": ["dmax1"], "desc": "باب قدام بصاجه وكاوتشه، عليه علامة 3.0 iTEQ. الزجاج والمقبض يتأكدوا على التليفون.", "price": null, "available": true, "image": "images/door-red.webp"}, {"code": "KH-202", "name": "زوج أبواب قدام أحمر", "also": "طقم بابين", "category": "أبواب", "models": [], "desc": "بابين قدام نفس اللون، يمين وشمال.", "price": null, "available": true, "image": "images/doors-red.webp"}, {"code": "KH-203", "name": "باب أخضر غامق", "also": "ضلفة", "category": "أبواب", "models": [], "desc": "باب صاج مستورد لونه أخضر غامق.", "price": null, "available": true, "image": "images/door-green.webp"}, {"code": "KH-204", "name": "زوج أبواب لون غامق", "also": "طقم بابين", "category": "أبواب", "models": [], "desc": "بابين قدام لون غامق على بعض.", "price": null, "available": true, "image": "images/doors-dark.webp"}, {"code": "KH-205", "name": "زوج أبواب فضي", "also": "طقم بابين", "category": "أبواب", "models": [], "desc": "بابين قدام فضي.", "price": null, "available": true, "image": "images/doors-silver.webp"}, {"code": "KH-206", "name": "أبواب فضي وأبيض", "also": "ضلف مستوردة", "category": "أبواب", "models": [], "desc": "أكتر من باب متاح، فضي وأبيض. قول اللون والناحية اللي عايزها.", "price": null, "available": true, "image": "images/doors-set.webp"}, {"code": "KH-401", "name": "تابلوه رمادي كامل", "also": "طبلون", "category": "تابلوه وصالون", "models": [], "desc": "تابلوه رمادي بفتحات الهوا والدرج، ملفوف استرتش.", "price": null, "available": true, "image": "images/dash-grey.webp"}, {"code": "KH-402", "name": "تابلوه بالعداد", "also": "طبلون بالساعات", "category": "تابلوه وصالون", "models": [], "desc": "تابلوه ومعاه العداد ومفاتيح التكييف.", "price": null, "available": true, "image": "images/dash-cluster.webp"}, {"code": "KH-403", "name": "كرسي قدام", "also": "كرسي السواق", "category": "تابلوه وصالون", "models": [], "desc": "كرسي قدام بمسند راس ومسند دراع.", "price": null, "available": true, "image": "images/seat.webp"}, {"code": "KH-101", "name": "صدر كامل بالسربنتينة", "also": "وش العربية، شاسيه الردياتير", "category": "صدر وتبريد", "models": [], "desc": "الصدر الأمامي ومعاه سربنتينة التكييف وفلتر الفريون. بيركب قدام الردياتير.", "price": null, "available": true, "image": "images/front-1.webp"}, {"code": "KH-102", "name": "صدر بالسربنتينة والمواسير", "also": "وش أمامي", "category": "صدر وتبريد", "models": [], "desc": "صدر أمامي بالسربنتينة ومواسير التكييف متعلقة عليه.", "price": null, "available": true, "image": "images/front-2.webp"}, {"code": "KH-103", "name": "ريشة مروحة الموتور", "also": "مروحة التبريد", "category": "صدر وتبريد", "models": [], "desc": "ريشة المروحة اللي ورا الردياتير.", "price": null, "available": true, "image": "images/fan.webp"}, {"code": "KH-601", "name": "إكصدام خلفي", "also": "اكصدام ورّاني بدوّاسة", "category": "إكصدامات", "models": [], "desc": "إكصدامات خلفية مستعملة مستوردة، ملفوفة. قول موديلك نختار المناسب.", "price": null, "available": true, "image": "images/bumper.webp"}, {"code": "KH-501", "name": "طارة دركسيون 4 برامق", "also": "طارة، دريكسيون", "category": "دركسيون", "models": [], "desc": "طارة أصلية بغطا النص وعليها علامة ISUZU.", "price": null, "available": true, "image": "images/wheel-4.webp"}, {"code": "KH-502", "name": "طارة دركسيون 3 برامق", "also": "طارة سبورت", "category": "دركسيون", "models": [], "desc": "طارة 3 برامق بتطعيمة فضي.", "price": null, "available": true, "image": "images/wheel-3.webp"}, {"code": "KH-301", "name": "باب صندوق خلفي D-MAX", "also": "قلاب الصندوق، التيل جيت", "category": "صاج وصندوق", "models": [], "desc": "باب الصندوق الورّاني أبيض وعليه كتابة ISUZU.", "price": null, "available": true, "image": "images/tailgate.webp"}, {"code": "KH-302", "name": "أغطية بلاستيك رمادي", "also": "بطانة وتغطيات", "category": "صاج وصندوق", "models": [], "desc": "قطع تغطية بلاستيك رمادي. ابعت صورة القطعة بتاعتك نطابقها.", "price": null, "available": true, "image": "images/panels.webp"}, {"code": "KH-701", "name": "سيرفو فرامل", "also": "باكم الفرامل", "category": "فرامل", "models": [], "desc": "السيرفو اللي بيخفف دوسة الفرامل. متاح أكتر من واحد.", "price": null, "available": true, "image": "images/booster.webp"}]$j$);

-- الأقسام الفرعية وبيانات العملاء
alter table public.parts add column sub text not null default '';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-201';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-202';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-203';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-204';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-205';
update public.parts set sub='أبواب', category='الكابينة والبودي' where code='KH-206';
update public.parts set sub='طابلون كامل', category='التابلوه والعدادات' where code='KH-401';
update public.parts set sub='طابلون كامل', category='التابلوه والعدادات' where code='KH-402';
update public.parts set sub='كراسي قدام', category='الفرش والكراسي' where code='KH-403';
update public.parts set sub='الصدر الأمامي', category='الصاج' where code='KH-101';
update public.parts set sub='الصدر الأمامي', category='الصاج' where code='KH-102';
update public.parts set sub='مروحة', category='التنك والتبريد' where code='KH-103';
update public.parts set sub='إكصدامات', category='الكابينة والبودي' where code='KH-601';
update public.parts set sub='طارة', category='الدركسيون' where code='KH-501';
update public.parts set sub='طارة', category='الدركسيون' where code='KH-502';
update public.parts set sub='باب الصندوق', category='الصاج' where code='KH-301';
update public.parts set sub='بلاستيك الصالون', category='الفرش والكراسي' where code='KH-302';
update public.parts set sub='سيرفو فرامل', category='العفشة والفرامل' where code='KH-701';
update public.parts set sub='إكصدامات', category='الكابينة والبودي' where code='KH-602';
update public.parts set sub='طابلون كامل', category='التابلوه والعدادات' where code='KH-404';
update public.parts set sub='إكصدامات', category='الكابينة والبودي' where code='KH-603';
update public.parts set sub='باب الصندوق', category='الصاج' where code='KH-303';
update public.parts set sub='القطشة', category='الصاج' where code='KH-304';
update public.parts set sub='كراسي قدام', category='الفرش والكراسي' where code='KH-405';
update public.parts set sub='السقف والقوايم', category='الصاج' where code='KH-305';
update public.parts set sub='طابلون كامل', category='التابلوه والعدادات' where code='KH-406';
update public.parts set sub='عداد وشاشة', category='التابلوه والعدادات' where code='KH-407';
update public.parts set sub='طابلون كامل', category='التابلوه والعدادات' where code='KH-408';
create table public.customers (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 60),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  governorate text not null default '' check (char_length(governorate) <= 40),
  model text not null default '' check (model in ('','old','faster','dmax1','dmax2','new')),
  year int check (year between 1980 and 2030),
  cab text not null default '' check (cab in ('','single','double')),
  items text[] not null default '{}' check (cardinality(items) <= 30 and char_length(array_to_string(items,',')) <= 2000),
  consent boolean not null check (consent)
);
alter table public.customers enable row level security;
revoke all on public.customers from anon, authenticated;
grant insert (name,phone,governorate,model,year,cab,items,consent) on public.customers to anon, authenticated;
grant select, delete on public.customers to authenticated;
create policy add_customer on public.customers for insert to anon, authenticated with check (consent);
create policy admin_read_customers on public.customers for select to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy admin_delete_customers on public.customers for delete to authenticated
  using (exists (select 1 from public.admins where user_id = (select auth.uid())));
alter table public.parts add column photos text[] not null default '{}' check (cardinality(photos) <= 8);

-- الطلبات، طلبات القطع بالصورة، والمسح القابل للرجوع
alter table public.parts add column deleted boolean not null default false;
drop policy read_parts on public.parts;
create policy read_parts on public.parts for select to anon using (not deleted);
create policy read_parts_signed_in on public.parts for select to authenticated
  using (not deleted or exists (select 1 from public.admins where user_id = (select auth.uid())));
create table public.orders (
  id bigint generated always as identity primary key, created_at timestamptz not null default now(),
  kind text not null check (kind in ('order','request')),
  status text not null default 'new' check (status in ('new','contacted','done','cancelled')),
  name text not null check (char_length(name) between 2 and 60),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  governorate text not null default '' check (char_length(governorate) <= 40),
  model text not null default '' check (model in ('','old','faster','dmax1','dmax2','new')),
  year integer check (year between 1980 and 2030),
  cab text not null default '' check (cab in ('','single','double')),
  items text[] not null default '{}' check (cardinality(items) <= 30 and char_length(array_to_string(items, '')) <= 3000),
  note text not null default '' check (char_length(note) <= 500),
  photo text not null default '' check (photo = '' or photo ~ '^[0-9a-f-]{36}\.(webp|jpeg)$'),
  check (kind <> 'request' or photo <> '')
);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant insert (kind, name, phone, governorate, model, year, cab, items, note, photo) on public.orders to anon, authenticated;
grant select, delete on public.orders to authenticated;
grant update (status) on public.orders to authenticated;
create policy add_order on public.orders for insert to anon, authenticated with check (status = 'new');
create policy admin_read_orders on public.orders for select to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy admin_edit_orders on public.orders for update to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid()))) with check (exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy admin_delete_orders on public.orders for delete to authenticated using (exists (select 1 from public.admins where user_id = (select auth.uid())));
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('requests', 'requests', false, 2097152, array['image/webp','image/jpeg']);
create policy upload_request_photo on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'requests' and name ~ '^[0-9a-f-]{36}\.(webp|jpeg)$');
create policy admin_read_request_photo on storage.objects for select to authenticated using (bucket_id = 'requests' and exists (select 1 from public.admins where user_id = (select auth.uid())));
create policy admin_delete_request_photo on storage.objects for delete to authenticated using (bucket_id = 'requests' and exists (select 1 from public.admins where user_id = (select auth.uid())));
