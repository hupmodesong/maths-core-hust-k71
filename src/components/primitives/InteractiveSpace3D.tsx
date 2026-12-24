import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'

interface MonochromeAxes3DProps {
  size?: number
}

export const MonochromeAxes3D: React.FC<MonochromeAxes3DProps> = ({
  size = 4,
}) => {
  const theme = useAppStore((s) => s.theme)
  const isLight = theme === 'light'
  const axisColor = isLight ? '#94a3b8' : '#334155'
  const gridColor = isLight ? '#e2e8f0' : '#111827'
  const sky = isLight ? '#0284c7' : '#38bdf8'
  const emerald = isLight ? '#059669' : '#10b981'
  const amber = isLight ? '#d97706' : '#f59e0b'

  return (
    <group>
      <gridHelper args={[size * 2, 12, axisColor, gridColor]} position={[0, -0.001, 0]} />
      <Line points={[[-size, 0, 0], [size, 0, 0]]} color={sky} lineWidth={1.1} />
      <Line points={[[0, -size, 0], [0, size, 0]]} color={emerald} lineWidth={1.1} />
      <Line points={[[0, 0, -size], [0, 0, size]]} color={amber} lineWidth={1.1} />
    </group>
  )
}

interface MonochromeSurfaceMeshProps {
  evalHeight: (x: number, y: number) => number
  range?: number
  segments?: number
  showGroundProjection?: boolean
}

export const MonochromeSurfaceMesh: React.FC<MonochromeSurfaceMeshProps> = ({
  evalHeight,
  range = 3,
  segments = 44,
  showGroundProjection = true,
}) => {
  const theme = useAppStore((s) => s.theme)
  const isLight = theme === 'light'

  const { solidGeo, wireGeo } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(range * 2, range * 2, segments, segments)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)

    let maxAbs = 0.5
    const heights = new Float32Array(pos.count)

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const rawH = evalHeight(x, -z)
      const h = Number.isFinite(rawH) ? Math.max(-8, Math.min(8, rawH)) : 0
      heights[i] = h
      pos.setY(i, h)
      if (Math.abs(h) > maxAbs) maxAbs = Math.abs(h)
    }

    for (let i = 0; i < pos.count; i++) {
      const h = heights[i]
      const t = Math.min(1, Math.abs(h) / maxAbs)
      if (h >= 0) {
        colors[i * 3] = isLight ? 0.85 - 0.65 * t : 0.1 + 0.14 * t
        colors[i * 3 + 1] = isLight ? 0.88 - 0.35 * t : 0.14 + 0.58 * t
        colors[i * 3 + 2] = isLight ? 0.92 - 0.12 * t : 0.2 + 0.75 * t
      } else {
        colors[i * 3] = isLight ? 0.92 - 0.08 * t : 0.22 + 0.72 * t
        colors[i * 3 + 1] = isLight ? 0.85 - 0.65 * t : 0.12 + 0.12 * t
        colors[i * 3 + 2] = isLight ? 0.85 - 0.52 * t : 0.16 + 0.22 * t
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()

    const wire = new THREE.WireframeGeometry(geo)
    return { solidGeo: geo, wireGeo: wire }
  }, [evalHeight, range, segments, isLight])

  useEffect(() => {
    return () => {
      solidGeo.dispose()
      wireGeo.dispose()
    }
  }, [solidGeo, wireGeo])

  return (
    <group>
      <mesh geometry={solidGeo}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.76} />
      </mesh>
      <lineSegments geometry={wireGeo}>
        <lineBasicMaterial color={isLight ? '#94a3b8' : '#334155'} transparent opacity={0.55} />
      </lineSegments>
      {showGroundProjection && (
        <gridHelper
          args={[range * 2, 10, isLight ? '#cbd5e1' : '#1e293b', isLight ? '#f1f5f9' : '#0f172a']}
          position={[0, -3.5, 0]}
        />
      )}
    </group>
  )
}

const CameraControlsRig: React.FC<{
  cameraPosition: [number, number, number]
  resetTick: number
}> = ({ cameraPosition, resetTick }) => {
  const { camera } = useThree()
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null)
  const initialMountRef = useRef(true)

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false
      return
    }
    camera.position.set(cameraPosition[0], cameraPosition[1], cameraPosition[2])
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0)
      controlsRef.current.update()
    }
  }, [resetTick, camera, cameraPosition])

  return <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} />
}

interface InteractiveSpace3DProps {
  children: React.ReactNode
  cameraPosition?: [number, number, number]
  topLeftBanner?: React.ReactNode
  hudItems?: { label: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  bottomBar?: React.ReactNode
}

export const InteractiveSpace3D: React.FC<InteractiveSpace3DProps> = ({
  children,
  cameraPosition = [6.2, 4.8, 6.2],
  topLeftBanner,
  hudItems,
  bottomBar,
}) => {
  const theme = useAppStore((s) => s.theme)
  const bg = theme === 'light' ? '#ffffff' : '#070a10'
  const [resetTick, setResetTick] = useState(0)

  return (
    <div className="relative flex-1 w-full h-full overflow-hidden">
      <Canvas camera={{ position: cameraPosition, fov: 45, near: 0.1, far: 100 }} dpr={[1, 2]}>
        <color attach="background" args={[bg]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 10, 6]} intensity={0.85} />
        <MonochromeAxes3D />
        {children}
        <CameraControlsRig cameraPosition={cameraPosition} resetTick={resetTick} />
      </Canvas>

      {topLeftBanner && (
        <div className="absolute top-3 left-3 pointer-events-none max-w-[62%]">
          {topLeftBanner}
        </div>
      )}

      {hudItems && hudItems.length > 0 && (
        <div
          className="glass-panel absolute top-3 right-3 rounded-lg border px-2.5 py-1.5 space-y-0.5 pointer-events-none shadow-sm"
          style={{
            borderColor: 'var(--border-grid)',
          }}
        >
          {hudItems.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 font-mono-num text-[11px]"
            >
              <span style={{ color: 'var(--fg-secondary)' }}>{item.label}</span>
              <span
                className="font-semibold"
                style={{
                  color: item.accent
                    ? `var(--hl-${item.accent})`
                    : 'var(--fg-primary)',
                }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {bottomBar}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 ml-auto">
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            title="Reset 3D View"
            aria-label="Reset 3D View"
            className="glass-panel p-1.5 rounded-lg border cursor-pointer hover:bg-[var(--bg-hover)] transition-colors shadow-sm"
            style={{
              borderColor: 'var(--border-grid)',
              color: 'var(--fg-secondary)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
