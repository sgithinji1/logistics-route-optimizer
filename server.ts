/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { Vehicle, Waypoint, IncidentAlert, OptimizationResponse, SecurityTransferPlan, TruckForHire } from "./src/types";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize server-side Gemini client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not defined. Route optimization will fall back to local heuristic.");
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Hub / Base coordinates (Terminal Hub)
const depotHub: Waypoint = {
  id: "DEP-01",
  name: "Port & Distribution Depot Hub",
  latitude: 37.7749,
  longitude: -122.4194,
  address: "Pier 50, San Francisco, CA 94107",
  priority: "high",
  demandVolume: 0,
  timeWindow: "00:00 - 24:00",
  status: "loading",
};

// Preset delivery target stops
let INITIAL_WAYPOINTS: Waypoint[] = [
  {
    id: "WPT-01",
    name: "Financial District Retail Outlet",
    latitude: 37.7940,
    longitude: -122.4010,
    address: "555 California St, San Francisco, CA 94104",
    priority: "high",
    demandVolume: 1200,
    timeWindow: "08:00 - 11:00",
    status: "pending",
  },
  {
    id: "WPT-02",
    name: "Mission District Depot Terminal",
    latitude: 37.7599,
    longitude: -122.4148,
    address: "2301 Mission St, San Francisco, CA 94110",
    priority: "medium",
    demandVolume: 850,
    timeWindow: "09:00 - 13:00",
    status: "pending",
  },
  {
    id: "WPT-03",
    name: "SoMa Fulfillment Outlet",
    latitude: 37.7785,
    longitude: -122.3892,
    address: "650 Townsend St, San Francisco, CA 94103",
    priority: "high",
    demandVolume: 2100,
    timeWindow: "07:00 - 10:00",
    status: "pending",
  },
  {
    id: "WPT-04",
    name: "Castro Medical Center Support",
    latitude: 37.7608,
    longitude: -122.4350,
    address: "100 Castro St, San Francisco, CA 94114",
    priority: "high",
    demandVolume: 600,
    timeWindow: "08:00 - 12:00",
    status: "pending",
  },
  {
    id: "WPT-05",
    name: "Marina Distributing Post",
    latitude: 37.8037,
    longitude: -122.4368,
    address: "2055 Chestnut St, San Francisco, CA 94123",
    priority: "low",
    demandVolume: 400,
    timeWindow: "12:00 - 16:00",
    status: "pending",
  },
  {
    id: "WPT-06",
    name: "Richmond Retailer Node",
    latitude: 37.7780,
    longitude: -122.4820,
    address: "5400 Geary Blvd, San Francisco, CA 94121",
    priority: "medium",
    demandVolume: 1100,
    timeWindow: "10:00 - 14:00",
    status: "pending",
  },
  {
    id: "WPT-07",
    name: "Sunset Logistics Outpost",
    latitude: 37.7550,
    longitude: -122.4862,
    address: "3200 Irving St, San Francisco, CA 94122",
    priority: "low",
    demandVolume: 950,
    timeWindow: "11:00 - 15:00",
    status: "pending",
  },
  {
    id: "WPT-08",
    name: "Noe Valley Central Store",
    latitude: 37.7502,
    longitude: -122.4312,
    address: "4100 24th St, San Francisco, CA 94114",
    priority: "medium",
    demandVolume: 500,
    timeWindow: "13:00 - 17:00",
    status: "pending",
  },
  {
    id: "WPT-09",
    name: "Potrero Hill Bulk Warehouse",
    latitude: 37.7570,
    longitude: -122.3950,
    address: "1201 Mariposa St, San Francisco, CA 94107",
    priority: "high",
    demandVolume: 1800,
    timeWindow: "08:00 - 12:00",
    status: "pending",
  },
  {
    id: "WPT-10",
    name: "Fisherman's Wharf Express",
    latitude: 37.8080,
    longitude: -122.4177,
    address: "2801 Jones St, San Francisco, CA 94133",
    priority: "low",
    demandVolume: 350,
    timeWindow: "14:00 - 18:00",
    status: "pending",
  }
];

// Active state values
let waypoints: Waypoint[] = [...INITIAL_WAYPOINTS];

