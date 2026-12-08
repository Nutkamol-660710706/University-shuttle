import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  BusFront,
  CalendarDays,
  Clock3,
  Gauge,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import * as adminApi from "../api/admin.js";
import { useAdminAuth } from "../hooks/useAdminAuth.js";

function formatNumber(value) {
  return new Intl.NumberFormat("th-TH").format(value);
}

function AdminLogin({ auth }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoginError("");
    setIsSubmitting(true);
    try {
      await auth.signIn({ username, password });
      setPassword("");
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="admin-login-page">
      <a className="admin-login-home" href="/">
        SilpaTram
      </a>
      <section className="admin-login-card">
        <span className="admin-login-icon">
          <ShieldCheck size={25} />
        </span>
        <p className="admin-eyebrow">ADMIN ACCESS</p>
        <h1>เข้าสู่ระบบผู้ดูแล</h1>
        <p>ใช้บัญชี Admin ที่ได้รับอนุญาตเท่านั้น</p>
        {(loginError || auth.error) && (
          <div className="admin-error" role="alert">
            {loginError || auth.error}
          </div>
        )}
        <form className="admin-login-form" onSubmit={handleSubmit}>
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
          <button
            type="submit"
            disabled={isSubmitting || !username || !password}
          >
            {isSubmitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ Admin"}
          </button>
        </form>
      </section>
    </main>
  );
}

function MetricCard({ icon: Icon, label, value, detail, tone }) {
  return (
    <article className={`admin-metric-card ${tone ?? ""}`}>
      <span className="admin-metric-icon">
        <Icon size={19} aria-hidden="true" />
      </span>
      <span className="admin-metric-copy">
        <small>{label}</small>
        <strong>{value}</strong>
        <small>{detail}</small>
      </span>
    </article>
  );
}

function AnalyticsPanel({ title, subtitle, children, className = "" }) {
  return (
    <section className={`admin-panel ${className}`}>
      <div className="admin-panel-heading">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function HourlyChart({ data }) {
  const maximum = Math.max(...data.map((point) => point.value));

  return (
    <div
      className="admin-hourly-chart"
      role="img"
      aria-label="จำนวนผู้โดยสารแยกตามชั่วโมง"
    >
      {data.map((point) => (
        <div className="admin-hourly-column" key={point.hour}>
          <span className="admin-hourly-value">
            {point.value ? formatNumber(point.value) : ""}
          </span>
          <span
            className={`admin-hourly-bar ${
              point.value === maximum ? "is-peak" : ""
            }`}
            style={{ height: `${Math.max(3, (point.value / maximum) * 100)}%` }}
            title={`${point.hour}:00 · ${formatNumber(point.value)} คน`}
          />
          <small>{point.hour}</small>
        </div>
      ))}
    </div>
  );
}

function OccupancyDistribution({ data }) {
  const colors = {
    ว่าง: "empty",
    ปานกลาง: "moderate",
    หนาแน่น: "crowded",
  };

  return (
    <div className="admin-occupancy-content">
      <div className="admin-occupancy-stack" aria-label="สัดส่วนระดับความหนาแน่น">
        {data.map((item) => (
          <span
            key={item.label}
            className={`admin-occupancy-segment density-${colors[item.label]}`}
            style={{ width: `${item.value}%` }}
            title={`${item.label} ${item.value}%`}
          />
        ))}
      </div>
      <div className="admin-occupancy-legend">
        {data.map((item) => (
          <div key={item.label}>
            <span className={`admin-legend-dot density-${colors[item.label]}`} />
            <span>{item.label}</span>
            <strong>{item.value}%</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function SimpleBarList({ data }) {
  const maximum = Math.max(...data.map((item) => item.value));

  return (
    <div className="admin-simple-bar-list">
      {data.map((item) => (
        <div className="admin-simple-bar-row" key={item.label}>
          <span>{item.label}</span>
          <span className="admin-simple-bar-track">
            <span
              style={{ width: `${(item.value / maximum) * 100}%` }}
            />
          </span>
          <strong>
            {formatNumber(item.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

function AdminDashboard({ admin, auth }) {
  const [dashboard, setDashboard] = useState(null);
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    setIsDashboardLoading(true);
    adminApi
      .getAdminDashboard()
      .then(({ dashboard: result }) => {
        if (active) {
          setDashboard(result);
          setDashboardError("");
        }
      })
      .catch((error) => {
        if (active) {
          console.error("Unable to load admin dashboard:", error);
          setDashboardError(error.message);
        }
      })
      .finally(() => {
        if (active) setIsDashboardLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    setIsSigningOut(true);
    setDashboardError("");
    try {
      await auth.signOut();
    } catch (error) {
      setDashboardError(error.message);
    } finally {
      setIsSigningOut(false);
    }
  }

  const summary = dashboard?.summary;
  const serviceMetrics = useMemo(
    () =>
      summary
        ? [
            {
              label: "เที่ยวรถที่ให้บริการ",
              value: formatNumber(summary.serviceTrips),
              icon: BusFront,
            },
            {
              label: "เวลาเดินทางเฉลี่ยต่อรอบ",
              value: `${summary.averageTripMinutes} นาที`,
              icon: Clock3,
            },
            {
              label: "ความตรงต่อเวลา",
              value: `${summary.onTimeRate}%`,
              icon: Activity,
            },
            {
              label: "รถที่ให้บริการช่วงพีค",
              value: `${summary.vehiclesAtPeak} คัน`,
              icon: Gauge,
            },
          ]
        : [],
    [summary],
  );

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <a className="admin-brand" href="/">
          <span className="admin-brand-mark">
            <BusFront size={20} />
          </span>
          <span>SilpaTram <small>ADMIN</small></span>
        </a>
        <div className="admin-account">
          <span>{admin.fullName || admin.username}</span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            <LogOut size={15} />
            {isSigningOut ? "กำลังออก..." : "ออกจากระบบ"}
          </button>
        </div>
      </header>

      <div className="admin-content">
        <div className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">CAMPUS TRANSPORT OVERVIEW</p>
            <h1>Dashboard ผู้ดูแลระบบ</h1>
            <p>ภาพรวมการใช้บริการรถรับส่ง · {dashboard?.periodLabel ?? "7 วันที่ผ่านมา"}</p>
          </div>
          <span className="admin-demo-badge">
            <span />
            DEMO · ข้อมูลตัวอย่าง
          </span>
        </div>

        {(dashboardError || auth.error) && (
          <div className="admin-error admin-dashboard-error" role="alert">
            {dashboardError || auth.error}
          </div>
        )}
        {isDashboardLoading ? (
          <div className="admin-loading">กำลังโหลด Dashboard...</div>
        ) : !dashboard ? (
          <div className="admin-loading" role="alert">
            โหลดข้อมูล Dashboard ไม่สำเร็จ
          </div>
        ) : (
          <>
            <section className="admin-metrics-grid" aria-label="สรุปสถิติ">
              <MetricCard
                icon={Users}
                label="ผู้โดยสารรวม"
                value={formatNumber(summary.passengerCount)}
                detail="คน · ช่วงเวลาที่เลือก"
                tone="teal"
              />
              <MetricCard
                icon={Clock3}
                label="ช่วงหนาแน่นสูงสุด"
                value={summary.peakPeriod}
                detail={`${formatNumber(summary.peakPassengers)} คน`}
                tone="blue"
              />
              <MetricCard
                icon={AlertTriangle}
                label="เที่ยวรถหนาแน่น"
                value={formatNumber(summary.crowdedTrips)}
                detail={`${formatNumber(summary.overCapacityEvents)} ครั้งเกินความจุ`}
                tone="amber"
              />
              <MetricCard
                icon={Gauge}
                label="อัตราใช้ความจุเฉลี่ย"
                value={`${summary.averageOccupancyRate}%`}
                detail={`${formatNumber(summary.averagePassengersPerTrip)} คนเฉลี่ยต่อเที่ยว`}
                tone="purple"
              />
            </section>

            <div className="admin-analytics-grid">
              <AnalyticsPanel
                title="จำนวนผู้โดยสารแยกตามช่วงเวลา"
                subtitle="จำนวนผู้โดยสารรวมในแต่ละชั่วโมง"
              >
                <HourlyChart data={dashboard.hourlyPassengers} />
              </AnalyticsPanel>
              <AnalyticsPanel
                title="ระดับความหนาแน่นของรถ"
                subtitle={`${formatNumber(summary.crowdedTrips)} เที่ยวมีผู้โดยสารหนาแน่น`}
              >
                <OccupancyDistribution
                  data={dashboard.occupancyDistribution}
                />
                <div className="admin-capacity-note">
                  เกินความจุที่กำหนด
                  <strong>{formatNumber(summary.overCapacityEvents)} ครั้ง</strong>
                </div>
              </AnalyticsPanel>
            </div>

            <div className="admin-analytics-grid admin-comparison-grid">
              <AnalyticsPanel
                title="เปรียบเทียบวันจันทร์–ศุกร์"
                subtitle="จำนวนผู้โดยสารตามวันในสัปดาห์"
              >
                <SimpleBarList data={dashboard.weekdayComparison} />
              </AnalyticsPanel>
              <AnalyticsPanel
                title="วันเรียนเทียบกับวันหยุด"
                subtitle="จำนวนผู้โดยสารเฉลี่ยต่อวัน"
              >
                <SimpleBarList
                  data={dashboard.dayTypeComparison}
                />
                <div className="admin-peak-range">
                  <span>
                    <CalendarDays size={15} />
                    ช่วงคนน้อยสุด
                  </span>
                  <strong>
                    {summary.lowestPeriod} · {summary.lowestPassengers} คน
                  </strong>
                </div>
              </AnalyticsPanel>
            </div>

            <AnalyticsPanel
              title="สถิติรายป้ายรถรับส่ง"
              subtitle="ป้ายยอดนิยม ผู้โดยสารรอ และเวลาเฉลี่ย"
              className="admin-stop-panel"
            >
              <div className="admin-table-wrap">
                <table className="admin-stop-table">
                  <thead>
                    <tr>
                      <th>ป้าย</th>
                      <th>ขึ้นรถ</th>
                      <th>กำลังรอ</th>
                      <th>ลงรถ</th>
                      <th>เวลารอเฉลี่ย</th>
                      <th>สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.stopStats.map((stop) => (
                      <tr key={stop.stopNumber}>
                        <td>
                          <strong>ป้าย {stop.stopNumber}</strong>
                          <small>{stop.stopName}</small>
                        </td>
                        <td>{formatNumber(stop.boardings)}</td>
                        <td>{formatNumber(stop.waiting)}</td>
                        <td>{formatNumber(stop.alightings)}</td>
                        <td>{stop.averageWaitMinutes} นาที</td>
                        <td>
                          <span
                            className={`admin-status-badge ${
                              stop.crowded ? "is-crowded" : "is-normal"
                            }`}
                          >
                            {stop.crowded ? "หนาแน่น" : "ปกติ"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AnalyticsPanel>

            <AnalyticsPanel
              title="ประสิทธิภาพการเดินรถ"
              subtitle="จำนวนเที่ยว เวลาเดินทาง และความตรงต่อเวลา"
            >
              <div className="admin-service-metrics">
                {serviceMetrics.map(({ icon: Icon, label, value }) => (
                  <div key={label}>
                    <Icon size={17} aria-hidden="true" />
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            </AnalyticsPanel>

            <AnalyticsPanel
              title="ความต้องการใช้บริการเทียบกับจำนวนรถ"
              subtitle={`ผู้โดยสารตกค้างที่ป้าย ${summary.waitingPassengers} คน`}
            >
              <div className="admin-demand-list">
                {dashboard.demandSupply.map((item) => {
                  const shortfall = item.demand > item.capacity;
                  return (
                    <div className="admin-demand-row" key={item.period}>
                      <strong>{item.period}</strong>
                      <span className="admin-demand-bars">
                        <span
                          className={`admin-demand-bar ${
                            shortfall ? "is-short" : ""
                          }`}
                          style={{
                            width: `${Math.min(
                              100,
                              (item.demand /
                                Math.max(item.demand, item.capacity)) *
                                100,
                            )}%`,
                          }}
                        />
                      </span>
                      <span>{formatNumber(item.demand)} คน</span>
                      <span>{formatNumber(item.capacity)} ที่นั่ง</span>
                      <span>{item.vehicles} คัน</span>
                      <span>{item.waiting} รอ</span>
                      <span
                        className={`admin-status-badge ${
                          shortfall ? "is-crowded" : "is-normal"
                        }`}
                      >
                        {shortfall ? "รถไม่พอ" : "เพียงพอ"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="admin-supply-summary">
                <span>ช่วงรถไม่เพียงพอ {summary.undersuppliedPeriods} ช่วง</span>
                <span>ช่วงรถเกินความต้องการ {summary.oversuppliedPeriods} ช่วง</span>
              </div>
            </AnalyticsPanel>
          </>
        )}
      </div>
    </main>
  );
}

export default function AdminPage() {
  const auth = useAdminAuth();

  if (auth.isLoading) {
    return (
      <main className="admin-login-page">
        <div className="admin-loading">กำลังตรวจสอบบัญชี Admin...</div>
      </main>
    );
  }

  return auth.admin ? (
    <AdminDashboard admin={auth.admin} auth={auth} />
  ) : (
    <AdminLogin auth={auth} />
  );
}
