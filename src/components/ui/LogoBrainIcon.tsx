interface LogoBrainIconProps {
  size?: number;
  className?: string;
}

/**
 * Custom inline SVG icon modeled after the interwoven-loop brain in public/logo.png.
 */
export default function LogoBrainIcon({ size = 20, className = '' }: LogoBrainIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Secondary interwoven inner loops */}
      <path
        d="M 9 7.8 C 10.5 5.6 13.5 5.6 14.8 7.8 C 15.6 9.1 17.4 9.2 18.4 7.9"
        strokeWidth="1.7"
        strokeOpacity="0.48"
      />
      <path
        d="M 7.5 12.2 C 9.2 14.2 12.2 14.2 13.5 12.2 C 14.6 14.2 17.3 14.6 18.8 13.4"
        strokeWidth="1.7"
        strokeOpacity="0.48"
      />

      {/* Primary cortex outer and inner curly folds */}
      <path
        d="M 6.2 11.4 C 6.2 9.4 3.4 9.5 3.4 12.2 C 3.4 14.8 6.4 15.6 8.2 14.4"
        strokeWidth="1.9"
      />
      <path
        d="M 5.4 9.8 C 5.2 6.8 8 4.8 10.8 5.6 C 12.4 3.5 16.4 3.6 17.8 6.2 C 20.1 6.7 21 9.1 20 11.2"
        strokeWidth="1.9"
      />
      <path
        d="M 16.5 10.8 C 18.6 9.8 21 11.4 20.6 13.9 C 20.2 16.3 17.5 17.4 15.4 16.2"
        strokeWidth="1.9"
      />
      <path
        d="M 10.8 7.2 C 10.6 9.6 13.6 10.4 15 8.6"
        strokeWidth="1.9"
      />
      <path
        d="M 7.4 14.8 C 8.8 17.1 12.4 17.5 14.6 15.8"
        strokeWidth="1.9"
      />
      <path
        d="M 11.6 12.8 C 10.2 14.2 11.2 16.5 13.2 16.4"
        strokeWidth="1.9"
      />

      {/* Cerebellum loop, descending brainstem, and terminal circular node */}
      <path
        d="M 13.2 16.4 C 11.8 17.6 12.6 19.6 14.3 19.4 C 15.9 19.2 16.2 17.4 14.8 16.4"
        strokeWidth="1.9"
      />
      <path
        d="M 14.2 18.2 C 14.3 19.8 15.2 20.8 16.2 21"
        strokeWidth="1.9"
      />
      <circle cx="17.3" cy="21" r="1.25" strokeWidth="1.6" />
    </svg>
  );
}
