import { podBoxes } from './pod';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Geometry } from './frame';

export function preview(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 1000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.55;
  controls.maxZoom = 5;
  const scene = new T.Scene(),
    solids = new T.Group();
  const sun = new T.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, -5, 8);
  scene.add(new T.HemisphereLight(0xffffff, 0xd5dceb, 1.65), sun, solids);
  const cube = new T.BoxGeometry();
  const edge = new T.EdgesGeometry(cube);
  const outline = new T.LineBasicMaterial({
    color: 0x20333e,
    transparent: true,
    opacity: 0.65,
  });
  const paints = [
    0x407fa8, 0xc46d46, 0x222930, 0x87a6b6, 0x179e90, 0xd8cfb9,
  ].map((color) => new T.MeshStandardMaterial({ color }));
  const render = () => renderer.render(scene, camera);
  controls.addEventListener('change', render);
  let scale = 6;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.top = scale * Math.max(1, h / w);
    camera.bottom = -camera.top;
    camera.right = (camera.top * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  return (data: Geometry) => {
    solids.clear();
    solids.position.set(0, 0, 0);
    for (const level of data.levels)
      for (const [code, x, y, z, w, d, h] of level.members) {
        const paint = code.includes('-N')
          ? 2
          : code.startsWith('A')
            ? 0
            : code.startsWith('S')
              ? 1
              : code.startsWith('C')
                ? 3
                : 4;
        const mesh = new T.Mesh(cube, paints[paint]);
        mesh.scale.set(w, d, h);
        mesh.position.set(x + w / 2, y + d / 2, level.elevation + z + h / 2);
        mesh.add(new T.LineSegments(edge, outline));
        solids.add(mesh);
      }
    const pod = data.pod;
    if (pod) {
      for (const [index, part] of podBoxes(pod).entries()) {
        const mesh = new T.Mesh(cube, paints[index ? 2 : 5]);
        mesh.scale.set(part.w, part.d, part.h);
        mesh.position.set(
          pod.x + part.x,
          pod.y + part.y,
          pod.z + part.z + part.h / 2,
        );
        mesh.add(new T.LineSegments(edge, outline));
        solids.add(mesh);
      }
    }
    const box = new T.Box3().setFromObject(solids);
    solids.position.copy(box.getCenter(new T.Vector3())).negate();
    scale = box.getSize(new T.Vector3()).length() * 0.53;
    camera.position.set(10, -7, 6);
    camera.position.setLength(scale * 4);
    camera.zoom = 1;
    controls.update();
    resize();
  };
}
