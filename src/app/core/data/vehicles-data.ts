import { Vehicle } from '../models/vehicle-model';

export const VEHICLES: readonly Vehicle[] = [
  // ==================================================
  // PORSCHE BOXSTER GTS
  // ==================================================

  {
    id: 'porsche-boxster-gts',
    brand: 'Porsche',
    name: 'Boxster GTS',
    year: 2015,

    modelPath: 'models/porsche-boxster-car.glb',

    performance: {
      power: 330,
      acceleration: 4.7,
      topSpeed: 279,
    },

    paintColors: [
      { name: 'Jet Black', hex: '#000000' },
      { name: 'GT Silver', hex: '#B9BDC3' },
      { name: 'Carrara White', hex: '#F0F0ED' },
      { name: 'Chalk', hex: '#C5C3BA' },
      { name: 'Guards Red', hex: '#C82026' },
      { name: 'Racing Yellow', hex: '#F5C518' },
      { name: 'Agate Grey', hex: '#62615D' },
      { name: 'Sapphire Blue', hex: '#174A91' },
    ],

    materials: {
      paint: ['MAT_718_Car_Paint_Base_00.076'],
      wheels: ['MAT_Hub'],
      brakes: [],
      interior: [],
      windows: ['MAT_Glass.067', 'Porsche_Windshield'],
      windowMeshes: ['SM_Base_', 'SM_SoftTop_', 'SM_RearKit_'],
    },
  },

  // ==================================================
  // FORD MUSTANG GT
  // ==================================================

  {
    id: 'ford-mustang',
    brand: 'Ford',
    name: 'Mustang GT',
    version: 'Fastback',
    year: 2015,

    modelPath: 'models/mustang-car.glb',

    performance: {
      power: 421,
      acceleration: 4.8,
      topSpeed: 250,
    },

    paintColors: [
      { name: 'Shadow Black', hex: '#000000' },
      { name: 'Magnetic Grey', hex: '#50545A' },
      { name: 'Ingot Silver', hex: '#A7ADB4' },
      { name: 'Oxford White', hex: '#F4F4F0' },
      { name: 'Race Red', hex: '#D51C25' },
      { name: 'Competition Orange', hex: '#F05A24' },
      { name: 'Triple Yellow', hex: '#F5D020' },
      { name: 'Deep Impact Blue', hex: '#183F91' },
    ],

    materials: {
      paint: ['FordM_CarPaint_Max_016', 'FordM_CarPaintNormal_Max1'],
      wheels: ['FordM_Rim_Main_Max1', 'FordM_Rim_NoTint_Max1'],
      brakes: [],
      interior: [],
      windows: ['FordM_Glass_WindowFront_Low1'],
      windowMeshes: ['FordDoorL_Glass4', 'FordDoorR_Glass4', 'FordGlass6'],
    },
  },

  // ==================================================
  // CHEVROLET CAMARO SS
  // ==================================================

  {
    id: 'chevrolet-camaro',
    brand: 'Chevrolet',
    name: 'Camaro SS',
    version: '350 Sport Coupé',
    year: 1967,

    modelPath: 'models/camaro-car.glb',

    performance: {
      power: 299,
      acceleration: 8.2,
      topSpeed: 193,
    },

    paintColors: [
      { name: 'Tuxedo Black', hex: '#000000' },
      { name: 'Ermine White', hex: '#EAE5D7' },
      { name: 'Bolero Red', hex: '#A9252B' },
      { name: 'Marina Blue', hex: '#326C9C' },
      { name: 'Royal Plum', hex: '#59354D' },
      { name: 'Mountain Green', hex: '#3F5545' },
      { name: 'Butternut Yellow', hex: '#E3CF87' },
      { name: 'Granada Gold', hex: '#B49A65' },
    ],

    materials: {
      paint: ['CarPaint'],
      wheels: ['rimMat', 'RimB'],
      brakes: [],
      interior: [],
      windows: ['Windows'],
    },
  },

  // ==================================================
  // FERRARI F430
  // ==================================================

  {
    id: 'ferrari-f430',
    brand: 'Ferrari',
    name: 'F430',
    year: 2005,

    modelPath: 'models/ferrari-car.glb',

    performance: {
      power: 490,
      acceleration: 4.0,
      topSpeed: 315,
    },

    paintColors: [
      { name: 'Nero', hex: '#000000' },
      { name: 'Rosso Corsa', hex: '#C81020' },
      { name: 'Rosso Scuderia', hex: '#E32B19' },
      { name: 'Giallo Modena', hex: '#F5CF19' },
      { name: 'Bianco Avus', hex: '#F4F3EF' },
      { name: 'Argento Nürburgring', hex: '#B8BDC3' },
      { name: 'Grigio Silverstone', hex: '#51555B' },
      { name: 'Blu Tour de France', hex: '#203D78' },
    ],

    materials: {
      paint: ['f430Vehicle_Exterior_mm_ext1'],
      wheels: ['f430Vehicle_Exterior_mm_wheel1'],
      brakes: [],
      interior: [],
      windows: ['f430Vehicle_Exterior_mm_windows1'],
      windowMeshes: ['f430LOD_A_GLASS_'],
    },
  },

  // ==================================================
  // NISSAN SKYLINE GT-R
  // ==================================================

  {
    id: 'nissan-skyline',
    brand: 'Nissan',
    name: 'Skyline GT-R',
    version: 'R33',
    year: 1995,

    modelPath: 'models/nissan-skyline-car.glb',

    performance: {
      power: 280,
      acceleration: 5.4,
      topSpeed: 250,
    },

    paintColors: [
      { name: 'Black', hex: '#000000' },
      { name: 'Midnight Purple', hex: '#392641' },
      { name: 'White', hex: '#F0F0EA' },
      { name: 'Sonic Silver', hex: '#B6BBC1' },
      { name: 'Dark Grey', hex: '#50545A' },
      { name: 'Active Red', hex: '#C82026' },
      { name: 'Deep Marine Blue', hex: '#203D64' },
      { name: 'Champion Blue', hex: '#2867B5' },
    ],

    materials: {
      paint: ['carpiaint'],
      wheels: ['r33Vehicle_Exterior_mm_wheel1'],
      brakes: [],
      interior: [],
      windows: ['r33Vehicle_Exterior_mm_windows1'],
      windowMeshes: ['r33LOD_A_GLASS_'],
    },
  },
];
