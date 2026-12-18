create table public.church_media (
 id uuid primary key, ministry_id text not null, month integer not null check(month between 1 and 12), year integer not null check(year between 1900 and 2100), title text not null check(char_length(title) between 1 and 200), object_key text unique not null, mime_type text not null, size_bytes bigint not null check(size_bytes>0), uploaded_by uuid not null, status text not null check(status in ('pending','ready','deleting')), created_at timestamptz not null default now()
);
-- Match the existing church_groups.id type rather than assuming UUID.
do $$
declare group_id_type text;
begin
 select format_type(atttypid, atttypmod) into strict group_id_type
 from pg_attribute where attrelid='public.church_groups'::regclass and attname='id' and not attisdropped;
 execute format('alter table public.church_media alter column ministry_id type %s using ministry_id::%s', group_id_type, group_id_type);
end $$;
alter table public.church_media add constraint church_media_ministry_fk foreign key (ministry_id) references public.church_groups(id) on delete restrict;
create index church_media_period on public.church_media(ministry_id,year,month,status,created_at desc);
alter table public.church_media enable row level security;
revoke all on public.church_media from anon, authenticated;
grant select,insert,update,delete on public.church_media to service_role;
