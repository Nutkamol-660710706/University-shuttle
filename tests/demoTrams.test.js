import assert from "node:assert/strict";
import test from "node:test";
import { route as campusRoute } from "../Frontend/data.js";
import {
  createRouteProfile,
  demoTramCount,
  getBearingAtDistance,
  getDemoPassengerCount,
  getDepartureAdvice,
  getDemoTravelTimeBetweenStops,
  getMockTramDensities,
  getNextDemoTramArrival,
  getDemoTramPositions,
  getPositionAtDistance,
  getUpcomingRouteStops,
} from "../Frontend/utils/demoTrams.js";

const loop = [
  [13.8, 100],
  [13.8, 100.001],
  [13.801, 100.001],
  [13.8, 100],
];

test("places demo trams at evenly spaced points around the loop", () => {
  const profile = createRouteProfile(loop);
  const trams = getDemoTramPositions(profile, 0);

  assert.equal(trams.length, demoTramCount);
  assert.deepEqual(trams[0].position, loop[0]);
  assert.equal(new Set(trams.map(({ position }) => position.join(","))).size, demoTramCount);
});

test("assigns randomized density categories to each demo tram", () => {
  const values = [0, 0.34, 0.68, 0.99, 0.5];
  const densities = getMockTramDensities(() => values.shift());

  assert.deepEqual(densities, [
    "empty",
    "moderate",
    "crowded",
    "crowded",
    "moderate",
  ]);
  assert.equal(densities.length, demoTramCount);
});

test("moves demo trams along the route and wraps at the loop end", () => {
  const profile = createRouteProfile(loop);
  const start = getDemoTramPositions(profile, 0)[0].position;
  const afterMove = getDemoTramPositions(profile, 20)[0].position;

  assert.notDeepEqual(afterMove, start);
  assert.deepEqual(
    getPositionAtDistance(profile, profile.totalLength),
    getPositionAtDistance(profile, 0),
  );
  assert.deepEqual(
    getPositionAtDistance(profile, -10),
    getPositionAtDistance(profile, profile.totalLength - 10),
  );
});

test("calculates the vehicle heading along the demo route", () => {
  const profile = createRouteProfile(loop);

  assert.ok(Math.abs(getBearingAtDistance(profile, 0) - 90) < 0.1);
  assert.ok(
    Math.abs(getBearingAtDistance(profile, profile.segments[0].length) - 0) <
      0.1,
  );
  assert.equal(getBearingAtDistance(null, 0), 0);
});

test("orders upcoming stops by distance ahead and wraps around the loop", () => {
  const profile = createRouteProfile(loop);
  const stops = [0, 10, 20, 30].map((distance, index) => ({
    number: index + 1,
    position: getPositionAtDistance(profile, distance),
  }));

  assert.deepEqual(
    getUpcomingRouteStops(profile, stops, 15).map(({ number }) => number),
    [3, 4, 1, 2],
  );
  assert.deepEqual(getUpcomingRouteStops(null, stops, 15), []);
});

test("lists the five campus stops ahead in route order", () => {
  const profile = createRouteProfile(campusRoute.path);
  const upcoming = getUpcomingRouteStops(profile, campusRoute.stops, 0);

  assert.deepEqual(
    upcoming.slice(0, 5).map(({ number }) => number),
    [2, 3, 4, 5, 6],
  );
  assert.equal(upcoming.length, campusRoute.stops.length - 1);
});

test("simulates a passenger count between zero and twenty", () => {
  assert.equal(getDemoPassengerCount(() => 0), 0);
  assert.equal(getDemoPassengerCount(() => 0.999999), 20);
});

test("recommends departure only when onboard and next-five-stop counts exceed ten", () => {
  const upcomingStops = Array.from({ length: 6 }, (_, index) => ({
    number: index + 1,
  }));
  const waitingCounts = {
    1: 2,
    2: 2,
    3: 2,
    4: 2,
    5: 2,
    6: 100,
  };

  assert.deepEqual(getDepartureAdvice(1, upcomingStops, waitingCounts), {
    waitingCount: 10,
    totalCount: 11,
    shouldDepart: true,
  });
  assert.deepEqual(getDepartureAdvice(0, upcomingStops, waitingCounts), {
    waitingCount: 10,
    totalCount: 10,
    shouldDepart: false,
  });
});

test("estimates the next demo tram arrival at a stop along the route", () => {
  const profile = createRouteProfile(loop);
  const stopPosition = getPositionAtDistance(profile, 6);
  const arrival = getNextDemoTramArrival(profile, 1, stopPosition);

  assert.deepEqual(getNextDemoTramArrival(profile, 0, loop[0]), {
    tramId: 1,
    seconds: 0,
  });
  assert.equal(arrival.tramId, 1);
  assert.ok(arrival.seconds > 0);
  assert.equal(getNextDemoTramArrival(profile, 0, [0, 0]), null);
});

test("estimates travel time between stops following the route loop", () => {
  const profile = createRouteProfile(loop);
  const start = getPositionAtDistance(profile, 5);
  const nextStop = getPositionAtDistance(profile, 17);
  const wrappedStop = getPositionAtDistance(profile, 2);

  assert.ok(
    Math.abs(getDemoTravelTimeBetweenStops(profile, start, nextStop) - 3) <
      1e-9,
  );
  assert.ok(
    getDemoTravelTimeBetweenStops(profile, start, wrappedStop) >
      getDemoTravelTimeBetweenStops(profile, start, nextStop),
  );
  assert.equal(getDemoTravelTimeBetweenStops(profile, start, [0, 0]), null);
});

test("closes open routes and rejects invalid geometry", () => {
  const profile = createRouteProfile(loop.slice(0, -1));

  assert.ok(profile.totalLength > 0);
  assert.equal(createRouteProfile([[13.8, 100], [NaN, 100]]), null);
});
