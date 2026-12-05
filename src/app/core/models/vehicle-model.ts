export interface VehiclePerformance {
  power: number;
  acceleration: number;
  topSpeed: number;
}

// ==================================================
// VEHICLE PAINT COLOR
// ==================================================

export interface VehiclePaintColor {
  name: string;
  hex: string;
}

// ==================================================
// VEHICLE MATERIALS
// ==================================================

export interface VehicleMaterials {
  paint: string[];
  wheels: string[];
  brakes: string[];
  interior: string[];
  windows: string[];
  windowMeshes?: string[];
}

// ==================================================
// VEHICLE
// ==================================================

export interface Vehicle {
  id: string;
  brand: string;
  name: string;
  version?: string;
  year?: number;
  modelPath: string;

  performance?: VehiclePerformance;

  paintColors: readonly VehiclePaintColor[];

  materials: VehicleMaterials;
}
