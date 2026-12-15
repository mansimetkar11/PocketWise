/**
 * Lightweight SVG illustration: a person walks to their desk, sits down,
 * and opens a laptop. Uses pure CSS-in-SVG animations that pause when the
 * user prefers reduced motion (handled globally in index.css).
 */
export const WorkspaceIllustration = () => (
  <svg
    viewBox="0 0 520 400"
    role="img"
    aria-label="A person walking to a desk and opening a laptop"
    className="h-auto w-full max-w-md"
  >
    <defs>
      <linearGradient id="pw-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#EFF5FF" />
        <stop offset="100%" stopColor="#DBE8FE" />
      </linearGradient>
      <linearGradient id="pw-laptop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
      <style>{`
        .pw-walker { animation: pw-walk 3.2s ease-in-out forwards; }
        .pw-leg-a { animation: pw-leg-a 0.6s ease-in-out 2.2s 2 alternate; transform-origin: 0 0; }
        .pw-leg-b { animation: pw-leg-b 0.6s ease-in-out 2.2s 2 alternate; transform-origin: 0 0; }
        .pw-arm { animation: pw-swing 0.6s ease-in-out 2.2s 2 alternate; transform-origin: 0 0; }
        .pw-lid { animation: pw-open 0.9s cubic-bezier(0.34, 1.3, 0.64, 1) 4s forwards; transform-origin: 216px 268px; transform-box: view-box; }
        .pw-glow { animation: pw-glow 1.2s ease-out 4.6s forwards; }
        .pw-coin { animation: pw-coin 2.4s ease-in-out 5s infinite alternate; }
        @keyframes pw-walk { 0% { transform: translateX(150px); } 100% { transform: translateX(0); } }
        @keyframes pw-leg-a { from { transform: rotate(0deg); } to { transform: rotate(-24deg); } }
        @keyframes pw-leg-b { from { transform: rotate(0deg); } to { transform: rotate(20deg); } }
        @keyframes pw-swing { from { transform: rotate(0deg); } to { transform: rotate(-18deg); } }
        @keyframes pw-open { from { transform: rotate(0deg); } to { transform: rotate(-72deg); } }
        @keyframes pw-glow { from { opacity: 0; } to { opacity: 1; } }
        @keyframes pw-coin { from { transform: translateY(0); } to { transform: translateY(-8px); } }
      `}</style>
    </defs>

    <rect x="0" y="0" width="520" height="400" rx="24" fill="url(#pw-sky)" />
    <circle cx="440" cy="70" r="46" fill="#60A5FA" opacity="0.25" />
    <circle cx="60" cy="300" r="70" fill="#60A5FA" opacity="0.15" />

    {/* window */}
    <rect x="330" y="52" width="130" height="100" rx="10" fill="#FFFFFF" opacity="0.85" />
    <line x1="395" y1="52" x2="395" y2="152" stroke="#BCCCDC" strokeWidth="3" />
    <line x1="330" y1="102" x2="460" y2="102" stroke="#BCCCDC" strokeWidth="3" />

    {/* desk */}
    <rect x="180" y="268" width="260" height="12" rx="6" fill="#243B53" />
    <rect x="200" y="280" width="14" height="90" rx="6" fill="#334E68" />
    <rect x="406" y="280" width="14" height="90" rx="6" fill="#334E68" />

    {/* laptop base */}
    <path d="M210 268 L322 268 L332 258 L220 258 Z" fill="#486581" />
    {/* laptop lid (animated open) */}
    <g className="pw-lid">
      <rect x="216" y="204" width="110" height="64" rx="8" fill="url(#pw-laptop)" />
      <rect x="224" y="212" width="94" height="48" rx="5" fill="#102A43" />
      <rect x="232" y="222" width="34" height="6" rx="3" fill="#60A5FA" className="pw-glow" />
      <rect x="232" y="234" width="56" height="6" rx="3" fill="#93BBFD" opacity="0.7" className="pw-glow" />
      <rect x="232" y="246" width="44" height="6" rx="3" fill="#93BBFD" opacity="0.5" className="pw-glow" />
    </g>

    {/* coffee mug */}
    <rect x="368" y="246" width="22" height="22" rx="4" fill="#FFFFFF" />
    <path d="M390 252 h8 a6 6 0 0 1 0 12 h-8" fill="none" stroke="#FFFFFF" strokeWidth="3" />

    {/* coin accent */}
    <g className="pw-coin">
      <circle cx="120" cy="120" r="14" fill="#FBBF24" />
      <text x="120" y="126" textAnchor="middle" fontSize="14" fontWeight="bold" fill="#92400E">₹</text>
    </g>

    {/* person */}
    <g className="pw-walker">
      {/* back leg */}
      <g className="pw-leg-a">
        <line x1="252" y1="216" x2="252" y2="266" stroke="#102A43" strokeWidth="11" strokeLinecap="round" />
      </g>
      {/* front leg */}
      <g className="pw-leg-b">
        <line x1="252" y1="216" x2="252" y2="266" stroke="#1D4ED8" strokeWidth="11" strokeLinecap="round" />
      </g>
      {/* torso */}
      <rect x="236" y="150" width="32" height="72" rx="16" fill="#2563EB" />
      {/* arm */}
      <g className="pw-arm">
        <line x1="242" y1="164" x2="228" y2="204" stroke="#1E3A8A" strokeWidth="10" strokeLinecap="round" />
      </g>
      {/* head */}
      <circle cx="252" cy="128" r="20" fill="#F1C9A5" />
      <path d="M232 124 a20 20 0 0 1 40 0 l-4 -10 a20 14 0 0 0 -32 0 Z" fill="#102A43" />
      {/* chair */}
      <rect x="286" y="216" width="10" height="66" rx="5" fill="#486581" />
      <rect x="272" y="278" width="38" height="8" rx="4" fill="#486581" />
      <rect x="274" y="204" width="26" height="20" rx="8" fill="#60A5FA" />
    </g>
  </svg>
);
