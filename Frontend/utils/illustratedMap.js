import { getDistanceAlongRoute } from "./demoTrams.js";

const stopPositions = {
  1: [150, 300],
  2: [370, 302],
  3: [555, 324],
  4: [757, 324],
  5: [977, 323],
  6: [1275, 313],
  7: [1129, 128],
  8: [1019, 168],
  9: [1055, 247],
  10: [1288, 348],
  11: [1095, 346],
  12: [786, 347],
  14: [399, 345],
  15: [94, 347],
  16: [277, 593],
  17: [340, 679],
  18: [606, 646],
  19: [477, 483],
};

const routeLegs = {
  "6-7": [
    [1275, 313],
    [1281, 270],
    [1280, 220],
    [1260, 170],
    [1235, 135],
    [1190, 128],
    [1129, 128],
  ],
  "7-8": [
    [1129, 128],
    [1094, 133],
    [1065, 148],
    [1019, 168],
  ],
  "8-9": [
    [1019, 168],
    [1040, 182],
    [1055, 204],
    [1055, 247],
  ],
  "9-10": [
    [1055, 247],
    [1055, 300],
    [1140, 320],
    [1240, 320],
    [1288, 348],
  ],
  "15-16": [
    [94, 347],
    [275, 347],
    [277, 470],
    [277, 593],
  ],
  "16-17": [
    [277, 593],
    [282, 640],
    [340, 679],
  ],
  "17-18": [
    [340, 679],
    [450, 678],
    [550, 658],
    [606, 646],
  ],
  "18-19": [
    [606, 646],
    [607, 570],
    [570, 520],
    [477, 483],
  ],
  "19-1": [
    [477, 483],
    [420, 440],
    [350, 408],
    [280, 365],
    [150, 300],
  ],
};

export function getIllustratedStopPosition(stopNumber) {
  return stopPositions[stopNumber] ?? null;
}

function getPointAlongPolyline(points, progress) {
  const segmentLengths = points.slice(1).map(([x, y], index) => {
    const [startX, startY] = points[index];
    return Math.hypot(x - startX, y - startY);
  });
  const totalLength = segmentLengths.reduce((sum, length) => sum + length, 0);
  let remainingLength = totalLength * progress;

  for (let index = 0; index < segmentLengths.length; index += 1) {
    const segmentLength = segmentLengths[index];
    if (remainingLength <= segmentLength || index === segmentLengths.length - 1) {
      const segmentProgress =
        segmentLength === 0 ? 0 : remainingLength / segmentLength;
      const [startX, startY] = points[index];
      const [endX, endY] = points[index + 1];
      return [
        startX + (endX - startX) * segmentProgress,
        startY + (endY - startY) * segmentProgress,
      ];
    }
    remainingLength -= segmentLength;
  }

  return points.at(-1);
}

export function getIllustratedMapPosition(routeProfile, stops, distance) {
  if (
    !routeProfile?.totalLength ||
    !Array.isArray(stops) ||
    !Number.isFinite(distance)
  ) {
    return null;
  }

  const routeStops = stops
    .map((stop) => ({
      number: stop.number,
      distance: getDistanceAlongRoute(routeProfile, stop.position),
    }))
    .filter(
      (stop) =>
        Number.isFinite(stop.distance) &&
        getIllustratedStopPosition(stop.number),
    )
    .sort((first, second) => first.distance - second.distance);
  if (routeStops.length < 2) return null;

  const currentDistance =
    ((distance % routeProfile.totalLength) + routeProfile.totalLength) %
    routeProfile.totalLength;

  for (let index = 0; index < routeStops.length; index += 1) {
    const start = routeStops[index];
    const end = routeStops[(index + 1) % routeStops.length];
    const startDistance = start.distance;
    const endDistance =
      end.distance <= startDistance
        ? end.distance + routeProfile.totalLength
        : end.distance;
    const normalizedDistance =
      currentDistance < startDistance
        ? currentDistance + routeProfile.totalLength
        : currentDistance;

    if (
      normalizedDistance < startDistance ||
      normalizedDistance > endDistance
    ) {
      continue;
    }

    const progress =
      endDistance === startDistance
        ? 0
        : (normalizedDistance - startDistance) /
          (endDistance - startDistance);
    const routePath =
      routeLegs[`${start.number}-${end.number}`] ??
      [
        getIllustratedStopPosition(start.number),
        getIllustratedStopPosition(end.number),
      ];
    return getPointAlongPolyline(routePath, progress);
  }

  return null;
}
