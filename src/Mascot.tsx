export function Mascot({
  size = 180,
  className = '',
  label = 'FindHardware scrap-bot mascot made of a Raspberry Pi, OLED screen, servos, jumper wires and robot wheels',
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
      viewBox="0 0 230 258"
      role="img"
      aria-label={label}
    >
      <style>{`
        .mascot-float { animation: mascotBob 3.8s ease-in-out infinite; transform-origin: 115px 128px; }
        .mascot-blink { animation: mascotBlink 5.2s infinite; transform-origin: 115px 62px; }
        @keyframes mascotBob { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
        @keyframes mascotBlink { 0%,92%,100% { transform: scaleY(1); } 95%,97% { transform: scaleY(0.12); } }
        @media (prefers-reduced-motion: reduce) {
          .mascot-float, .mascot-blink { animation: none !important; }
        }
      `}</style>

      {/* Soft ground shadow */}
      <ellipse cx="115" cy="245" rx="64" ry="8" fill="#0284c7" fillOpacity="0.14" />

      <g className="mascot-float">
        {/* === LEFT LEG: Black finned heatsink + brass M3 hex standoff + yellow/black TT robot wheel === */}
        <g>
          {/* Black anodized heatsink thigh */}
          <rect x="76" y="179" width="24" height="25" rx="3" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
          <path d="M81 180v23M86 180v23M91 180v23M95 180v23" stroke="#475569" strokeWidth="1.6" />
          {/* Brass M3 hex standoff shin */}
          <rect x="84.5" y="204" width="7" height="16" rx="1" fill="#d97706" stroke="#78350f" strokeWidth="1.6" />
          <path d="M85 208h6M85 212h6M85 216h6" stroke="#fde68a" strokeWidth="1.1" />
          {/* Classic yellow-rim / black-tire TT robot car wheel */}
          <circle cx="88" cy="228" r="15" fill="#111827" stroke="#020617" strokeWidth="2" />
          <circle cx="88" cy="228" r="10" fill="#facc15" stroke="#a16207" strokeWidth="1.5" />
          <path d="M88 218v20M78 228h20" stroke="#ca8a04" strokeWidth="1.6" />
          <circle cx="88" cy="228" r="3.5" fill="#ffffff" stroke="#854d0e" strokeWidth="1.4" />
        </g>

        {/* === RIGHT LEG: White mini breadboard thigh + blue SG90 servo knee + metal L-bracket foot === */}
        <g>
          {/* White solderless mini breadboard thigh */}
          <rect x="128" y="179" width="22" height="24" rx="2.5" fill="#f8fafc" stroke="#64748b" strokeWidth="1.8" />
          {/* Tiny breadboard tie-point dots */}
          <g fill="#475569">
            <circle cx="133" cy="184" r="1.2" /><circle cx="137" cy="184" r="1.2" /><circle cx="141" cy="184" r="1.2" /><circle cx="145" cy="184" r="1.2" />
            <circle cx="133" cy="189" r="1.2" /><circle cx="137" cy="189" r="1.2" /><circle cx="141" cy="189" r="1.2" /><circle cx="145" cy="189" r="1.2" />
            <circle cx="133" cy="194" r="1.2" /><circle cx="137" cy="194" r="1.2" /><circle cx="141" cy="194" r="1.2" /><circle cx="145" cy="194" r="1.2" />
            <circle cx="133" cy="199" r="1.2" /><circle cx="137" cy="199" r="1.2" /><circle cx="141" cy="199" r="1.2" /><circle cx="145" cy="199" r="1.2" />
          </g>
          {/* Tiny red jumper bridge on breadboard */}
          <path d="M133 189 Q139 183 145 189" fill="none" stroke="#ef4444" strokeWidth="1.8" strokeLinecap="round" />
          {/* Blue SG90 micro-servo knee */}
          <rect x="126" y="203" width="26" height="15" rx="2.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.8" />
          <circle cx="144" cy="210.5" r="4.2" fill="#f8fafc" stroke="#1e3a8a" strokeWidth="1.4" />
          {/* Silver/grey metal L-bracket foot with brass bolts */}
          <path d="M124 218h30a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-30a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <circle cx="131" cy="226.5" r="2.6" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="148" cy="226.5" r="2.6" fill="#f59e0b" stroke="#78350f" strokeWidth="1.2" />
        </g>

        {/* === LEFT ARM: Blue SG90 micro servo + braided red/yellow/black jumper wires + red alligator clip === */}
        <g>
          {/* Translucent blue SG90 micro servo shoulder */}
          <rect x="44" y="112" width="18" height="24" rx="3" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
          {/* White nylon servo horn */}
          <rect x="40" y="121" width="14" height="6" rx="3" fill="#f8fafc" stroke="#475569" strokeWidth="1.5" />
          <circle cx="49" cy="124" r="2" fill="#64748b" />
          {/* Braided rainbow jumper wires forearm */}
          <path d="M44 125 C32 132, 34 146, 26 156" fill="none" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M46 127 C38 138, 28 143, 28 158" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          <path d="M48 129 C40 135, 36 149, 24 155" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
          {/* Black DuPont crimp sleeve */}
          <rect x="21" y="152" width="9" height="7" rx="1.2" transform="rotate(-32 25 155)" fill="#111827" />
          {/* Red-booted alligator clip hand with silver jaws */}
          <path d="M23 158 L14 166 L20 172 L29 164 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 165 L8 171 L13 172 L10 177 L19 170 Z" fill="#cbd5e1" stroke="#334155" strokeWidth="1.5" strokeLinejoin="round" />
        </g>

        {/* === RIGHT ARM: Yellow TT DC gear motor + silver bracket + green/orange jumper wires + gripper holding 5mm red LED === */}
        <g>
          {/* Iconic yellow TT DC gear motor shoulder */}
          <rect x="168" y="112" width="22" height="17" rx="3" fill="#eab308" stroke="#854d0e" strokeWidth="2" />
          <circle cx="183" cy="120.5" r="4.5" fill="#f8fafc" stroke="#854d0e" strokeWidth="1.4" />
          {/* Silver perforated aluminium arm bar */}
          <path d="M185 117 L203 99 L209 105 L191 123 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="195" cy="112" r="1.7" fill="#475569" />
          <circle cx="201" cy="106" r="1.7" fill="#475569" />
          {/* Orange & green jumper wires looping along arm */}
          <path d="M168 124 C178 134, 194 126, 200 112" fill="none" stroke="#f97316" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M168 127 C180 138, 198 128, 203 114" fill="none" stroke="#22c55e" strokeWidth="2.4" strokeLinecap="round" />
          {/* Mechanical gripper claw */}
          <circle cx="207" cy="99" r="5.5" fill="#334155" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M204 94 L199 82 L207 85" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M211 96 L221 90 L216 99" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Classic 5mm red LED held in gripper */}
          <path d="M211 84v6M214 84v6" stroke="#94a3b8" strokeWidth="1.4" />
          <path d="M209 84a3.8 3.8 0 0 1 7.6 0v2h-7.6z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.4" />
        </g>

        {/* === BODY: REAL RASPBERRY PI 4B GREEN PCB === */}
        <g>
          {/* Authentic Raspberry Pi green PCB */}
          <rect x="62" y="102" width="106" height="78" rx="8" fill="#1b7a3d" stroke="#114d26" strokeWidth="2.6" />
          {/* 4 gold-plated mounting holes */}
          <circle cx="71" cy="111" r="3.4" fill="#f0f9ff" stroke="#eab308" strokeWidth="2.2" />
          <circle cx="159" cy="111" r="3.4" fill="#f0f9ff" stroke="#eab308" strokeWidth="2.2" />
          <circle cx="71" cy="171" r="3.4" fill="#f0f9ff" stroke="#eab308" strokeWidth="2.2" />
          <circle cx="159" cy="171" r="3.4" fill="#f0f9ff" stroke="#eab308" strokeWidth="2.2" />

          {/* Authentic 40-pin GPIO header strip across top edge */}
          <rect x="80" y="105" width="68" height="10" rx="1.5" fill="#111827" />
          <g fill="#facc15">
            <rect x="83" y="107" width="2.4" height="2.4" /><rect x="88" y="107" width="2.4" height="2.4" /><rect x="93" y="107" width="2.4" height="2.4" /><rect x="98" y="107" width="2.4" height="2.4" /><rect x="103" y="107" width="2.4" height="2.4" /><rect x="108" y="107" width="2.4" height="2.4" /><rect x="113" y="107" width="2.4" height="2.4" /><rect x="118" y="107" width="2.4" height="2.4" /><rect x="123" y="107" width="2.4" height="2.4" /><rect x="128" y="107" width="2.4" height="2.4" /><rect x="133" y="107" width="2.4" height="2.4" /><rect x="138" y="107" width="2.4" height="2.4" /><rect x="143" y="107" width="2.4" height="2.4" />
            <rect x="83" y="111" width="2.4" height="2.4" /><rect x="88" y="111" width="2.4" height="2.4" /><rect x="93" y="111" width="2.4" height="2.4" /><rect x="98" y="111" width="2.4" height="2.4" /><rect x="103" y="111" width="2.4" height="2.4" /><rect x="108" y="111" width="2.4" height="2.4" /><rect x="113" y="111" width="2.4" height="2.4" /><rect x="118" y="111" width="2.4" height="2.4" /><rect x="123" y="111" width="2.4" height="2.4" /><rect x="128" y="111" width="2.4" height="2.4" /><rect x="133" y="111" width="2.4" height="2.4" /><rect x="138" y="111" width="2.4" height="2.4" /><rect x="143" y="111" width="2.4" height="2.4" />
          </g>

          {/* Subtle green PCB copper traces */}
          <g stroke="#2ea85a" strokeWidth="1.8" fill="none" strokeLinecap="round">
            <path d="M74 128 H88 L93 133" />
            <path d="M74 148 H88" />
            <path d="M78 164 H96 L102 158" />
            <path d="M126 144 H140" />
            <path d="M126 156 H140" />
          </g>

          {/* Metallic silver Broadcom SoC CPU */}
          <rect x="91" y="127" width="32" height="32" rx="3" fill="#cbd5e1" stroke="#475569" strokeWidth="1.8" />
          <rect x="95" y="131" width="24" height="24" rx="2" fill="#e2e8f0" />
          <text x="107" y="147" textAnchor="middle" fill="#334155" fontFamily="ui-monospace, Consolas, monospace" fontSize="11" fontWeight="800">
            Pi
          </text>

          {/* Black LPDDR4 RAM chip below/beside CPU */}
          <rect x="70" y="131" width="15" height="22" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.3" />

          {/* Silver Wi-Fi metal shield can (top left of Pi) */}
          <rect x="70" y="118" width="14" height="10" rx="1.5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.2" />

          {/* Silver USB + Ethernet ports along right edge (authentic Pi silhouette!) */}
          <rect x="148" y="119" width="22" height="15" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.6" />
          <rect x="163" y="123" width="5" height="7" fill="#2563eb" />
          <rect x="148" y="137" width="22" height="15" rx="2" fill="#cbd5e1" stroke="#475569" strokeWidth="1.6" />
          <rect x="163" y="141" width="5" height="7" fill="#1e293b" />
          <rect x="148" y="155" width="22" height="16" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="1.6" />
          <rect x="163" y="159" width="5" height="8" fill="#fbbf24" />

          {/* Tiny USB-C + micro-HDMI ports on bottom edge */}
          <rect x="86" y="174" width="13" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" />
          <rect x="105" y="174" width="10" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" />
          <rect x="120" y="174" width="10" height="6" rx="1.5" fill="#cbd5e1" stroke="#475569" strokeWidth="1.3" />

          {/* Red PWR & Green ACT LEDs */}
          <circle cx="71" cy="160" r="2.6" fill="#ef4444" />
          <circle cx="78" cy="160" r="2.6" fill="#4ade80" />
        </g>

        {/* === NECK: REAL RAINBOW DUPONT JUMPER WIRES PLUGGING INTO GPIO === */}
        <g>
          <path d="M101 89 C100 96, 98 100, 99 107" fill="none" stroke="#ef4444" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M109 89 C109 96, 108 101, 109 107" fill="none" stroke="#facc15" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M117 89 C118 96, 119 101, 119 107" fill="none" stroke="#22c55e" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M125 89 C127 96, 129 100, 129 107" fill="none" stroke="#3b82f6" strokeWidth="3.2" strokeLinecap="round" />
          {/* Black DuPont 4-pin female housing plugged into Pi GPIO */}
          <rect x="96" y="101" width="36" height="6" rx="1" fill="#111827" />
        </g>

        {/* === HEAD: REAL MAX7219 8x8 RED LED MATRIX MODULE + SILVER M3 BOLTS === */}
        <g>
          {/* 5 metallic header pins sticking out top (VCC GND DIN CS CLK) + bent orange jumper wire */}
          <rect x="95" y="20" width="3.2" height="12" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <rect x="103" y="19" width="3.2" height="13" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <rect x="111" y="18" width="3.2" height="14" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <rect x="119" y="19" width="3.2" height="13" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <rect x="127" y="20" width="3.2" height="12" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="1.2" />
          <path d="M129 20 C134 11, 143 10, 148 13" fill="none" stroke="#f97316" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="149" cy="13" r="3" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />

          {/* Silver Frankenstein M3 hex bolts on sides of head */}
          <rect x="54" y="54" width="12" height="13" rx="2.5" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <line x1="57" y1="60.5" x2="63" y2="60.5" stroke="#334155" strokeWidth="1.8" />
          <rect x="164" y="54" width="12" height="13" rx="2.5" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
          <line x1="167" y1="60.5" x2="173" y2="60.5" stroke="#334155" strokeWidth="1.8" />

          {/* MAX7219 dark green breakout PCB carrier */}
          <rect x="65" y="30" width="100" height="62" rx="6" fill="#155e34" stroke="#0c3d21" strokeWidth="2.4" />
          {/* 4 corner gold mounting holes */}
          <circle cx="71" cy="36" r="2.4" fill="#f0f9ff" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="159" cy="36" r="2.4" fill="#f0f9ff" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="71" cy="86" r="2.4" fill="#f0f9ff" stroke="#facc15" strokeWidth="1.5" />
          <circle cx="159" cy="86" r="2.4" fill="#f0f9ff" stroke="#facc15" strokeWidth="1.5" />

          {/* Matte-black LED Matrix housing */}
          <rect x="76" y="34" width="78" height="54" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1.6" />

          {/* Unlit background 10x6 square pixel grid */}
          <g fill="#263245">
            {[0, 1, 2, 3, 4, 5].map((row) =>
              [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((col) => (
                <rect
                  key={`${row}-${col}`}
                  x={80.5 + col * 7.1}
                  y={38.5 + row * 7.8}
                  width="5"
                  height="5"
                  rx="0.7"
                />
              )),
            )}
          </g>

          {/* Lit crisp SQUARE WHITE pixel eyes (friendly blinking) */}
          <g className="mascot-blink" fill="#ffffff">
            {/* Left eye (2x2 white pixel square) */}
            <rect x={80.5 + 1 * 7.1} y={38.5 + 1 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 2 * 7.1} y={38.5 + 1 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 1 * 7.1} y={38.5 + 2 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 2 * 7.1} y={38.5 + 2 * 7.8} width="5" height="5" rx="0.7" />
            {/* Right eye (2x2 white pixel square) */}
            <rect x={80.5 + 7 * 7.1} y={38.5 + 1 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 8 * 7.1} y={38.5 + 1 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 7 * 7.1} y={38.5 + 2 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 8 * 7.1} y={38.5 + 2 * 7.8} width="5" height="5" rx="0.7" />
          </g>

          {/* Lit crisp SQUARE WHITE pixel smile */}
          <g fill="#ffffff">
            <rect x={80.5 + 2 * 7.1} y={38.5 + 4 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 3 * 7.1} y={38.5 + 5 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 4 * 7.1} y={38.5 + 5 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 5 * 7.1} y={38.5 + 5 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 6 * 7.1} y={38.5 + 5 * 7.8} width="5" height="5" rx="0.7" />
            <rect x={80.5 + 7 * 7.1} y={38.5 + 4 * 7.8} width="5" height="5" rx="0.7" />
          </g>
        </g>
      </g>
    </svg>
  )
}
