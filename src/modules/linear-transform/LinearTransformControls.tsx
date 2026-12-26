import React, { useMemo } from 'react'
import { columnSpaceBasis, matVecMul, nullspaceBasis } from '../../math/linearAlgebra'
import { fmtNum } from '../../math/constants'
import { MatrixEditor } from '../../components/primitives/MatrixEditor'
import { ParameterPanel } from '../../components/primitives/ParameterPanel'
import { ScrubbableNumberInput } from '../../components/primitives/ScrubbableNumberInput'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'
import { LINEAR_TRANSFORM_PRESETS, useLinearTransformStore } from './store'

export const LinearTransformControls: React.FC = () => {
  const {
    dim,
    matrix2,
    matrix3,
    t,
    pictureMode,
    probe2D,
    probe3D,
    activePresetId,
    setDim,
    setMatrix2,
    setMatrix3,
    setT,
    setPlaying,
    setPictureMode,
    setProbe2D,
    setProbe3D,
    applyPreset,
  } = useLinearTransformStore()

  const activeMat = dim === 2 ? matrix2 : matrix3
  const ker = useMemo(() => nullspaceBasis(activeMat), [activeMat])
  const im = useMemo(() => columnSpaceBasis(activeMat), [activeMat])
  const out2 = dim === 2 ? matVecMul(matrix2, probe2D) : null
  const out3 = dim === 3 ? matVecMul(matrix3, probe3D) : null

  const liveLatex =
    dim === 2 && out2
      ? `\\begin{bmatrix}${fmtNum(matrix2[0][0], 1)} & ${fmtNum(matrix2[0][1], 1)} \\\\ ${fmtNum(matrix2[1][0], 1)} & ${fmtNum(matrix2[1][1], 1)}\\end{bmatrix}\\begin{bmatrix}${fmtNum(probe2D[0], 1)} \\\\ ${fmtNum(probe2D[1], 1)}\\end{bmatrix} = \\begin{bmatrix}${fmtNum(out2[0], 2)} \\\\ ${fmtNum(out2[1], 2)}\\end{bmatrix}`
      : `A\\begin{bmatrix}${fmtNum(probe3D[0], 1)} \\\\ ${fmtNum(probe3D[1], 1)} \\\\ ${fmtNum(probe3D[2], 1)}\\end{bmatrix} = \\begin{bmatrix}${fmtNum(out3![0], 2)} \\\\ ${fmtNum(out3![1], 2)} \\\\ ${fmtNum(out3![2], 2)}\\end{bmatrix}`

  return (
    <div className="space-y-2.5">
      <div
        className="rounded border p-2 overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <KaTeXBlock math={liveLatex} displayMode />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <div
          className="grid grid-cols-2 rounded border p-0.5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
        >
          {([2, 3] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDim(d)}
              className="py-1 rounded font-mono-num text-[11px] cursor-pointer"
              style={
                dim === d
                  ? { backgroundColor: 'var(--hl-sky)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                  : { color: 'var(--fg-secondary)' }
              }
            >
              {d}D
            </button>
          ))}
        </div>

        {dim === 2 && (
          <div
            className="grid grid-cols-2 rounded border p-0.5"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
          >
            {(['column', 'row'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setPictureMode(mode)}
                className="py-1 rounded font-mono-num text-[10px] cursor-pointer"
                style={
                  pictureMode === mode
                    ? { backgroundColor: 'var(--hl-amber)', color: 'var(--hl-on-accent)', fontWeight: 600 }
                    : { color: 'var(--fg-secondary)' }
                }
              >
                {mode === 'column' ? 'Column' : 'Row'}
              </button>
            ))}
          </div>
        )}
      </div>

      <ParameterPanel
        sliders={[
          {
            id: 'lt-t',
            label: 'Morph t (I → A)',
            value: t,
            min: 0,
            max: 1,
            step: 0.01,
            accent: 'sky',
            onChange: (val) => {
              setPlaying(false)
              setT(val)
            },
          },
        ]}
        presets={LINEAR_TRANSFORM_PRESETS}
        activePresetId={activePresetId}
        onSelectPreset={applyPreset}
      />

      <MatrixEditor
        matrix={activeMat}
        onChange={(m) => (dim === 2 ? setMatrix2(m) : setMatrix3(m))}
        title={dim === 2 ? 'Matrix A (2×2)' : 'Matrix A (3×3)'}
      />

      {dim === 2 ? (
        <div
          className="rounded border p-2 space-y-1"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
        >
          <div className="text-[11.5px] text-[#737373]">
            {pictureMode === 'column' ? 'Input vector x' : 'Target vector b'}
          </div>
          <div className="space-y-2.5">
            <ScrubbableNumberInput
              label={pictureMode === 'column' ? 'x₁' : 'b₁'}
              value={probe2D[0]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setProbe2D([v, probe2D[1]])}
            />
            <ScrubbableNumberInput
              label={pictureMode === 'column' ? 'x₂' : 'b₂'}
              value={probe2D[1]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setProbe2D([probe2D[0], v])}
            />
          </div>
        </div>
      ) : (
        <div
          className="rounded border p-2 space-y-2"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11.5px] text-[#737373]">
              Test vector x ∈ ℝ³
            </span>
            <div className="flex gap-1">
              <button
                disabled={ker.length === 0}
                onClick={() => {
                  if (ker.length > 0) {
                    setProbe3D([
                      Number((ker[0][0] * 2).toFixed(2)),
                      Number((ker[0][1] * 2).toFixed(2)),
                      Number((ker[0][2] * 2).toFixed(2)),
                    ])
                  }
                }}
                className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] cursor-pointer disabled:opacity-40"
                style={{ borderColor: 'var(--hl-rose)', color: 'var(--hl-rose)' }}
              >
                Snap x∈ker
              </button>
              <button
                disabled={im.length === 0}
                onClick={() => {
                  if (im.length > 0) {
                    setProbe3D([
                      Number(im[0][0].toFixed(2)),
                      Number(im[0][1].toFixed(2)),
                      Number(im[0][2].toFixed(2)),
                    ])
                  }
                }}
                className="px-1.5 py-0.5 rounded border font-mono-num text-[9px] cursor-pointer disabled:opacity-40"
                style={{ borderColor: 'var(--hl-sky)', color: 'var(--hl-sky)' }}
              >
                Snap x∈Im
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <ScrubbableNumberInput
              label="x₁"
              value={probe3D[0]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setProbe3D([v, probe3D[1], probe3D[2]])}
            />
            <ScrubbableNumberInput
              label="x₂"
              value={probe3D[1]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setProbe3D([probe3D[0], v, probe3D[2]])}
            />
            <ScrubbableNumberInput
              label="x₃"
              value={probe3D[2]}
              min={-5}
              max={5}
              step={0.1}
              onChange={(v) => setProbe3D([probe3D[0], probe3D[1], v])}
            />
          </div>
        </div>
      )}

      <div
        className="rounded border p-2 space-y-1 font-mono-num text-[10px]"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-grid)' }}
      >
        <div>
          <span style={{ color: 'var(--hl-sky)' }}>Im(A) surviving space: </span>
          {im.length === 0 ? '{0}' : im.map((v) => `[${v.map((x) => fmtNum(x, 2)).join(', ')}]`).join(' , ')}
        </div>
        <div>
          <span style={{ color: 'var(--hl-rose)' }}>ker(A) crushed to 0: </span>
          {ker.length === 0 ? '{0} (nothing crushed)' : ker.map((v) => `[${v.map((x) => fmtNum(x, 2)).join(', ')}]`).join(' , ')}
        </div>
      </div>
    </div>
  )
}
