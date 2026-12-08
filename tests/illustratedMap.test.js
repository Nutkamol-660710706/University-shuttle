import assert from "node:assert/strict";
import test from "node:test";
import { route, stops } from "../Frontend/data.js";
import {
  createRouteProfile,
  getDistanceAlongRoute,
} from "../Frontend/utils/demoTrams.js";
import {
  getIllustratedMapPosition,
  getIllustratedStopPosition,
} from "../Frontend/utils/illustratedMap.js";

const routeProfile = createRouteProfile(route.path);

test("maps route stop positions onto the supplied illustrated map", () => {
  const firstStop = stops.find((stop) => stop.number === 1);
  const firstStopDistance = getDistanceAlongRoute(
    routeProfile,
    firstStop.position,
  );

  assert.deepEqual(getIllustratedMapPosition(routeProfile, stops, firstStopDistance), [
    150, 300,
  ]);
});

test("keeps tram positions on the illustrated route between distant stops", () => {
  const start = stops.find((stop) => stop.number === 6);
  const end = stops.find((stop) => stop.number === 7);
  const startDistance = getDistanceAlongRoute(routeProfile, start.position);
  const endDistance = getDistanceAlongRoute(routeProfile, end.position);
  const position = getIllustratedMapPosition(
    routeProfile,
    stops,
    (startDistance + endDistance) / 2,
  );

  assert.ok(position[0] < getIllustratedStopPosition(6)[0]);
  assert.ok(position[0] > getIllustratedStopPosition(7)[0]);
  assert.ok(position[1] < getIllustratedStopPosition(6)[1]);
  assert.ok(position[1] > getIllustratedStopPosition(7)[1]);
});

test("wraps tram positions around the illustrated route loop", () => {
  assert.deepEqual(
    getIllustratedMapPosition(routeProfile, stops, routeProfile.totalLength),
    getIllustratedStopPosition(1),
  );
  assert.equal(getIllustratedMapPosition(null, stops, 0), null);
});
