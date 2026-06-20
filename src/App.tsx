/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from "react";
import {
  Truck,
  MapPin,
  AlertTriangle,
  Flame,
  Thermometer,
  ShieldAlert,
  Sliders,
  CheckCircle2,
  Navigation,
  Activity,
  User,
  Zap,
  Info,
  Shield,
  Key,
  Lock,
  Unlock,
  RefreshCw,
} from "lucide-react";
import { Vehicle, Waypoint, IncidentAlert, OptimizationResponse, SecurityTransferPlan, CargoType } from "./types";
import OperationsMap from "./components/OperationsMap";
import StatsCards from "./components/StatsCards";
import RouteOptimizerControls from "./components/RouteOptimizerControls";
import SecurityTransferControl from "./components/SecurityTransferControl";
import HiredTruckMarketplace from "./components/HiredTruckMarketplace";

export default function App() {
  // Centralized client state
  const [depot, setDepot] = useState<Waypoint | null>(null);
  const [waypoints, setWaypoints] = useState<Waypoint[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [incidents, setIncidents] = useState<IncidentAlert[]>([]);
  const [securityPlans, setSecurityPlans] = useState<SecurityTransferPlan[]>([]);

  // Selected vehicle for deep telemetry visualization
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>("TRK-101");

  // Route optimization engine state
  const [isLoading, setIsLoading] = useState(false);
  const [optimalResult, setOptimalResult] = useState<OptimizationResponse | null>(null);
  const [notification, setNotification] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Manual incident form state
  const [incType, setIncType] = useState<"accident" | "congestion" | "weather">("congestion");
  const [incMessage, setIncMessage] = useState("");
  const [incLat, setIncLat] = useState("37.778");
  const [incLng, setIncLng] = useState("-122.425");
  const [incSeverity, setIncSeverity] = useState<"low" | "medium" | "high">("medium");

  // Dynamic security OTP input state
  const [typedAuthCode, setTypedAuthCode] = useState("");

  // Fetch current fleet state from central backend
  const fetchFleetState = useCallback(async () => {
    try {
      const res = await fetch("/api/fleet");
      if (!res.ok) throw new Error("Failed to pull telematics");
      const data = await res.json();
      setDepot(data.depot);
      setWaypoints(data.waypoints);
      setVehicles(data.vehicles);
      setIncidents(data.incidents);
      setSecurityPlans(data.securityPlans || []);
    } catch (err) {
      console.error("Autonomous telematics pull failed:", err);
    }
  }, []);

  // Poll fleet state every 1.5 seconds for real-time truck position updates
  useEffect(() => {
    fetchFleetState();
    const interval = setInterval(fetchFleetState, 1500);
    return () => clearInterval(interval);
  }, [fetchFleetState]);

  // Expose convenient locating functions into Chrome DevTools window context as senior dev features
  useEffect(() => {
    (window as any).inspectFleet = () => {
      console.clear();
      console.log("%c--- 🚛 LOGISTICS AUTOMATED OPERATIONS DISPATCH CENTER ---", "color: #4f46e5; font-size: 14px; font-weight: bold; font-family: monospace;");
      console.table(vehicles.map(v => ({
        "Truck ID": v.id,
        "Carrier Name": v.name,
        "Driver": v.driver,
        "Status": v.status,
        "Latitude": v.latitude,
        "Longitude": v.longitude,
        "Spec Approval": v.cargoType,
        "Hired Contract": v.isHired ? "YES" : "NO",
        "Owner": v.ownerName || "Autonomous Grid Corp"
      })));
      console.log("%c💡 Run `locateTruck('TRK-ID')` (e.g. locateTruck('HIRE-501')) to draw live tracking pathways and lock coordinates!", "color: #0d9488; font-weight: bold; font-family: monospace;");
      return "Logistics telemetry dumped.";
    };

    (window as any).locateTruck = (id: string) => {
      const match = vehicles.find(v => v.id.toLowerCase() === id.toLowerCase() || v.name.toLowerCase().includes(id.toLowerCase()));
      if (match) {
        setSelectedVehicleId(match.id);
        const mapEl = document.getElementById("fleet-live-radar-view");
        if (mapEl) mapEl.scrollIntoView({ behavior: "smooth" });
        console.log(`%c🎯 [GPS FOCAL MATCH] Target ${match.id} identified. GPS coordinate feed: [${match.latitude.toFixed(5)}, ${match.longitude.toFixed(5)}]`, "color: #2563eb; font-weight: bold;");
        return `GPS Match successful. Focused map viewport onto ${match.id}.`;
      } else {
        console.warn(`[GPS DISPATCH ERROR] No asset on grid matches query or ID "${id}"`);
        return `Target key "${id}" not found.`;
      }
    };
  }, [vehicles]);

  useEffect(() => {
    console.log(
      "%c💡 [Logistics Dispatch Engine Client Log]: Open Chrome DevTools (Press F12 / right-click inspect) and type `inspectFleet()` or `locateTruck('HIRE-501')` to query, focus, and audit rig telemetry coordinates dynamically!",
      "color: #4f46e5; background: #eef2ff; border: 1px solid #c7d2fe; padding: 6px 10px; border-radius: 4px; font-weight: bold; font-family: sans-serif;"
    );
  }, []);

  // Show status-alerts helper
  const triggerNotification = (type: "success" | "error", text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 5000);
  };

  // Add waypoint via map clicks
  const handleAddWaypoint = async (partialWp: Partial<Waypoint>) => {
    try {
      const res = await fetch("/api/waypoints/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(partialWp),
      });

      if (!res.ok) throw new Error("Could not register geolocation point");
      const data = await res.json();
      setWaypoints((prev) => [...prev, data.waypoint]);
      triggerNotification("success", `Cargo delivery request registered for: ${data.waypoint.name}`);
    } catch (err: any) {
      triggerNotification("error", err.message || "Failed to catalog waypoint");
    }
  };

  // Run Route Optimization via server-side Gemini Core
  const handleRouteOptimization = async (vehicleIds: string[], waypointIds: string[]) => {
    if (vehicleIds.length === 0 || waypointIds.length === 0) return;
    setIsLoading(true);
    setOptimalResult(null);

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activeVehicleIds: vehicleIds,
          activeWaypointIds: waypointIds,
        }),
      });

      if (!res.ok) throw new Error("Neural dispatch algorithm reject.");
      const data: OptimizationResponse = await res.json();
      setOptimalResult(data);
      triggerNotification(
        "success",
        `Fleet schedules updated. Savings: ${data.savingsPercent}% distance savings computed!`
      );
      // Immediately pull fresh state to reflect assignments
      await fetchFleetState();
    } catch (err: any) {
      triggerNotification("error", err.message || "Route optimization failure");
    } finally {
      setIsLoading(false);
    }
  };

  // Reset simulation states
  const handleResetSimulation = async () => {
    try {
      const res = await fetch("/api/fleet/reset", { method: "POST" });
      if (!res.ok) throw new Error("Reset rejected by core");
      setOptimalResult(null);
      await fetchFleetState();
      triggerNotification("success", "Fleet coordinates and orders reset successfully.");
    } catch (err: any) {
      triggerNotification("error", "Failed to reset: " + err.message);
    }
  };

  // Authorize dynamic transshipment transfer plan between any means of transport
  const handleAuthorizeTransfer = async (sourceId: string, targetId: string, volume: number) => {
    try {
      const res = await fetch("/api/security/authorize-transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceVehicleId: sourceId,
          targetVehicleId: targetId,
          volumeKg: volume,
        }),
      });

      if (!res.ok) throw new Error("Could not authorize high-security transfer");
      const data = await res.json();
      await fetchFleetState();
      triggerNotification(
        "success",
        `🔒 Transfer pre-cleared. OTP: ${data.plan.authCode}. Co-locate vessels to complete.`
      );
    } catch (err: any) {
      triggerNotification("error", err.message || "Failed to authorize security transfer");
    }
  };

  // Submit electronic cargo OTP seal code
  const handleVerifyUnlock = async (vId: string, passcode: string) => {
    try {
      const res = await fetch("/api/security/submit-unlock-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: vId, passcode }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Dynamic security unlock failed");
      }
      await fetchFleetState();
      triggerNotification("success", `🔓 OTP Verification Successful. Cargo doors unlocked safely.`);
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Force remote immobilization / lockdown on an asset due to hijack risk
  const handleToggleLockdown = async (vId: string) => {
    try {
      const res = await fetch("/api/security/toggle-lockdown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: vId }),
      });

      if (!res.ok) throw new Error("Server rejected remote lockdown request");
      const data = await res.json();
      await fetchFleetState();
      triggerNotification(
        data.lockdownEnabled ? "error" : "success",
        data.lockdownEnabled
          ? `🛑 Vehicle ${vId} immobilized. Engine kill feed sequence active.`
          : `✅ Vehicle ${vId} mobilization restored successfully.`
      );
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Re-secure seal & dismiss unauthorized proximity warnings
  const handleReSecureSeal = async (vId: string) => {
    try {
      const res = await fetch("/api/security/re-secure-seal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId: vId }),
      });

      if (!res.ok) throw new Error("Server rejected re-securing request");
      await fetchFleetState();
      triggerNotification("success", `🔒 Cargo container re-sealed. Next-turn dynamic passcode generated.`);
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Hire specialized truck contract depending on goods specification
  const handleHireTruck = async (truckId: string) => {
    try {
      const res = await fetch("/api/hire/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ truckId }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to contract hired vehicle.");
      }

      await fetchFleetState();
      triggerNotification("success", "🚚 External operator deployed. Assign route coordinates in routing dashboard!");
    } catch (err: any) {
      triggerNotification("error", err.message);
      throw err;
    }
  };

  // Pay owner operator settled rates
  const handlePayoutOwner = async (vehicleId: string) => {
    try {
      const res = await fetch("/api/hire/payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId }),
      });

      if (!res.ok) throw new Error("Could not disburse secure escrow payment.");
      const data = await res.json();
      await fetchFleetState();
      triggerNotification("success", `💰 Settle Direct-Deposit Complete! Disbursed KSh ${data.paidAmount.toLocaleString()} to operator.`);
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Return and dismiss hired truck from service
  const handleDismissTruck = async (vehicleId: string) => {
    try {
      const res = await fetch("/api/hire/dismiss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vehicleId }),
      });

      if (!res.ok) throw new Error("Could not discharge contracted asset.");
      await fetchFleetState();
      triggerNotification("success", "✅ Contract successfully archived. Return truck payload to partner network.");
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Inject Custom Road Hazard Alert
  const handleInjectIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incMessage) return;

    try {
      const res = await fetch("/api/incidents/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: incType,
          message: incMessage,
          latitude: parseFloat(incLat),
          longitude: parseFloat(incLng),
          severity: incSeverity,
        }),
      });

      if (!res.ok) throw new Error("Failure creating roadway hazard records");
      setIncMessage("");
      await fetchFleetState();
      triggerNotification("success", `Traffic Incident injected onto delivery grid!`);
    } catch (err: any) {
      triggerNotification("error", err.message || "Incident injection failed");
    }
  };

  // Clear Road Alerts
  const handleClearIncidents = async () => {
    try {
      const res = await fetch("/api/incidents/clear", { method: "POST" });
      if (!res.ok) throw new Error("Could not clear alerts");
      await fetchFleetState();
      triggerNotification("success", "Road congestion overrides disabled.");
    } catch (err: any) {
      triggerNotification("error", err.message);
    }
  };

  // Find Highlighted Vehicle details
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* GLOBAL HEADER BAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-4xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2 rounded-lg shadow-sm">
              <Navigation className="w-6 h-6 rotate-45 animate-pulse" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Logistics Route Optimizer
                <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold uppercase font-mono border border-indigo-100">
                  v3.1 Core
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                Logistics command console with real-time positional simulations & Gemini neural routing dispatch.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
              <span className="text-xs font-mono font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-1 rounded">
                Telemetry Rate: 1.5s
              </span>
            </div>

            <button
              onClick={handleResetSimulation}
              className="text-xs border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg transition font-medium"
            >
              Reset Console
            </button>
          </div>
        </div>
      </header>

      {/* NOTIFICATIONS HUB POPUP */}
      {notification && (
        <div className="fixed top-16 right-4 z-50 animate-bounce max-w-md shadow-lg border rounded-lg p-3 flex items-start gap-2.5 bg-slate-900 text-white border-slate-800">
          {notification.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-500 mt-0.5 shrink-0" />
          )}
          <div className="text-xs">{notification.text}</div>
        </div>
      )}

      {/* PRIMARY DASHBOARD LAYOUT */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-4 space-y-4">
        {/* TOP ROW: LOGISTICS METRICS STATS CARDS */}
        {depot && (
          <StatsCards
            vehicles={vehicles}
            waypoints={waypoints}
            optimizationSavings={optimalResult ? optimalResult.savingsPercent : null}
            co2Saved={optimalResult ? optimalResult.co2SavedKg : null}
          />
        )}

        {/* REGION 2: RADAR MAP & NEURAL CONTROLLER PANEL */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* MAP WRAPPER (8 Columns wide on desktop) */}
          <div className="lg:col-span-8 h-full min-h-[500px]">
            {depot && (
              <OperationsMap
                depot={depot}
                waypoints={waypoints}
                vehicles={vehicles}
                incidents={incidents}
                selectedVehicleId={selectedVehicleId}
                onSelectVehicle={setSelectedVehicleId}
                onAddWaypoint={handleAddWaypoint}
              />
            )}
          </div>

          {/* DISPATCH CONTROLLER LOGS (4 Columns wide on desktop) */}
          <div className="lg:col-span-4 h-full min-h-[500px]">
            {depot && (
              <RouteOptimizerControls
                vehicles={vehicles}
                waypoints={waypoints}
                onOptimize={handleRouteOptimization}
                isLoading={isLoading}
                optimalResult={optimalResult}
                onResetSimulation={handleResetSimulation}
              />
            )}
          </div>
        </div>

        {/* REGION 3: DETAILED FLEET TELEMETRY & AD-HOC ROAD OVERLAYS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* FLEET INVENTORY SELECTOR (Col Span 2) */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-emerald-600" />
                  Active Fleet Operations & Telemetry
                </h3>
                <p className="text-[11px] text-slate-500">
                  Select a live truck to inspect cargo conditions, exact coordinate trails, and driver metrics.
                </p>
              </div>
            </div>

            {/* List Table of active Vehicles */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold text-[10px] uppercase font-mono tracking-wider">
                    <th className="py-2.5 px-3">Tracking ID</th>
                    <th className="py-2.5 px-2">Operator / Driver</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-2">Fuel Level</th>
                    <th className="py-2.5 px-2">Next Stop ETA</th>
                    <th className="py-2.5 px-2 text-right">Cargo Capacity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {vehicles.map((v) => {
                    const isSelected = v.id === selectedVehicleId;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => setSelectedVehicleId(isSelected ? null : v.id)}
                        className={`cursor-pointer transition duration-150 ${
                          isSelected ? "bg-indigo-50/50 hover:bg-indigo-50" : "hover:bg-slate-50"
                        }`}
                      >
                        <td className="py-3 px-3 font-mono font-bold text-slate-700 flex items-center gap-2">
                          <Truck className={`w-3.5 h-3.5 ${isSelected ? "text-indigo-600" : "text-slate-400"}`} />
                          <div>
                            <div>{v.id}</div>
                            {v.isHired && (
                              <span className="text-[8.5px] bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 px-1 rounded font-bold uppercase tracking-tight">
                                Hired
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="font-semibold text-slate-800">{v.name}</div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <User className="w-2.5 h-2.5" /> {v.driver}
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              v.status === "transit"
                                ? "bg-blue-50 text-blue-700 border border-blue-100"
                                : v.status === "loading"
                                ? "bg-amber-50 text-amber-700 border border-amber-100"
                                : v.status === "delayed"
                                ? "bg-rose-50 text-rose-700 border border-rose-100 animate-pulse"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                          >
                            {v.status}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10.5px] font-semibold text-slate-700">{v.fuelLevel}%</span>
                            <div className="w-16 bg-slate-100 rounded-full h-1.5 overflow-hidden border border-slate-200">
                              <div
                                className={`h-full rounded-full ${v.fuelLevel < 25 ? "bg-rose-500" : "bg-emerald-500"}`}
                                style={{ width: `${v.fuelLevel}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          {v.status === "transit" ? (
                            <span className="text-slate-800 font-medium">
                              ~{v.etaMinutes} mins <span className="text-[10px] text-slate-400">({v.speedKmh} km/h)</span>
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">Stopped</span>
                          )}
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-bold text-slate-700">
                          {v.currentCapacity}% <span className="text-[10px] text-slate-400 font-normal">of {v.capacityKg}kg</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* EXPANDED PANEL: DETAILED GAUGES OF SELECTED VEHICLE */}
            {selectedVehicle ? (
              <div className="mt-4 p-4.5 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                {/* Row 1: Context details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-3 border-b border-slate-200">
                  <div className="space-y-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                      Driver Profile & Safety
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 border border-slate-300 text-lg font-bold">
                        {selectedVehicle.driver.split(" ").map(n => n[0]).join("")}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-800">{selectedVehicle.driver}</div>
                        <div className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 inline-block font-mono font-bold mt-0.5">
                          9.8 Safety Score
                        </div>
                      </div>
                    </div>
                    <div className="text-[10.5px] text-slate-500">
                       Specialized in <span className="font-bold">{selectedVehicle.cargoType}</span> cargo transportation since 2021.
                    </div>
                  </div>

                  <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-200 md:pl-4">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                      Cargo Environment
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Cargo Type:</span>
                      <span className="font-semibold text-slate-800">{selectedVehicle.cargoType}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Refrigeration:</span>
                      <span className="font-mono text-slate-800 flex items-center gap-1">
                        <Thermometer className="w-3.5 h-3.5 text-blue-500" />
                        {selectedVehicle.temperatureCelsius !== undefined
                          ? `${selectedVehicle.temperatureCelsius} °C`
                          : "Ambient N/A"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-200 md:pl-4">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">
                      Active Delivery Pathway
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-700">
                      <span className="font-mono bg-indigo-100 text-indigo-700 font-bold px-1 rounded text-[9.5px]">
                        DEP-01
                      </span>
                      <span className="text-slate-400">→</span>
                      {selectedVehicle.currentRoute && selectedVehicle.currentRoute.filter(r => r !== "DEP-01").slice(0, 3).map((r, i) => (
                        <React.Fragment key={r}>
                          <span className="font-mono bg-slate-100 text-slate-600 px-1.5 rounded text-[9.5px]">
                            {r}
                          </span>
                          <span className="text-slate-400">→</span>
                        </React.Fragment>
                      ))}
                      <span className="font-mono bg-indigo-100 text-indigo-700 font-bold px-1 rounded text-[9.5px]">
                        DEP-01
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-2">
                      Completed stops: [{selectedVehicle.completedStops.join(", ")}]
                    </div>
                  </div>
                </div>

                {/* Row 2: Cargo Electronic Air Seal Anti-Theft console */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 items-stretch">
                  {/* Seal Status */}
                  <div className="bg-white border rounded-xl p-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono block mb-1.5">Cargo Electronic Seal</span>
                      {selectedVehicle.cargoSealStatus === "secured" ? (
                        <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                          <Lock className="w-5 h-5 text-emerald-600 shrink-0" />
                          <div>
                            <p className="text-xs font-bold leading-tight">Secured & Locked</p>
                            <span className="text-[9px] text-emerald-600 font-mono leading-none">Integrity Certified</span>
                          </div>
                        </div>
                      ) : selectedVehicle.cargoSealStatus === "authorized_unlock" ? (
                        <div className="flex items-center gap-2 text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg p-2.5">
                          <Unlock className="w-5 h-5 text-indigo-600 shrink-0 animate-pulse" />
                          <div>
                            <p className="text-xs font-bold leading-tight">Handshake Unlocked</p>
                            <span className="text-[9px] text-indigo-600 font-mono leading-none">Authorized Access</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2.5 animate-pulse">
                          <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
                          <div>
                            <p className="text-xs font-bold leading-tight">SEAL TAMPER BREACH</p>
                            <span className="text-[9px] text-rose-600 font-mono font-bold leading-none">Coupling Alarm Active</span>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 italic mt-2 leading-normal">
                      IoT Seal triggers remote engine cutoff upon unauthorized transshipments.
                    </p>
                  </div>

                  {/* OTP dynamic lock authorization */}
                  <div className="bg-white border rounded-xl p-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono block mb-1">Dynamic OTP Unlock Handshake</span>
                      <p className="text-[10px] text-slate-500 mb-2 leading-tight">
                        Verify dynamic dispatch code to authorize cargo doors opening:
                      </p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder={`Hint: ${selectedVehicle.securityPasscode}`}
                          value={typedAuthCode}
                          onChange={(e) => setTypedAuthCode(e.target.value)}
                          className="w-full text-center text-xs border border-slate-300 rounded-lg px-2 py-1 font-mono focus:border-indigo-500 outline-none placeholder:text-slate-300 placeholder:italic font-semibold"
                        />
                        <button
                          onClick={() => {
                            handleVerifyUnlock(selectedVehicle.id, typedAuthCode);
                            setTypedAuthCode("");
                          }}
                          className="bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[10px] py-1 px-3.5 rounded-lg shrink-0 transition"
                        >
                          Verify PIN
                        </button>
                      </div>
                    </div>
                    {selectedVehicle.cargoSealStatus === "unauthorized_breach" && (
                      <p className="text-[9px] text-red-600 font-bold font-mono mt-1 leading-none">
                        * Input correct active pairing OTP to override and re-seal container.
                      </p>
                    )}
                  </div>

                  {/* Remote Overrides */}
                  <div className="bg-white border rounded-xl p-3 flex flex-col justify-between">
                    <div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider font-mono block mb-2">Remote Override Command</span>
                      
                      <div className="space-y-1.5">
                        <button
                          onClick={() => handleToggleLockdown(selectedVehicle.id)}
                          className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition ${
                            selectedVehicle.lockdownEnabled
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white animate-pulse"
                              : "bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-200"
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          {selectedVehicle.lockdownEnabled ? "DISENGAGE Engine Cutoff" : "FORCE REMOTE ENGINECUT"}
                        </button>

                        <button
                          onClick={() => handleReSecureSeal(selectedVehicle.id)}
                          className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 py-1.5 px-3 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                          Reset Seal & Clear Alarms
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="mt-3 text-center text-xs text-slate-400 italic py-4">Click a vehicle's row in the table above to reveal its detailed active telemetry.</div>
            )}
          </div>

          {/* SIDE DISPATCH CONTROLS (Col Span 1) */}
          <div className="lg:col-span-1 space-y-4">
            {/* SAFE TRANSSHIPMENT CONTROL PLATFORM */}
            <SecurityTransferControl
              vehicles={vehicles}
              securityPlans={securityPlans}
              onAuthorize={handleAuthorizeTransfer}
            />

            {/* ROAD INCIDENTS DYNAMIC INJECTOR */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-purple-600" />
                    Road Slowdown Overlay
                  </h3>
                </div>

                <p className="text-xs text-slate-500 mb-4 leading-normal">
                  Simulate active traffic accidents, storms, or bridge construction lanes. Moving trucks that approach these coordinates will automatically restrict velocity.
                </p>

                <form onSubmit={handleInjectIncident} className="space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">Type</label>
                      <select
                        value={incType}
                        onChange={(e) => setIncType(e.target.value as any)}
                        className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="congestion">Heavy Traffic</option>
                        <option value="accident">Accident</option>
                        <option value="weather">Storm Warning</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">Severity</label>
                      <select
                        value={incSeverity}
                        onChange={(e) => setIncSeverity(e.target.value as any)}
                        className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500"
                      >
                        <option value="low">Minor Slowdown</option>
                        <option value="medium">Moderate Delay</option>
                        <option value="high">Critical Bottleneck</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">Description Message</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Lane closure due to vehicle breakdown"
                      value={incMessage}
                      onChange={(e) => setIncMessage(e.target.value)}
                      className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">Latitude</label>
                      <input
                        type="number"
                        step="0.001"
                        required
                        value={incLat}
                        onChange={(e) => setIncLat(e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none id-coord font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">Longitude</label>
                      <input
                        type="number"
                        step="0.001"
                        required
                        value={incLng}
                        onChange={(e) => setIncLng(e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none id-coord font-mono"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!incMessage}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      !incMessage
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed border"
                        : "bg-red-600 hover:bg-red-700 text-white shadow-3xs"
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Inject Hazard Alert
                  </button>
                </form>
              </div>

              {incidents.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100 uppercase font-mono">
                    {incidents.length} active hazard overlays
                  </span>
                  <button
                    type="button"
                    onClick={handleClearIncidents}
                    className="text-[10px] text-slate-600 hover:text-slate-900 border px-2 py-1 rounded bg-slate-50 font-semibold"
                  >
                    Clear Overrides
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* REGION 4: SPECIALIZED TRUCK LEASING & OWNER PAYOUT INTERFACE */}
        <HiredTruckMarketplace
          vehicles={vehicles}
          onHire={handleHireTruck}
          onPayout={handlePayoutOwner}
          onDismiss={handleDismissTruck}
          onSelectVehicle={setSelectedVehicleId}
          triggerNotification={triggerNotification}
        />
      </main>

      {/* FOOTER METRICS INFO */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between text-xs text-slate-400 gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-indigo-500" />
            <span>Operational Command Console & Routing Suite. Powering Fleet Dispatch Logistics.</span>
          </div>
          <div>
            &copy; 2026 Logistics Route Optimizer Inc. Server-Authoritative Positions Engine.
          </div>
        </div>
      </footer>
    </div>
  );
}
