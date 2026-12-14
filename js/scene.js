// The 3D scene: a chrome padlock in a field of glowing particles.
// It reacts to the check: spins during the attack, then shatters,
// strains, or slams shut depending on the result.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const COLORS = {
  idle: "#7d6bff",
  bad: "#ff2e4d",
  ok: "#ffb020",
  good: "#2ee6c5"
};

export function createScene(canvas, { reduceMotion }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 10);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const glow = new THREE.Color(COLORS.idle);

  // ---------- lights ----------
  scene.add(new THREE.AmbientLight(0xffffff, 0.12));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(3, 5, 6);
  const rimA = new THREE.PointLight(glow, 70, 22, 2);
  rimA.position.set(-3.5, 2.5, -2);
  const rimB = new THREE.PointLight(glow, 45, 22, 2);
  rimB.position.set(3.5, -2, -1.5);
  const front = new THREE.PointLight(glow, 10, 10, 2);
  front.position.set(0, 0, 3);
  scene.add(key, rimA, rimB, front);

  // ---------- the padlock ----------
  const rig = new THREE.Group();   // follows layout + pointer
  const lock = new THREE.Group();  // the padlock itself
  rig.add(lock);
  scene.add(rig);

  // dark gunmetal body, mirror-chrome shackle: contrast reads better on the dark stage
  const metal = new THREE.MeshPhysicalMaterial({ color: 0x6b7182, metalness: 1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 });
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf4f6ff, metalness: 1, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x040408, emissive: glow, emissiveIntensity: 2.4, roughness: 0.4 });

  const W = 2.4, H = 2.0, R = 0.4, D = 0.8;
  const bodyGeo = new THREE.ExtrudeGeometry(roundedRect(W, H, R), {
    depth: D, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.14, bevelSegments: 8, curveSegments: 32
  });
  bodyGeo.center();
  const body = new THREE.Mesh(bodyGeo, metal);

  const keyCircle = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 48), keyMat);
  keyCircle.rotation.x = Math.PI / 2;
  keyCircle.position.set(0, 0.2, 0.53);
  const slotShape = new THREE.Shape();
  slotShape.moveTo(-0.08, 0.12);
  slotShape.lineTo(0.08, 0.12);
  slotShape.lineTo(0.15, -0.45);
  slotShape.lineTo(-0.15, -0.45);
  slotShape.closePath();
  const keySlot = new THREE.Mesh(new THREE.ExtrudeGeometry(slotShape, { depth: 0.06, bevelEnabled: false }), keyMat);
  keySlot.position.set(0, 0.05, 0.5);
  const keyhole = new THREE.Group();
  keyhole.add(keyCircle, keySlot);

  // shackle hinges on its left leg so it can swing open
  const SX = 0.78, SR = 0.16;
  const pivot = new THREE.Group();
  pivot.position.set(-SX, H / 2, 0);
  const shackle = new THREE.Group();
  shackle.position.x = SX;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(SX, SR, 32, 96, Math.PI), chrome);
  arc.position.y = 0.95;
  const legGeo = new THREE.CylinderGeometry(SR, SR, 1.35, 32);
  const legL = new THREE.Mesh(legGeo, chrome);
  legL.position.set(-SX, 0.275, 0);
  const legR = legL.clone();
  legR.position.x = SX;
  shackle.add(arc, legL, legR);
  pivot.add(shackle);

  lock.add(body, keyhole, pivot);
  lock.position.y = -0.85;
  const REST = { y: H / 2 };

  // soft halo behind the lock (cheap bloom)
  const dot = dotTexture();
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: glow, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.set(9, 9, 1);
  halo.position.set(0, 0.1, -1.5);
  rig.add(halo);

  // shockwave ring used when the lock holds
  const ringMat = new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 128), ringMat);
  ring.position.set(0, 0.1, 0);
  rig.add(ring);

  // ---------- particles ----------
  const COUNT = 2200;
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 3 + Math.pow(Math.random(), 0.6) * 11;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
    pos[i * 3 + 2] = r * Math.cos(ph) - 3;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ size: 0.07, map: dot, color: glow, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  // ---------- state ----------
  const fx = { spin: 0, swirl: 0.03, pull: 1, sway: 1 };
  const pointer = { x: 0, y: 0 };
  let fragments = [];
  let broken = false;
  let layout = { x: 0, y: 0, s: 1 };

  window.addEventListener("pointermove", (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  });

  function applyGlow() {
    rimA.color.copy(glow);
    rimB.color.copy(glow);
    front.color.copy(glow);
    keyMat.emissive.copy(glow);
    pMat.color.copy(glow);
    halo.material.color.copy(glow);
    ringMat.color.copy(glow);
  }

  function setColor(hex, duration = 0.8) {
    const c = new THREE.Color(hex);
    return gsap.to(glow, { r: c.r, g: c.g, b: c.b, duration, ease: "power2.out", onUpdate: applyGlow });
  }

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    const rtl = document.documentElement.dir === "rtl";
    if (w >= 900) {
      layout = { x: (rtl ? -1 : 1) * halfW * 0.45, y: 0.15, s: Math.min(0.95, halfW / 5.4) };
    } else {
      layout = { x: 0, y: halfH * 0.5, s: Math.min(0.62, halfW / 3.2) };
    }
  }
  window.addEventListener("resize", resize);
  resize();

  // ---------- animations ----------
  function attack(duration) {
    if (broken) return Promise.resolve();
    const tl = gsap.timeline();
    tl.to(fx, { spin: `+=${Math.PI * 6}`, duration, ease: "power2.inOut" }, 0)
      .to(fx, { swirl: 0.9, pull: 0.42, sway: 0, duration: duration * 0.4, ease: "power2.in" }, 0)
      .to(fx, { swirl: 0.03, pull: 1, duration: 0.9, ease: "power2.out" }, duration * 0.85)
      .to(keyMat, { emissiveIntensity: 5, duration: 0.08, repeat: Math.floor(duration / 0.08), yoyo: true }, 0)
      .to(pivot.position, { y: REST.y + 0.08, duration: 0.05, repeat: Math.floor(duration / 0.05), yoyo: true, ease: "none" }, 0)
      .set(pivot.position, { y: REST.y })
      .set(keyMat, { emissiveIntensity: 2.4 });
    return tl.then();
  }

  function shake(strength = 0.18) {
    gsap.fromTo(camera.position, { x: 0, y: 0 }, {
      x: () => (Math.random() - 0.5) * strength,
      y: () => (Math.random() - 0.5) * strength,
      duration: 0.04, repeat: 9, yoyo: true, ease: "none",
      onComplete: () => camera.position.set(0, 0, camera.position.z)
    });
  }

  function shatter() {
    broken = true;
    setColor(COLORS.bad, 0.15);
    gsap.fromTo(front, { intensity: 140 }, { intensity: 10, duration: 1.2, ease: "power3.out" });
    shake(0.3);

    const geos = [new THREE.IcosahedronGeometry(1, 0), new THREE.TetrahedronGeometry(1, 0), new THREE.BoxGeometry(1, 1, 1)];
    for (let i = 0; i < 80; i++) {
      const m = new THREE.Mesh(geos[i % 3], i % 7 === 0 ? keyMat : metal);
      const o = new THREE.Vector3((Math.random() - 0.5) * W, (Math.random() - 0.5) * H, (Math.random() - 0.5) * D);
      m.position.copy(o);
      m.userData.origin = o.clone();
      m.userData.spin = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.4);
      m.scale.setScalar(0.06 + Math.random() * 0.14);
      lock.add(m);
      fragments.push(m);
      const dir = o.clone().normalize();
      // a debris cloud that stays around the lock, not over the text
      const dist = 0.5 + Math.random() * 1.0;
      gsap.to(m.position, {
        x: o.x + dir.x * dist + (Math.random() - 0.5) * 0.8,
        y: o.y + dir.y * dist + (Math.random() - 0.5) * 0.8,
        z: o.z + (Math.random() - 0.3) * 1.6,
        duration: 1.8, ease: "expo.out"
      });
      gsap.to(m.rotation, { x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12, duration: 2.2, ease: "power3.out" });
    }
    body.visible = false;
    keyhole.visible = false;
    gsap.to(pivot.position, { y: REST.y + 0.9, x: -SX - 0.2, duration: 1.6, ease: "expo.out" });
    gsap.to(pivot.rotation, { z: 0.55, y: -1.1, x: 0.15, duration: 1.8, ease: "power3.out" });
  }

  function strain() {
    setColor(COLORS.ok, 0.4);
    shake(0.08);
    const tl = gsap.timeline();
    tl.to(pivot.position, { y: REST.y + 0.42, duration: 0.35, ease: "power2.out" })
      .to(pivot.rotation, { y: -0.35, duration: 0.3, ease: "power2.out" }, 0.1)
      .to(pivot.rotation, { y: 0, duration: 0.6, ease: "elastic.out(1, 0.4)" }, 0.7)
      .to(pivot.position, { y: REST.y, duration: 0.7, ease: "bounce.out" }, 0.7);
  }

  function seal() {
    setColor(COLORS.good, 0.5);
    const tl = gsap.timeline();
    tl.to(pivot.position, { y: REST.y + 0.35, duration: 0.25, ease: "power2.out" })
      .to(pivot.position, { y: REST.y - 0.06, duration: 0.18, ease: "power4.in" })
      .add(() => shake(0.12))
      .to(pivot.position, { y: REST.y, duration: 0.3, ease: "power2.out" })
      .fromTo(ring.scale, { x: 1.2, y: 1.2, z: 1.2 }, { x: 8, y: 8, z: 8, duration: 1.4, ease: "expo.out" }, 0.43)
      .fromTo(ringMat, { opacity: 1 }, { opacity: 0, duration: 1.4, ease: "power2.out" }, 0.43)
      .fromTo(front, { intensity: 90 }, { intensity: 10, duration: 1.2, ease: "power3.out" }, 0.43);
  }

  function reset() {
    setColor(COLORS.idle, 0.6);
    if (!broken) return Promise.resolve();
    const tl = gsap.timeline();
    fragments.forEach((m) => {
      tl.to(m.position, { x: m.userData.origin.x, y: m.userData.origin.y, z: m.userData.origin.z, duration: 0.7, ease: "power3.inOut" }, 0);
      tl.to(m.rotation, { x: 0, y: 0, z: 0, duration: 0.7, ease: "power3.inOut" }, 0);
    });
    tl.to(pivot.position, { x: -SX, y: REST.y, duration: 0.7, ease: "power3.inOut" }, 0)
      .to(pivot.rotation, { x: 0, y: 0, z: 0, duration: 0.7, ease: "power3.inOut" }, 0)
      .add(() => {
        fragments.forEach((m) => lock.remove(m));
        fragments = [];
        body.visible = true;
        keyhole.visible = true;
        broken = false;
      });
    return tl.then();
  }

  // where to put HTML overlays: just under the lock, in screen pixels
  const tmp = new THREE.Vector3();
  function anchor() {
    tmp.set(0, -2.15, 0);
    rig.localToWorld(tmp);
    tmp.project(camera);
    return { x: (tmp.x + 1) / 2 * window.innerWidth, y: (1 - tmp.y) / 2 * window.innerHeight };
  }

  // ---------- loop ----------
  const clock = new THREE.Clock();
  let still = reduceMotion;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    rig.position.x += (layout.x - rig.position.x) * 0.08;
    rig.position.y += (layout.y - rig.position.y) * 0.08;
    const s = rig.scale.x + (layout.s - rig.scale.x) * 0.08;
    rig.scale.setScalar(s);

    const px = still ? 0 : pointer.x, py = still ? 0 : pointer.y;
    rig.rotation.y += (px * 0.45 - rig.rotation.y) * 0.05;
    rig.rotation.x += (py * 0.25 - rig.rotation.x) * 0.05;

    const sway = still ? 0 : Math.sin(t * 0.5) * 0.35 * fx.sway;
    lock.rotation.y = sway + fx.spin;
    lock.position.y = -0.85 + (still ? 0 : Math.sin(t * 1.1) * 0.08);
    halo.material.opacity = 0.38 + (still ? 0 : Math.sin(t * 1.7) * 0.06);

    if (!still) points.rotation.y += fx.swirl * dt;
    points.scale.setScalar(fx.pull);

    fragments.forEach((m) => {
      if (!gsap.isTweening(m.rotation)) {
        m.rotation.x += m.userData.spin.x * dt;
        m.rotation.y += m.userData.spin.y * dt;
      }
    });

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return { attack, shatter, strain, seal, reset, anchor, setColor, resize };
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
