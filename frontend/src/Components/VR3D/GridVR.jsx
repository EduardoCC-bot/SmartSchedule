// src/components/VR3D/GridVR.jsx
import React from 'react';
import { Text, Line } from '@react-three/drei';

// src/components/VR3D/GridVR.jsx
export function GridVR({ dias }) {
  const METROS_HORA = 0.25; 
  const ANCHO_DIA = 1.0;

  return (
    <group>
      {/* Horas */}
      {Array.from({ length: 15 }).map((_, i) => (
        <group key={i} position={[0, -i * METROS_HORA, 0]}>
          <Line points={[[-0.5, 0, 0], [5, 0, 0]]} color="#334155" lineWidth={0.5} />
          <Text position={[-0.8, 0, 0]} fontSize={0.08} color="white">{`${i + 7}:00`}</Text>
        </group>
      ))}
      {/* Días */}
      {dias.map((dia, i) => (
        <group key={i} position={[i * ANCHO_DIA, 0, 0]}>
          <Line points={[[0, 0.5, 0], [0, -15 * METROS_HORA, 0]]} color="#deff9a" />
          <Text position={[0, 0.2, 0]} fontSize={0.1} color="white">{dia}</Text>
        </group>
      ))}
    </group>
  );
}