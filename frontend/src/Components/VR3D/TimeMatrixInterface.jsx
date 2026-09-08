// src/components/VR3D/TimeMatrixInterface.jsx
import React from 'react';
import { Text, Line } from '@react-three/drei';

export function TimeMatrixInterface({ dias }) {
  const ANCHO_DIA = 1.0;
  const ALTO_HORA = 0.25;
  const TOTAL_HORAS = 15;

  return (
    <group>

      {/* === PANELES DE FONDO con efecto alternado === */}
      {Array.from({ length: TOTAL_HORAS }).map((_, h) =>
        dias.map((_, d) => {
          const esPar = (h + d) % 2 === 0;
          return (
            <mesh
              key={`panel-${h}-${d}`}
              position={[d * ANCHO_DIA, -h * ALTO_HORA, -0.04]}
            >
              <boxGeometry args={[ANCHO_DIA - 0.015, ALTO_HORA - 0.015, 0.03]} />
              <meshStandardMaterial
                color={esPar ? "#0a1628" : "#0d1f3c"}
                emissive={esPar ? "#050e1f" : "#07122a"}
                emissiveIntensity={1}
                metalness={0.3}
                roughness={0.85}
              />
            </mesh>
          );
        })
      )}

      {/* === HEADER DE DÍAS — placa con fondo y acento cyan === */}
      {dias.map((dia, i) => (
        <group key={`dia-${i}`} position={[i * ANCHO_DIA, 0.42, 0]}>
          {/* Placa de fondo */}
          <mesh>
            <boxGeometry args={[ANCHO_DIA - 0.04, 0.28, 0.04]} />
            <meshStandardMaterial
              color="#0c1e38"
              emissive="#0a1e40"
              emissiveIntensity={0.8}
              metalness={0.5}
              roughness={0.5}
            />
          </mesh>
          {/* Línea de acento superior cyan */}
          <mesh position={[0, 0.15, 0.022]}>
            <boxGeometry args={[ANCHO_DIA - 0.04, 0.012, 0.01]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={2}
            />
          </mesh>
          <Text
            position={[0, 0, 0.025]}
            fontSize={0.13}
            color="#7dd3fc"
            anchorX="center"
            anchorY="middle"
            maxWidth={0.88}
            textAlign="center"
            letterSpacing={0.08}
          >
            {dia.toUpperCase()}
          </Text>
        </group>
      ))}

      {/* === LÍNEAS VERTICALES separadoras === */}
      {Array.from({ length: dias.length + 1 }).map((_, i) => (
        <Line
          key={`linea-v-${i}`}
          points={[
            [i * ANCHO_DIA - ANCHO_DIA / 2, 0.58, -0.02],
            [i * ANCHO_DIA - ANCHO_DIA / 2, -(TOTAL_HORAS - 0.5) * ALTO_HORA, -0.02]
          ]}
          color="#1e3a5f"
          lineWidth={1}
          transparent
          opacity={0.8}
        />
      ))}

      {/* === ETIQUETAS DE HORA con línea guía === */}
      {Array.from({ length: TOTAL_HORAS + 1 }).map((_, i) => (
        <group key={`hora-${i}`} position={[0, -i * ALTO_HORA, 0]}>
          <Line
            points={[
              [-0.55, 0, -0.02],
              [dias.length * ANCHO_DIA - ANCHO_DIA / 2, 0, -0.02]
            ]}
            color={i === 0 ? "#38bdf8" : "#1e3a5f"}
            lineWidth={i === 0 ? 1.5 : 0.8}
            transparent
            opacity={i === 0 ? 0.9 : 0.35}
          />
          <Text
            position={[-0.7, 0, 0]}
            fontSize={0.10}
            color={i % 2 === 0 ? "#475569" : "#2d3f55"}
            anchorX="center"
            anchorY="middle"
          >
            {`${String(i + 7).padStart(2, '0')}:00`}
          </Text>
        </group>
      ))}

    </group>
  );
}
