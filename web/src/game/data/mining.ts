/**
 * Mining gates. Here and there a rockfall has sealed something in. A good enough pick breaks it open;
 * the better the pick it asks for, the better what lies behind. Single-player worlds only;
 * the walls broken are kept with the codex on this device.
 */
import type { Find } from "./explore.ts";
import type { ZoneId } from "./zones.ts";

export const ORES = {
  stone: { tier: 2, hits: 3, item: "mat_stone", yield: 3, color: 0xc6bdb1 },
  copper: { tier: 2, hits: 4, item: "mat_copper", yield: 3, color: 0x56c79a },
  coal: { tier: 3, hits: 4, item: "mat_coal", yield: 3, color: 0x818498 },
  iron: { tier: 4, hits: 5, item: "mat_iron", yield: 3, color: 0xd99c72 },
  blackiron: { tier: 6, hits: 6, item: "mat_black_iron", yield: 2, color: 0x8ca6f3 },
  graveiron: { tier: 7, hits: 7, item: "mat_grave_iron", yield: 2, color: 0xce9af4 },
  tin: { tier: 2, hits: 4, item: "mat_tin", yield: 3, color: 0xb9c6cc },
  silver: { tier: 4, hits: 5, item: "mat_silver_ore", yield: 2, color: 0xeef3f8 },
  amethyst: { tier: 4, hits: 6, item: "gem_amethyst", yield: 1, color: 0xb276f5 },
  gold: { tier: 5, hits: 6, item: "mat_gold_ore", yield: 2, color: 0xf5c842 },
} as const;

/** Ores added after the first mining release: a realm that has not taken the new catalog does not know their seams. */
export const LATER_ORES: readonly Ore[] = ["tin", "silver", "amethyst", "gold"];

export type Ore = keyof typeof ORES;
export type Seam = { id: string; ore: Ore; zone: ZoneId; x: number; z: number; face: boolean };
export const SEAM_RESPAWN_SECONDS = 150;
export const SEAM_REACH = 3;

const seamField = (zone: ZoneId, ore: Ore, positions: [number, number, boolean?][]): Seam[] =>
  positions.map(([x, z, face = false], i) => ({ id: `seam_${zone}_${ore}_${i}`, zone, ore, x, z, face }));

export const MINE_ENTRANCE = { x: 111, z: 60 };
export const mineCenter = (z: number) => 3 * Math.sin(z * 0.089) + 2 * Math.sin(z * 0.047);
export const mineWidth = (z: number) => 5.2 + 2 * (0.5 + 0.5 * Math.sin(z * 0.151));
const lode = (ore: Ore, positions: [number, number][]) =>
  seamField("mine", ore, positions.map(([z, side]) => [mineCenter(z) + side * (mineWidth(z) - 1.65), z, true]));

export const SEAMS: Seam[] = [
  ...seamField("over", "stone", [[-23, 22], [-9, 47], [59, 23, true], [68, 29], [78, 27, true], [49, 119]]),
  ...seamField("over", "copper", [[60, 28], [67, 34, true], [76, 33], [52, 120], [57, 124]]),
  ...seamField("kingdom", "stone", [[108, 39], [113, 46], [110, 53, true], [100, 57]]),
  ...seamField("kingdom", "copper", [[104, 47], [105, 55, true], [119, 62]]),
  ...seamField("kingdom", "coal", [[114, 64], [117, 70, true], [123, 74]]),
  ...seamField("kingdom", "iron", [[130, 61, true], [136, 59], [139, 65, true]]),
  ...seamField("hunt", "coal", [[-51, -78], [-58, -80, true], [-63, -83]]),
  ...seamField("hunt", "iron", [[-60, -92, true], [-62, -100], [-53, -99]]),
  ...seamField("mire", "iron", [[39, 76], [44, 80, true], [46, 76]]),
  ...seamField("mire", "blackiron", [[34, 86, true], [40, 88]]),
  ...lode("stone", [[8, -1], [15, 1], [21, -1]]),
  ...lode("copper", [[12, 1], [18, -1], [24, 1], [30, -1]]),
  ...lode("coal", [[28, 1], [35, -1], [40, 1], [45, -1]]),
  ...lode("iron", [[43, 1], [49, -1], [54, 1], [59, -1]]),
  ...lode("blackiron", [[62, 1], [66, -1], [71, 1]]),
  ...lode("graveiron", [[74, -1], [80, 1], [83, -1]]),
  // the later ores: tin beside the copper fields, silver and amethyst with the iron, gold deep in the Hunt and the Mire
  ...seamField("over", "tin", [[63, 25], [72, 31, true], [54, 116]]),
  ...seamField("kingdom", "tin", [[110, 60]]),
  ...seamField("kingdom", "silver", [[133, 66, true], [142, 60]]),
  ...seamField("hunt", "amethyst", [[-48, -94]]),
  ...seamField("hunt", "gold", [[-57, -104, true]]),
  ...seamField("mire", "gold", [[45, 90]]),
  ...seamField("mire", "amethyst", [[30, 80, true]]),
  ...lode("tin", [[19, 1], [26, -1]]),
  ...lode("silver", [[48, 1], [40, -1]]),
  ...lode("gold", [[58, 1], [62.5, -1]]),
  ...lode("amethyst", [[67, 1], [78, -1]]),
];