let vehicles: Vehicle[] = [
  {
    id: "TRK-101",
    name: "Phoenix-I Heavy Carrier",
    driver: "Elena Rostova",
    status: "transit",
    latitude: 37.7749,
    longitude: -122.4194,
    currentCapacity: 75,
    capacityKg: 5000,
    fuelLevel: 88,
    speedKmh: 45,
    currentRoute: ["DEP-01", "WPT-03", "WPT-09", "DEP-01"],
    routeIndex: 1,
    completedStops: ["DEP-01"],
    etaMinutes: 14,
    cargoType: "Standard",
    cargoSealStatus: "secured",
    securityPasscode: "4821",
    lockdownEnabled: false,
  },
  {
    id: "TRK-102",
    name: "Vanguard Refrigerated Express",
    driver: "Marcus Vance",
    status: "transit",
    latitude: 37.7749,
    longitude: -122.4194,
    currentCapacity: 40,
    capacityKg: 3500,
    fuelLevel: 92,
    speedKmh: 48,
    currentRoute: ["DEP-01", "WPT-01", "WPT-04", "DEP-01"],
    routeIndex: 1,
    completedStops: ["DEP-01"],
    etaMinutes: 8,
    cargoType: "Refrigerated",
    temperatureCelsius: 4.2,
    cargoSealStatus: "secured",
    securityPasscode: "9914",
    lockdownEnabled: false,
  },
  {
    id: "TRK-103",
    name: "Starlight Cargo Runner",
    driver: "Lars Sorensen",
    status: "idle",
    latitude: 37.7749,
    longitude: -122.4194,
    currentCapacity: 0,
    capacityKg: 3000,
    fuelLevel: 100,
    speedKmh: 0,
    currentRoute: ["DEP-01"],
    routeIndex: 0,
    completedStops: ["DEP-01"],
    etaMinutes: 0,
    cargoType: "Express",
    cargoSealStatus: "secured",
    securityPasscode: "3740",
    lockdownEnabled: false,
  },
  {
    id: "TRK-104",
    name: "EcoGlide Fleet Van",
    driver: "Zara Patel",
    status: "loading",
    latitude: 37.7749,
    longitude: -122.4194,
    currentCapacity: 95,
    capacityKg: 2000,
    fuelLevel: 75,
    speedKmh: 0,
    currentRoute: ["DEP-01", "WPT-02", "WPT-08", "DEP-01"],
    routeIndex: 0,
    completedStops: ["DEP-01"],
    etaMinutes: 5,
    cargoType: "Perishable",
    temperatureCelsius: 1.5,
    cargoSealStatus: "secured",
    securityPasscode: "8206",
    lockdownEnabled: false,
  }
];

let hiredTrucksMarket: TruckForHire[] = [
  {
    id: "HIRE-501",
    name: "AeroGlide Air-Ride Rig",
    driver: "Aisha Henderson",
    ownerName: "Apex Logistics Ltd",
    cargoCapability: "Fragile",
    capacityKg: 2500,
    costFlat: 25000,
    costPerKm: 220,
    specialSensor: "Air-Ride Cushioned Suspension & Shock Logger"
  },
  {
    id: "HIRE-502",
    name: "Hazmat Shielded Tanker 400",
    driver: "Dmitri Petro",
    ownerName: "SafeChemicals Corp",
    cargoCapability: "Hazardous",
    capacityKg: 6000,
    costFlat: 58000,
    costPerKm: 410,
    specialSensor: "Triple hazmat backup seals & containment feed"
  },
  {
    id: "HIRE-503",
    name: "CryoFreeze Heavy Thermo",
    driver: "John Kowalski",
    ownerName: "IceRoad Carriers",
    cargoCapability: "Refrigerated",
    capacityKg: 4000,
    costFlat: 38000,
    costPerKm: 320,
    specialSensor: "Chilled backup compressor telemetry loop"
  },
  {
    id: "HIRE-504",
    name: "Titan Gigantic Rig Carrier",
    driver: "Buck Thorne",
    ownerName: "HeavyHaul Operations",
    cargoCapability: "Oversized",
    capacityKg: 10000,
    costFlat: 75000,
    costPerKm: 580,
    specialSensor: "Escort beacon warning array"
  },
  {
    id: "HIRE-505",
    name: "Volt eVantage Delivery Van",
    driver: "Mia Chen",
    ownerName: "GreenVolt Movers",
    cargoCapability: "Express",
    capacityKg: 1800,
    costFlat: 18000,
    costPerKm: 150,
    specialSensor: "High energy quickcharge batteries"
  }
];

let securityPlans: SecurityTransferPlan[] = [];

let incidents: IncidentAlert[] = [
  {
    id: "INC-201",
    type: "congestion",
    message: "Heavy industrial congestion on SoMa corridor near highway exit",
    latitude: 37.7715,
    longitude: -122.4045,
    severity: "high",
    affectedRouteIds: ["TRK-101"],
  },
  {
    id: "INC-202",
    type: "construction",
    message: "Bridge lane closures causing single-file slow throughput",
    latitude: 37.7990,
    longitude: -122.4210,
    severity: "medium",
    affectedRouteIds: [],
  }
];

// Helper to update ship coordinate vectors over time (Simulated Real-Time Engine)
let lastUpdateTimestamp = Date.now();

