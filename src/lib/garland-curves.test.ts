import { expect, it } from "vitest";
import { CURVES, curveClip, curveY, type CurveName } from "./garland-curves";

it.each(Object.keys(CURVES) as CurveName[])("%s stays inside its edge", (name) => {
  for (let i = 0; i <= 200; i++) {
    const y = curveY(name, i / 200);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(1);
  }
});

it("cuts a mirrored shape when flipped", () => {
  const first = (s: string) => s.match(/\* ([\d.]+)\)/)![1];
  expect(Number(first(curveClip("sweep", "top")))).toBeCloseTo(0.75);
  expect(Number(first(curveClip("sweep", "top", true)))).toBeCloseTo(0.62);
});
