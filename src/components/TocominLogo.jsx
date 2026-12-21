export default function TocominLogo({ className = "" }) {
  return (
    <svg
      className={`tocomin-mark ${className}`}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M7 5.5h18a3.5 3.5 0 0 1 3.5 3.5v11a3.5 3.5 0 0 1-3.5 3.5h-9l-6.5 4v-4H7A3.5 3.5 0 0 1 3.5 20V9A3.5 3.5 0 0 1 7 5.5Z"
        fill="#FFD400"
        stroke="#1F1D18"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M15.9 10v10M12.5 13.2h6.8" stroke="#1F1D18" strokeWidth="2.3" strokeLinecap="round" />
      <path d="m24.8 3.3.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="#1F1D18" />
    </svg>
  );
}
