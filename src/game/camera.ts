import { GAME_CONFIG } from "./config";

/**
 * Battlefield camera presets. Rotation is a lean over the field — subtle
 * angles read as a tilted map without breaking the top-down controls.
 */
export interface CameraAngle {
  id: string;
  label: string;
  rotationDeg: number;
  /** Multiplier applied to GAME_CONFIG.camera.defaultZoom. */
  zoom: number;
}

export const CAMERA_ANGLES: CameraAngle[] = [
  { id: "north", label: "North-up", rotationDeg: 0, zoom: 1 },
  { id: "west", label: "West lean", rotationDeg: -18, zoom: 0.96 },
  { id: "east", label: "East lean", rotationDeg: 18, zoom: 0.96 },
  { id: "tactical", label: "Tactical wide", rotationDeg: 0, zoom: 0.74 },
];

/** Free pinch limits — clamped by the scene on every zoom change. */
export const PINCH = {
  minZoom: GAME_CONFIG.camera.minZoom,
  maxZoom: GAME_CONFIG.camera.maxZoom,
  maxRotationDeg: GAME_CONFIG.camera.pinchMaxRotationDeg,
  deadZone: GAME_CONFIG.camera.pinchDeadZone,
};

/** Never throws: the index wraps in both directions. */
export function cameraAngleAt(index: number): CameraAngle {
  const len = CAMERA_ANGLES.length;
  const i = ((Math.round(index) % len) + len) % len;
  return CAMERA_ANGLES[i];
}
