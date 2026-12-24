import React from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ModuleErrorBoundaryProps {
  children: React.ReactNode
  scopeLabel?: string
}

interface ModuleErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ModuleErrorBoundary extends React.Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  constructor(props: ModuleErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, errorMessage: '' }
  }

  static getDerivedStateFromError(error: Error): ModuleErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error',
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex-1 flex items-center justify-center p-6">
          <div
            className="max-w-md w-full rounded-xl border p-5 space-y-3 shadow-sm"
            style={{
              backgroundColor: 'var(--bg-panel)',
              borderColor: 'var(--hl-rose)',
            }}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" style={{ color: 'var(--hl-rose)' }} />
              <h2 className="font-mono-num text-xs font-semibold uppercase tracking-wider">
                {this.props.scopeLabel ? `${this.props.scopeLabel} Error` : 'Module Render Error'}
              </h2>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--fg-secondary)' }}>
              This visualization hit an unexpected error (e.g. WebGL context loss or invalid numeric input).
            </p>
            <div
              className="rounded border px-2.5 py-1.5 font-mono-num text-[11px] overflow-x-auto"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-grid)',
                color: 'var(--hl-rose)',
              }}
            >
              {this.state.errorMessage}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono-num text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--hl-sky)',
                color: 'var(--hl-on-accent)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reload Module</span>
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
