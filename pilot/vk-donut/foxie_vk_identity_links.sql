create table public.foxie_vk_identity_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  vk_user_id text not null unique check (vk_user_id ~ '^[1-9][0-9]{0,15}$'),
  linked_at timestamptz not null default now()
);
alter table public.foxie_vk_identity_links enable row level security;
revoke all on table public.foxie_vk_identity_links from public, anon, authenticated, service_role;
grant select, insert, delete on table public.foxie_vk_identity_links to service_role;
