import * as THREE from "three";
import {
  DRIVING_BODY_REAR_Z,
  DRIVING_NOSE_TIP_Z,
} from "./trainConstants";

/** Palette calibrated to the RP Developer Express reference concept. */
export const TRAIN_COLORS = {
  pearlWhite: "#f2f4f7",
  navyBlue: "#092654",
  navyDeep: "#061938",
  tealAccent: "#087d76",
  saffron: "#ff9933",
  indiaGreen: "#138808",
  windowTint: "#0b121b",
  windshieldTint: "#080f18",
  charcoalRubber: "#1d2128",
  darkMetal: "#262b33",
  steelMetal: "#7f8794",
  wheelSteel: "#9ba3b0",
  interiorWall: "#d9dde3",
  interiorSeat: "#2d3b4e",
  interiorGlow: "#ffe2b0",
  headlightWhite: "#ffffff",
  taillightRed: "#ff2434",
} as const;

export interface TrainMaterialSet {
  drivingBody: THREE.MeshPhysicalMaterial;
  passengerBody: THREE.MeshPhysicalMaterial;
  brandingDecal: THREE.MeshStandardMaterial;
  windshieldGlass: THREE.MeshPhysicalMaterial;
  windowGlass: THREE.MeshPhysicalMaterial;
  darkTrim: THREE.MeshStandardMaterial;
  rubberGangway: THREE.MeshStandardMaterial;
  steelBogie: THREE.MeshStandardMaterial;
  wheelSteel: THREE.MeshStandardMaterial;
  headlightLens: THREE.MeshPhysicalMaterial;
  headlightEmitter: THREE.MeshStandardMaterial;
  taillightEmitter: THREE.MeshStandardMaterial;
  doorPanel: THREE.MeshPhysicalMaterial;
  doorFrame: THREE.MeshStandardMaterial;
  interiorSeat: THREE.MeshStandardMaterial;
  interiorGlow: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Generates the high-resolution livery texture for the Driving Coach.
 *
 * UV layout:
 * - u in [0, 1]: longitudinal position from DRIVING_BODY_REAR_Z (0) to DRIVING_NOSE_TIP_Z (1)
 * - v in [0, 1]: cross-section parameter from bottom-left -> side -> top center (0.5) -> side -> bottom-right
 */
function createDrivingLiveryTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Base pearl white coat
  ctx.fillStyle = TRAIN_COLORS.pearlWhite;
  ctx.fillRect(0, 0, width, height);

  const zToU = (z: number) =>
    (z - DRIVING_BODY_REAR_Z) / (DRIVING_NOSE_TIP_Z - DRIVING_BODY_REAR_Z);
  const uToX = (u: number) => u * width;
  const zToX = (z: number) => uToX(zToU(z));

