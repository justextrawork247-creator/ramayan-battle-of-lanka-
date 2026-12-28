import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function buildLankaWorld(scene) {
  scene.background = new THREE.Color(0xc88d55);
  scene.fog = new THREE.FogExp2(0xc48b52, 0.014);

  // Golden-hour Lanka sunlight
  const sun = new THREE.DirectionalLight(0xffdfb0, 2.8);
  sun.position.set(26, 32, -18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  scene.add(sun);

  scene.add(new THREE.HemisphereLight(0xffe0b2, 0x3e2715, 1.0));

  // Stone courtyard floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 30, 1.2, 48),
    new THREE.MeshStandardMaterial({ color: 0x7d654a, roughness: 0.78, metalness: 0.1 })
  );
  floor.position.y = -0.6;
  floor.receiveShadow = true;
  scene.add(floor);

  // Flaming braziers flanking the arena
  const brazierPositions = [[-10, 0, -4], [10, 0, -4], [-14, 0, 8], [14, 0, 8]];
  const flames = [];
  for (const [x, y, z] of brazierPositions) {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 0.55, 1.5, 12),
      new THREE.MeshStandardMaterial({ color: 0x4b3826, roughness: 0.5, metalness: 0.65 })
    );
    stand.position.set(x, y + 0.75, z);
    stand.castShadow = true;
    scene.add(stand);

    const flameLight = new THREE.PointLight(0xff7b22, 14, 14);
    flameLight.position.set(x, y + 2.2, z);
    scene.add(flameLight);
    flames.push(flameLight);
  }

  // Attempt to load your sculpted Lanka Palace GLB
  const loader = new GLTFLoader();
  loader.load(
    './assets/models/lanka_palace.glb',
    (gltf) => {
      const palace = gltf.scene;
      palace.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      palace.position.set(0, 0, -24);
      scene.add(palace);
    },
    undefined,
    () => {
      // Lightweight golden-temple silhouette until lanka_palace.glb is added
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xc99c42, metalness: 0.65, roughness: 0.35 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.8 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 12), stoneMat);
      base.position.set(0, 4, -28);
      base.castShadow = true;
      base.receiveShadow = true;
      scene.add(base);

      for (const [tx, th, r] of [[-11, 13, 2.8], [0, 20, 4.2], [11, 13, 2.8]]) {
        const shikhara = new THREE.Mesh(new THREE.ConeGeometry(r, th, 8), goldMat);
        shikhara.position.set(tx, 8 + th / 2, -28);
        shikhara.castShadow = true;
        scene.add(shikhara);
      }
    }
  );

  return { flames };
}
