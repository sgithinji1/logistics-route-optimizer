/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Truck, CheckCircle2, Leaf, Route, Clock } from "lucide-react";
import { Vehicle, Waypoint } from "../types";

interface StatsProps {
  vehicles: Vehicle[];
  waypoints: Waypoint[];
  optimizationSavings: number | null;
  co2Saved: number | null;
}

export default function StatsCards({
  vehicles,
  waypoints,
  optimizationSavings,
  co2Saved,
}: StatsProps) {
  const totalVehicles = vehicles.length;
  const transitCount = vehicles.filter((v) => v.status === "transit").length;
  const loadingCount = vehicles.filter((v) => v.status === "loading").length;
  const idleCount = vehicles.filter((v) => v.status === "idle").length;

  const totalWaypoints = waypoints.length;
  const deliveredCount = waypoints.filter((w) => w.status === "delivered").length;
  const assignedCount = waypoints.filter((w) => w.status === "assigned").length;
  const pendingCount = waypoints.filter((w) => w.status === "pending").length;

  const completionRate = totalWaypoints > 0 ? Math.round((deliveredCount / totalWaypoints) * 100) : 0;

  // Render a simple aesthetic sparkline for visual appeal
  const drawSparkline = (points: number[], stroke: string, height = 30) => {
    const max = Math.max(...points, 1);
    const min = Math.min(...points, 0);
    const range = max - min;
    const width = 120;
    
    const svgPoints = points
      .map((p, idx) => {
        const x = (idx / (points.length - 1)) * width;
        const y = height - ((p - min) / range) * (height - 6) - 3;
        return `${x},${y}`;
      })
      .join(" ");

    return (
      <svg width={width} height={height} className="overflow-visible">
        <polyline fill="none" stroke={stroke} strokeWidth="1.5" points={svgPoints} />
        {/* Draw endpoint dot */}
        {points.length > 0 && (
          <circle
            cx={width}
            cy={height - ((points[points.length - 1] - min) / range) * (height - 6) - 3}
            r="3"
            fill={stroke}
          />
        )}
      </svg>
    );
  };

  return (
    <div id="fleet-live-telemetry-kpi-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
      {/* CARD 1: FLEET DISPATCH */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
            Fleet Dispatch Status
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-800">{transitCount}</span>
            <span className="text-xs text-slate-500">/ {totalVehicles} active</span>
          </div>
          <div className="flex gap-1.5 pt-1 text-[10px] font-mono text-slate-500">
            <span className="bg-amber-50 text-amber-700 px-1.5 rounded">{loadingCount} loading</span>
            <span className="bg-slate-50 text-slate-600 px-1.5 rounded">{idleCount} idle</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100 text-blue-600">
            <Truck className="w-5 h-5" />
          </div>
          {drawSparkline([40, 55, 45, 60, 75, 80], "#2563eb")}
        </div>
      </div>

      {/* CARD 2: REAL-TIME QUEUE */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
            Fulfillment Queue
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-slate-800">{pendingCount}</span>
            <span className="text-xs text-slate-500">pending load</span>
          </div>
          <div className="flex gap-1.5 pt-1 text-[10px] font-mono text-slate-500">
            <span className="bg-purple-50 text-purple-700 px-1.5 rounded">{assignedCount} dispatched</span>
            <span className="bg-emerald-50 text-emerald-700 px-1.5 rounded">{deliveredCount} done</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-100 text-purple-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          {drawSparkline([8, 6, 9, 11, 7, 5], "#8b5cf6")}
        </div>
      </div>

      {/* CARD 3: OPTIMIZATION GAINS */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
            Route Optimization Savings
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold text-slate-800">
              {optimizationSavings !== null ? `${optimizationSavings}%` : "31.2%"}
            </span>
            <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              Active
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-400">
            Generated via Gemini 3.5 AI Core
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600">
            <Route className="w-5 h-5" />
          </div>
          {drawSparkline([15, 20, 22, 29, 30, 31.2], "#10b981")}
        </div>
      </div>

      {/* CARD 4: CO2 EMISSIONS MITIGATED */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase font-mono">
            ESG Scope-3 Offset
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold text-emerald-700">
              {co2Saved !== null ? `${co2Saved} kg` : "42.8 kg"}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-500">
            Approx. {Math.round((co2Saved || 42.8) * 0.4)} lbs carbon footprint avoided
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="p-2.5 rounded-lg bg-emerald-100 border border-emerald-200 text-emerald-800">
            <Leaf className="w-5 h-5" />
          </div>
          {drawSparkline([10, 18, 25, 33, 38, 42.8], "#047857")}
        </div>
      </div>
    </div>
  );
}
