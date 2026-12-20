import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { sampleTerrainHeight } from "../environment/terrainMath";
import { ProjectExhibitionKiosk, type ProjectKioskConfig } from "./ProjectExhibitionKiosk";
import type { StationArchitectureConfig } from "./stationConfig";

interface StationSurroundingsProps {
  config: StationArchitectureConfig;
  stationPosition: THREE.Vector3;
  stationQuaternion: THREE.Quaternion;
}

function createCampusSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  bandColor: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = bandColor;
  ctx.fillRect(0, 0, 512, 14);
  ctx.fillRect(0, 134, 512, 10);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 36px "Space Grotesk", "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = "#fde68a";
  ctx.font = '600 22px "Inter", "Nirmala UI", sans-serif';
  ctx.fillText(subtitle, 256, 104);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGetMeHeaderTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 768, 192);
  grad.addColorStop(0, "#1d4ed8");
  grad.addColorStop(0.55, "#4f46e5");
  grad.addColorStop(1, "#7c3aed");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 192);

  ctx.fillStyle = "#ffffff";
  ctx.font = '800 84px "Space Grotesk", "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GetMe", 384, 82);

  ctx.fillStyle = "#e0e7ff";
  ctx.font = '600 22px "JetBrains Mono", "Inter", monospace';
  ctx.fillText("WEBRTC P2P FILE SHARING · STARTUP HQ", 384, 148);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createCampusWindowGridTexture(tintColor: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = tintColor;
  ctx.fillRect(0, 0, 256, 256);

  const cols = 4;
  const rows = 4;
  const cw = 256 / cols;
  const ch = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 3 === 0 ? "#1f4e73" : "#153652";
      ctx.fillRect(c * cw + 10, r * ch + 10, cw - 20, ch - 20);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 3;
      ctx.strokeRect(c * cw + 10, r * ch + 10, cw - 20, ch - 20);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function normalizeAndMerge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = parts.map((g) => {
    const out = g.index ? g.toNonIndexed() : g;
    if (out !== g) g.dispose();
    if (out.hasAttribute("uv")) out.deleteAttribute("uv");
    if (!out.hasAttribute("normal")) out.computeVertexNormals();
    return out;
  });
  const merged = mergeGeometries(nonIndexed, false);
  nonIndexed.forEach((p) => p.dispose());
  return merged ?? new THREE.IcosahedronGeometry(1, 1);
}

function buildCurvedPalmTrunk(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.15, 2.0, 0.06),
    new THREE.Vector3(0.38, 4.4, 0.14),
    new THREE.Vector3(0.55, 6.6, 0.2),
  ]);
  return new THREE.TubeGeometry(curve, 8, 0.18, 7, false);
}

function buildPalmCrown(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const count = 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const arch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(a) * 1.1, 0.42, Math.sin(a) * 1.1),
      new THREE.Vector3(Math.cos(a) * 2.2, 0.08, Math.sin(a) * 2.2),
      new THREE.Vector3(Math.cos(a) * 2.95, -0.8, Math.sin(a) * 2.95),
    ]);
    parts.push(new THREE.TubeGeometry(arch, 5, 0.075, 4, false));
    const blade = new THREE.BoxGeometry(0.62, 0.06, 2.4);
    blade.translate(0, 0.02, 1.3);
    blade.rotateX(0.26);
    blade.rotateY(-a + Math.PI * 0.5);
    parts.push(blade);
  }
  parts.push(new THREE.IcosahedronGeometry(0.42, 1));
  return normalizeAndMerge(parts);
}

function buildBroadleafCrown(): THREE.BufferGeometry {
  const lobes: Array<[number, number, number, number, number, number]> = [
    [0, 0.15, 0, 1.7, 1.35, 1.65],
    [1.1, -0.1, 0.6, 1.25, 1.05, 1.2],
    [-1.1, -0.05, 0.5, 1.25, 1.05, 1.2],
    [0.15, 0.65, -0.95, 1.25, 1.1, 1.25],
    [-0.4, 0.9, 0.2, 1.1, 0.95, 1.1],
  ];
  return normalizeAndMerge(
    lobes.map(([x, y, z, sx, sy, sz]) => {
      const g = new THREE.IcosahedronGeometry(1, 1);
      g.scale(sx, sy, sz);
      g.translate(x, y, z);
      return g;
    })
  );
}

function buildBanyanTrunk(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const main = new THREE.CylinderGeometry(0.45, 0.72, 3.6, 8);
  main.translate(0, 1.8, 0);
  parts.push(main);

  // Characteristic aerial prop roots
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const prop = new THREE.CylinderGeometry(0.06, 0.09, 3.2, 5);
    prop.translate(Math.cos(a) * 1.45, 1.6, Math.sin(a) * 1.45);
    parts.push(prop);
  }
  return normalizeAndMerge(parts);
}

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  color: string;
}

/**
 * Shared instanced tree grove helper grounded accurately on station terrain.
 */
function StationTreeGrove({
  palms,
  broadleafs,
  banyans,
}: {
  palms: TreePlacement[];
  broadleafs: TreePlacement[];
  banyans: TreePlacement[];
}) {
  const palmTrunkRef = useRef<THREE.InstancedMesh>(null);
  const palmCrownRef = useRef<THREE.InstancedMesh>(null);
  const leafTrunkRef = useRef<THREE.InstancedMesh>(null);
  const leafCrownRef = useRef<THREE.InstancedMesh>(null);
  const banyanTrunkRef = useRef<THREE.InstancedMesh>(null);
  const banyanCrownRef = useRef<THREE.InstancedMesh>(null);

  const geoms = useMemo(() => {
    return {
      palmTrunk: buildCurvedPalmTrunk(),
      palmCrown: buildPalmCrown(),
      leafTrunk: new THREE.CylinderGeometry(0.2, 0.34, 3.1, 7),
      leafCrown: buildBroadleafCrown(),
      banyanTrunk: buildBanyanTrunk(),
    };
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const c = new THREE.Color();

    if (palmTrunkRef.current && palmCrownRef.current && palms.length > 0) {
      palms.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        const crownLocal = new THREE.Vector3(0.55, 6.5, 0.2)
          .multiplyScalar(p.scale)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), p.rotY);
        dummy.position.set(p.x + crownLocal.x, p.y + crownLocal.y, p.z + crownLocal.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        palmCrownRef.current!.setMatrixAt(i, dummy.matrix);
        palmCrownRef.current!.setColorAt(i, c.set(p.color));
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmCrownRef.current.instanceMatrix.needsUpdate = true;
      if (palmCrownRef.current.instanceColor) palmCrownRef.current.instanceColor.needsUpdate = true;
    }

    if (leafTrunkRef.current && leafCrownRef.current && broadleafs.length > 0) {
      broadleafs.forEach((t, i) => {
        dummy.position.set(t.x, t.y + 1.55 * t.scale, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale);
        dummy.updateMatrix();
        leafTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, t.y + 3.6 * t.scale, t.z);
        dummy.rotation.set(0, t.rotY, 0);
        dummy.scale.setScalar(t.scale * 1.15);
        dummy.updateMatrix();
        leafCrownRef.current!.setMatrixAt(i, dummy.matrix);
        leafCrownRef.current!.setColorAt(i, c.set(t.color));
      });
      leafTrunkRef.current.instanceMatrix.needsUpdate = true;
      leafCrownRef.current.instanceMatrix.needsUpdate = true;
      if (leafCrownRef.current.instanceColor) leafCrownRef.current.instanceColor.needsUpdate = true;
    }

    if (banyanTrunkRef.current && banyanCrownRef.current && banyans.length > 0) {
      banyans.forEach((b, i) => {
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.setScalar(b.scale);
        dummy.updateMatrix();
        banyanTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(b.x, b.y + 4.3 * b.scale, b.z);
        dummy.rotation.set(0, b.rotY, 0);
        dummy.scale.set(b.scale * 2.15, b.scale * 1.45, b.scale * 2.15);
        dummy.updateMatrix();
        banyanCrownRef.current!.setMatrixAt(i, dummy.matrix);
        banyanCrownRef.current!.setColorAt(i, c.set(b.color));
      });
      banyanTrunkRef.current.instanceMatrix.needsUpdate = true;
      banyanCrownRef.current.instanceMatrix.needsUpdate = true;
      if (banyanCrownRef.current.instanceColor) banyanCrownRef.current.instanceColor.needsUpdate = true;
    }
  }, [palms, broadleafs, banyans]);

  useEffect(() => {
    return () => {
      Object.values(geoms).forEach((g) => g.dispose());
    };
  }, [geoms]);

  return (
    <group name="station-vegetation-grove">
      {palms.length > 0 && (
        <>
          <instancedMesh ref={palmTrunkRef} args={[geoms.palmTrunk, undefined, palms.length]} castShadow>
            <meshStandardMaterial color="#7a624a" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={palmCrownRef} args={[geoms.palmCrown, undefined, palms.length]} castShadow>
            <meshStandardMaterial roughness={0.78} />
          </instancedMesh>
        </>
      )}

      {broadleafs.length > 0 && (
        <>
          <instancedMesh ref={leafTrunkRef} args={[geoms.leafTrunk, undefined, broadleafs.length]} castShadow>
            <meshStandardMaterial color="#684e38" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={leafCrownRef} args={[geoms.leafCrown, undefined, broadleafs.length]} castShadow>
            <meshStandardMaterial roughness={0.8} />
          </instancedMesh>
        </>
      )}

      {banyans.length > 0 && (
        <>
          <instancedMesh ref={banyanTrunkRef} args={[geoms.banyanTrunk, undefined, banyans.length]} castShadow>
            <meshStandardMaterial color="#634b38" roughness={0.92} />
          </instancedMesh>
          <instancedMesh ref={banyanCrownRef} args={[geoms.leafCrown, undefined, banyans.length]} castShadow>
            <meshStandardMaterial roughness={0.82} />
          </instancedMesh>
        </>
      )}
    </group>
  );
}

/**
 * Station-specific architectural plazas, landscaped parks, pond, heritage cottages,
 * and miniature university campus grounded cleanly to world terrain.
 */
