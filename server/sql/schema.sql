-- P0 database schema for the cat home-feeding mini program.
-- Target database: PostgreSQL 14+

create table if not exists users (
  id varchar(64) primary key,
  openid varchar(128) unique,
  unionid varchar(128),
  nickname varchar(64) not null,
  phone varchar(20),
  role varchar(32) not null default 'customer',
  avatar_url text,
  intro text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists pets (
  id varchar(64) primary key,
  user_id varchar(64) not null references users(id),
  name varchar(64) not null,
  species varchar(32) not null default 'cat',
  breed varchar(64),
  age_text varchar(32),
  birthday date,
  weight_kg numeric(5,2),
  gender varchar(32),
  personality text,
  tags jsonb not null default '[]'::jsonb,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists addresses (
  id varchar(64) primary key,
  user_id varchar(64) not null references users(id),
  title varchar(64),
  contact_name varchar(64) not null,
  contact_phone varchar(20) not null,
  province varchar(64),
  city varchar(64),
  district varchar(64),
  detail text not null,
  latitude numeric(10,6),
  longitude numeric(10,6),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists sitters (
  id varchar(64) primary key,
  user_id varchar(64) references users(id),
  display_name varchar(64) not null,
  phone varchar(20),
  avatar_url text,
  bio text,
  status varchar(32) not null default 'APPROVED',
  service_radius_meters integer not null default 1000,
  longitude numeric(10,6),
  latitude numeric(10,6),
  location_name varchar(128),
  rating numeric(2,1) not null default 5.0,
  service_count integer not null default 0,
  praise_count integer not null default 0,
  tags jsonb not null default '[]'::jsonb,
  gallery_photos jsonb not null default '[]'::jsonb,
  deposit_status varchar(32) not null default 'UNPAID',
  deposit_amount_cents integer not null default 0,
  deposit_paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table if exists users
  add column if not exists intro text not null default '';

alter table if exists pets
  add column if not exists birthday date,
  add column if not exists weight_kg numeric(5,2),
  add column if not exists tags jsonb not null default '[]'::jsonb;

alter table if exists sitters
  add column if not exists phone varchar(20),
  add column if not exists gallery_photos jsonb not null default '[]'::jsonb,
  add column if not exists deposit_status varchar(32) not null default 'UNPAID',
  add column if not exists deposit_amount_cents integer not null default 0,
  add column if not exists deposit_paid_at timestamptz;

create unique index if not exists idx_sitters_user_id_unique on sitters(user_id) where user_id is not null;

create table if not exists sitter_applications (
  id varchar(64) primary key,
  user_id varchar(64) not null references users(id),
  sitter_id varchar(64) not null references sitters(id),
  real_name varchar(64) not null,
  phone varchar(20) not null,
  service_area varchar(128) not null,
  service_address text,
  latitude numeric(10,6),
  longitude numeric(10,6),
  intro text not null,
  avatar_url text,
  display_photos jsonb not null default '[]'::jsonb,
  agreement_accepted boolean not null default false,
  status varchar(32) not null default 'APPROVED',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists sitter_deposits (
  id varchar(64) primary key,
  sitter_id varchar(64) not null references sitters(id),
  user_id varchar(64) not null references users(id),
  amount_cents integer not null,
  status varchar(32) not null default 'PAID',
  paid_at timestamptz,
  refunded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sitter_deposits_sitter_id_key unique (sitter_id)
);

create table if not exists service_skus (
  id varchar(64) primary key,
  name varchar(64) not null,
  service_type varchar(64) not null,
  base_price_cents integer not null,
  status varchar(32) not null default 'ACTIVE',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  id varchar(64) primary key,
  customer_id varchar(64) not null references users(id),
  sitter_id varchar(64) references sitters(id),
  service_sku_id varchar(64) not null references service_skus(id),
  service_name varchar(64) not null,
  status_code varchar(64) not null,
  status_text varchar(64) not null,
  scheduled_start_at timestamptz,
  scheduled_end_at timestamptz,
  schedule_text varchar(128) not null,
  address_snapshot jsonb not null,
  pet_snapshot jsonb not null default '[]'::jsonb,
  notes text,
  amount_cents integer not null,
  payment_status varchar(32) not null default 'UNPAID',
  accepted_at timestamptz,
  started_at timestamptz,
  proof_uploaded_at timestamptz,
  completed_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_price_items (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id) on delete cascade,
  label varchar(64) not null,
  amount_cents integer not null,
  sort_order integer not null default 0
);

create table if not exists order_status_logs (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id) on delete cascade,
  from_status varchar(64),
  to_status varchar(64) not null,
  actor_type varchar(32) not null,
  actor_id varchar(64),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id),
  user_id varchar(64) not null references users(id),
  amount_cents integer not null,
  channel varchar(32) not null default 'WECHAT',
  status varchar(32) not null default 'PENDING',
  transaction_no varchar(128),
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists service_checkins (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id),
  sitter_id varchar(64) not null references sitters(id),
  latitude numeric(10,6) not null,
  longitude numeric(10,6) not null,
  distance_meters integer not null,
  allowed_radius_meters integer not null,
  passed boolean not null,
  created_at timestamptz not null default now()
);

create table if not exists service_proofs (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id),
  sitter_id varchar(64) not null references sitters(id),
  video_url text,
  video_title varchar(128),
  video_duration varchar(32),
  diary_text text not null,
  photos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id varchar(64) primary key,
  order_id varchar(64) not null references orders(id),
  customer_id varchar(64) not null references users(id),
  sitter_id varchar(64) not null references sitters(id),
  rating integer not null check (rating between 1 and 5),
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists app_meta (
  key varchar(64) primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_customer_created_at on orders(customer_id, created_at desc);
create index if not exists idx_orders_sitter_status on orders(sitter_id, status_code);
create index if not exists idx_orders_status_created_at on orders(status_code, created_at desc);
create index if not exists idx_status_logs_order_created_at on order_status_logs(order_id, created_at);

insert into service_skus (id, name, service_type, base_price_cents, status, description)
values (
  'svc_home_cat_feeding',
  '上门喂猫',
  'HOME_CAT_FEEDING',
  6800,
  'ACTIVE',
  '按时上门喂猫、换水、清理猫砂并上传服务凭证'
)
on conflict (id) do update set
  name = excluded.name,
  service_type = excluded.service_type,
  base_price_cents = excluded.base_price_cents,
  status = excluded.status,
  description = excluded.description,
  updated_at = now();

insert into users (id, openid, nickname, phone, role)
values
  ('u_demo', 'openid_demo_customer', '林安然', '13800001234', 'customer'),
  ('u_sitter_demo', 'openid_demo_sitter', '林知夏', '13900001234', 'sitter_active')
on conflict (id) do update set
  nickname = excluded.nickname,
  phone = excluded.phone,
  role = excluded.role,
  updated_at = now();

insert into pets (id, user_id, name, species, breed, age_text, gender, personality)
values
  ('p_demo_1', 'u_demo', '元宝', 'cat', '英短银渐层', '2岁', '公猫', '比较慢热，但对逗猫棒有反应。'),
  ('p_demo_2', 'u_demo', '雪球', 'cat', '布偶', '4岁', '母猫', '胆小，听到门响会躲沙发后。')
on conflict (id) do update set
  name = excluded.name,
  breed = excluded.breed,
  age_text = excluded.age_text,
  gender = excluded.gender,
  personality = excluded.personality,
  updated_at = now();

insert into addresses (
  id,
  user_id,
  title,
  contact_name,
  contact_phone,
  city,
  district,
  detail,
  latitude,
  longitude,
  is_default
)
values (
  'a_demo_1',
  'u_demo',
  '家里',
  '林安然',
  '13800001234',
  '上海市',
  '浦东新区',
  '浦东新区花木路 188 弄 12 号 803',
  31.221800,
  121.556400,
  true
)
on conflict (id) do update set
  contact_name = excluded.contact_name,
  contact_phone = excluded.contact_phone,
  detail = excluded.detail,
  latitude = excluded.latitude,
  longitude = excluded.longitude,
  is_default = excluded.is_default,
  updated_at = now();

insert into sitters (
  id,
  user_id,
  display_name,
  phone,
  bio,
  status,
  service_radius_meters,
  longitude,
  latitude,
  location_name,
  rating,
  service_count,
  praise_count,
  tags,
  gallery_photos,
  deposit_status,
  deposit_amount_cents,
  deposit_paid_at
)
values
  (
    's1',
    'u_sitter_demo',
    '林知夏',
    '13900001234',
    '熟悉多猫家庭喂养，擅长高敏猫咪陪护。',
    'APPROVED',
    1000,
    121.556400,
    31.221800,
    '浦东花木路',
    4.9,
    238,
    216,
    '["实名认证","晚间可约","视频存证"]'::jsonb,
    '["家庭上门记录","服务前确认环境","喂食后互动陪伴"]'::jsonb,
    'PAID',
    9900,
    now()
  ),
  (
    's2',
    null,
    '陈牧青',
    '',
    '擅长定点定时投喂，服务记录规范。',
    'APPROVED',
    1200,
    121.441600,
    31.205600,
    '徐汇宜山路',
    4.8,
    190,
    171,
    '["准时率高","沟通耐心","分碗记录"]'::jsonb,
    '[]'::jsonb,
    'PAID',
    9900,
    now()
  )
on conflict (id) do update set
  display_name = excluded.display_name,
  phone = excluded.phone,
  bio = excluded.bio,
  status = excluded.status,
  service_radius_meters = excluded.service_radius_meters,
  longitude = excluded.longitude,
  latitude = excluded.latitude,
  location_name = excluded.location_name,
  rating = excluded.rating,
  service_count = excluded.service_count,
  praise_count = excluded.praise_count,
  tags = excluded.tags,
  gallery_photos = excluded.gallery_photos,
  deposit_status = excluded.deposit_status,
  deposit_amount_cents = excluded.deposit_amount_cents,
  deposit_paid_at = excluded.deposit_paid_at,
  updated_at = now();

insert into sitter_deposits (id, sitter_id, user_id, amount_cents, status, paid_at)
values ('dep_demo_s1', 's1', 'u_sitter_demo', 9900, 'PAID', now())
on conflict (id) do update set
  sitter_id = excluded.sitter_id,
  user_id = excluded.user_id,
  amount_cents = excluded.amount_cents,
  status = excluded.status,
  paid_at = excluded.paid_at,
  updated_at = now();

insert into app_meta (key, value)
values ('avatar_defaults', '{"user":"","sitter":""}'::jsonb)
on conflict (key) do nothing;