  // Cross-section parameter s in [0, 1]: 0.5 is roof crown, 0 and 1 are bottom belly.
  // Symmetry: distFromTop in [0, 0.5] maps identically to both sides.
  const drawSymmetricBand = (
    fill: string,
    getHalfSpan: (u: number) => { inner: number; outer: number } | null,
    steps = 180
  ) => {
    ctx.fillStyle = fill;
    for (const side of [-1, 1] as const) {
      ctx.beginPath();
      const topPts: Array<[number, number]> = [];
      const botPts: Array<[number, number]> = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const span = getHalfSpan(u);
        if (!span) continue;
        const px = u * width;
        const yInner = (0.5 + side * span.inner) * height;
        const yOuter = (0.5 + side * span.outer) * height;
        topPts.push([px, yInner]);
        botPts.push([px, yOuter]);
      }
      if (topPts.length < 2) continue;
      ctx.moveTo(topPts[0][0], topPts[0][1]);
      for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
      for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
      ctx.closePath();
      ctx.fill();
    }
  };

  // 1. Deep navy-blue cab mask / hood spine (z = 2.2 to z = 12.15)
  // Covers top center across the windshield and tapers cleanly onto the white nose & roof.
  drawSymmetricBand(TRAIN_COLORS.navyBlue, (u) => {
    const z = DRIVING_BODY_REAR_Z + u * (DRIVING_NOSE_TIP_Z - DRIVING_BODY_REAR_Z);
    if (z < 2.2 || z > 12.15) return null;

    let halfWidthS = 0;
    if (z <= 5.2) {
      // Taper behind the cab roof
      const t = (z - 2.2) / 3.0;
      const smooth = t * t * (3 - 2 * t);
      halfWidthS = 0.21 * smooth;
    } else if (z <= 9.35) {
      // Wide panoramic windshield wrap
      const t = (z - 5.2) / 4.15;
      halfWidthS = 0.21 + 0.045 * Math.sin(t * Math.PI);
    } else {
      // Smooth aerodynamic nose hood tapering forward onto the white nose cone
      const t = (z - 9.35) / (12.15 - 9.35);
      const ease = 1 - Math.pow(t, 1.35);
      halfWidthS = 0.21 * ease;
    }

    return { inner: 0, outer: halfWidthS };
  });

  // 2. Sweeping teal lower nose swoosh (reference photo signature!)
  // Starts under the front cheek (z ~ 11.75) and sweeps diagonally up toward the navy beltline around z ~ 2.4
  drawSymmetricBand(TRAIN_COLORS.tealAccent, (u) => {
    const z = DRIVING_BODY_REAR_Z + u * (DRIVING_NOSE_TIP_Z - DRIVING_BODY_REAR_Z);
    if (z < -12.0 || z > 11.75) return null;

    if (z <= 2.4) {
      // Thin teal pinstripe just below the navy beltline along the straight body
      return { inner: 0.344, outer: 0.354 };
    }
    // Sweeping curved teal ribbon along the nose cheek
    const t = (z - 2.4) / (11.75 - 2.4); // 0 at body, 1 at nose tip
    const center = 0.349 + 0.095 * Math.pow(t, 0.85);
    const thickness = 0.008 + 0.026 * Math.sin(Math.pow(t, 0.75) * Math.PI);
    return { inner: center - thickness * 0.5, outer: center + thickness * 0.5 };
  });

  // 3. Continuous deep navy-blue beltline stripe + subtle upward nose hook
  drawSymmetricBand(TRAIN_COLORS.navyBlue, (u) => {
    const z = DRIVING_BODY_REAR_Z + u * (DRIVING_NOSE_TIP_Z - DRIVING_BODY_REAR_Z);
    if (z > 9.45) return null;

    if (z <= 3.6) {
      return { inner: 0.312, outer: 0.342 };
    }
    // Sweeps cleanly up toward the headlight/cheek ridge
    const t = (z - 3.6) / (9.45 - 3.6);
    const center = 0.327 - 0.085 * Math.pow(t, 1.35);
    const halfThick = 0.015 * (1 - 0.75 * Math.pow(t, 1.5));
    return { inner: center - halfThick, outer: center + halfThick };
  });

  // 4. Dark underbelly shadow & skirt accent (stops cleanly before front pearl-white nose cone)
  drawSymmetricBand(TRAIN_COLORS.charcoalRubber, (u) => {
    const z = DRIVING_BODY_REAR_Z + u * (DRIVING_NOSE_TIP_Z - DRIVING_BODY_REAR_Z);
    if (z > 11.2) return null;
    if (z > 9.6) {
      const t = (z - 9.6) / (11.2 - 9.6);
      return { inner: 0.445 + 0.055 * t, outer: 0.5 };
    }
    return { inner: 0.445, outer: 0.5 };
  });

  // 5. Subtle panel seam lines (coupler nose cone seam + body panel lines)
  ctx.strokeStyle = "rgba(25, 35, 52, 0.24)";
  ctx.lineWidth = 2;

  // Front coupler cover oval seam near nose tip
  const couplerZ = 12.85;
  const cx = zToX(couplerZ);
  ctx.beginPath();
  ctx.ellipse(cx, height * 0.5, 42, 130, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle vertical body seam lines on straight section
  for (const seamZ of [-10.2, -2.5, 3.8]) {
    const sx = zToX(seamZ);
    ctx.beginPath();
    ctx.moveTo(sx, height * 0.14);
    ctx.lineTo(sx, height * 0.86);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates the consistent livery texture for intermediate Passenger Coaches.
 */
function createPassengerLiveryTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = TRAIN_COLORS.pearlWhite;
  ctx.fillRect(0, 0, width, height);

  // Symmetric stripes matching the exact s-coordinates of the Driving Coach straight body
  for (const side of [-1, 1] as const) {
    // Deep navy beltline stripe
    const yNavyStart = (0.5 + side * 0.312) * height;
    const yNavyEnd = (0.5 + side * 0.342) * height;
    ctx.fillStyle = TRAIN_COLORS.navyBlue;
    ctx.fillRect(0, Math.min(yNavyStart, yNavyEnd), width, Math.abs(yNavyEnd - yNavyStart));

    // Teal pinstripe directly below
    const yTealStart = (0.5 + side * 0.344) * height;
    const yTealEnd = (0.5 + side * 0.354) * height;
    ctx.fillStyle = TRAIN_COLORS.tealAccent;
    ctx.fillRect(0, Math.min(yTealStart, yTealEnd), width, Math.abs(yTealEnd - yTealStart));

    // Charcoal lower belly
    const yBellyStart = (0.5 + side * 0.445) * height;
    const yBellyEnd = (0.5 + side * 0.5) * height;
    ctx.fillStyle = TRAIN_COLORS.charcoalRubber;
    ctx.fillRect(0, Math.min(yBellyStart, yBellyEnd), width, Math.abs(yBellyEnd - yBellyStart));

    // Roofline subtle longitudinal seam
    const yRoof = (0.5 + side * 0.13) * height;
    ctx.strokeStyle = "rgba(25, 35, 52, 0.15)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, yRoof);
    ctx.lineTo(width, yRoof);
    ctx.stroke();
  }

  // Subtle vertical panel lines aligned to coach length
  ctx.strokeStyle = "rgba(25, 35, 52, 0.16)";
  ctx.lineWidth = 1.5;
  for (const seamFrac of [0.06, 0.14, 0.86, 0.94]) {
    const sx = seamFrac * width;
    ctx.beginPath();
    ctx.moveTo(sx, height * 0.14);
    ctx.lineTo(sx, height * 0.86);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a crisp, transparent-background branding decal with the wavy Indian
 * tricolor swoosh and "RP Developer Express" typography.
 * Applied with independent left/right UVs so text is never mirrored on either side.
 */
function createBrandingDecalTexture(): THREE.CanvasTexture {
  const width = 1024;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, width, height);

  // Restrained wavy Indian tricolor ribbon centered above the branding text
  const ribbonCenterX = width * 0.5;
  const ribbonBaseY = height * 0.27;
  const ribbonW = 240;

  const drawWaveLayer = (yOffset: number, thickness: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    const x0 = ribbonCenterX - ribbonW * 0.5;
    const x1 = ribbonCenterX + ribbonW * 0.5;
    ctx.moveTo(x0, ribbonBaseY + yOffset + 14);
    ctx.bezierCurveTo(
      x0 + ribbonW * 0.32,
      ribbonBaseY + yOffset - 22,
      x0 + ribbonW * 0.68,
      ribbonBaseY + yOffset - 8,
      x1,
      ribbonBaseY + yOffset - 18
    );
    ctx.lineTo(x1, ribbonBaseY + yOffset - 18 + thickness);
    ctx.bezierCurveTo(
      x0 + ribbonW * 0.68,
      ribbonBaseY + yOffset - 8 + thickness * 1.15,
      x0 + ribbonW * 0.32,
      ribbonBaseY + yOffset - 22 + thickness * 1.25,
      x0,
      ribbonBaseY + yOffset + 14 + thickness * 0.45
    );
    ctx.closePath();
    ctx.fill();
  };

  drawWaveLayer(-16, 15, TRAIN_COLORS.saffron);
  drawWaveLayer(0, 14, "#ffffff");
  drawWaveLayer(14, 15, TRAIN_COLORS.indiaGreen);

  // Crisp deep navy typography matching the reference image
  ctx.fillStyle = TRAIN_COLORS.navyBlue;
  ctx.font = '700 66px "Space Grotesk", "Inter", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RP Developer Express", width * 0.5, height * 0.66);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

export function createTrainMaterials(): TrainMaterialSet {
  const drivingMap = createDrivingLiveryTexture();
  const passengerMap = createPassengerLiveryTexture();
  const brandingMap = createBrandingDecalTexture();

  const drivingBody = new THREE.MeshPhysicalMaterial({
    map: drivingMap,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.52,
  });

  const passengerBody = new THREE.MeshPhysicalMaterial({
    map: passengerMap,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    envMapIntensity: 0.52,
  });

  const brandingDecal = new THREE.MeshStandardMaterial({
    map: brandingMap,
    transparent: true,
    alphaTest: 0.02,
    roughness: 0.55,
    metalness: 0.02,
    envMapIntensity: 0.25,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const windshieldGlass = new THREE.MeshPhysicalMaterial({
    color: TRAIN_COLORS.windshieldTint,
    roughness: 0.04,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.95,
    envMapIntensity: 1.35,
  });

  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: TRAIN_COLORS.windowTint,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.0,
  });

  const darkTrim = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.darkMetal,
    roughness: 0.45,
    metalness: 0.55,
  });

  const rubberGangway = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.charcoalRubber,
    roughness: 0.86,
    metalness: 0.05,
  });

  const steelBogie = new THREE.MeshStandardMaterial({
    color: "#313742",
    roughness: 0.52,
    metalness: 0.68,
  });

  const wheelSteel = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.wheelSteel,
    roughness: 0.28,
    metalness: 0.88,
  });

  const headlightLens = new THREE.MeshPhysicalMaterial({
    color: "#d8e7f8",
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.35,
    clearcoat: 1.0,
  });

  const headlightEmitter = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.headlightWhite,
    emissive: new THREE.Color("#f0f7ff"),
    emissiveIntensity: 2.8,
    toneMapped: false,
    roughness: 0.1,
  });

  const taillightEmitter = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.taillightRed,
    emissive: new THREE.Color("#ff1a2c"),
    emissiveIntensity: 2.6,
    toneMapped: false,
    roughness: 0.15,
  });

  const doorPanel = new THREE.MeshPhysicalMaterial({
    color: "#edf0f5",
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.16,
  });

  const doorFrame = new THREE.MeshStandardMaterial({
    color: "#1b2029",
    roughness: 0.72,
    metalness: 0.2,
  });

  const interiorSeat = new THREE.MeshStandardMaterial({
    color: TRAIN_COLORS.interiorSeat,
    roughness: 0.78,
    metalness: 0.05,
  });

  const interiorGlow = new THREE.MeshStandardMaterial({
    color: "#fff3de",
    emissive: new THREE.Color(TRAIN_COLORS.interiorGlow),
    emissiveIntensity: 0.45,
    roughness: 0.6,
  });

  return {
    drivingBody,
    passengerBody,
    brandingDecal,
    windshieldGlass,
    windowGlass,
    darkTrim,
    rubberGangway,
    steelBogie,
    wheelSteel,
    headlightLens,
    headlightEmitter,
    taillightEmitter,
    doorPanel,
    doorFrame,
    interiorSeat,
    interiorGlow,
    dispose: () => {
      drivingMap.dispose();
      passengerMap.dispose();
      brandingMap.dispose();
      drivingBody.dispose();
      passengerBody.dispose();
      brandingDecal.dispose();
      windshieldGlass.dispose();
      windowGlass.dispose();
      darkTrim.dispose();
      rubberGangway.dispose();
      steelBogie.dispose();
      wheelSteel.dispose();
      headlightLens.dispose();
      headlightEmitter.dispose();
      taillightEmitter.dispose();
      doorPanel.dispose();
      doorFrame.dispose();
      interiorSeat.dispose();
      interiorGlow.dispose();
    },
  };
}


