/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DimensionMode = '2D' | '3D';

export interface Vector2D {
  x: number;
  y: number;
}

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export interface ConfigOptions {
  showGrid: boolean;
  showComponents: boolean;
  showProjections: boolean;
  autoRotate: boolean;
  showOriginalComponents?: boolean;
  showResultantComponents?: boolean;
}
