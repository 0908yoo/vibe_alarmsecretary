-- UUID 확장
create extension if not exists "uuid-ossp";

-- shops
create table shops (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  name text not null,
  shop_type text not null default 'nail',
  owner_name text,
  default_tone text not null default '친절하고 자연스럽게',
  default_revisit_days integer not null default 28,
  signature text,
  banned_words text[] default '{}',
  created_at timestamptz default now()
);

-- capture_uploads
create table capture_uploads (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  image_url text,
  source_type text default 'etc',
  status text not null default 'uploaded',
  delete_after timestamptz default (now() + interval '24 hours'),
  created_at timestamptz default now(),
  deleted_at timestamptz
);

-- extraction_items
create table extraction_items (
  id uuid primary key default uuid_generate_v4(),
  capture_upload_id uuid references capture_uploads not null,
  extracted_json jsonb default '{}',
  confidence_json jsonb default '{}',
  needs_review boolean default true,
  confirmed boolean default false,
  created_at timestamptz default now()
);

-- customers
create table customers (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  name text not null,
  phone_masked text,
  tags text[] default '{}',
  consent_status text default 'unknown',
  memo text,
  created_at timestamptz default now(),
  deleted_at timestamptz
);

-- appointments
create table appointments (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  customer_id uuid references customers not null,
  service_name text not null,
  appointment_at timestamptz not null,
  visit_completed boolean default false,
  source_type text default 'manual',
  memo text,
  created_at timestamptz default now()
);

-- contact_tasks
create table contact_tasks (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  customer_id uuid references customers not null,
  appointment_id uuid references appointments,
  task_type text not null,
  due_date date not null,
  status text default 'pending',
  priority_score integer default 50,
  created_at timestamptz default now(),
  completed_at timestamptz
);

-- generated_messages
create table generated_messages (
  id uuid primary key default uuid_generate_v4(),
  contact_task_id uuid references contact_tasks not null,
  customer_id uuid references customers not null,
  message_type text,
  message_text text,
  is_marketing_risk boolean default false,
  risk_notice text,
  tone text,
  created_at timestamptz default now()
);

-- send_logs
create table send_logs (
  id uuid primary key default uuid_generate_v4(),
  generated_message_id uuid references generated_messages not null,
  send_method text,
  status text,
  created_at timestamptz default now()
);

-- reviews
create table reviews (
  id uuid primary key default uuid_generate_v4(),
  shop_id uuid references shops not null,
  customer_id uuid references customers,
  source text,
  review_text text not null,
  rating integer,
  sentiment text,
  risk_level text,
  created_at timestamptz default now()
);

-- review_replies
create table review_replies (
  id uuid primary key default uuid_generate_v4(),
  review_id uuid references reviews not null,
  reply_text text,
  status text default 'draft',
  created_at timestamptz default now()
);

-- RLS 활성화
alter table shops enable row level security;
alter table capture_uploads enable row level security;
alter table extraction_items enable row level security;
alter table customers enable row level security;
alter table appointments enable row level security;
alter table contact_tasks enable row level security;
alter table generated_messages enable row level security;
alter table send_logs enable row level security;
alter table reviews enable row level security;
alter table review_replies enable row level security;

-- RLS 정책: shops
create policy "shops_owner" on shops
  for all using (user_id = auth.uid());

-- RLS helper function
create or replace function get_user_shop_ids()
returns setof uuid language sql security definer as $$
  select id from shops where user_id = auth.uid();
$$;

create policy "capture_uploads_owner" on capture_uploads
  for all using (shop_id in (select get_user_shop_ids()));

create policy "extraction_items_owner" on extraction_items
  for all using (
    capture_upload_id in (
      select id from capture_uploads where shop_id in (select get_user_shop_ids())
    )
  );

create policy "customers_owner" on customers
  for all using (shop_id in (select get_user_shop_ids()));

create policy "appointments_owner" on appointments
  for all using (shop_id in (select get_user_shop_ids()));

create policy "contact_tasks_owner" on contact_tasks
  for all using (shop_id in (select get_user_shop_ids()));

create policy "generated_messages_owner" on generated_messages
  for all using (
    customer_id in (
      select id from customers where shop_id in (select get_user_shop_ids())
    )
  );

create policy "send_logs_owner" on send_logs
  for all using (
    generated_message_id in (
      select id from generated_messages
      where customer_id in (
        select id from customers where shop_id in (select get_user_shop_ids())
      )
    )
  );

create policy "reviews_owner" on reviews
  for all using (shop_id in (select get_user_shop_ids()));

create policy "review_replies_owner" on review_replies
  for all using (
    review_id in (
      select id from reviews where shop_id in (select get_user_shop_ids())
    )
  );

-- Supabase Storage: captures 버킷 정책
-- 아래 SQL은 Supabase 대시보드 > Storage > captures 버킷 생성 후 SQL Editor에서 실행
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'captures',
  'captures',
  false,
  5242880,  -- 5MB
  array['image/jpeg','image/png','image/webp','image/heic','image/heif']
)
on conflict (id) do nothing;

create policy "captures_owner_insert" on storage.objects
  for insert with check (
    bucket_id = 'captures'
    and (storage.foldername(name))[1] in (
      select id::text from shops where user_id = auth.uid()
    )
  );

create policy "captures_owner_select" on storage.objects
  for select using (
    bucket_id = 'captures'
    and (storage.foldername(name))[1] in (
      select id::text from shops where user_id = auth.uid()
    )
  );

create policy "captures_owner_delete" on storage.objects
  for delete using (
    bucket_id = 'captures'
    and (storage.foldername(name))[1] in (
      select id::text from shops where user_id = auth.uid()
    )
  );