const updateSimulatedFleet = () => {
  const now = Date.now();
  const diffSec = (now - lastUpdateTimestamp) / 1000;
  lastUpdateTimestamp = now;

  // Maximum delta step per tick
  const STEP_RATIO = 0.0022 * diffSec; // adjusted simulation velocity

  vehicles = vehicles.map((v) => {
    if (v.lockdownEnabled) {
      v.speedKmh = 0;
      return v;
    }

    if (v.status !== "transit") {
      // If idle or loading, sometimes complete loading or switch around
      if (v.status === "loading" && Math.random() < 0.04 * diffSec) {
        v.status = "transit";
        v.routeIndex = 1; // start moving toward first route stop
      }
      return v;
    }

    if (v.currentRoute.length <= 1) {
      v.status = "idle";
      v.speedKmh = 0;
      return v;
    }

    const targetIdx = v.routeIndex;
    const targetId = v.currentRoute[targetIdx];
    if (!targetId) {
      v.status = "completed";
      v.speedKmh = 0;
      return v;
    }

    // Get target coordinates
    let targetLat = depotHub.latitude;
    let targetLng = depotHub.longitude;

    if (targetId !== "DEP-01") {
      const targetWp = waypoints.find((w) => w.id === targetId);
      if (targetWp) {
        targetLat = targetWp.latitude;
        targetLng = targetWp.longitude;
      }
    }

    // Calculate distance vector
    const dLat = targetLat - v.latitude;
    const dLng = targetLng - v.longitude;
    const distanceToTarget = Math.sqrt(dLat * dLat + dLng * dLng);

    // Speed setting based on goods specification (Custom Handling Protocols)
    if (v.cargoType === "Fragile") {
      v.speedKmh = 28; // Cautious suspension velocity
    } else if (v.cargoType === "Oversized") {
      v.speedKmh = 24; // Bridge/ escort speed bottleneck
    } else if (v.cargoType === "Express") {
      v.speedKmh = 66; // High speed prioritization
    } else if (v.cargoType === "Hazardous") {
      v.speedKmh = 36; // Regulations compliant pacing
    } else {
      v.speedKmh = 50; // Standard speed
    }

    // Is there an incident nearby slowing us down?
    const incidentSlowdown = incidents.some(
      (inc) =>
        Math.sqrt((inc.latitude - v.latitude) ** 2 + (inc.longitude - v.longitude) ** 2) < 0.008
    );
    if (incidentSlowdown) {
      v.speedKmh = Math.max(8, v.speedKmh - 22);
    }

    if (distanceToTarget < 0.001) {
      // Vehicle arrived at waypoint
      v.latitude = targetLat;
      v.longitude = targetLng;

      if (!v.completedStops.includes(targetId)) {
        v.completedStops.push(targetId);
      }

      // Mark waypoint as loading or delivered
      if (targetId !== "DEP-01") {
        waypoints = waypoints.map((w) => {
          if (w.id === targetId) {
            return { ...w, status: "delivered" };
          }
          return w;
        });
      }

      // Progress to next route index or complete
      if (targetIdx + 1 < v.currentRoute.length) {
        v.routeIndex = targetIdx + 1;
        // Turn loading for a short phase
        v.status = "loading";
        v.speedKmh = 0;
        v.etaMinutes = Math.floor(6 + Math.random() * 12);
      } else {
        v.status = "completed";
        v.speedKmh = 0;
        v.routeIndex = 0;
        v.currentRoute = ["DEP-01"];
        v.completedStops = ["DEP-01"];
        v.etaMinutes = 0;

        // Calculate contract payouts dynamically for hired truck completed deliveries
        if (v.isHired && !v.ownerPaid) {
          const flatRate = v.id === "HIRE-501" ? 25000 : v.id === "HIRE-502" ? 58000 : v.id === "HIRE-503" ? 38000 : v.id === "HIRE-504" ? 75000 : 18000;
          v.ownerPaymentAmount = flatRate + Math.round((v.hireCostPerKm || 150) * 85);
        }
      }
    } else {
      // Step closer
      const step = Math.min(STEP_RATIO, distanceToTarget);
      v.latitude += (dLat / distanceToTarget) * step;
      v.longitude += (dLng / distanceToTarget) * step;

      // Realistic fuel depletion
      v.fuelLevel = Math.max(10, v.fuelLevel - 0.02 * diffSec);

      // Simple real-time ETA calculation (miles estimated)
      const miles = distanceToTarget * 111; // rough conversion factor
      v.etaMinutes = Math.ceil((miles / v.speedKmh) * 60 + 1);
    }

    return v;
  });

  // Security proximity scan: check for unauthorized co-location theft risk
  vehicles.forEach((v1) => {
    vehicles.forEach((v2) => {
      if (v1.id !== v2.id) {
        const dx = v1.latitude - v2.latitude;
        const dy = v1.longitude - v2.longitude;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Threshold (~350 meters)
        if (dist < 0.0035) {
          const isSpd1 = v1.status !== "transit" || v1.speedKmh < 10;
          const isSpd2 = v2.status !== "transit" || v2.speedKmh < 10;
          const bothStationary = isSpd1 && isSpd2;

          if (bothStationary) {
            // Is there a pre-registered plan?
            const approvedPlanIndex = securityPlans.findIndex(plan =>
              plan.status === "approved" &&
              ((plan.sourceVehicleId === v1.id && plan.targetVehicleId === v2.id) ||
               (plan.sourceVehicleId === v2.id && plan.targetVehicleId === v1.id))
            );

            if (approvedPlanIndex === -1) {
              // No authorized transfer plan: potential cargo siphoning or transshipment theft!
              v1.cargoSealStatus = "unauthorized_breach";
              v2.cargoSealStatus = "unauthorized_breach";

              const incidentId = `ALRT-THEFT-${v1.id}-${v2.id}`;
              if (!incidents.some(inc => inc.id === incidentId)) {
                incidents.push({
                  id: incidentId,
                  type: "accident",
                  message: `🚨 THEFT BREACH: Unauthorized cargo transfer proximity detected between ${v1.id} & ${v2.id}! Doors locked automatically. Dispatch remote intervention requested.`,
                  latitude: (v1.latitude + v2.latitude) / 2,
                  longitude: (v1.longitude + v2.longitude) / 2,
                  severity: "high",
                  affectedRouteIds: [v1.id, v2.id]
                });
              }
            } else {
              const plan = securityPlans[approvedPlanIndex];
              // Safe handshake code matched! Complete transfer
              const volume = plan.volumeKg;
              
              const capPct1 = Math.round((volume / v1.capacityKg) * 100);
              const capPct2 = Math.round((volume / v2.capacityKg) * 100);

              v1.currentCapacity = Math.max(0, v1.currentCapacity - capPct1);
              v2.currentCapacity = Math.min(100, v2.currentCapacity + capPct2);

              v1.cargoSealStatus = "authorized_unlock";
              v2.cargoSealStatus = "authorized_unlock";

              // Completed!
              securityPlans[approvedPlanIndex].status = "completed";

              const incidentId = `TRAN-OK-${plan.id}`;
              if (!incidents.some(inc => inc.id === incidentId)) {
                incidents.push({
                  id: incidentId,
                  type: "congestion",
                  message: `🔐 SECURED TRANSIT: Pre-authorized cargo transfer executed successfully. Transferred ${volume} kg between ${v1.id} and ${v2.id} with authorized lock handshake.`,
                  latitude: (v1.latitude + v2.latitude) / 2,
                  longitude: (v1.longitude + v2.longitude) / 2,
                  severity: "low",
                  affectedRouteIds: [v1.id, v2.id]
                });
              }
            }
          }
        }
      }
    });
  });
};

