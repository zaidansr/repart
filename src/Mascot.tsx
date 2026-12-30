export function Mascot({
  size = 180,
  className = '',
  label = 'FindHardware scrap-bot mascot',
}: {
  size?: number
  className?: string
  label?: string
}) {
  return (
    <svg
      className={'mascot ' + className}
      width={size}
      height={Math.round(size * 1.12)}
      viewBox="0 0 220 246"
      role="img"
      aria-label={label}
    >
      <style>{`
        .mascot-float { animation: mascotBob 3.8s ease-in-out infinite; transform-origin: 110px 120px; }
        .mascot-blink { animation: mascotBlink 5.2s infinite; transform-origin: 110px 62px; }
        @keyframes mascotBob { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
        @keyframes mascotBlink { 0%,92%,100% { transform: scaleY(1); } 95%,97% { transform: scaleY(0.12); } }
        @media (prefers-reduced-motion: reduce) {
          .mascot-float, .mascot-blink { animation: none !important; }
        }
      `}</style>

      {/* Soft sky-blue ground shadow */}
      <ellipse cx="110" cy="234" rx="58" ry="8" fill="#0284c7" fillOpacity="0.14" />

      <g className="mascot-float">
        {/* === LEFT LEG: ribbed heatsink + threaded rod + rubber robot wheel === */}
        <g>
          {/* Hip joint */}
          <rect x="78" y="170" width="18" height="10" rx="3" fill="#64748b" />
          {/* Heatsink thigh */}
          <rect x="74" y="178" width="24" height="24" rx="4" fill="#94a3b8" stroke="#334155" strokeWidth="2.2" />
          <path d="M79 180v20M84 180v20M89 180v20M93 180v20" stroke="#475569" strokeWidth="1.6" />
          {/* Threaded M3 rod shin */}
          <rect x="83" y="202" width="6" height="16" fill="#cbd5e1" stroke="#334155" strokeWidth="1.8" />
          <path d="M83 206h6M83 210h6M83 214h6" stroke="#64748b" strokeWidth="1.2" />
          {/* Salvaged rubber robot wheel foot */}
          <circle cx="86" cy="221" r="13" fill="#1e293b" stroke="#0f172a" strokeWidth="2.2" />
          <circle cx="86" cy="221" r="6" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="86" cy="221" r="2" fill="#e0f2fe" />
        </g>

        {/* === RIGHT LEG: bent L-bracket + servo knee + bolted metal foot === */}
        <g>
          <rect x="124" y="170" width="18" height="10" rx="3" fill="#64748b" />
          {/* Perforated aluminium strap thigh */}
          <rect x="126" y="178" width="16" height="22" rx="3" fill="#cbd5e1" stroke="#334155" strokeWidth="2.2" />
          <circle cx="134" cy="185" r="2.2" fill="#475569" />
          <circle cx="134" cy="193" r="2.2" fill="#475569" />
          {/* Blue micro-servo knee */}
          <rect x="122" y="198" width="24" height="15" rx="3" fill="#0284c7" stroke="#0c4a6e" strokeWidth="2.2" />
          <circle cx="138" cy="205.5" r="4" fill="#e0f2fe" stroke="#0c4a6e" strokeWidth="1.5" />
          {/* Metal footplate with bolts */}
          <path d="M120 213h28a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-28a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z" fill="#64748b" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="126" cy="221" r="2.3" fill="#e2e8f0" />
          <circle cx="142" cy="221" r="2.3" fill="#e2e8f0" />
        </g>

        {/* === LEFT ARM: blue micro-servo + perforated metal strip + jumper wire + alligator clip === */}
        <g>
          {/* Servo shoulder */}
          <rect x="48" y="108" width="18" height="22" rx="4" fill="#0284c7" stroke="#0c4a6e" strokeWidth="2.2" />
          <circle cx="57" cy="119" r="4" fill="#e0f2fe" />
          {/* Metal arm strip */}
          <path d="M50 120 L26 146 L34 154 L56 128 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="43" cy="133" r="2" fill="#475569" />
          <circle cx="36" cy="141" r="2" fill="#475569" />
          {/* Coiled copper jumper wire around elbow */}
          <path d="M47 123 C36 122, 34 134, 42 138" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
          {/* Alligator clip / claw hand */}
          <path d="M27 148 L15 156 L22 161 L19 169 L32 157 Z" fill="#64748b" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />
        </g>

        {/* === RIGHT ARM: stepper bracket + brass spring + mechanical gripper waving === */}
        <g>
          {/* Stepper bracket shoulder */}
          <rect x="154" y="108" width="16" height="20" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="2.2" />
          {/* Bent brass forearm + coil spring */}
          <path d="M170 116 L188 100" stroke="#d97706" strokeWidth="6" strokeLinecap="round" />
          <path d="M173 113 L186 102" stroke="#fcd34d" strokeWidth="2.2" strokeDasharray="3 3" strokeLinecap="round" />
          {/* Two-prong gripper claw */}
          <circle cx="190" cy="97" r="6" fill="#475569" stroke="#1e293b" strokeWidth="2" />
          <path d="M188 92 L183 80 L191 83" fill="none" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M194 94 L205 88 L200 97" fill="none" stroke="#1e293b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Tiny glowing sky-blue LED held near gripper */}
          <circle cx="197" cy="79" r="4" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.6" />
        </g>

        {/* === BODY: PRINTED CIRCUIT BOARD (PCB) === */}
        <g>
          {/* PCB substrate */}
          <rect x="64" y="102" width="92" height="72" rx="10" fill="#0369a1" stroke="#0c4a6e" strokeWidth="2.8" />
          {/* Corner gold mounting holes */}
          <circle cx="73" cy="111" r="3.5" fill="#f0f9ff" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="147" cy="111" r="3.5" fill="#f0f9ff" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="73" cy="165" r="3.5" fill="#f0f9ff" stroke="#f59e0b" strokeWidth="2" />
          <circle cx="147" cy="165" r="3.5" fill="#f0f9ff" stroke="#f59e0b" strokeWidth="2" />

          {/* Copper / sky-blue PCB traces */}
          <g stroke="#38bdf8" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85">
            <path d="M77 119 H88 L94 125" />
            <path d="M74 138 H90" />
            <path d="M78 156 H92 L98 150" />
            <path d="M143 119 H132 L126 125" />
            <path d="M146 146 H130" />
            <path d="M124 152 L134 162 H142" />
          </g>

          {/* Center QFN Microcontroller IC chip */}
          <rect x="92" y="120" width="36" height="34" rx="4" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.8" />
          {/* IC legs */}
          <path d="M88 126h4M88 133h4M88 140h4M88 147h4M128 126h4M128 133h4M128 140h4M128 147h4" stroke="#cbd5e1" strokeWidth="2" />
          <text x="110" y="142" textAnchor="middle" fill="#bae6fd" fontFamily="ui-monospace, Consolas, monospace" fontSize="13" fontWeight="800">
            FH
          </text>

          {/* Tiny resistor (left) */}
          <rect x="72" y="126" width="12" height="5" rx="2" fill="#fde68a" stroke="#92400e" strokeWidth="1.2" />
          <path d="M75 126v5M78 126v5M81 126v5" stroke="#b45309" strokeWidth="1.2" />

          {/* Tiny electrolytic capacitor (right) */}
          <rect x="136" y="126" width="11" height="14" rx="3" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.4" />
          <rect x="136" y="126" width="4" height="14" rx="1.5" fill="#7dd3fc" />

          {/* Power status LED */}
          <circle cx="139" cy="153" r="3.4" fill="#7dd3fc" />
        </g>

        {/* === NECK: brass standoff + jumper wire === */}
        <g>
          <rect x="103" y="88" width="14" height="16" rx="2" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />
          <path d="M103 93h14M103 98h14" stroke="#b45309" strokeWidth="1.5" />
          <path d="M97 91 C92 96, 94 102, 100 103" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        {/* === HEAD: SMALL SCREEN + FRANKENSTEIN SIDE BOLTS + BENT ANTENNA === */}
        <g>
          {/* Bent jumper-wire antenna */}
          <path d="M110 34 L110 18 L124 12" fill="none" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="126" cy="11" r="5" fill="#38bdf8" stroke="#0369a1" strokeWidth="2" />

          {/* Frankenstein side bolts */}
          <rect x="52" y="54" width="11" height="14" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="2.2" />
          <line x1="55" y1="61" x2="60" y2="61" stroke="#334155" strokeWidth="2" />
          <rect x="157" y="54" width="11" height="14" rx="3" fill="#94a3b8" stroke="#334155" strokeWidth="2.2" />
          <line x1="160" y1="61" x2="165" y2="61" stroke="#334155" strokeWidth="2" />

          {/* Outer small-screen casing (crisp white/slate) */}
          <rect x="62" y="33" width="96" height="58" rx="14" fill="#ffffff" stroke="#0c4a6e" strokeWidth="3" />
          {/* Little stitched metal patch on top-left corner (Frankenstein nod) */}
          <path d="M68 42 L80 42 M71 39v6M77 39v6" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />

          {/* Inner dark OLED/CRT display */}
          <rect x="72" y="42" width="76" height="40" rx="8" fill="#0c4a6e" />
          {/* Subtle screen reflection */}
          <path d="M78 47 H96" stroke="#38bdf8" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />

          {/* Expressive pixel/LED eyes (slightly mismatched sizes for scrap-bot charm!) */}
          <g className="mascot-blink">
            <rect x="88" y="54" width="11" height="13" rx="3.5" fill="#7dd3fc" />
            <circle cx="91.5" cy="57.5" r="2" fill="#ffffff" />
            <circle cx="127" cy="60.5" r="7" fill="#38bdf8" />
            <circle cx="124.5" cy="58" r="2.2" fill="#ffffff" />
          </g>

          {/* Friendly digital smile */}
          <path d="M101 72 Q110 78 119 72" fill="none" stroke="#bae6fd" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  )
}
