/**
 * How the home page treats the 3D scene on phones/tablets (viewport < 1024px).
 * Desktop is never affected: it always starts in full 3D.
 *
 *  - 'light-first': phones start in Mode Ringan (2D image, no WebGL, no Three.js download).
 *                   The user can switch 3D on with the "AKTIFKAN 3D" button.
 *  - 'fps-alert'  : phones start in 3D. If the frame rate stays below LOW_FPS_THRESHOLD,
 *                   a dialog asks "Ya, Mode Ringan" or "Tunggu".
 */
export type Mobile3DStrategy = 'light-first' | 'fps-alert';

export const MOBILE_3D_STRATEGY: Mobile3DStrategy = 'fps-alert';

/** Viewports matching this query are treated as "mobile" for the home page 3D scene. */
export const MOBILE_QUERY = '(max-width: 1023px)';

/** fps-alert: average FPS below this (over consecutive windows) triggers the dialog. */
export const LOW_FPS_THRESHOLD = 45;
