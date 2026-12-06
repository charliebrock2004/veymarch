-- MP-10d: naming the dead. Requires the MP-03 runner lease and Chapter II content.

-- Generated from schema.sql by web/server/migrations/build.mjs. Safe to apply twice.

begin;

alter table vm_worlds add column if not exists named_graves jsonb not null default '{}'::jsonb;

alter table vm_members add column if not exists carried_name text;

create or replace function vm_graves() returns table (id text, x int, z int)
language sql immutable set search_path = pg_catalog as $$
  values ('g_waste_maren', -28, -112), ('g_waste_osric', 46, -52), ('g_waste_tam', -72, -6),
         ('g_waste_ysolde', 84, 12), ('g_waste_brann', -36, 70), ('g_waste_edda', 30, 108)
$$;

create or replace function vm_naming(p_world uuid, p_char uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when vm_content() >= 2 then jsonb_build_object(
    'now', clock_timestamp(),
    'carried', case when not (w.named_graves ? m.carried_name) then m.carried_name end,
    'laid', coalesce((select jsonb_agg(id order by id) from jsonb_object_keys(w.named_graves) as g(id)), '[]'::jsonb),
    'rested', coalesce((select jsonb_object_agg(g.value->>'mob', g.value->'until')
      from jsonb_each(w.named_graves) g
      where w.dead_mobs->(g.value->>'mob') = g.value->'until'
        and ((g.value->>'until') is null or (g.value->>'until')::timestamptz > now())), '{}'::jsonb))
    end
  from vm_worlds w join vm_members m on m.world_id = w.id where w.id = p_world and m.character_id = p_char
$$;

create or replace function vm_enter_internal(p_world uuid, p_char uuid, p_player uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_online int;
begin
  -- world first: lock order is world, member, character
  perform 1 from vm_worlds where id = p_world for update;
  select count(*) into v_online from vm_members
    where world_id = p_world and character_id <> p_char and player_id <> p_player and left_at is null and last_seen > now() - interval '40 seconds';
  if v_online >= 4 then raise exception 'Four players are already in that world'; end if;
  insert into vm_members (world_id, character_id, player_id, last_seen) values (p_world, p_char, p_player, now())
    on conflict (world_id, character_id) do update set last_seen = now(), left_at = null;
  perform vm_lock_char(p_char);
  update vm_characters set last_world = p_world, updated_at = now() where id = p_char;
  perform vm_sync_stats(p_char);
  perform vm_boss_fill(p_world);
  update vm_worlds set updated_at = now() where id = p_world;
  perform vm_tick(p_world);
  return jsonb_build_object(
    'content', vm_content(),
    'naming', vm_naming(p_world, p_char),
    'world', vm_world_json(p_world),
    'character', vm_char_json(p_char),
    'member', (select jsonb_build_object('x', x, 'z', z, 'yaw', yaw, 'zone', zone, 'dungeon', dungeon, 'flags', flags)
               from vm_members where world_id = p_world and character_id = p_char));
end $$;

create or replace function vm_heartbeat(p_player uuid, p_secret text, p_world uuid, p_char uuid, p_x real, p_z real, p_yaw real,
                                        p_dungeon boolean default null, p_hp real default null, p_play int default 0,
                                        p_zone text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_m vm_members; v_dt double precision; v_ok boolean := true; v_w vm_worlds; v_zone text; v_z vm_zones;
begin
  perform vm_own_char(p_player, p_secret, p_char);
  perform vm_tick(p_world);
  select * into v_w from vm_worlds where id = p_world;
  select * into v_m from vm_members where world_id = p_world and character_id = p_char and left_at is null for update;
  if not found then raise exception 'Not in this world'; end if;
  v_zone := coalesce(p_zone, case when coalesce(p_dungeon, false) then 'castle' else 'over' end);
  v_dt := greatest(0.2, extract(epoch from now() - v_m.pos_at));
  select * into v_z from vm_zones where id = v_zone;
  if not found or p_x is null or p_z is null
     or p_x - v_z.ox < v_z.min_x - 30 or p_x - v_z.ox > v_z.max_x + 30 or p_z < v_z.min_z - 30 or p_z > v_z.max_z + 30 then
    -- an unknown zone, or a position that is not in the zone it claims
    v_ok := false;
  elsif v_m.x is null then
    -- a first entry or a wake after a fall: only at a place you can wake (the bedroll and the
    -- start of the road, a shrine you know, or a doorway of the zone you wake in)
    if not (
         (v_zone = 'over' and least(vm_dist(p_x, p_z, 1.5, -22), vm_dist(p_x, p_z, -7.4, -11.9)) < 25)
      or exists (select 1 from vm_shrines s where s.zone = v_zone and vm_shrine_known(v_m.flags, s.id) and vm_dist(p_x, p_z, s.x, s.z) < 25)
      -- the front door of a dungeon, out in a zone this world has opened the way to
      or (not v_z.indoor and exists (
            with recursive open_zones(z) as (
              select 'over'::text
              union
              select p2.to_zone from vm_portals p2 join open_zones o on p2.from_zone = o.z
                where p2.flag is null or coalesce((v_w.flags->>p2.flag)::boolean, false))
            select 1 from vm_portals p join vm_zones tz on tz.id = p.to_zone
              where p.from_zone = v_zone and tz.indoor and vm_dist(p_x, p_z, p.x, p.z) < p.r + 20
                and v_zone in (select z from open_zones)))) then
      v_ok := false;
    end if;
  elsif v_m.zone = v_zone then
    if vm_dist(p_x, p_z, v_m.x, v_m.z) > 9.5 * v_dt + 8 then v_ok := false; end if;
  elsif not exists (select 1 from vm_portals p
                    where p.from_zone = v_m.zone and p.to_zone = v_zone
                      and vm_dist(v_m.x, v_m.z, p.x, p.z) < p.r + 12 + 9.5 * least(v_dt, 6)
                      and (p.flag is null or coalesce((v_w.flags->>p.flag)::boolean, false))) then
    v_ok := false;
  end if;
  if v_ok then
    update vm_members set x = p_x, z = p_z, yaw = coalesce(p_yaw, yaw), zone = v_zone, dungeon = (v_zone = 'castle'),
                          pos_at = now(), last_seen = now()
      where world_id = p_world and character_id = p_char;
  else
    update vm_members set last_seen = now() where world_id = p_world and character_id = p_char;
  end if;
  update vm_characters set hp = least(greatest(coalesce(p_hp, hp), 0), max_hp),
                           play_seconds = play_seconds + least(greatest(coalesce(p_play, 0), 0), 60), updated_at = now()
    where id = p_char;
  -- MP-03: a lease on a zone this member has left is given up. The heartbeat does not renew a lease: it does
  -- not know which connection is calling, and a second tab would keep a closed tab's lease alive.
  if v_m.run_zone is not null and v_m.run_zone is distinct from (case when v_ok then v_zone else v_m.zone end) then
    update vm_members set run_zone = null, run_cid = null, run_until = null where world_id = p_world and character_id = p_char;
  end if;
  select * into v_w from vm_worlds where id = p_world;
  return jsonb_build_object('ok', v_ok, 'zone', case when v_ok then v_zone else v_m.zone end,
    'hour', v_w.hour, 'day', v_w.day, 'flags', v_w.flags, 'boss', v_w.boss, 'now', now(),
    'content', vm_content(),
    'naming', vm_naming(p_world, p_char),
    'lease', vm_lease_of(p_world, case when v_ok then v_zone else v_m.zone end),
    'online', (select count(*) from vm_members where world_id = p_world and last_seen > now() - interval '40 seconds'));
end $$;

create or replace function vm_take_name(p_player uuid, p_secret text, p_world uuid, p_char uuid, p_grave text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_w vm_worlds; v_m vm_members; v_g record;
begin
  perform vm_own_char(p_player, p_secret, p_char);
  select * into v_w from vm_worlds where id = p_world for update;
  select * into v_m from vm_members where world_id = p_world and character_id = p_char and left_at is null for update;
  if not found then raise exception 'Not in this world'; end if;
  if vm_content() < 2 then raise exception 'Naming is not available'; end if;
  select g.x + z.ox as x, g.z into v_g from vm_graves() g cross join vm_zones z where g.id = p_grave and z.id = 'waste';
  if not found then raise exception 'Unknown grave'; end if;
  if v_w.named_graves ? p_grave then return vm_naming(p_world, p_char); end if;
  if v_m.carried_name = p_grave then return vm_naming(p_world, p_char); end if;
  if v_m.zone <> 'waste' or v_m.x is null or v_m.z is null or not (vm_dist(v_m.x, v_m.z, v_g.x, v_g.z) <= 3) then
    raise exception 'Stand beside the grave';
  end if;
  if v_m.carried_name is not null and not (v_w.named_graves ? v_m.carried_name) then
    raise exception 'You already carry a name';
  end if;
  update vm_members set carried_name = p_grave where world_id = p_world and character_id = p_char;
  return vm_naming(p_world, p_char);
end $$;

create or replace function vm_name_dead(p_player uuid, p_secret text, p_world uuid, p_char uuid, p_grave text,
                                         p_mob text, p_cid text, p_x real, p_z real)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_w vm_worlds; v_m vm_members; v_s vm_mob_spawns; v_previous jsonb; v_loot jsonb; v_last boolean;
begin
  perform vm_own_char(p_player, p_secret, p_char);
  select * into v_w from vm_worlds where id = p_world for update;
  select * into v_m from vm_members where world_id = p_world and character_id = p_char and left_at is null for update;
  if not found then raise exception 'Not in this world'; end if;
  if vm_content() < 2 then raise exception 'Naming is not available'; end if;
  v_previous := v_w.named_graves->p_grave;
  if v_previous is not null then
    return jsonb_build_object('named', false, 'items', vm_items_json(p_char), 'crowns', vm_count(p_char, 'coin_crown'),
                              'state', vm_naming(p_world, p_char));
  end if;
  if p_grave is null or v_m.carried_name is distinct from p_grave then raise exception 'You do not carry that name'; end if;
  if v_m.run_zone is distinct from v_m.zone or v_m.run_cid is null or v_m.run_cid is distinct from p_cid
     or v_m.run_until is null or v_m.run_until <= now() then
    raise exception 'Only the zone runner can lay the dead to rest';
  end if;
  select * into v_s from vm_mob_spawns where key = p_mob and kind in ('skeleton','zombie','undead_knight','crypt_dead','drowned');
  if not found then raise exception 'That foe cannot be named'; end if;
  if v_m.zone is distinct from v_s.zone or v_m.x is null or v_m.z is null or v_s.x is null or v_s.z is null
     or not coalesce(vm_dist(v_m.x, v_m.z, p_x, p_z) <= 6 and vm_dist(v_s.x, v_s.z, p_x, p_z) <= 40, false) then
    raise exception 'That foe is not within reach';
  end if;
  v_loot := vm_loot(p_player, p_secret, p_world, p_char, p_mob);
  if (v_loot->>'dup')::boolean then raise exception 'That foe is already dead'; end if;
  v_last := (select count(*) = (select count(*) from vm_graves()) - 1 from jsonb_object_keys(v_w.named_graves));
  if v_last then
    perform vm_need_room(p_char, 'cons_last_rites', 2);
    perform vm_add_item(p_char, 'cons_last_rites', 2);
  end if;
  perform vm_add_item(p_char, 'coin_crown', case when v_last then 300 else 40 end);
  update vm_worlds set named_graves = named_graves || jsonb_build_object(p_grave,
    jsonb_build_object('mob', p_mob, 'until', dead_mobs->p_mob)) where id = p_world;
  update vm_members set carried_name = null where world_id = p_world and character_id = p_char;
  return v_loot || jsonb_build_object('named', true, 'items', vm_items_json(p_char), 'crowns', vm_count(p_char, 'coin_crown'),
                                     'state', vm_naming(p_world, p_char));
end $$;

do $$
declare f record; api text[] := array['vm_register','vm_profile','vm_create_character','vm_import_character','vm_delete_character','vm_character',
  'vm_create_world','vm_join','vm_enter','vm_heartbeat','vm_leave','vm_gather','vm_craft','vm_equip','vm_use','vm_trade','vm_loot',
  'vm_world_flag','vm_char_flag','vm_member_flag','vm_boss_hit','vm_boss_reset','vm_died','vm_leave_world','vm_kick','vm_rest','vm_delete_world','vm_enchant',
  'vm_quest','vm_quest_sync','vm_buy','vm_sell','vm_travel','vm_take_name','vm_name_dead','vm_claim_runner'];
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'vm\_%' loop
    execute format('revoke execute on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke execute on function %s from anon', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke execute on function %s from authenticated', f.sig); end if;
    if f.proname = any (api) then
      if exists (select 1 from pg_roles where rolname = 'anon') then execute format('grant execute on function %s to anon', f.sig); end if;
      if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('grant execute on function %s to authenticated', f.sig); end if;
    end if;
  end loop;
end $$;

commit;
