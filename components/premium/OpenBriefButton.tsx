"use client";

import { OPEN_BRIEF } from "./BriefDialog";

/** Opens the project brief dialog from server components. */
export function OpenBriefButton({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_BRIEF))}>
      {children}
    </button>
  );
}
