// src/components/VR3D/EscenaVR.jsx
import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { XR, VRButton, useXR } from '@react-three/xr';
import { OrbitControls, ContactShadows, Stars, Text, Float } from '@react-three/drei';
import { Materia3D } from './Materia3D';
import { TimeMatrixInterface } from './TimeMatrixInterface';

const IS_DEV = import.meta.env.DEV;

function CameraControls() {
  const isPresenting = useXR((state) => state.isPresenting);
  if (isPresenting) return null;
  return (
    <OrbitControls
      makeDefault
      target={[0.25, 1.0, -2.5]}
      enableDamping
      dampingFactor={0.06}
      minDistance={1.5}
      maxDistance={10}
      maxPolarAngle={Math.PI * 0.85}
    />
  );
}

// Plano de piso con cuadrícula holográfica
function HolographicFloor() {
  return (
    <group position={[0, -1.02, 0]}>
      {/* Base oscura */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#020b18" metalness={0.1} roughness={0.9} />
      </mesh>
      {/* Líneas de cuadrícula — horizontal */}
      {Array.from({ length: 21 }).map((_, i) => (
        <mesh key={`gh-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, (i - 10) * 1.5]}>
          <planeGeometry args={[30, 0.008]} />
          <meshStandardMaterial color="#0d2d4f" emissive="#0d2d4f" emissiveIntensity={1} transparent opacity={0.6} />
        </mesh>
      ))}
      {/* Líneas de cuadrícula — vertical */}
      {Array.from({ length: 21 }).map((_, i) => (
        <mesh key={`gv-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[(i - 10) * 1.5, 0.001, 0]}>
          <planeGeometry args={[0.008, 30]} />
          <meshStandardMaterial color="#0d2d4f" emissive="#0d2d4f" emissiveIntensity={1} transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// Título flotante de la pizarra
function TituloPizarra() {
  return (
    <Float speed={1.2} rotationIntensity={0} floatIntensity={0.3}>
      <group position={[0.25, 2.35, -2.5]}>
        {/* Placa de fondo */}
        <mesh>
          <boxGeometry args={[3.2, 0.28, 0.04]} />
          <meshStandardMaterial color="#050f20" emissive="#0d2d4f" emissiveIntensity={0.6} metalness={0.6} roughness={0.3} />
        </mesh>
        {/* Línea superior */}
        <mesh position={[0, 0.13, 0.022]}>
          <boxGeometry args={[3.2, 0.008, 0.005]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={3} />
        </mesh>
        {/* Línea inferior */}
        <mesh position={[0, -0.13, 0.022]}>
          <boxGeometry args={[3.2, 0.008, 0.005]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1} transparent opacity={0.4} />
        </mesh>
        <Text
          position={[0, 0, 0.025]}
          fontSize={0.13}
          color="#7dd3fc"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.15}
        >
          SMART SCHEDULE  ·  MATRIZ TEMPORAL
        </Text>
      </group>
    </Float>
  );
}

export default function EscenaVR({ propuesta = [], profesores = [], alMoverMateria }) {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#020b18', position: 'relative' }}>

      {/* Badge modo preview */}
      {IS_DEV && (
        <div style={{
          position: 'absolute', bottom: '24px', width: '100%',
          display: 'flex', justifyContent: 'center', zIndex: 1000, pointerEvents: 'none'
        }}>
          <span style={{
            background: 'rgba(14,30,60,0.85)',
            border: '1px solid #1e3a5f',
            color: '#7dd3fc',
            padding: '8px 24px',
            borderRadius: '50px',
            fontSize: '11px',
            fontWeight: '700',
            letterSpacing: '0.12em',
            backdropFilter: 'blur(8px)',
          }}>
            🖱 MODO PREVIEW — Arrastra para orbitar · Scroll para zoom · Click derecho para desplazar
          </span>
        </div>
      )}

      {/* Botón VR solo en producción */}
      {!IS_DEV && (
        <div style={{
          position: 'absolute', bottom: '40px', width: '100%',
          display: 'flex', justifyContent: 'center', zIndex: 1000
        }}>
          <VRButton style={{
            padding: '16px 32px', borderRadius: '50px', background: '#1e3a5f',
            color: '#7dd3fc', fontWeight: '800', border: '1px solid #38bdf8',
            cursor: 'pointer', fontSize: '14px', letterSpacing: '0.08em',
          }}>
            {(status) =>
              status === 'entered' ? '🥽 SALIR DE VR' :
              status === 'unsupported' ? '⚠ VR NO SOPORTADO' :
              '🥽 INICIAR SESIÓN ESPACIAL'
            }
          </VRButton>
        </div>
      )}

      <Canvas
        shadows
        camera={{ position: [1.5, 2.2, 4.5], fov: 50 }}
        gl={{ antialias: true, alpha: false }}
        onCreated={({ gl }) => gl.setClearColor('#020b18')}
      >
        <Suspense fallback={null}>
          <XR>
            {/* Estrellas de fondo */}
            <Stars radius={60} depth={50} count={2000} factor={3} saturation={0.2} fade speed={0.4} />

            {/* Iluminación ambiental fría */}
            <ambientLight intensity={0.15} color="#1a3a6b" />

            {/* Luz principal desde arriba-frente */}
            <spotLight
              position={[2, 6, 3]}
              angle={0.45}
              penumbra={1}
              intensity={3}
              color="#e0f0ff"
              castShadow
              shadow-mapSize={[2048, 2048]}
            />

            {/* Luz de relleno lateral izquierda — tono cálido */}
            <pointLight position={[-4, 2, -1]} intensity={0.8} color="#3b82f6" />

            {/* Luz de relleno lateral derecha */}
            <pointLight position={[5, 1, -3]} intensity={0.5} color="#0ea5e9" />

            {/* Luz desde abajo para el piso holográfico */}
            <pointLight position={[0, -0.5, 0]} intensity={0.3} color="#0d2d4f" />

            {/* === PIZARRA DEL TIEMPO === */}
            <group position={[-2.5, 1.2, -2.5]}>
              <TimeMatrixInterface
                dias={["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]}
              />
              {propuesta.map((clase) => {
                const conflicto = propuesta.some(otra => {
                  if (otra.id === clase.id || otra.dia !== clase.dia) return false;
                  const solapa = (clase.top < (otra.top + 90) - 10) && ((clase.top + 90) > otra.top + 10);
                  return solapa && (clase.id_profesor === otra.id_profesor || (clase.id_aula && clase.id_aula === otra.id_aula));
                });
                return (
                  <Materia3D
                    key={clase.id}
                    item={clase}
                    nombreProfesor={
                      profesores.find(p => p.id_profesor === clase.id_profesor)?.nombre || "Profesor"
                    }
                    onMove={alMoverMateria}
                    conflicto={conflicto}
                  />
                );
              })}
              {propuesta.length === 0 && (
                <Text
                  position={[2.5, -1.5, 0.1]}
                  fontSize={0.16}
                  color="#1e3a5f"
                  maxWidth={3.5}
                  textAlign="center"
                  anchorX="center"
                  anchorY="middle"
                  letterSpacing={0.04}
                >
                  Selecciona docentes en el panel web para comenzar
                </Text>
              )}
            </group>

            {/* Título flotante */}
            <TituloPizarra />

            {/* Piso holográfico */}
            <HolographicFloor />

            {/* Sombras de contacto */}
            <ContactShadows
              position={[0, -1.01, 0]}
              opacity={0.4}
              scale={15}
              blur={3}
              far={8}
              color="#000820"
            />

            <CameraControls />
          </XR>
        </Suspense>
      </Canvas>
    </div>
  );
}
