import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

const DEFAULT_CAMERA_POSITION: [number, number, number] = [6.2, 4.8, 6.2]

export interface CameraPreset3D {
  id: string
  label: string
  position: [number, number, number]
  target?: [number, number, number]
}

interface CameraCommand3D {
  seq: number
  position: [number, number, number]
  target: [number, number, number]
}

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
  cameraCmd: CameraCommand3D | null
}> = ({ cameraCmd }) => {
  const { camera } = useThree()
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null)
  const glideRef = useRef<{
    startPos: THREE.Vector3
    endPos: THREE.Vector3
    startTarget: THREE.Vector3
    endTarget: THREE.Vector3
    elapsed: number
    duration: number
  } | null>(null)
  const lastSeqRef = useRef<number | null>(null)

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    const cancelGlide = () => {
      glideRef.current = null
    }
    controls.addEventListener('start', cancelGlide)
    return () => {
      controls.removeEventListener('start', cancelGlide)
    }
  }, [])

  useEffect(() => {
    if (!cameraCmd || cameraCmd.seq === lastSeqRef.current) return
    lastSeqRef.current = cameraCmd.seq
    const controls = controlsRef.current
    const endPos = new THREE.Vector3(
      cameraCmd.position[0],
      cameraCmd.position[1],
      cameraCmd.position[2],
    )
    const endTarget = new THREE.Vector3(
      cameraCmd.target[0],
      cameraCmd.target[1],
      cameraCmd.target[2],
    )
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduceMotion) {
      camera.position.copy(endPos)
      if (controls) {
        controls.target.copy(endTarget)
        controls.update()
      }
      glideRef.current = null
      return
    }

    glideRef.current = {
      startPos: camera.position.clone(),
      endPos,
      startTarget: controls ? controls.target.clone() : new THREE.Vector3(0, 0, 0),
      endTarget,
      elapsed: 0,
      duration: 0.38,
    }
  }, [cameraCmd?.seq, camera])

  useFrame((_, delta) => {
    const glide = glideRef.current
    if (!glide) return
    glide.elapsed += Math.min(delta, 0.05)
    const t = Math.min(1, glide.elapsed / glide.duration)
    const e = 1 - Math.pow(1 - t, 3)
    camera.position.lerpVectors(glide.startPos, glide.endPos, e)
    const controls = controlsRef.current
    if (controls) {
      controls.target.lerpVectors(glide.startTarget, glide.endTarget, e)
      controls.update()
    }
    if (t >= 1) {
      glideRef.current = null
    }
  })

  return <OrbitControls ref={controlsRef} makeDefault enableDamping dampingFactor={0.08} />
}

interface InteractiveSpace3DProps {
  children: React.ReactNode
  cameraPosition?: [number, number, number]
  cameraPresets?: CameraPreset3D[]
  topLeftBanner?: React.ReactNode
  hudItems?: { label: string; latex?: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  bottomBar?: React.ReactNode
}

export const InteractiveSpace3D: React.FC<InteractiveSpace3DProps> = ({
  children,
  cameraPosition = DEFAULT_CAMERA_POSITION,
  cameraPresets,
  topLeftBanner,
  hudItems,
  bottomBar,
}) => {
  const bg = '#000000'
  const [cameraCmd, setCameraCmd] = useState<CameraCommand3D | null>(null)
  const defaultCamRef = useRef<[number, number, number]>(cameraPosition)
  defaultCamRef.current = cameraPosition

  const initialPosRef = useRef<[number, number, number]>(cameraPosition)

  const presets = useMemo<CameraPreset3D[]>(() => {
    if (cameraPresets) return cameraPresets
    const [x, y, z] = defaultCamRef.current
    const dist = Math.max(7.2, Math.hypot(x, y, z))
    return [
      { id: 'iso', label: 'Iso', position: [x, y, z], target: [0, 0, 0] },
      { id: 'xy', label: 'xy', position: [0, 0.05, dist * 0.92], target: [0, 0, 0] },
      { id: 'ox', label: 'Ox', position: [dist * 0.92, 0.3, 0.3], target: [0, 0, 0] },
    ]
  }, [cameraPresets, cameraPosition[0], cameraPosition[1], cameraPosition[2]])

  const triggerCamera = (
    position: [number, number, number],
    target: [number, number, number] = [0, 0, 0],
  ) => {
    setCameraCmd((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      position,
      target,
    }))
  }

  return (
    <div className="relative flex-1 w-full h-full overflow-hidden">
      <Canvas camera={{ position: initialPosRef.current, fov: 45, near: 0.1, far: 100 }} dpr={[1, 2]}>
        <color attach="background" args={[bg]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 10, 6]} intensity={0.85} />
        <MonochromeAxes3D />
        {children}
        <CameraControlsRig cameraCmd={cameraCmd} />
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
          <div
            className="glass-panel flex items-center rounded border overflow-hidden"
            style={{ borderColor: 'var(--border-grid)' }}
          >
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => triggerCamera(preset.position, preset.target ?? [0, 0, 0])}
                title={`View: ${preset.label}`}
                aria-label={`Camera view ${preset.label}`}
                className="h-6 px-1.5 text-[10px] leading-none cursor-pointer border-r hover:bg-[var(--bg-hover)] transition-colors"
                style={{
                  borderColor: 'var(--border-grid)',
                  color: 'var(--fg-secondary)',
                }}
              >
                {preset.id === 'iso' ? preset.label : <MathText text={preset.label} />}
              </button>
            ))}
            <button
              type="button"
              onClick={() => triggerCamera(defaultCamRef.current, [0, 0, 0])}
              title="Reset 3D View"
              aria-label="Reset 3D View"
              className="h-6 px-1.5 flex items-center justify-center cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
              style={{
                color: 'var(--fg-secondary)',
              }}
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
