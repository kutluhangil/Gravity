import fs from 'fs';

const path = './src/components/Particles.tsx';
let content = fs.readFileSync(path, 'utf8');

// 1. Add CONSTANTS
if (!content.includes('MAX_CONNECTIONS')) {
  content = content.replace(/const MAX_PARTICLES = 15000;/, `const MAX_PARTICLES = 15000;\nconst MAX_CONNECTIONS = 3000;`);
  
  // 2. Add connection buffers in the component
  content = content.replace(/const positions = useMemo\(\(\) => new Float32Array\(MAX_PARTICLES \* VERTICES_PER_PARTICLE \* 3\), \[\]\);/,
    `const positions = useMemo(() => new Float32Array(MAX_PARTICLES * VERTICES_PER_PARTICLE * 3), []);\n  const connPositions = useMemo(() => new Float32Array(MAX_CONNECTIONS * 2 * 3), []);\n  const connColors = useMemo(() => new Float32Array(MAX_CONNECTIONS * 2 * 3), []);\n  const connGeomRef = useRef<THREE.BufferGeometry>(null);`);
    
  // 3. Add to the rendering loop
  const collisionStrStart = `const collisionRadiusSq = collisionRadius * collisionRadius;`;
  content = content.replace(collisionStrStart, 
    `const collisionRadiusSq = collisionRadius * collisionRadius;\n    const connectionRadiusSq = 4.0;\n    let connCount = 0;`);

  // Update the collision inner loop to add connections
  const distSqCheck = `if (distSq < collisionRadiusSq && distSq > 0) {`;
  const distSqReplacement = `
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
        if (distSq < collisionRadiusSq && distSq > 0) {`;
        
  content = content.replace(distSqCheck, distSqReplacement);
  
  // Hide unused connections
  const forceFieldsStart = `const forces = Object.values(forceFields);`;
  const hideConnsStr = `
    for (let c = connCount; c < MAX_CONNECTIONS; c++) {
      const cIdx = c * 6;
      connPositions[cIdx] = 0; connPositions[cIdx+1] = 0; connPositions[cIdx+2] = 0;
      connPositions[cIdx+3] = 0; connPositions[cIdx+4] = 0; connPositions[cIdx+5] = 0;
    }
    if (connGeomRef.current) {
      connGeomRef.current.attributes.position.needsUpdate = true;
      connGeomRef.current.attributes.color.needsUpdate = true;
    }
  `;
  content = content.replace(forceFieldsStart, hideConnsStr + '\n    ' + forceFieldsStart);

  // Add the lineSegments element
  const jsxInsertPoint = `</lineSegments>`;
  const newJsx = `</lineSegments>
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
      </lineSegments>`;
  content = content.replace(jsxInsertPoint, newJsx);

  // Increase TRAIL_LENGTH to 20 for better tails
  content = content.replace(/const TRAIL_LENGTH = 10;/, 'const TRAIL_LENGTH = 20;');
}

fs.writeFileSync(path, content);
console.log('done modifying Particles.tsx');
