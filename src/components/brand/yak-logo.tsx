// The app icon as an inline component, so its colours follow the app theme
// (the .dark class) instead of the system preference the SVG file uses.
const fur = "fill-yak-brown dark:fill-yak-beige";
const skin = "fill-yak-beige dark:fill-yak-brown";
const outline = "stroke-yak-brown dark:stroke-yak-beige";
const horn = "fill-yak-orange";

export function YakLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" aria-hidden="true" className={className}>
      <rect className={skin} width="512" height="512" rx="112" />
      <g transform="translate(-22 0)">
        <path className={horn} d="M214 200C122 196 84 150 92 92C94 78 112 76 116 92C122 128 150 152 232 156Z" />
        <path className={horn} d="M298 200C390 196 428 150 420 92C418 78 400 76 396 92C390 128 362 152 280 156Z" />
        <path className={`${skin} ${outline}`} strokeWidth="14" strokeLinejoin="round" d="M256 148C296 148 326 162 338 190C352 222 352 262 346 300C338 356 312 404 256 434Z" />
        <path className={fur} d="M256 141C218 141 184 154 168 182C150 214 150 236 160 252C136 264 130 290 146 304C126 320 128 346 150 354C140 378 154 400 178 398C186 420 210 430 228 416C238 432 256 441 256 441Z" />
        <g fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-yak-beige dark:stroke-yak-brown">
          <path d="M198 196C190 214 188 232 194 250" />
          <path d="M178 302C172 320 174 336 184 350" />
        </g>
        <ellipse className={horn} cx="256" cy="372" rx="72" ry="48" />
        <ellipse className={fur} cx="232" cy="374" rx="10" ry="7" />
        <ellipse className={fur} cx="280" cy="374" rx="10" ry="7" />
        <circle className={skin} cx="212" cy="282" r="15" />
        <circle className={fur} cx="300" cy="282" r="15" />
      </g>
      <g transform="translate(390 300) rotate(70)">
        <path className={`${skin} ${outline}`} strokeWidth="10" strokeLinejoin="round" d="M-128 -24H4V26H-106C-118 26 -128 16 -128 4Z" />
        <path className={fur} d="M-120 12H4V26H-106C-113 26 -118 20 -120 12Z" />
        <rect className={horn} x="-6" y="-16" width="138" height="32" rx="16" />
        <circle className={fur} cx="6" cy="0" r="7" />
      </g>
      <path className={fur} d="M384 440c10-6 22-2 24 8s-8 18-18 14c4-6 2-14-6-22z" />
      <path className={fur} d="M352 466c8-4 18 0 18 8s-8 12-15 9c3-5 2-11-3-17z" />
    </svg>
  );
}
