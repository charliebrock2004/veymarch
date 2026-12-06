import assert from "node:assert/strict";
import test from "node:test";
import { Colliders } from "./collide.ts";

test("scoped circles and boxes and a base circle push probes out", () => {
  const colliders = new Colliders();
  const zone = colliders.scoped("a");
  zone.circle(0, 0, 1);
  zone.box(24, 0, 2, 2);
  colliders.circle(48, 0, 1);

  assert.notDeepEqual(colliders.resolve(0, 0, 0.5), { x: 0, z: 0 });
  assert.notDeepEqual(colliders.resolve(24, 0, 0.5), { x: 24, z: 0 });
  assert.notDeepEqual(colliders.resolve(48, 0, 0.5), { x: 48, z: 0 });
});

test("drop removes only colliders owned by the tag", () => {
  const colliders = new Colliders();
  const zone = colliders.scoped("a");
  zone.circle(0, 0, 1);
  zone.box(24, 0, 2, 2);
  colliders.circle(48, 0, 1);

  colliders.drop("a");

  assert.deepEqual(colliders.resolve(0, 0, 0.5), { x: 0, z: 0 });
  assert.deepEqual(colliders.resolve(24, 0, 0.5), { x: 24, z: 0 });
  assert.notDeepEqual(colliders.resolve(48, 0, 0.5), { x: 48, z: 0 });
});

test("drop for a missing tag is a no-op", () => {
  const colliders = new Colliders();
  colliders.scoped("a").circle(0, 0, 1);

  colliders.drop("missing");

  assert.notDeepEqual(colliders.resolve(0, 0, 0.5), { x: 0, z: 0 });
});
