import fs from 'fs';

const path = './src/components/Particles.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Audio Reactivity
const audioVarsStr = `let shapeCounts = [0, 0, 0];`;
if (!content.includes('audioData = ')) {
  content = content.replace(audioVarsStr, `let shapeCounts = [0, 0, 0];\n    const audioData = audioManager.getAudioData();\n    const audioScale = 1.0 + audioData * 4.0;`);
  
  content = content.replace(/const scale = \(p\.life \/ PARTICLE_LIFETIME\) \* 0\.08 \* easedBirth;/, 
    `const scale = (p.life / PARTICLE_LIFETIME) * 0.08 * easedBirth * audioScale;`);
}

// 2. Add Shockwave Mesh and Logic
if (!content.includes('ShockwaveMaterial')) {
  // Add uniforms ref
  const dummyDecl = `const dummy = useMemo(() => new THREE.Object3D(), []);`;
  content = content.replace(dummyDecl, `const dummy = useMemo(() => new THREE.Object3D(), []);\n  const shockwaveRef = useRef<THREE.Mesh>(null);\n  const shockwaveUniforms = useRef({ uTime: { value: 0 }, uActive: { value: 0 }, uCenter: { value: new THREE.Vector3() } }).current;`);

  // Handle burst logic to trigger shockwave
  const burstLogic = `if (burstRef.current) {
        burstRef.current = false;`;
  const burstReplacement = `if (burstRef.current) {
        burstRef.current = false;
        shockwaveUniforms.uActive.value = 1.0;
        shockwaveUniforms.uTime.value = 0.0;
        if (mousePosRef.current) shockwaveUniforms.uCenter.value.copy(mousePosRef.current);`;
  content = content.replace(burstLogic, burstReplacement);
  
  // Update shockwave in useFrame
  const frameEnd = `linesGeomRef.current.attributes.color.needsUpdate = true;`;
  const shockwaveUpdate = `
    if (shockwaveUniforms.uActive.value > 0) {
      shockwaveUniforms.uTime.value += delta;
      if (shockwaveUniforms.uTime.value > 2.0) {
        shockwaveUniforms.uActive.value = 0.0;
      }
    }
  `;
  content = content.replace(frameEnd, frameEnd + '\n' + shockwaveUpdate);
  
  // Add Shockwave mesh to JSX
  const groupTag = `<group>`;
  const shockwaveJSX = `
      <mesh ref={shockwaveRef} position={[0,0,-1]}>
        <planeGeometry args={[100, 100]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={shockwaveUniforms}
          vertexShader={\`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          \`}
          fragmentShader={\`
            varying vec2 vUv;
            uniform float uTime;
            uniform float uActive;
            uniform vec3 uCenter;
            
            void main() {
              if (uActive == 0.0) discard;
              
              // Simple screen space shockwave
              vec2 centerUv = vec2(0.5); // would need projection mapping to be exact
              float dist = distance(vUv, centerUv) * 50.0;
              
              float wave = sin(dist - uTime * 30.0);
              float envelope = exp(-uTime * 2.0) * exp(-dist * 0.1);
              
              float intensity = smoothstep(0.8, 1.0, wave) * envelope * 2.0;
              
              gl_FragColor = vec4(0.5, 0.8, 1.0, intensity * uActive);
            }
          \`}
        />
      </mesh>`;
  content = content.replace(groupTag, groupTag + '\n' + shockwaveJSX);
}

fs.writeFileSync(path, content);
console.log('done Particles.tsx again');
