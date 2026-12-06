export const BASE_STATIONS = {
  base_workbench: { kind: "bench", name: "Home Workbench", cost: [["mat_wood", 4], ["mat_copper", 1]], upgrade: [["mat_wood", 6], ["mat_iron", 2]] },
  base_forge: { kind: "base_forge", name: "Home Forge", cost: [["mat_stone", 8], ["mat_copper", 3], ["mat_coal", 2]], upgrade: [["mat_stone", 6], ["mat_iron", 4], ["mat_coal", 3]] },
  base_anvil: { kind: "base_anvil", name: "Home Anvil", cost: [["mat_iron", 6], ["mat_wood", 4]], upgrade: [["mat_iron", 6], ["mat_coal", 4]] },
  base_alchemy: { kind: "base_alchemy", name: "Alchemy Table", cost: [["mat_wood", 6], ["mat_copper", 2], ["herb_marigold", 3]], upgrade: [["mat_iron", 2], ["herb_widowsveil", 3]] },
  base_rack: { kind: "base_rack", name: "Tanning Rack", cost: [["mat_wood", 6], ["mat_fibre", 4], ["mat_bone", 2]], upgrade: [["mat_wood", 4], ["mat_fibre", 4], ["mat_hound_hide", 2]] },
  base_furnace: { kind: "base_furnace", name: "Smelting Furnace", cost: [["mat_stone", 12], ["mat_coal", 2]], upgrade: [["mat_stone", 8], ["mat_iron", 3], ["mat_coal", 4]] },
} as const satisfies Record<string, { kind: string; name: string; cost: readonly (readonly [string, number])[]; upgrade: readonly (readonly [string, number])[] }>;

export type BaseStation = keyof typeof BASE_STATIONS;
export const BASE_STATION_REACH = 2.8;

export const isBaseStation = (station: string): station is BaseStation => Object.hasOwn(BASE_STATIONS, station);
export const baseStationForPiece = (kind: string) => Object.values(BASE_STATIONS).find((station) => station.kind === kind);
