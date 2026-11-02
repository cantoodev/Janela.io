import type {
  SVGProps,
} from "react";

type Route = {
  id: string;
  path: string;
  duration: string;
  delay: string;
};

const ROUTES: Route[] = [
  {
    id: "south-america-europe",
    path: "M 410 450 C 505 350, 625 300, 725 275",
    duration: "7s",
    delay: "0s",
  },
  {
    id: "iberia-england",
    path: "M 720 302 C 735 265, 755 242, 775 218",
    duration: "4.5s",
    delay: "1.2s",
  },
  {
    id: "europe-middle-east",
    path: "M 760 300 C 845 320, 915 345, 980 360",
    duration: "6.2s",
    delay: "2s",
  },
  {
    id: "europe-usa",
    path: "M 720 255 C 610 185, 470 185, 335 245",
    duration: "8.3s",
    delay: "0.8s",
  },
  {
    id: "south-america-north-america",
    path: "M 400 448 C 335 385, 300 320, 315 255",
    duration: "6.8s",
    delay: "2.6s",
  },
  {
    id: "europe-asia",
    path: "M 780 258 C 910 205, 1050 210, 1160 270",
    duration: "8.8s",
    delay: "3.1s",
  },
];

function RouteArrow({
  path,
  duration,
  delay,
}: Route) {
  return (
    <>
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeDasharray="3 9"
        className="text-emerald-400/28"
      >
        <animate
          attributeName="stroke-dashoffset"
          from="0"
          to="-48"
          dur="4s"
          repeatCount="indefinite"
        />
      </path>

      <path
        d="M -5 -3 L 5 0 L -5 3 Z"
        fill="currentColor"
        className="text-emerald-300/70"
      >
        <animateMotion
          path={path}
          dur={duration}
          begin={delay}
          rotate="auto"
          repeatCount="indefinite"
        />
      </path>

      <circle
        r="7"
        fill="currentColor"
        className="text-emerald-400/8"
      >
        <animateMotion
          path={path}
          dur={duration}
          begin={delay}
          repeatCount="indefinite"
        />

        <animate
          attributeName="r"
          values="4;9;4"
          dur="2.8s"
          repeatCount="indefinite"
        />
      </circle>
    </>
  );
}

function LocationDot({
  cx,
  cy,
  ...props
}: {
  cx: number;
  cy: number;
} & SVGProps<SVGCircleElement>) {
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r="11"
        fill="currentColor"
        className="text-emerald-400/8"
      >
        <animate
          attributeName="r"
          values="7;14;7"
          dur="3.4s"
          repeatCount="indefinite"
        />

        <animate
          attributeName="opacity"
          values="0.3;0.04;0.3"
          dur="3.4s"
          repeatCount="indefinite"
        />
      </circle>

      <circle
        cx={cx}
        cy={cy}
        r="3"
        fill="currentColor"
        className="text-emerald-300/80"
        {...props}
      />
    </g>
  );
}

export function LandingMapBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#070a0d]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_44%,rgba(19,28,34,0.96)_0%,rgba(9,13,17,0.98)_52%,rgba(4,6,8,1)_100%)]" />

      <svg
        viewBox="0 0 1440 760"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-80"
      >
        <defs>
          <linearGradient
            id="map-fade-dark"
            x1="0"
            x2="1"
            y1="0"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#42515d"
              stopOpacity="0.28"
            />
            <stop
              offset="100%"
              stopColor="#24303a"
              stopOpacity="0.12"
            />
          </linearGradient>

          <pattern
            id="dark-grid"
            width="44"
            height="44"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 44 0 L 0 0 0 44"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.55"
              opacity="0.055"
            />
          </pattern>

          <filter
            id="soft-map-dark"
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
          >
            <feGaussianBlur
              stdDeviation="2.8"
            />
          </filter>
        </defs>

        <rect
          width="1440"
          height="760"
          fill="url(#dark-grid)"
        />

        <g
          filter="url(#soft-map-dark)"
          fill="url(#map-fade-dark)"
        >
          <path d="M120 185 C165 130 235 102 318 110 C365 115 405 134 437 161 C409 174 388 195 370 221 C344 243 326 270 319 304 C294 314 266 308 246 294 C230 272 210 253 184 242 C156 230 135 211 120 185 Z" />
          <path d="M336 318 C370 305 405 316 432 344 C451 374 454 407 443 438 C428 473 419 503 410 539 C396 571 378 604 351 627 C341 591 325 560 305 532 C293 500 290 469 299 437 C307 406 314 374 319 344 C323 333 328 324 336 318 Z" />
          <path d="M646 154 C696 126 760 117 821 126 C850 139 875 157 897 181 C874 191 852 203 832 220 C811 234 789 247 765 258 C738 265 710 261 685 249 C660 231 642 211 633 188 C633 174 637 163 646 154 Z" />
          <path d="M683 278 C728 256 778 258 815 282 C842 306 858 337 860 372 C850 409 835 447 815 486 C792 527 766 563 733 594 C711 572 697 546 690 517 C681 480 674 447 667 413 C657 377 657 342 666 309 C670 296 675 286 683 278 Z" />
          <path d="M838 153 C907 112 998 103 1088 119 C1162 137 1222 171 1268 222 C1237 238 1210 258 1188 283 C1159 306 1128 318 1094 320 C1062 314 1032 306 1002 294 C972 283 944 270 916 254 C892 235 870 213 851 190 C842 178 838 166 838 153 Z" />
          <path d="M1125 460 C1160 437 1203 432 1238 447 C1264 462 1281 484 1288 512 C1276 541 1255 563 1227 579 C1197 585 1170 579 1147 562 C1126 542 1114 520 1111 495 C1113 482 1118 470 1125 460 Z" />
          <path d="M565 120 C594 93 634 84 668 98 C681 111 686 127 683 144 C666 158 645 165 621 163 C594 158 574 144 565 120 Z" />
        </g>

        <g>
          {ROUTES.map(
            (route) => (
              <RouteArrow
                key={route.id}
                {...route}
              />
            ),
          )}
        </g>

        <g>
          <LocationDot
            cx={407}
            cy={452}
          />
          <LocationDot
            cx={721}
            cy={291}
          />
          <LocationDot
            cx={773}
            cy={218}
          />
          <LocationDot
            cx={791}
            cy={285}
          />
          <LocationDot
            cx={980}
            cy={360}
          />
          <LocationDot
            cx={329}
            cy={250}
          />
          <LocationDot
            cx={1160}
            cy={270}
          />
        </g>
      </svg>

      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#050709] via-[#050709]/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#050709] via-[#050709]/80 to-transparent" />
      <div className="absolute inset-y-0 left-0 w-[28%] bg-gradient-to-r from-[#050709]/90 to-transparent" />
      <div className="absolute inset-y-0 right-0 w-[28%] bg-gradient-to-l from-[#050709]/85 to-transparent" />

      <div className="absolute left-[12%] top-[20%] size-72 rounded-full bg-emerald-400/5 blur-[120px]" />
      <div className="absolute bottom-[12%] right-[14%] size-80 rounded-full bg-cyan-400/4 blur-[130px]" />

      <div className="absolute inset-0 bg-black/16" />
    </div>
  );
}
