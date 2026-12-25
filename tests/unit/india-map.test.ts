import { describe, expect, it } from "vitest";
import {
  getStateTile,
  heatLevel,
  INDIA_MAP_COLS,
  INDIA_MAP_ROWS,
  INDIA_STATE_TILES,
} from "../../src/lib/india-map";

describe("India state tile map", () => {
  it("covers all 36 states and union territories with unique codes", () => {
    expect(INDIA_STATE_TILES).toHaveLength(36);
    const codes = new Set(INDIA_STATE_TILES.map((tile) => tile.code));
    expect(codes.size).toBe(36);
  });

  it("places every tile inside the grid without overlapping", () => {
    const positions = new Set<string>();
    for (const tile of INDIA_STATE_TILES) {
      expect(tile.row).toBeGreaterThanOrEqual(0);
      expect(tile.row).toBeLessThan(INDIA_MAP_ROWS);
      expect(tile.col).toBeGreaterThanOrEqual(0);
      expect(tile.col).toBeLessThan(INDIA_MAP_COLS);
      const key = `${tile.row}:${tile.col}`;
      expect(positions.has(key)).toBe(false);
      positions.add(key);
    }
  });

  it("looks up a tile by state code", () => {
    expect(getStateTile("KA")?.name).toBe("Karnataka");
    expect(getStateTile("ZZ")).toBeNull();
  });

  it("computes heat levels without relying on colour alone", () => {
    expect(heatLevel(0, 100)).toBe(0);
    expect(heatLevel(10, 100)).toBe(1);
    expect(heatLevel(30, 100)).toBe(2);
    expect(heatLevel(60, 100)).toBe(3);
    expect(heatLevel(90, 100)).toBe(4);
    expect(heatLevel(5, 0)).toBe(0);
  });
});
