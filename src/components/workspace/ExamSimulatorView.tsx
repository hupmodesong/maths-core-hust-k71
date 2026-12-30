import React from 'react'
import { Clock } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

export const ExamSimulatorView: React.FC = () => {
  const { setViewMode, openModulePractice } = useAppStore()

  return (
    <div className="flex-1 overflow-y-auto bg-black px-4 sm:px-6 py-12 flex items-center justify-center">
      <div className="w-full max-w-[540px] rounded-lg border border-[#242424] bg-[#060606] p-6 sm:p-8 space-y-5">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded border border-[#333333] bg-[#111111] text-[#d4d4d4] font-mono-num text-[11.5px] font-medium">
          <Clock className="w-3.5 h-3.5 text-[#a3a3a3]" />
          <span>Unfinished</span>
        </div>

        <div className="space-y-2">
          <h2 className="text-[22px] font-semibold text-white leading-tight">
            Mock Exam Simulator
          </h2>
          <p className="text-[14.5px] text-[#a3a3a3] leading-relaxed">
            The Mock Exam Simulator is unfinished and currently being rebuilt to match real HUST
            exam difficulty, pacing, and grading rigor. Use lesson practice inside each module in
            the meantime.
          </p>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setViewMode('overview')}
            className="h-9.5 px-4 rounded-md bg-white text-black text-[13px] font-semibold cursor-pointer hover:opacity-90 transition-opacity"
          >
            Browse Courses
          </button>
          <button
            type="button"
            onClick={() => openModulePractice()}
            className="h-9.5 px-4 rounded-md border border-[#2a2a2a] bg-black text-[#e5e5e5] hover:text-white hover:border-[#444444] text-[13px] font-medium cursor-pointer transition-colors"
          >
            Open Lesson Practice
          </button>
        </div>
      </div>
    </div>
  )
}
