// src/components/VR3D/Materia3D.jsx
import React, { useRef, useState } from 'react';
import { Text } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Paleta de colores por tipo de estado
const COLORES = {
  normal:   { base: "#1a3a6b", emissive: "#0d2044", acento: "#3b82f6", texto: "#93c5fd" },
  conflicto:{ base: "#5a1515", emissive: "#3b0a0a", acento: "#ef4444", texto: "#fca5a5" },
  hover:    { base: "#1e4a8a", emissive: "#102a5a", acento: "#60a5fa", texto: "#bfdbfe" },
};

export function Materia3D({ item, nombreProfesor, onMove, conflicto }) {
  const meshRef = useRef();
  const accentRef = useRef();
  const [hovered, setHovered] = useState(false);

  const colores = conflicto ? COLORES.conflicto : (hovered ? COLORES.hover : COLORES.normal);

  // Animación suave de flotación
  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    meshRef.current.position.z = Math.sin(t * 0.8 + item.x3D * 2) * 0.008;
    if (conflicto) {
      // Pulso de alerta en tarjetas con conflicto
      const pulse = 0.5 + Math.sin(t * 4) * 0.5;
      if (accentRef.current?.material) {
        accentRef.current.material.emissiveIntensity = 1 + pulse * 2;
      }
    }
  });

  const groupRef = useRef();

  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (!onMove || !e.point || !groupRef.current) return;

    // e.point está en world space. Lo convertimos a local space del grupo
    // padre (la pizarra) para que x3D e y3D sean correctos.
    const parent = groupRef.current.parent;
    if (!parent) return;
    const localPoint = parent.worldToLocal(e.point.clone());
    onMove(item.id, localPoint);
  };

  return (
    <group
      ref={groupRef}
      position={[item.x3D, item.y3D, 0.02]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* --- Sombra / profundidad detrás de la tarjeta --- */}
      <mesh position={[0.01, -0.01, -0.02]}>
        <boxGeometry args={[0.72, 0.37, 0.005]} />
        <meshStandardMaterial
          color="#000000"
          transparent
          opacity={0.35}
        />
      </mesh>

      {/* --- Cuerpo principal de la tarjeta --- */}
      <mesh ref={meshRef} castShadow onPointerDown={handlePointerDown}>
        <boxGeometry args={[0.7, 0.35, 0.07]} />
        <meshStandardMaterial
          color={colores.base}
          emissive={colores.emissive}
          emissiveIntensity={0.8}
          metalness={0.4}
          roughness={0.5}
        />
      </mesh>

      {/* --- Línea de acento izquierda (indicador de color) --- */}
      <mesh ref={accentRef} position={[-0.33, 0, 0.038]}>
        <boxGeometry args={[0.018, 0.30, 0.005]} />
        <meshStandardMaterial
          color={colores.acento}
          emissive={colores.acento}
          emissiveIntensity={conflicto ? 2 : 1.2}
          metalness={0}
          roughness={0}
        />
      </mesh>

      {/* --- Línea superior decorativa --- */}
      <mesh position={[0.05, 0.155, 0.038]}>
        <boxGeometry args={[0.56, 0.006, 0.004]} />
        <meshStandardMaterial
          color={colores.acento}
          emissive={colores.acento}
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
        />
      </mesh>

      {/* --- Texto: Materia --- */}
      <Text
        position={[0.02, 0.07, 0.042]}
        fontSize={0.065}
        color={colores.texto}
        maxWidth={0.55}
        textAlign="left"
        anchorX="center"
        anchorY="middle"
        
      >
        {item.materia}
      </Text>

      {/* --- Texto: Profesor --- */}
      <Text
        position={[0.02, -0.065, 0.042]}
        fontSize={0.050}
        color={conflicto ? "#f87171" : "#64748b"}
        maxWidth={0.55}
        textAlign="left"
        anchorX="center"
        anchorY="middle"
      >
        {nombreProfesor}
      </Text>

      {/* --- Indicador de conflicto --- */}
      {conflicto && (
        <mesh position={[0.27, 0.12, 0.042]}>
          <boxGeometry args={[0.09, 0.045, 0.004]} />
          <meshStandardMaterial
            color="#7f1d1d"
            emissive="#ef4444"
            emissiveIntensity={1}
          />
        </mesh>
      )}
    </group>
  );
}
