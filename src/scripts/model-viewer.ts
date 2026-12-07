import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

class Viewer {
  el: HTMLElement;
  canvasHost: HTMLElement;
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 10000);
  controls!: OrbitControls;
  model?: THREE.Object3D;
  edges: THREE.LineSegments[] = [];
  needsRender = true;
  home = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  wire = false;
  ro?: ResizeObserver;

  constructor(el: HTMLElement) {
    this.el = el;
    this.canvasHost = el.querySelector('.mv-canvas')!;
  }

  async start() {
    const src = this.el.dataset.src!;
    this.el.dataset.state = 'loading';
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      this.fail('3D preview needs WebGL, which is unavailable in this browser.');
      return;
    }
    const r = this.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.95;
    this.canvasHost.appendChild(r.domElement);
    r.domElement.setAttribute('aria-hidden', 'true');

    const pmrem = new THREE.PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.75;
    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(1, 2, 1.5);
    this.scene.add(key, new THREE.HemisphereLight(0xffffff, 0x8d8370, 0.35));

    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = !reduceMotion;
    this.controls.dampingFactor = 0.08;
    this.controls.addEventListener('change', () => (this.needsRender = true));

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvasHost);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const progress = this.el.querySelector<HTMLElement>('.mv-progress');
    try {
      const gltf = await loader.loadAsync(src, (e) => {
        if (progress && e.total) progress.style.setProperty('--p', String(e.loaded / e.total));
      });
      this.model = gltf.scene;
      this.scene.add(this.model);
      this.buildEdges();
      this.fit();
      this.el.dataset.state = 'ready';
      this.loop();
    } catch (err) {
      console.error(err);
      this.fail('Could not load this model.');
    }
  }

  fail(msg: string) {
    this.el.dataset.state = 'error';
    const e = this.el.querySelector('.mv-error');
    if (e) e.textContent = msg;
  }

  buildEdges() {
    if (!this.model) return;
    let tris = 0;
    this.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    });
    if (tris > 400_000) {
      this.el.querySelector<HTMLButtonElement>('[data-act="edges"]')?.setAttribute('disabled', '');
      return;
    }
    const dark = this.el.classList.contains('dark');
    const mat = new THREE.LineBasicMaterial({ color: dark ? 0x0a0a0a : 0x1c1b19, transparent: true, opacity: dark ? 0.5 : 0.35 });
    this.model.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const seg = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), mat);
      seg.raycast = () => {};
      m.add(seg);
      this.edges.push(seg);
    });
  }

  fit() {
    if (!this.model) return;
    const box = new THREE.Box3().setFromObject(this.model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const radius = size.length() / 2 || 1;
    const fov = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = (radius / Math.sin(fov / 2)) * 1.05;
    const dir = new THREE.Vector3(1, 0.85, 1.25).normalize();
    this.camera.near = dist / 100;
    this.camera.far = dist * 100;
    this.camera.position.copy(center).addScaledVector(dir, dist);
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(center);
    this.controls.minDistance = radius * 0.2;
    this.controls.maxDistance = dist * 6;
    this.controls.update();
    this.home.pos.copy(this.camera.position);
    this.home.target.copy(center);
    this.needsRender = true;
  }

  reset() {
    this.camera.position.copy(this.home.pos);
    this.controls.target.copy(this.home.target);
    this.controls.update();
    this.needsRender = true;
  }

  resize() {
    const w = this.canvasHost.clientWidth, h = this.canvasHost.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  loop = () => {
    requestAnimationFrame(this.loop);
    if (this.controls.enableDamping) this.controls.update();
    if (this.needsRender) {
      this.needsRender = false;
      this.renderer.render(this.scene, this.camera);
    }
  };

  setWire(on: boolean) {
    this.wire = on;
    this.model?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) (mat as THREE.MeshStandardMaterial).wireframe = on;
    });
    this.needsRender = true;
  }
  setEdges(on: boolean) {
    for (const e of this.edges) e.visible = on;
    this.needsRender = true;
  }
}

function wire(el: HTMLElement) {
  const v = new Viewer(el);
  let started = false;
  const go = () => {
    if (started) return;
    started = true;
    v.start();
  };
  // Load when scrolled near (or when a hidden tab becomes visible and is resized).
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        go();
      }
    },
    { rootMargin: '200px' },
  );
  io.observe(el);

  el.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) =>
    b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'reset') v.reset();
      else if (act === 'wire' || act === 'edges') {
        const on = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(on));
        if (act === 'wire') v.setWire(on);
        else v.setEdges(on);
      } else if (act === 'full') {
        if (document.fullscreenElement) document.exitFullscreen();
        else el.requestFullscreen?.();
      }
    }),
  );
  el.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') v.reset();
  });
  document.addEventListener('fullscreenchange', () => v.renderer && v.resize());
}

document.querySelectorAll<HTMLElement>('[data-model-viewer]').forEach(wire);
