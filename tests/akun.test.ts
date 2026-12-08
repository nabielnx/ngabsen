import { describe, expect, it } from "vitest";
import { normalisasiNoHp, normalisasiUsername, USERNAME_REGEX } from "@/lib/akun";

describe("normalisasiNoHp", () => {
  it.each([
    ["081234567890", "081234567890"],
    ["+62 812-3456-7890", "081234567890"],
    ["6281234567890", "081234567890"],
    ["81234567890", "081234567890"],
  ])("%s -> %s", (input, hasil) => expect(normalisasiNoHp(input)).toBe(hasil));

  it("bukan nomor HP -> null", () => {
    expect(normalisasiNoHp("budi")).toBeNull();
    expect(normalisasiNoHp("0812")).toBeNull();
  });
});

describe("username", () => {
  it("dinormalisasi huruf kecil", () => expect(normalisasiUsername("  Budi.S ")).toBe("budi.s"));
  it("regex", () => {
    expect(USERNAME_REGEX.test("budi.s")).toBe(true);
    expect(USERNAME_REGEX.test("bu")).toBe(false);
    expect(USERNAME_REGEX.test("budi santoso")).toBe(false);
  });
});
