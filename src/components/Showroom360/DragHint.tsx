/** Minimal interaction hint. A soft, borderless dark feather sits over the static blurred patch in the 360 frames and carries the hint. */
export function DragHint() {
  return (
    <div className="drag-hint" aria-hidden="true">
      <svg className="drag-hint-hand" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10" />
        <path d="M12 10V4.5a1.5 1.5 0 0 1 3 0V11" />
        <path d="M15 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6.5 7-2.6 0-4.1-1.1-5.4-3.2L3.6 14a1.6 1.6 0 0 1 2.6-1.8L9 15V9.5a1.5 1.5 0 0 1 3 0" />
      </svg>
      <span className="drag-hint-title">Drag to Explore</span>
      <span className="drag-hint-sub">Discover every angle.</span>
    </div>
  );
}