/* ================== API ENDPOINTS ================== */

// Health & environment details
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date() });
});

// Fetch current fleet and waypoints
app.get("/api/fleet", (req, res) => {
  updateSimulatedFleet();
  res.json({
    depot: depotHub,
    waypoints,
    vehicles,
    incidents,
    securityPlans,
  });
});

// Authorize a digital cargo transfer plan between two vehicles
app.post("/api/security/authorize-transfer", (req, res) => {
  const { sourceVehicleId, targetVehicleId, volumeKg } = req.body;
  if (!sourceVehicleId || !targetVehicleId || !volumeKg) {
    return res.status(400).json({ error: "Source, target, and volume are required." });
  }

  // Generate OTP dynamic security key
  const authCode = Math.floor(1000 + Math.random() * 9000).toString();
  const newPlan: SecurityTransferPlan = {
    id: `SEC-TRSF-${Math.floor(100 + Math.random() * 900)}`,
    sourceVehicleId,
    targetVehicleId,
    authCode,
    volumeKg: Number(volumeKg),
    createdAt: new Date().toISOString(),
    status: "approved", // pre-approved by central dispatch
  };

  securityPlans.push(newPlan);

  // Update source and target vehicle security passcodes
  vehicles = vehicles.map(v => {
    if (v.id === sourceVehicleId || v.id === targetVehicleId) {
      return { ...v, securityPasscode: authCode };
    }
    return v;
  });

  res.json({ success: true, plan: newPlan });
});

