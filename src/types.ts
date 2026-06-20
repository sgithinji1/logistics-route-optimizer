/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type VehicleStatus = "transit" | "loading" | "idle" | "delayed" | "completed";
export type CargoSealStatus = "secured" | "authorized_unlock" | "unauthorized_breach";

export type CargoType = "Standard" | "Perishable" | "Hazardous" | "Refrigerated" | "Express" | "Fragile" | "Oversized";

export interface Vehicle {
  id: string;
  name: string;
  driver: string;
  status: VehicleStatus;
  latitude: number;
  longitude: number;
  currentCapacity: number; // percentage (0-100)
  capacityKg: number;
  fuelLevel: number; // percentage (0-100)
  speedKmh: number;
  currentRoute: string[]; // List of waypoint IDs
  routeIndex: number; // Current index in currentRoute
  completedStops: string[]; // Waypoint IDs completed
  etaMinutes: number;
  cargoType: CargoType;
  temperatureCelsius?: number; // relevant for refrigerated
  cargoSealStatus: CargoSealStatus;
  securityPasscode: string;
  lockdownEnabled: boolean;
  isHired?: boolean;
  hireCostPerKm?: number;
  ownerName?: string;
  ownerPaid?: boolean;
  ownerPaymentAmount?: number;
}

export interface TruckForHire {
  id: string;
  name: string;
  driver: string;
  ownerName: string;
  cargoCapability: CargoType;
  capacityKg: number;
  costFlat: number;
  costPerKm: number;
  specialSensor: string; // e.g. "Air-ride Suspension", "Hazmat Seals", "Lockdown Locks", "Active Temp Loggers"
}

export interface SecurityTransferPlan {
  id: string;
  sourceVehicleId: string;
  targetVehicleId: string;
  authCode: string;
  volumeKg: number;
  createdAt: string;
  status: "pending" | "approved" | "completed";
}

export type WaypointPriority = "low" | "medium" | "high";
export type WaypointStatus = "pending" | "assigned" | "loading" | "delivered";

export interface Waypoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  priority: WaypointPriority;
  demandVolume: number; // in kg
  timeWindow: string; // e.g. "08:00 - 10:00"
  status: WaypointStatus;
}

export interface RouteOptimizationResult {
  vehicleId: string;
  stopIds: string[];
  totalDistanceKm: number;
  estimatedDurationMin: number;
  cargoLoadedKg: number;
}

export interface OptimizationResponse {
  optimizedRoutes: RouteOptimizationResult[];
  explanation: string;
  distanceBeforeKm: number;
  distanceAfterKm: number;
  savingsPercent: number;
  co2SavedKg: number;
}

export interface IncidentAlert {
  id: string;
  type: "accident" | "construction" | "congestion" | "weather";
  message: string;
  latitude: number;
  longitude: number;
  severity: "low" | "medium" | "high";
  affectedRouteIds: string[];
}
