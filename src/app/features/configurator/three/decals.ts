import * as THREE from 'three';

import { CarConfiguration } from '../../../core/models/car-configuration';

export class Decals {
  // Dynamic shader uniforms

  private readonly stripeMode = {
    value: 0,
  };

  private readonly stripeColor = {
    value: new THREE.Color('#FFFFFF'),
  };

  // ==================================================
  // INITIALIZATION
  // ==================================================

  initialize(model: THREE.Group, paintMaterials: Set<THREE.MeshStandardMaterial>): void {
    if (paintMaterials.size === 0) return;

    model.updateMatrixWorld(true);

    // ==========================================
    // VEHICLE DIMENSIONS
    // ==========================================

    const boundingBox = new THREE.Box3().setFromObject(model);

    const size = boundingBox.getSize(new THREE.Vector3());

    const center = boundingBox.getCenter(new THREE.Vector3());

    const lengthAlongX = size.x > size.z;

    const vehicleWidth = lengthAlongX ? size.z : size.x;

    const lateralCenter = lengthAlongX ? center.z : center.x;

    // ==========================================
    // STRIPE DIMENSIONS
    // ==========================================

    const stripeWidth = vehicleWidth * 0.12;

    const stripeGap = vehicleWidth * 0.035;

    const singleStripeWidth = vehicleWidth * 0.2;

    const minimumHeight = boundingBox.min.y + size.y * 0.48;

    // ==========================================
    // ISOLATE PAINT MATERIALS
    // ==========================================

    const clonedMaterials = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();

    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const replaceMaterial = (material: THREE.Material): THREE.Material => {
        if (!(material instanceof THREE.MeshStandardMaterial) || !paintMaterials.has(material)) {
          return material;
        }

        const existingClone = clonedMaterials.get(material);

        if (existingClone) {
          return existingClone;
        }

        const clonedMaterial = material.clone();

        clonedMaterial.name = `${material.name}_Decals`;

        clonedMaterials.set(material, clonedMaterial);

        return clonedMaterial;
      };

      if (Array.isArray(object.material)) {
        object.material = object.material.map(replaceMaterial);
      } else {
        object.material = replaceMaterial(object.material);
      }
    });

    // ==========================================
    // UPDATE CUSTOMIZABLE PAINT MATERIALS
    // ==========================================

    for (const [original, cloned] of clonedMaterials) {
      paintMaterials.delete(original);

      paintMaterials.add(cloned);
    }

    // ==========================================
    // CUSTOM SHADER
    // ==========================================

    for (const material of clonedMaterials.values()) {
      const originalOnBeforeCompile = material.onBeforeCompile;

      const originalCacheKey = material.customProgramCacheKey();

      material.onBeforeCompile = (shader, renderer) => {
        originalOnBeforeCompile.call(material, shader, renderer);

        // Dynamic uniforms

        shader.uniforms['uStripeMode'] = this.stripeMode;

        shader.uniforms['uStripeColor'] = this.stripeColor;

        // Static uniforms

        shader.uniforms['uStripeWidth'] = {
          value: stripeWidth,
        };

        shader.uniforms['uStripeGap'] = {
          value: stripeGap,
        };

        shader.uniforms['uSingleStripeWidth'] = {
          value: singleStripeWidth,
        };

        shader.uniforms['uLateralCenter'] = {
          value: lateralCenter,
        };

        shader.uniforms['uMinimumHeight'] = {
          value: minimumHeight,
        };

        shader.uniforms['uLengthAlongX'] = {
          value: lengthAlongX ? 1 : 0,
        };

        // ======================================
        // VERTEX SHADER
        // ======================================

        shader.vertexShader = shader.vertexShader.replace(
          '#include <common>',

          `
                        #include <common>

                        varying vec3 vDecalPosition;
                        `,
        );

        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>',

          `
                        vDecalPosition = (
                            modelMatrix *
                            vec4(transformed, 1.0)
                        ).xyz;

                        #include <project_vertex>
                        `,
        );

        // ======================================
        // FRAGMENT SHADER
        // ======================================

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <common>',

          `
                        #include <common>

                        varying vec3 vDecalPosition;

                        uniform float uStripeMode;
                        uniform vec3 uStripeColor;

                        uniform float uStripeWidth;
                        uniform float uStripeGap;
                        uniform float uSingleStripeWidth;

                        uniform float uLateralCenter;
                        uniform float uMinimumHeight;
                        uniform float uLengthAlongX;
                        `,
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',

          `
                        #include <color_fragment>


                        // Apply decals only when enabled

                        if (uStripeMode > 0.5) {


                            float lateralPosition =
                                uLengthAlongX > 0.5
                                    ? vDecalPosition.z
                                    : vDecalPosition.x;


                            float distanceFromCenter = abs(
                                lateralPosition - uLateralCenter
                            );


                            float stripeMask = 0.0;


                            // Single stripe

                            if (uStripeMode < 1.5) {

                                stripeMask = 1.0 - step(

                                    uSingleStripeWidth * 0.5,

                                    distanceFromCenter

                                );

                            }


                            // Double stripe

                            else {

                                float innerEdge =
                                    uStripeGap * 0.5;

                                float outerEdge =
                                    innerEdge + uStripeWidth;


                                stripeMask =

                                    step(
                                        innerEdge,
                                        distanceFromCenter
                                    )

                                    *

                                    (
                                        1.0 - step(
                                            outerEdge,
                                            distanceFromCenter
                                        )
                                    );

                            }


                            // Limit decals to the upper body

                            float heightMask = step(

                                uMinimumHeight,

                                vDecalPosition.y

                            );


                            float decalMask =
                                stripeMask * heightMask;


                            // Apply stripe color

                            diffuseColor.rgb = mix(

                                diffuseColor.rgb,

                                uStripeColor,

                                decalMask

                            );

                        }
                        `,
        );
      };

      // Dedicated shader cache key

      material.customProgramCacheKey = () => `${originalCacheKey}_autolab_decals_v3`;

      material.needsUpdate = true;
    }

    // ==========================================
    // DISPOSE UNUSED ORIGINAL MATERIALS
    // ==========================================

    const usedMaterials = new Set<THREE.Material>();

    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const materials = Array.isArray(object.material) ? object.material : [object.material];

      for (const material of materials) {
        usedMaterials.add(material);
      }
    });

    for (const original of clonedMaterials.keys()) {
      if (!usedMaterials.has(original)) {
        original.dispose();
      }
    }
  }

  // ==================================================
  // APPLY CONFIGURATION
  // ==================================================

  applyConfiguration(configuration: CarConfiguration): void {
    switch (configuration.decalType) {
      case 'single':
        this.stripeMode.value = 1;

        break;

      case 'double':
        this.stripeMode.value = 2;

        break;

      case 'original':

      default:
        this.stripeMode.value = 0;

        break;
    }

    this.stripeColor.value.set(configuration.decalColor);
  }

  // ==================================================
  // RESET SHADER STATE
  // ==================================================

  reset(): void {
    this.stripeMode.value = 0;

    this.stripeColor.value.set('#FFFFFF');
  }
}
