import { BarChart3, Compass, Plus, Sprout } from 'lucide-react';
import type { AppView, DataScope } from '../lib/types';

interface HeaderProps {
  activeView: AppView;
  scope: DataScope;
  onChangeView: (view: AppView) => void;
  onOpenReport: () => void;
}

export function Header({ activeView, scope, onChangeView, onOpenReport }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-line bg-paper/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeView('explore')}
          className="flex items-center gap-2.5 text-left group"
          aria-label="CommonGround home"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-forest text-white">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-serif text-lg font-semibold tracking-tight text-ink sm:text-xl">
              CommonGround
            </span>
            <span className="hidden text-[11px] text-ink-subtle sm:block">
              Small Ideas, Meaningful Impact
            </span>
          </span>
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => onChangeView('explore')}
            aria-current={activeView === 'explore' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeView === 'explore'
                ? 'bg-stone-soft text-ink'
                : 'text-ink-muted hover:bg-stone-soft/60 hover:text-ink'
            }`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Explore</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeView('impact')}
            aria-current={activeView === 'impact' ? 'page' : undefined}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              activeView === 'impact'
                ? 'bg-stone-soft text-ink'
                : 'text-ink-muted hover:bg-stone-soft/60 hover:text-ink'
            }`}
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>Impact</span>
          </button>

          <button
            type="button"
            onClick={onOpenReport}
            className="ml-1 inline-flex items-center gap-1.5 rounded-lg bg-forest px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-forest-hover sm:ml-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Report Problem</span>
            <span className="sm:hidden">Report</span>
          </button>
        </nav>
      </div>

      {scope === 'sample' && (
        <div className="border-t border-demo-border bg-demo-bg">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-1.5 text-xs text-demo sm:px-6">
            <span className="font-medium">
              Demo preview active — viewing clearly labeled sample data (excluded from live submissions and impact stats).
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
