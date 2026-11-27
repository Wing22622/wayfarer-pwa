import { type ReactNode } from 'react';
import { motion, useDragControls, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  title: string;
  titleIcon?: ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  closeLabel?: string;
  children: ReactNode;
}

export function BottomSheet({
  title,
  titleIcon,
  maxWidthClass = 'max-w-md',
  onClose,
  closeLabel = 'Close',
  children,
}: BottomSheetProps) {
  const dragControls = useDragControls();

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      onClose();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      onClick={onClose}
      className="fixed inset-0 z-[1200] flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 35, mass: 0.85 }}
        drag="y"
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.45 }}
        onDragEnd={handleDragEnd}
        onClick={(e) => e.stopPropagation()}
        className={`pop-card flex max-h-[84dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-3xl border-2 border-b-0 border-slate-200 bg-white shadow-2xl will-change-transform sm:rounded-3xl sm:border-b-2 dark:border-slate-700 dark:bg-slate-900`}
      >
        {/* Drag handle + header (swipe down here to dismiss) */}
        <div
          onPointerDown={(e) => dragControls.start(e)}
          className="shrink-0 cursor-grab touch-none select-none border-b-2 border-slate-100 px-5 pb-3.5 pt-2.5 active:cursor-grabbing dark:border-slate-800"
        >
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-slate-300 dark:bg-slate-600" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {titleIcon}
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {title}
              </h2>
            </div>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label={closeLabel}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="thin-scrollbar flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}
