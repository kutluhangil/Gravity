/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, Vector3 } from '../store/useGameStore';
import { computeCurl } from '../utils/curlNoise';
import { audioManager } from '../utils/audioManager';

const MAX_PARTICLES = 15000;
const MAX_CONNECTIONS = 3000;
const PARTICLE_LIFETIME = 2.0; // seconds
const TRAIL_LENGTH = 40;
const VERTICES_PER_PARTICLE = (TRAIL_LENGTH - 1) * 2;

interface Particle {
  active: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  history: THREE.Vector3[];
  color: THREE.Color;
  baseColor: THREE.Color;
  life: number;
  decayRate: number;
  shape: number;
}

export function Particles({ mousePosRef, burstRef }: { mousePosRef: React.MutableRefObject<THREE.Vector3 | null>, burstRef: React.MutableRefObject<boolean> }) {
  const meshRef0 = useRef<THREE.InstancedMesh>(null);
  const meshRef1 = useRef<THREE.InstancedMesh>(null);
  const meshRef2 = useRef<THREE.InstancedMesh>(null);
  const linesGeomRef = useRef<THREE.BufferGeometry>(null);
  
  const particleTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(canvas);
  }, []);

  const { positions, colors, connPositions, connColors } = useMemo(() => {
    return {
      positions: new Float32Array(MAX_PARTICLES * VERTICES_PER_PARTICLE * 3),
      colors: new Float32Array(MAX_PARTICLES * VERTICES_PER_PARTICLE * 3),
      connPositions: new Float32Array(MAX_CONNECTIONS * 2 * 3),
      connColors: new Float32Array(MAX_CONNECTIONS * 2 * 3),
    };
  }, []);
  
  const connGeomRef = useRef<THREE.BufferGeometry>(null);

  const activeIndicesRef = useRef(new Int32Array(MAX_PARTICLES));

  // Initialize instanceColor
  React.useEffect(() => {
    const color = new THREE.Color();
    const meshes = [meshRef0.current, meshRef1.current, meshRef2.current];
    meshes.forEach(mesh => {
      if (mesh) {
        for (let i = 0; i < MAX_PARTICLES; i++) {
          mesh.setColorAt(i, color);
        }
        if (mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true;
        }
      }
    });
  }, []);

  const myColor = useGameStore((state) => state.myColor);
  const players = useGameStore((state) => state.players);
  const forceFields = useGameStore((state) => state.forceFields);
  const palette = useGameStore((state) => state.palette);
  const gravity = useGameStore((state) => state.gravity);
  const particleSpeed = useGameStore((state) => state.particleSpeed);
  const fpsTarget = useGameStore((state) => state.fpsTarget);
  const qualityPreset = useGameStore((state) => state.qualityPreset);

  const particles = useMemo(() => {
    const arr: Particle[] = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      arr.push({
        active: false,
        position: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        history: Array(TRAIL_LENGTH).fill(0).map(() => new THREE.Vector3()),
        color: new THREE.Color(),
        baseColor: new THREE.Color(),
        life: -1,
        decayRate: 1.0,
        shape: 0,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const shockwaveRef = useRef<THREE.Mesh>(null);
  const shockwaveUniforms = useRef({ uTime: { value: 0 }, uActive: { value: 0 }, uCenter: { value: new THREE.Vector3() } }).current;
  const spawnIndex = useRef(0);
  const lastFrameTimeRef = useRef(0);

  const spawnParticle = (pos: THREE.Vector3, colorHex: string, isBurst: boolean = false) => {
    const p = particles[spawnIndex.current];
    p.active = true;
    p.shape = Math.floor(Math.random() * 3);
    
    let finalColorHex = colorHex;
    if (palette === 'fire') {
      finalColorHex = ['#ff2a00', '#ff5a00', '#ff9a00', '#ffce00'][Math.floor(Math.random() * 4)];
    } else if (palette === 'ocean') {
      finalColorHex = ['#00bfff', '#0073CF', '#0000ff', '#20B2AA'][Math.floor(Math.random() * 4)];
    } else if (palette === 'neon') {
      finalColorHex = ['#ff00ff', '#00ffff', '#00ff00', '#ffff00'][Math.floor(Math.random() * 4)];
    }

    p.color.set(finalColorHex);
    p.baseColor.set(finalColorHex);

    if (isBurst) {
      // Spherical distribution of start positions to avoid hard center overlapping
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      const radius = 0.1 + Math.random() * 0.8; // Small initial ring for soft expansion
      
      p.position.set(
        pos.x + radius * Math.sin(phi) * Math.cos(theta),
        pos.y + radius * Math.sin(phi) * Math.sin(theta),
        pos.z + radius * Math.cos(phi)
      );
      
      for (let i = 0; i < TRAIL_LENGTH; i++) {
        p.history[i].copy(p.position);
      }

      // Spherical velocity direction
      const speed = 5.0 + Math.random() * 11.0; // Moderate velocity for a more organic look
      p.velocity.set(
        Math.sin(phi) * Math.cos(theta),
        Math.sin(phi) * Math.sin(theta),
        Math.cos(phi)
      ).multiplyScalar(speed);
      
      // Shorter, varied lifetimes for burst particles so they dissolve naturally like sparks
      p.life = 0.4 + Math.random() * 0.6;
      p.decayRate = 1.0 + Math.random() * 1.5;
    } else {
      p.position.copy(pos);
      p.position.x += (Math.random() - 0.5) * 1.5;
      p.position.y += (Math.random() - 0.5) * 1.5;
      p.position.z += (Math.random() - 0.5) * 1.5;
      
      for (let i = 0; i < TRAIL_LENGTH; i++) {
        p.history[i].copy(p.position);
      }
      
      p.velocity.set(
        (Math.random() - 0.5) * 2.0,
        (Math.random() - 0.5) * 2.0,
        (Math.random() - 0.5) * 2.0
      );
      
      p.life = PARTICLE_LIFETIME;
      p.decayRate = 0.5 + Math.random() * 1.5;
    }

    spawnIndex.current = (spawnIndex.current + 1) % MAX_PARTICLES;
  };

  useFrame((state, r3fDelta) => {
    if (!meshRef0.current || !meshRef1.current || !meshRef2.current || !linesGeomRef.current) return;

    const now = state.clock.getElapsedTime();
    if (lastFrameTimeRef.current === 0) {
      lastFrameTimeRef.current = now;
    }
    let elapsed = now - lastFrameTimeRef.current;
    if (elapsed < 0) elapsed = 0;

    if (fpsTarget !== 'unlimited') {
      const targetInterval = 1.0 / fpsTarget;
      if (elapsed < targetInterval - 0.002) {
        return;
      }
    }

    const delta = Math.min(0.1, elapsed);
    lastFrameTimeRef.current = now;

    const activeMaxParticles = qualityPreset === 'performance' ? 3000 : (qualityPreset === 'balanced' ? 7500 : 15000);
    const activeTrailLength = qualityPreset === 'performance' ? 12 : (qualityPreset === 'balanced' ? 24 : 40);
    const skipCollisions = qualityPreset === 'performance';
    const collisionSampleRate = qualityPreset === 'balanced' ? 2 : 1;

    // Spawn my particles
    const spawnMultiplier = qualityPreset === 'performance' ? 0.3 : (qualityPreset === 'balanced' ? 0.65 : 1.0);
    if (mousePosRef.current && myColor) {
      if (burstRef.current) {
        burstRef.current = false;
        shockwaveUniforms.uActive.value = 1.0;
        shockwaveUniforms.uTime.value = 0.0;
        if (mousePosRef.current) shockwaveUniforms.uCenter.value.copy(mousePosRef.current);
        const burstCount = Math.floor(120 * spawnMultiplier);
        for (let i = 0; i < burstCount; i++) {
          spawnParticle(mousePosRef.current, myColor, true);
        }
      }
      const streamCount = Math.floor(40 * spawnMultiplier);
      for (let i = 0; i < streamCount; i++) {
        spawnParticle(mousePosRef.current, myColor);
      }
    }

    // Spawn other players' particles
    Object.values(players).forEach(player => {
      if (player.position && player.color) {
        const pPos = new THREE.Vector3(player.position.x, player.position.y, player.position.z);
        const streamCount = Math.floor(20 * spawnMultiplier);
        for (let i = 0; i < streamCount; i++) {
          spawnParticle(pPos, player.color);
        }
      }
    });

    const activeIndices = activeIndicesRef.current;
    let activeCount = 0;
    for (let i = 0; i < activeMaxParticles; i++) {
      if (particles[i].active) {
        activeIndices[activeCount++] = i;
      }
    }
    
    const activeSubarray = activeIndices.subarray(0, activeCount);
    activeSubarray.sort((a, b) => particles[a].position.x - particles[b].position.x);

    const collisionRadius = 0.25;
    const collisionRadiusSq = collisionRadius * collisionRadius;
    const connectionRadiusSq = 4.0;
    let connCount = 0;

    if (!skipCollisions) {
      for (let i = 0; i < activeCount; i += collisionSampleRate) {
        const pA = particles[activeSubarray[i]];
        for (let j = i + 1; j < activeCount; j += collisionSampleRate) {
          const pB = particles[activeSubarray[j]];
          const dx = pB.position.x - pA.position.x;
          if (dx > collisionRadius) break;
          
          const dy = pB.position.y - pA.position.y;
          const dz = pB.position.z - pA.position.z;
          const distSq = dx*dx + dy*dy + dz*dz;
          
          if (distSq < connectionRadiusSq && distSq > 0 && connCount < MAX_CONNECTIONS) {
            const cIdx = connCount * 6;
            const connDistRatio = 1.0 - (distSq / connectionRadiusSq);
            
            connPositions[cIdx] = pA.position.x;
            connPositions[cIdx+1] = pA.position.y;
            connPositions[cIdx+2] = pA.position.z;
            
            connPositions[cIdx+3] = pB.position.x;
            connPositions[cIdx+4] = pB.position.y;
            connPositions[cIdx+5] = pB.position.z;
            
            connColors[cIdx] = pA.color.r * connDistRatio;
            connColors[cIdx+1] = pA.color.g * connDistRatio;
            connColors[cIdx+2] = pA.color.b * connDistRatio;
            
            connColors[cIdx+3] = pB.color.r * connDistRatio;
            connColors[cIdx+4] = pB.color.g * connDistRatio;
            connColors[cIdx+5] = pB.color.b * connDistRatio;
            
            connCount++;
          }
          if (distSq < collisionRadiusSq && distSq > 0) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            
            const overlap = collisionRadius - dist;
            const pushX = nx * overlap * 0.5;
            const pushY = ny * overlap * 0.5;
            const pushZ = nz * overlap * 0.5;
            
            pA.position.x -= pushX;
            pA.position.y -= pushY;
            pA.position.z -= pushZ;
            pB.position.x += pushX;
            pB.position.y += pushY;
            pB.position.z += pushZ;
            
            const vx = pB.velocity.x - pA.velocity.x;
            const vy = pB.velocity.y - pA.velocity.y;
            const vz = pB.velocity.z - pA.velocity.z;
            const dot = vx*nx + vy*ny + vz*nz;
            
            if (dot < 0) {
              const impulse = -1.2 * dot * 0.5;
              pA.velocity.x -= nx * impulse;
              pA.velocity.y -= ny * impulse;
              pA.velocity.z -= nz * impulse;
              pB.velocity.x += nx * impulse;
              pB.velocity.y += ny * impulse;
              pB.velocity.z += nz * impulse;
            }
          }
        }
      }
    }

    
    for (let c = connCount; c < MAX_CONNECTIONS; c++) {
      const cIdx = c * 6;
      connPositions[cIdx] = 0; connPositions[cIdx+1] = 0; connPositions[cIdx+2] = 0;
      connPositions[cIdx+3] = 0; connPositions[cIdx+4] = 0; connPositions[cIdx+5] = 0;
    }
    if (connGeomRef.current) {
      connGeomRef.current.attributes.position.needsUpdate = true;
      connGeomRef.current.attributes.color.needsUpdate = true;
    }
  
    const forces = Object.values(forceFields);
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion();
    
    let emberColorHex = '#ff3300';
    if (palette === 'ocean') emberColorHex = '#0022aa';
    if (palette === 'neon') emberColorHex = '#aa00aa';
    
    const emberColor = new THREE.Color(emberColorHex);
    const whiteColor = new THREE.Color('#ffffff');

    let audioActiveCount = 0;
    let totalVelocity = 0;
    let shapeCounts = [0, 0, 0];
    const audioData = audioManager.getAudioData();
    const audioScale = 1.0 + audioData * 4.0;

    for (let i = 0; i < activeMaxParticles; i++) {
      const p = particles[i];
      const baseIdx = i * VERTICES_PER_PARTICLE * 3;

      if (!p.active) {
        if (p.life > -1) {
          p.life = -1;
          for(let v = 0; v < VERTICES_PER_PARTICLE * 3; v++) {
            positions[baseIdx + v] = 0;
            colors[baseIdx + v] = 0;
          }
        }
        continue;
      }

      p.life -= delta * p.decayRate;
      if (p.life <= 0) {
        p.active = false;
        
        for(let v = 0; v < VERTICES_PER_PARTICLE * 3; v++) {
          positions[baseIdx + v] = 0;
          colors[baseIdx + v] = 0;
        }
        continue;
      }

      // Apply curl noise
      const curl = computeCurl(p.position.x * 0.3, p.position.y * 0.3, p.position.z * 0.3);
      p.velocity.add(curl.multiplyScalar(delta * 5.0));

      // Apply force fields
      let nearestAttractorDistSq = 999999.0;
      for (const force of forces) {
        const fPos = new THREE.Vector3(force.position.x, force.position.y, force.position.z);
        const dir = new THREE.Vector3().subVectors(fPos, p.position);
        const distSq = dir.lengthSq();
        
        if (distSq > 0.1 && distSq < 400) {
          dir.normalize();
          const strength = 100.0 / distSq;
          if (force.type === 'attractor') {
            p.velocity.add(dir.multiplyScalar(strength * delta));
            if (distSq < nearestAttractorDistSq) {
              nearestAttractorDistSq = distSq;
            }
          } else {
            p.velocity.sub(dir.multiplyScalar(strength * delta));
          }
        }
      }

      // Apply shockwave physics
      let shockwaveIntensity = 0.0;
      if (shockwaveUniforms.uActive.value > 0) {
        const shockCenter = shockwaveUniforms.uCenter.value;
        const dir = new THREE.Vector3().subVectors(p.position, shockCenter);
        const dist = dir.length();
        const shockRadius = shockwaveUniforms.uTime.value * 50.0;
        const distFromFront = Math.abs(dist - shockRadius);
        
        if (distFromFront < 4.0) {
          dir.normalize();
          const strength = Math.max(0, 1.0 - shockwaveUniforms.uTime.value / 2.0) * 15.0;
          p.velocity.add(dir.multiplyScalar(strength * delta * 60.0));
          shockwaveIntensity = (1.0 - distFromFront / 4.0) * Math.max(0, 1.0 - shockwaveUniforms.uTime.value / 2.0);
        }
      }

      if (gravity) {
        p.velocity.y -= 9.8 * delta;
      }

      p.velocity.multiplyScalar(0.96);
      p.position.addScaledVector(p.velocity, delta * particleSpeed);

      audioActiveCount++;
      totalVelocity += p.velocity.length() * particleSpeed;

      // Shift history conditionally for longer trails
      const distSqFromLast = p.history[1].distanceToSquared(p.position);
      if (distSqFromLast > 0.1) {
        for (let j = activeTrailLength - 1; j > 1; j--) {
          p.history[j].copy(p.history[j-1]);
        }
        p.history[1].copy(p.history[0]);
      }
      p.history[0].copy(p.position); // Head is always current position

      const lifeRatio = Math.max(0, p.life / PARTICLE_LIFETIME);
      p.color.copy(p.baseColor);
      
      // Temporarily brighten / glow on shockwave wavefront
      if (shockwaveIntensity > 0.0) {
        p.color.lerp(whiteColor, shockwaveIntensity * 0.8);
      }
      
      // Temporarily brighten if close to an attractor core
      if (nearestAttractorDistSq < 10.0) {
        const attractorIntensity = (1.0 - nearestAttractorDistSq / 10.0) * 0.5;
        p.color.lerp(whiteColor, attractorIntensity);
      }

      p.color.lerp(emberColor, Math.pow(1 - lifeRatio, 2));
      
      // Apply dynamic brightness scale (shockwave glow boost)
      const shockwaveGlow = 1.0 + shockwaveIntensity * 2.5;
      p.color.multiplyScalar(lifeRatio * shockwaveGlow);

      // Populate trail geometry
      for (let j = 0; j < TRAIL_LENGTH - 1; j++) {
        const v1Idx = baseIdx + j * 6;
        const v2Idx = baseIdx + j * 6 + 3;

        if (j < activeTrailLength - 1) {
          const p1 = p.history[j];
          const p2 = p.history[j + 1];
          
          positions[v1Idx]     = p1.x;
          positions[v1Idx + 1] = p1.y;
          positions[v1Idx + 2] = p1.z;
          
          positions[v2Idx]     = p2.x;
          positions[v2Idx + 1] = p2.y;
          positions[v2Idx + 2] = p2.z;

          const trailRatio1 = 1.0 - (j / (activeTrailLength - 1));
          const trailRatio2 = 1.0 - ((j + 1) / (activeTrailLength - 1));
          
          const glowMultiplier = 2.0;
          
          colors[v1Idx]     = p.color.r * trailRatio1 * glowMultiplier;
          colors[v1Idx + 1] = p.color.g * trailRatio1 * glowMultiplier;
          colors[v1Idx + 2] = p.color.b * trailRatio1 * glowMultiplier;
          
          colors[v2Idx]     = p.color.r * trailRatio2 * glowMultiplier;
          colors[v2Idx + 1] = p.color.g * trailRatio2 * glowMultiplier;
          colors[v2Idx + 2] = p.color.b * trailRatio2 * glowMultiplier;
        } else {
          positions[v1Idx]     = 0;
          positions[v1Idx + 1] = 0;
          positions[v1Idx + 2] = 0;
          positions[v2Idx]     = 0;
          positions[v2Idx + 1] = 0;
          positions[v2Idx + 2] = 0;
          
          colors[v1Idx]     = 0;
          colors[v1Idx + 1] = 0;
          colors[v1Idx + 2] = 0;
          colors[v2Idx]     = 0;
          colors[v2Idx + 1] = 0;
          colors[v2Idx + 2] = 0;
        }
      }

      dummy.position.copy(p.position);
      
      const speed = p.velocity.length();
      
      // Birth animation (scale up from 0)
      const age = PARTICLE_LIFETIME - p.life;
      const birthRatio = Math.min(1, age / 0.2);
      const easedBirth = 1.0 - Math.pow(1.0 - birthRatio, 3); // Cubic ease out
      
      const scale = (p.life / PARTICLE_LIFETIME) * 0.08 * easedBirth * audioScale;
      const stretch = Math.min(2, Math.max(1, speed * particleSpeed * 0.05));
      
      dummy.scale.set(scale, scale, scale * stretch);

      if (speed > 0.01) {
        const dir = p.velocity.clone().normalize();
        quaternion.setFromUnitVectors(up, dir);
        dummy.quaternion.copy(quaternion);
      }

      dummy.updateMatrix();
      
      const s = p.shape;
      const idx = shapeCounts[s]++;
      if (s === 0) {
        meshRef0.current.setMatrixAt(idx, dummy.matrix);
        meshRef0.current.setColorAt(idx, p.color);
      } else if (s === 1) {
        meshRef1.current.setMatrixAt(idx, dummy.matrix);
        meshRef1.current.setColorAt(idx, p.color);
      } else {
        meshRef2.current.setMatrixAt(idx, dummy.matrix);
        meshRef2.current.setColorAt(idx, p.color);
      }
    }

    const avgVelocity = audioActiveCount > 0 ? totalVelocity / audioActiveCount : 0;
    const activeRatio = audioActiveCount / MAX_PARTICLES;
    audioManager.update(activeRatio, avgVelocity);

    meshRef0.current.count = shapeCounts[0];
    meshRef0.current.instanceMatrix.needsUpdate = true;
    if (meshRef0.current.instanceColor) meshRef0.current.instanceColor.needsUpdate = true;

    meshRef1.current.count = shapeCounts[1];
    meshRef1.current.instanceMatrix.needsUpdate = true;
    if (meshRef1.current.instanceColor) meshRef1.current.instanceColor.needsUpdate = true;

    meshRef2.current.count = shapeCounts[2];
    meshRef2.current.instanceMatrix.needsUpdate = true;
    if (meshRef2.current.instanceColor) meshRef2.current.instanceColor.needsUpdate = true;
    
    linesGeomRef.current.attributes.position.needsUpdate = true;
    linesGeomRef.current.attributes.color.needsUpdate = true;

    if (shockwaveUniforms.uActive.value > 0) {
      shockwaveUniforms.uTime.value += delta;
      if (shockwaveUniforms.uTime.value > 2.0) {
        shockwaveUniforms.uActive.value = 0.0;
      }
    }
  
  });

  return (
    <group>

      <mesh ref={shockwaveRef} position={[0,0,-1]}>
        <planeGeometry args={[100, 100]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={shockwaveUniforms}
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
            uniform float uActive;
            uniform vec3 uCenter;
            
            void main() {
              if (uActive == 0.0) discard;
              
              // Plane is 100x100, centered at (0,0)
              vec2 centerUv = vec2((uCenter.x + 50.0) / 100.0, (uCenter.y + 50.0) / 100.0);
              float dist = distance(vUv, centerUv) * 50.0;
              
              float wave = sin(dist - uTime * 40.0);
              float envelope = exp(-uTime * 3.0) * exp(-dist * 0.15);
              
              float intensity = smoothstep(0.7, 1.0, wave) * envelope * 2.5;
              
              gl_FragColor = vec4(0.4, 0.9, 1.0, intensity * uActive);
            }
          `}
        />
      </mesh>
      <instancedMesh ref={meshRef0} args={[undefined, undefined, MAX_PARTICLES]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshStandardMaterial 
          roughness={0.3}
          metalness={0.8}
          envMapIntensity={2}
        />
      </instancedMesh>
      <instancedMesh ref={meshRef1} args={[undefined, undefined, MAX_PARTICLES]}>
        <icosahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial 
          roughness={0.2}
          metalness={0.9}
          flatShading
        />
      </instancedMesh>
      <instancedMesh ref={meshRef2} args={[undefined, undefined, MAX_PARTICLES]}>
        <octahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial 
          roughness={0.4}
          metalness={0.7}
          flatShading
        />
      </instancedMesh>
      <lineSegments>
        <bufferGeometry ref={linesGeomRef}>
          <bufferAttribute
            attach="attributes-position"
            count={MAX_PARTICLES * VERTICES_PER_PARTICLE}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={MAX_PARTICLES * VERTICES_PER_PARTICLE}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <lineSegments>
        <bufferGeometry ref={connGeomRef}>
          <bufferAttribute
            attach="attributes-position"
            count={MAX_CONNECTIONS * 2}
            array={connPositions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={MAX_CONNECTIONS * 2}
            array={connColors}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.8}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}
