export function NexusLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="5"
        className="stroke-line-strong"
        strokeWidth="1.5"
      />
      <path
        d="M9 22.5V9.5L16 16.5L23 9.5V22.5"
        className="stroke-accent"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="21" r="2" className="fill-ice" />
    </svg>
  );
}
