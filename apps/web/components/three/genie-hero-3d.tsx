'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { HERO_FEAST_IMAGE } from '@/lib/art';

function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Interactive 3D Sculptural Brass Genie Vessel rendered live in Three.js.
 * Gracefully falls back to the studio-rendered Blender hero image if WebGL
 * is unavailable or if the user prefers reduced motion.
 */
export function GenieHero3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!supportsWebGL()) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.6, 6.2);
    camera.lookAt(0, 0.1, 0);

    // Warm studio 3-point lighting matching our Blender Tandoor & Brass palette
    const ambient = new THREE.AmbientLight(0xf6dfba, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe2ba, 2.8);
    keyLight.position.set(-3.2, 4.2, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff6b24, 9.5, 12);
    rimLight.position.set(2.4, 1.8, -1.8);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0xd99b43, 4.2, 10);
    fillLight.position.set(-2.4, -1.5, 2.2);
    scene.add(fillLight);

    const group = new THREE.Group();
    group.position.x = -0.18;
    scene.add(group);

    // Sculpted lathed brushed-brass Genie vessel
    const vesselProfile = [
      new THREE.Vector2(0.0, -0.95),
      new THREE.Vector2(0.54, -0.95),
      new THREE.Vector2(0.58, -0.88),
      new THREE.Vector2(0.28, -0.76),
      new THREE.Vector2(0.24, -0.6),
      new THREE.Vector2(0.76, -0.32),
      new THREE.Vector2(0.96, -0.02),
      new THREE.Vector2(0.84, 0.28),
      new THREE.Vector2(0.46, 0.48),
      new THREE.Vector2(0.54, 0.58),
      new THREE.Vector2(0.36, 0.66),
      new THREE.Vector2(0.22, 0.84),
      new THREE.Vector2(0.07, 1.02),
      new THREE.Vector2(0.0, 1.09),
    ];

    const brassMat = new THREE.MeshStandardMaterial({
      color: 0xd9a14a,
      metalness: 0.88,
      roughness: 0.24,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc95e30,
      metalness: 0.85,
      roughness: 0.28,
    });

    const vesselGeo = new THREE.LatheGeometry(vesselProfile, 64);
    const vessel = new THREE.Mesh(vesselGeo, brassMat);
    vessel.scale.set(1.12, 1.0, 0.94);
    group.add(vessel);

    // Graceful curved spout
    const spoutCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.78, -0.04, 0),
      new THREE.Vector3(1.25, 0.14, 0),
      new THREE.Vector3(1.62, 0.54, 0),
    ]);
    const spoutGeo = new THREE.TubeGeometry(spoutCurve, 32, 0.085, 16, false);
    const spout = new THREE.Mesh(spoutGeo, brassMat);
    group.add(spout);

    // Swept handle
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.7, 0.24, 0),
      new THREE.Vector3(-1.26, 0.4, 0),
      new THREE.Vector3(-1.24, -0.22, 0),
      new THREE.Vector3(-0.68, -0.24, 0),
    ]);
    const handleGeo = new THREE.TubeGeometry(handleCurve, 32, 0.052, 14, false);
    const handle = new THREE.Mesh(handleGeo, brassMat);
    group.add(handle);

    // Floating saffron ember core above the spout
    const emberGeo = new THREE.IcosahedronGeometry(0.16, 2);
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff8c2b,
      emissive: 0xff550d,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const ember = new THREE.Mesh(emberGeo, emberMat);
    ember.position.set(1.66, 0.9, 0);
    group.add(ember);

    const emberLight = new THREE.PointLight(0xff7722, 4.5, 4);
    emberLight.position.copy(ember.position);
    group.add(emberLight);

    // Counter-rotating celestial filigree brass rings
    const outerRingGeo = new THREE.TorusGeometry(1.76, 0.018, 16, 120);
    const outerRing = new THREE.Mesh(outerRingGeo, brassMat);
    outerRing.rotation.set(Math.PI * 0.36, -0.24, 0.18);
    group.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.013, 16, 100);
    const innerRing = new THREE.Mesh(innerRingGeo, copperMat);
    innerRing.rotation.set(Math.PI * 0.62, 0.35, -0.2);
    group.add(innerRing);

    // Orbiting spice satellites (cardamom emerald, saffron gold, Kashmiri crimson)
    const satDefs = [
      { color: 0xe8a832, radius: 0.075, orbit: 1.76, speed: 0.6, phase: 0.2 },
      { color: 0xd1381b, radius: 0.065, orbit: 1.42, speed: -0.85, phase: 2.3 },
      { color: 0x3b9a57, radius: 0.058, orbit: 1.76, speed: 0.45, phase: 4.1 },
    ];
    const satellites = satDefs.map((def) => {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(def.radius, 1),
        new THREE.MeshStandardMaterial({
          color: def.color,
          emissive: def.color,
          emissiveIntensity: 0.45,
          metalness: 0.4,
          roughness: 0.25,
        }),
      );
      group.add(mesh);
      return { mesh, ...def };
    });

    // Warm drifting spice-gold motes
    const moteCount = 68;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const r = 1.3 + ((i * 37) % 100) / 55;
      const theta = i * 2.39996;
      const y = (((i * 53) % 100) / 100 - 0.5) * 2.4;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xf4c271,
      size: 0.036,
      transparent: true,
      opacity: 0.72,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);

    let targetX = 0;
    let targetY = 0;
    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.5;
      targetY = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.35;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const observer = new ResizeObserver(onResize);
    observer.observe(container);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const t = clock.getElapsedTime();
      const scrollFactor = Math.min(window.scrollY / 650, 1.5);

      if (!reducedMotion) {
        group.rotation.y +=
          (targetX * 0.9 + t * 0.22 + scrollFactor * 0.9 - group.rotation.y) * 0.06;
        group.rotation.x += (targetY * 0.55 - group.rotation.x) * 0.06;
        group.position.y = Math.sin(t * 1.15) * 0.08;

        outerRing.rotation.z = 0.18 + t * 0.18;
        innerRing.rotation.z = -0.2 - t * 0.25;
        ember.position.y = 0.9 + Math.sin(t * 2.4) * 0.07;
        ember.rotation.y = t * 1.1;
        emberLight.position.copy(ember.position);
        motes.rotation.y = -t * 0.06;

        for (const sat of satellites) {
          const angle = sat.phase + t * sat.speed;
          sat.mesh.position.set(
            Math.cos(angle) * sat.orbit,
            Math.sin(angle * 0.7) * 0.52,
            Math.sin(angle) * sat.orbit * 0.65,
          );
          sat.mesh.rotation.x = t * 0.9;
          sat.mesh.rotation.y = t * 1.2;
        }
      }

      renderer.render(scene, camera);
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      observer.disconnect();
      vesselGeo.dispose();
      spoutGeo.dispose();
      handleGeo.dispose();
      emberGeo.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      moteGeo.dispose();
      brassMat.dispose();
      copperMat.dispose();
      emberMat.dispose();
      moteMat.dispose();
      for (const sat of satellites) {
        sat.mesh.geometry.dispose();
        (sat.mesh.material as THREE.Material).dispose();
      }
      renderer.dispose();
    };
  }, []);

  if (fallback) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-3xl border border-brass-bright/20 bg-obsidian-soft">
        <Image
          src={HERO_FEAST_IMAGE}
          alt="Hammered brass Genie vessel surrounded by Indian biryani, butter chicken and spices"
          fill
          unoptimized
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className="h-full w-full"
        role="img"
        aria-label="Interactive 3D brass Genie lamp sculpture with orbiting spice rings"
      />
    </div>
  );
}
