export type PaintFinish = 'glossy' | 'matte' | 'metallic';

export type WheelFinish = 'glossy' | 'satin' | 'matte';

export type WindowTint = 'original' | 'light' | 'medium' | 'dark' | 'blackout';

export type DecalType = 'original' | 'single' | 'double';

export interface CarConfiguration {
  color: string;

  finish: PaintFinish;

  wheelColor: string | null;

  wheelFinish: WheelFinish | null;

  lightingEnabled: boolean;

  lightingColor: string;

  lightingIntensity: number;

  windowTint: WindowTint;

  decalType: DecalType;

  decalColor: string;
}
