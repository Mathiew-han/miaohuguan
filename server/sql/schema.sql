-- PostgreSQL schema bootstrap (MVP)

create table if not exists users (
  id varchar(64) primary key,
  nickname varchar(64) not null,
  phone varchar(20),
  role varchar(32) not null default 'customer',
  created_at timestamp not null default now()
);

create table if not exists sitters (
  id varchar(64) primary key,
  user_id varchar(64),
  display_name varchar(64) not null,
  rating numeric(2,1),
  status varchar(32) not null default 'pending',
  lng numeric(10,6),
  lat numeric(10,6),
  created_at timestamp not null default now()
);

create table if not exists orders (
  id varchar(64) primary key,
  user_id varchar(64) not null,
  sitter_id varchar(64),
  service_name varchar(64) not null,
  status_code varchar(64) not null,
  amount numeric(10,2) not null,
  schedule_text varchar(128) not null,
  address_summary varchar(255) not null,
  created_at timestamp not null default now(),
  updated_at timestamp not null default now()
);

create index if not exists idx_orders_status_created_at on orders(status_code, created_at desc);