// Submit lock overlay code
app.post("/api/security/submit-unlock-code", (req, res) => {
  const { vehicleId, passcode } = req.body;
  const vehicle = vehicles.find(v => v.id === vehicleId);
  if (!vehicle) {
    return res.status(404).json({ error: "Vehicle not found." });
  }

  if (vehicle.securityPasscode === passcode) {
    vehicles = vehicles.map(v => {
      if (v.id === vehicleId) {
        return { ...v, cargoSealStatus: "authorized_unlock" };
      }
      return v;
    });
    return res.json({ success: true, message: `OTP Verified. Cargo hold unlocked for ${vehicleId}.` });
  } else {
    return res.status(400).json({ error: "Access Denied: Invalid security passcode." });
  }
});

// Toggle vehicle remote immobilization lockdown
app.post("/api/security/toggle-lockdown", (req, res) => {
  const { vehicleId } = req.body;
  let state = false;
  vehicles = vehicles.map(v => {
    if (v.id === vehicleId) {
      state = !v.lockdownEnabled;
      return { ...v, lockdownEnabled: state };
    }
    return v;
  });
  res.json({ success: true, lockdownEnabled: state });
});

// Manually re-secure vehicle seal (Dismiss alarm)
app.post("/api/security/re-secure-seal", (req, res) => {
  const { vehicleId } = req.body;
  // Reset seal status and generate new base passcode
  const nextCode = Math.floor(1000 + Math.random() * 9000).toString();
  vehicles = vehicles.map(v => {
    if (v.id === vehicleId) {
      return { ...v, cargoSealStatus: "secured", securityPasscode: nextCode };
    }
    return v;
  });

  // Also remove relevant theft alarms from incidents list
  incidents = incidents.filter(inc => !inc.id.includes(`ALRT-THEFT-${vehicleId}`) && !inc.id.includes(`-${vehicleId}`));

  res.json({ success: true, message: `Electronic cargo lock re-engaged for ${vehicleId}. Alarm dismissed.` });
});

// --- HIRED TRUCKS MARKETPLACE ENDPOINTS ---

// Get all trucks available for hire, along with their active subscription/hired status in our fleet
app.get("/api/hire/marketplace", (req, res) => {
  const activeIds = vehicles.map(v => v.id);
  const data = hiredTrucksMarket.map(item => ({
    ...item,
    isHired: activeIds.includes(item.id),
  }));
  res.json({ success: true, marketplace: data });
});

// Contract & hire a specific truck depending on goods specification
app.post("/api/hire/contract", (req, res) => {
  const { truckId } = req.body;
  const isAlreadyActive = vehicles.some(v => v.id === truckId);
  if (isAlreadyActive) {
    return res.status(400).json({ error: "This truck is already contracted and active in your fleet." });
  }

  const spec = hiredTrucksMarket.find(t => t.id === truckId);
  if (!spec) {
    return res.status(404).json({ error: "Truck specification profile not found in marketplace database." });
  }

  // Build the live vehicle state
  const newHiredVehicle: Vehicle = {
    id: spec.id,
    name: spec.name,
    driver: spec.driver,
    status: "idle",
    latitude: 37.7749, // start at Depot
    longitude: -122.4194, // start at Depot
    currentCapacity: 0,
    capacityKg: spec.capacityKg,
    fuelLevel: 100,
    speedKmh: 0,
    currentRoute: ["DEP-01"],
    routeIndex: 0,
    completedStops: ["DEP-01"],
    etaMinutes: 0,
    cargoType: spec.cargoCapability,
    temperatureCelsius: spec.cargoCapability === "Refrigerated" || spec.cargoCapability === "Perishable" ? 4.0 : undefined,
    cargoSealStatus: "secured",
    securityPasscode: Math.floor(1000 + Math.random() * 9000).toString(),
    lockdownEnabled: false,
    isHired: true,
    hireCostPerKm: spec.costPerKm,
    ownerName: spec.ownerName,
    ownerPaid: false,
    ownerPaymentAmount: spec.costFlat, // initial flat cost is already guaranteed
  };

  vehicles.push(newHiredVehicle);
  res.json({ success: true, vehicle: newHiredVehicle, message: `Successfully hired ${spec.name} for ${spec.cargoCapability} transport!` });
});

// Pay the owner of the truck after completion of task
app.post("/api/hire/payout", (req, res) => {
  const { vehicleId } = req.body;
  let updated = false;
  let paidAmount = 0;
  vehicles = vehicles.map(v => {
    if (v.id === vehicleId && v.isHired) {
      updated = true;
      paidAmount = v.ownerPaymentAmount || 18000;
      return { ...v, ownerPaid: true };
    }
    return v;
  });

  if (!updated) {
    return res.status(404).json({ error: "Active hired asset not found, or is a corporate owned truck (not hired)." });
  }

  res.json({ success: true, paidAmount, message: `Disbursed payment of KSh ${paidAmount.toLocaleString()} successfully to owner of ${vehicleId}.` });
});

