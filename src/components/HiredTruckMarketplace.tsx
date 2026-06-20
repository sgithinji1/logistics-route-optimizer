/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Truck, DollarSign, ShieldCheck, HelpCircle, Key, RefreshCw, UserCheck, CreditCard, ChevronRight, Ban, Settings } from "lucide-react";
import { Vehicle, TruckForHire, CargoType } from "../types";

interface HiredTruckMarketplaceProps {
  vehicles: Vehicle[];
  onHire: (truckId: string) => Promise<void>;
  onPayout: (vehicleId: string) => Promise<void>;
  onDismiss: (vehicleId: string) => Promise<void>;
  onSelectVehicle: (id: string | null) => void;
  triggerNotification: (type: "success" | "error", message: string) => void;
}

export default function HiredTruckMarketplace({
  vehicles,
  onHire,
  onPayout,
  onDismiss,
  onSelectVehicle,
  triggerNotification
}: HiredTruckMarketplaceProps) {
  const [marketplace, setMarketplace] = useState<TruckForHire[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<string>("all");

  // Console terminal emulator state
  const [terminalInput, setTerminalInput] = useState("");
  const [terminalLogs, setTerminalLogs] = useState<string[]>([
    "🚀 [SYSTEM] High-Integrity Chrome DevTools live interface initialized.",
    "💡 Tip: Type `inspectFleet()` or `locateTruck('TRK-ID')` in your actual browser console (F12) to locate any truck!",
    "📠 Fleet telemetry listener is online."
  ]);

  const executeEmulatorCommand = (command: string) => {
    const trimmed = command.trim();
    if (!trimmed) return;

    const newLogs = [...terminalLogs, `> ${trimmed}`];
    
    if (trimmed === "inspectFleet()") {
      newLogs.push("📡 RUNNING TELEMETRY TABLE OVERVIEW:");
      vehicles.forEach(v => {
        newLogs.push(`  • [${v.id}] ${v.name} | Status: ${v.status} | Location: (${v.latitude.toFixed(4)}, ${v.longitude.toFixed(4)}) | Speed: ${v.speedKmh}km/h`);
      });
      newLogs.push("✨ Active telemetry frame printed to browser developer tools console.");
      
      // Also execute in real console
      if ((window as any).inspectFleet) {
        (window as any).inspectFleet();
      }
    } else if (trimmed.startsWith("locateTruck(") && trimmed.endsWith(")")) {
      const matchArg = trimmed.match(/locateTruck\(['"](.+?)['"]\)/);
      const vehicleId = matchArg ? matchArg[1] : null;
      if (vehicleId) {
        const found = vehicles.find(v => v.id.toLowerCase() === vehicleId.toLowerCase() || v.name.toLowerCase().includes(vehicleId.toLowerCase()));
        if (found) {
          onSelectVehicle(found.id);
          const mapEl = document.getElementById("fleet-live-radar-view");
          if (mapEl) mapEl.scrollIntoView({ behavior: "smooth" });
          
          newLogs.push(`🎯 MATCHED! Locking map coordinates onto vehicle state ${found.id}`);
          newLogs.push(`   GPS: [Lat: ${found.latitude}, Lng: ${found.longitude}]`);
          newLogs.push(`   Speed: ${found.speedKmh} km/h | Spec: ${found.cargoType}`);
          
          triggerNotification("success", `🎯 Focus locked onto: ${found.name} (${found.id})`);
          
          if ((window as any).locateTruck) {
            (window as any).locateTruck(found.id);
          }
        } else {
          newLogs.push(`❌ ERROR: No active fleet or hired vehicle matches key "${vehicleId}"`);
        }
      } else {
        newLogs.push("⚠️ SYNTAX ERROR: Please specify locateTruck('TRK-ID') with string argument.");
      }
    } else {
      newLogs.push(`⚠️ Command not recognized in sandbox environment. Try:`);
      newLogs.push(`   • inspectFleet()`);
      newLogs.push(`   • locateTruck('HIRE-501')`);
    }

    setTerminalLogs(newLogs.slice(-10)); // Keep last 10 logs
    setTerminalInput("");
  };

  const fetchMarketplace = async () => {
    try {
      const res = await fetch("/api/hire/marketplace");
      if (!res.ok) throw new Error("Could not load hired trucks directory");
      const data = await res.json();
      setMarketplace(data.marketplace || []);
    } catch (err: any) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMarketplace();
    const interval = setInterval(fetchMarketplace, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleHireClick = async (truckId: string) => {
    setLoading(true);
    try {
      await onHire(truckId);
      await fetchMarketplace();
    } catch (err) {
      // already handled
    } finally {
      setLoading(false);
    }
  };

  // Hired vehicles in active fleet
  const hiredActiveVehicles = vehicles.filter(v => v.isHired);

  // Filters
  const filteredMarket = filterType === "all"
    ? marketplace
    : marketplace.filter(item => item.cargoCapability.toLowerCase() === filterType.toLowerCase());

  // Get color badges for different goods handled
  const getCargoBadgeStyle = (type: CargoType) => {
    switch (type) {
      case "Fragile":
        return "bg-rose-50 border-rose-200 text-rose-700 font-bold";
      case "Hazardous":
        return "bg-purple-50 border-purple-200 text-purple-700 font-bold";
      case "Refrigerated":
        return "bg-sky-50 border-sky-200 text-sky-700 font-bold";
      case "Perishable":
        return "bg-amber-50 border-amber-200 text-amber-700 font-bold";
      case "Express":
        return "bg-indigo-50 border-indigo-200 text-indigo-700 font-bold";
      case "Oversized":
        return "bg-orange-50 border-orange-200 text-orange-700 font-bold";
      default:
        return "bg-slate-50 border-slate-200 text-slate-700";
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      {/* COLUMN 1 & 2: THE MARKETPLACE DIRECTORY */}
      <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-indigo-600" />
                Hired Carrier Hub & Goods Specification Market
              </h3>
              <p className="text-[11px] text-slate-500">
                Logistics managers can lease specialized owner-operator rigs built custom for delicate or hazardous goods.
              </p>
            </div>
            
            {/* Filter buttons */}
            <div className="flex flex-wrap gap-1">
              {["all", "Fragile", "Refrigerated", "Hazardous", "Oversized", "Express"].map((t) => (
                <button
                  key={t}
                  onClick={() => setFilterType(t)}
                  className={`px-2 py-1 rounded text-[10px] font-semibold transition ${
                    filterType === t
                      ? "bg-indigo-600 text-white border border-indigo-600"
                      : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredMarket.map((truck) => {
              const activeIds = vehicles.map(v => v.id);
              const isHiredNow = activeIds.includes(truck.id);
              const liveVehicle = vehicles.find(v => v.id === truck.id);

              return (
                <div
                  key={truck.id}
                  className={`border rounded-xl p-3.5 transition flex flex-col justify-between ${
                    isHiredNow
                      ? "bg-slate-50/70 border-indigo-200/60 ring-2 ring-indigo-50/50"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs"
                  }`}
                >
                  <div>
                    {/* Header */}
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 leading-tight">{truck.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">ID: {truck.id}</span>
                      </div>
                      <span className={`text-[9.5px] px-2 py-0.5 rounded border ${getCargoBadgeStyle(truck.cargoCapability)}`}>
                        {truck.cargoCapability} Approved
                      </span>
                    </div>

                    {/* Specifications list */}
                    <div className="space-y-1 mb-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium font-mono">Owner Operator:</span>
                        <span className="font-semibold text-slate-700">{truck.ownerName}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium font-mono">Driver/Operator:</span>
                        <span className="font-semibold text-slate-700 flex items-center gap-1">
                          <UserCheck className="w-3 h-3 text-slate-400" /> {truck.driver}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium font-mono">Payload Limit:</span>
                        <span className="font-semibold text-slate-700">{truck.capacityKg.toLocaleString()} kg</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-medium font-mono">Damping Spec:</span>
                        <span className="font-semibold text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded text-[10px] line-clamp-1 border border-emerald-100">
                          {truck.specialSensor}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing and Action */}
                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between mt-1">
                    <div>
                      <p className="text-[9px] uppercase font-bold tracking-wider text-slate-400 font-mono">Rate Structure</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xs font-bold text-slate-800">KSh {truck.costFlat.toLocaleString()}</span>
                        <span className="text-[9px] text-slate-500 font-mono">flat +</span>
                        <span className="text-xs font-bold text-slate-800">KSh {truck.costPerKm.toLocaleString()}</span>
                        <span className="text-[9px] text-slate-500 font-mono">/km</span>
                      </div>
                    </div>

                    <button
                      disabled={isHiredNow || loading}
                      onClick={() => handleHireClick(truck.id)}
                      className={`text-[10.5px] px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1 transition ${
                        isHiredNow
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-not-allowed"
                          : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-3xs"
                      }`}
                    >
                      {isHiredNow ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" /> Lease Engaged
                        </>
                      ) : (
                        <>
                          Hire & Deploy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* GUIDELINE CHEATSHEETS */}
        <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex gap-1.5">
            <span className="font-bold text-rose-600 shrink-0">Fragile Protocol:</span> Tailored air-ride cushions enforce automatic safety speed gates of <span className="font-bold text-slate-700">28 km/h</span> limits.
          </div>
          <div className="flex gap-1.5">
            <span className="font-bold text-orange-600 shrink-0">Oversized Duty:</span> Heavy platform rig restricted to escort pacing of <span className="font-bold text-slate-700">24 km/h</span>.
          </div>
          <div className="flex gap-1.5">
            <span className="font-bold text-indigo-600 shrink-0">Express Priority:</span> High performance electric motor leverages open highways up to <span className="font-bold text-indigo-700">66 km/h</span> response speed.
          </div>
        </div>
      </div>

      {/* COLUMN 3: PAYMENT LEDGER */}
      <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3.5">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              Owner Payout Ledger
            </h3>
            <span className="text-[9px] bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
              On-demand Escrow
            </span>
          </div>

          <p className="text-[11px] text-slate-500 mb-4 leading-normal">
            Settle balances for on-duty contracts. When a hired truck completes all stops and returns, disburse payments securely to release active bonds.
          </p>

          <div className="space-y-3 max-h-[350px] overflow-y-auto pr-0.5">
            {hiredActiveVehicles.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 text-slate-400 rounded-xl border border-dashed border-slate-200 text-xs italic flex flex-col items-center justify-center gap-1.5">
                <Truck className="w-6 h-6 text-slate-300" />
                No hired-truck contracts active. Use the specifications grid to deploy an external operator.
              </div>
            ) : (
              hiredActiveVehicles.map(v => {
                const isComplete = v.status === "completed";
                const isPaid = v.ownerPaid;

                return (
                  <div
                    key={v.id}
                    className={`p-3 rounded-lg border text-xs space-y-2.5 transition ${
                      isPaid
                        ? "bg-slate-50/70 border-slate-200 text-slate-500"
                        : isComplete
                        ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                        : "bg-amber-50/40 border-amber-200 text-amber-900"
                    }`}
                  >
                    {/* Header line */}
                    <div className="flex items-center justify-between">
                      <div className="font-mono font-bold flex items-center gap-1">
                        <span className="text-slate-800">{v.id}</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-slate-600 truncate max-w-[130px]">{v.name}</span>
                      </div>
                      <span className={`text-[9px] px-1.5 rounded font-mono font-bold tracking-tight uppercase border ${
                        isPaid
                          ? "bg-slate-200 border-slate-300 text-slate-600"
                          : isComplete
                          ? "bg-emerald-100 border-emerald-300 text-emerald-800 animate-pulse"
                          : "bg-amber-100 border-amber-300 text-amber-800"
                      }`}>
                        {isPaid ? "Setted Paid" : isComplete ? "Completed (Claimable)" : "In Transit"}
                      </span>
                    </div>

                    {/* Progress tracking */}
                    <div className="grid grid-cols-2 gap-1 text-[10.5px]">
                      <div>
                        <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider block">Completed Stops</span>
                        <span className="font-semibold text-slate-700">{v.completedStops.length - 1} / {v.currentRoute.length - 2 > 0 ? v.currentRoute.length - 2 : 0} stop(s)</span>
                      </div>
                      <div>
                        <span className="text-slate-400 font-mono text-[9px] uppercase tracking-wider block">Acrued Fees</span>
                        <span className="font-bold text-slate-800">KSh {(v.ownerPaymentAmount || 0).toLocaleString()} KES</span>
                      </div>
                    </div>

                    {/* Action buttons with high-fidelity Locate helper */}
                    <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                      <button
                        onClick={() => {
                          onSelectVehicle(v.id);
                          const mapEl = document.getElementById("fleet-live-radar-view");
                          if (mapEl) mapEl.scrollIntoView({ behavior: "smooth" });
                          triggerNotification("success", `🎯 Centered map focus on hired truck ${v.id}`);
                        }}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] py-1 px-2 rounded-md flex items-center justify-center gap-1 transition shrink-0"
                      >
                        Locate Rig
                      </button>
                      {!isPaid ? (
                        <button
                          onClick={() => onPayout(v.id)}
                          className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[10px] py-1 px-1.5 rounded-md flex items-center justify-center gap-1 transition truncate"
                        >
                          <CreditCard className="w-3" /> Pay KSh {(v.ownerPaymentAmount || 0).toLocaleString()}
                        </button>
                      ) : (
                        <button
                          onClick={() => onDismiss(v.id)}
                          className="flex-1 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 text-slate-600 border border-slate-200 font-semibold text-[10px] py-1 px-1.5 rounded-md flex items-center justify-center gap-1 transition truncate"
                        >
                          <Ban className="w-3" /> Dismiss Rig
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Ledger quick stats */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
            <span>Outstanding Balance:</span>
            <span className="font-mono font-bold text-amber-600">
              KSh {hiredActiveVehicles.filter(v => !v.ownerPaid).reduce((acc, current) => acc + (current.ownerPaymentAmount || 0), 0).toLocaleString()} KES
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mt-1">
            <span>Total Disbursed Today:</span>
            <span className="font-mono font-bold text-emerald-600">
              KSh {hiredActiveVehicles.filter(v => v.ownerPaid).reduce((acc, current) => acc + (current.ownerPaymentAmount || 0), 0).toLocaleString()} KES
            </span>
          </div>
        </div>
      </div>

      {/* FULL WIDTH DEVELOPER CHROME DEVTOOLS SANDBOX TERMINAL */}
      <div className="xl:col-span-3 bg-slate-950 border border-slate-800 rounded-xl p-4 shadow-lg text-slate-200 overflow-hidden mt-1 font-mono">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-800 gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse" />
            <span className="text-xs font-bold text-slate-100 uppercase tracking-wider text-[10.5px]">Chrome DevTools & API Console Sandbox</span>
          </div>
          <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
            Window Client Hooks Loaded
          </span>
        </div>

        <p className="text-[11px] text-slate-400 leading-normal mb-3 font-sans">
          Press <kbd className="bg-slate-800 text-slate-200 px-1 rounded text-[10px] border border-slate-705">F12</kbd> (Chrome DevTools Console) to locate and track any truck dynamically using actual code! Test the commands in the sandbox console shell here:
        </p>

        {/* Quick run command labels */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          <button
            onClick={() => executeEmulatorCommand("inspectFleet()")}
            className="text-[10px] bg-indigo-950/50 hover:bg-indigo-900 hover:text-white border border-indigo-900 text-indigo-300 rounded px-2 py-0.5 transition flex items-center gap-1"
          >
            <span>▶</span> inspectFleet()
          </button>
          
          {marketplace.slice(0, 2).map(m => (
            <button
              key={m.id}
              onClick={() => executeEmulatorCommand(`locateTruck('${m.id}')`)}
              className="text-[10px] bg-slate-900 hover:bg-slate-800 hover:text-white border border-slate-800 text-emerald-300 rounded px-2 py-0.5 transition flex items-center gap-1"
            >
              <span>▶</span> locateTruck('{m.id}')
            </button>
          ))}

          {vehicles.filter(v => !v.isHired).slice(0, 2).map(v => (
            <button
              key={v.id}
              onClick={() => executeEmulatorCommand(`locateTruck('${v.id}')`)}
              className="text-[10px] bg-slate-900 hover:bg-slate-800 hover:text-white border border-slate-800 text-cyan-300 rounded px-2 py-0.5 transition flex items-center gap-1"
            >
              <span>▶</span> locateTruck('{v.id}')
            </button>
          ))}
        </div>

        {/* Output Screen */}
        <div className="bg-slate-900/90 rounded-lg p-2.5 text-[10.5px] space-y-1 text-slate-300 border border-slate-850 h-32 overflow-y-auto scrollbar-thin">
          {terminalLogs.map((log, idx) => (
            <div key={idx} className="whitespace-pre-wrap leading-relaxed">
              {log.startsWith("> ") ? (
                <span className="text-indigo-400 font-bold">{log}</span>
              ) : log.startsWith("❌") ? (
                <span className="text-rose-450">{log}</span>
              ) : log.startsWith("📡") || log.startsWith("🎯") ? (
                <span className="text-emerald-400 font-bold">{log}</span>
              ) : (
                <span className="text-slate-350">{log}</span>
              )}
            </div>
          ))}
        </div>

        {/* Shell command input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeEmulatorCommand(terminalInput);
          }}
          className="flex items-center gap-2 mt-2 bg-slate-900 border border-slate-850 rounded-lg px-2 py-1"
        >
          <span className="text-indigo-400 font-extrabold text-xs pl-1">❯</span>
          <input
            type="text"
            value={terminalInput}
            onChange={(e) => setTerminalInput(e.target.value)}
            placeholder="Type inspectFleet() or locateTruck('HIRE-501') here..."
            className="flex-1 bg-transparent border-none text-xs text-slate-200 focus:outline-none focus:ring-0 placeholder-slate-700"
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[9.5px] px-3 py-1 rounded transition uppercase tracking-wider"
          >
            Run Script
          </button>
        </form>
      </div>
    </div>
  );
}
