/** The name as it is drawn in the approved logo: the counter of the ق is a play sign. On a box of 1372 by 496. */
const NAME = 'M1219.4 66.9C1213.3 118.2 1207.6 169.6 1201.7 221C1198.6 247.4 1197.4 280 1190.2 305.2C1187.4 314.8 1183.3 324 1176.2 331.4C1157.7 350.6 1127.2 352.3 1102.2 354.3C1111.1 341.4 1119.8 328.6 1126.5 314.5C1145 276.1 1159.9 212.4 1115.7 185.4C1093.8 172.1 1065.9 170.7 1041 170.7C1008.9 170.6 974.5 173.6 945.1 187.3C893 211.7 859.7 273.6 858 329.9C857.6 340.2 859.1 350.1 860.8 360.3L806 360C823.6 330.1 838 297.4 836.4 262C832.7 178.5 736.9 173.5 674.4 186.6C649.9 191.7 626.2 200.1 603.9 211.5C578 224.8 555.5 242.2 533.7 261.4L620 15.7L463 95.1C463.7 106.4 464.1 117.5 463.1 128.8C460.3 158.8 453.2 188.8 446.8 218.3C436 267.4 425.4 316.6 413.1 365.4C396.2 363.8 366.5 363.2 354.1 350.2C325.9 320.3 394.6 234.9 357 203.5C337.4 187.1 291.5 190.2 267.4 192.6C169.3 202.1 72.7 250.1 23 338.5C8.9 363.5 -1.6 392 -0.8 421.1C-0.2 442.6 6.1 465.2 23.6 479.1C43.3 494.8 71.2 496.4 95.3 494.2C156.5 488.6 204.2 455.8 246.5 413.5C242.7 433.8 235.8 461.4 253.9 477.1C294.5 512.5 554.5 483 614.2 473.1C656.5 466.1 700.4 459 739.9 441.8L720 492.1C787.6 494.5 859.8 495.8 924.9 474.3C940.6 469.1 955.5 462.1 970.6 455.1L960.2 484.1C1031.8 492.2 1155.3 491.6 1217.1 452.1C1239.9 437.6 1256.9 416.4 1268.7 392.3C1288.2 352.4 1295.9 296.5 1306.5 252.6C1326.8 168.1 1348.3 83.9 1370.6 -0.1L1219.4 66.9ZM1044.7 64.9L1002.3 150.5L1084.1 142.3L1125.5 56.9L1044.7 64.9ZM941.7 75L899.9 160.6L981.3 152.2L1023.5 66.4L941.7 75ZM264.4 90.9L221.9 177.2L303.1 168.5L345 82.8L264.4 90.9ZM162.4 100.8L119.7 186.8L201.7 178.5L243.2 92.6L162.4 100.8ZM959 252a9 9 0 0 1 13.4-7.9L1056.2 288a9 9 0 0 1 0 15.9L972.4 349a9 9 0 0 1-13.4-7.9ZM272.7 279.1C227.2 280.6 137.3 292.6 111.6 335.8C107.2 343.1 104.7 351.7 110.7 358.9C115.9 365.2 126 366.8 133.6 367.7C175 372.6 222.4 353.3 249.8 322.3C261.2 309.4 267.1 294.9 272.7 279.1ZM470.9 367.5C510.6 367.6 550.3 365.2 589.7 360.8C819.4 334.9 697.6 243.3 548.2 315C519.8 328.6 494.7 347.2 470.9 367.5Z';
/** Two parts of it that also stand alone: the pair of dots, and the play sign. */
export const DOTS = 'M1044.7 64.9 1002.3 150.5 1084.1 142.3 1125.5 56.9ZM941.7 75 899.9 160.6 981.3 152.2 1023.5 66.4Z';
export const PLAY = 'M959 252a9 9 0 0 1 13.4-7.9L1056.2 288a9 9 0 0 1 0 15.9L972.4 349a9 9 0 0 1-13.4-7.9Z';

/** The logo itself, in the colour of the text around it: blue on a light ground, white on a blue or dark one. */
export function Wordmark({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1372 496" className={`block shrink-0 fill-current ${className}`}>
      <path fillRule="evenodd" d={NAME} />
    </svg>
  );
}

/** The logo's own dots over its play sign, on a tile: for places too small for the name, and for the browser's tab (app/icon.svg). */
export function LogoMark({ size = 28, onBlue = false }: { size?: number; onBlue?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" width={size} height={size} className="shrink-0">
      <rect width="32" height="32" rx="9" className={onBlue ? 'fill-surface' : 'fill-blue-600'} />
      <g className={onBlue ? 'fill-blue-600' : 'fill-surface'}>
        <path transform="translate(-54.600 .8) scale(.07)" d={DOTS} />
        <path transform="translate(-110 -16.600) scale(.125)" d={PLAY} />
      </g>
    </svg>
  );
}

/** The logo with its name for screen readers. With an empty label, the small mark alone: the link around it says whose it is. */
export function Logo({ label, size = 'h-8', white = false }: { label: string; size?: string; white?: boolean }) {
  return (
    <span className={`inline-flex items-center ${white ? 'text-surface' : 'text-blue-600'}`}>
      {label ? <Wordmark className={`${size} w-auto`} /> : <LogoMark />}
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
