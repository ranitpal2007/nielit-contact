import * as THREE from 'three';
import {
  createBrickTextures,
  createContactShadowTexture,
  createSignboardTexture,
  createSolarPanelTexture,
} from './proceduralTextures';

export interface CampusHotspotInfo {
  id: string;
  title: string;
  subtitle: string;
  details: string;
}

export const CAMPUS_HOTSPOTS: Record<string, CampusHotspotInfo> = {
  signboard: {
    id: 'signboard',
    title: 'NIELIT Gorakhpur Main Gate Signboard',
    subtitle: 'National Institute of Electronics & IT',
    details:
      'Main entrance portico with institutional signage, administrative wing access, and student helpdesk lobby.',
  },
  solar: {
    id: 'solar',
    title: 'Rooftop Solar Power Array',
    subtitle: 'Clean Campus Microgrid',
    details:
      'Dual rooftop photovoltaic panel banks mounted on steel trusses powering academic labs and smart classrooms.',
  },
  building: {
    id: 'building',
    title: 'Main Academic Block',
    subtitle: 'CSE, ECE & Electronics Labs',
    details:
      'Red-brick two-storey campus facility housing computer labs, VLSI & electronics studios, lecture halls, and central library.',
  },
  courtyard: {
    id: 'courtyard',
    title: 'Central Courtyard & Pathway',
    subtitle: 'Green Campus Commons',
    details:
      'Landscaped front lawn lined with terracotta planters, shaded trees, and direct walkway to the academic foyer.',
  },
};

export interface BuiltCampusScene {
  root: THREE.Group;
  clickables: THREE.Object3D[];
  dispose: () => void;
}