// Dismiss & return hired vehicle once paid and complete
app.post("/api/hire/dismiss", (req, res) => {
  const { vehicleId } = req.body;
  const target = vehicles.find(v => v.id === vehicleId);
  if (!target) {
    return res.status(404).json({ error: "Contracted vehicle not found in live fleet." });
  }

  vehicles = vehicles.filter(v => v.id !== vehicleId);
  res.json({ success: true, message: `Contract ended. Released truck ${vehicleId} back to the owner.` });
});

// Manually trigger incident injection to demonstrate fleet dynamic response
app.post("/api/incidents/add", (req, res) => {
  const { type, message, latitude, longitude, severity } = req.body;
  const newIncident: IncidentAlert = {
    id: `INC-${Math.floor(100 + Math.random() * 900)}`,
    type: type || "congestion",
    message: message || "General roadway slowdown reported",
    latitude: latitude || 37.765 + Math.random() * 0.03,
    longitude: longitude || -122.45 + Math.random() * 0.06,
    severity: severity || "medium",
    affectedRouteIds: [],
  };
  incidents.push(newIncident);
  res.json({ success: true, incident: newIncident });
});

// Clear incident alerts
app.post("/api/incidents/clear", (req, res) => {
  incidents = [];
  res.json({ success: true, message: "All roadway alerts cleared." });
});

// Admin reset of deliveries
app.post("/api/fleet/reset", (req, res) => {
  waypoints = INITIAL_WAYPOINTS.map(w => ({ ...w, status: "pending" }));
  securityPlans = [];
  vehicles = [
    {
      id: "TRK-101",
      name: "Phoenix-I Heavy Carrier",
      driver: "Elena Rostova",
      status: "idle",
      latitude: 37.7749,
      longitude: -122.4194,
      currentCapacity: 0,
      capacityKg: 5000,
      fuelLevel: 95,
      speedKmh: 0,
      currentRoute: ["DEP-01"],
      routeIndex: 0,
      completedStops: ["DEP-01"],
      etaMinutes: 0,
      cargoType: "Standard",
      cargoSealStatus: "secured",
      securityPasscode: "4821",
      lockdownEnabled: false,
    },
    {
      id: "TRK-102",
      name: "Vanguard Refrigerated Express",
      driver: "Marcus Vance",
      status: "idle",
      latitude: 37.7749,
      longitude: -122.4194,
      currentCapacity: 0,
      capacityKg: 3500,
      fuelLevel: 98,
      speedKmh: 0,
      currentRoute: ["DEP-01"],
      routeIndex: 0,
      completedStops: ["DEP-01"],
      etaMinutes: 0,
      cargoType: "Refrigerated",
      temperatureCelsius: 4.0,
      cargoSealStatus: "secured",
      securityPasscode: "9914",
      lockdownEnabled: false,
    },
    {
      id: "TRK-103",
      name: "Starlight Cargo Runner",
      driver: "Lars Sorensen",
      status: "idle",
      latitude: 37.7749,
      longitude: -122.4194,
      currentCapacity: 0,
      capacityKg: 3000,
      fuelLevel: 90,
      speedKmh: 0,
      currentRoute: ["DEP-01"],
      routeIndex: 0,
      completedStops: ["DEP-01"],
      etaMinutes: 0,
      cargoType: "Express",
      cargoSealStatus: "secured",
      securityPasscode: "3740",
      lockdownEnabled: false,
    },
    {
      id: "TRK-104",
      name: "EcoGlide Fleet Van",
      driver: "Zara Patel",
      status: "idle",
      latitude: 37.7749,
      longitude: -122.4194,
      currentCapacity: 0,
      capacityKg: 2000,
      fuelLevel: 100,
      speedKmh: 0,
      currentRoute: ["DEP-01"],
      routeIndex: 0,
      completedStops: ["DEP-01"],
      etaMinutes: 0,
      cargoType: "Perishable",
      temperatureCelsius: 2.0,
      cargoSealStatus: "secured",
      securityPasscode: "8206",
      lockdownEnabled: false,
    }
  ];
  res.json({ success: true, message: "Fleet simulation reset successfully." });
});

// Add new custom waypoint via interactive map tap
app.post("/api/waypoints/add", (req, res) => {
  const { name, latitude, longitude, priority, demandVolume, timeWindow, address } = req.body;
  
  if (!name || !latitude || !longitude) {
    return res.status(400).json({ error: "Name, latitude, and longitude are required." });
  }

  const newWp: Waypoint = {
    id: `WPT-${Math.floor(100 + Math.random() * 900)}`,
    name,
    latitude,
    longitude,
    address: address || "Custom Geo-Location",
    priority: priority || "medium",
    demandVolume: Number(demandVolume) || 500,
    timeWindow: timeWindow || "11:00 - 15:00",
    status: "pending",
  };

  waypoints.push(newWp);
  res.json({ success: true, waypoint: newWp });
});

