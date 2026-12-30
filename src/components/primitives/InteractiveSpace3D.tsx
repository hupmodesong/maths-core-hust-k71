import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Line, OrbitControls } from '@react-three/drei'
import { Pause, Play, RotateCcw } from 'lucide-react'
import * as THREE from 'three'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'
import type { PlotAnimationControl } from './PlotCanvas2D'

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
  showGroundProjection = false,
}) => {
  const { solidGeo, wireGeo } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(range * 2, range * 2, segments, segments)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const valid = new Uint8Array(pos.count)

    let maxAbs = 0.5
    const heights = new Float32Array(pos.count)

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const rawH = evalHeight(x, -z)
      if (Number.isFinite(rawH)) {
        const h = Math.max(-8, Math.min(8, rawH))
        heights[i] = h
        valid[i] = 1
        pos.setY(i, h)
        if (Math.abs(h) > maxAbs) maxAbs = Math.abs(h)
      } else {
        heights[i] = 0
        valid[i] = 0
        pos.setY(i, 0)
      }
    }

    // Filter out triangles touching any NaN / out-of-domain vertex (no z=0 skirt!)
    const origIdx = geo.getIndex()
    if (origIdx) {
      const kept: number[] = []
      const arr = origIdx.array
      for (let i = 0; i < arr.length; i += 3) {
        const i0 = arr[i]
        const i1 = arr[i + 1]
        const i2 = arr[i + 2]
        if (valid[i0] && valid[i1] && valid[i2]) {
          kept.push(i0, i1, i2)
        }
      }
      geo.setIndex(kept)
    }

    const posLow = new THREE.Color('#1d3544')
    const posHigh = new THREE.Color('#58c4dd')
    const negLow = new THREE.Color('#3c1c1c')
    const negHigh = new THREE.Color('#fc6255')
    const c = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
      const h = heights[i]
      const t = Math.min(1, Math.abs(h) / maxAbs)
      if (h >= 0) {
        c.lerpColors(posLow, posHigh, t)
      } else {
        c.lerpColors(negLow, negHigh, t)
      }
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()

    const wire = new THREE.WireframeGeometry(geo)
    return { solidGeo: geo, wireGeo: wire }
  }, [evalHeight, range, segments])

  useEffect(() => {
    return () => {
      solidGeo.dispose()
      wireGeo.dispose()
    }
  }, [solidGeo, wireGeo])

  return (
    <group>
      <mesh geometry={solidGeo} renderOrder={2}>
        <meshBasicMaterial vertexColors side={THREE.DoubleSide} transparent opacity={0.78} depthWrite={false} />
      </mesh>
      <lineSegments geometry={wireGeo} renderOrder={2}>
        <lineBasicMaterial color="#333333" transparent opacity={0.5} depthWrite={false} />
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

    if (controls) {
      // Clear damping inertia before snapping/gliding
      const prevDamp = controls.enableDamping
      controls.enableDamping = false
      controls.update()
      controls.enableDamping = prevDamp
    }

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
  cameraKey?: string | number
  /** 'y' for z=f(x,y) heightfield scenes (math xy lies on Three XZ), 'z' for XY-plane revolution scenes. */
  mathUpAxis?: 'y' | 'z'
  cameraPresets?: CameraPreset3D[]
  animation?: PlotAnimationControl
  topLeftBanner?: React.ReactNode
  hudItems?: { label: string; latex?: string; value: string; accent?: 'sky' | 'amber' | 'rose' | 'emerald' }[]
  bottomBar?: React.ReactNode
}

