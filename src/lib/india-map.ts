/**
 * Schematic India state/UT tile map. Positions are a readable cartogram,
 * not geographic coordinates, and the UI labels it as schematic. City and
 * college coordinates are never fabricated.
 */
export type IndiaStateTile = {
  code: string;
  name: string;
  row: number;
  col: number;
};

export const INDIA_STATE_TILES: IndiaStateTile[] = [
  { code: "LA", name: "Ladakh", row: 0, col: 4 },
  { code: "JK", name: "Jammu and Kashmir", row: 1, col: 3 },
  { code: "HP", name: "Himachal Pradesh", row: 1, col: 4 },
  { code: "UK", name: "Uttarakhand", row: 1, col: 5 },
  { code: "PB", name: "Punjab", row: 2, col: 2 },
  { code: "CH", name: "Chandigarh", row: 2, col: 3 },
  { code: "HR", name: "Haryana", row: 2, col: 4 },
  { code: "DL", name: "Delhi", row: 2, col: 5 },
  { code: "SK", name: "Sikkim", row: 2, col: 7 },
  { code: "AR", name: "Arunachal Pradesh", row: 1, col: 8 },
  { code: "RJ", name: "Rajasthan", row: 3, col: 1 },
  { code: "UP", name: "Uttar Pradesh", row: 3, col: 5 },
  { code: "BR", name: "Bihar", row: 3, col: 6 },
  { code: "AS", name: "Assam", row: 3, col: 7 },
  { code: "NL", name: "Nagaland", row: 3, col: 8 },
  { code: "GJ", name: "Gujarat", row: 4, col: 1 },
  { code: "MP", name: "Madhya Pradesh", row: 4, col: 3 },
  { code: "JH", name: "Jharkhand", row: 4, col: 5 },
  { code: "WB", name: "West Bengal", row: 4, col: 6 },
  { code: "ML", name: "Meghalaya", row: 4, col: 7 },
  { code: "MN", name: "Manipur", row: 4, col: 8 },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu", row: 5, col: 1 },
  { code: "MH", name: "Maharashtra", row: 5, col: 2 },
  { code: "CG", name: "Chhattisgarh", row: 5, col: 4 },
  { code: "OD", name: "Odisha", row: 5, col: 5 },
  { code: "TR", name: "Tripura", row: 5, col: 7 },
  { code: "MZ", name: "Mizoram", row: 5, col: 8 },
  { code: "GA", name: "Goa", row: 6, col: 2 },
  { code: "TG", name: "Telangana", row: 6, col: 3 },
  { code: "AP", name: "Andhra Pradesh", row: 6, col: 4 },
  { code: "KA", name: "Karnataka", row: 7, col: 2 },
  { code: "TN", name: "Tamil Nadu", row: 7, col: 4 },
  { code: "PY", name: "Puducherry", row: 7, col: 5 },
  { code: "AN", name: "Andaman and Nicobar Islands", row: 7, col: 8 },
  { code: "KL", name: "Kerala", row: 8, col: 2 },
  { code: "LD", name: "Lakshadweep", row: 8, col: 1 },
];

export const INDIA_MAP_ROWS = 9;
export const INDIA_MAP_COLS = 9;

export function getStateTile(code: string): IndiaStateTile | null {
  return INDIA_STATE_TILES.find((tile) => tile.code === code) ?? null;
}

/** Heat level 0-4 for accessible tile shading (never colour alone). */
export function heatLevel(value: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}
