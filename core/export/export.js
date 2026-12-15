import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { buildObject } from '../viewport/viewport.js';

export function download(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Binary glTF (GLB) in metres (scene is mm).
export function partsToGLB(parts) {
  const scene = new THREE.Scene();
  const g = buildObject(parts, { edges: false });
  g.scale.setScalar(0.001);
  scene.add(g);
  return new Promise((res, rej) => new GLTFExporter().parse(scene, res, rej, { binary: true }));
}
