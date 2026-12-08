interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <svg className={className} viewBox="0 0 44 40" fill="none" aria-hidden="true">
      <rect x="2" y="16" width="6" height="15" rx="1.8" fill="currentColor" opacity=".55" />
      <rect x="10.5" y="9" width="6" height="22" rx="1.8" fill="currentColor" opacity=".75" />
      <rect x="19" y="3" width="6" height="28" rx="1.8" fill="currentColor" />
      <rect x="27.5" y="9" width="6" height="22" rx="1.8" fill="currentColor" opacity=".75" />
      <rect x="36" y="16" width="6" height="15" rx="1.8" fill="currentColor" opacity=".55" />
    </svg>
  );
}
