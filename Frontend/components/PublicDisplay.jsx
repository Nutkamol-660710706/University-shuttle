import { useEffect, useMemo, useState } from "react";
import { Clock3, TrainFront, Users } from "lucide-react";
import TramMap from "./TramMap.jsx";
import {
  createRouteProfile,
  demoPassengerDensityLabels,
  demoTramCount,
  demoTramSpeedMetersPerSecond,
  getDemoTramPositions,
  getDemoTravelTimeBetweenStops,
  getMockTramDensities,
  getPositionAtDistance,
  getUpcomingRouteStops,
} from "../utils/demoTrams.js";

const summaryStopNumber = 1;

function formatEta(seconds) {
  if (seconds === null) return "—";
  if (seconds < 1) return "ถึงป้าย";
  return `${Math.ceil(seconds / 60)} นาที`;
}

function formatClock(timestamp) {
  const date = new Date(timestamp);
  return {
    date: date.toLocaleDateString("th-TH", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    time: date.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
  };
}

export default function PublicDisplay({
  stops,
  routes,
  isLoading,
  error,
  activeTramTrips,
  activeTripError,
  isAuthLoading,
  onSignIn,
}) {
  const [now, setNow] = useState(Date.now);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [tramDensities] = useState(() => getMockTramDensities());
  const activeTrip = activeTramTrips.find((trip) => trip.tramNumber === 1);
  const activeRoute =
    routes.find((route) => route.id === activeTrip?.routeId) ?? routes[0];
  const summaryStop =
    stops.find((stop) => stop.number === summaryStopNumber) ??
    activeRoute?.stops?.find((stop) => stop.number === summaryStopNumber);
  const routeProfile = useMemo(
    () => createRouteProfile(activeRoute?.path),
    [activeRoute?.path],
  );
  const displayVehicles = useMemo(() => {
    if (!routeProfile) return [];

    return getDemoTramPositions(routeProfile, elapsedSeconds).map((tram) => {
      const currentTrip = activeTramTrips.find(
        (trip) => trip.tramNumber === tram.id,
      );
      const tripElapsedSeconds = currentTrip
        ? currentTrip.elapsedSeconds +
          Math.max(
            0,
            (performance.now() - (currentTrip.receivedAt ?? performance.now())) /
              1000,
          )
        : elapsedSeconds;
      const distance =
        tripElapsedSeconds * demoTramSpeedMetersPerSecond +
        (currentTrip
          ? 0
          : (routeProfile.totalLength * (tram.id - 1)) / demoTramCount);
      const position = currentTrip
        ? getPositionAtDistance(routeProfile, distance)
        : tram.position;
      const nextStop = getUpcomingRouteStops(
        routeProfile,
        activeRoute?.stops ?? stops,
        distance,
      )[0];

      return {
        ...tram,
        position,
        nextStop,
        etaSeconds: nextStop
          ? nextStop.distanceAhead / demoTramSpeedMetersPerSecond
          : null,
        summaryStopEtaSeconds:
          summaryStop && position
            ? getDemoTravelTimeBetweenStops(
                routeProfile,
                position,
                summaryStop.position,
              )
            : null,
        density: tramDensities[tram.id - 1],
        isTripActive: Boolean(currentTrip),
      };
    });
  }, [
    activeRoute?.stops,
    activeTramTrips,
    elapsedSeconds,
    routeProfile,
    summaryStop,
    stops,
    tramDensities,
    now,
  ]);
  const nextArrival = displayVehicles
    .filter((vehicle) => vehicle.summaryStopEtaSeconds !== null)
    .sort(
      (first, second) =>
        first.summaryStopEtaSeconds - second.summaryStopEtaSeconds,
    )[0];
  const clock = formatClock(now);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <main className="public-display">
      <header className="public-display-header">
        <div className="public-display-brand">
          <span className="public-display-logo" aria-hidden="true">
            <TrainFront size={25} strokeWidth={2.2} />
          </span>
          <span>
            <strong>University Shuttle</strong>
            <small>มหาวิทยาลัยศิลปากร สนามจันทร์</small>
          </span>
        </div>
        <div className="public-display-clock">
          <strong>{clock.time}</strong>
          <small>{clock.date}</small>
        </div>
        <div className="public-display-header-actions">
          <span className="public-display-gps">
            <span />
            GPS DEMO
          </span>
          <button
            className="public-display-login"
            type="button"
            onClick={onSignIn}
            disabled={isAuthLoading}
          >
            เข้าสู่ระบบ
          </button>
        </div>
      </header>

      <section className="public-display-summary" aria-label="สรุปภาพรวม">
        <article className="public-summary-card public-summary-next-arrival">
          <span className="public-summary-icon"><Clock3 size={19} /></span>
          <span className="public-summary-copy">
            <small>เวลารถคันถัดไปถึงป้าย</small>
            <strong>{formatEta(nextArrival?.summaryStopEtaSeconds ?? null)}</strong>
            <small>
              {summaryStop
                ? `ป้าย ${summaryStop.number} · ${summaryStop.name} · Demo`
                : `ไม่พบข้อมูลป้าย ${summaryStopNumber}`}
            </small>
          </span>
        </article>
        <article className="public-summary-card public-summary-next-vehicle">
          <span className="public-summary-icon"><TrainFront size={19} /></span>
          <span className="public-summary-copy">
            <small>รถคันถัดไป · ความหนาแน่น</small>
            <strong className="public-summary-vehicle-name">
              {nextArrival
                ? `SHUTTLE ${String(nextArrival.id).padStart(2, "0")}`
                : "—"}
            </strong>
            {nextArrival ? (
              <span className={`public-density-badge density-${nextArrival.density}`}>
                {demoPassengerDensityLabels[nextArrival.density]} · Demo
              </span>
            ) : (
              <small>ยังไม่มีข้อมูล ETA</small>
            )}
          </span>
        </article>
        <article className="public-summary-card public-summary-service">
          <span className="public-summary-icon"><Users size={19} /></span>
          <span className="public-summary-copy">
            <small>รถที่กำลังให้บริการ (รวม Demo)</small>
            <strong>
              {isLoading || error || !routeProfile ? "—" : displayVehicles.length}
              <span> คัน</span>
            </strong>
            <small>นับรถที่วิ่งบนเส้นทางจำลอง</small>
          </span>
        </article>
      </section>

      <section className="public-display-map-section" aria-label="แผนที่รถรับส่ง">
        <div className="public-section-heading">
          <div>
            <strong>แผนที่รถรับส่ง</strong>
            <small>แตะป้ายเพื่อดูชื่อ · ใช้ปุ่มซูมหรือลากแผนที่เพื่อดูใกล้ขึ้น</small>
          </div>
          <span className="public-map-legend">
            <span className="public-legend-stop" /> ป้าย
            <span className="public-legend-vehicle" /> รถ Demo
          </span>
        </div>
        <div className="public-display-map">
          {isLoading ? (
            <div className="public-display-map-message">กำลังโหลดแผนที่...</div>
          ) : error || !activeRoute || !routeProfile ? (
            <div className="public-display-map-message" role="alert">
              {error ||
                (activeRoute
                  ? "ข้อมูลเส้นทางไม่สมบูรณ์"
                  : "ไม่พบเส้นทางที่เปิดใช้งาน")}
            </div>
          ) : (
            <TramMap
              stops={stops}
              route={activeRoute}
              selectedStopNumber={null}
              onSelectStop={() => {}}
              userLocation={null}
              isLocationTracking={false}
              tramDensities={tramDensities}
              activeDriverTrip={activeTrip}
              isPublicView
            />
          )}
        </div>
      </section>

      <section className="public-display-arrivals" aria-label="รถและป้ายถัดไป">
        <div className="public-section-heading">
          <div>
            <strong>รถและป้ายถัดไป</strong>
            <small>ETA ตามตำแหน่งรถถึงป้ายถัดไปบนเส้นทาง</small>
          </div>
          <Clock3 size={20} aria-hidden="true" />
        </div>
        <div className="public-arrivals-table-wrap">
          <table className="public-arrivals-table">
            <thead>
              <tr>
                <th>รถ</th>
                <th>ป้ายถัดไป</th>
                <th>ETA</th>
                <th>ความหนาแน่น</th>
              </tr>
            </thead>
            <tbody>
              {displayVehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>
                    <strong>SHUTTLE {String(vehicle.id).padStart(2, "0")}</strong>
                    {vehicle.isTripActive && <small>เที่ยวรถ Active</small>}
                  </td>
                  <td>
                    {vehicle.nextStop
                      ? `${vehicle.nextStop.number}. ${vehicle.nextStop.name}`
                      : "—"}
                  </td>
                  <td className="public-arrival-eta">
                    {formatEta(vehicle.etaSeconds)}
                  </td>
                  <td>
                    <span className={`public-density-badge density-${vehicle.density}`}>
                      {demoPassengerDensityLabels[vehicle.density]}
                    </span>
                  </td>
                </tr>
              ))}
              {isLoading && (
                <tr>
                  <td colSpan="4">กำลังคำนวณ ETA...</td>
                </tr>
              )}
              {!isLoading && !error && displayVehicles.length === 0 && (
                <tr>
                  <td colSpan="4">ยังไม่มีข้อมูลรถและเส้นทาง</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="public-display-footer">
        <span>
          <span className="public-footer-dot" />
          {activeTripError
            ? "อัปเดตสถานะเที่ยวรถไม่สำเร็จ"
            : "สถานะเที่ยวรถอัปเดตอัตโนมัติทุก 3 วินาที"}
        </span>
        <span>ตำแหน่งรถและความหนาแน่นเป็นข้อมูล Demo ไม่ใช่ GPS หรือข้อมูลจริง</span>
      </footer>
    </main>
  );
}
