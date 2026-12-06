import * as THREE from 'three';
import { Vehicle } from '../../../core/models/vehicle-model';

export class PhotoCapture {
  static async capture(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    vehicle: Vehicle,
  ): Promise<void> {
    // Wait for the typography to be available
    await document.fonts.ready;

    const source = renderer.domElement;

    const canvas = document.createElement('canvas');

    canvas.width = source.width;
    canvas.height = source.height;

    const context = canvas.getContext('2d');

    if (!context || !canvas.width || !canvas.height) {
      throw new Error('Unable to create screenshot canvas.');
    }

    // Render and copy the current frame immediately
    renderer.render(scene, camera);

    context.drawImage(source, 0, 0, canvas.width, canvas.height);

    // Add vehicle identity
    this.drawVehicleIdentity(context, canvas, vehicle);

    // Export PNG
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error('Unable to export screenshot.'));
        }
      }, 'image/png');
    });

    const filename = this.createFilename(vehicle);

    this.download(blob, filename);
  }

  private static drawVehicleIdentity(
    context: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    vehicle: Vehicle,
  ): void {
    // Detect portrait screenshots independently
    // of the device pixel ratio
    const isPortrait = canvas.height > canvas.width;

    const scale = isPortrait ? canvas.width / 390 : canvas.width / 1920;

    // Responsive typography
    const padding = (isPortrait ? 20 : 48) * scale;

    const brandSize = (isPortrait ? 12 : 18) * scale;

    const modelSize = (isPortrait ? 32 : 64) * scale;

    const versionSize = (isPortrait ? 14 : 22) * scale;

    const letterSpacing = (isPortrait ? 2 : 3) * scale;

    const dividerWidth = (isPortrait ? 32 : 48) * scale;

    const dividerOffset = (isPortrait ? 24 : 34) * scale;

    const modelOffset = (isPortrait ? 36 : 50) * scale;

    const versionGap = (isPortrait ? 6 : 10) * scale;

    const maxTextWidth = canvas.width - padding * 2;

    const identity = [vehicle.brand.toUpperCase(), vehicle.year].filter(Boolean).join(' / ');

    context.save();

    context.fillStyle = '#242629';
    context.textAlign = 'left';
    context.textBaseline = 'top';

    // Brand and year
    context.font = `500 ${brandSize}px "Inter", sans-serif`;

    context.letterSpacing = `${letterSpacing}px`;

    context.fillText(identity, padding, padding, maxTextWidth);

    // Decorative divider
    const dividerY = padding + dividerOffset;

    context.fillRect(padding, dividerY, dividerWidth, Math.max(1, scale));

    // Model name
    context.letterSpacing = '0px';

    context.font = `italic 600 ${modelSize}px "Space Grotesk", sans-serif`;

    const modelY = padding + modelOffset;

    context.fillText(vehicle.name, padding, modelY, maxTextWidth);

    // Optional vehicle version
    if (vehicle.version) {
      context.font = `400 ${versionSize}px "Inter", sans-serif`;

      context.fillStyle = '#383C40';

      context.fillText(vehicle.version, padding, modelY + modelSize + versionGap, maxTextWidth);
    }

    context.restore();
  }

  private static createFilename(vehicle: Vehicle): string {
    const name = `${vehicle.brand}-${vehicle.name}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    return `autolab-${name}.png`;
  }

  private static download(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  }
}
