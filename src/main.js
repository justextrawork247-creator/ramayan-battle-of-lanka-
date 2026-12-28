import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ROSTER } from './characters.js';
import { CharacterPhysics } from './physics.js';
import { AnimeCombat } from './combat.js';
import { buildLankaWorld } from './world.js';

const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 220);
const world = buildLankaWorld(scene);

const physics = new CharacterPhysics();
const combat = new AnimeCombat((txt) => {
  document.getElementById('comboBadge').textContent = txt;
});

const loader = new GLTFLoader();
let activeId = 'shree_ram_ji';
let playerObj = new THREE.Group();
let mixer = null;
let actions = {};
scene.add(playerObj);

function createFallbackHero(spec) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.9, 8, 16),
    new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.45 })
  );
  body.position.y = 0.85;
  body.castShadow = true;
  const armor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.28, 0.55, 16),
    new THREE.MeshStandardMaterial({ color: spec.armorColor, metalness: 0.72, roughness: 0.3 })
  );
  armor.position.y = 1.15;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 16),
    new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.4 })
  );
  head.position.y = 1.62;
  g.add(body, armor, head);
  return g;
}

function loadCharacter(id) {
  activeId = id;
  const spec = ROSTER[id];
  const lobbyEl = document.getElementById('lobby');
const hudEl = document.getElementById('hud');
const controlsEl = document.getElementById('controls');

document.querySelectorAll('.warrior-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.warrior-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    loadCharacter(btn.dataset.hero);
  });
});

document.getElementById('playBtn').addEventListener('click', () => {
  lobbyEl.style.display = 'none';
  hudEl.style.display = 'flex';
  controlsEl.style.display = 'flex';
});

document.getElementById('lobbyBtn').addEventListener('click', () => {
  lobbyEl.style.display = 'flex';
  hudEl.style.display = 'none';
  controlsEl.style.display = 'none';
});
  scene.remove(playerObj);
  mixer = null;
  actions = {};

  loader.load(
    spec.modelPath,
    (gltf) => {
      playerObj = gltf.scene;
      playerObj.traverse((c) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } });
      scene.add(playerObj);
      if (gltf.animations.length) {
        mixer = new THREE.AnimationMixer(playerObj);
        gltf.animations.forEach((clip) => { actions[clip.name.toLowerCase()] = mixer.clipAction(clip); });
        actions.idle?.play();
      }
    },
    undefined,
    () => {
      playerObj = createFallbackHero(spec);
      scene.add(playerObj);
    }
  );
}

loadCharacter(activeId);
document.getElementById('charSelect').addEventListener('change', (e) => loadCharacter(e.target.value));

// Input state
const keys = {};
let joy = { x: 0, y: 0 };
let camYaw = 0;

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') physics.jump();
  if (e.code === 'KeyC') physics.toggleStance('SIT');
  if (e.code === 'KeyZ') physics.toggleStance('PRONE');
  if (e.code === 'KeyF') combat.trigger('attack');
  if (e.code === 'KeyQ') combat.trigger('heavy');
  if (e.code === 'ShiftLeft') physics.dash(-Math.sin(camYaw), -Math.cos(camYaw));
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.querySelectorAll('[data-act]').forEach((btn) => {
  btn.addEventListener('pointerdown', () => {
    const a = btn.dataset.act;
    if (a === 'attack' || a === 'heavy') combat.trigger(a);
    if (a === 'jump') physics.jump();
    if (a === 'crouch') physics.toggleStance('SIT');
    if (a === 'prone') physics.toggleStance('PRONE');
    if (a === 'dash') physics.dash(-Math.sin(camYaw), -Math.cos(camYaw));
  });
});

// Touch joystick
const joyEl = document.getElementById('joystick');
const knobEl = document.getElementById('knob');
let joyActive = false;
joyEl.addEventListener('pointerdown', () => { joyActive = true; });
window.addEventListener('pointerup', () => {
  joyActive = false;
  joy = { x: 0, y: 0 };
  knobEl.style.transform = 'translate(0px, 0px)';
});
window.addEventListener('pointermove', (e) => {
  if (!joyActive) return;
  const r = joyEl.getBoundingClientRect();
  const dx = Math.max(-34, Math.min(34, e.clientX - (r.left + r.width / 2)));
  const dy = Math.max(-34, Math.min(34, e.clientY - (r.top + r.height / 2)));
  knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  joy.x = dx / 34;
  joy.y = dy / 34;
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  const hitPaused = combat.update(dt);
  if (mixer && !hitPaused) mixer.update(dt);

  const inX = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0) + joy.x;
  const inZ = (keys['KeyS'] ? 1 : 0) - (keys['KeyW'] ? 1 : 0) + joy.y;
  const mag = Math.hypot(inX, inZ);
  const nx = mag > 0 ? inX / Math.max(1, mag) : 0;
  const nz = mag > 0 ? inZ / Math.max(1, mag) : 0;

  if (!hitPaused) {
    physics.update(dt, nx, nz, ROSTER[activeId].speed, !!keys['ShiftRight']);
  }

  playerObj.position.set(physics.position.x, physics.position.y, physics.position.z);
  const stanceScaleY = physics.stance === 'PRONE' ? 0.42 : physics.stance === 'SIT' ? 0.72 : 1.0;
  playerObj.scale.y += (stanceScaleY - playerObj.scale.y) * Math.min(1, 10 * dt);

  if (mag > 0.1) {
    const targetYaw = Math.atan2(nx, nz);
    playerObj.rotation.y += (targetYaw - playerObj.rotation.y) * Math.min(1, 10 * dt);
  }
  document.getElementById('stanceBadge').textContent = physics.stance;

  // Dynamic third-person follow camera with hit-shake
  const sx = (Math.random() - 0.5) * combat.shake;
  const sy = (Math.random() - 0.5) * combat.shake;
  const camTarget = new THREE.Vector3(physics.position.x + sx, physics.position.y + 3.1 + sy, physics.position.z + 6.4);
  camera.position.lerp(camTarget, Math.min(1, 8 * dt));
  camera.lookAt(physics.position.x, physics.position.y + 1.5, physics.position.z);

  world.flames.forEach((f, i) => { f.intensity = 12 + Math.sin(t * 9 + i) * 3; });
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
