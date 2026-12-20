import { describe, expect, it } from "vitest";
import { coverClass, formatDuration, initials, isArabic, scoreTone } from "./utils";
import { dictionaries } from "./i18n-dict";

describe("utils", () => {
  it("formats durations in both languages", () => {
    expect(formatDuration(45, "en")).toBe("45 min");
    expect(formatDuration(130, "en")).toBe("2h 10m");
    expect(formatDuration(120, "en")).toBe("2h");
    expect(formatDuration(45, "ar")).toBe("45 دقيقة");
  });
  it("builds initials and ignores titles", () => {
    expect(initials("Dr. Lina Haddad")).toBe("LH");
    expect(initials("Omar")).toBe("O");
  });
  it("grades scores", () => {
    expect(scoreTone(92)).toBe("good");
    expect(scoreTone(65)).toBe("ok");
    expect(scoreTone(30)).toBe("bad");
    expect(scoreTone(null)).toBe("none");
  });
  it("falls back to a default cover and detects Arabic", () => {
    expect(coverClass("unknown")).toBe(coverClass("indigo"));
    expect(isArabic("مرحبا")).toBe(true);
    expect(isArabic("hello")).toBe(false);
  });
});

describe("i18n", () => {
  it("has the same keys in Arabic and English", () => {
    expect(Object.keys(dictionaries.ar).sort()).toEqual(Object.keys(dictionaries.en).sort());
  });
  it("has no empty translations", () => {
    for (const dict of Object.values(dictionaries)) {
      for (const value of Object.values(dict)) expect(value.trim()).not.toBe("");
    }
  });
});
