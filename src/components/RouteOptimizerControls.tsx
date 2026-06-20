/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Sparkles, Check, CheckSquare, Square, RefreshCw, AlertTriangle, Info, MapPin } from "lucide-react";
import { Vehicle, Waypoint, OptimizationResponse } from "../types";

interface RouteOptimizerControlsProps {
  vehicles: Vehicle[];
  waypoints: Waypoint[];
  onOptimize: (vehicleIds: string[], waypointIds: string[]) => Promise<void>;
  isLoading: boolean;
  optimalResult: OptimizationResponse | null;
  onResetSimulation: () => void;
}

export default function RouteOptimizerControls({
  vehicles,
  waypoints,
  onOptimize,
  isLoading,
  optimalResult,
  onResetSimulation,
}: RouteOptimizerControlsProps) {
  // Local checklists for active vehicle dispatch & destinations
  const [selectedVehicles, setSelectedVehicles] = useState<string[]>(
    vehicles.map((v) => v.id)
  );
  const [selectedWaypoints, setSelectedWaypoints] = useState<string[]>(
    waypoints.filter((w) => w.status === "pending").map((w) => w.id)
  );

  // Sync state if waypoints list increases or changes
  React.useEffect(() => {
    // Autoselect new pending waypoints
    const pendings = waypoints.filter((w) => w.status === "pending").map((w) => w.id);
    setSelectedWaypoints((prev) => {
      const merged = new Set([...prev, ...pendings]);
      return Array.from(merged).filter(id => waypoints.some(w => w.id === id));
    });
  }, [waypoints]);

  const toggleVehicle = (id: string) => {
    setSelectedVehicles((prev) =>
      prev.includes(id) ? prev.filter((vId) => vId !== id) : [...prev, id]
    );
  };

  const toggleWaypoint = (id: string) => {
    setSelectedWaypoints((prev) =>
      prev.includes(id) ? prev.filter((wId) => wId !== id) : [...prev, id]
    );
  };

  const selectAllWaypoints = () => {
    setSelectedWaypoints(waypoints.map((w) => w.id));
  };

  const selectNoneWaypoints = () => {
    setSelectedWaypoints([]);
  };

  const handleRunOptimization = () => {
    onOptimize(selectedVehicles, selectedWaypoints);
  };

  // Process stage simulator log lines during Gemini load
  const [logIndex, setLogIndex] = useState(0);
  const loadingSteps = [
    "Compiling cargo demands and metropolitan coordinates...",
    "Querying Gemini 3.5 routing operations core...",
    "Clustering waypoints by spatial density vectors...",
    "Verifying vehicle load capacities and fuel constraints...",
    "Constructing optimal sequence schedules...",
    "Polishing transit summaries..."
  ];

  React.useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isLoading) {
      setLogIndex(0);
      timer = setInterval(() => {
        setLogIndex((prev) => (prev + 1) % loadingSteps.length);
      }, 1400);
    }
    return () => clearInterval(timer);
  }, [isLoading]);

  return (
    <div id="fleet-optimization-console" className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 h-full flex flex-col justify-between space-y-4">
      {/* Title Header */}
      <div>
        <h2 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          AI Route Optimizer Engine
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Distribute deliveries among your active trucks using Gemini neural constraint matching.
        </p>
      </div>

      {/* DISPATCH TRUCKS MULTISELECT */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
            1. Fleet Dispatch Allocation ({selectedVehicles.length})
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[150px] overflow-y-auto pr-1">
          {vehicles.map((v) => {
            const isChecked = selectedVehicles.includes(v.id);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => toggleVehicle(v.id)}
                className={`flex items-start text-left p-2.5 rounded-lg border text-xs transition duration-150 ${
                  isChecked
                    ? "bg-slate-50 border-slate-300 text-slate-800"
                    : "bg-white border-slate-200 text-slate-400 hover:border-slate-300"
                }`}
              >
                <div className="mr-2.5 mt-0.5">
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate text-[11px] text-slate-700">{v.name}</div>
                  <div className="text-[10px] text-slate-400 flex items-center justify-between mt-0.5">
                    <span>Cap: {v.capacityKg}kg</span>
                    <span className="font-mono bg-slate-100 text-slate-600 px-1 rounded-sm scale-90 uppercase">
                      {v.cargoType}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* WAYPOINTS DEMAND SELECTION */}
      <div className="flex-1 flex flex-col min-h-[160px]">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
            2. Delivery Nodes Selection ({selectedWaypoints.length})
          </span>
          <div className="flex gap-2">
            <button
              onClick={selectAllWaypoints}
              className="text-[9.5px] font-bold text-indigo-600 hover:underline"
            >
              Select All
            </button>
            <span className="text-slate-300">|</span>
            <button
              onClick={selectNoneWaypoints}
              className="text-[9.5px] font-bold text-indigo-600 hover:underline"
            >
              Clear
            </button>
          </div>
        </div>

        {/* List of scrollable Waypoints to opt-in */}
        <div className="flex-1 overflow-y-auto max-h-[170px] border border-slate-100 rounded-lg p-1.5 space-y-1 bg-slate-50">
          {waypoints.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400">No waypoints defined. Click the map to create some!</div>
          ) : (
            waypoints.map((wp) => {
              const isChecked = selectedWaypoints.includes(wp.id);
              const isDelivered = wp.status === "delivered";

              return (
                <div
                  key={wp.id}
                  onClick={() => !isDelivered && toggleWaypoint(wp.id)}
                  className={`flex items-center justify-between p-1.5 rounded text-xs transition select-none ${
                    isDelivered
                      ? "bg-emerald-50 text-emerald-600 opacity-60 cursor-not-allowed"
                      : "cursor-pointer " + (isChecked ? "bg-white text-slate-800 shadow-3xs" : "text-slate-500 hover:bg-slate-100")
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div>
                      {isDelivered ? (
                        <span className="w-4 h-4 rounded bg-emerald-500 text-white flex items-center justify-center font-bold text-[9px]">✓</span>
                      ) : isChecked ? (
                        <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-slate-300" />
                      )}
                    </div>
                    <div className="truncate min-w-0">
                      <span className="font-mono bg-slate-100 px-1 py-0.5 rounded text-[9.5px] mr-1.5 text-slate-600">
                        {wp.id}
                      </span>
                      <span className="font-medium text-[11px] truncate">{wp.name}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400">{wp.demandVolume}kg</span>
                    <span
                      className={`text-[9px] px-1 rounded uppercase font-mono font-bold ${
                        wp.priority === "high"
                          ? "bg-rose-50 text-rose-600"
                          : wp.priority === "medium"
                          ? "bg-amber-50 text-amber-600"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {wp.priority[0]}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* DYNAMIC PROGRESS INDICATOR OR FINAL RESULTS */}
      {isLoading ? (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 flex flex-col items-center justify-center text-center space-y-2 animate-pulse">
          <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />
          <div className="text-xs font-semibold text-indigo-900 font-mono">
            Deploying Gemini Route Master...
          </div>
          <div className="text-[10.5px] text-indigo-700 italic px-2 min-h-[32px]">
            &ldquo;{loadingSteps[logIndex]}&rdquo;
          </div>
        </div>
      ) : optimalResult ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
            <span className="font-bold text-slate-800 text-[11px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Optimization Audited Result
            </span>
            <span className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
              Route Saved +{optimalResult.savingsPercent}%
            </span>
          </div>

          {/* Graphical Before/After representation */}
          <div className="space-y-1 bg-white p-2 rounded border border-slate-100">
            <div className="flex items-center justify-between text-[10px] text-slate-500">
              <span className="flex items-center gap-1">Unoptimized Index Sequence</span>
              <span className="font-mono">{optimalResult.distanceBeforeKm} km</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div className="bg-slate-300 h-full rounded-full" style={{ width: "100%" }} />
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-700 font-semibold mt-1">
              <span className="flex items-center gap-1 text-slate-800">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Gemini Clustered Loops
              </span>
              <span className="font-mono text-blue-600">{optimalResult.distanceAfterKm} km</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-1000"
                style={{ width: `${(optimalResult.distanceAfterKm / (optimalResult.distanceBeforeKm || 1)) * 100}%` }}
              />
            </div>
          </div>

          <div className="text-[10.5px] text-slate-600 leading-relaxed bg-white rounded border border-slate-100 p-2 italic">
            &ldquo;{optimalResult.explanation}&rdquo;
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-800 flex items-start gap-1.5">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            Select vehicles and your delivery drops, then run the optimization engine to schedule operations.
          </div>
        </div>
      )}

      {/* OPERATIONS SUBMIT PANEL */}
      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          onClick={onResetSimulation}
          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-slate-600 text-xs font-semibold flex items-center justify-center gap-1.5 transition shrink-0"
          title="Reset Simulation Coordinates"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Reset Map
        </button>
        <button
          type="button"
          disabled={isLoading || selectedVehicles.length === 0 || selectedWaypoints.length === 0}
          onClick={handleRunOptimization}
          className={`flex-1 py-2 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-sm ${
            isLoading || selectedVehicles.length === 0 || selectedWaypoints.length === 0
              ? "bg-slate-300 text-slate-500 cursor-not-allowed border-transparent"
              : "bg-slate-900 border border-slate-800 hover:bg-slate-800 text-white"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Dispatch optimized
        </button>
      </div>
    </div>
  );
}
