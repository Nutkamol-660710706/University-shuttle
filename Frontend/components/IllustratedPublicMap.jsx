import { useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";
import campusMapImage from "../assets/campus-shuttle-map.png";
import {
  getIllustratedMapPosition,
  getIllustratedStopPosition,
} from "../utils/illustratedMap.js";

const mapWidth = 1366;
const mapHeight = 768;

export default function IllustratedPublicMap({
  stops,
  routeProfile,
  vehicles,
}) {
  const [selectedStopNumber, setSelectedStopNumber] = useState(null);
  const [zoom, setZoom] = useState(1);
  const selectedStop = stops.find(
    (stop) => stop.number === selectedStopNumber,
  );
  const selectedStopPosition = selectedStop
    ? getIllustratedStopPosition(selectedStop.number)
    : null;

  return (
    <div className="public-illustrated-map">
      <div className="public-illustrated-map-viewport">
        <div
          className="public-illustrated-map-canvas"
          style={{ transform: `scale(${zoom})` }}
        >
          <img
            className="public-illustrated-map-image"
            src={campusMapImage}
            alt="แผนที่เส้นทางรถรางและป้ายรถภายในมหาวิทยาลัยศิลปากร"
            draggable="false"
          />
          <svg
            className="public-illustrated-map-overlay"
            viewBox={`0 0 ${mapWidth} ${mapHeight}`}
            aria-label="ตำแหน่งรถรับส่งที่กำลังเคลื่อนที่"
          >
            {stops.map((stop) => {
              const position = getIllustratedStopPosition(stop.number);
              if (!position) return null;

              return (
                <g
                  key={stop.number}
                  className="public-illustrated-stop-target"
                  role="button"
                  tabIndex={0}
                  aria-label={`ป้าย ${stop.number}: ${stop.name}`}
                  onClick={() =>
                    setSelectedStopNumber((current) =>
                      current === stop.number ? null : stop.number,
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedStopNumber(stop.number);
                    }
                  }}
                >
                  <circle cx={position[0]} cy={position[1]} r="20" />
                  <title>ป้าย {stop.number}: {stop.name}</title>
                </g>
              );
            })}
            {vehicles.map((vehicle) => {
              const position = getIllustratedMapPosition(
                routeProfile,
                stops,
                vehicle.routeDistanceMeters,
              );
              if (!position) return null;

              return (
                <g
                  key={vehicle.id}
                  className="public-illustrated-tram"
                  transform={`translate(${position[0]} ${position[1]})`}
                  aria-label={`รถรับส่ง Demo ${vehicle.id}`}
                >
                  <rect
                    className="public-illustrated-tram-label"
                    x="-17"
                    y="-23"
                    width="34"
                    height="14"
                    rx="6"
                  />
                  <text x="0" y="-13">
                    D{vehicle.id}
                  </text>
                  <rect
                    className="public-illustrated-tram-body"
                    x="-14"
                    y="-7"
                    width="28"
                    height="16"
                    rx="5"
                  />
                  <rect
                    className="public-illustrated-tram-window"
                    x="-7"
                    y="-4"
                    width="14"
                    height="5"
                    rx="1"
                  />
                  <circle cx="-8" cy="10" r="2.5" />
                  <circle cx="8" cy="10" r="2.5" />
                </g>
              );
            })}
          </svg>
          {selectedStop && selectedStopPosition && (
            <div
              className="public-illustrated-stop-popup"
              style={{
                left: `${(selectedStopPosition[0] / mapWidth) * 100}%`,
                top: `${(selectedStopPosition[1] / mapHeight) * 100}%`,
              }}
            >
              <span>
                ป้าย {selectedStop.number}: {selectedStop.name}
              </span>
              <button
                type="button"
                aria-label="ปิดรายละเอียดป้าย"
                onClick={() => setSelectedStopNumber(null)}
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className="public-illustrated-map-controls" aria-label="ควบคุมแผนที่">
        <button
          type="button"
          aria-label="ซูมเข้า"
          disabled={zoom >= 1.8}
          onClick={() =>
            setZoom((current) => Math.min(1.8, current + 0.2))
          }
        >
          <ZoomIn size={18} />
        </button>
        <button
          type="button"
          aria-label="ซูมออก"
          disabled={zoom <= 1}
          onClick={() =>
            setZoom((current) => Math.max(1, current - 0.2))
          }
        >
          <ZoomOut size={18} />
        </button>
      </div>
    </div>
  );
}
