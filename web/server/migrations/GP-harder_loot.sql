-- GP-harder: fewer free healing drops from foes and caches in the shared realm.
-- Data only; idempotent and safe to run twice. Do NOT apply from a child session (lead applies).
begin;
update vm_mob_loot set rolls = '[["cons_bandage",1,0.12]]'::jsonb where kind = 'soldier';
update vm_mob_loot set rolls = '[["coin_crown",6,0.9],["mat_leather",1,0.4],["cons_bread",1,0.1]]'::jsonb where kind = 'bandit';
update vm_mob_loot set rolls = '[["coin_crown",14,1],["mat_iron",1,0.5],["cons_draught",1,0.06]]'::jsonb where kind = 'deserter';
update vm_mob_loot set rolls = '[["coin_crown",80,1],["mat_steel",2,1],["cons_draught",1,1],["mat_hound_hide",3,1]]'::jsonb where kind = 'kennelmaster';
update vm_mob_loot set rolls = '[["coin_crown",20,1],["mat_black_iron",1,0.35],["cons_draught",1,0.08]]'::jsonb where kind = 'black_guard';
update vm_mob_loot set rolls = '[["coin_crown",60,1],["mat_grave_dust",3,1],["cons_greater_draught",1,0.15],["mat_ember_shard",1,0.3]]'::jsonb where kind = 'necromancer';
update vm_mob_loot set rolls = '[["coin_crown",220,1],["mat_grave_iron",3,1],["mat_grave_dust",5,1],["cons_last_rites",1,1]]'::jsonb where kind = 'grave_confessor';

update vm_caches set items = '[["cons_roast",1],["mat_leather",3],["coin_crown",30]]'::jsonb where id = 'lodge_cellar';
update vm_caches set items = '[["mat_steel",3],["cons_draught",1],["mat_hound_hide",2],["coin_crown",60]]'::jsonb where id = 'kennel_secret';
update vm_caches set items = '[["cons_rot_tonic",1],["herb_widowsveil",2],["coin_crown",50]]'::jsonb where id = 'drear_reliquary';
update vm_caches set items = '[["coin_crown",150],["cons_greater_draught",1]]'::jsonb where id = 'crypt_tomb';
update vm_caches set items = '[["coin_crown",160],["mat_ember_shard",2],["cons_greater_draught",1]]'::jsonb where id = 'tower_reliquary';
update vm_caches set items = '[["coin_crown",260],["mat_grave_iron",3],["cons_last_rites",1]]'::jsonb where id = 'ossuary_coffer';
commit;
