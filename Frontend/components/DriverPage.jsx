import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock3,
  LogOut,
  Play,
  TrainFront,
  Users,
} from "lucide-react";
import * as driverApi from "../api/driver.js";
import TramMap from "./TramMap.jsx";
import { useDriverAuth } from "../hooks/useDriverAuth.js";
import { useTramData } from "../hooks/useTramData.js";
import { useWaitingStops } from "../hooks/useWaitingStops.js";
import {
  createRouteProfile,
  demoTramSpeedMetersPerSecond,
  getDemoPassengerCount,
  getDepartureAdvice,
  getUpcomingRouteStops,
} from "../utils/demoTrams.js";

function withReceivedAt(trip) {
  return trip ? { ...trip, receivedAt: performance.now() } : null;
}

export default function DriverPage() {
  const auth = useDriverAuth();
  const { stops, routes, isLoading: isRouteLoading, error: routeError } = useTramData();
  const [trip, setTrip] = useState(null);
  const [tripError, setTripError] = useState("");
  const [isTripLoading, setIsTripLoading] = useState(true);
  const [isTripUpdating, setIsTripUpdating] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [username, setUsername] = useState("Driver1");
  const [password, setPassword] = useState("");
  const [showAllStops, setShowAllStops] = useState(false);
  const [vehiclePassengerCount, setVehiclePassengerCount] = useState(null);
  const [tripClock, setTripClock] = useState(0);
  const mapRef = useRef(null);
  const loggedTripErrorRef = useRef("");
  const occupancyStopRef = useRef(null);
  const activeRoute = routes[0];
  const driverId = auth.driver?.id;
  const routeProfile = useMemo(
    () => createRouteProfile(activeRoute?.path),
    [activeRoute?.path],
  );
  const {
    waitingCounts,
    isLoading: isWaitingCountsLoading,
    error: waitingCountsError,
  } = useWaitingStops(null, 5_000);
  const upcomingStops = useMemo(() => {
    const elapsedSeconds = trip
      ? trip.elapsedSeconds +
        Math.max(0, (performance.now() - trip.receivedAt) / 1000)
      : 0;
    return getUpcomingRouteStops(
      routeProfile,
      activeRoute?.stops ?? [],
      elapsedSeconds * demoTramSpeedMetersPerSecond,
    );
  }, [activeRoute?.stops, routeProfile, trip, tripClock]);
  const nextStopNumber = upcomingStops[0]?.number ?? null;
  const visibleStops = showAllStops ? upcomingStops : upcomingStops.slice(0, 5);
  const departureAdvice = useMemo(
    () =>
      getDepartureAdvice(
        vehiclePassengerCount ?? 0,
        upcomingStops,
        waitingCounts,
      ),
    [upcomingStops, vehiclePassengerCount, waitingCounts],
  );
  const isDepartureAdviceReady =
    !isTripLoading &&
    !tripError &&
    !isRouteLoading &&
    !isWaitingCountsLoading &&
    !routeError &&
    !waitingCountsError &&
    vehiclePassengerCount !== null &&
    upcomingStops.length > 0;

  useEffect(() => {
    if (!trip) return undefined;
    const intervalId = window.setInterval(
      () => setTripClock((clock) => clock + 1),
      1000,
    );
    return () => window.clearInterval(intervalId);
  }, [trip?.startedAt]);

  useEffect(() => {
    if (!trip) {
      occupancyStopRef.current = null;
      setVehiclePassengerCount((count) => count ?? getDemoPassengerCount());
      return;
    }
    if (nextStopNumber === null) return;

    const stopKey = `${trip.startedAt ?? trip.receivedAt}:${nextStopNumber}`;
    if (occupancyStopRef.current === stopKey) return;

    occupancyStopRef.current = stopKey;
    setVehiclePassengerCount(getDemoPassengerCount());
  }, [nextStopNumber, trip?.startedAt]);

  useEffect(() => {
    if (!driverId) {
      setTrip(null);
      setIsTripLoading(false);
      return undefined;
    }

    let active = true;
    setIsTripLoading(true);

    async function loadTrip() {
      try {
        const result = await driverApi.getCurrentDriverTrip();
        if (!active) return;
        setTrip(withReceivedAt(result.trip));
        setTripError("");
        loggedTripErrorRef.current = "";
      } catch (loadError) {
        if (!active) return;
        if (loggedTripErrorRef.current !== loadError.message) {
          console.error("Unable to load current driver trip:", loadError);
          loggedTripErrorRef.current = loadError.message;
        }
        setTripError(loadError.message);
      } finally {
        if (active) setIsTripLoading(false);
      }
    }

    void loadTrip();
    const intervalId = window.setInterval(() => void loadTrip(), 3000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [driverId]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginError("");
    try {
      await auth.signIn({ username, password });
      setPassword("");
    } catch (error) {
      setLoginError(error.message);
    }
  }

  async function handleStartTrip() {
    setIsTripUpdating(true);
    setTripError("");
    try {
      const result = await driverApi.startDriverTrip();
      setTrip(withReceivedAt(result.trip));
    } catch (error) {
      setTripError(error.message);
    } finally {
      setIsTripUpdating(false);
    }
  }

  async function handleLogout() {
    setTripError("");
    try {
      if (trip) await driverApi.endDriverTrip();
      await auth.signOut();
      setTrip(null);
    } catch (error) {
      setTripError(error.message);
    }
  }

  return (
    <main className="driver-page">
      <header className="driver-topbar">
        <a className="brand" href="/" aria-label="กลับหน้ารถราง Silpatram">
          <span className="brand-mark">
            <TrainFront size={22} strokeWidth={2.2} />
          </span>
          <span className="brand-name">silpa<span>tram</span></span>
        </a>
        <span className="driver-page-label">พื้นที่คนขับ</span>
        {auth.driver && (
          <button
            className="driver-logout"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={15} />
            ออกจากระบบ
          </button>
        )}
      </header>

      {auth.isLoading ? (
        <div className="driver-login-state">กำลังตรวจสอบบัญชีคนขับ...</div>
      ) : !auth.driver ? (
        <section className="driver-login-card">
          <div className="driver-login-icon">
            <TrainFront size={24} />
          </div>
          <p className="eyebrow">DRIVER ACCESS</p>
          <h1>เข้าสู่ระบบคนขับ</h1>
          <p>ใช้บัญชีที่ได้รับมอบหมายเพื่อเข้าถึงหน้าควบคุมรถ</p>
          {(loginError || auth.error) && (
            <div className="driver-error" role="alert">
              {loginError || auth.error}
            </div>
          )}
          <form className="driver-login-form" onSubmit={handleLogin}>
            <label>
              <span>Username</span>
              <input
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            <button type="submit" disabled={!username || !password}>
              เข้าสู่ระบบ
            </button>
          </form>
        </section>
      ) : (
        <section className="driver-dashboard">
          <div className="driver-map-shell">
            {!isRouteLoading && activeRoute && (
              <TramMap
                stops={stops}
                route={activeRoute}
                selectedStopNumber={null}
                onSelectStop={() => {}}
                userLocation={null}
                isLocationTracking={false}
                mapRef={mapRef}
                tramDensities={[]}
                activeDriverTrip={trip}
                isDriverView
              />
            )}
          </div>
          <section className="driver-status-panel" aria-label="สถานะการเดินทาง">
            <div className="driver-status-heading">
              <span className="driver-vehicle-icon"><TrainFront size={20} /></span>
              <span>
                <strong>รถหมายเลข 1</strong>
                <small>
                  {trip
                    ? "กำลังเดินทาง · แสดงตำแหน่งบนแผนที่ผู้โดยสาร"
                    : "พร้อมเริ่มเดินทาง"}
                </small>
              </span>
            </div>
            <div className="driver-occupancy">
              <span className="driver-occupancy-icon"><Users size={16} /></span>
              <span className="driver-occupancy-copy">
                <strong>ผู้โดยสารบนรถ (จำลอง)</strong>
                <small>
                  {trip
                    ? "สุ่มใหม่เมื่อผ่านแต่ละป้าย"
                    : "จำลองจำนวนก่อนออกรถ"}
                </small>
              </span>
              <strong className="driver-occupancy-value">
                {vehiclePassengerCount ?? "—"}
                <small> / 20</small>
              </strong>
            </div>
            <div
              className={`driver-departure-advice ${
                trip
                  ? "is-traveling"
                  : isDepartureAdviceReady
                    ? departureAdvice.shouldDepart
                      ? "is-ready"
                      : "is-waiting"
                    : "is-pending"
              }`}
              role="status"
              aria-live="polite"
            >
              {trip ? (
                <>
                  <strong>กำลังเดินทาง</strong>
                  <small>รถเริ่มเที่ยวแล้ว คำแนะนำออกรถจะแสดงก่อนเริ่มเที่ยว</small>
                </>
              ) : tripError || waitingCountsError || routeError ? (
                <>
                  <strong>ยังคำนวณคำแนะนำไม่ได้</strong>
                  <small>{tripError || waitingCountsError || routeError}</small>
                </>
              ) : isDepartureAdviceReady ? (
                <>
                  <strong>
                    {departureAdvice.shouldDepart
                      ? "แนะนำให้ออกรถได้เลย"
                      : "แนะนำให้รอผู้โดยสารเพิ่ม"}
                  </strong>
                  <small>
                    รวม {departureAdvice.totalCount} คน: บนรถ{" "}
                    {vehiclePassengerCount} + รอ 5 ป้าย{" "}
                    {departureAdvice.waitingCount}
                  </small>
                </>
              ) : (
                <>
                  <strong>กำลังคำนวณคำแนะนำ...</strong>
                  <small>กำลังโหลดจำนวนผู้รอและข้อมูลเส้นทาง</small>
                </>
              )}
            </div>
            {isTripLoading && <small>กำลังตรวจสอบสถานะเที่ยวรถ...</small>}
            {(routeError || tripError) && (
              <small className="driver-error" role="alert">
                {tripError || routeError}
              </small>
            )}
            {!trip && (
              <button
                className="driver-trip-button"
                onClick={handleStartTrip}
                disabled={
                  isTripLoading ||
                  isTripUpdating ||
                  isRouteLoading ||
                  !activeRoute
                }
                type="button"
              >
                <Play size={16} />
                {isTripUpdating ? "กำลังบันทึก..." : "เริ่มเดินทาง"}
              </button>
            )}
            {trip && (
              <small className="driver-trip-note">
                <Clock3 size={13} />
                ตำแหน่งจำลองจะเคลื่อนที่ต่อจนออกจากระบบ
              </small>
            )}
          </section>
          <section
            className="driver-stops-panel"
            aria-label="จำนวนผู้แจ้งรอที่ป้ายด้านหน้า"
          >
            <header className="driver-stops-heading">
              <span>
                <strong>ผู้แจ้งรอตามป้ายด้านหน้า</strong>
                <small>สมาชิกแจ้งเอง · ไม่ใช่จำนวนผู้โดยสารทั้งหมด</small>
              </span>
              <Users size={17} aria-hidden="true" />
            </header>
            {waitingCountsError && (
              <small className="driver-stops-error" role="alert">
                {waitingCountsError}
              </small>
            )}
            {visibleStops.length > 0 ? (
              <ol className="driver-stops-list">
                {visibleStops.map((stop) => (
                  <li className="driver-stop-row" key={stop.number}>
                    <span className="driver-stop-number">{stop.number}</span>
                    <span className="driver-stop-name">{stop.name}</span>
                    <strong className="driver-stop-count">
                      {isWaitingCountsLoading
                        ? "—"
                        : waitingCounts[stop.number] ?? 0}
                      <small>คน</small>
                    </strong>
                  </li>
                ))}
              </ol>
            ) : (
              <small className="driver-stops-empty">
                {isRouteLoading ? "กำลังโหลดป้าย..." : "ไม่มีป้ายด้านหน้า"}
              </small>
            )}
            {upcomingStops.length > 5 && (
              <button
                className="driver-stops-toggle"
                type="button"
                aria-expanded={showAllStops}
                onClick={() => setShowAllStops((current) => !current)}
              >
                {showAllStops ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                {showAllStops
                  ? "ย่อรายการ"
                  : `ดูป้ายด้านหน้าทั้งหมด (${upcomingStops.length})`}
              </button>
            )}
          </section>
          {isRouteLoading && (
            <div className="driver-map-message">กำลังโหลดเส้นทาง...</div>
          )}
          {!isRouteLoading && !activeRoute && (
            <div className="driver-map-message" role="alert">
              {routeError || "ไม่พบเส้นทางที่เปิดใช้งาน"}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
