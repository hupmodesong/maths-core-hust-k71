import React, { useMemo, useState } from 'react'
import { ArrowRight, ClipboardCheck, GitFork } from 'lucide-react'
import { HUST_K71_COURSES } from '../../data/syllabus'
import {
  COURSE_PREREQ_EDGES,
  getDownstreamCourses,
  getUpstreamCourses,
} from '../../data/knowledgeGraph'
import { getInteractivePack } from '../../data/interactive'
import { getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT } from '../../data/i18n'
import { getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'
import { MathText } from '../common/MathText'

interface NodePos {
  code: string
  x: number
  y: number
  sem: number
}

const NODE_W = 136
const NODE_H = 56
const COL_SPACING = 172
const PAD_X = 28
const PAD_Y = 48
const SVG_W = PAD_X * 2 + 6 * COL_SPACING + NODE_W
const SVG_H = 580

export const KnowledgeGraphView: React.FC = () => {
  const {
    completedChallengeIds,
    solvedProblemIds,
    masteredFormulaIds,
    graphSelectedCourseCode,
    setGraphSelectedCourseCode,
    selectCourse,
    setViewMode,
  } = useAppStore()

  const [hoveredCode, setHoveredCode] = useState<string | null>(null)

  const selectedCourse = useMemo(
    () =>
      HUST_K71_COURSES.find((c) => c.code === graphSelectedCourseCode) ??
      HUST_K71_COURSES[0],
    [graphSelectedCourseCode],
  )
  const focusCode = selectedCourse.code

  const { nodes, posByCode } = useMemo(() => {
    const out: NodePos[] = []
    const map = new Map<string, NodePos>()
    for (let sem = 1; sem <= 7; sem++) {
      const colCourses = HUST_K71_COURSES.filter((c) => c.semesters[0] === sem)
      const count = colCourses.length
      const availH = SVG_H - PAD_Y - 32
      const rowStep = count > 1 ? Math.min(88, availH / count) : 0
      const startY = PAD_Y + (availH - (count - 1) * rowStep - NODE_H) / 2
      colCourses.forEach((c, idx) => {
        const pos: NodePos = {
          code: c.code,
          x: PAD_X + (sem - 1) * COL_SPACING,
          y: startY + idx * rowStep,
          sem,
        }
        out.push(pos)
        map.set(c.code, pos)
      })
    }
    return { nodes: out, posByCode: map }
  }, [])

  const upstream = useMemo(() => getUpstreamCourses(focusCode), [focusCode])
  const downstream = useMemo(() => getDownstreamCourses(focusCode), [focusCode])

  const directPrereqs = useMemo(
    () => COURSE_PREREQ_EDGES.filter((e) => e.to === selectedCourse.code),
    [selectedCourse.code],
  )
  const directUnlocks = useMemo(
    () => COURSE_PREREQ_EDGES.filter((e) => e.from === selectedCourse.code),
    [selectedCourse.code],
  )

  const selectedStats = useMemo(() => {
    const mods = getModulesForCourse(selectedCourse.code)
    let solved = 0
    let mastered = 0
    for (const m of mods) {
      if (masteredFormulaIds[m.id]) mastered++
      solved +=
        (getInteractivePack(m.id)?.challenges?.filter((c) => completedChallengeIds[c.id])
          .length ?? 0) +
        getProblemsForModule(m.id).filter((p) => solvedProblemIds[p.id]).length
    }
    return { mods, solved, mastered }
  }, [selectedCourse.code, completedChallengeIds, solvedProblemIds, masteredFormulaIds])

  const courseNameFull = (code: string) =>
    HUST_K71_COURSES.find((x) => x.code === code)?.name ?? code

  const courseNameShort = (code: string) => {
    const name = courseNameFull(code)
    return name.length > 17 ? `${name.slice(0, 16)}…` : name
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-black">
      {/* Main Interactive DAG Canvas (keeps intentional semantic prerequisite/unlock SVG colors) */}
      <div className="flex-1 min-w-0 min-h-[360px] flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#1a1a1a] flex flex-wrap items-center justify-between gap-3 shrink-0 bg-[#050505]">
          <div className="flex items-center gap-2.5 min-w-0">
            <GitFork className="w-4.5 h-4.5 text-[#8a8a8a] shrink-0" />
            <div>
              <h2 className="text-[15px] font-semibold text-white leading-tight">
                {UI_TEXT.knowledgeGraph}
              </h2>
              <p className="text-[13px] text-[#8a8a8a] leading-snug">
                {UI_TEXT.knowledgeGraphDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 text-[12px] text-[#a3a3a3] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#58C4DD]" />
              {UI_TEXT.prerequisitesLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F4D03F]" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#83C167]" />
              {UI_TEXT.unlocksLabel}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3 sm:p-5 bg-black">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full min-w-[980px] h-auto block select-none"
          >
            {/* Semester column headers */}
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const cx = PAD_X + (sem - 1) * COL_SPACING + NODE_W / 2
              return (
                <g key={`sem-col-${sem}`}>
                  <line
                    x1={cx}
                    y1={30}
                    x2={cx}
                    y2={SVG_H - 12}
                    stroke="#111111"
                    strokeDasharray="3 5"
                  />
                  <text
                    x={cx}
                    y={20}
                    textAnchor="middle"
                    fill="#8a8a8a"
                    fontSize={12}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {`${UI_TEXT.semester} ${sem}`}
                  </text>
                </g>
              )
            })}

            {/* Edges */}
            {COURSE_PREREQ_EDGES.map((edge) => {
              const from = posByCode.get(edge.from)
              const to = posByCode.get(edge.to)
              if (!from || !to) return null
              const x1 = from.x + NODE_W
              const y1 = from.y + NODE_H / 2
              const x2 = to.x
              const y2 = to.y + NODE_H / 2
              const dx = Math.max(40, (x2 - x1) * 0.5)
              const path = `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`

              const isDirectIn = edge.to === focusCode
              const isDirectOut = edge.from === focusCode
              const isUpChain = upstream.has(edge.from) && upstream.has(edge.to)
              const isDownChain = downstream.has(edge.from) && downstream.has(edge.to)

              let stroke = '#1f1f1f'
              let opacity = 0.45
              let width = 1
              if (isDirectIn) {
                stroke = '#58C4DD'
                opacity = 1
                width = 2
              } else if (isDirectOut) {
                stroke = '#83C167'
                opacity = 1
                width = 2
              } else if (isUpChain) {
                stroke = '#58C4DD'
                opacity = 0.45
                width = 1.4
              } else if (isDownChain) {
                stroke = '#83C167'
                opacity = 0.45
                width = 1.4
              }

              return (
                <path
                  key={`${edge.from}->${edge.to}`}
                  d={path}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={width}
                  strokeOpacity={opacity}
                  strokeDasharray={isDirectIn || isDirectOut ? '6 4' : undefined}
                  className={isDirectIn || isDirectOut ? 'anim-dash-flow' : undefined}
                  style={{ transition: 'stroke-opacity 150ms ease, stroke 150ms ease' }}
                />
              )
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const isFocus = node.code === focusCode
              const isHovered = node.code === hoveredCode
              const isUp = upstream.has(node.code)
              const isDown = downstream.has(node.code)
              const related = isFocus || isUp || isDown

              const border = isFocus
                ? '#F4D03F'
                : isUp
                  ? '#58C4DD'
                  : isDown
                    ? '#83C167'
                    : isHovered
                      ? '#525252'
                      : '#242424'
              const fill = isFocus ? '#111008' : related ? '#090909' : isHovered ? '#0a0a0a' : '#040404'
              const nodeOpacity = related ? 1 : isHovered ? 0.78 : 0.34
              const mods = getModulesForCourse(node.code)
              const masteredCount = mods.filter((m) => masteredFormulaIds[m.id]).length
              const fullName = courseNameFull(node.code)

              return (
                <g
                  key={node.code}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.code}: ${fullName}`}
                  transform={`translate(${node.x}, ${node.y})`}
                  opacity={nodeOpacity}
                  style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                  onMouseEnter={() => setHoveredCode(node.code)}
                  onMouseLeave={() => setHoveredCode((cur) => (cur === node.code ? null : cur))}
                  onClick={() => setGraphSelectedCourseCode(node.code)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setGraphSelectedCourseCode(node.code)
                    }
                  }}
                >
                  <title>{`${node.code} — ${fullName}`}</title>
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={6}
                    fill={fill}
                    stroke={border}
                    strokeWidth={isFocus ? 1.8 : isHovered ? 1.4 : 1.1}
                  />
                  <text
                    x={10}
                    y={21}
                    fill={isFocus ? '#F4D03F' : isUp ? '#58C4DD' : isDown ? '#83C167' : '#b3b3b3'}
                    fontSize={11}
                    fontWeight={600}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {node.code}
                  </text>
                  <text
                    x={NODE_W - 10}
                    y={21}
                    textAnchor="end"
                    fill={masteredCount > 0 ? '#d4d4d4' : '#8a8a8a'}
                    fontSize={10.5}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {masteredCount > 0 ? `${masteredCount}/${mods.length}` : `${mods.length}`}
                  </text>
                  <text
                    x={10}
                    y={41}
                    fill="#ffffff"
                    fontSize={12}
                    fontWeight={500}
                  >
                    {courseNameShort(node.code)}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>
      </div>

      {/* Monochrome Course Inspector Sidebar */}
      <aside className="w-full lg:w-[348px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#1a1a1a] bg-[#050505] p-5 lg:overflow-y-auto space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[12px] font-semibold px-2 py-0.5 rounded border border-[#333333] bg-[#111111] text-white">
              {selectedCourse.code}
            </span>
            <span className="font-mono-num text-[12px] text-[#8a8a8a]">
              {UI_TEXT.semester} {selectedCourse.semesters[0]} · {selectedCourse.credits}
            </span>
          </div>
          <h3 className="text-[18px] font-semibold text-white leading-snug">
            {selectedCourse.name}
          </h3>
          <p className="text-[13.5px] text-[#a3a3a3] leading-relaxed pt-1">
            <MathText text={selectedCourse.summary} />
          </p>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#1a1a1a] font-mono-num text-center">
          <div>
            <div className="text-[16px] font-semibold text-white">{selectedStats.mods.length}</div>
            <div className="text-[12px] text-[#8a8a8a] font-sans">{UI_TEXT.modulesWord}</div>
          </div>
          <div>
            <div className="text-[16px] font-semibold text-white">{selectedStats.solved}</div>
            <div className="text-[12px] text-[#8a8a8a] font-sans">{UI_TEXT.solved}</div>
          </div>
          <div>
            <div className="text-[16px] font-semibold text-[#a3a3a3]">{selectedStats.mastered}</div>
            <div className="text-[12px] text-[#8a8a8a] font-sans">{UI_TEXT.masteredLabel}</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              const first = selectedStats.mods[0]
              if (first) selectCourse(selectedCourse.code, first.id)
            }}
            className="h-9.5 px-3.5 rounded-md bg-white text-black text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
          >
            <span>{UI_TEXT.openCourse}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('exam')}
            className="h-9 px-3.5 rounded-md border border-[#2a2a2a] bg-black text-[#d4d4d4] hover:text-white hover:border-[#444444] text-[13px] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Mock Exam</span>
            <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded border border-[#2a2a2a] bg-[#0a0a0a] text-[#8a8a8a]">
              Unfinished
            </span>
          </button>
        </div>

        {/* Direct Prerequisites */}
        <div className="space-y-2">
          <div className="text-[12px] font-medium text-[#a3a3a3]">
            {UI_TEXT.prerequisitesLabel}
          </div>
          {directPrereqs.length === 0 ? (
            <div className="text-[13px] text-[#8a8a8a]">{UI_TEXT.noneYet}</div>
          ) : (
            <div className="space-y-1.5">
              {directPrereqs.map((e) => (
                <button
                  key={e.from}
                  type="button"
                  onClick={() => setGraphSelectedCourseCode(e.from)}
                  className="w-full text-left px-3 py-2 rounded border border-[#1f1f1f] bg-black hover:border-[#525252] cursor-pointer transition-colors"
                >
                  <div className="font-mono-num text-[11px] text-[#a3a3a3]">{e.from}</div>
                  <div className="text-[13px] font-medium text-white">{courseNameFull(e.from)}</div>
                  <div className="text-[12px] text-[#8a8a8a]">{e.label}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Direct Unlocks */}
        <div className="space-y-2">
          <div className="text-[12px] font-medium text-[#a3a3a3]">
            {UI_TEXT.unlocksLabel}
          </div>
          {directUnlocks.length === 0 ? (
            <div className="text-[13px] text-[#8a8a8a]">{UI_TEXT.terminalCourse}</div>
          ) : (
            <div className="space-y-1.5">
              {directUnlocks.map((e) => (
                <button
                  key={e.to}
                  type="button"
                  onClick={() => setGraphSelectedCourseCode(e.to)}
                  className="w-full text-left px-3 py-2 rounded border border-[#1f1f1f] bg-black hover:border-[#525252] cursor-pointer transition-colors"
                >
                  <div className="font-mono-num text-[11px] text-[#d4d4d4]">{e.to}</div>
                  <div className="text-[13px] font-medium text-white">{courseNameFull(e.to)}</div>
                  <div className="text-[12px] text-[#8a8a8a]">{e.label}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
