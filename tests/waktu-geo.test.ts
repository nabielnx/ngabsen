import { describe, expect, it } from "vitest";
import {
  formatJam, formatTanggalPanjang, hariKe, isTanggal, tambahHari, tanggalDalamBulan, tanggalJakarta, wibKeDate,
} from "@/lib/waktu";

describe("waktu Asia/Jakarta", () => {
  it("tanggal berganti pada 17:00 UTC (00:00 WIB)", () => {
    expect(tanggalJakarta(new Date("2026-12-06T16:59:59Z"))).toBe("2026-12-06");
    expect(tanggalJakarta(new Date("2026-12-06T17:00:00Z"))).toBe("2026-12-07");
  });
  it("formatJam dalam WIB", () => {
    expect(formatJam("2026-12-07T00:15:00Z")).toBe("07:15");
    expect(formatJam(null)).toBe("–");
  });
  it("wibKeDate", () => {
    expect(wibKeDate("2026-12-07", "07:15").toISOString()).toBe("2026-12-07T00:15:00.000Z");
  });
  it("kalender", () => {
    expect(hariKe("2026-12-06")).toBe(0);
    expect(formatTanggalPanjang("2026-12-07")).toBe("Senin, 7 Desember 2026");
    expect(tambahHari("2026-12-31", 1)).toBe("2027-01-01");
    expect(tanggalDalamBulan("2028-02")).toHaveLength(29);
    expect(isTanggal("2026-02-30")).toBe(false);
    expect(isTanggal("2026-02-28")).toBe(true);
  });
});
