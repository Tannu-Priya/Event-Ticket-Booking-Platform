import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, RoundedBox, Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';

function TicketMesh({ pointer }: { pointer: { x: number; y: number } }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetX = pointer.y * 0.25 + Math.sin(state.clock.elapsedTime * 0.7) * 0.06;
      const targetY = pointer.x * 0.35 + Math.cos(state.clock.elapsedTime * 0.5) * 0.14;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetX,
        delta * 3.5
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetY,
        delta * 3.5
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 0.22;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.9} rotationIntensity={0.25} floatIntensity={0.55}>
        <RoundedBox args={[3.8, 2.15, 0.14]} radius={0.18} smoothness={4}>
          <meshPhysicalMaterial
            color="#101228"
            metalness={0.75}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.12}
            emissive="#24114c"
            emissiveIntensity={0.45}
          />
        </RoundedBox>

        <RoundedBox args={[3.86, 2.21, 0.08]} radius={0.19} smoothness={4}>
          <meshStandardMaterial
            color="#7c3aed"
            emissive="#8b5cf6"
            emissiveIntensity={0.9}
            wireframe
          />
        </RoundedBox>

        <mesh position={[-1.45, 0, 0.08]}>
          <boxGeometry args={[0.1, 1.65, 0.02]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
        </mesh>

        <mesh position={[0.92, 0, 0.08]}>
          <boxGeometry args={[0.02, 1.7, 0.02]} />
          <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={1.1} />
        </mesh>

        <Text
          position={[-0.25, 0.45, 0.09]}
          fontSize={0.26}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.12}
        >
          EVENTRA
        </Text>
        <Text
          position={[-0.25, 0.06, 0.09]}
          fontSize={0.11}
          color="#22d3ee"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
        >
          HOLOGRAPHIC ALL-ACCESS PASS
        </Text>
        <Text
          position={[-0.25, -0.42, 0.09]}
          fontSize={0.1}
          color="#c4b5fd"
          anchorX="center"
          anchorY="middle"
        >
          VIP • FRONT ROW • VERIFIED ENTRY
        </Text>
        <Text
          position={[1.38, 0.1, 0.09]}
          fontSize={0.14}
          color="#e9d5ff"
          anchorX="center"
          anchorY="middle"
          rotation={[0, 0, Math.PI / 2]}
        >
          EVT-2026
        </Text>
      </Float>

      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.25, 0]} position={[0, 0, -0.5]}>
        <torusGeometry args={[2.55, 0.018, 16, 96]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

export default function TicketSceneCanvas({ pointer }: { pointer: { x: number; y: number } }) {
  return (
    <Canvas camera={{ position: [0, 0, 5.2], fov: 42 }} dpr={[1, 1.75]}>
      <ambientLight intensity={0.7} />
      <pointLight position={[4, 3, 4]} intensity={1.8} color="#8b5cf6" />
      <pointLight position={[-4, -2, 3]} intensity={1.4} color="#22d3ee" />
      <Sparkles count={48} scale={[7, 5, 4]} size={2} speed={0.4} color="#a78bfa" />
      <TicketMesh pointer={pointer} />
    </Canvas>
  );
}
