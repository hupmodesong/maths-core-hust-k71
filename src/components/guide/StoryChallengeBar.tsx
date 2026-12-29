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
import { UI_TEXT, pickText } from '../../data/i18n'
import { getGlossaryMeaning, getModuleIntuition } from '../../data/viTranslations'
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
  const language = useAppStore((s) => s.language)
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
    const base: StoryStepSpec[] = [
      {
        id: `${module.id}-intro`,
        title: { en: 'Big idea', vi: 'Ý tưởng chính' },
        body: {
          en: module.beginnerSummary,
          vi: getModuleIntuition(module, 'vi'),
        },
      },
      ...module.guidedSteps.slice(0, 4).map((gs, idx) => ({
        id: gs.id,
        title: { en: `Step ${idx + 1}`, vi: `Bước ${idx + 1}` },
        body: { en: gs.prompt, vi: gs.prompt },
      })),
    ]
    return base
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

  // Reset per module & cancel any active morph tween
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

  // Subscribe to module Zustand store for live narration & auto-verified challenges
  useEffect(() => {
    if (!pack?.subscribe) return
    return pack.subscribe(() => {
      if (!applyingRef.current && !isTweenActive()) {
        setUserInteracted(true)
      }
      setTick((n) => n + 1)
    })
  }, [pack])

  // Auto-play story steps every 4.5s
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

  // Persist solved status automatically when a visual challenge passes & pulse celebration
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
      <div className="shrink-0 px-3 py-1 border-t border-[#1a1a1a] bg-black flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleStoryBar}
          className="h-6 px-2.5 rounded-full border border-[#242424] bg-[#080808] hover:border-[#58c4dd66] inline-flex items-center gap-1.5 text-[11px] text-[#d4d4d4] hover:text-white cursor-pointer transition-colors"
        >
          <Sparkles className="w-3 h-3 text-[#58c4dd]" />
          <span>{pickText(UI_TEXT.storyIntuition, language)}</span>
          {challenges.length > 0 && (
            <span className="font-mono-num text-[9.5px] text-[#83c167]">
              {solvedChallengeCount}/{challenges.length}
            </span>
          )}
          <ChevronUp className="w-3 h-3 text-[#808080]" />
        </button>

        {moduleProblems.length > 0 && (
          <button
            type="button"
            onClick={() => setPracticeDrawerOpen(true)}
            className="h-6 px-2 rounded border border-[#242424] text-[10.5px] text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            {pickText(UI_TEXT.practice, language)} ({moduleProblems.length})
          </button>
        )}
      </div>
    )
  }

  const activeStep = storySteps[stepIdx] ?? storySteps[0]
  const activeGlossary = module.glossary[selectedGlossaryIdx] ?? module.glossary[0]

  return (
    <div className="relative shrink-0 border-t border-[#1a1a1a] bg-[#050505] px-3 py-1.5 space-y-1">
      {autoPlaying && tab === 'story' && storySteps.length > 1 && (
        <div
          key={`ap-${stepIdx}`}
          className="absolute top-0 left-0 right-0 h-[2px] bg-[#58c4dd] anim-autoplay-bar pointer-events-none"
        />
      )}
      {/* Slim Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => setTab('story')}
            className="h-5.5 px-2 rounded inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: tab === 'story' ? '#191919' : 'transparent',
              color: tab === 'story' ? '#ffffff' : '#808080',
            }}
          >
            <Sparkles className="w-3 h-3 text-[#58c4dd]" />
            <span>{pickText(UI_TEXT.storyTab, language)}</span>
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
              className="h-5.5 px-2 rounded inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === 'challenge' ? '#191919' : 'transparent',
                color: tab === 'challenge' ? '#ffffff' : '#808080',
              }}
            >
              <Target className="w-3 h-3 text-[#f4d03f]" />
              <span>{pickText(UI_TEXT.challengeTab, language)}</span>
              <span
                className="font-mono-num text-[9.5px]"
                style={{
                  color: solvedChallengeCount === challenges.length ? '#83c167' : '#a3a3a3',
                }}
              >
                {solvedChallengeCount}/{challenges.length}
              </span>
            </button>
          )}

          {module.glossary.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('glossary')}
              className="h-5.5 px-2 rounded inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: tab === 'glossary' ? '#191919' : 'transparent',
                color: tab === 'glossary' ? '#ffffff' : '#808080',
              }}
            >
              <BookOpen className="w-3 h-3 text-[#a3a3a3]" />
              <span>{pickText(UI_TEXT.glossaryTab, language)}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setTab('notes')}
            className="h-5.5 px-2 rounded inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer transition-colors"
            style={{
              backgroundColor: tab === 'notes' ? '#191919' : 'transparent',
              color: tab === 'notes' ? '#ffffff' : '#808080',
            }}
          >
            <FilePenLine className="w-3 h-3 text-[#9a72ac]" />
            <span>{pickText(UI_TEXT.notesTab, language)}</span>
            {(studyNotes[module.id] ?? '').trim().length > 0 && (
              <span className="w-1.5 h-1.5 rounded-full bg-[#9a72ac]" />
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
                aria-label={pickText(UI_TEXT.backLabel, language)}
                className="h-6 px-2 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[10.5px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3 h-3" />
                <span>{pickText(UI_TEXT.backLabel, language)}</span>
              </button>
              <div className="hidden sm:flex items-center gap-0.5">
                {storySteps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(idx)}
                    title={pickText(s.title, language)}
                    className="h-6 min-w-[22px] px-1 rounded font-mono-num text-[10px] cursor-pointer transition-colors"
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
                aria-label={pickText(UI_TEXT.nextLabel, language)}
                className="h-6 px-2 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[10.5px] font-medium text-[#d4d4d4] hover:text-white hover:bg-[#141414] cursor-pointer transition-colors"
              >
                <span>{pickText(UI_TEXT.nextLabel, language)}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setAutoPlaying((p) => !p)}
                className="h-6 px-2 rounded border border-[#242424] inline-flex items-center gap-1 text-[10.5px] cursor-pointer hover:bg-[#141414] transition-colors"
                style={{ color: autoPlaying ? '#58c4dd' : '#a3a3a3' }}
              >
                {autoPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span className="hidden md:inline">{pickText(autoPlaying ? UI_TEXT.pause : UI_TEXT.autoPlay, language)}</span>
              </button>
            </div>
          )}

          {tab === 'challenge' && challenges.length > 1 && (
            <div className="flex items-center gap-0.5">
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
                    className="h-5 min-w-[22px] px-1 rounded font-mono-num text-[10px] inline-flex items-center justify-center gap-0.5 cursor-pointer border"
                    style={{
                      backgroundColor: idx === challengeIdx ? '#1d1d1d' : '#0a0a0a',
                      borderColor: isDone ? '#83c16766' : idx === challengeIdx ? '#f4d03f66' : '#242424',
                      color: isDone ? '#83c167' : idx === challengeIdx ? '#ffffff' : '#808080',
                    }}
                  >
                    {isDone ? <Check className="w-2.5 h-2.5" /> : idx + 1}
                  </button>
                )
              })}
            </div>
          )}

          <button
            type="button"
            onClick={toggleStoryBar}
            title={pickText(UI_TEXT.collapse, language)}
            aria-label={pickText(UI_TEXT.collapse, language)}
            className="h-5 w-5 rounded flex items-center justify-center text-[#808080] hover:text-white hover:bg-[#141414] cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Slim Body Row */}
      {tab === 'story' && (
        <div
          key={userInteracted ? 'live' : activeStep.id}
          className="text-[11.5px] leading-snug text-[#d4d4d4] flex items-start gap-2 min-h-[1.6rem] anim-panel-reveal"
        >
          {userInteracted && liveNarration ? (
            <>
              <span className="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#58c4dd1a] text-[#58c4dd] font-mono-num text-[9.5px] mt-0.5">
                {pickText(UI_TEXT.liveState, language)}
              </span>
              <span className="flex-1 min-w-0">
                <MathText text={pickText(liveNarration, language)} />
              </span>
            </>
          ) : (
            <>
              <span className="shrink-0 font-semibold text-white">
                <MathText text={pickText(activeStep.title, language)} />:
              </span>
              <span className="flex-1 min-w-0 text-[#c7c7c7]">
                <MathText text={pickText(activeStep.body, language)} />
              </span>
            </>
          )}
        </div>
      )}

      {tab === 'challenge' && activeChallenge && challengeCheck && (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] leading-snug">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span
                className={`shrink-0 px-1.5 py-0.5 rounded font-mono-num text-[9.5px] border ${
                  justSolved ? 'anim-solve-pulse' : ''
                }`}
                style={{
                  borderColor: challengeCheck.passed ? '#83c16766' : '#f4d03f66',
                  backgroundColor: challengeCheck.passed ? '#83c1671a' : '#f4d03f14',
                  color: challengeCheck.passed ? '#83c167' : '#f4d03f',
                }}
              >
                {challengeCheck.passed
                  ? pickText(UI_TEXT.solved, language)
                  : pickText(UI_TEXT.goalLabel, language)}
              </span>
              <span className="text-white font-medium shrink-0">
                <MathText text={pickText(activeChallenge.title, language)} />:
              </span>
              <span className="text-[#c7c7c7] min-w-0">
                <MathText text={pickText(activeChallenge.goal, language)} />
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="h-5 px-1.5 rounded border border-[#242424] inline-flex items-center gap-1 text-[10px] text-[#f4d03f] hover:bg-[#141414] cursor-pointer"
              >
                <Lightbulb className="w-2.5 h-2.5" />
                <span>{pickText(showHint ? UI_TEXT.hideHint : UI_TEXT.hint, language)}</span>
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
                  className="h-5 px-1.5 rounded border border-[#58c4dd55] bg-[#58c4dd12] inline-flex items-center gap-1 text-[10px] text-[#58c4dd] hover:bg-[#58c4dd22] cursor-pointer"
                >
                  <Wand2 className="w-2.5 h-2.5" />
                  <span>{pickText(UI_TEXT.showMe, language)}</span>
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
                  title={pickText(UI_TEXT.reset, language)}
                  className="h-5 w-5 rounded border border-[#242424] flex items-center justify-center text-[#a3a3a3] hover:text-white hover:bg-[#141414] cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          </div>

          {/* Progress strip + live check status */}
          <div className="flex items-center gap-2 text-[10.5px]">
            <div className="w-24 h-1.5 rounded-full bg-[#1a1a1a] overflow-hidden shrink-0">
              <div
                className="h-full transition-all duration-200"
                style={{
                  width: `${Math.round(
                    Math.max(0, Math.min(1, challengeCheck.passed ? 1 : (challengeCheck.progress ?? 0))) * 100,
                  )}%`,
                  backgroundColor: challengeCheck.passed ? '#83c167' : '#f4d03f',
                }}
              />
            </div>
            <span style={{ color: challengeCheck.passed ? '#83c167' : '#a3a3a3' }}>
              <MathText text={pickText(challengeCheck.status, language)} />
            </span>
            {showHint && (
              <span className="text-[#f4d03f] border-l border-[#2a2a2a] pl-2">
                <MathText text={pickText(activeChallenge.hint, language)} />
              </span>
            )}
          </div>
        </div>
      )}

      {tab === 'glossary' && activeGlossary && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] leading-snug">
          <div className="flex flex-wrap items-center gap-1">
            {module.glossary.map((g, idx) => (
              <button
                key={g.term}
                type="button"
                onClick={() => setSelectedGlossaryIdx(idx)}
                className="px-2 py-0.5 rounded-full border text-[10.5px] cursor-pointer transition-colors"
                style={{
                  borderColor: idx === selectedGlossaryIdx ? '#58c4dd66' : '#242424',
                  backgroundColor: idx === selectedGlossaryIdx ? '#58c4dd16' : '#0a0a0a',
                  color: idx === selectedGlossaryIdx ? '#58c4dd' : '#a3a3a3',
                }}
              >
                {g.symbol ? <KaTeXBlock math={g.symbol} throttleMs={0} /> : <MathText text={g.term} />}
              </button>
            ))}
          </div>
          <span className="text-[#d4d4d4] pl-1">
            <MathText text={getGlossaryMeaning(activeGlossary.term, activeGlossary.plainEnglish, language)} />
          </span>
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-1.5 pt-0.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-[#737373]">
            <span>{pickText(UI_TEXT.notesSaved, language)}</span>
            <button
              type="button"
              onClick={() => setPreviewNotes((p) => !p)}
              className="h-5 px-2 rounded border border-[#242424] bg-[#0a0a0a] inline-flex items-center gap-1 text-[#d4d4d4] hover:text-white cursor-pointer"
            >
              <Eye className="w-2.5 h-2.5" />
              <span>
                {pickText(previewNotes ? UI_TEXT.writeLabel : UI_TEXT.previewLabel, language)}
              </span>
            </button>
          </div>
          {previewNotes ? (
            <div className="min-h-[54px] max-h-[120px] overflow-y-auto px-2.5 py-1.5 rounded border border-[#1f1f1f] bg-[#040404] text-[12px] text-[#e5e5e5] leading-relaxed">
              {(studyNotes[module.id] ?? '').trim()
                ? renderNotesWithLatex(studyNotes[module.id])
                : <span className="text-[#666666]">{pickText(UI_TEXT.notesPlaceholder, language)}</span>}
            </div>
          ) : (
            <textarea
              rows={2}
              value={studyNotes[module.id] ?? ''}
              onChange={(e) => setStudyNote(module.id, e.target.value)}
              placeholder={pickText(UI_TEXT.notesPlaceholder, language)}
              className="w-full px-2.5 py-1.5 rounded border border-[#242424] bg-[#040404] text-[12px] text-white placeholder:text-[#666666] outline-none focus:border-[#9a72ac] resize-y"
            />
          )}
        </div>
      )}
    </div>
  )
}
