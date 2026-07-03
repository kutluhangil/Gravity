/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import { EffectComposer, Bloom, ChromaticAberration, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { useGameStore, PaletteType, BackgroundStyleType } from '../store/useGameStore';
import { Particles } from './Particles';
import { ForceFields } from './ForceFields';
import { OtherPlayers, LocalCursor } from './OtherPlayers';

function SceneInteraction({ mousePosRef, burstRef, burstRefNebula }: { mousePosRef: React.MutableRefObject<THREE.Vector3 | null>, burstRef: React.MutableRefObject<boolean>, burstRefNebula?: React.MutableRefObject<boolean> }) {
  const sendCursor = useGameStore((state) => state.sendCursor);
  const addForce = useGameStore((state) => state.addForce);
  const { camera, gl } = useThree();

  useEffect(() => {
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const updateMousePos = (clientX: number, clientY: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const target = new THREE.Vector3();
      raycaster.ray.intersectPlane(plane, target);
      mousePosRef.current = target;
      return target;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Handled by touch handlers
      const pos = updateMousePos(e.clientX, e.clientY);
      sendCursor({ x: pos.x, y: pos.y, z: pos.z });
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Handled by touch handlers
      window.focus(); // Ensure window has focus for keyboard events
      // Only trigger on left click
      if (e.button === 0) {
        const pos = updateMousePos(e.clientX, e.clientY);
        addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor');
        burstRef.current = true;
        if (burstRefNebula) burstRefNebula.current = true;
      }
    };

    let lastTap = 0;
    let lastMultiTouchBlast = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
      window.focus();

      const now = Date.now();
      if (e.touches.length >= 2) {
        // Multi-touch pinch/tap: repulsor shockwave blast
        if (now - lastMultiTouchBlast > 400) {
          const touch1 = e.touches[0];
          const touch2 = e.touches[1];
          const midX = (touch1.clientX + touch2.clientX) / 2;
          const midY = (touch1.clientY + touch2.clientY) / 2;
          const pos = updateMousePos(midX, midY);
          
          addForce({ x: pos.x, y: pos.y, z: pos.z }, 'repulsor');
          burstRef.current = true;
          if (burstRefNebula) burstRefNebula.current = true;
          lastMultiTouchBlast = now;
        }
      } else if (e.touches.length === 1) {
        const touch = e.touches[0];
        
        // Double-tap: trigger repulsor blast
        if (now - lastTap < 300) {
          const pos = updateMousePos(touch.clientX, touch.clientY);
          addForce({ x: pos.x, y: pos.y, z: pos.z }, 'repulsor');
          burstRef.current = true;
          if (burstRefNebula) burstRefNebula.current = true;
        } else {
          // Single-tap: trigger attractor pull
          const pos = updateMousePos(touch.clientX, touch.clientY);
          addForce({ x: pos.x, y: pos.y, z: pos.z }, 'attractor');
          burstRef.current = true;
          if (burstRefNebula) burstRefNebula.current = true;
        }
        lastTap = now;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        const pos = updateMousePos(touch.clientX, touch.clientY);
        sendCursor({ x: pos.x, y: pos.y, z: pos.z });
      } else if (e.touches.length >= 2) {
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const midX = (touch1.clientX + touch2.clientX) / 2;
        const midY = (touch1.clientY + touch2.clientY) / 2;
        const pos = updateMousePos(midX, midY);
        sendCursor({ x: pos.x, y: pos.y, z: pos.z });
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (mousePosRef.current) {
          addForce({ x: mousePosRef.current.x, y: mousePosRef.current.y, z: mousePosRef.current.z }, 'repulsor');
          burstRef.current = true;
          if (burstRefNebula) burstRefNebula.current = true;
        }
      }
    };

    const handleContextMenu = (e: Event) => e.preventDefault();

    // Attach to window to catch everything, even if scaled or outside canvas
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [camera, gl, addForce, sendCursor, mousePosRef]);

  return null;
}

function RotatingStars() {
  const groupRef = useRef<THREE.Group>(null);
  
  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.02;
      groupRef.current.rotation.x += delta * 0.01;
    }
  });

  return (
    <group ref={groupRef}>
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
    </group>
  );
}

