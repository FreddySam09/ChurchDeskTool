-- Run once as the Supabase database owner, AFTER the existing Church Media
-- table and V3 security migration (media_current_role/media_mutate/config).
-- Existing media remain private; this migration publishes NOTHING.
begin;

do $check$
begin
  if to_regclass('public.church_media') is null
    or to_regclass('public.church_groups') is null
    or to_regprocedure('public.media_current_role()') is null
    or to_regprocedure('public.media_mutate(text,jsonb,text)') is null
    or to_regclass('media_private.config') is null then
    raise exception 'Apply the existing Church Media V3 migrations first.';
  end if;
  if not exists (select 1 from media_private.config where id=true and secret_hash is not null) then
    raise exception 'Configure the existing MEDIA_RPC_SECRET hash before running this migration.';
  end if;
  -- Refuse to deploy public media over a partially applied/insecure V3 setup.
  if not (select relrowsecurity from pg_catalog.pg_class where oid='public.church_media'::regclass)
    or has_any_column_privilege('anon','public.church_media','SELECT')
    or has_table_privilege('authenticated','public.church_media','INSERT')
    or has_table_privilege('authenticated','public.church_media','UPDATE')
    or has_table_privilege('authenticated','public.church_media','DELETE') then
    raise exception 'Existing church_media permissions do not match the V3 security migration.';
  end if;
end
$check$;

create schema media_website_private;
revoke all on schema media_website_private from public, anon, authenticated, service_role;
-- Only the explicitly granted functions below are reachable; keep this schema
-- out of the Supabase Data API exposed schemas.
grant usage on schema media_website_private to anon, authenticated;

create table public.media_website_publications (
  media_id uuid primary key references public.church_media(id) on delete cascade,
  ministry_id text not null,
  ministry_slug text not null check (ministry_slug in (
    'sunday-school','youth','young-couples','choir','women','men',
    'prayer-revival-team','imm','prayer','sunday-school-point',
    'cottage-churches','village-ministry','vbs','mission'
  )),
  caption text not null check (caption=btrim(caption) and char_length(caption) between 1 and 200),
  published_at timestamptz not null default now()
);
create index media_website_publications_slug_idx
  on public.media_website_publications(ministry_slug, media_id);

alter table public.media_website_publications enable row level security;
revoke all on public.media_website_publications from public, anon, authenticated, service_role;
grant select on public.media_website_publications to authenticated;
create policy media_website_publications_read
  on public.media_website_publications for select to authenticated
  using ((select public.media_current_role()) is not null);

-- Publication is separate from the original media metadata. Only admins with
-- the SAME existing server-side V3 RPC secret may create or remove it.
-- Lock the media row before changing publication; concurrent moves/deletes
-- serialize with this operation. No client-supplied storage key or group ID.
create function media_website_private.set_publication(
  p_id uuid, p_publish boolean, p_slug text, p_caption text, p_expected_ministry_id text, p_server_secret text
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  m public.church_media%rowtype;
  expected text;
  saved public.media_website_publications%rowtype;
begin
  if auth.uid() is null or coalesce(public.media_current_role(),'') not in ('Super Admin','Admin') then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  select secret_hash into expected from media_private.config where id=true;
  if expected is null or p_server_secret is null
     or pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_server_secret,'UTF8')),'hex') <> expected then
    raise exception 'Forbidden' using errcode='42501';
  end if;
  if p_id is null or p_publish is null then
    raise exception 'Invalid publication request' using errcode='22023';
  end if;
  select * into m from public.church_media where id=p_id for update;
  if not found then
    raise exception 'Media not found' using errcode='P0002';
  end if;
  if not p_publish then
    delete from public.media_website_publications where media_id=p_id;
    return pg_catalog.jsonb_build_object('published',false);
  end if;
  if p_expected_ministry_id is null or m.ministry_id::text is distinct from p_expected_ministry_id then
    raise exception 'Ministry changed; refresh media and review again' using errcode='22023';
  end if;
  if m.status is distinct from 'ready'
     or m.object_key is distinct from ('church-media/' || m.id::text)
     or m.mime_type is null
     or m.mime_type not in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm')
     or not exists (
       select 1 from public.church_groups g where g.id=m.ministry_id and g.group_status='Active'
     ) then
    raise exception 'Only ready media in an active ministry can be published' using errcode='22023';
  end if;
  if p_slug is null or p_slug not in (
    'sunday-school','youth','young-couples','choir','women','men',
    'prayer-revival-team','imm','prayer','sunday-school-point',
    'cottage-churches','village-ministry','vbs','mission'
  ) or p_caption is null or char_length(btrim(p_caption)) not between 1 and 200 then
    raise exception 'Choose a website ministry and valid public caption' using errcode='22023';
  end if;
  insert into public.media_website_publications(media_id,ministry_id,ministry_slug,caption)
    values (m.id,m.ministry_id::text,p_slug,btrim(p_caption))
    on conflict(media_id) do update set
      ministry_id=excluded.ministry_id,
      ministry_slug=excluded.ministry_slug,
      caption=excluded.caption,
      published_at=now()
    returning * into saved;
  return pg_catalog.jsonb_build_object('published',true,'ministry_slug',saved.ministry_slug,'caption',saved.caption);