export function buildNielitCampusModel(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltCampusScene {
  const root = new THREE.Group();
  const clickables: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const { colorMap: brickColor, bumpMap: brickBump } =
    createBrickTextures(maxAnisotropy);
  const solarTex = createSolarPanelTexture(maxAnisotropy);
  const signTex = createSignboardTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  textures.push(brickColor, brickBump, solarTex, signTex, shadowTex);

  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: brickColor,
      bumpMap: brickBump,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );

  const creamPlasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf1eee4,
      roughness: 0.65,
      metalness: 0.05,
    }),
  );

  const slateTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x263744,
      roughness: 0.35,
      metalness: 0.55,
    }),
  );

  const metalTrussMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xaab6be,
      roughness: 0.22,
      metalness: 0.9,
    }),
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a4262,
      roughness: 0.1,
      metalness: 0.15,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.82 : 1,
      ior: 1.5,
    }),
  );

  const solarMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: solarTex,
      roughness: 0.18,
      metalness: 0.55,
      clearcoat: 0.9,
    }),
  );

  const terracottaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb75a3a,
      roughness: 0.78,
      metalness: 0.02,
    }),
  );

  // 1. Ground terrain + radial contact shadow + paved plaza
  const lawnGeo = trackGeo(new THREE.CircleGeometry(46, 64));
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6f8b52,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.receiveShadow = true;
  root.add(lawn);

  const apronGeo = trackGeo(new THREE.PlaneGeometry(26, 16));
  apronGeo.rotateX(-Math.PI / 2);
  const apronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd5d2c7,
      roughness: 0.88,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.position.set(0, 0.02, 2.2);
  apron.receiveShadow = true;
  apron.userData.hotspotId = 'courtyard';
  apron.layers.enable(1);
  clickables.push(apron);
  root.add(apron);

  const walkwayGeo = trackGeo(new THREE.BoxGeometry(3.6, 0.05, 11));
  const walkway = new THREE.Mesh(walkwayGeo, creamPlasterMat);
  walkway.position.set(0, 0.04, 8.2);
  walkway.receiveShadow = true;
  walkway.userData.hotspotId = 'courtyard';
  walkway.layers.enable(1);
  clickables.push(walkway);
  root.add(walkway);

  const contactPlaneGeo = trackGeo(new THREE.PlaneGeometry(22, 13));
  contactPlaneGeo.rotateX(-Math.PI / 2);
  const contactPlaneMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(contactPlaneGeo, contactPlaneMat);
  contactShadow.position.set(0, 0.045, 0.2);
  root.add(contactShadow);

  // 2. Main Academic Block (Composite Multi-Part Group)
  const buildingGroup = new THREE.Group();

  // Plinth base
  const plinthGeo = trackGeo(new THREE.BoxGeometry(17.6, 0.45, 8.2));
  const plinth = new THREE.Mesh(plinthGeo, slateTrimMat);
  plinth.position.set(0, 0.225, -1.2);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  buildingGroup.add(plinth);

  // Central brick facade
  const centerBodyGeo = trackGeo(new THREE.BoxGeometry(10.8, 6.4, 7.2));
  const centerBody = new THREE.Mesh(centerBodyGeo, brickMat);
  centerBody.position.set(0, 3.65, -1.3);
  centerBody.castShadow = true;
  centerBody.receiveShadow = true;
  centerBody.userData.hotspotId = 'building';
  centerBody.layers.enable(1);
  clickables.push(centerBody);
  buildingGroup.add(centerBody);

  // Left & Right protruding red-brick wings (matching campus photo)
  const wingGeo = trackGeo(new THREE.BoxGeometry(3.6, 6.7, 8.4));
  [-6.8, 6.8].forEach((xPos) => {
    const wing = new THREE.Mesh(wingGeo, brickMat);
    wing.position.set(xPos, 3.8, -0.7);
    wing.castShadow = true;
    wing.receiveShadow = true;
    wing.userData.hotspotId = 'building';
    wing.layers.enable(1);
    clickables.push(wing);
    buildingGroup.add(wing);

    // Roof parapet trim
    const capGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.22, 8.6));
    const cap = new THREE.Mesh(capGeo, creamPlasterMat);
    cap.position.set(xPos, 7.22, -0.7);
    cap.castShadow = true;
    buildingGroup.add(cap);
  });

  // Recessed cream window bays & glass panes
  const bayGeo = trackGeo(new THREE.BoxGeometry(2.0, 2.1, 0.35));
  const paneGeo = trackGeo(new THREE.BoxGeometry(1.72, 1.82, 0.14));
  const mullionGeo = trackGeo(new THREE.BoxGeometry(0.08, 1.82, 0.2));

  const windowCoords: Array<[number, number, number]> = [
    [-3.4, 5.1, 2.22],
    [0, 5.1, 2.22],
    [3.4, 5.1, 2.22],
    [-3.4, 2.2, 2.22],
    [3.4, 2.2, 2.22],
    [-6.8, 5.1, 3.45],
    [6.8, 5.1, 3.45],
    [-6.8, 2.2, 3.45],
    [6.8, 2.2, 3.45],
  ];

  windowCoords.forEach(([wx, wy, wz]) => {
    const bay = new THREE.Mesh(bayGeo, creamPlasterMat);
    bay.position.set(wx, wy, wz);
    buildingGroup.add(bay);

    const glass = new THREE.Mesh(paneGeo, glassMat);
    glass.position.set(wx, wy, wz + 0.12);
    buildingGroup.add(glass);

    const mullion = new THREE.Mesh(mullionGeo, slateTrimMat);
    mullion.position.set(wx, wy, wz + 0.14);
    buildingGroup.add(mullion);
  });

  // 3. Entrance Portico (Columns, ribbed ceiling, beveled fascia, NIELIT Signboard)
  const porticoGroup = new THREE.Group();
  const columnGeo = trackGeo(new THREE.BoxGeometry(0.68, 3.45, 0.68));
  [-2.15, 2.15].forEach((px) => {
    const colBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.86, 0.25, 0.86)),
      creamPlasterMat,
    );
    colBase.position.set(px, 0.14, 4.1);
    porticoGroup.add(colBase);

    const col = new THREE.Mesh(columnGeo, brickMat);
    col.position.set(px, 1.98, 4.1);
    col.castShadow = true;
    col.receiveShadow = true;
    porticoGroup.add(col);
  });

  // Extruded beveled portico canopy slab
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-2.75, -1.6);
  canopyShape.lineTo(2.75, -1.6);
  canopyShape.lineTo(2.75, 1.6);
  canopyShape.lineTo(-2.75, 1.6);
  canopyShape.closePath();
  const canopyGeo = trackGeo(
    new THREE.ExtrudeGeometry(canopyShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 2,
    }),
  );
  canopyGeo.rotateX(Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, creamPlasterMat);
  canopy.position.set(0, 4.12, 3.3);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  porticoGroup.add(canopy);

  // Entrance Signboard mounted cleanly at front of portico
  const signFrameGeo = trackGeo(new THREE.BoxGeometry(5.5, 1.24, 0.18));
  const signFrame = new THREE.Mesh(signFrameGeo, slateTrimMat);
  signFrame.position.set(0, 4.12, 4.98);
  signFrame.castShadow = true;
  porticoGroup.add(signFrame);

  const signFaceGeo = trackGeo(new THREE.PlaneGeometry(5.32, 1.1));
  const signFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.35,
      metalness: 0.05,
    }),
  );
  const signFace = new THREE.Mesh(signFaceGeo, signFaceMat);
  signFace.position.set(0, 4.12, 5.085);
  signFace.userData.hotspotId = 'signboard';
  signFace.layers.enable(1);
  clickables.push(signFace);
  porticoGroup.add(signFace);

  // Dark glazed lobby doors inside portico
  const doorGeo = trackGeo(new THREE.BoxGeometry(2.5, 2.75, 0.25));
  const door = new THREE.Mesh(doorGeo, glassMat);
  door.position.set(0, 1.7, 2.32);
  porticoGroup.add(door);

  buildingGroup.add(porticoGroup);

  // 4. Rooftop Solar Panel Arrays (angled metallic truss + photovoltaic panels)
  const solarGroup = new THREE.Group();
  const panelGeo = trackGeo(new THREE.BoxGeometry(3.8, 0.1, 2.1));
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8));

  [-3.2, 1.4, 5.6].forEach((sx, idx) => {
    const bank = new THREE.Group();
    bank.position.set(sx, 7.1, idx === 2 ? -0.4 : -1.4);

    const panel = new THREE.Mesh(panelGeo, solarMat);
    panel.position.set(0, 0.72, 0);
    panel.rotation.x = 0.42;
    panel.castShadow = true;
    panel.userData.hotspotId = 'solar';
    panel.layers.enable(1);
    clickables.push(panel);
    bank.add(panel);

    [-1.4, 1.4].forEach((lx) => {
      const strut = new THREE.Mesh(strutGeo, metalTrussMat);
      strut.position.set(lx, 0.45, -0.45);
      bank.add(strut);
    });

    solarGroup.add(bank);
  });

  buildingGroup.add(solarGroup);
  root.add(buildingGroup);

  // 5. LatheGeometry Terracotta Planters lining entrance walkway
  const potProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.2, 0),
    new THREE.Vector2(0.28, 0.36),
    new THREE.Vector2(0.31, 0.44),
    new THREE.Vector2(0.26, 0.44),
    new THREE.Vector2(0.22, 0.36),
    new THREE.Vector2(0, 0.36),
  ];
  const potGeo = trackGeo(new THREE.LatheGeometry(potProfile, 16));
  const shrubGeo = trackGeo(new THREE.DodecahedronGeometry(0.26, 1));
  const shrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b6e3c,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  const potPositions: Array<[number, number]> = [
    [-2.1, 5.3],
    [2.1, 5.3],
    [-2.1, 7.4],
    [2.1, 7.4],
    [-2.1, 9.5],
    [2.1, 9.5],
    [-4.8, 3.1],
    [4.8, 3.1],
  ];
  potPositions.forEach(([px, pz]) => {
    const planter = new THREE.Group();
    planter.position.set(px, 0.02, pz);
    const pot = new THREE.Mesh(potGeo, terracottaMat);
    pot.castShadow = true;
    planter.add(pot);

    const plant = new THREE.Mesh(shrubGeo, shrubMat);
    plant.position.y = 0.56;
    plant.castShadow = true;
    planter.add(plant);
    root.add(planter);
  });

  // 6. InstancedMesh Campus Trees around perimeter (with +-15% scale & color tint variation)
  const treeCount = 26;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.26, 1.9, 8));
  trunkGeo.translate(0, 0.95, 0);
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4232,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const crownGeo = trackGeo(new THREE.IcosahedronGeometry(1.15, 1));
  crownGeo.translate(0, 2.55, 0);
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.0,
    }),
  );

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  trunks.castShadow = true;
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const palette = [0x3c7640, 0x4b8747, 0x2f6838, 0x568d4b];

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2;
    const radius = 15.5 + ((i * 37) % 10) * 1.15;
    // Keep front walkway sector clear
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (tz > 4 && Math.abs(tx) < 5.5) {
      dummy.position.set(tx + (tx >= 0 ? 7 : -7), 0, tz);
    } else {
      dummy.position.set(tx, 0, tz);
    }
    const s = 0.85 + ((i * 13) % 7) * 0.05; // +-15% variation
    dummy.scale.set(s, s * (0.94 + (i % 3) * 0.06), s);
    dummy.rotation.y = (i * 1.7) % (Math.PI * 2);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    tint.setHex(palette[i % palette.length]);
    crowns.setColorAt(i, tint);
  }
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  root.add(trunks, crowns);

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, clickables, dispose };
}