function GradientBackground({ palette, ghostTrail }: { palette: PaletteType; ghostTrail: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useRef({
    uTime: { value: 0 },
    uColor1: { value: new THREE.Color('#050510') },
    uColor2: { value: new THREE.Color('#1a0b2e') },
    uAlpha: { value: 1.0 },
  }).current;

  useEffect(() => {
    let c1 = '#050510';
    let c2 = '#1a0b2e';
    if (palette === 'fire') {
      c1 = '#1a0500';
      c2 = '#330a00';
    } else if (palette === 'ocean') {
      c1 = '#00051a';
      c2 = '#001a33';
    } else if (palette === 'neon') {
      c1 = '#10001a';
      c2 = '#2e0033';
    }
    uniforms.uColor1.value.set(c1);
    uniforms.uColor2.value.set(c2);
  }, [palette, uniforms]);

  useEffect(() => {
    uniforms.uAlpha.value = ghostTrail ? 0.02 : 1.0;
  }, [ghostTrail, uniforms]);

  useFrame((state, delta) => {
    uniforms.uTime.value += delta * 0.2;
  });

  return (
    <mesh position={[0, 0, -50]} scale={[200, 200, 1]}>
      <planeGeometry args={[1, 1, 32, 32]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          uniform float uTime;
          
          void main() {
            vUv = uv;
            vec3 pos = position;
            pos.z += sin(pos.x * 10.0 + uTime) * 0.05;
            pos.z += cos(pos.y * 8.0 + uTime * 0.8) * 0.05;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          uniform float uAlpha;
          
          float noise(vec2 p) {
            return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
          }
          
          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float pattern = sin(p.x * 2.0 + uTime) * cos(p.y * 2.5 - uTime * 0.7);
            pattern += sin(p.x * 3.5 - uTime * 1.1) * 0.5;
            
            pattern = pattern * 0.5 + 0.5;
            
            vec3 finalColor = mix(uColor1, uColor2, pattern);
            finalColor += (noise(vUv * 100.0) - 0.5) * 0.03;
            
            gl_FragColor = vec4(finalColor, uAlpha);
          }
        `}
      />
    </mesh>
  );
}

function StarfieldBackground({ palette, ghostTrail }: { palette: PaletteType; ghostTrail: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useRef({
    uTime: { value: 0 },
    uColorBase: { value: new THREE.Color('#050510') },
    uAlpha: { value: 1.0 },
  }).current;

  useEffect(() => {
    let c = '#050510';
    if (palette === 'fire') c = '#1a0500';
    else if (palette === 'ocean') c = '#00051a';
    else if (palette === 'neon') c = '#10001a';
    uniforms.uColorBase.value.set(c);
  }, [palette, uniforms]);

  useEffect(() => {
    uniforms.uAlpha.value = ghostTrail ? 0.02 : 1.0;
  }, [ghostTrail, uniforms]);

  useFrame((state, delta) => {
    uniforms.uTime.value += delta * 0.1;
  });

  return (
    <mesh position={[0, 0, -50]} scale={[200, 200, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColorBase;
          uniform float uAlpha;
          
          float rand(vec2 st) {
              return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
          }
          
          void main() {
            vec2 pos = vUv * 100.0;
            vec2 ipos = floor(pos);
            vec2 fpos = fract(pos);
            
            vec3 finalColor = uColorBase;
            
            float r = rand(ipos);
            if (r > 0.98) {
              float d = distance(fpos, vec2(0.5));
              float brightness = (1.0 - d * 2.0) * (sin(uTime * 5.0 + r * 100.0) * 0.5 + 0.5);
              finalColor += vec3(brightness);
            }
            
            // Add a slow moving galaxy band
            float galaxy = sin(vUv.x * 3.0 + uTime) * cos(vUv.y * 2.0 - uTime * 0.5);
            galaxy = smoothstep(0.5, 1.0, galaxy * 0.5 + 0.5);
            finalColor += uColorBase * galaxy * 2.0;

            gl_FragColor = vec4(finalColor, uAlpha);
          }
        `}
      />
    </mesh>
  );
}

function FluidBackground({ palette, ghostTrail }: { palette: PaletteType; ghostTrail: boolean }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useRef({
    uTime: { value: 0 },
    uColor1: { value: new THREE.Color('#050510') },
    uColor2: { value: new THREE.Color('#1a0b2e') },
    uColor3: { value: new THREE.Color('#2a1b4e') },
    uAlpha: { value: 1.0 },
  }).current;

  useEffect(() => {
    let c1 = '#050510', c2 = '#1a0b2e', c3 = '#2a1b4e';
    if (palette === 'fire') {
      c1 = '#1a0500'; c2 = '#330a00'; c3 = '#4d1a00';
    } else if (palette === 'ocean') {
      c1 = '#00051a'; c2 = '#001a33'; c3 = '#003366';
    } else if (palette === 'neon') {
      c1 = '#10001a'; c2 = '#2e0033'; c3 = '#4d0066';
    }
    uniforms.uColor1.value.set(c1);
    uniforms.uColor2.value.set(c2);
    uniforms.uColor3.value.set(c3);
  }, [palette, uniforms]);

  useEffect(() => {
    uniforms.uAlpha.value = ghostTrail ? 0.02 : 1.0;
  }, [ghostTrail, uniforms]);

  useFrame((state, delta) => {
    uniforms.uTime.value += delta * 0.5;
  });

  return (
    <mesh position={[0, 0, -50]} scale={[200, 200, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          uniform vec3 uColor3;
          uniform float uAlpha;
          
          // Classic Perlin 3D Noise 
          // by Stefan Gustavson
          vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
          vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
          
          float cnoise(vec3 P){
            vec3 Pi0 = floor(P); // Integer part for indexing
            vec3 Pi1 = Pi0 + vec3(1.0); // Integer part + 1
            Pi0 = mod(Pi0, 289.0);
            Pi1 = mod(Pi1, 289.0);
            vec3 Pf0 = fract(P); // Fractional part for interpolation
            vec3 Pf1 = Pf0 - vec3(1.0); // Fractional part - 1.0
            vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
            vec4 iy = vec4(Pi0.yy, Pi1.yy);
            vec4 iz0 = Pi0.zzzz;
            vec4 iz1 = Pi1.zzzz;
            
            vec4 ixy = permute(permute(ix) + iy);
            vec4 ixy0 = permute(ixy + iz0);
            vec4 ixy1 = permute(ixy + iz1);
            
            vec4 gx0 = ixy0 / 7.0;
            vec4 gy0 = fract(floor(gx0) / 7.0) - 0.5;
            gx0 = fract(gx0);
            vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
            vec4 sz0 = step(gz0, vec4(0.0));
            gx0 -= sz0 * (step(0.0, gx0) - 0.5);
            gy0 -= sz0 * (step(0.0, gy0) - 0.5);
            
            vec4 gx1 = ixy1 / 7.0;
            vec4 gy1 = fract(floor(gx1) / 7.0) - 0.5;
            gx1 = fract(gx1);
            vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
            vec4 sz1 = step(gz1, vec4(0.0));
            gx1 -= sz1 * (step(0.0, gx1) - 0.5);
            gy1 -= sz1 * (step(0.0, gy1) - 0.5);
            
            vec3 g000 = vec3(gx0.x,gy0.x,gz0.x);
            vec3 g100 = vec3(gx0.y,gy0.y,gz0.y);
            vec3 g010 = vec3(gx0.z,gy0.z,gz0.z);
            vec3 g110 = vec3(gx0.w,gy0.w,gz0.w);
            vec3 g001 = vec3(gx1.x,gy1.x,gz1.x);
            vec3 g101 = vec3(gx1.y,gy1.y,gz1.y);
            vec3 g011 = vec3(gx1.z,gy1.z,gz1.z);
            vec3 g111 = vec3(gx1.w,gy1.w,gz1.w);
            
            vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
            g000 *= norm0.x;
            g010 *= norm0.y;
            g100 *= norm0.z;
            g110 *= norm0.w;
            vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
            g001 *= norm1.x;
            g011 *= norm1.y;
            g101 *= norm1.z;
            g111 *= norm1.w;
            
            float n000 = dot(g000, Pf0);
            float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
            float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
            float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
            float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
            float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
            float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
            float n111 = dot(g111, Pf1);
            
            vec3 fade_xyz = Pf0 * Pf0 * Pf0 * (Pf0 * (Pf0 * 6.0 - 15.0) + 10.0);
            vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
            vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
            float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x); 
            return 2.2 * n_xyz;
          }

          void main() {
            vec2 p = vUv * 3.0;
            
            float n = cnoise(vec3(p, uTime * 0.2));
            n = n * 0.5 + 0.5;
            
            float n2 = cnoise(vec3(p * 2.0 + vec2(uTime * 0.3), uTime * 0.1));
            n2 = n2 * 0.5 + 0.5;
            
            float finalNoise = mix(n, n2, 0.5);
            
            vec3 color = mix(uColor1, uColor2, smoothstep(0.0, 0.5, finalNoise));
            color = mix(color, uColor3, smoothstep(0.5, 1.0, finalNoise));
            
            gl_FragColor = vec4(color, uAlpha);
          }
        `}
      />
    </mesh>
  );
}

function BackgroundMesh() {
  const bgStyle = useGameStore((state) => state.bgStyle);
  const palette = useGameStore((state) => state.palette);
  const ghostTrail = useGameStore((state) => state.ghostTrail);

  if (bgStyle === 'gradient') return <GradientBackground palette={palette} ghostTrail={ghostTrail} />;
  if (bgStyle === 'starfield') return <StarfieldBackground palette={palette} ghostTrail={ghostTrail} />;
  if (bgStyle === 'fluid') return <FluidBackground palette={palette} ghostTrail={ghostTrail} />;
  return null;
}

function NebulaLayer({ palette, mousePosRef, burstRefNebula }: { palette: PaletteType, mousePosRef?: React.MutableRefObject<THREE.Vector3 | null>, burstRefNebula?: React.MutableRefObject<boolean> }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useRef({
    uTime: { value: 0 },
    uColor1: { value: new THREE.Color('#0a192f') },
    uColor2: { value: new THREE.Color('#172a45') },
    uColor3: { value: new THREE.Color('#020c1b') },
    uShockwaveTime: { value: 0 },
    uShockwaveActive: { value: 0 },
    uShockwaveCenter: { value: new THREE.Vector3() },
  }).current;

  useEffect(() => {
    let c1 = '#0a192f', c2 = '#172a45', c3 = '#020c1b';
    if (palette === 'fire') {
      c1 = '#3a0a00'; c2 = '#5c1a00'; c3 = '#1a0500';
    } else if (palette === 'ocean') {
      c1 = '#001f3f'; c2 = '#003366'; c3 = '#000a1a';
    } else if (palette === 'neon') {
      c1 = '#2e003e'; c2 = '#4a0072'; c3 = '#10001a';
    }
    uniforms.uColor1.value.set(c1);
    uniforms.uColor2.value.set(c2);
    uniforms.uColor3.value.set(c3);
  }, [palette, uniforms]);

  useFrame((state, delta) => {
    uniforms.uTime.value += delta * 0.1;
    
    if (burstRefNebula?.current && mousePosRef?.current) {
      burstRefNebula.current = false;
      uniforms.uShockwaveActive.value = 1.0;
      uniforms.uShockwaveTime.value = 0.0;
      uniforms.uShockwaveCenter.value.copy(mousePosRef.current);
    }
    
    if (uniforms.uShockwaveActive.value > 0) {
      uniforms.uShockwaveTime.value += delta;
      if (uniforms.uShockwaveTime.value > 3.0) {
        uniforms.uShockwaveActive.value = 0.0;
      }
    }
  });

  return (
    <mesh position={[0, 0, -30]} scale={[100, 100, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          uniform vec3 uColor3;
          uniform float uShockwaveTime;
          uniform float uShockwaveActive;
          uniform vec3 uShockwaveCenter;
          
          // Classic Perlin 3D Noise 
          // by Stefan Gustavson
          vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
          vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
          
          float cnoise(vec3 P){
            vec3 Pi0 = floor(P);
            vec3 Pi1 = Pi0 + vec3(1.0);
            Pi0 = mod(Pi0, 289.0);
            Pi1 = mod(Pi1, 289.0);
            vec3 Pf0 = fract(P);
            vec3 Pf1 = Pf0 - vec3(1.0);
            vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
            vec4 iy = vec4(Pi0.yy, Pi1.yy);
            vec4 iz0 = Pi0.zzzz;
            vec4 iz1 = Pi1.zzzz;
            
            vec4 ixy = permute(permute(ix) + iy);
            vec4 ixy0 = permute(ixy + iz0);
            vec4 ixy1 = permute(ixy + iz1);
            
            vec4 gx0 = ixy0 / 7.0;
            vec4 gy0 = fract(floor(gx0) / 7.0) - 0.5;
            gx0 = fract(gx0);
            vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
            vec4 sz0 = step(gz0, vec4(0.0));
            gx0 -= sz0 * (step(0.0, gx0) - 0.5);
            gy0 -= sz0 * (step(0.0, gy0) - 0.5);
            
            vec4 gx1 = ixy1 / 7.0;
            vec4 gy1 = fract(floor(gx1) / 7.0) - 0.5;
            gx1 = fract(gx1);
            vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
            vec4 sz1 = step(gz1, vec4(0.0));
            gx1 -= sz1 * (step(0.0, gx1) - 0.5);
            gy1 -= sz1 * (step(0.0, gy1) - 0.5);
            
            vec3 g000 = vec3(gx0.x,gy0.x,gz0.x);
            vec3 g100 = vec3(gx0.y,gy0.y,gz0.y);
            vec3 g010 = vec3(gx0.z,gy0.z,gz0.z);
            vec3 g110 = vec3(gx0.w,gy0.w,gz0.w);
            vec3 g001 = vec3(gx1.x,gy1.x,gz1.x);
            vec3 g101 = vec3(gx1.y,gy1.y,gz1.y);
            vec3 g011 = vec3(gx1.z,gy1.z,gz1.z);
            vec3 g111 = vec3(gx1.w,gy1.w,gz1.w);
            
            vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
            g000 *= norm0.x;
            g010 *= norm0.y;
            g100 *= norm0.z;
            g110 *= norm0.w;
            vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
            g001 *= norm1.x;
            g011 *= norm1.y;
            g101 *= norm1.z;
            g111 *= norm1.w;
            
            float n000 = dot(g000, Pf0);
            float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
            float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
            float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
            float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
            float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
            float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
            float n111 = dot(g111, Pf1);
            
            vec3 fade_xyz = Pf0 * Pf0 * Pf0 * (Pf0 * (Pf0 * 6.0 - 15.0) + 10.0);
            vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
            vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
            float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x); 
            return 2.2 * n_xyz;
          }

          void main() {
            vec2 p = vUv * 2.0;
            
            if (uShockwaveActive > 0.0) {
              vec2 centerP = vec2(uShockwaveCenter.x / 50.0 + 1.0, uShockwaveCenter.y / 50.0 + 1.0);
              float dist = distance(p, centerP) * 25.0;
              float wave = sin(dist - uShockwaveTime * 30.0);
              float envelope = exp(-uShockwaveTime * 2.0) * exp(-dist * 0.1);
              vec2 offset = normalize(p - centerP) * wave * envelope * 0.2;
              p += offset;
            }
            
            // Multiple octaves of noise
            float n1 = cnoise(vec3(p, uTime * 0.15));
            float n2 = cnoise(vec3(p * 2.0 - vec2(uTime * 0.2), uTime * 0.25));
            float n3 = cnoise(vec3(p * 4.0 + vec2(uTime * 0.1), uTime * 0.35));
            
            float noise = n1 * 0.5 + n2 * 0.25 + n3 * 0.125;
            noise = noise * 0.5 + 0.5; // Map to 0-1
            
            // Create cloud-like shapes
            float cloud = pow(noise, 2.0);
            
            // Add subtle pulse
            float pulse = sin(uTime * 0.5) * 0.5 + 0.5;
            
            vec3 finalColor = mix(uColor1, uColor2, cloud);
            finalColor = mix(finalColor, uColor3, n2 * 0.5 + 0.5);
            
            // Enhance brightness in dense areas
            finalColor += uColor2 * pow(cloud, 3.0) * (1.0 + pulse * 0.2);
            
            gl_FragColor = vec4(finalColor, cloud * 0.5); // Slightly transparent
          }
        `}
      />
    </mesh>
  );
}

export function CosmicCanvas() {
  const mousePosRef = useRef<THREE.Vector3 | null>(null);
  const burstRef = useRef<boolean>(false);
  const burstRefNebula = useRef<boolean>(false);
  const palette = useGameStore((state) => state.palette);

  return (
    <div className="w-full h-full absolute inset-0 bg-black">
      <Canvas camera={{ position: [0, 0, 20], fov: 60 }} gl={{ preserveDrawingBuffer: true, autoClear: false }}>
        <BackgroundMesh />
        
        <ambientLight intensity={0.4} />
        <directionalLight position={[10, 20, 10]} intensity={1.5} color="#ffffff" />
        <directionalLight position={[-10, -20, -10]} intensity={0.5} color="#aaddff" />
        <Environment preset="city" />
        
        <RotatingStars />
        <NebulaLayer palette={palette} mousePosRef={mousePosRef} burstRefNebula={burstRefNebula} />
        
        <Particles mousePosRef={mousePosRef} burstRef={burstRef} />
        <ForceFields />
        <OtherPlayers />
        <LocalCursor mousePosRef={mousePosRef} />
        
        <SceneInteraction mousePosRef={mousePosRef} burstRef={burstRef} burstRefNebula={burstRefNebula} />
        
        <EffectComposer autoClear={false}>
          <Bloom luminanceThreshold={0.15} luminanceSmoothing={0.9} mipmapBlur intensity={1.8} />
          <ChromaticAberration 
            blendFunction={BlendFunction.NORMAL} 
            offset={new THREE.Vector2(0.0015, 0.0015)} 
          />
          <Vignette eskil={false} offset={0.1} darkness={1.1} blendFunction={BlendFunction.NORMAL} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