export function StationSurroundings({
  config,
  stationPosition,
  stationQuaternion,
}: StationSurroundingsProps) {
  const s = config.platformSide; // outer edge sign (+1 for +right, -1 for -right)

  const sampleLocalGroundY = useMemo(() => {
    const tmp = new THREE.Vector3();
    return (localX: number, localZ: number): number => {
      tmp.set(localX, 0, localZ).applyQuaternion(stationQuaternion).add(stationPosition);
      return sampleTerrainHeight(tmp.x, tmp.z) - stationPosition.y;
    };
  }, [stationPosition, stationQuaternion]);

  const homeSignTex = useMemo(
    () =>
      config.surroundingsPreset === "home-plaza"
        ? createCampusSignTexture("HOME JUNCTION", "PLATFORM 01 · ORIGIN TERMINAL", "#092654", "#ff9933")
        : null,
    [config.surroundingsPreset]
  );

  const aboutTextures = useMemo(() => {
    if (config.surroundingsPreset !== "about-bengal-park") return null;
    return {
      parkSign: createCampusSignTexture("শান্তি উদ্যান · PEACE GARDEN", "ABOUT CENTRAL PARKLAND", "#14532d", "#b55237"),
      cottageSign: createCampusSignTexture("বাংলা ঐতিহ্য · HERITAGE COURT", "WEST BENGAL PAVILION", "#7c2d12", "#f59e0b"),
    };
  }, [config.surroundingsPreset]);

  const campusTextures = useMemo(() => {
    if (config.surroundingsPreset !== "education-campus") return null;
    return {
      windowTex: createCampusWindowGridTexture("#f1f5f9"),
      mainSign: createCampusSignTexture("SCHOOL OF ENGINEERING", "ACADEMIC & RESEARCH HALL", "#0f2d56", "#b4533a"),
      libSign: createCampusSignTexture("CENTRAL LIBRARY", "KNOWLEDGE & ARCHIVE CENTER", "#134e4a", "#f59e0b"),
      csSign: createCampusSignTexture("COMPUTER SCIENCE BLOCK", "INNOVATION & COMPUTING LABS", "#0f2d56", "#0d9488"),
      gateSign: createCampusSignTexture("UNIVERSITY CAMPUS", "EDUCATION JUNCTION · GATE 01", "#092654", "#ff9933"),
    };
  }, [config.surroundingsPreset]);

  const phase5cTextures = useMemo(() => {
    const p = config.surroundingsPreset;
    if (p !== "experience-district" && p !== "tech-park" && p !== "innovation-expo") return null;
    const windowTex = createCampusWindowGridTexture("#e2e8f0");
    if (p === "experience-district") {
      return {
        windowTex,
        signA: createCampusSignTexture("BUSINESS CENTER", "CORPORATE OFFICES & ATRIUM", "#0a274d", "#0f766e"),
        signB: createCampusSignTexture("WORKSPACE TOWER", "ENGINEERING & DELIVERY HUB", "#0f2d56", "#f59e0b"),
        signC: createCampusSignTexture("CAREER PAVILION", "EXPERIENCE TIMELINE RESERVE", "#134e4a", "#ff9933"),
      };
    }
    if (p === "tech-park") {
      return {
        windowTex,
        signA: createCampusSignTexture("SOFTWARE ENGINEERING", "CORE SYSTEMS & PLATFORMS", "#0d2b52", "#0d9488"),
        signB: createCampusSignTexture("R&D CENTER", "ARCHITECTURE & TOOLS", "#134e4a", "#f59e0b"),
        signC: createCampusSignTexture("TECH DISPLAY BAY", "SKILLS EXHIBITION RESERVE", "#092654", "#0d9488"),
      };
    }
    return {
      windowTex,
      signA: createCampusSignTexture("INNOVATION CENTER", "SOFTWARE PROJECT EXHIBITION", "#092654", "#ff9933"),
      signB: createCampusSignTexture("INNOVATION PLAZA", "LIVE SHOWCASE PROMENADE", "#0f2d56", "#148f77"),
      signC: createCampusSignTexture("PROJECT GALLERY", "INTERACTIVE KIOSK BAYS", "#134e4a", "#f59e0b"),
    };
  }, [config.surroundingsPreset]);

  const phase5dTextures = useMemo(() => {
    const p = config.surroundingsPreset;
    if (p !== "getme-campus" && p !== "ai-hub" && p !== "connect-terminal") return null;
    const windowTex = createCampusWindowGridTexture("#e2e8f0");
    if (p === "getme-campus") {
      return {
        windowTex,
        heroTex: createGetMeHeaderTexture(),
        signA: createCampusSignTexture("GETME PRODUCT PAVILION", "SCREENSHOTS & P2P DEMO RESERVE", "#1e1b4b", "#6366f1"),
        signB: createCampusSignTexture("VISIT GETME", "GETME-SHARE.VERCEL.APP · FOUNDER RONI PAUL", "#0b2454", "#7c3aed"),
        signC: createCampusSignTexture("ORIGINAL LOGO BAY", "RESERVED FOR SUPPLIED LOGO ASSET", "#1e293b", "#3b82f6"),
      };
    }
    if (p === "ai-hub") {
      return {
        windowTex,
        heroTex: null,
        signA: createCampusSignTexture("R&D CENTER", "AI INNOVATION & EXPERIMENTATION LAB", "#0d2a56", "#3b82f6"),
        signB: createCampusSignTexture("AI WORKFLOWS", "SOFTWARE EXPERIMENTATION WING", "#1e1b4b", "#0d9488"),
        signC: createCampusSignTexture("RESEARCH SHOWCASE", "AI-ASSISTED DEV RESERVE BAY", "#092654", "#f59e0b"),
      };
    }
    return {
      windowTex,
      heroTex: null,
      signA: createCampusSignTexture("CONNECT TERMINAL", "LET'S BUILD SOMETHING TOGETHER", "#092654", "#ff9933"),
      signB: createCampusSignTexture("CONTACT RESERVE", "MESSAGE & COLLABORATION PORTAL", "#0f2d56", "#0c8b82"),
      signC: createCampusSignTexture("SOCIALS & LINKS", "GITHUB · LINKEDIN · PORTFOLIO", "#134e4a", "#ffb627"),
    };
  }, [config.surroundingsPreset]);

  useEffect(() => {
    return () => {
      homeSignTex?.dispose();
      if (aboutTextures) {
        aboutTextures.parkSign.dispose();
        aboutTextures.cottageSign.dispose();
      }
      if (campusTextures) {
        campusTextures.windowTex.dispose();
        campusTextures.mainSign.dispose();
        campusTextures.libSign.dispose();
        campusTextures.csSign.dispose();
        campusTextures.gateSign.dispose();
      }
      if (phase5cTextures) {
        phase5cTextures.windowTex.dispose();
        phase5cTextures.signA.dispose();
        phase5cTextures.signB.dispose();
        phase5cTextures.signC.dispose();
      }
      if (phase5dTextures) {
        phase5dTextures.windowTex.dispose();
        phase5dTextures.heroTex?.dispose();
        phase5dTextures.signA.dispose();
        phase5dTextures.signB.dispose();
        phase5dTextures.signC.dispose();
      }
    };
  }, [homeSignTex, aboutTextures, campusTextures, phase5cTextures, phase5dTextures]);

  // Preset 1: Home Junction Premium Departure Forecourt
  if (config.surroundingsPreset === "home-plaza") {
    const plazaGroundY = sampleLocalGroundY(s * 14.5, -10);
    const palms: TreePlacement[] = [
      { x: s * 14.2, y: sampleLocalGroundY(s * 14.2, -31), z: -31, scale: 0.92, rotY: 0.4, color: "#3a7c34" },
      { x: s * 14.2, y: sampleLocalGroundY(s * 14.2, 8), z: 8, scale: 0.9, rotY: 2.1, color: "#4b8e3d" },
      { x: s * 22.5, y: sampleLocalGroundY(s * 22.5, -24), z: -24, scale: 1.05, rotY: 1.1, color: "#3a7c34" },
      { x: s * 22.5, y: sampleLocalGroundY(s * 22.5, 2), z: 2, scale: 1.0, rotY: 3.4, color: "#2e6b2c" },
    ];
    const broadleafs: TreePlacement[] = [
      { x: s * 21.5, y: sampleLocalGroundY(s * 21.5, -36), z: -36, scale: 1.05, rotY: 0.7, color: "#e56a2c" },
      { x: s * 24.5, y: sampleLocalGroundY(s * 24.5, -10), z: -10, scale: 1.15, rotY: 1.9, color: "#3d7c36" },
    ];

    return (
      <group name="home-junction-surroundings">
        {/* Paved Granite Arrival Forecourt & Drop-Off Esplanade */}
        <mesh position={[s * 14.5, plazaGroundY - 0.14, -10]} receiveShadow>
          <boxGeometry args={[11.5, 0.36, 40]} />
          <meshStandardMaterial color="#cfd5de" roughness={0.86} />
        </mesh>

        {/* Landscaped Forecourt Lawn Borders */}
        {([-28, 8] as const).map((zOff, idx) => (
          <group key={idx} position={[s * 16.5, plazaGroundY + 0.06, zOff]}>
            <mesh receiveShadow>
              <boxGeometry args={[6.2, 0.22, 4.4]} />
              <meshStandardMaterial color="#64748b" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.14, 0]} receiveShadow>
              <boxGeometry args={[5.7, 0.08, 3.9]} />
              <meshStandardMaterial color="#4e8b3c" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Arrival Driveway Curb & Tricolor Terminal Welcome Totem */}
        <group position={[s * 16.8, plazaGroundY + 0.05, -10]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <boxGeometry args={[0.35, 4.4, 4.8]} />
            <meshStandardMaterial color="#092654" roughness={0.45} />
          </mesh>
          <mesh position={[0, 4.46, 0]}>
            <boxGeometry args={[0.42, 0.12, 4.9]} />
            <meshStandardMaterial color="#ff9933" roughness={0.4} />
          </mesh>
          {homeSignTex && (
            <>
              <mesh position={[s * 0.19, 2.8, 0]} rotation={[0, s * Math.PI * 0.5, 0]}>
                <planeGeometry args={[4.4, 1.3]} />
                <meshBasicMaterial map={homeSignTex} />
              </mesh>
              <mesh position={[-s * 0.19, 2.8, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
                <planeGeometry args={[4.4, 1.3]} />
                <meshBasicMaterial map={homeSignTex} />
              </mesh>
            </>
          )}
        </group>

        <StationTreeGrove palms={palms} broadleafs={broadleafs} banyans={[]} />
      </group>
    );
  }

  // Preset 2: About Central — Peaceful West Bengal Park, Pond & Heritage Cottages
  if (config.surroundingsPreset === "about-bengal-park") {
    const parkBaseY = sampleLocalGroundY(s * 24, -12);
    const pondY = sampleLocalGroundY(s * 25.5, -26);
    const benchCoords: Array<[number, number, number]> = [
      [s * 16.5, -23, s * Math.PI * 0.5],
      [s * 16.5, -14, s * Math.PI * 0.5],
      [s * 21.5, -19.5, 0],
      [s * 29.5, -19.5, 0],
    ];

    const palms: TreePlacement[] = [
      { x: s * 16.5, y: sampleLocalGroundY(s * 16.5, -36), z: -36, scale: 0.98, rotY: 0.3, color: "#3a7c34" },
      { x: s * 33.5, y: sampleLocalGroundY(s * 33.5, -32), z: -32, scale: 1.05, rotY: 1.8, color: "#4b8e3d" },
      { x: s * 36.5, y: sampleLocalGroundY(s * 36.5, -18), z: -18, scale: 0.95, rotY: 2.9, color: "#3a7c34" },
      { x: s * 17.5, y: sampleLocalGroundY(s * 17.5, 16), z: 16, scale: 0.92, rotY: 4.1, color: "#2e6b2c" },
    ];
    const banyans: TreePlacement[] = [
      { x: s * 28.5, y: sampleLocalGroundY(s * 28.5, 12), z: 12, scale: 1.08, rotY: 0.6, color: "#2e6a2e" },
      { x: s * 19.5, y: sampleLocalGroundY(s * 19.5, -43), z: -43, scale: 0.96, rotY: 2.3, color: "#3d7c36" },
    ];
    const broadleafs: TreePlacement[] = [
      { x: s * 37.5, y: sampleLocalGroundY(s * 37.5, 2), z: 2, scale: 1.15, rotY: 1.4, color: "#e56a2c" },
      { x: s * 24.5, y: sampleLocalGroundY(s * 24.5, 22), z: 22, scale: 1.05, rotY: 3.1, color: "#4b8b3c" },
    ];

    const heritageCottages = [
      {
        x: s * 20.5,
        y: sampleLocalGroundY(s * 20.5, 4),
        z: 4,
        w: 6.8,
        d: 8.6,
        h: 3.2,
        wallColor: "#f4ead8",
        roofColor: "#a8442c",
        signTex: aboutTextures?.parkSign ?? null,
      },
      {
        x: s * 33.5,
        y: sampleLocalGroundY(s * 33.5, -5),
        z: -5,
        w: 6.2,
        d: 7.4,
        h: 3.0,
        wallColor: "#ebd6b5",
        roofColor: "#8f3925",
        signTex: aboutTextures?.cottageSign ?? null,
      },
    ];

    return (
      <group name="about-central-bengal-park">
        {/* Landscaped Garden Terrace & Pathways grounded to local terrain */}
        <mesh position={[s * 24.5, parkBaseY - 0.85, -10]} receiveShadow>
          <boxGeometry args={[28, 1.85, 62]} />
          <meshStandardMaterial color="#679b44" roughness={0.92} />
        </mesh>

        {/* Terracotta-Stone Bordered Garden Walking Paths */}
        <mesh position={[s * 17.2, parkBaseY + 0.1, -10]} receiveShadow>
          <boxGeometry args={[3.2, 0.08, 44]} />
          <meshStandardMaterial color="#d2c3ad" roughness={0.88} />
        </mesh>
        <mesh position={[s * 25.5, parkBaseY + 0.1, -17.5]} receiveShadow>
          <boxGeometry args={[18, 0.08, 2.8]} />
          <meshStandardMaterial color="#d2c3ad" roughness={0.88} />
        </mesh>

        {/* Grounded Staircase descending from elevated entrance apron into Peace Garden */}
        <group position={[s * 12.2, 0, -10]}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((step) => {
            const frac = (step + 0.5) / 8;
            const yPos = THREE.MathUtils.lerp(-config.elevationOffset, parkBaseY + 0.12, frac);
            return (
              <mesh key={step} position={[s * step * 0.48, yPos, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.56, 0.35, 6.2]} />
                <meshStandardMaterial color="#d6c8b6" roughness={0.86} />
              </mesh>
            );
          })}
        </group>

        {/* Tranquil Bengal Pond (Pukur) with Stone Ghat Steps */}
        <group position={[s * 26.5, pondY + 0.25, -28]}>
          {/* Raised earthen-brick pond bund frame */}
          <mesh position={[0, -0.45, 0]} receiveShadow>
            <boxGeometry args={[13.6, 1.15, 11.4]} />
            <meshStandardMaterial color="#7d7264" roughness={0.94} />
          </mesh>
          {/* Calm shimmering pond water surface */}
          <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[11.8, 9.6]} />
            <meshPhysicalMaterial
              color="#1b7f8c"
              roughness={0.14}
              metalness={0.12}
              clearcoat={0.75}
            />
          </mesh>
          {/* Traditional stone ghat landing stairs dipping into pond */}
          {[0, 1, 2, 3].map((step) => (
            <mesh key={step} position={[-s * (5.2 - step * 0.45), 0.26 - step * 0.12, 0]} receiveShadow>
              <boxGeometry args={[0.55, 0.18, 3.8]} />
              <meshStandardMaterial color="#b4aba0" roughness={0.88} />
            </mesh>
          ))}
        </group>

        {/* Circular Terracotta Banyan Tree Seating Platforms ("Pedi") */}
        {banyans.map((b, i) => (
          <mesh key={i} position={[b.x, b.y + 0.22, b.z]} receiveShadow castShadow>
            <cylinderGeometry args={[2.1, 2.25, 0.45, 12]} />
            <meshStandardMaterial color="#b55237" roughness={0.85} />
          </mesh>
        ))}

        {/* Peaceful Garden Benches */}
        {benchCoords.map(([bx, bz, rotY], idx) => (
          <group key={idx} position={[bx, parkBaseY + 0.14, bz]} rotation={[0, rotY, 0]}>
            <mesh position={[0, 0.36, 0]} castShadow>
              <boxGeometry args={[2.1, 0.08, 0.56]} />
              <meshStandardMaterial color="#8f5c38" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.65, -0.24]} castShadow>
              <boxGeometry args={[2.1, 0.4, 0.07]} />
              <meshStandardMaterial color="#8f5c38" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[1.95, 0.34, 0.5]} />
              <meshStandardMaterial color="#334155" metalness={0.55} />
            </mesh>
          </group>
        ))}

        {/* Bengal-Inspired Heritage Cottages & Garden Pavilion */}
        {heritageCottages.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]}>
            <mesh position={[0, -0.55, 0]} receiveShadow>
              <boxGeometry args={[c.w + 1.8, 1.5, c.d + 1.8]} />
              <meshStandardMaterial color="#9e9283" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.2 + c.h * 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[c.w, c.h, c.d]} />
              <meshStandardMaterial color={c.wallColor} roughness={0.84} />
            </mesh>
            {/* Pitched sloped terracotta tiled roof */}
            <mesh position={[0, 0.2 + c.h + 0.9, 0]} rotation={[0, Math.PI * 0.25, 0]} castShadow>
              <coneGeometry args={[Math.max(c.w, c.d) * 0.78, 1.85, 4]} />
              <meshStandardMaterial color={c.roofColor} roughness={0.78} />
            </mesh>
            {/* Shaded veranda colonnade facing garden path */}
            <mesh position={[-s * (c.w * 0.5 + 0.65), 0.2 + c.h * 0.76, 0]} rotation={[0, 0, s * 0.2]}>
              <boxGeometry args={[1.6, 0.14, c.d * 0.88]} />
              <meshStandardMaterial color={c.roofColor} roughness={0.78} />
            </mesh>
            {c.signTex && (
              <mesh
                position={[-s * (c.w * 0.5 + 0.04), 0.2 + c.h * 0.86, 0]}
                rotation={[0, -s * Math.PI * 0.5, 0]}
              >
                <planeGeometry args={[c.d * 0.62, 0.95]} />
                <meshBasicMaterial map={c.signTex} />
              </mesh>
            )}
          </group>
        ))}

        <StationTreeGrove palms={palms} broadleafs={broadleafs} banyans={banyans} />
      </group>
    );
  }

  // Preset 3: Education Junction — Compact Indian University Campus
  if (config.surroundingsPreset === "education-campus") {
    const quadGroundY = sampleLocalGroundY(s * 24, -14);
  const mainY = sampleLocalGroundY(s * 41, -18);
  const libY = sampleLocalGroundY(s * 26, -42);
  const csY = sampleLocalGroundY(s * 26, 8);

  const campusBroadleafs: TreePlacement[] = [
    { x: s * 17.5, y: sampleLocalGroundY(s * 17.5, -24), z: -24, scale: 0.95, rotY: 0.5, color: "#3d7c36" },
    { x: s * 17.5, y: sampleLocalGroundY(s * 17.5, 4), z: 4, scale: 0.98, rotY: 1.7, color: "#4b8b3c" },
    { x: s * 32.5, y: sampleLocalGroundY(s * 32.5, -28), z: -28, scale: 1.05, rotY: 2.5, color: "#e56a2c" },
    { x: s * 32.5, y: sampleLocalGroundY(s * 32.5, -4), z: -4, scale: 1.0, rotY: 3.9, color: "#3d7c36" },
    { x: s * 41, y: sampleLocalGroundY(s * 41, -40), z: -40, scale: 1.12, rotY: 0.9, color: "#2e6a2e" },
    { x: s * 41, y: sampleLocalGroundY(s * 41, 6), z: 6, scale: 1.1, rotY: 2.2, color: "#3d7c36" },
  ];
  const campusPalms: TreePlacement[] = [
    { x: s * 15.5, y: sampleLocalGroundY(s * 15.5, -42), z: -42, scale: 0.92, rotY: 1.2, color: "#3a7c34" },
    { x: s * 15.5, y: sampleLocalGroundY(s * 15.5, 16), z: 16, scale: 0.9, rotY: 2.8, color: "#4b8e3d" },
  ];

  return (
    <group name="education-junction-campus">
      {/* Campus Quadrangle Manicured Green Lawn */}
      <mesh position={[s * 29.5, quadGroundY - 0.14, -17]} receiveShadow>
        <boxGeometry args={[40, 0.34, 68]} />
        <meshStandardMaterial color="#5d9946" roughness={0.9} />
      </mesh>

      {/* Paved Sandstone Quadrangle Pathways */}
      <mesh position={[s * 27, quadGroundY + 0.05, -17]} receiveShadow>
        <boxGeometry args={[32, 0.06, 3.6]} />
        <meshStandardMaterial color="#d4dce6" roughness={0.84} />
      </mesh>
      <mesh position={[s * 26, quadGroundY + 0.05, -17]} receiveShadow>
        <boxGeometry args={[3.4, 0.06, 52]} />
        <meshStandardMaterial color="#d4dce6" roughness={0.84} />
      </mesh>

      {/* Central Courtyard Emblem Plinth */}
      <group position={[s * 26, quadGroundY + 0.08, -17]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[3.6, 3.9, 0.2, 16]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.2, 0.95, 12]} />
          <meshStandardMaterial color="#0f2d56" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.35, 0]} castShadow>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.65} roughness={0.28} />
        </mesh>
      </group>

      {/* Campus Entry Gate Signpost connecting Station Plaza to Quad */}
      <group position={[s * 15.2, quadGroundY + 0.05, -17]}>
        <mesh position={[0, 1.9, -2.4]} castShadow>
          <boxGeometry args={[0.42, 3.8, 0.42]} />
          <meshStandardMaterial color="#0f2d56" roughness={0.45} />
        </mesh>
        <mesh position={[0, 1.9, 2.4]} castShadow>
          <boxGeometry args={[0.42, 3.8, 0.42]} />
          <meshStandardMaterial color="#0f2d56" roughness={0.45} />
        </mesh>
        <mesh position={[0, 3.6, 0]} castShadow>
          <boxGeometry args={[0.55, 1.25, 5.4]} />
          <meshStandardMaterial color="#092654" roughness={0.42} />
        </mesh>
        {campusTextures?.gateSign && (
          <>
            <mesh position={[-s * 0.285, 3.6, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.9, 1.1]} />
              <meshBasicMaterial map={campusTextures.gateSign} />
            </mesh>
            <mesh position={[s * 0.285, 3.6, 0]} rotation={[0, s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.9, 1.1]} />
              <meshBasicMaterial map={campusTextures.gateSign} />
            </mesh>
          </>
        )}
      </group>

      {/* 1. Main Academic Building (Grand Symmetrical Institutional Hall) */}
      <group position={[s * 41, mainY, -18]}>
        <mesh position={[0, -0.45, 0]} receiveShadow>
          <boxGeometry args={[15.5, 1.2, 29]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        {/* Main ivory-stone & terracotta academic wings */}
        <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[12.5, 10.2, 26]} />
          <meshStandardMaterial
            map={campusTextures?.windowTex}
            color="#f1f5f9"
            roughness={0.62}
          />
        </mesh>
        {/* Terracotta brick flanking architectural wing piers */}
        {([-11.2, -5.2, 5.2, 11.2] as const).map((zPos, i) => (
          <mesh key={i} position={[-s * 6.28, 5.2, zPos]} castShadow>
            <boxGeometry args={[0.45, 10.4, 2.2]} />
            <meshStandardMaterial color="#b4533a" roughness={0.78} />
          </mesh>
        ))}
        {/* Central glass portico atrium & clock cupola */}
        <mesh position={[-s * 6.4, 4.9, 0]} castShadow>
          <boxGeometry args={[1.4, 9.6, 7.6]} />
          <meshPhysicalMaterial color="#1e4e73" roughness={0.14} metalness={0.22} clearcoat={0.85} />
        </mesh>
        <mesh position={[0, 10.5, 0]} castShadow>
          <boxGeometry args={[13.2, 0.55, 26.8]} />
          <meshStandardMaterial color="#0f2d56" roughness={0.42} />
        </mesh>
        <mesh position={[0, 12.1, 0]} castShadow>
          <boxGeometry args={[5.2, 2.9, 5.2]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.48} />
        </mesh>
        <mesh position={[0, 14.0, 0]} rotation={[0, Math.PI * 0.25, 0]} castShadow>
          <coneGeometry args={[3.9, 1.5, 4]} />
          <meshStandardMaterial color="#b4533a" roughness={0.7} />
        </mesh>
        {campusTextures?.mainSign && (
          <mesh position={[-s * 7.15, 8.9, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
            <planeGeometry args={[6.6, 1.65]} />
            <meshBasicMaterial map={campusTextures.mainSign} />
          </mesh>
        )}
      </group>

      {/* 2. Modern Central Library (Circular Glass-and-Brick Atrium) */}
      <group position={[s * 26, libY, -42]}>
        <mesh position={[0, -0.4, 0]} receiveShadow>
          <cylinderGeometry args={[7.4, 7.8, 1.0, 20]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        <mesh position={[0, 4.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[5.8, 6.0, 8.0, 20]} />
          <meshPhysicalMaterial color="#1d5f78" roughness={0.18} metalness={0.22} clearcoat={0.8} />
        </mesh>
        {/* Cantilevered architectural timber/navy roof ring */}
        <mesh position={[0, 8.35, 0]} castShadow>
          <cylinderGeometry args={[6.9, 6.5, 0.7, 20]} />
          <meshStandardMaterial color="#0f2d56" roughness={0.42} />
        </mesh>
        {campusTextures?.libSign && (
          <mesh position={[-s * 6.05, 6.8, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
            <planeGeometry args={[5.2, 1.35]} />
            <meshBasicMaterial map={campusTextures.libSign} />
          </mesh>
        )}
      </group>

      {/* 3. Computer Science & Technology Block */}
      <group position={[s * 26, csY, 8]}>
        <mesh position={[0, -0.4, 0]} receiveShadow>
          <boxGeometry args={[12.5, 1.0, 16.5]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        <mesh position={[0, 4.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.5, 9.2, 14.5]} />
          <meshPhysicalMaterial
            map={campusTextures?.windowTex}
            color="#296e8c"
            roughness={0.18}
            metalness={0.25}
            clearcoat={0.75}
          />
        </mesh>
        {[2.4, 5.2, 8.0].map((ySlab, idx) => (
          <mesh key={idx} position={[0, ySlab, 0]}>
            <boxGeometry args={[11.1, 0.3, 15.1]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 9.55, 0]} castShadow>
          <boxGeometry args={[11.3, 0.5, 15.3]} />
          <meshStandardMaterial color="#0d9488" roughness={0.38} />
        </mesh>
        {campusTextures?.csSign && (
          <mesh position={[-s * 5.6, 7.1, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
            <planeGeometry args={[6.0, 1.45]} />
            <meshBasicMaterial map={campusTextures.csSign} />
          </mesh>
        )}
      </group>

      {/* Covered Student Bicycle Parking Shelter */}
      <group position={[s * 16, quadGroundY + 0.08, -32]}>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[3.4, 0.1, 7.6]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.25, 0]} rotation={[0, 0, s * 0.12]} castShadow>
          <boxGeometry args={[3.6, 0.14, 7.8]} />
          <meshStandardMaterial color="#0d9488" roughness={0.42} metalness={0.3} />
        </mesh>
        {([-3.4, 3.4] as const).map((zp, idx) => (
          <mesh key={idx} position={[0, 1.12, zp]}>
            <cylinderGeometry args={[0.07, 0.07, 2.2, 6]} />
            <meshStandardMaterial color="#475569" metalness={0.7} />
          </mesh>
        ))}
        {/* Simplified parked campus bicycles */}
        {([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5] as const).map((zb, idx) => (
          <group key={idx} position={[0, 0.42, zb]}>
            <mesh position={[-0.45, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
              <torusGeometry args={[0.28, 0.04, 6, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} />
            </mesh>
            <mesh position={[0.45, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
              <torusGeometry args={[0.28, 0.04, 6, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.85, 0.07, 0.06]} />
              <meshStandardMaterial color={idx % 2 === 0 ? "#0f766e" : "#b4533a"} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Outdoor Student Courtyard Benches */}
      {([-10, -24] as const).map((zb, idx) => (
        <group key={idx} position={[s * 22.5, quadGroundY + 0.08, zb]}>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.6, 0.09, 2.2]} />
            <meshStandardMaterial color="#8f5c38" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[0.55, 0.34, 2.0]} />
            <meshStandardMaterial color="#475569" roughness={0.65} />
          </mesh>
        </group>
      ))}

      <StationTreeGrove palms={campusPalms} broadleafs={campusBroadleafs} banyans={[]} />
    </group>
    );
  }

  // Preset 4: Experience Terminal — Modern Indian Corporate Business District
  if (config.surroundingsPreset === "experience-district") {
    const plazaY = sampleLocalGroundY(s * 26, -15);
    const centerY = sampleLocalGroundY(s * 43, -16);
    const northY = sampleLocalGroundY(s * 27, -43);
    const southY = sampleLocalGroundY(s * 27, 11);

    const corpBroadleafs: TreePlacement[] = [
      { x: s * 16, y: sampleLocalGroundY(s * 16, -33), z: -33, scale: 0.96, rotY: 0.4, color: "#3d7c36" },
      { x: s * 16, y: sampleLocalGroundY(s * 16, 4), z: 4, scale: 0.98, rotY: 1.9, color: "#4b8b3c" },
      { x: s * 22, y: sampleLocalGroundY(s * 22, -26), z: -26, scale: 1.02, rotY: 2.6, color: "#35612c" },
      { x: s * 22, y: sampleLocalGroundY(s * 22, -2), z: -2, scale: 1.0, rotY: 3.8, color: "#5d933d" },
      { x: s * 33.5, y: sampleLocalGroundY(s * 33.5, -31), z: -31, scale: 1.08, rotY: 0.8, color: "#2e6a2e" },
      { x: s * 33.5, y: sampleLocalGroundY(s * 33.5, 2), z: 2, scale: 1.05, rotY: 2.1, color: "#3d7c36" },
    ];
    const corpPalms: TreePlacement[] = [
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -45), z: -45, scale: 0.92, rotY: 1.0, color: "#3a7c34" },
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 16), z: 16, scale: 0.9, rotY: 2.9, color: "#4b8e3d" },
    ];

    return (
      <group name="experience-terminal-district">
        {/* Grand Granite Business Forecourt & Pedestrian Promenade */}
        <mesh position={[s * 30, plazaY - 0.14, -16]} receiveShadow>
          <boxGeometry args={[42, 0.34, 74]} />
          <meshStandardMaterial color="#cfd7e2" roughness={0.84} />
        </mesh>

        {/* Central Landscaped Lawn Strip & Streetscape Planter Islands */}
        {([-26, -2] as const).map((zIsland, idx) => (
          <group key={idx} position={[s * 21.5, plazaY + 0.08, zIsland]}>
            <mesh receiveShadow>
              <boxGeometry args={[8.5, 0.24, 5.2]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.15, 0]} receiveShadow>
              <boxGeometry args={[7.8, 0.08, 4.5]} />
              <meshStandardMaterial color="#589342" roughness={0.88} />
            </mesh>
          </group>
        ))}

        {/* Pedestrian Pathway & Corporate Streetlights */}
        {([-38, -22, -10, 4, 16] as const).map((zLamp, idx) => (
          <group key={idx} position={[s * 16.5, plazaY + 0.04, zLamp]}>
            <mesh position={[0, 2.1, 0]}>
              <cylinderGeometry args={[0.06, 0.09, 4.2, 8]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
            </mesh>
            <mesh position={[s * 0.35, 4.15, 0]}>
              <boxGeometry args={[0.72, 0.12, 0.24]} />
              <meshStandardMaterial color="#ffcf7d" emissive="#ffb627" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}

        {/* Reserved Open Zone Marker for Future Experience Timeline Panel */}
        <group position={[s * 21.5, plazaY + 0.06, -14]}>
          <mesh receiveShadow>
            <boxGeometry args={[6.4, 0.08, 8.8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
          {phase5cTextures?.signC && (
            <mesh position={[-s * 2.4, 1.45, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.4, 1.2]} />
              <meshBasicMaterial map={phase5cTextures.signC} />
            </mesh>
          )}
        </group>

        {/* 1. Primary Corporate Business Center */}
        <group position={[s * 43, centerY, -16]}>
          <mesh position={[0, -0.45, 0]} receiveShadow>
            <boxGeometry args={[17, 1.1, 28]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 7.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[14, 15.2, 24]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#266384"
              roughness={0.18}
              metalness={0.28}
              clearcoat={0.78}
            />
          </mesh>
          {/* Limestone Architectural Mullion Frame & Horizontal Slab Expressiveness */}
          {[3.8, 7.6, 11.4, 15.2].map((ySlab, i) => (
            <mesh key={i} position={[0, ySlab, 0]}>
              <boxGeometry args={[14.5, 0.36, 24.5]} />
              <meshStandardMaterial color="#e8edf3" roughness={0.4} metalness={0.2} />
            </mesh>
          ))}
          {/* Glazed Corporate Entrance Lobby Canopy */}
          <mesh position={[-s * 7.8, 3.6, 0]} castShadow>
            <boxGeometry args={[2.2, 0.24, 9.6]} />
            <meshStandardMaterial color="#0a274d" roughness={0.38} />
          </mesh>
          <mesh position={[0, 16.5, 0]} castShadow>
            <boxGeometry args={[8.5, 2.2, 14]} />
            <meshStandardMaterial color="#d8e0ea" roughness={0.5} />
          </mesh>
          {phase5cTextures?.signA && (
            <mesh position={[-s * 7.15, 13.4, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[7.4, 1.85]} />
              <meshBasicMaterial map={phase5cTextures.signA} />
            </mesh>
          )}
        </group>

        {/* 2. Commercial Workspace Tower */}
        <group position={[s * 27, northY, -43]}>
          <mesh position={[0, -0.4, 0]} receiveShadow>
            <boxGeometry args={[14.5, 1.0, 18]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 9.0, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.8, 18.0, 15.5]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#1c4e6b"
              roughness={0.18}
              metalness={0.25}
              clearcoat={0.75}
            />
          </mesh>
          {([-5.2, 0, 5.2] as const).map((zFin, i) => (
            <mesh key={i} position={[-s * 6.0, 9.0, zFin]} castShadow>
              <boxGeometry args={[0.36, 18.2, 0.65]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.35} />
            </mesh>
          ))}
          {phase5cTextures?.signB && (
            <mesh position={[-s * 6.05, 14.5, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[6.4, 1.65]} />
              <meshBasicMaterial map={phase5cTextures.signB} />
            </mesh>
          )}
        </group>

        {/* 3. Executive Co-Work Wing */}
        <group position={[s * 27, southY, 11]}>
          <mesh position={[0, -0.4, 0]} receiveShadow>
            <boxGeometry args={[13.5, 1.0, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 10.4, 14.0]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#22687a"
              roughness={0.2}
              metalness={0.24}
              clearcoat={0.72}
            />
          </mesh>
          <mesh position={[0, 10.6, 0]} castShadow>
            <boxGeometry args={[11.8, 0.45, 14.6]} />
            <meshStandardMaterial color="#0f766e" roughness={0.4} />
          </mesh>
        </group>

        <StationTreeGrove palms={corpPalms} broadleafs={corpBroadleafs} banyans={[]} />
      </group>
    );
  }

  // Preset 5: Tech Park — Contemporary Indian IT Campus & Circular Courtyard
  if (config.surroundingsPreset === "tech-park") {
    const plazaY = sampleLocalGroundY(s * 28, -16);
    const centerY = sampleLocalGroundY(s * 43, -16);
    const northY = sampleLocalGroundY(s * 27, -44);
    const southY = sampleLocalGroundY(s * 27, 12);

    const techBroadleafs: TreePlacement[] = [
      { x: s * 25, y: sampleLocalGroundY(s * 25, -16), z: -16, scale: 1.15, rotY: 0.3, color: "#4b8b3c" },
      { x: s * 16.5, y: sampleLocalGroundY(s * 16.5, -37), z: -37, scale: 0.96, rotY: 1.4, color: "#3d7c36" },
      { x: s * 16.5, y: sampleLocalGroundY(s * 16.5, 4), z: 4, scale: 0.98, rotY: 2.8, color: "#e56a2c" },
      { x: s * 35.5, y: sampleLocalGroundY(s * 35.5, -31), z: -31, scale: 1.04, rotY: 0.7, color: "#2e6a2e" },
      { x: s * 35.5, y: sampleLocalGroundY(s * 35.5, 0), z: 0, scale: 1.04, rotY: 3.5, color: "#3d7c36" },
    ];
    const techPalms: TreePlacement[] = [
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -47), z: -47, scale: 0.94, rotY: 1.2, color: "#3a7c34" },
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 17), z: 17, scale: 0.92, rotY: 2.4, color: "#4b8e3d" },
    ];

    return (
      <group name="tech-park-campus">
        {/* Paved IT Campus Courtyard Ground */}
        <mesh position={[s * 30, plazaY - 0.14, -16]} receiveShadow>
          <boxGeometry args={[43, 0.34, 76]} />
          <meshStandardMaterial color="#d2dae4" roughness={0.84} />
        </mesh>

        {/* Central Circular Green Amphitheater Lawn & Curved Seating Ring */}
        <group position={[s * 25, plazaY + 0.08, -16]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[9.4, 9.6, 0.14, 28]} />
            <meshStandardMaterial color="#589b44" roughness={0.9} />
          </mesh>
          {/* Outer Circular Architectural Bench Ring */}
          <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
            <torusGeometry args={[9.6, 0.45, 8, 32]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <cylinderGeometry args={[2.5, 2.7, 0.24, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
          </mesh>
        </group>

        {/* Covered Pedestrian Canopy Colonnade Walkway (from reference concept) */}
        <group position={[s * 16.5, plazaY + 0.04, -16]}>
          {([-15, -7.5, 0, 7.5, 15] as const).map((zw, idx) => (
            <group key={idx} position={[0, 0, zw]}>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.08, 0.09, 3.0, 8]} />
                <meshStandardMaterial color="#475569" metalness={0.65} />
              </mesh>
              <mesh position={[0, 3.05, 0]} rotation={[0, 0, s * 0.12]} castShadow>
                <boxGeometry args={[3.4, 0.12, 6.4]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.42} />
              </mesh>
            </group>
          ))}
        </group>

        {/* Reserved Empty Technology Display Totems (Skills Placeholder Bays) */}
        {([-26, -16, -6] as const).map((zt, idx) => (
          <group key={idx} position={[s * 33.5, plazaY + 0.06, zt]}>
            <mesh position={[0, 0.12, 0]} receiveShadow>
              <boxGeometry args={[1.6, 0.24, 2.6]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.35, 0]} castShadow>
              <boxGeometry args={[0.24, 2.2, 2.2]} />
              <meshStandardMaterial color="#0d2b52" roughness={0.45} />
            </mesh>
            {phase5cTextures?.signC && (
              <mesh position={[-s * 0.13, 1.45, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
                <planeGeometry args={[2.0, 0.72]} />
                <meshBasicMaterial map={phase5cTextures.signC} />
              </mesh>
            )}
          </group>
        ))}

        {/* 1. Central Software Engineering Center (Twin-Wing Glazed Complex) */}
        <group position={[s * 43, centerY, -16]}>
          <mesh position={[0, -0.45, 0]} receiveShadow>
            <boxGeometry args={[16, 1.1, 29]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 7.2, -7.2]} castShadow receiveShadow>
            <boxGeometry args={[13, 14.4, 11.2]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#1e6e85"
              roughness={0.16}
              metalness={0.26}
              clearcoat={0.78}
            />
          </mesh>
          <mesh position={[0, 7.2, 7.2]} castShadow receiveShadow>
            <boxGeometry args={[13, 14.4, 11.2]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#1e6e85"
              roughness={0.16}
              metalness={0.26}
              clearcoat={0.78}
            />
          </mesh>
          {/* Elevated Sky-Bridge linking both software wings */}
          <mesh position={[0, 9.6, 0]} castShadow>
            <boxGeometry args={[9.5, 4.4, 5.4]} />
            <meshPhysicalMaterial color="#134e4a" roughness={0.18} metalness={0.28} clearcoat={0.8} />
          </mesh>
          <mesh position={[0, 14.6, 0]} castShadow>
            <boxGeometry args={[13.6, 0.5, 26.8]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
          </mesh>
          {phase5cTextures?.signA && (
            <mesh position={[-s * 6.85, 11.8, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[7.4, 1.85]} />
              <meshBasicMaterial map={phase5cTextures.signA} />
            </mesh>
          )}
        </group>

        {/* 2. R&D Center Wing */}
        <group position={[s * 27, northY, -44]}>
          <mesh position={[0, -0.4, 0]} receiveShadow>
            <boxGeometry args={[14, 1.0, 17]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 6.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.6, 12.4, 14.8]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#1b5873"
              roughness={0.18}
              metalness={0.25}
              clearcoat={0.75}
            />
          </mesh>
          {[3.2, 6.4, 9.6].map((yLouver, i) => (
            <mesh key={i} position={[0, yLouver, 0]}>
              <boxGeometry args={[12.2, 0.28, 15.4]} />
              <meshStandardMaterial color="#0d9488" roughness={0.38} />
            </mesh>
          ))}
          {phase5cTextures?.signB && (
            <mesh position={[-s * 6.15, 10.6, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[6.2, 1.55]} />
              <meshBasicMaterial map={phase5cTextures.signB} />
            </mesh>
          )}
        </group>

        {/* 3. Developer Workspaces Block */}
        <group position={[s * 27, southY, 12]}>
          <mesh position={[0, -0.4, 0]} receiveShadow>
            <boxGeometry args={[13.5, 1.0, 16.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 5.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 11.2, 14.5]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#256788"
              roughness={0.18}
              metalness={0.25}
              clearcoat={0.74}
            />
          </mesh>
          <mesh position={[0, 11.4, 0]} castShadow>
            <boxGeometry args={[11.8, 0.45, 15.2]} />
            <meshStandardMaterial color="#0d2b52" roughness={0.42} />
          </mesh>
        </group>

        <StationTreeGrove palms={techPalms} broadleafs={techBroadleafs} banyans={[]} />
      </group>
    );
  }

  // Preset 6: Innovation Junction — Project Exhibition Plaza, Kiosks & Curved Innovation Center
  if (config.surroundingsPreset === "innovation-expo") {
    const plazaY = sampleLocalGroundY(s * 30, -16);
    const hallY = sampleLocalGroundY(s * 43, -16);

  const projectKiosks: Array<{
    cfg: ProjectKioskConfig;
    x: number;
    z: number;
    rotY: number;
  }> = [
    {
      cfg: { projectId: "project-slot-01", slotNumber: "01", hasInteractiveHotspot: true, accentColor: "#0f766e" },
      x: s * 18.5,
      z: -32,
      rotY: -s * 0.25,
    },
    {
      cfg: { projectId: "project-slot-02", slotNumber: "02", hasInteractiveHotspot: true, accentColor: "#092654" },
      x: s * 28,
      z: -34,
      rotY: -s * 0.15,
    },
    {
      cfg: { projectId: "project-slot-03", slotNumber: "03", hasInteractiveHotspot: true, accentColor: "#c26a27" },
      x: s * 18.5,
      z: 2,
      rotY: s * 0.25,
    },
    {
      cfg: { projectId: "project-slot-04", slotNumber: "04", hasInteractiveHotspot: true, accentColor: "#0d9488" },
      x: s * 28,
      z: 4,
      rotY: s * 0.15,
    },
  ];

  const expoBroadleafs: TreePlacement[] = [
    { x: s * 15, y: sampleLocalGroundY(s * 15, -42), z: -42, scale: 0.96, rotY: 0.6, color: "#3d7c36" },
    { x: s * 15, y: sampleLocalGroundY(s * 15, 14), z: 14, scale: 0.98, rotY: 2.1, color: "#4b8b3c" },
    { x: s * 35, y: sampleLocalGroundY(s * 35, -39), z: -39, scale: 1.08, rotY: 1.2, color: "#e56a2c" },
    { x: s * 35, y: sampleLocalGroundY(s * 35, 9), z: 9, scale: 1.06, rotY: 3.3, color: "#3d7c36" },
  ];
  const expoPalms: TreePlacement[] = [
    { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -49), z: -49, scale: 0.94, rotY: 1.5, color: "#3a7c34" },
    { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 20), z: 20, scale: 0.92, rotY: 2.9, color: "#4b8e3d" },
  ];

  return (
    <group name="innovation-junction-expo">
      {/* Expansive Paved Exhibition Plaza */}
      <mesh position={[s * 31, plazaY - 0.14, -15]} receiveShadow>
        <boxGeometry args={[45, 0.34, 78]} />
        <meshStandardMaterial color="#d7dee7" roughness={0.84} />
      </mesh>

      {/* Landscaped Lawn Borders framing the Exhibition Plaza */}
      {([-41, 12] as const).map((zLawn, idx) => (
        <group key={idx} position={[s * 24, plazaY + 0.08, zLawn]}>
          <mesh receiveShadow>
            <boxGeometry args={[12, 0.24, 5.4]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[11.2, 0.08, 4.6]} />
            <meshStandardMaterial color="#589b44" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Central Modern Architectural Sculpture */}
      <group position={[s * 25.5, plazaY + 0.06, -15]}>
        <mesh position={[0, 0.18, 0]} receiveShadow>
          <cylinderGeometry args={[3.2, 3.6, 0.36, 20]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.78} />
        </mesh>
        <mesh position={[0, 2.3, 0]} rotation={[0.14, 0.4, 0.2]} castShadow>
          <torusGeometry args={[1.55, 0.2, 10, 28]} />
          <meshStandardMaterial color="#0d9488" metalness={0.65} roughness={0.28} />
        </mesh>
        <mesh position={[0, 2.45, 0]} rotation={[-0.25, 0.9, -0.18]} castShadow>
          <torusGeometry args={[1.15, 0.16, 10, 28]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.68} roughness={0.25} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow>
          <octahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial color="#092654" metalness={0.55} roughness={0.3} />
        </mesh>
      </group>

      {/* Four Modular Reusable Project Exhibition Kiosk Pavilions (GetMe excluded per spec) */}
      {projectKiosks.map((item) => (
        <ProjectExhibitionKiosk
          key={item.cfg.projectId}
          config={item.cfg}
          position={[item.x, sampleLocalGroundY(item.x, item.z) + 0.06, item.z]}
          rotationY={item.rotY}
        />
      ))}

      {/* Grand Curved-Roof Innovation Center Hall (Inspired by Bottom Reference Strip) */}
      <group position={[s * 43.5, hallY, -15]}>
        {/* Raised Exhibition Hall Terrace Plinth */}
        <mesh position={[0, -0.45, 0]} receiveShadow>
          <boxGeometry args={[16.5, 1.1, 36]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>

        {/* Main Concrete Wing Walls */}
        <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.5, 10.4, 33]} />
          <meshStandardMaterial color="#e8edf3" roughness={0.68} />
        </mesh>

        {/* Sweeping Arched Glass Atrium Centerpiece facing the Public Plaza + Rear Curtain Wall */}
        <mesh position={[-s * 6.82, 5.2, 0]}>
          <boxGeometry args={[0.18, 9.4, 21]} />
          <meshPhysicalMaterial
            map={phase5cTextures?.windowTex}
            color="#1c5577"
            roughness={0.14}
            metalness={0.22}
            clearcoat={0.85}
          />
        </mesh>
        <mesh position={[s * 6.82, 5.2, 0]}>
          <boxGeometry args={[0.18, 9.0, 24]} />
          <meshPhysicalMaterial
            map={phase5cTextures?.windowTex}
            color="#1c5577"
            roughness={0.16}
            metalness={0.22}
            clearcoat={0.8}
          />
        </mesh>
        {([-16.54, 16.54] as const).map((zSide, idx) => (
          <mesh key={idx} position={[0, 5.4, zSide]}>
            <boxGeometry args={[9.4, 6.8, 0.18]} />
            <meshPhysicalMaterial
              map={phase5cTextures?.windowTex}
              color="#1c5577"
              roughness={0.16}
              metalness={0.22}
              clearcoat={0.8}
            />
          </mesh>
        ))}

        {/* Curved Vaulted Exhibition Hall Roof */}
        <mesh position={[0, 10.4, 0]} rotation={[0, 0, Math.PI * 0.5]} scale={[0.34, 1, 1]} castShadow>
          <cylinderGeometry args={[17.2, 17.2, 14.5, 24, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#dbe2eb" roughness={0.48} metalness={0.25} />
        </mesh>
        {/* Translucent Arched Atrium Glazed Lunette */}
        <mesh position={[-s * 6.84, 10.35, 0]} rotation={[0, 0, Math.PI * 0.5]} scale={[0.3, 1, 0.94]}>
          <cylinderGeometry args={[12.5, 12.5, 0.28, 20, 1, false, 0, Math.PI]} />
          <meshPhysicalMaterial
            color="#297299"
            roughness={0.14}
            metalness={0.2}
            clearcoat={0.85}
          />
        </mesh>

        {/* Signature Tricolor Wing Wall Stripes flanking the Arched Atrium */}
        {([
          [-13.4, "#ff9933"],
          [-12.6, "#ffffff"],
          [-11.8, "#138808"],
        ] as const).map(([zStripe, stripeColor], i) => (
          <mesh key={i} position={[-s * 6.84, 5.3, zStripe]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.08, 9.2, 0.72]} />
            <meshStandardMaterial color={stripeColor} roughness={0.45} />
          </mesh>
        ))}

        {/* Entrance Glass Portico & Innovation Center Header Sign */}
        <mesh position={[-s * 7.6, 3.8, 0]} castShadow>
          <boxGeometry args={[2.0, 0.25, 12]} />
          <meshStandardMaterial color="#092654" roughness={0.4} />
        </mesh>
        {phase5cTextures?.signA && (
          <mesh position={[-s * 7.05, 8.8, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
            <planeGeometry args={[8.2, 1.95]} />
            <meshBasicMaterial map={phase5cTextures.signA} />
          </mesh>
        )}
      </group>

      <StationTreeGrove palms={expoPalms} broadleafs={expoBroadleafs} banyans={[]} />
    </group>
    );
  }

  // Preset 7: GetMe Startup Junction — Blue-Purple Headquarters, Product Pavilion & Connected Devices
  if (config.surroundingsPreset === "getme-campus") {
    const plazaY = sampleLocalGroundY(s * 30, -15);
    const hqY = sampleLocalGroundY(s * 43, -16);
    const pavY = sampleLocalGroundY(s * 25, 10);
    const devY = sampleLocalGroundY(s * 24, -29);

    const getmeBroadleafs: TreePlacement[] = [
      { x: s * 16, y: sampleLocalGroundY(s * 16, -42), z: -42, scale: 0.98, rotY: 0.5, color: "#3d7c36" },
      { x: s * 16, y: sampleLocalGroundY(s * 16, 15), z: 15, scale: 0.96, rotY: 2.0, color: "#4b8b3c" },
      { x: s * 34.5, y: sampleLocalGroundY(s * 34.5, -36), z: -36, scale: 1.06, rotY: 1.1, color: "#2e6a2e" },
      { x: s * 34.5, y: sampleLocalGroundY(s * 34.5, 4), z: 4, scale: 1.05, rotY: 2.7, color: "#3d7c36" },
    ];
    const getmePalms: TreePlacement[] = [
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -49), z: -49, scale: 0.94, rotY: 1.4, color: "#3a7c34" },
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 22), z: 22, scale: 0.92, rotY: 3.1, color: "#4b8e3d" },
    ];

    return (
      <group name="getme-startup-junction-campus">
        {/* Landscaped Granite Startup Plaza */}
        <mesh position={[s * 30.5, plazaY - 0.14, -15]} receiveShadow>
          <boxGeometry args={[44, 0.34, 78]} />
          <meshStandardMaterial color="#d4dce6" roughness={0.84} />
        </mesh>

        {/* Central Landscaped Lawn Bed */}
        <group position={[s * 24.5, plazaY + 0.08, -28]}>
          <mesh receiveShadow>
            <cylinderGeometry args={[8.4, 8.8, 0.2, 24]} />
            <meshStandardMaterial color="#589b44" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[8.6, 0.35, 8, 28]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
          </mesh>
        </group>

        {/* Connected-Device-Themed Architectural Installation (Laptop + Smartphone + P2P Arc) */}
        <group position={[s * 24.5, devY + 0.1, -28]}>
          {/* Sweeping P2P Connection Arch spanning between devices */}
          <mesh position={[0, 0.4, 0]} rotation={[0, Math.PI * 0.25, 0]} castShadow>
            <torusGeometry args={[5.4, 0.26, 8, 28, Math.PI]} />
            <meshStandardMaterial color="#5b4fe9" roughness={0.35} metalness={0.45} />
          </mesh>

          {/* Sculpted Minimalist Open Laptop Monolith */}
          <group position={[-s * 3.8, 0.2, -3.5]} rotation={[0, -s * 0.4, 0]}>
            <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
              <boxGeometry args={[3.4, 0.45, 2.8]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.56, 0.35]} castShadow>
              <boxGeometry args={[2.5, 0.14, 1.75]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh position={[0, 1.38, -0.58]} rotation={[-0.22, 0, 0]} castShadow>
              <boxGeometry args={[2.5, 1.65, 0.14]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
            </mesh>
            <mesh position={[0, 1.38, -0.5]} rotation={[-0.22, 0, 0]}>
              <planeGeometry args={[2.2, 1.4]} />
              <meshStandardMaterial color="#1e1b4b" emissive="#4f46e5" emissiveIntensity={0.28} />
            </mesh>
          </group>

          {/* Sculpted Upright Smartphone Monolith */}
          <group position={[s * 3.8, 0.2, 3.5]} rotation={[0, -s * 0.55, 0]}>
            <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
              <boxGeometry args={[2.4, 0.44, 2.4]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.75} />
            </mesh>
            <mesh position={[0, 2.1, 0]} castShadow>
              <boxGeometry args={[1.65, 3.3, 0.28]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[-s * 0.15, 2.1, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[1.4, 2.85]} />
              <meshStandardMaterial color="#1e1b4b" emissive="#3b82f6" emissiveIntensity={0.28} />
            </mesh>
          </group>
        </group>

        {/* GetMe Product Exhibition Pavilion (Phase 10 Product Screenshots & Demo Reserve) */}
        <group position={[s * 24.5, pavY + 0.08, 10]}>
          <mesh position={[0, -0.2, 0]} receiveShadow>
            <boxGeometry args={[11.2, 0.5, 13.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
          </mesh>
          <mesh position={[0, 2.25, 0]}>
            <boxGeometry args={[9.4, 4.1, 11.4]} />
            <meshPhysicalMaterial
              color="#1c4f73"
              roughness={0.14}
              metalness={0.2}
              clearcoat={0.85}
              transparent
              opacity={0.46}
            />
          </mesh>
          <mesh position={[0, 4.45, 0]} castShadow>
            <boxGeometry args={[11.6, 0.34, 13.8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.38} />
          </mesh>
          <mesh position={[-s * 5.82, 4.45, 0]}>
            <boxGeometry args={[0.08, 0.36, 13.8]} />
            <meshStandardMaterial color="#5b4fe9" roughness={0.35} />
          </mesh>
          {/* Reserved Interior/Entrance Display Panels for Phase 10 Website Screenshots & Visit Button */}
          {phase5dTextures?.signA && (
            <mesh position={[-s * 4.82, 3.0, -2.8]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.4, 1.35]} />
              <meshBasicMaterial map={phase5dTextures.signA} />
            </mesh>
          )}
          {phase5dTextures?.signB && (
            <mesh position={[-s * 4.82, 3.0, 2.8]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.4, 1.35]} />
              <meshBasicMaterial map={phase5dTextures.signB} />
            </mesh>
          )}
        </group>

        {/* Grand GetMe Headquarters Building with Sweeping Blue-Purple Ribbon */}
        <group position={[s * 43, hqY, -16]}>
          <mesh position={[0, -0.45, 0]} receiveShadow>
            <boxGeometry args={[16.5, 1.1, 34]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.84} />
          </mesh>
          {/* Main Curved Glass Curtain-Wall Headquarters Volume */}
          <mesh position={[0, 7.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[13.5, 14.4, 30]} />
            <meshPhysicalMaterial
              map={phase5dTextures?.windowTex}
              color="#1e4f82"
              roughness={0.14}
              metalness={0.26}
              clearcoat={0.82}
            />
          </mesh>
          {/* Signature Blue-Purple Sweeping Architectural Ribbon Frame */}
          <mesh position={[0, 14.75, 0]} rotation={[0, 0, Math.PI * 0.5]} scale={[0.24, 1, 1]} castShadow>
            <cylinderGeometry args={[16.2, 16.2, 14.6, 24, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color="#4f46e5" roughness={0.35} metalness={0.3} />
          </mesh>
          {/* Flanking Blue & Violet Vertical Atrium Ribs */}
          <mesh position={[-s * 6.84, 7.2, -13.6]} castShadow>
            <boxGeometry args={[0.35, 14.6, 2.4]} />
            <meshStandardMaterial color="#2563eb" roughness={0.38} />
          </mesh>
          <mesh position={[-s * 6.84, 7.2, 13.6]} castShadow>
            <boxGeometry args={[0.35, 14.6, 2.4]} />
            <meshStandardMaterial color="#7c3aed" roughness={0.38} />
          </mesh>
          {/* Headquarters Hero Branding Fascia (Front Plaza & Rear Skyline Sides) */}
          {phase5dTextures?.heroTex && (
            <>
              <mesh position={[-s * 7.05, 12.2, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
                <planeGeometry args={[11.2, 2.8]} />
                <meshBasicMaterial map={phase5dTextures.heroTex} />
              </mesh>
              <mesh position={[s * 7.05, 12.2, 0]} rotation={[0, s * Math.PI * 0.5, 0]}>
                <planeGeometry args={[11.2, 2.8]} />
                <meshBasicMaterial map={phase5dTextures.heroTex} />
              </mesh>
            </>
          )}
          {phase5dTextures?.signC && (
            <mesh position={[-s * 6.88, 6.2, 9.6]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[4.2, 1.25]} />
              <meshBasicMaterial map={phase5dTextures.signC} />
            </mesh>
          )}
          {/* Glazed Corporate Entrance Lobby Overhang */}
          <mesh position={[-s * 7.7, 3.8, 0]} castShadow>
            <boxGeometry args={[2.4, 0.28, 12]} />
            <meshStandardMaterial color="#0b2454" roughness={0.38} />
          </mesh>
        </group>

        <StationTreeGrove palms={getmePalms} broadleafs={getmeBroadleafs} banyans={[]} />
      </group>
    );
  }

  // Preset 8: AI Innovation Hub — Contemporary R&D Laboratory & Kinetic Sculpture Shelter
  if (config.surroundingsPreset === "ai-hub") {
    const plazaY = sampleLocalGroundY(s * 30, -15);
    const rdY = sampleLocalGroundY(s * 42.5, -16);
    const labY = sampleLocalGroundY(s * 26, -42);
    const shelterY = sampleLocalGroundY(s * 24, 10);

    const aiBroadleafs: TreePlacement[] = [
      { x: s * 16, y: sampleLocalGroundY(s * 16, -34), z: -34, scale: 0.96, rotY: 0.5, color: "#3d7c36" },
      { x: s * 16, y: sampleLocalGroundY(s * 16, 4), z: 4, scale: 0.98, rotY: 2.1, color: "#4b8b3c" },
      { x: s * 33.5, y: sampleLocalGroundY(s * 33.5, -31), z: -31, scale: 1.04, rotY: 1.0, color: "#2e6a2e" },
      { x: s * 33.5, y: sampleLocalGroundY(s * 33.5, -2), z: -2, scale: 1.05, rotY: 2.8, color: "#3d7c36" },
    ];
    const aiPalms: TreePlacement[] = [
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -47), z: -47, scale: 0.92, rotY: 1.3, color: "#3a7c34" },
      { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 20), z: 20, scale: 0.9, rotY: 2.7, color: "#4b8e3d" },
    ];

    return (
      <group name="ai-innovation-hub-campus">
        {/* Paved R&D Courtyard Plaza */}
        <mesh position={[s * 30.5, plazaY - 0.14, -15]} receiveShadow>
          <boxGeometry args={[44, 0.34, 78]} />
          <meshStandardMaterial color="#d2dae4" roughness={0.84} />
        </mesh>

        {/* Central Courtyard Geometric Lawn & Research Exhibition Reserve */}
        <group position={[s * 23, plazaY + 0.08, -16]}>
          <mesh receiveShadow>
            <boxGeometry args={[12, 0.22, 16]} />
            <meshStandardMaterial color="#589b44" roughness={0.88} />
          </mesh>
          <mesh position={[-s * 3.8, 1.4, 0]}>
            <boxGeometry args={[0.24, 2.5, 3.8]} />
            <meshStandardMaterial color="#0d2a56" roughness={0.45} />
          </mesh>
          {phase5dTextures?.signC && (
            <mesh position={[-s * 3.94, 1.5, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[3.5, 1.05]} />
              <meshBasicMaterial map={phase5dTextures.signC} />
            </mesh>
          )}
        </group>

        {/* 1. Primary AI R&D Center (Timber-Louver Wing + Limestone Research Hall + Cobalt Fascia) */}
        <group position={[s * 42.5, rdY, -16]}>
          <mesh position={[0, -0.45, 0]} receiveShadow>
            <boxGeometry args={[16.5, 1.1, 35]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          {/* Central Recessed Glass Laboratory Hall */}
          <mesh position={[0, 6.8, 0]} castShadow receiveShadow>
            <boxGeometry args={[13.2, 13.6, 31]} />
            <meshPhysicalMaterial
              map={phase5dTextures?.windowTex}
              color="#1e5c82"
              roughness={0.16}
              metalness={0.26}
              clearcoat={0.78}
            />
          </mesh>
          {/* Warm Timber-Toned Acoustic Louver Wing (left bay from reference) */}
          <mesh position={[-s * 6.7, 6.4, -9.2]} castShadow>
            <boxGeometry args={[0.45, 12.6, 9.5]} />
            <meshStandardMaterial color="#c49566" roughness={0.72} />
          </mesh>
          {/* Limestone R&D Wing Portal (right bay from reference) */}
          <mesh position={[-s * 6.75, 6.6, 9.4]} castShadow>
            <boxGeometry args={[0.6, 13.0, 9.8]} />
            <meshStandardMaterial color="#e8edf3" roughness={0.62} />
          </mesh>
          {/* Cobalt Roofline Fascia Trim */}
          <mesh position={[0, 13.85, 0]} castShadow>
            <boxGeometry args={[13.8, 0.55, 32]} />
            <meshStandardMaterial color="#2563eb" roughness={0.38} />
          </mesh>
          {phase5dTextures?.signA && (
            <mesh position={[-s * 7.12, 9.4, 9.4]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[7.4, 1.85]} />
              <meshBasicMaterial map={phase5dTextures.signA} />
            </mesh>
          )}
        </group>

        {/* 2. Software Experimentation Workspace Wing */}
        <group position={[s * 26, labY, -42]}>
          <mesh position={[0, -0.4, 0]} receiveShadow>
            <boxGeometry args={[13.5, 1.0, 16]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
          </mesh>
          <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[11.2, 10.4, 14]} />
            <meshPhysicalMaterial
              map={phase5dTextures?.windowTex}
              color="#226888"
              roughness={0.18}
              metalness={0.24}
              clearcoat={0.75}
            />
          </mesh>
          {phase5dTextures?.signB && (
            <mesh position={[-s * 5.72, 8.2, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[6.2, 1.55]} />
              <meshBasicMaterial map={phase5dTextures.signB} />
            </mesh>
          )}
        </group>

        {/* 3. Covered Technology Exhibition Shelter & Minimal Steel Sculptures */}
        <group position={[s * 24, shelterY + 0.08, 10]}>
          <mesh position={[0, -0.15, 0]} receiveShadow>
            <boxGeometry args={[10.5, 0.4, 13.5]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.82} />
          </mesh>
          <mesh position={[0, 3.85, 0]} castShadow>
            <boxGeometry args={[10.8, 0.24, 13.8]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.2} />
          </mesh>
          {([
            [-4.6, -5.8],
            [4.6, -5.8],
            [-4.6, 5.8],
            [4.6, 5.8],
          ] as const).map(([px, pz], idx) => (
            <mesh key={idx} position={[px, 1.9, pz]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 3.8, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.65} />
            </mesh>
          ))}

          {/* Articulated Precision Arm Architectural Sculpture on Pedestal */}
          <group position={[0, 0.3, -3.2]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[2.2, 0.7, 2.2]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.78} />
            </mesh>
            <mesh position={[0, 1.2, 0]} rotation={[0, 0, -0.32]} castShadow>
              <boxGeometry args={[0.3, 1.4, 0.3]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.55} roughness={0.35} />
            </mesh>
            <mesh position={[0.45, 2.05, 0]} rotation={[0, 0, 0.65]} castShadow>
              <boxGeometry args={[0.24, 1.25, 0.24]} />
              <meshStandardMaterial color="#3b82f6" metalness={0.55} roughness={0.35} />
            </mesh>
          </group>

          {/* Minimal Geometric Quad-Rotor / Tetrahedron Sculpture on Pedestal */}
          <group position={[0, 0.3, 3.2]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[2.2, 0.7, 2.2]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.78} />
            </mesh>
            <mesh position={[0, 1.45, 0]}>
              <cylinderGeometry args={[0.08, 0.12, 1.6, 8]} />
              <meshStandardMaterial color="#475569" metalness={0.7} />
            </mesh>
            <mesh position={[0, 2.25, 0]} rotation={[0.15, Math.PI * 0.25, 0]} castShadow>
              <boxGeometry args={[1.9, 0.12, 1.9]} />
              <meshStandardMaterial color="#0d9488" metalness={0.55} roughness={0.3} />
            </mesh>
          </group>
        </group>

        <StationTreeGrove palms={aiPalms} broadleafs={aiBroadleafs} banyans={[]} />
      </group>
    );
  }

  // Preset 9: Connect Terminal — Grand Vaulted Destination Hall, Welcome Fountain & City Skyline
  const plazaY = sampleLocalGroundY(s * 30, -14);
  const hallY = sampleLocalGroundY(s * 38.5, -14);
  const fountainY = sampleLocalGroundY(s * 22.5, 13);

  const connectBroadleafs: TreePlacement[] = [
    { x: s * 15.5, y: sampleLocalGroundY(s * 15.5, -39), z: -39, scale: 0.98, rotY: 0.4, color: "#3d7c36" },
    { x: s * 15.5, y: sampleLocalGroundY(s * 15.5, 4), z: 4, scale: 0.98, rotY: 2.0, color: "#4b8b3c" },
    { x: s * 31, y: sampleLocalGroundY(s * 31, -43), z: -43, scale: 1.08, rotY: 1.1, color: "#2e6a2e" },
    { x: s * 31, y: sampleLocalGroundY(s * 31, 21), z: 21, scale: 1.08, rotY: 2.7, color: "#3d7c36" },
  ];
  const connectPalms: TreePlacement[] = [
    { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, -49), z: -49, scale: 0.96, rotY: 1.5, color: "#3a7c34" },
    { x: s * 14.5, y: sampleLocalGroundY(s * 14.5, 25), z: 25, scale: 0.96, rotY: 3.0, color: "#4b8e3d" },
  ];

  const skylineTowers = [
    { x: s * 58, z: -46, w: 12, h: 24, d: 14, color: "#cbd5e1" },
    { x: s * 64, z: -28, w: 14, h: 31, d: 15, color: "#94a3b8" },
    { x: s * 62, z: -8, w: 13, h: 27, d: 16, color: "#e2e8f0" },
    { x: s * 66, z: 12, w: 15, h: 34, d: 14, color: "#cbd5e1" },
    { x: s * 58, z: 28, w: 12, h: 22, d: 14, color: "#94a3b8" },
  ];

  return (
    <group name="connect-terminal-destination">
      {/* Expansive Granitic Destination Public Plaza */}
      <mesh position={[s * 31, plazaY - 0.14, -13]} receiveShadow>
        <boxGeometry args={[46, 0.34, 82]} />
        <meshStandardMaterial color="#d8dfe8" roughness={0.82} />
      </mesh>

      {/* Grand Vaulted Connect Terminal Arrival Hall (Inspired by Bottom Reference Strip) */}
      <group position={[s * 38.5, hallY, -14]}>
        <mesh position={[0, -0.45, 0]} receiveShadow>
          <boxGeometry args={[17, 1.1, 44]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.84} />
        </mesh>
        {/* Main Ivory Concrete Hall Wings */}
        <mesh position={[0, 5.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[13.5, 10.8, 40]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.62} />
        </mesh>
        {/* Panoramic Glazed Front & Rear Atrium Curtain Walls */}
        <mesh position={[-s * 6.84, 5.4, 0]}>
          <boxGeometry args={[0.18, 9.6, 25]} />
          <meshPhysicalMaterial
            map={phase5dTextures?.windowTex}
            color="#1e5c82"
            roughness={0.14}
            metalness={0.22}
            clearcoat={0.85}
          />
        </mesh>
        <mesh position={[s * 6.84, 5.4, 0]}>
          <boxGeometry args={[0.18, 9.2, 26]} />
          <meshPhysicalMaterial
            map={phase5dTextures?.windowTex}
            color="#1e5c82"
            roughness={0.16}
            metalness={0.22}
            clearcoat={0.8}
          />
        </mesh>
        {/* Sweeping Flared Vaulted Terminal Roof + Warm Timber Soffit Arch */}
        <mesh position={[0, 10.8, 0]} rotation={[0, 0, Math.PI * 0.5]} scale={[0.32, 1, 1]} castShadow>
          <cylinderGeometry args={[21.5, 21.5, 16.5, 28, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#e8edf3" roughness={0.44} metalness={0.22} />
        </mesh>
        <mesh position={[-s * 6.85, 10.75, 0]} rotation={[0, 0, Math.PI * 0.5]} scale={[0.28, 1, 0.96]}>
          <cylinderGeometry args={[14.5, 14.5, 0.3, 20, 1, false, 0, Math.PI]} />
          <meshPhysicalMaterial color="#2a7299" roughness={0.14} metalness={0.2} clearcoat={0.85} />
        </mesh>

        {/* Bold Symmetrical Indian Tricolor Diagonal Wing Stripes */}
        {([-1, 1] as const).map((wingSide) =>
          ([
            [15.4, "#ff9933"],
            [16.3, "#ffffff"],
            [17.2, "#138808"],
          ] as const).map(([zOffset, stripeColor], i) => (
            <mesh
              key={`${wingSide}-${i}`}
              position={[-s * 6.84, 5.5, wingSide * zOffset]}
              rotation={[wingSide * 0.22, 0, 0]}
            >
              <boxGeometry args={[0.08, 9.6, 0.85]} />
              <meshStandardMaterial color={stripeColor} roughness={0.42} />
            </mesh>
          ))
        )}

        {/* Welcoming Destination Header Sign */}
        {phase5dTextures?.signA && (
          <mesh position={[-s * 7.05, 8.8, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
            <planeGeometry args={[9.4, 2.25]} />
            <meshBasicMaterial map={phase5dTextures.signA} />
          </mesh>
        )}
      </group>

      {/* Landscaped Circular Welcome Fountain & Seating Ring */}
      <group position={[s * 22.5, fountainY + 0.08, 13]}>
        <mesh receiveShadow>
          <cylinderGeometry args={[6.8, 7.1, 0.45, 24]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <cylinderGeometry args={[5.9, 5.9, 0.08, 24]} />
          <meshPhysicalMaterial color="#1d8596" roughness={0.12} metalness={0.15} clearcoat={0.85} />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.65, 1.05, 1.35, 14]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.75, 0]}>
          <cylinderGeometry args={[1.35, 0.25, 0.55, 16]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.75} roughness={0.2} />
        </mesh>
      </group>

      {/* Reserved Information Kiosks for Future Contact Form & Social Links */}
      {([-28, -2] as const).map((zk, idx) => (
        <group key={idx} position={[s * 21, plazaY + 0.08, zk]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <boxGeometry args={[2.2, 0.28, 3.4]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.45, 0]} castShadow>
            <boxGeometry args={[0.3, 2.35, 2.8]} />
            <meshStandardMaterial color="#092654" roughness={0.45} />
          </mesh>
          {idx === 0 && phase5dTextures?.signB && (
            <mesh position={[-s * 0.16, 1.55, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[2.55, 0.85]} />
              <meshBasicMaterial map={phase5dTextures.signB} />
            </mesh>
          )}
          {idx === 1 && phase5dTextures?.signC && (
            <mesh position={[-s * 0.16, 1.55, 0]} rotation={[0, -s * Math.PI * 0.5, 0]}>
              <planeGeometry args={[2.55, 0.85]} />
              <meshBasicMaterial map={phase5dTextures.signC} />
            </mesh>
          )}
        </group>
      ))}

      {/* Metropolitan City Skyline Silhouettes on Destination Horizon */}
      {skylineTowers.map((t, idx) => {
        const ty = sampleLocalGroundY(t.x, t.z);
        return (
          <mesh key={idx} position={[t.x, ty + t.h * 0.5, t.z]} receiveShadow>
            <boxGeometry args={[t.w, t.h, t.d]} />
            <meshStandardMaterial
              map={phase5dTextures?.windowTex}
              color={t.color}
              roughness={0.55}
              metalness={0.18}
            />
          </mesh>
        );
      })}

      <StationTreeGrove palms={connectPalms} broadleafs={connectBroadleafs} banyans={[]} />
    </group>
  );
}
