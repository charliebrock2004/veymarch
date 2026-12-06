-- MP-05: add server-issued presence IDs. Safe to run more than once.
begin;

alter table vm_members add column if not exists session uuid;

create or replace function vm_enter_internal(p_world uuid, p_char uuid, p_player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_online int; v_session uuid := gen_random_uuid();
begin
  -- world first: lock order is world, member, character
  perform 1 from vm_worlds where id = p_world for update;
  select count(*) into v_online from vm_members
    where world_id = p_world and character_id <> p_char and player_id <> p_player and left_at is null and last_seen > now() - interval '40 seconds';
  if v_online >= 4 then raise exception 'Four players are already in that world'; end if;
  insert into vm_members (world_id, character_id, player_id, last_seen, session) values (p_world, p_char, p_player, now(), v_session)
    on conflict (world_id, character_id) do update set last_seen = now(), left_at = null, session = excluded.session;
  perform vm_lock_char(p_char);
  update vm_characters set last_world = p_world, updated_at = now() where id = p_char;
  perform vm_sync_stats(p_char);
  perform vm_boss_fill(p_world);
  update vm_worlds set updated_at = now() where id = p_world;
  perform vm_tick(p_world);
  return jsonb_build_object(
    'world', vm_world_json(p_world),
    'character', vm_char_json(p_char),
    'session', v_session,
    'member', (select jsonb_build_object('x', x, 'z', z, 'yaw', yaw, 'zone', zone, 'dungeon', dungeon, 'flags', flags)
               from vm_members where world_id = p_world and character_id = p_char));
end $$;

-- Sessions are public sender labels, not credentials. Only a current member can read its world's roster.
create or replace function vm_peer_sessions(p_player uuid, p_secret text, p_world uuid, p_char uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform vm_own_char(p_player, p_secret, p_char);
  if not exists (select 1 from vm_members where world_id = p_world and character_id = p_char
    and left_at is null and last_seen > now() - interval '40 seconds') then
    raise exception 'Not in this world';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('cid', m.session, 'ch', m.character_id,
      'ms', floor(extract(epoch from m.last_seen + interval '40 seconds' - now()) * 1000)::int))
    from vm_members m
    where m.world_id = p_world and m.session is not null and m.left_at is null
      and m.last_seen > now() - interval '40 seconds'
  ), '[]'::jsonb);
end $$;

revoke execute on function vm_peer_sessions(uuid, text, uuid, uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function vm_peer_sessions(uuid, text, uuid, uuid) to anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function vm_peer_sessions(uuid, text, uuid, uuid) to authenticated;
  end if;
end $$;

commit;
