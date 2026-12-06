
'use client';

import { useEffect } from 'react';
import { Sidebar } from './ui/Sidebar';

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  counts?: Record<string, number>;
}

export function MobileDrawer({
  isOpen,
  onClose,
  counts,
}: MobileDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation menu"
        tabIndex={isOpen ? 0 : -1}
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-ink/20 backdrop-blur-sm transition-opacity duration-200 md:hidden ${
          isOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal={isOpen ? 'true' : undefined}
        aria-label="Mobile navigation"
        aria-hidden={!isOpen}
        className={`fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-line bg-white shadow-soft transition-transform duration-200 ease-out md:hidden ${
          isOpen
            ? 'pointer-events-auto translate-x-0'
            : 'pointer-events-none -translate-x-full'
        }`}
      >
        <Sidebar counts={counts} />
      </aside>
    </>
  );
}
