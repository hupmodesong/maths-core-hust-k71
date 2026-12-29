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
import { UI_TEXT, pickText } from '../../data/i18n'
import { getModulesForCourse } from '../../modules/registry'
import { useAppStore } from '../../store/useAppStore'

interface NodePos {
  code: string
  x: number
  y: number
  sem: number
}

const NODE_W = 122
const NODE_H = 48
const COL_SPACING = 160
const PAD_X = 28
const PAD_Y = 44
const SVG_W = PAD_X * 2 + 6 * COL_SPACING + NODE_W
const SVG_H = 540

export const KnowledgeGraphView: React.FC = () => {
  const {
    language,
    completedChallengeIds,
    solvedProblemIds,
    masteredFormulaIds,
    selectCourse,
    setViewMode,
  } = useAppStore()

  const [selectedCode, setSelectedCode] = useState<string>('MI1111E')
  const [hoveredCode, setHoveredCode] = useState<string | null>(null)

  const focusCode = hoveredCode ?? selectedCode

  const { nodes, posByCode } = useMemo(() => {
    const out: NodePos[] = []
    const map = new Map<string, NodePos>()
    for (let sem = 1; sem <= 7; sem++) {
      const colCourses = HUST_K71_COURSES.filter((c) => c.semesters[0] === sem)
      const count = colCourses.length
      const availH = SVG_H - PAD_Y - 32
      const rowStep = count > 1 ? Math.min(82, availH / count) : 0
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

  const selectedCourse = useMemo(
    () => HUST_K71_COURSES.find((c) => c.code === selectedCode) ?? HUST_K71_COURSES[0],
    [selectedCode],
  )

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

  const courseNameShort = (code: string) => {
    const c = HUST_K71_COURSES.find((x) => x.code === code)
    if (!c) return code
    const label = language === 'vi' && c.subtitleVi ? c.subtitleVi : c.name
    return label.length > 18 ? `${label.slice(0, 17)}…` : label
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden bg-black">
      {/* Main Interactive DAG Canvas */}
      <div className="flex-1 min-w-0 min-h-[360px] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 border-b border-[#1a1a1a] flex flex-wrap items-center justify-between gap-2 shrink-0 bg-[#050505]">
          <div className="flex items-center gap-2 min-w-0">
            <GitFork className="w-4 h-4 text-[#58C4DD] shrink-0" />
            <div>
              <h2 className="text-[13px] font-semibold text-white leading-tight">
                {pickText(UI_TEXT.knowledgeGraph, language)}
              </h2>
              <p className="text-[11px] text-[#808080] leading-tight">
                {pickText(UI_TEXT.knowledgeGraphDesc, language)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10.5px] text-[#a3a3a3] shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#58C4DD]" />
              {pickText(UI_TEXT.prerequisitesLabel, language)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#F4D03F]" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#83C167]" />
              {pickText(UI_TEXT.unlocksLabel, language)}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3 sm:p-4 bg-black">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full min-w-[920px] h-auto block select-none"
          >
            {/* Semester column headers */}
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const cx = PAD_X + (sem - 1) * COL_SPACING + NODE_W / 2
              return (
                <g key={`sem-col-${sem}`}>
                  <line
                    x1={cx}
                    y1={28}
                    x2={cx}
                    y2={SVG_H - 12}
                    stroke="#111111"
                    strokeDasharray="3 5"
                  />
                  <text
                    x={cx}
                    y={18}
                    textAnchor="middle"
                    fill="#737373"
                    fontSize={10.5}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {`${pickText(UI_TEXT.semester, language)} ${sem}`}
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
              const isSelected = node.code === selectedCode
              const isUp = upstream.has(node.code)
              const isDown = downstream.has(node.code)
              const related = isFocus || isSelected || isUp || isDown

              const border = isFocus
                ? '#F4D03F'
                : isUp
                  ? '#58C4DD'
                  : isDown
                    ? '#83C167'
                    : '#242424'
              const fill = isFocus ? '#111008' : related ? '#090909' : '#040404'
              const mods = getModulesForCourse(node.code)
              const masteredCount = mods.filter((m) => masteredFormulaIds[m.id]).length

              return (
                <g
                  key={node.code}
                  transform={`translate(${node.x}, ${node.y})`}
                  opacity={related ? 1 : 0.34}
                  style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                  onMouseEnter={() => setHoveredCode(node.code)}
                  onMouseLeave={() => setHoveredCode(null)}
                  onClick={() => setSelectedCode(node.code)}
                >
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={6}
                    fill={fill}
                    stroke={border}
                    strokeWidth={isFocus ? 1.8 : 1.1}
                  />
                  <text
                    x={9}
                    y={18}
                    fill={isFocus ? '#F4D03F' : isUp ? '#58C4DD' : isDown ? '#83C167' : '#a3a3a3'}
                    fontSize={10}
                    fontWeight={600}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {node.code}
                  </text>
                  <text
                    x={NODE_W - 9}
                    y={18}
                    textAnchor="end"
                    fill={masteredCount > 0 ? '#83C167' : '#666666'}
                    fontSize={9}
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {masteredCount > 0 ? `${masteredCount}/${mods.length}` : `${mods.length}`}
                  </text>
                  <text
                    x={9}
                    y={35}
                    fill="#ffffff"
                    fontSize={10.5}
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

      {/* Course Inspector Sidebar */}
      <aside className="w-full lg:w-[320px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#1a1a1a] bg-[#050505] p-4 overflow-y-auto space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded border border-[#F4D03F55] bg-[#F4D03F12] text-[#F4D03F]">
              {selectedCourse.code}
            </span>
            <span className="font-mono-num text-[10.5px] text-[#737373]">
              {pickText(UI_TEXT.semester, language)} {selectedCourse.semesters[0]} · {selectedCourse.credits}
            </span>
          </div>
          <h3 className="text-[16px] font-semibold text-white leading-snug">
            {language === 'vi' && selectedCourse.subtitleVi
              ? selectedCourse.subtitleVi
              : selectedCourse.name}
          </h3>
          <div className="text-[11.5px] text-[#737373]">
            {language === 'vi' && selectedCourse.subtitleVi
              ? selectedCourse.name
              : selectedCourse.subtitleVi}
          </div>
          <p className="text-[12px] text-[#a3a3a3] leading-relaxed pt-1">
            {language === 'vi'
              ? (selectedCourse.summaryVi ?? selectedCourse.summary)
              : selectedCourse.summary}
          </p>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-3 gap-2 py-2.5 border-y border-[#1a1a1a] font-mono-num text-center">
          <div>
            <div className="text-[14px] font-semibold text-white">{selectedStats.mods.length}</div>
            <div className="text-[10px] text-[#737373] font-sans">{pickText(UI_TEXT.modulesWord, language)}</div>
          </div>
          <div>
            <div className="text-[14px] font-semibold text-[#83C167]">{selectedStats.solved}</div>
            <div className="text-[10px] text-[#737373] font-sans">{pickText(UI_TEXT.solved, language)}</div>
          </div>
          <div>
            <div className="text-[14px] font-semibold text-[#58C4DD]">{selectedStats.mastered}</div>
            <div className="text-[10px] text-[#737373] font-sans">{pickText(UI_TEXT.masteredLabel, language)}</div>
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
            className="h-8.5 px-3 rounded-md bg-white text-black text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
          >
            <span>{pickText(UI_TEXT.openCourse, language)}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('exam')}
            className="h-8 px-3 rounded-md border border-[#2a2a2a] bg-black text-[#d4d4d4] hover:text-white hover:border-[#444444] text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>{pickText(UI_TEXT.takeExam, language)}</span>
          </button>
        </div>

        {/* Direct Prerequisites */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#58C4DD]">
            {pickText(UI_TEXT.prerequisitesLabel, language)}
          </div>
          {directPrereqs.length === 0 ? (
            <div className="text-[11.5px] text-[#737373]">{pickText(UI_TEXT.noneYet, language)}</div>
          ) : (
            <div className="space-y-1">
              {directPrereqs.map((e) => (
                <button
                  key={e.from}
                  type="button"
                  onClick={() => setSelectedCode(e.from)}
                  className="w-full text-left px-2.5 py-1.5 rounded border border-[#1f1f1f] bg-black hover:border-[#58C4DD66] cursor-pointer transition-colors"
                >
                  <div className="font-mono-num text-[10px] text-[#58C4DD]">{e.from}</div>
                  <div className="text-[11.5px] text-white">{courseNameShort(e.from)}</div>
                  <div className="text-[10px] text-[#737373]">{pickText(e.label, language)}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Direct Unlocks */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#83C167]">
            {pickText(UI_TEXT.unlocksLabel, language)}
          </div>
          {directUnlocks.length === 0 ? (
            <div className="text-[11.5px] text-[#737373]">{pickText(UI_TEXT.terminalCourse, language)}</div>
          ) : (
            <div className="space-y-1">
              {directUnlocks.map((e) => (
                <button
                  key={e.to}
                  type="button"
                  onClick={() => setSelectedCode(e.to)}
                  className="w-full text-left px-2.5 py-1.5 rounded border border-[#1f1f1f] bg-black hover:border-[#83C16766] cursor-pointer transition-colors"
                >
                  <div className="font-mono-num text-[10px] text-[#83C167]">{e.to}</div>
                  <div className="text-[11.5px] text-white">{courseNameShort(e.to)}</div>
                  <div className="text-[10px] text-[#737373]">{pickText(e.label, language)}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
