'use client';

import { cn } from '@/lib/utils';
import type { DentalAngle } from '@/lib/types';

interface AngleSilhouetteProps {
  angle: DentalAngle | string;
  className?: string;
}

export function AngleSilhouette({ angle, className }: AngleSilhouetteProps) {
  const baseClass = cn('h-24 w-24 text-teal-700 dark:text-teal-400', className);

  switch (angle) {
    case 'frontal':
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          {/* Lips contour */}
          <path
            d="M12 45C24 22 42 16 60 16C78 16 96 22 108 45C96 68 78 74 60 74C42 74 24 68 12 45Z"
            className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
            strokeWidth="2"
          />
          {/* Upper teeth */}
          <path
            d="M28 45V34C28 31 32 29 36 29H42V45H28Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="42"
            y="26"
            width="10"
            height="19"
            rx="3"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="52"
            y="25"
            width="8"
            height="20"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="60"
            y="25"
            width="8"
            height="20"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="68"
            y="26"
            width="10"
            height="19"
            rx="3"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <path
            d="M78 29H84C88 29 92 31 92 34V45H78V29Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          {/* Lower teeth */}
          <path
            d="M31 45H43V57C43 59 40 61 37 61C33 61 31 58 31 55V45Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="43"
            y="45"
            width="8.5"
            height="17"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="51.5"
            y="45"
            width="8.5"
            height="18"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="60"
            y="45"
            width="8.5"
            height="18"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="68.5"
            y="45"
            width="8.5"
            height="17"
            rx="2.5"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <path
            d="M77 45H89V55C89 58 87 61 83 61C80 61 77 59 77 57V45Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          {/* Center midline guide */}
          <line
            x1="60"
            y1="14"
            x2="60"
            y2="76"
            className="stroke-teal-500/70"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
        </svg>
      );

    case 'left_lateral':
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          {/* Cheek opening */}
          <path
            d="M16 44C22 25 48 18 82 22C98 24 106 33 106 45C106 58 96 67 80 69C48 72 22 65 16 44Z"
            className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
            strokeWidth="2"
          />
          {/* Upper side teeth */}
          <path
            d="M28 45V34C28 30 34 28 39 28C43 28 46 31 46 35V45H28Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="46"
            y="29"
            width="15"
            height="16"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="61"
            y="30"
            width="16"
            height="15"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="77"
            y="31"
            width="15"
            height="14"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          {/* Lower side teeth */}
          <path
            d="M31 45H47V56C47 60 43 62 39 62C34 62 31 59 31 54V45Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="47"
            y="45"
            width="15"
            height="16"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="62"
            y="45"
            width="15"
            height="15"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          <rect
            x="77"
            y="45"
            width="14"
            height="14"
            rx="4"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.75"
          />
          {/* Left directional arrow */}
          <path
            d="M24 14H12M12 14L17 9M12 14L17 19"
            className="stroke-teal-500"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'right_lateral':
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          <g transform="translate(120,0) scale(-1,1)">
            <path
              d="M16 44C22 25 48 18 82 22C98 24 106 33 106 45C106 58 96 67 80 69C48 72 22 65 16 44Z"
              className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
              strokeWidth="2"
            />
            <path
              d="M28 45V34C28 30 34 28 39 28C43 28 46 31 46 35V45H28Z"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="46"
              y="29"
              width="15"
              height="16"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="61"
              y="30"
              width="16"
              height="15"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="77"
              y="31"
              width="15"
              height="14"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <path
              d="M31 45H47V56C47 60 43 62 39 62C34 62 31 59 31 54V45Z"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="47"
              y="45"
              width="15"
              height="16"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="62"
              y="45"
              width="15"
              height="15"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
            <rect
              x="77"
              y="45"
              width="14"
              height="14"
              rx="4"
              className="fill-white stroke-current dark:fill-slate-800"
              strokeWidth="1.75"
            />
          </g>
          {/* Right directional arrow */}
          <path
            d="M96 14H108M108 14L103 9M108 14L103 19"
            className="stroke-teal-500"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'upper_occlusal':
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          {/* Palate dome */}
          <path
            d="M22 72C22 36 37 14 60 14C83 14 98 36 98 72"
            className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M41 66C41 44 48 33 60 33C72 33 79 44 79 66"
            className="stroke-sky-300/70 dark:stroke-sky-700/70"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          {/* Arch teeth */}
          <circle cx="30" cy="65" r="7" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="32" cy="50" r="6.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="38" cy="37" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="48" cy="26" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="60" cy="22" r="5.8" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="72" cy="26" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="82" cy="37" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="88" cy="50" r="6.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="90" cy="65" r="7" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          {/* Up arrow */}
          <path
            d="M60 76V56M60 56L54 62M60 56L66 62"
            className="stroke-teal-500"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'lower_occlusal':
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          {/* Lower arch */}
          <path
            d="M22 18C22 54 37 76 60 76C83 76 98 54 98 18"
            className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M42 24C42 46 48 57 60 57C72 57 78 46 78 24"
            className="stroke-sky-300/70 dark:stroke-sky-700/70"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          {/* Arch teeth */}
          <circle cx="30" cy="25" r="7" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="32" cy="40" r="6.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="38" cy="53" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="48" cy="64" r="5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="60" cy="68" r="5.2" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="72" cy="64" r="5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="82" cy="53" r="5.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="88" cy="40" r="6.5" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          <circle cx="90" cy="25" r="7" className="fill-white stroke-current dark:fill-slate-800" strokeWidth="1.75" />
          {/* Down arrow */}
          <path
            d="M60 14V34M60 34L54 28M60 34L66 28"
            className="stroke-teal-500"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'extraoral':
    default:
      return (
        <svg viewBox="0 0 120 90" className={baseClass} fill="none" aria-hidden="true">
          {/* Outer face silhouette */}
          <ellipse
            cx="60"
            cy="45"
            rx="28"
            ry="34"
            className="fill-sky-50 stroke-sky-300 dark:fill-sky-950/40 dark:stroke-sky-700"
            strokeWidth="2"
          />
          {/* Eyes */}
          <circle cx="49" cy="36" r="2.2" className="fill-sky-500/70" />
          <circle cx="71" cy="36" r="2.2" className="fill-sky-500/70" />
          {/* Nose line */}
          <path d="M60 39V48" className="stroke-sky-400" strokeWidth="1.6" strokeLinecap="round" />
          {/* Smile with teeth */}
          <path
            d="M44 55C48 63 54 66 60 66C66 66 72 63 76 55H44Z"
            className="fill-white stroke-current dark:fill-slate-800"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Framing corners */}
          <path
            d="M22 22V14H30M90 14H98V22M22 68V76H30M90 76H98V68"
            className="stroke-teal-500"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