end
$function$;

revoke all on function media_website_private.set_publication(uuid,boolean,text,text,text,text)
  from public,anon,authenticated,service_role;
grant execute on function media_website_private.set_publication(uuid,boolean,text,text,text,text) to authenticated;

-- Exposed RPC is SECURITY INVOKER; the checked definer is in a non-exposed schema.
create function public.media_set_website_publication(
  p_id uuid, p_publish boolean, p_slug text, p_caption text, p_expected_ministry_id text, p_server_secret text
) returns jsonb
language sql security invoker set search_path=''
as $function$
  select media_website_private.set_publication(p_id,p_publish,p_slug,p_caption,p_expected_ministry_id,p_server_secret);
$function$;
revoke all on function public.media_set_website_publication(uuid,boolean,text,text,text,text)
  from public,anon,authenticated,service_role;
grant execute on function public.media_set_website_publication(uuid,boolean,text,text,text,text) to authenticated;

-- Force a fresh publication decision if a media item moves to a different
-- Church Desk ministry or leaves ready state. Month/year and private title
-- edits do not change the reviewed caption or public ministry.
create function media_website_private.revoke_moved_media()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.ministry_id is distinct from old.ministry_id or new.status is distinct from 'ready' then
    delete from public.media_website_publications where media_id=new.id;
  end if;
  return new;
end
$function$;
revoke all on function media_website_private.revoke_moved_media() from public,anon,authenticated,service_role;
create trigger media_website_revoke_moved
  after update of ministry_id,status on public.church_media
  for each row execute function media_website_private.revoke_moved_media();

-- The only anonymous read path. No raw object keys, original filenames,
-- uploaded_by, church group IDs, member records, or private media metadata.
-- Filter by EITHER a valid website slug or an exact ID. Pagination is bounded.
create function media_website_private.public_media(
  p_slug text, p_id uuid, p_offset integer, p_limit integer
) returns table(id uuid, ministry_slug text, caption text, mime_type text, month integer, year integer)
language sql stable security definer set search_path=''
as $function$
  select m.id,p.ministry_slug,p.caption,m.mime_type::text,m.month::integer,m.year::integer
  from public.media_website_publications p
  join public.church_media m on m.id=p.media_id and m.ministry_id::text=p.ministry_id
  join public.church_groups g on g.id=m.ministry_id
  where m.status='ready' and g.group_status='Active'
    and m.object_key='church-media/'||m.id::text
    and m.mime_type in ('image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm')
    and (
      (p_slug is not null and p_id is null and p.ministry_slug=p_slug)
      or (p_id is not null and p_slug is null and m.id=p_id)
    )
  order by m.year desc,m.month desc,m.created_at desc,m.id
  limit least(greatest(coalesce(p_limit,100),1),100)
  offset greatest(coalesce(p_offset,0),0);
$function$;
revoke all on function media_website_private.public_media(text,uuid,integer,integer)
  from public,anon,authenticated,service_role;
grant execute on function media_website_private.public_media(text,uuid,integer,integer) to anon,authenticated;

create function public.media_public_website(
  p_slug text default null, p_id uuid default null, p_offset integer default 0, p_limit integer default 100
) returns table(id uuid, ministry_slug text, caption text, mime_type text, month integer, year integer)
language sql stable security invoker set search_path=''
as $function$
  select * from media_website_private.public_media(p_slug,p_id,p_offset,p_limit);
$function$;
revoke all on function public.media_public_website(text,uuid,integer,integer)
  from public,anon,authenticated,service_role;
grant execute on function public.media_public_website(text,uuid,integer,integer) to anon,authenticated;

-- Refresh PostgREST schema cache for the new foreign-key relationship and RPC.
notify pgrst, 'reload schema';
commit;
