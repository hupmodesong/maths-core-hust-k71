import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  FilePenLine,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react'
import type { MathModuleContract, StoryStepSpec, VisualChallengeCheck } from '../../types/curriculum'
import { getInteractivePack } from '../../data/interactive'
import { getProblemsForModule } from '../../data/practiceProblems'
import { UI_TEXT } from '../../data/i18n'
import { useAppStore } from '../../store/useAppStore'
import { cancelAllTweens, isTweenActive } from '../../utils/tween'
import { KaTeXBlock } from '../common/KaTeXBlock'
import { MathText } from '../common/MathText'

type DockTab = 'story' | 'challenge' | 'glossary' | 'notes'

function renderNotesWithLatex(text: string): React.ReactNode {
  const blocks = text.split(/(\$\$[\s\S]+?\$\$)/g)
  return blocks.map((blk, bi) => {
    if (blk.startsWith('$$') && blk.endsWith('$$') && blk.length > 4) {
      return (
        <div key={`b-${bi}`} className="my-1 overflow-x-auto">
          <KaTeXBlock math={blk.slice(2, -2).trim()} displayMode />
        </div>
      )
    }
    const inlineParts = blk.split(/(\$[^$\n]+?\$)/g)
    return (
      <span key={`b-${bi}`} className="whitespace-pre-wrap">
        {inlineParts.map((part, pi) => {
          if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
            return <KaTeXBlock key={`i-${pi}`} math={part.slice(1, -1)} />
          }
          return <React.Fragment key={`i-${pi}`}>{part}</React.Fragment>
        })}
      </span>
    )
  })
}

interface StoryChallengeBarProps {
  module: MathModuleContract
}

