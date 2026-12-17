import test from "node:test";
import assert from "node:assert/strict";
import { calculateLayout, cropRect, PAPER } from "../src/layout.js";

test("40 x 50 cm produces six correctly overlapped A4 tiles", () => {
  const l = calculateLayout(40, 50);
  assert.equal(l.cols, 3);
  assert.equal(l.rows, 2);
  assert.equal(l.pages.length, 6);
  assert.equal(l.pages[1].x + PAPER.overlap, l.pages[0].width);
  assert.ok(Math.abs(l.pages.at(-1).x + l.tileWidth - 400) < 1e-8);
  assert.ok(Math.abs(l.pages.at(-1).y + l.tileHeight - 500) < 1e-8);
});
test("exact printable boundary fits one sheet; a larger image requires another", () => {
  assert.equal(calculateLayout(19.4, 28.1).pages.length, 1);
  assert.equal(calculateLayout(19.5, 28.1).cols, 2);
});
test("custom division preserves dimensions and respects A4 margins", () => {
  const l = calculateLayout(40, 50, 4, 3);
  assert.equal(l.pages.length, 12);
  assert.equal(l.tileWidth * l.cols - (l.cols - 1) * 5, 400);
  assert.equal(l.tileHeight * l.rows - (l.rows - 1) * 5, 500);
  assert.ok(l.tileWidth <= 194);
  assert.ok(l.tileHeight <= 281);
});
test("rejects impossible divisions, invalid measures and excessive page counts", () => {
  for (const args of [
    [40, 50, 1, 1],
    [NaN, 50],
    [0, 30],
    [301, 20],
    [300, 300],
    [40, 50, 2.5, 2],
    [40, 50, 10, 10],
  ])
    assert.throws(() => calculateLayout(...args));
});
test("wide and tall images are cropped without distortion and can be repositioned", () => {
  const centered = cropRect(1200, 600, 400, 400);
  assert.deepEqual(centered, { sx: 300, sy: 0, sw: 600, sh: 600 });
  assert.equal(cropRect(1200, 600, 400, 400, 1, 0).sx, 0);
  assert.equal(cropRect(1200, 600, 400, 400, 1, 1).sx, 600);
  const zoomed = cropRect(600, 1200, 400, 400, 2);
  assert.equal(zoomed.sw, 300);
  assert.equal(zoomed.sh, 300);
});
