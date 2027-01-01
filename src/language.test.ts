import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { stampLines } from "./media/stamp";
import { clock, calendarDate } from "./standard";
import { localized } from "./messages";
const arabic = /\p{Script=Arabic}/u;
// Names and international terms that have no Arabic form in common use.
const terms = /MQSIO|WGS84|UTM|\d+[NS]|\b[XY]\b/g;
const at = new Date(2027, 0, 1, 15, 4, 5);
const empty = { project: "", stage: "", asset: "", location: null };
const location = { latitude: 24.7136, longitude: 46.6753, accuracy: 4 };
it("stamps Arabic only, apart from names and international terms", () => {
  for (const meta of [
    { ...empty },
    { ...empty, country: "Unavailable", city: "Unavailable" },
    { ...empty, location, country: "السعودية", city: "الرياض" },
    { ...empty, location: { ...location, latitude: 89 } },
  ]) {
    const text = stampLines(meta, at, true).join("\n");
    expect(text.replace(terms, "")).not.toMatch(/[A-Za-z]/);
    expect(text).toContain("المشروع");
    expect(text).toContain("المدينة");
  }
});
it("stamps English only", () => {
  const text = stampLines({ ...empty, location }, at).join("\n");
  expect(text).not.toMatch(arabic);
  expect(text).toContain("3:04:05 PM");
});
it("keeps typed values and the latitude, longitude order in an Arabic stamp", () => {
  const text = stampLines(
    { ...empty, project: "North Fence", asset: "A-001", location },
    at,
    true,
  ).join("\n");
  expect(text).toContain("\u2068North Fence\u2069");
  expect(text).toContain("\u2068A-001\u2069");
  // Otherwise the day number would join the Latin name before it.
  expect(text).toContain("\u2066MQSIO\u2069 · 1 يناير 2027");
  // Isolated left-to-right, so right-to-left text can never swap the numbers.
  expect(text).toContain("\u2066WGS84 24.713600, 46.675300\u2069");
});
it("writes dates and times in the app language, not the device language", () => {
  expect(calendarDate(at, false)).toBe("1 Jan 2027");
  expect(clock(at, false)).toBe("3:04:05 PM");
  expect(calendarDate(at, true)).toBe("1 يناير 2027");
  expect(clock(at, true)).toBe("3:04:05 م");
});
it("has Arabic for every message the app can show", () => {
  const files = [
    "App.tsx",
    "places.ts",
    "usePlaceNames.ts",
    "useGeolocation.ts",
    "storage.ts",
    "media/recording.ts",
    "messages.ts",
  ];
  const texts = files.flatMap((file) =>
    [
      ...readFileSync(`src/${file}`, "utf8").matchAll(
        /(?:new Error\(|setMessage\(|gpsError:|fail\(|stop\()\s*"([^"]+)"/g,
      ),
    ].map((match) => match[1]),
  );
  expect(texts.length).toBeGreaterThan(30);
  const general = localized("Some new browser error", true);
  expect(general).toMatch(arabic);
  expect(
    texts.filter(
      (text) => !arabic.test(text) && localized(text, true) === general,
    ),
  ).toEqual([]);
});
