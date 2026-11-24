
'use client';

import { useEffect } from 'react';
import { Sidebar } from './Sidebar';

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
  // Prevent background scrolling while the drawer is open.
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  // Close the drawer with Escape.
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
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close navigation menu"
        tabIndex={isOpen ? 0 : -1}
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-[#263B32]/25 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none md:hidden ${
          isOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-modal={isOpen ? 'true' : undefined}
        aria-label="Mobile navigation"
        aria-hidden={!isOpen}
        className={`fixed bottom-0 left-0 top-16 z-40 w-64 border-r border-[#E5E3D9] bg-[#FFFDF8] shadow-[8px_0_30px_rgba(38,59,50,0.06)] transition-transform duration-200 ease-out motion-reduce:transition-none md:hidden ${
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
