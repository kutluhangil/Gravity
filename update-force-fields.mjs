import fs from 'fs';

const path = './src/components/ForceFields.tsx';
let content = fs.readFileSync(path, 'utf8');

if (!content.includes('MeshTransmissionMaterial')) {
  // Replace Attractor material
  content = content.replace(/import { useFrame } from '@react-three\/fiber';/, `import { useFrame } from '@react-three/fiber';\nimport { MeshTransmissionMaterial } from '@react-three/drei';`);
  
  const attractorMaterialStart = `<meshPhysicalMaterial`;
  const attractorMaterialEnd = `/>`;
  
  content = content.replace(/<meshPhysicalMaterial[\s\S]*?\/>/, 
    `<MeshTransmissionMaterial 
        backside 
        thickness={5} 
        roughness={0} 
        ior={2.5} 
        chromaticAberration={1} 
        transmission={1} 
        distortion={1} 
        distortionScale={0.5} 
        color="#000000" 
      />`);
      
  content = content.replace(/<meshBasicMaterial color={color \|\| "#ffffff"} \/>/, 
    `<meshBasicMaterial color="#000000" />`);
}

fs.writeFileSync(path, content);
console.log('done force fields');