export const seamDamage = (ore: Ore, pickTier: number) =>
  pickTier < ORES[ore].tier ? 0 : Math.min(2, 1 + pickTier - ORES[ore].tier);

export function seamDrops(ore: Ore, pickTier: number): [string, number][] {
  const data = ORES[ore];
  if (!seamDamage(ore, pickTier)) return [];
  return ore === "stone" ? [[data.item, data.yield]] : [[data.item, data.yield], ["mat_stone", 1]];
}

export type SeamState = { left: number; resetAt: number };

export type Vein = Find & { kind: "vein"; tier: number; loot: [string, number][]; needs: string };

export const VEINS: Vein[] = [
  { id: "v_over_quarry", zone: "over", kind: "vein", x: 70, z: 20, tier: 2, needs: "a Stone Pick", loot: [["mat_copper", 5], ["mat_coal", 3], ["coin_crown", 30]], text: "Behind the fall: an old prospector's dig, and the copper he never came back for." },
  { id: "v_king_cellar", zone: "kingdom", kind: "vein", x: 72, z: 96, tier: 3, needs: "a Copper Pick", loot: [["mat_iron", 5], ["mat_coal", 5], ["coin_crown", 70]], text: "A walled-up cellar. Someone hid the garrison's iron from the tax-collector, then died of it." },
  { id: "v_hunt_den", zone: "hunt", kind: "vein", x: -52, z: -88, tier: 4, needs: "an Iron Pick", loot: [["mat_steel", 3], ["mat_ember_shard", 2], ["coin_crown", 110]], text: "A sealed den. The steel in it was a hunter's whole fortune, and the ember shards were what he was hunting." },
  { id: "v_mire_vault", zone: "mire", kind: "vein", x: 36, z: 72, tier: 6, needs: "the Fangbreaker Pickaxe", loot: [["mat_steel", 5], ["cons_greater_draught", 2], ["coin_crown", 180]], text: "Drear's strongroom, sunk and silted shut. The water kept everything but the owners." },
  { id: "v_waste_ossuary", zone: "waste", kind: "vein", x: 60, z: 80, tier: 7, needs: "the Soulbreaker Pickaxe", loot: [["mat_grave_iron", 5], ["cons_last_rites", 2], ["coin_crown", 300]], text: "An ossuary the Grave King bricked up with ore, so no one could be laid in it. It is open now." },
];

export const broken = (mg: string[] | undefined, id: string) => !!mg?.includes(id);

/** Why this pick cannot break the wall, or null if it can. */
export function veinRefusal(v: Vein, pickTier: number): string | null {
  if (pickTier >= v.tier) return null;
  return pickTier <= 0 ? `The rock is packed tight with ore. It wants ${v.needs}, and you carry no pick at all.` : `Your pick skates off it. This wall wants ${v.needs} or better.`;
}