export const InteractiveSpace3D: React.FC<InteractiveSpace3DProps> = ({
  children,
  cameraPosition = DEFAULT_CAMERA_POSITION,
  cameraKey,
  mathUpAxis = 'y',
  cameraPresets,
  animation,
  topLeftBanner,
  hudItems,
  bottomBar,
}) => {
  const bg = '#000000'
  const [cameraCmd, setCameraCmd] = useState<CameraCommand3D | null>(null)
  const [contextLost, setContextLost] = useState(false)
  const defaultCamRef = useRef<[number, number, number]>(cameraPosition)
  defaultCamRef.current = cameraPosition

  const initialPosRef = useRef<[number, number, number]>(cameraPosition)
  const prevCameraKeyRef = useRef<string | number | undefined>(cameraKey)

  useEffect(() => {
    if (cameraKey === undefined || cameraKey === prevCameraKeyRef.current) return
    prevCameraKeyRef.current = cameraKey
    setCameraCmd((prev) => ({
      seq: (prev?.seq ?? 0) + 1,
      position: cameraPosition,
      target: [0, 0, 0],
    }))
  }, [cameraKey, cameraPosition])

  const presets = useMemo<CameraPreset3D[]>(() => {
    if (cameraPresets) return cameraPresets
    const [x, y, z] = defaultCamRef.current
    const dist = Math.max(7.2, Math.hypot(x, y, z))
    return [
      { id: 'iso', label: 'Iso', position: [x, y, z], target: [0, 0, 0] },
      {
        id: 'xy',
        label: 'xy',
        position: mathUpAxis === 'z' ? [0, 0.05, dist * 0.92] : [0, dist * 0.96, 0.08],
        target: [0, 0, 0],
      },
      { id: 'ox', label: 'Ox', position: [dist * 0.92, 0.3, 0.3], target: [0, 0, 0] },
    ]
  }, [cameraPresets, mathUpAxis, cameraPosition[0], cameraPosition[1], cameraPosition[2]])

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
      <Canvas
        camera={{ position: initialPosRef.current, fov: 45, near: 0.1, far: 100 }}
        dpr={[1, 2]}
        onCreated={({ gl }) => {
          const dom = gl.domElement
          const onLost = (e: Event) => {
            e.preventDefault()
            setContextLost(true)
          }
          const onRestored = () => {
            setContextLost(false)
          }
          dom.addEventListener('webglcontextlost', onLost, false)
          dom.addEventListener('webglcontextrestored', onRestored, false)
        }}
      >
        <color attach="background" args={[bg]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[6, 10, 6]} intensity={0.85} />
        <MonochromeAxes3D />
        {children}
        <CameraControlsRig cameraCmd={cameraCmd} />
      </Canvas>

      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/90 text-center p-4">
          <div className="space-y-2 max-w-xs">
            <div className="text-[14px] font-semibold text-white">WebGL context paused</div>
            <p className="text-[12.5px] text-[#a3a3a3]">
              Your browser released the 3D surface. Switch tabs back or reload to restore it.
            </p>
          </div>
        </div>
      )}

      {(topLeftBanner || (hudItems && hudItems.length > 0)) && (
        <div className="absolute z-20 top-2 left-2 right-2 flex flex-wrap items-start justify-between gap-1.5 pointer-events-none">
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
                    className={`font-semibold ${
                      /^[+\-−]?\d[\d.,/\s%eE°×\-−+]*$/.test(item.value.trim()) ? 'font-mono-num' : ''
                    }`}
                    style={{
                      color: item.accent
                        ? `var(--hl-${item.accent})`
                        : 'var(--fg-primary)',
                    }}
                  >
                    {/^[+\-−]?\d[\d.,/\s%eE°×\-−+]*$/.test(item.value.trim()) ? (
                      item.value
                    ) : (
                      <MathText text={item.value} />
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="absolute z-20 bottom-2 left-2 right-2 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {bottomBar}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 ml-auto">
          {animation && (
            <div
              className="glass-panel flex items-center rounded border overflow-hidden"
              style={{ borderColor: 'var(--border-grid)' }}
            >
              <button
                type="button"
                onClick={animation.onToggle}
                title={animation.playing ? 'Pause' : animation.label ?? 'Play'}
                aria-label={animation.playing ? 'Pause animation' : 'Play animation'}
                className="h-7 px-2.5 flex items-center gap-1.5 text-[11.5px] font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: animation.playing ? '#ffffff' : 'transparent',
                  color: animation.playing ? '#000000' : '#e5e5e5',
                  borderRight: '1px solid var(--border-grid)',
                }}
              >
                {animation.playing ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
                {animation.label && (
                  <span className="hidden sm:inline">{animation.label}</span>
                )}
              </button>
              <button
                type="button"
                onClick={animation.onCycleSpeed}
                title="Animation speed"
                className="h-7 px-2 font-mono-num text-[11px] text-[#a3a3a3] hover:text-white hover:bg-[#1a1a1a] cursor-pointer transition-colors"
              >
                {animation.speed}×
              </button>
            </div>
          )}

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
                className="h-7 px-2 text-[11.5px] leading-none cursor-pointer border-r hover:bg-[var(--bg-hover)] transition-colors"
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
              className="h-7 px-2 flex items-center justify-center cursor-pointer hover:bg-[var(--bg-hover)] transition-colors"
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
