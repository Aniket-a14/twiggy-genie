'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type GenieState = 'idle' | 'thinking' | 'tool' | 'confirm';

/**
 * Compact WebGL Genie Presence Orb that breathes and shifts speed/hue
 * with Genie's live reasoning state, with an accessible SVG brass emblem fallback.
 */
export function GenieOrb3D({ state = 'idle', size = 48 }: { state?: GenieState; size?: number }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GenieState>(state);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size);
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 20);
    camera.position.set(0, 0, 3.2);

    scene.add(new THREE.AmbientLight(0xffe7c2, 0.8));
    const key = new THREE.PointLight(0xff8c38, 8, 10);
    key.position.set(2, 2, 3);
    scene.add(key);

    const coreGeo = new THREE.IcosahedronGeometry(0.62, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xe3a84f,
      emissive: 0xc84316,
      emissiveIntensity: 0.75,
      metalness: 0.78,
      roughness: 0.22,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    const ringGeo = new THREE.TorusGeometry(0.98, 0.045, 12, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe8bc6b,
      metalness: 0.9,
      roughness: 0.2,
    });
    const ringA = new THREE.Mesh(ringGeo, ringMat);
    const ringB = new THREE.Mesh(ringGeo, ringMat);
    ringA.rotation.x = Math.PI * 0.35;
    ringB.rotation.y = Math.PI * 0.4;
    scene.add(ringA, ringB);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      const mode = stateRef.current;
      const speed = mode === 'thinking' || mode === 'tool' ? 2.4 : mode === 'confirm' ? 1.15 : 0.65;

      core.rotation.y = t * speed;
      core.rotation.x = t * speed * 0.6;
      const pulse =
        1 + Math.sin(t * (mode === 'idle' ? 2.2 : 5.2)) * (mode === 'idle' ? 0.04 : 0.09);
      core.scale.setScalar(pulse);

      ringA.rotation.z = t * speed * 0.9;
      ringB.rotation.x = t * speed * 0.7;

      const targetEmissive = mode === 'tool' ? 0x1e8a4c : mode === 'confirm' ? 0xe0a528 : 0xc84316;
      coreMat.emissive.lerp(new THREE.Color(targetEmissive), 0.08);
      coreMat.emissiveIntensity = mode === 'idle' ? 0.55 : 1.35;

      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(raf);
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [size]);

  if (fallback) {
    const ringColor =
      state === 'tool'
        ? 'border-veg/60 bg-veg/10 text-veg'
        : state === 'confirm'
          ? 'border-brass bg-brass-soft text-brass'
          : 'border-brand/40 bg-brand-tint text-brand';
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 ${ringColor}`}
        aria-hidden
      >
        <svg viewBox="0 0 28 28" className="size-[62%]" fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="9"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
          <path
            d="M14 6L16.5 11.5L22 14L16.5 16.5L14 22L11.5 16.5L6 14L11.5 11.5L14 6Z"
            fill="currentColor"
          />
        </svg>
      </span>
    );
  }

  return (
    <div
      ref={hostRef}
      style={{ width: size, height: size }}
      className="shrink-0 overflow-hidden rounded-full"
      aria-hidden
    />
  );
}
