/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Shield, Key, Truck, ArrowRight, Share2, CheckCircle, RefreshCw } from "lucide-react";
import { Vehicle, SecurityTransferPlan } from "../types";

interface SecurityTransferControlProps {
  vehicles: Vehicle[];
  securityPlans: SecurityTransferPlan[];
  onAuthorize: (sourceId: string, targetId: string, volume: number) => void;
}

export default function SecurityTransferControl({
  vehicles,
  securityPlans,
  onAuthorize
}: SecurityTransferControlProps) {
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [volume, setVolume] = useState(500);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceId || !targetId || sourceId === targetId) return;
    onAuthorize(sourceId, targetId, volume);
  };

  const pendingPlans = securityPlans.filter(p => p.status === "approved");
  const completedPlans = securityPlans.filter(p => p.status === "completed");

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between h-full min-h-[385px]">
      <div>
        <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 mb-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-indigo-600" />
            Transshipment Authorization
          </h3>
          <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider font-mono border border-emerald-100">
            Anti-Theft Active
          </span>
        </div>

        <p className="text-[11px] text-slate-500 mb-3.5 leading-normal">
          Register dynamic transshipment plans to pre-approve cargo movement. If vehicles meet <span className="font-semibold text-slate-700">without</span> this flight plan, cargo doors lock and incident sirens engage automatically!
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 font-mono">Source Vehicle</label>
              <select
                required
                value={sourceId}
                onChange={e => setSourceId(e.target.value)}
                className="w-full text-xs px-2 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              >
                <option value="">Select source</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.id} ({v.driver.split(" ")[0]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 font-mono">Target Vehicle</label>
              <select
                required
                value={targetId}
                onChange={e => setTargetId(e.target.value)}
                className="w-full text-xs px-2 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500 bg-white"
              >
                <option value="">Select target</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.id} ({v.driver.split(" ")[0]})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div>
              <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1 font-mono">Transfer Cargo (kg)</label>
              <input
                type="number"
                min="50"
                max="2500"
                value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                className="w-full text-xs px-2.5 py-1.5 rounded border border-slate-300 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={!sourceId || !targetId || sourceId === targetId}
              className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition ${
                !sourceId || !targetId || sourceId === targetId
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed border"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-3xs"
              }`}
            >
              <Key className="w-3.5 h-3.5" /> Plan Handshake
            </button>
          </div>
        </form>
      </div>

      {/* ACTIVE MOVEMENT PLANS LIST */}
      <div className="mt-4 pt-3.5 border-t border-slate-100 flex-1 flex flex-col justify-end">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 font-mono">
          Security Plans Ledger ({securityPlans.length})
        </h4>

        {securityPlans.length === 0 ? (
          <div className="text-center text-[10.5px] italic text-slate-400 py-3 bg-slate-50 rounded-lg border border-dashed border-slate-200">
            No active cargo transfer tokens planned.
          </div>
        ) : (
          <div className="max-h-[145px] overflow-y-auto space-y-1.5 pr-0.5">
            {securityPlans.map(plan => {
              const isActive = plan.status === "approved";
              return (
                <div
                  key={plan.id}
                  className={`p-2 rounded-lg border text-xs flex items-center justify-between transition ${
                    isActive
                      ? "bg-amber-50/50 border-amber-200 text-amber-900"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1 font-mono font-bold text-[10px]">
                      <span>{plan.sourceVehicleId}</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                      <span>{plan.targetVehicleId}</span>
                    </div>
                    <p className="text-[9.5px] text-slate-500">
                      Payload: <span className="font-semibold">{plan.volumeKg} kg</span>
                    </p>
                  </div>

                  <div className="text-right">
                    {isActive ? (
                      <div>
                        <div className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 font-mono font-bold px-1.5 py-0.5 rounded text-[10px] border border-amber-200">
                          OTP: {plan.authCode}
                        </div>
                        <div className="text-[8px] text-amber-600 font-mono mt-0.5">Awaiting Meeting</div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-emerald-600 font-medium text-[10px]">
                        <CheckCircle className="w-3.5 h-3.5" /> Completed
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
