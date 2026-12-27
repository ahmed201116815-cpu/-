import { useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { TOOL_HELP_MAP, type ToolHelpId } from '../data/toolHelp';

export function ToolHelpCard({
  toolId,
  onClose,
  compact = false,
}: {
  toolId: ToolHelpId;
  onClose?: () => void;
  compact?: boolean;
}) {
  const entry = TOOL_HELP_MAP[toolId];
  return (
    <div
      data-interactive="true"
      className={`rounded-2xl bg-slate-900/95 dark:bg-[#0D1117]/95 text-slate-100 border border-slate-700 shadow-2xl text-right ${
        compact ? 'p-2.5 text-[10.5px]' : 'p-3 text-[11px]'
      } leading-relaxed space-y-1`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-700/80">
        <span className="font-bold text-amber-300">{entry.title}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الشرح"
            className="w-5 h-5 rounded-md flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <div>
        <span className="font-bold text-sky-300">بتشتغل إزاي: </span>
        <span>{entry.howItWorks}</span>
      </div>
      <div>
        <span className="font-bold text-emerald-300">هركب فيها إيه: </span>
        <span>{entry.whatToConnect}</span>
      </div>
      <div>
        <span className="font-bold text-orange-300">إزاي أستخدمها: </span>
        <span>{entry.howToUse}</span>
      </div>
    </div>
  );
}

export function ToolHelpButton({
  toolId,
  placement = 'top',
  className = '',
}: {
  toolId: ToolHelpId;
  placement?: 'top' | 'bottom' | 'right' | 'left';
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  const posClass =
    placement === 'bottom'
      ? 'top-full mt-2 right-0'
      : placement === 'right'
      ? 'left-full ml-2 bottom-0'
      : placement === 'left'
      ? 'right-full mr-2 bottom-0'
      : 'bottom-full mb-2 right-0';

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} data-interactive="true">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        title="معلومة سريعة"
        aria-label={`معلومة عن ${TOOL_HELP_MAP[toolId].title}`}
        className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
          open
            ? 'bg-[#C2521D] text-white'
            : 'bg-slate-200/80 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-[#C2521D] hover:text-white'
        }`}
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
            }}
          />
          <div className={`absolute z-50 w-64 max-w-[82vw] ${posClass}`}>
            <ToolHelpCard toolId={toolId} onClose={() => setOpen(false)} />
          </div>
        </>
      )}
    </span>
  );
}
