import type { SVGProps } from "react";

/** Line icons, drawn on a 24px grid. Size them with a class: <GamesIcon className="size-4" />. */

function Icon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

type IconProps = SVGProps<SVGSVGElement>;

export const GamesIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
  </Icon>
);

export const PropsIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
  </Icon>
);

export const LeadersIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </Icon>
);

export const SlipIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 7h6m-6 4h4" />
  </Icon>
);

export const SearchIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </Icon>
);

export const ChevronDownIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M19 9l-7 7-7-7" />
  </Icon>
);

export const CheckIcon = (props: IconProps) => (
  <Icon strokeWidth={2.6} {...props}>
    <path d="M5 13l4 4L19 7" />
  </Icon>
);

export const StarIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M12 3.2l2.4 5.7 6.2.6-4.7 4.1 1.4 6.1L12 16.8 6.7 19.7l1.4-6.1-4.7-4.1 6.2-.6L12 3.2z" />
  </Icon>
);

export const BasketballIcon = (props: IconProps) => (
  <Icon {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v18M3 12h18" />
    <path d="M5.6 6.4c2.2 1.7 3.5 3.9 3.5 5.6s-1.3 3.9-3.5 5.6" />
    <path d="M18.4 6.4c-2.2 1.7-3.5 3.9-3.5 5.6s1.3 3.9 3.5 5.6" />
  </Icon>
);

export const SortIcon = (props: IconProps) => (
  <Icon {...props}>
    <path d="M8 19V5M4 9l4-4 4 4M16 5v14M12 15l4 4 4-4" />
  </Icon>
);

export const BandageIcon = (props: IconProps) => (
  <Icon {...props}>
    <g transform="rotate(-45 12 12)">
      <rect x="1.5" y="7" width="21" height="10" rx="5" fill="currentColor" fillOpacity="0.25" />
      <path d="M8 7v10M16 7v10" />
      <path d="M12 10.5h.01M12 13.5h.01" />
    </g>
  </Icon>
);