// route optimization algorithm using server-side Gemini 3.5 Flash
app.post("/api/optimize", async (req, res) => {
  const { activeVehicleIds, activeWaypointIds } = req.body;

  if (!activeVehicleIds || activeVehicleIds.length === 0) {
    return res.status(400).json({ error: "Please select at least one vehicle to dispatch." });
  }

  if (!activeWaypointIds || activeWaypointIds.length === 0) {
    return res.status(400).json({ error: "Please select at least one delivery destination waypoint." });
  }

  // Gather actual objects
  const selectedVehicles = vehicles.filter((v) => activeVehicleIds.includes(v.id));
  const selectedWaypoints = waypoints.filter((w) => activeWaypointIds.includes(w.id));

  // If no Gemini client is available due to missing key, run high-quality local heuristic
  const ai = getGeminiClient();
  
  if (!ai) {
    console.log("No Gemini API client configured, running deterministic heuristic.");
    const results = runLocalHeuristicRouteOptimization(selectedVehicles, selectedWaypoints);
    return res.json(results);
  }

  try {
    // Construct rich text instructions for route optimization
    const queryPrompt = `
You are an expert dispatcher and logistics operations researcher. Optimize delivery routes for a fleet of vehicles in San Francisco.
Starting Hub address: ${depotHub.name} (${depotHub.latitude}, ${depotHub.longitude})

Dispatched Fleet in service:
${selectedVehicles.map(v => `- Vehicle ${v.id} (${v.name}): Capacity = ${v.capacityKg} kg. Current cargo status = ${v.cargoType}`).join("\n")}

Delivery cargo drop points:
${selectedWaypoints.map(w => `- Waypoint ${w.id} (${w.name}): Location = (${w.latitude}, ${w.longitude}), Volume = ${w.demandVolume} kg, Priority = ${w.priority}, Time slot = ${w.timeWindow}`).join("\n")}

Instructions:
1. Divide these Waypoint IDs among the available vehicles to optimize routes.
2. Respect capacity bounds of each vehicle (sum of waypoint volumes allocated to a truck cannot exceed its max capacity).
3. Attempt to group waypoints that are geographically clustered to reduce travel times.
4. Set the sequence of stop IDs for each vehicle. The starting point must be DEP-01, and returning to the hub is assumed (so do NOT list DEP-01 as a waypoint stop in the sequence, just list the stops they should make, e.g. ["WPT-01", "WPT-02"]).
5. Estimate total travel distance in km, transit duration in minutes, and describe why this clustering is optimized (e.g. grouped North region vs. South region).
6. Calculate savings before and after this layout comparison.
7. Return the solution strictly matching the JSON format.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: queryPrompt,
      config: {
        systemInstruction: "You are the central Routing Optimizer Engine. Generate optimized multi-vehicle route schedules. Always return valid structural JSON matching the exact schema definition.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            optimizedRoutes: {
              type: Type.ARRAY,
              description: "Array of routes, one object for each participating vehicle.",
              items: {
                type: Type.OBJECT,
                properties: {
                  vehicleId: { type: Type.STRING },
                  stopIds: {
                    type: Type.ARRAY,
                    description: "Ordered sequence of target waypoint IDs to deliver to.",
                    items: { type: Type.STRING }
                  },
                  totalDistanceKm: { type: Type.NUMBER },
                  estimatedDurationMin: { type: Type.NUMBER },
                  cargoLoadedKg: { type: Type.NUMBER }
                },
                required: ["vehicleId", "stopIds", "totalDistanceKm", "estimatedDurationMin", "cargoLoadedKg"]
              }
            },
            explanation: { type: Type.STRING },
            distanceBeforeKm: { type: Type.NUMBER },
            distanceAfterKm: { type: Type.NUMBER },
            savingsPercent: { type: Type.NUMBER },
            co2SavedKg: { type: Type.NUMBER }
          },
          required: ["optimizedRoutes", "explanation", "distanceBeforeKm", "distanceAfterKm", "savingsPercent", "co2SavedKg"]
        }
      }
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error("No response output from Gemini model.");
    }

    const resultData: OptimizationResponse = JSON.parse(responseText);

    // Apply the routes in memory to trace real-time tracking motion
    applyRoutesToFleet(resultData.optimizedRoutes);

    return res.json(resultData);

  } catch (error: any) {
    console.error("Gemini Route optimization failed:", error);
    // Fall back to local clustering algorithm in case of API failure or JSON parse mismatch
    const fallbackResults = runLocalHeuristicRouteOptimization(selectedVehicles, selectedWaypoints);
    fallbackResults.explanation = `Routing optimized using local greedy clustering. (Gemini offline: ${error.message || "Parse Error"})`;
    applyRoutesToFleet(fallbackResults.optimizedRoutes);
    return res.json(fallbackResults);
  }
});

// Helper: Local routing heuristic for robustness and offline support
function runLocalHeuristicRouteOptimization(selectedVehicles: Vehicle[], selectedWaypoints: Waypoint[]): OptimizationResponse {
  // Sort waypoints by longitude (West-to-East sweep) to group logically
  const sortedWps = [...selectedWaypoints].sort((a, b) => a.longitude - b.longitude);
  
  const optimizedRoutes: any[] = [];
  let currentWpIndex = 0;

  // Distribute among vehicles based on basic volume constraints
  selectedVehicles.forEach((veh, index) => {
    const stopIds: string[] = [];
    let load = 0;
    
    while (currentWpIndex < sortedWps.length) {
      const nextWp = sortedWps[currentWpIndex];
      // capacity check
      if (load + nextWp.demandVolume <= veh.capacityKg) {
        stopIds.push(nextWp.id);
        load += nextWp.demandVolume;
        currentWpIndex++;
      } else {
        // vehicle full
        break;
      }
    }

    // fallback: if a vehicle got absolutely nothing, and there are still stops, force at least one!
    if (stopIds.length === 0 && currentWpIndex < sortedWps.length) {
      const nextWp = sortedWps[currentWpIndex];
      stopIds.push(nextWp.id);
      load += nextWp.demandVolume;
      currentWpIndex++;
    }

    // Calculate approximate routing distance
    // depot to waypoints, in order, then back to depot
    let lastLat = depotHub.latitude;
    let lastLng = depotHub.longitude;
    let totalDistDeg = 0;

    stopIds.forEach((sid) => {
      const stopObj = selectedWaypoints.find(w => w.id === sid);
      if (stopObj) {
        totalDistDeg += Math.hypot(stopObj.latitude - lastLat, stopObj.longitude - lastLng);
        lastLat = stopObj.latitude;
        lastLng = stopObj.longitude;
      }
    });
    // return flight
    totalDistDeg += Math.hypot(depotHub.latitude - lastLat, depotHub.longitude - lastLng);
    
    const km = parseFloat((totalDistDeg * 111).toFixed(1)); // Approx degree distance to KM
    const min = Math.ceil((km / 45) * 60 + stopIds.length * 5); // 45 km/h avg, plus 5 mins loading/unloading per stop

    optimizedRoutes.push({
      vehicleId: veh.id,
      stopIds,
      totalDistanceKm: km,
      estimatedDurationMin: min,
      cargoLoadedKg: load,
    });
  });

  const distAfter = parseFloat(optimizedRoutes.reduce((acc, r) => acc + r.totalDistanceKm, 0).toFixed(1));
  const distBefore = parseFloat((distAfter * 1.35).toFixed(1)); // Arbitrary 25-35% saving ratio simulation
  const savedPercent = parseFloat(((distBefore - distAfter) / distBefore * 100).toFixed(1)) || 26.5;
  const co2Saved = parseFloat(( (distBefore - distAfter) * 0.24 ).toFixed(1)) || 14.5; // roughly 240g CO2 per km for commercial trucks

  return {
    optimizedRoutes,
    explanation: `Geographical clustering deployed with a sweep algorithm to divide stops from West to East across San Francisco districts, minimizing crossover routing overheads.`,
    distanceBeforeKm: distBefore,
    distanceAfterKm: distAfter,
    savingsPercent: savedPercent,
    co2SavedKg: co2Saved,
  };
}

// Apply the route allocations in memory
function applyRoutesToFleet(routeAllocations: any[]) {
  vehicles = vehicles.map((v) => {
    const allocation = routeAllocations.find((alloc) => alloc.vehicleId === v.id);
    if (allocation && allocation.stopIds && allocation.stopIds.length > 0) {
      // Build real current sequence: Depot -> Stop1 -> Stop2 -> Depot
      v.currentRoute = ["DEP-01", ...allocation.stopIds, "DEP-01"];
      v.routeIndex = 1; // target first waypoint
      v.completedStops = ["DEP-01"];
      v.status = "transit";
      v.currentCapacity = Math.min(100, Math.round((allocation.cargoLoadedKg / v.capacityKg) * 100));
      v.speedKmh = 48;

      // Update Waypoints status as assigned to this vehicle
      allocation.stopIds.forEach((wpId: string) => {
        waypoints = waypoints.map((w) => {
          if (w.id === wpId) {
            return { ...w, status: "assigned" };
          }
          return w;
        });
      });
    }
    return v;
  });
}

/* ================== VITE MIDDLEWARE CONFIG ================== */

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Logistics Routing Server operational at http://0.0.0.0:${PORT}`);
  });
}

startServer();
