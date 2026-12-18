begin;
-- Run after V2 table migration. Replace placeholder with SHA-256 hex of server secret.
create schema if not exists media_private;
revoke all on schema media_private from public, anon, authenticated;
create table if not exists media_private.config (id boolean primary key check(id), secret_hash text not null check(secret_hash ~ '^[0-9a-f]{64}$'));
revoke all on media_private.config from public, anon, authenticated;
insert into media_private.config values (true, '69c82b3369965c34a6126c53458034208f000f95e8bfaa3480ef552bd51e888f') on conflict(id) do update set secret_hash=excluded.secret_hash;
-- Resolve actual FK column from the existing users -> roles relationship.
do $$
declare fk text; pk text;
begin
 select a.attname,b.attname into strict fk,pk
 from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attnum=c.conkey[1]
 join pg_attribute b on b.attrelid=c.confrelid and b.attnum=c.confkey[1]
 where c.contype='f' and c.conrelid='public.users'::regclass and c.confrelid='public.roles'::regclass and cardinality(c.conkey)=1;
 execute format($f$create or replace function public.media_current_role() returns text language sql stable security definer set search_path='' as $body$
 select r.name::text from public.users u join public.roles r on u.%I=r.%I where u.auth_user_id=auth.uid() and u.is_active is true
 $body$$f$,fk,pk);
end $$;
revoke all on function public.media_current_role() from public, anon;
grant execute on function public.media_current_role() to authenticated;
create or replace function public.media_ministries() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',g.id::text,'name',g.name,'group_type',g.group_type,'group_status',g.group_status) order by g.name,g.id),'[]'::jsonb) from public.church_groups g where public.media_current_role() is not null
$$;
revoke all on function public.media_ministries() from public, anon;
grant execute on function public.media_ministries() to authenticated;
alter table public.church_media enable row level security;
revoke all on public.church_media from public, anon, authenticated, service_role;
grant select on public.church_media to authenticated;
drop policy if exists media_read on public.church_media;
create policy media_read on public.church_media for select to authenticated using (public.media_current_role() is not null and (status='ready' or public.media_current_role() in ('Super Admin','Admin')));
create or replace function public.media_mutate(operation text,payload jsonb,server_secret text) returns jsonb language plpgsql security definer set search_path='' as $$
declare r public.church_media%rowtype; incoming public.church_media%rowtype; expected text; actor uuid := auth.uid();
begin
 if actor is null or coalesce(public.media_current_role(),'') not in ('Super Admin','Admin') then raise exception 'Forbidden' using errcode='42501'; end if;
 select secret_hash into expected from media_private.config where id=true;
 if expected is null or server_secret is null or encode(sha256(convert_to(server_secret,'UTF8')),'hex') <> expected then raise exception 'Forbidden' using errcode='42501'; end if;
 incoming := jsonb_populate_record(null::public.church_media,payload);
 if operation='create' then
  if not exists(select 1 from public.church_groups where id=incoming.ministry_id and group_status='Active') then raise exception 'Inactive ministry'; end if;
  if incoming.mime_type is null or incoming.mime_type not in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm') or incoming.size_bytes is null or incoming.size_bytes<1 or incoming.size_bytes > case when incoming.mime_type like 'image/%' then 20971520 else 524288000 end then raise exception 'Invalid file'; end if;
  insert into public.church_media(id,ministry_id,month,year,title,object_key,mime_type,size_bytes,uploaded_by,status) values(incoming.id,incoming.ministry_id,incoming.month,incoming.year,incoming.title,'church-media/'||incoming.id,incoming.mime_type,incoming.size_bytes,actor,'pending') returning * into r;
 else
  select * into strict r from public.church_media where id=incoming.id for update;
  if operation='ready' and r.status='pending' and r.uploaded_by=actor then
   update public.church_media set status='ready' where id=r.id returning * into r;
  elsif operation='patch' and r.status='ready' then
   if incoming.ministry_id is distinct from r.ministry_id and not exists(select 1 from public.church_groups where id=incoming.ministry_id and group_status='Active') then raise exception 'Inactive ministry'; end if;
   update public.church_media set ministry_id=incoming.ministry_id,month=incoming.month,year=incoming.year,title=incoming.title where id=r.id returning * into r;
  elsif operation='deleting' and r.status in ('ready','deleting') then
   update public.church_media set status='deleting' where id=r.id returning * into r;
  elsif operation='delete' and r.status='deleting' then
   delete from public.church_media where id=r.id;
   return jsonb_build_object('deleted',true);
  else raise exception 'Invalid operation or state'; end if;
 end if;
 return to_jsonb(r) - 'object_key' - 'uploaded_by' - 'status';
end $$;
revoke all on function public.media_mutate(text,jsonb,text) from public, anon;
grant execute on function public.media_mutate(text,jsonb,text) to authenticated;
commit;
