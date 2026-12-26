import React from 'react'
import { create } from 'zustand'
import type { MathModuleContract } from '../../types/curriculum'
import { KaTeXBlock } from '../../components/common/KaTeXBlock'

type FormulaId = 'demorgan' | 'contrapositive' | 'tautology' | 'xor'

const FORMULAS: {
  id: FormulaId
  label: string
  latex: string
  verdict: string
  eval: (p: boolean, q: boolean) => boolean
  lhs: (p: boolean, q: boolean) => boolean
  rhs: (p: boolean, q: boolean) => boolean
  lhsLabel: string
  rhsLabel: string
}[] = [
  {
    id: 'demorgan',
    label: "De Morgan's Law",
    latex: '\\neg(p \\land q) \\equiv (\\neg p) \\lor (\\neg q)',
    verdict: 'TAUTOLOGY (Equivalence)',
    lhsLabel: '¬(p ∧ q)',
    rhsLabel: '¬p ∨ ¬q',
    lhs: (p, q) => !(p && q),
    rhs: (p, q) => !p || !q,
    eval: (p, q) => !(p && q) === (!p || !q),
  },
  {
    id: 'contrapositive',
    label: 'Contrapositive Equivalence',
    latex: '(p \\to q) \\equiv (\\neg q \\to \\neg p)',
    verdict: 'TAUTOLOGY (Equivalence)',
    lhsLabel: 'p → q',
    rhsLabel: '¬q → ¬p',
    lhs: (p, q) => !p || q,
    rhs: (p, q) => q || !p,
    eval: (p, q) => (!p || q) === (q || !p),
  },
  {
    id: 'tautology',
    label: 'Modus Ponens Tautology',
    latex: '((p \\to q) \\land p) \\to q',
    verdict: 'TAUTOLOGY (Always True)',
    lhsLabel: '(p → q) ∧ p',
    rhsLabel: 'q',
    lhs: (p, q) => (!p || q) && p,
    rhs: (_p, q) => q,
    eval: (p, q) => !((!p || q) && p) || q,
  },
  {
    id: 'xor',
    label: 'Exclusive OR (Contingency)',
    latex: 'p \\oplus q \\equiv (p \\lor q) \\land \\neg(p \\land q)',
    verdict: 'CONTINGENCY',
    lhsLabel: 'p ⊕ q',
    rhsLabel: 'p ∧ q',
    lhs: (p, q) => p !== q,
    rhs: (p, q) => p && q,
    eval: (p, q) => p !== q,
  },
]

const useLogicStore = create<{ id: FormulaId; setId: (id: FormulaId) => void }>((set) => ({
  id: 'demorgan',
  setId: (id) => set({ id }),
}))

const LogicCanvas: React.FC = () => {
  const { id } = useLogicStore()
  const f = FORMULAS.find((x) => x.id === id) ?? FORMULAS[0]
  const rows: [boolean, boolean][] = [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ]

  return (
    <div className="flex-1 flex flex-col justify-center p-6 space-y-5">
      <div className="text-center space-y-1">
        <KaTeXBlock math={f.latex} displayMode throttleMs={0} />
        <div className="font-mono-num text-[11px] text-[#83C167]">{f.verdict}</div>
      </div>

      <div className="max-w-lg w-full mx-auto overflow-hidden rounded-lg border" style={{ borderColor: '#1f1f1f' }}>
        <table className="w-full text-center font-mono-num text-xs">
          <thead className="border-b" style={{ borderColor: '#1f1f1f', backgroundColor: '#080808' }}>
            <tr>
              <th className="py-2.5 text-[#58C4DD]">p</th>
              <th className="py-2.5 text-[#F4D03F]">q</th>
              <th className="py-2.5 text-[#a3a3a3]">{f.lhsLabel}</th>
              <th className="py-2.5 text-[#a3a3a3]">{f.rhsLabel}</th>
              <th className="py-2.5 text-[#83C167]">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: '#141414' }}>
            {rows.map(([p, q], i) => {
              const res = f.eval(p, q)
              return (
                <tr key={i}>
                  <td className="py-2.5 text-white">{p ? 'T' : 'F'}</td>
                  <td className="py-2.5 text-white">{q ? 'T' : 'F'}</td>
                  <td className="py-2.5 text-[#d4d4d4]">{f.lhs(p, q) ? 'T' : 'F'}</td>
                  <td className="py-2.5 text-[#d4d4d4]">{f.rhs(p, q) ? 'T' : 'F'}</td>
                  <td className="py-2.5 font-semibold" style={{ color: res ? '#83C167' : '#FC6255' }}>
                    {res ? 'T' : 'F'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const LogicControls: React.FC = () => {
  const { id, setId } = useLogicStore()
  return (
    <div className="space-y-2">
      <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#666666]">
        Logical Law
      </div>
      {FORMULAS.map((f) => (
        <button
          key={f.id}
          type="button"
          onClick={() => setId(f.id)}
          className="w-full px-3 py-2 rounded border text-left text-[12px] cursor-pointer"
          style={{
            borderColor: id === f.id ? '#ffffff' : '#1f1f1f',
            backgroundColor: id === f.id ? '#141414' : '#000000',
            color: id === f.id ? '#ffffff' : '#a3a3a3',
          }}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}

export const PropositionalLogicModule: MathModuleContract = {
  id: 'propositional-logic',
  courseCode: 'MI3010E',
  title: 'Propositional Logic & Truth Tables',
  kind: 'algebraic-lab',
  beginnerSummary:
    'Verify tautologies, De Morgan’s laws, and proof rules (contrapositive, modus ponens) by evaluating every truth assignment systematically.',
  formulaAnatomy: {
    title: 'Implication Equivalence',
    fullLatex:
      '(\\textcolor{#58C4DD}{p} \\to \\textcolor{#F4D03F}{q}) \\equiv (\\neg \\textcolor{#58C4DD}{p}) \\lor \\textcolor{#F4D03F}{q} \\equiv (\\neg \\textcolor{#F4D03F}{q} \\to \\neg \\textcolor{#58C4DD}{p})',
    terms: [
      { id: 'pl-p', latex: 'p', color: 'blue', label: 'Hypothesis', meaning: 'If p is false, the implication p → q is vacuously true.' },
      { id: 'pl-q', latex: 'q', color: 'yellow', label: 'Conclusion', meaning: 'Must be true whenever p is true.' },
    ],
  },
  guidedSteps: [
    { id: 'pl-1', prompt: 'Check the Contrapositive truth table and verify both columns match identically.', hint: 'Proving ¬q → ¬p is always logically identical to proving p → q.' },
  ],
  glossary: [
    { term: 'Tautology', plainEnglish: 'Compound statement that evaluates to True under every row of the truth table.' },
    { term: 'Contradiction', plainEnglish: 'Compound statement that evaluates to False under every assignment.' },
  ],
  theoryLatex: ['\\neg(p\\land q) \\equiv \\neg p \\lor \\neg q', '\\neg(\\forall x\\,P(x)) \\equiv \\exists x\\,\\neg P(x)'],
  hypotheses: ['Classical Boolean logic assumes the Law of Excluded Middle (p ∨ ¬p).'],
  CanvasComponent: LogicCanvas,
  ControlsComponent: LogicControls,
}
