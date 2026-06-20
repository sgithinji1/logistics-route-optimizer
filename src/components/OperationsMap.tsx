/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { MapPin, Truck, AlertTriangle, ShieldAlert, CloudRain, Plus, Navigation } from "lucide-react";
import { Waypoint, Vehicle, IncidentAlert } from "../types";

interface OperationsMapProps {
  depot: Waypoint;
  waypoints: Waypoint[];
  vehicles: Vehicle[];
  incidents: IncidentAlert[];
  selectedVehicleId: string | null;
  onSelectVehicle: (id: string | null) => void;
  onAddWaypoint: (newWp: Partial<Waypoint>) => void;
}

export default function OperationsMap({
  depot,
  waypoints,
  vehicles,
  incidents,
  selectedVehicleId,
  onSelectVehicle,
  onAddWaypoint,
}: OperationsMapProps) {
  // Map dimensions for SVG
  const width = 800;
  const height = 550;

  // Bounding box for San Francisco coordinate projection
  const minLng = -122.515;
  const maxLng = -122.380;
  const minLat = 37.735;
  const maxLat = 37.818;

  const mapLngToX = (lng: number) => {
    const ratio = (lng - minLng) / (maxLng - minLng);
    return 35 + ratio * (width - 70);
  };

  const mapLatToY = (lat: number) => {
    const ratio = (lat - minLat) / (maxLat - minLat);
    return height - 35 - ratio * (height - 70); // invert Y
  };

  // Convert SVG coordinates back to Geo-Coordinates for clicks
  const mapXYToLatLng = (x: number, y: number) => {
    const ratioLng = (x - 35) / (width - 70);
    const lng = minLng + ratioLng * (maxLng - minLng);

    const ratioLat = (height - 35 - y) / (height - 70);
    const lat = minLat + ratioLat * (maxLat - minLat);

    return { lat: parseFloat(lat.toFixed(5)), lng: parseFloat(lng.toFixed(5)) };
  };

  // Track map clicks for creating a custom delivery waypoint
  const [clickCoords, setClickCoords] = useState<{ x: number; y: number; lat: number; lng: number } | null>(null);
  const [wpName, setWpName] = useState("");
  const [wpVolume, setWpVolume] = useState("500");
  const [wpPriority, setWpPriority] = useState<"low" | "medium" | "high">("medium");

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    // Avoid modal closures
    const target = e.target as SVGElement;
    if (target.closest(".no-click-trigger")) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * width;
    const y = ((e.clientY - rect.top) / rect.height) * height;

    const geo = mapXYToLatLng(x, y);
    setClickCoords({ x, y, lat: geo.lat, lng: geo.lng });
    setWpName(`Fulfillment Loc #${Math.floor(100 + Math.random() * 900)}`);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clickCoords || !wpName) return;

    onAddWaypoint({
      name: wpName,
      latitude: clickCoords.lat,
      longitude: clickCoords.lng,
      priority: wpPriority,
      demandVolume: Number(wpVolume) || 400,
      address: `SF Coordinates (${clickCoords.lat}, ${clickCoords.lng})`,
      timeWindow: "10:00 - 14:00",
      status: "pending",
    });

    setClickCoords(null);
    setWpName("");
    setWpVolume("500");
  };

  // Preset Thoroughfare Roads in San Francisco Bay Area (for operational layout context)
  const roads = [
    // Geary Blvd (West-to-East)
    { from: { lat: 37.7780, lng: -122.4820 }, to: { lat: 37.7940, lng: -122.4010 }, name: "Geary Blvd" },
    // Highway 101/Van Ness
    { from: { lat: 37.7502, lng: -122.4312 }, to: { lat: 37.8037, lng: -122.4368 }, name: "Hwy 101 Link" },
    // Market Street
    { from: { lat: 37.7608, lng: -122.4350 }, to: { lat: 37.7940, lng: -122.4010 }, name: "Market St Corridor" },
    // Mission Street link
    { from: { lat: 37.7599, lng: -122.4148 }, to: { lat: 37.7785, lng: -122.3892 }, name: "Mission Arterial" },
    // Embarcadero Waterfront
    { from: { lat: 37.8080, lng: -122.4177 }, to: { lat: 37.7749, lng: -122.4194 }, name: "Embarcadero waterfront" },
    // Route to Sunset
    { from: { lat: 37.7550, lng: -122.4862 }, to: { lat: 37.7608, lng: -122.4350 }, name: "Sunset Hwy Segment" },
    // Route from Depot Hub to Financial District
    { from: { lat: 37.7749, lng: -122.4194 }, to: { lat: 37.7940, lng: -122.4010 }, name: "Hub Connection" },
  ];

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  return (
    <div id="fleet-live-radar-view" className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm relative overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
            Live Fleet Dispatch Radar
          </h2>
          <p className="text-xs text-slate-500">
            Real-time GPS tracker. Click anywhere on the grid map to add standard cargo delivery targets.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Waypoint
          </span>
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Delivered
          </span>
          <span className="flex items-center gap-1 text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
            <Truck className="w-3.5 h-3.5 text-blue-600" /> Vehicle
          </span>
        </div>
      </div>

      {/* SVG Canvas Map Wrapper */}
      <div className="relative flex-1 bg-sky-50 rounded-lg border border-slate-100 overflow-hidden select-none min-h-[420px]">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid slice"
          onClick={handleMapClick}
          className="cursor-crosshair w-full h-full"
        >
          {/* WATER BACKGROUND DEFINED ALREADY via bg-sky-50 */}

          {/* LAND PENINSULA OUTLINE (white-to-gray map overlay) */}
          <polygon
            points={`
              10,${height - 10} 
              50,${height * 0.7} 
              30,${height * 0.4} 
              80,${height * 0.15} 
              150,${height * 0.08} 
              250,${height * 0.02} 
              300,${height * 0.1}
              410,${height * 0.12} 
              480,${height * 0.11} 
              520,${height * 0.16} 
              580,${height * 0.2} 
              610,${height * 0.3} 
              600,${height * 0.45} 
              640,${height * 0.55} 
              690,${height * 0.61} 
              790,${height * 0.72} 
              790,${height - 10}
            `}
            fill="#f8fafc"
            stroke="#e2e8f0"
            strokeWidth="2.5"
            className="transition-all duration-300"
          />

          {/* GRID LAYOUT FOR INDUSTRIAL COMMAND STYLE */}
          <g opacity="0.06">
            {Array.from({ length: 15 }).map((_, i) => (
              <line
                key={`h-${i}`}
                x1="0"
                y1={(height / 15) * i}
                x2={width}
                y2={(height / 15) * i}
                stroke="#1e293b"
                strokeWidth="1"
              />
            ))}
            {Array.from({ length: 20 }).map((_, i) => (
              <line
                key={`v-${i}`}
                x1={(width / 20) * i}
                y1="0"
                x2={(width / 20) * i}
                y2={height}
                stroke="#1e293b"
                strokeWidth="1"
              />
            ))}
          </g>

          {/* ROAD THOROUGHFARES PATHS */}
          <g>
            {roads.map((road, idx) => {
              const x1 = mapLngToX(road.from.lng);
              const y1 = mapLatToY(road.from.lat);
              const x2 = mapLngToX(road.to.lng);
              const y2 = mapLatToY(road.to.lat);
              return (
                <g key={`road-${idx}`}>
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#cbd5e1"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity="0.85"
                  />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#ffffff"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    opacity="0.9"
                  />
                </g>
              );
            })}
          </g>

          {/* ACTIVE SELECTED VEHICLE ROUTE TRACE (POLYLINES ON MAP) */}
          {selectedVehicle && selectedVehicle.currentRoute && selectedVehicle.currentRoute.length > 1 && (
            <g>
              {selectedVehicle.currentRoute.map((stopId, idx, arr) => {
                if (idx === arr.length - 1) return null;
                const nextId = arr[idx + 1];

                const sLoc = stopId === "DEP-01" ? depot : waypoints.find((w) => w.id === stopId);
                const eLoc = nextId === "DEP-01" ? depot : waypoints.find((w) => w.id === nextId);

                if (!sLoc || !eLoc) return null;

                const sx = mapLngToX(sLoc.longitude);
                const sy = mapLatToY(sLoc.latitude);
                const ex = mapLngToX(eLoc.longitude);
                const ey = mapLatToY(eLoc.latitude);

                const isCurrentActiveSegment = idx === selectedVehicle.routeIndex - 1;

                return (
                  <g key={`route-line-${selectedVehicle.id}-${idx}`}>
                    {/* Shadow pulse */}
                    <line
                      x1={sx}
                      y1={sy}
                      x2={ex}
                      y2={ey}
                      stroke={isCurrentActiveSegment ? "#3b82f6" : "#6366f1"}
                      strokeWidth={isCurrentActiveSegment ? "4.5" : "3"}
                      strokeLinecap="round"
                      opacity={isCurrentActiveSegment ? "0.9" : "0.55"}
                      strokeDasharray={isCurrentActiveSegment ? undefined : "6 4"}
                    />
                    {isCurrentActiveSegment && (
                      <line
                        x1={sx}
                        y1={sy}
                        x2={ex}
                        y2={ey}
                        stroke="#ffffff"
                        strokeWidth="1.5"
                        strokeDasharray="5 5"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* ROUTE ALLOCATIONS UNDER OTHER ACTIVE VEHICLES */}
          {vehicles.map((v) => {
            if (v.id === selectedVehicleId || v.status !== "transit" || v.currentRoute.length <= 1) return null;
            return v.currentRoute.map((stopId, idx, arr) => {
              if (idx === arr.length - 1) return null;
              const nextId = arr[idx + 1];
              const sLoc = stopId === "DEP-01" ? depot : waypoints.find((w) => w.id === stopId);
              const eLoc = nextId === "DEP-01" ? depot : waypoints.find((w) => w.id === nextId);

              if (!sLoc || !eLoc) return null;

              return (
                <line
                  key={`inactive-v-route-${v.id}-${idx}`}
                  x1={mapLngToX(sLoc.longitude)}
                  y1={mapLatToY(sLoc.latitude)}
                  x2={mapLngToX(eLoc.longitude)}
                  y2={mapLatToY(eLoc.latitude)}
                  stroke="#94a3b8"
                  strokeWidth="1.5"
                  opacity="0.25"
                  strokeDasharray="4 4"
                />
              );
            });
          })}

          {/* DEPOT CENTRAL HUB PIN */}
          <g transform={`translate(${mapLngToX(depot.longitude)}, ${mapLatToY(depot.latitude)})`}>
            {/* Animated anchor ring */}
            <circle r="14" fill="none" stroke="#2563eb" strokeWidth="2" opacity="0.3" className="animate-ping" />
            <circle r="9" fill="#2563eb" className="stroke-white stroke-2 shadow" />
            <polygon points="-4,-4 4,-4 4,4 -4,4" fill="#ffffff" />
          </g>

          {/* ROAD INCIDENTS (Danger zones) */}
          {incidents.map((inc) => {
            const ix = mapLngToX(inc.longitude);
            const iy = mapLatToY(inc.latitude);
            const isHigh = inc.severity === "high";

            return (
              <g key={inc.id} transform={`translate(${ix}, ${iy})`} className="cursor-help">
                <circle
                  r={isHigh ? "24" : "18"}
                  fill={isHigh ? "#ef4444" : "#f59e0b"}
                  opacity="0.12"
                  className="animate-pulse"
                />
                <circle
                  r={isHigh ? "12" : "9"}
                  fill={isHigh ? "#fee2e2" : "#fef3c7"}
                  stroke={isHigh ? "#ef4444" : "#f59e0b"}
                  strokeWidth="1.5"
                />
                {inc.type === "weather" ? (
                  <CloudRain className={`w-3.5 h-3.5 absolute -top-1.5 -left-1.5 ${isHigh ? "text-red-600" : "text-amber-600"}`} />
                ) : (
                  <AlertTriangle className={`w-3.5 h-3.5 absolute -top-1.5 -left-1.5 ${isHigh ? "text-red-600" : "text-amber-600"}`} />
                )}
              </g>
            );
          })}

          {/* WAYPOINT TARGET PINS */}
          {waypoints.map((wp) => {
            const wx = mapLngToX(wp.longitude);
            const wy = mapLatToY(wp.latitude);

            const isHighPriority = wp.priority === "high";
            const isDelivered = wp.status === "delivered";
            const isAssigned = wp.status === "assigned";

            let pinColor = "#3b82f6"; // pending (royal blue)
            if (isDelivered) pinColor = "#10b981"; // green
            else if (isAssigned) pinColor = "#8b5cf6"; // purple

            return (
              <g
                key={wp.id}
                transform={`translate(${wx}, ${wy})`}
                className="cursor-pointer transition-transform duration-200 hover:scale-125 no-click-trigger"
              >
                {/* Priority alert ripple ring */}
                {isHighPriority && !isDelivered && (
                  <circle r="12" fill="none" stroke="#ef4444" strokeWidth="1.5" opacity="0.4" className="animate-ping" />
                )}

                {/* Pin Stem path */}
                <path
                  d="M0,0 C-4,-8 -5,-15 0,-18 C5,-15 4,-8 0,0 Z"
                  fill={pinColor}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {/* Center Core Dot */}
                <circle
                  cy="-12"
                  r={isHighPriority ? "3" : "2"}
                  fill={isHighPriority && !isDelivered ? "#ef4444" : "#ffffff"}
                />

                {/* Brief label text */}
                <text
                  y="8"
                  textAnchor="middle"
                  className="font-mono text-[8.5px] font-bold text-slate-700 bg-white/95 px-1 rounded shadow"
                  style={{ pointerEvents: "none" }}
                >
                  {wp.id}
                </text>
              </g>
            );
          })}

          {/* LIVE SIMULATED FLEET TRUCKS */}
          {vehicles.map((v) => {
            const vx = mapLngToX(v.longitude);
            const vy = mapLatToY(v.latitude);
            const isSelected = v.id === selectedVehicleId;

            // Heading angle calculation based on next destination
            let angle = 0;
            if (v.status === "transit" && v.currentRoute[v.routeIndex]) {
              const targetId = v.currentRoute[v.routeIndex];
              const target = targetId === "DEP-01" ? depot : waypoints.find((w) => w.id === targetId);
              if (target) {
                const dy = mapLatToY(target.latitude) - vy;
                const dx = mapLngToX(target.longitude) - vx;
                angle = Math.atan2(dy, dx) * (180 / Math.PI);
              }
            }

            return (
              <g
                key={v.id}
                transform={`translate(${vx}, ${vy})`}
                onClick={(e) => {
                  e.stopPropagation(); // preserve select
                  onSelectVehicle(isSelected ? null : v.id);
                }}
                className="cursor-pointer no-click-trigger"
              >
                {/* Selection Ring */}
                {isSelected && (
                  <circle r="18" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeDasharray="3 2" className="animate-spin" />
                )}

                {/* Tooltip background pulse or state light */}
                <circle
                  r="11"
                  fill={v.status === "transit" ? "#dbeafe" : "#f3f4f6"}
                  stroke={isSelected ? "#2563eb" : "#475569"}
                  strokeWidth="1.5"
                />

                {/* Rotated Cargo truck vector arrow */}
                <g transform={`rotate(${angle})`}>
                  <Truck className={`w-4 h-4 absolute -top-2 -left-2 ${isSelected ? "text-blue-600" : "text-slate-700"}`} />
                </g>

                {/* Short Indicator text badge */}
                <g transform="translate(0, -18)">
                  <rect
                    x="-20"
                    y="-6"
                    width="40"
                    height="12"
                    rx="3"
                    fill={isSelected ? "#1e3a8a" : "#334155"}
                    className="stroke-white stroke-[0.5]"
                  />
                  <text
                    textAnchor="middle"
                    y="3"
                    className="font-mono text-[7.5px] font-bold text-white"
                  >
                    {v.id.replace("TRK-", "")}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Floating click warning notice */}
        <div className="absolute bottom-2.5 left-2.5 bg-slate-900/85 backdrop-blur-sm text-white px-2.5 py-1 rounded text-[10px] font-mono flex items-center gap-1.5 pointer-events-none shadow">
          <Navigation className="w-3 h-3 text-sky-400 rotate-45" /> Map Centered: SF Peninsula Grid
        </div>

        {/* MODAL OVERLAY: CREATE DYNAMIC CUSTOM WAYPOINT POPUP */}
        {clickCoords && (
          <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4 z-25 no-click-trigger">
            <div className="bg-white rounded-lg border border-slate-200 shadow-xl p-4 w-full max-w-sm">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                  <Plus className="w-4 h-4 text-blue-600" /> Dispatch New Cargo Point
                </span>
                <button
                  type="button"
                  onClick={() => setClickCoords(null)}
                  className="text-slate-400 hover:text-slate-600 font-bold text-sm"
                >
                  &times;
                </button>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Location / Store Name</label>
                  <input
                    type="text"
                    required
                    value={wpName}
                    onChange={(e) => setWpName(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Weight Volume (kg)</label>
                    <input
                      type="number"
                      min="50"
                      max="3000"
                      required
                      value={wpVolume}
                      onChange={(e) => setWpVolume(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Contract Integrity</label>
                    <select
                      value={wpPriority}
                      onChange={(e) => setWpPriority(e.target.value as any)}
                      className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-blue-500"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                    </select>
                  </div>
                </div>

                <div className="bg-slate-50 p-2 rounded text-[10px] text-slate-500 font-mono space-y-0.5">
                  <div>Target Lat: {clickCoords.lat}</div>
                  <div>Target Lng: {clickCoords.lng}</div>
                </div>

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setClickCoords(null)}
                    className="px-3 py-1.5 rounded text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded text-xs text-white bg-blue-600 hover:bg-blue-700 font-semibold transition"
                  >
                    Add to Fleet Target
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {incidents.length > 0 && (
        <div className="mt-3 bg-rose-50 border border-rose-100 rounded-lg p-2.5 flex items-start gap-2 animate-pulse">
          <ShieldAlert className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
          <div className="text-[11px] text-rose-800 leading-normal">
            <span className="font-bold">Active Roadway Alerts:</span> Road delay alerts detected at {incidents.length} location(s). Rerouting software overrides active.
          </div>
        </div>
      )}
    </div>
  );
}
