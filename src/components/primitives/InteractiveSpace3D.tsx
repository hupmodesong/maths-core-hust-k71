import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

interface MonochromeAxes3DProps {
  size?: number
}

export const MonochromeAxes3D: React.FC<MonochromeAxes3DProps> = ({
  size = 4,
}) => {
  const axisColor = '#333333'
  const gridColor = '#111111'
  const sky = '#58c4dd'
  const emerald = '#83c167'
  const amber = '#f4d03f'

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
  const isLight = false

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
        <lineBasicMaterial color="#333333" transparent opacity={0.55} />
      </lineSegments>
      {showGroundProjection && (
        <gridHelper
          args={[range * 2, 10, '#1f1f1f', '#0d0d0d']}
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
  hudItems?: { label: string; latex?: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  bottomBar?: React.ReactNode
}

export const InteractiveSpace3D: React.FC<InteractiveSpace3DProps> = ({
  children,
  cameraPosition = [6.2, 4.8, 6.2],
  topLeftBanner,
  hudItems,
  bottomBar,
}) => {
  const bg = '#000000'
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

      {(topLeftBanner || (hudItems && hudItems.length > 0)) && (
        <div className="absolute top-2 left-2 right-2 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
          {topLeftBanner ? (
            <div className="max-w-[min(100%,24rem)] min-w-0">
              {topLeftBanner}
            </div>
          ) : (
            <div />
          )}

          {hudItems && hudItems.length > 0 && (
            <div
              className="glass-panel max-w-full rounded border px-2 py-1 space-y-0.5 shrink-0"
              style={{
                borderColor: 'var(--border-grid)',
              }}
            >
              {hudItems.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2.5 text-[10.5px]"
                >
                  <span style={{ color: 'var(--fg-secondary)' }}>
                    {item.latex ? (
                      <KaTeXBlock math={item.latex} throttleMs={0} />
                    ) : (
                      <MathText text={item.label} />
                    )}
                  </span>
                  <span
                    className="font-mono-num font-semibold"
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
        </div>
      )}

      <div className="absolute bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {bottomBar}
        </div>

        <div className="pointer-events-auto flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={() => setResetTick((t) => t + 1)}
            title="Reset 3D View"
            aria-label="Reset 3D View"
            className="glass-panel p-1 rounded border cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
            style={{
              borderColor: 'var(--border-grid)',
              color: 'var(--fg-secondary)',
            }}
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  )
}