export const StoryChallengeBar: React.FC<StoryChallengeBarProps> = ({ module }) => {
  const storyBarOpen = useAppStore((s) => s.storyBarOpen)
  const toggleStoryBar = useAppStore((s) => s.toggleStoryBar)
  const setHoveredTermId = useAppStore((s) => s.setHoveredTermId)
  const setPracticeDrawerOpen = useAppStore((s) => s.setPracticeDrawerOpen)
  const completedChallengeIds = useAppStore((s) => s.completedChallengeIds)
  const markChallengeSolved = useAppStore((s) => s.markChallengeSolved)
  const studyNotes = useAppStore((s) => s.studyNotes)
  const setStudyNote = useAppStore((s) => s.setStudyNote)

  const pack = useMemo(() => getInteractivePack(module.id), [module.id])
  const moduleProblems = useMemo(() => getProblemsForModule(module.id), [module.id])

  const storySteps = useMemo<StoryStepSpec[]>(() => {
    if (pack?.storySteps && pack.storySteps.length > 0) return pack.storySteps
    return [
      {
        id: `${module.id}-intro`,
        title: 'Big idea',
        body: module.beginnerSummary,
      },
      ...module.guidedSteps.slice(0, 4).map((gs, idx) => ({
        id: gs.id,
        title: `Step ${idx + 1}`,
        body: gs.prompt,
      })),
    ]
  }, [pack, module])

  const challenges = pack?.challenges ?? []

  const [tab, setTab] = useState<DockTab>('story')
  const [stepIdx, setStepIdx] = useState(0)
  const [autoPlaying, setAutoPlaying] = useState(false)
  const [challengeIdx, setChallengeIdx] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [tick, setTick] = useState(0)
  const [userInteracted, setUserInteracted] = useState(false)
  const [selectedGlossaryIdx, setSelectedGlossaryIdx] = useState(0)
  const [previewNotes, setPreviewNotes] = useState(false)
  const [justSolved, setJustSolved] = useState(false)
  const applyingRef = useRef(false)
  const prevPassedRef = useRef(false)

  useEffect(() => {
    cancelAllTweens()
    setTab('story')
    setStepIdx(0)
    setAutoPlaying(false)
    setChallengeIdx(0)
    setShowHint(false)
    setUserInteracted(false)
    setSelectedGlossaryIdx(0)
    setJustSolved(false)
    prevPassedRef.current = false
    setTick((n) => n + 1)
    return () => {
      cancelAllTweens()
    }
  }, [module.id])

  useEffect(() => {
    if (!pack?.subscribe) return
    return pack.subscribe(() => {
      if (!applyingRef.current && !isTweenActive()) {
        setUserInteracted(true)
      }
      setTick((n) => n + 1)
    })
  }, [pack])

  useEffect(() => {
    if (!autoPlaying || tab !== 'story' || storySteps.length <= 1) return
    const timer = window.setInterval(() => {
      setStepIdx((cur) => {
        const next = (cur + 1) % storySteps.length
        const step = storySteps[next]
        applyingRef.current = true
        step.applyState?.()
        setHoveredTermId(step.highlightTermId ?? null)
        setUserInteracted(false)
        window.setTimeout(() => {
          applyingRef.current = false
        }, 60)
        return next
      })
    }, 4500)
    return () => window.clearInterval(timer)
  }, [autoPlaying, tab, storySteps, setHoveredTermId])

  const goToStep = (idx: number) => {
    const safeIdx = ((idx % storySteps.length) + storySteps.length) % storySteps.length
    setStepIdx(safeIdx)
    setAutoPlaying(false)
    setUserInteracted(false)
    const step = storySteps[safeIdx]
    applyingRef.current = true
    step.applyState?.()
    setHoveredTermId(step.highlightTermId ?? null)
    window.setTimeout(() => {
      applyingRef.current = false
    }, 60)
  }

  const liveNarration = useMemo(() => {
    if (!pack?.liveNarration) return null
    return pack.liveNarration()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pack, tick])

  const activeChallenge = challenges[challengeIdx] ?? null
  const challengeCheck = useMemo<VisualChallengeCheck | null>(() => {
    if (!activeChallenge) return null
    return activeChallenge.check()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChallenge, tick])

  useEffect(() => {
    const passed = Boolean(challengeCheck?.passed)
    if (tab === 'challenge' && activeChallenge && passed && !prevPassedRef.current) {
      setJustSolved(true)
      const t = window.setTimeout(() => setJustSolved(false), 750)
      if (!completedChallengeIds[activeChallenge.id]) {
        markChallengeSolved(activeChallenge.id, true)
      }
      prevPassedRef.current = passed
      return () => window.clearTimeout(t)
    }
    prevPassedRef.current = passed
    if (tab === 'challenge' && activeChallenge && passed && !completedChallengeIds[activeChallenge.id]) {
      markChallengeSolved(activeChallenge.id, true)
    }
  }, [tab, activeChallenge, challengeCheck?.passed, completedChallengeIds, markChallengeSolved])

  const solvedChallengeCount = challenges.filter((c) => completedChallengeIds[c.id]).length

  if (!storyBarOpen) {
    return (
      <div className="shrink-0 px-3 py-1.5 border-t border-[#1a1a1a] bg-black flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleStoryBar}
          className="h-7 px-3 rounded-full border border-[#242424] bg-[#080808] hover:border-[#525252] inline-flex items-center gap-1.5 text-[12px] text-[#d4d4d4] hover:text-white cursor-pointer transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#a3a3a3]" />
          <span>{UI_TEXT.storyIntuition}</span>
          {challenges.length > 0 && (
            <span className="font-mono-num text-[11px] text-[#d4d4d4]">
              {solvedChallengeCount}/{challenges.length}
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-[#8a8a8a]" />
        </button>

        {moduleProblems.length > 0 && (
          <button
            type="button"
            onClick={() => setPracticeDrawerOpen(true)}
            className="h-7 px-2.5 rounded border border-[#242424] text-[12px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            {UI_TEXT.practice} ({moduleProblems.length})
          </button>
        )}
      </div>
    )
  }

  const activeStep = storySteps[stepIdx] ?? storySteps[0]
  const activeGlossary = module.glossary[selectedGlossaryIdx] ?? module.glossary[0]

  return (
    <div className="relative shrink-0 border-t border-[#1a1a1a] bg-[#050505] px-3 py-1.5 space-y-1.5">
      {autoPlaying && tab === 'story' && storySteps.length > 1 && (
        <div
          key={`ap-${stepIdx}`}
          className="absolute top-0 left-0 right-0 h-[2px] bg-white anim-autoplay-bar pointer-events-none"
        />
      )}
      {/* Slim Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0 max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTab('story')}
            className="h-7 px-2.5 rounded inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'story' ? '#1a1a1a' : 'transparent',
              color: tab === 'story' ? '#ffffff' : '#8a8a8a',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{UI_TEXT.storyTab}</span>
          </button>

          {challenges.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTab('challenge')
                setShowHint(false)
                applyingRef.current = true
                challenges[challengeIdx]?.setup?.()
                window.setTimeout(() => {
                  applyingRef.current = false
                  setTick((n) => n + 1)
                }, 40)
              }}
              className="h-7 px-2.5 rounded inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: tab === 'challenge' ? '#1a1a1a' : 'transparent',
                color: tab === 'challenge' ? '#ffffff' : '#8a8a8a',
              }}
            >
              <Target className="w-3.5 h-3.5" />
              <span>{UI_TEXT.challengeTab}</span>
              <span className="font-mono-num text-[11px] text-[#a3a3a3]">
                {solvedChallengeCount}/{challenges.length}
              </span>
            </button>
          )}

          {module.glossary.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('glossary')}
              className="h-7 px-2.5 rounded inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
              style={{
                backgroundColor: tab === 'glossary' ? '#1a1a1a' : 'transparent',
                color: tab === 'glossary' ? '#ffffff' : '#8a8a8a',
              }}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{UI_TEXT.glossaryTab}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('notes')}
            className="h-7 px-2.5 rounded inline-flex items-center gap-1.5 text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0"
            style={{
              backgroundColor: tab === 'notes' ? '#1a1a1a' : 'transparent',
              color: tab === 'notes' ? '#ffffff' : '#8a8a8a',
            }}
          >
            <FilePenLine className="w-3.5 h-3.5" />
            <span>{UI_TEXT.notesTab}</span>
            {(studyNotes[module.id] ?? '').trim().length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
            )}
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {tab === 'story' && storySteps.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goToStep(stepIdx - 1)}
                aria-label="Previous step"
                className="h-7 px-2 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[12px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{UI_TEXT.prev}</span>
              </button>
              <div className="hidden sm:flex items-center gap-0.5">
                {storySteps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(idx)}
                    title={s.title}
                    className="h-7 min-w-[26px] px-1 rounded font-mono-num text-[11.5px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: idx === stepIdx && !userInteracted ? '#ffffff' : '#111111',
                      color: idx === stepIdx && !userInteracted ? '#000000' : '#a3a3a3',
                      border: '1px solid #242424',
                    }}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => goToStep(stepIdx + 1)}
                aria-label={UI_TEXT.nextLabel}
                className="h-7 px-2 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[12px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
              >
                <span className="hidden sm:inline">{UI_TEXT.nextLabel}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlaying((p) => !p)}
                className="h-7 px-2.5 rounded border inline-flex items-center gap-1 text-[12px] cursor-pointer transition-colors"
                style={{
                  borderColor: autoPlaying ? '#ffffff' : '#242424',
                  backgroundColor: autoPlaying ? '#ffffff' : 'transparent',
                  color: autoPlaying ? '#000000' : '#a3a3a3',
                }}
              >
                {autoPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden md:inline">{autoPlaying ? UI_TEXT.pause : UI_TEXT.autoPlay}</span>
              </button>
            </div>
          )}

          {tab === 'challenge' && challenges.length > 1 && (
            <div className="flex items-center gap-1">
              {challenges.map((ch, idx) => {
                const isDone = Boolean(completedChallengeIds[ch.id])
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setChallengeIdx(idx)
                      setShowHint(false)
                      applyingRef.current = true
                      ch.setup?.()
                      window.setTimeout(() => {
                        applyingRef.current = false
                        setTick((n) => n + 1)
                      }, 40)
                    }}
                    className="h-6.5 min-w-[26px] px-1.5 rounded font-mono-num text-[11.5px] inline-flex items-center justify-center gap-0.5 cursor-pointer border"
                    style={{
                      backgroundColor: idx === challengeIdx ? '#ffffff' : '#0a0a0a',
                      borderColor: isDone ? '#a3a3a3' : idx === challengeIdx ? '#ffffff' : '#242424',
                      color: idx === challengeIdx ? '#000000' : isDone ? '#ffffff' : '#8a8a8a',
                    }}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                  </button>
                )
              })}
            </div>
          )}

          <button
            type="button"
            onClick={toggleStoryBar}
            title={UI_TEXT.collapse}
            aria-label={UI_TEXT.collapse}
            className="h-6.5 w-6.5 rounded flex items-center justify-center text-[#8a8a8a] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Slim Body Row */}
      {tab === 'story' && (
        <div
          key={userInteracted ? 'live' : activeStep.id}
          className="text-[13px] leading-snug text-[#d4d4d4] flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-h-[1.6rem] anim-panel-reveal"
        >
          {userInteracted && liveNarration ? (
            <>
              <span className="shrink-0 inline-flex items-center px-1.5 py-0.5 rounded border border-[#333333] bg-[#141414] text-white font-mono-num text-[10.5px]">
                {UI_TEXT.liveState}
              </span>
              <span className="min-w-0">
                <MathText text={liveNarration} />
              </span>
            </>
          ) : (
            <>
              <span className="font-semibold text-white">
                <MathText text={activeStep.title} />:
              </span>
              <span className="min-w-0 text-[#c7c7c7]">
                <MathText text={activeStep.body} />
              </span>
            </>
          )}
        </div>
      )}

      {tab === 'challenge' && activeChallenge && challengeCheck && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] leading-snug">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0 flex-1">
              <span
                className={`shrink-0 px-2 py-0.5 rounded font-mono-num text-[11px] border ${
                  justSolved ? 'anim-solve-pulse' : ''
                }`}
                style={{
                  borderColor: challengeCheck.passed ? '#83c16766' : '#404040',
                  backgroundColor: challengeCheck.passed ? '#83c1671a' : '#141414',
                  color: challengeCheck.passed ? '#83c167' : '#e5e5e5',
                }}
              >
                {challengeCheck.passed ? UI_TEXT.solved : UI_TEXT.goalLabel}
              </span>
              <span className="text-white font-medium">
                <MathText text={activeChallenge.title} />:
              </span>
              <span className="text-[#c7c7c7] min-w-0">
                <MathText text={activeChallenge.goal} />
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="h-6.5 px-2 rounded border border-[#242424] inline-flex items-center gap-1 text-[11.5px] text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer"
              >
                <Lightbulb className="w-3 h-3" />
                <span>{showHint ? UI_TEXT.hideHint : UI_TEXT.hint}</span>
              </button>
              {activeChallenge.solve && (
                <button
                  type="button"
                  onClick={() => {
                    applyingRef.current = true
                    activeChallenge.solve?.()
                    window.setTimeout(() => {
                      applyingRef.current = false
                      setTick((n) => n + 1)
                    }, 40)
                  }}
                  className="h-6.5 px-2 rounded border border-[#3a3a3a] bg-[#141414] inline-flex items-center gap-1 text-[11.5px] text-white hover:bg-[#222222] cursor-pointer"
                >
                  <Wand2 className="w-3 h-3" />
                  <span>{UI_TEXT.showMe}</span>
                </button>
              )}
              {activeChallenge.setup && (
                <button
                  type="button"
                  onClick={() => {
                    applyingRef.current = true
                    activeChallenge.setup?.()
                    setShowHint(false)
                    window.setTimeout(() => {
                      applyingRef.current = false
                      setTick((n) => n + 1)
                    }, 40)
                  }}
                  title={UI_TEXT.reset}
                  className="h-6.5 w-6.5 rounded border border-[#242424] flex items-center justify-center text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px]">
            <div className="w-24 h-1.5 rounded-full bg-[#1a1a1a] overflow-hidden shrink-0">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.round(
                    Math.max(0, Math.min(1, challengeCheck.passed ? 1 : (challengeCheck.progress ?? 0))) * 100,
                  )}%`,
                  backgroundColor: challengeCheck.passed ? '#83c167' : '#ffffff',
                }}
              />
            </div>
            <span style={{ color: challengeCheck.passed ? '#83c167' : '#a3a3a3' }}>
              <MathText text={challengeCheck.status} />
            </span>
            {showHint && (
              <span className="text-[#d4d4d4] border-l border-[#2a2a2a] pl-2">
                <MathText text={activeChallenge.hint} />
              </span>
            )}
          </div>
        </div>
      )}

      {tab === 'glossary' && activeGlossary && (
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] leading-snug">
          <div className="flex flex-wrap items-center gap-1.5">
            {module.glossary.map((g, idx) => (
              <button
                key={g.term}
                type="button"
                onClick={() => setSelectedGlossaryIdx(idx)}
                className="px-2.5 py-0.5 rounded-full border text-[12px] cursor-pointer transition-colors"
                style={{
                  borderColor: idx === selectedGlossaryIdx ? '#ffffff' : '#242424',
                  backgroundColor: idx === selectedGlossaryIdx ? '#ffffff' : '#0a0a0a',
                  color: idx === selectedGlossaryIdx ? '#000000' : '#a3a3a3',
                }}
              >
                {g.symbol ? <KaTeXBlock math={g.symbol} throttleMs={0} /> : <MathText text={g.term} />}
              </button>
            ))}
          </div>
          <span className="text-[#d4d4d4] pl-1">
            <MathText text={activeGlossary.plainEnglish} />
          </span>
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#8a8a8a]">
            <span>{UI_TEXT.notesSaved}</span>
            <button
              type="button"
              onClick={() => setPreviewNotes((p) => !p)}
              className="h-6.5 px-2.5 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[#d4d4d4] hover:text-white cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>{previewNotes ? UI_TEXT.writeLabel : UI_TEXT.previewLabel}</span>
            </button>
          </div>
          {previewNotes ? (
            <div className="min-h-[54px] max-h-[120px] overflow-y-auto px-3 py-2 rounded border border-[#1f1f1f] bg-[#040404] text-[13px] text-[#e5e5e5] leading-relaxed">
              {(studyNotes[module.id] ?? '').trim()
                ? renderNotesWithLatex(studyNotes[module.id])
                : <span className="text-[#8a8a8a]">{UI_TEXT.notesPlaceholder}</span>}
            </div>
          ) : (
            <textarea
              rows={2}
              value={studyNotes[module.id] ?? ''}
              onChange={(e) => setStudyNote(module.id, e.target.value)}
              placeholder={UI_TEXT.notesPlaceholder}
              className="w-full px-3 py-2 rounded border border-[#242424] bg-[#040404] text-[13px] text-white placeholder:text-[#8a8a8a] outline-none focus:border-white resize-y"
            />
          )}
        </div>
      )}
    </div>
  )
}
