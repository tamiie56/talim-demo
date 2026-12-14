// Flat illustrations for the student panel themes (no image files, no network): every class / group gets its own scene.
// Colours come from the theme (CSS vars set in student-themes.css): --aw white-ish, --a1 light brand, --a2 accent.
//   mode "hero"     the full scene in the welcome banner
//   mode "mini"     the main picture only (sidebar)       mode "icon"  the main picture, tiny (section titles)
//   mode "backdrop" the scene huge and faint behind the page
// To change a scene edit SCENES at the bottom: [piece, x, y, scale, rotation] on a 420 x 260 canvas.

const W = "var(--aw)", A1 = "var(--a1)", A2 = "var(--a2)", K = "#1d1a33";
const N = { stroke: "none" }; // small details never get the cartoon outline
const rad = (d) => (d * Math.PI) / 180;
const ring = (n, r, f) => Array.from({ length: n }, (_, i) => f(Math.cos(rad((360 / n) * i - 90)) * r, Math.sin(rad((360 / n) * i - 90)) * r, (360 / n) * i, i));
const FD = { fontFamily: "var(--font-display), system-ui, sans-serif" };
const line = (extra = {}) => ({ fill: "none", strokeLinecap: "round", strokeLinejoin: "round", ...extra });

const PIECES = {
  Spark: () => <polygon points="0,-22 5.3,-7.3 20.9,-6.8 8.6,2.8 12.9,17.8 0,9.2 -12.9,17.8 -8.6,2.8 -20.9,-6.8 -5.3,-7.3" fill={A2} />,
  Cloud: () => <path d="M-28 18a14 14 0 0 1 0-28 20 20 0 0 1 36-10 16 16 0 0 1 22 18 12 12 0 0 1-2 20z" fill={W} />,
  Sun: () => <g><circle r="18" fill={A2} />{ring(10, 0, (x, y, a, i) => <rect key={i} x="-2.5" y="-35" width="5" height="12" rx="2.5" fill={A2} transform={`rotate(${a})`} {...N} />)}</g>,
  Rainbow: () => <g {...line({ strokeWidth: 8 })}><path d="M-52 22a52 52 0 0 1 104 0" stroke="#ff7a7a" /><path d="M-42 22a42 42 0 0 1 84 0" stroke={A2} /><path d="M-32 22a32 32 0 0 1 64 0" stroke={W} /><path d="M-22 22a22 22 0 0 1 44 0" stroke={A1} /></g>,
  Lion: () => (
    <g>
      {ring(10, 33, (x, y, a, i) => <circle key={i} cx={x} cy={y} r="14" fill={A2} />)}
      <circle cx="-24" cy="-27" r="8" fill="#ffc861" /><circle cx="24" cy="-27" r="8" fill="#ffc861" />
      <circle r="31" fill="#ffc861" />
      <circle cx="-11" cy="-5" r="4.2" fill={K} {...N} /><circle cx="11" cy="-5" r="4.2" fill={K} {...N} />
      <ellipse cy="9" rx="10" ry="7" fill="#fff0cf" {...N} />
      <path d="M-4.5 4h9l-4.5 6z" fill="#e8765a" {...N} />
      <path d="M0 10v4q-5 5-9 1M0 14q5 5 9 1" {...line({ stroke: K, strokeWidth: 2.4 })} />
      <circle cx="-20" cy="5" r="4" fill="#ff9aa2" opacity=".85" {...N} /><circle cx="20" cy="5" r="4" fill="#ff9aa2" opacity=".85" {...N} />
    </g>
  ),
  Balloon: () => <g><path d="M0 6q-9 18 5 38" {...line({ stroke: W, strokeWidth: 2 })} /><path d="M0 4l-5 8h10z" fill={A2} /><ellipse cy="-16" rx="19" ry="23" fill={A2} /><ellipse cx="-7" cy="-24" rx="4" ry="7" fill={W} opacity=".55" {...N} transform="rotate(20 -7 -24)" /></g>,
  Blocks: () => (
    <g>
      <rect x="-46" y="-2" width="40" height="40" rx="7" fill={A2} /><text x="-26" y="28" textAnchor="middle" fontSize="26" fontWeight="800" fill={K} style={FD} {...N}>A</text>
      <rect x="-2" y="-2" width="40" height="40" rx="7" fill={W} /><text x="18" y="28" textAnchor="middle" fontSize="26" fontWeight="800" fill={K} style={FD} {...N}>B</text>
      <g transform="rotate(-10 -4 -26)"><rect x="-24" y="-44" width="40" height="40" rx="7" fill={A1} /><text x="-4" y="-15" textAnchor="middle" fontSize="26" fontWeight="800" fill={K} style={FD} {...N}>C</text></g>
    </g>
  ),
  Pencil: () => <g transform="rotate(-35)"><rect x="-8" y="-44" width="16" height="70" fill={A2} /><rect x="-8" y="-44" width="16" height="11" fill={A1} /><path d="M-8 26h16l-8 19z" fill={W} /><path d="M-3.4 37h6.8l-3.4 8z" fill={K} {...N} /></g>,
  Book: () => <g><rect x="-26" y="-34" width="52" height="68" rx="5" fill={A1} /><rect x="-26" y="-34" width="11" height="68" rx="4" fill={W} /><rect x="-7" y="-20" width="26" height="6" rx="3" fill={W} {...N} /><rect x="-7" y="-8" width="18" height="5" rx="2.5" fill={W} opacity=".7" {...N} /></g>,
  Rocket: () => <g transform="rotate(45)"><path d="M-12 24l-14 16 16-3zM12 24l14 16-16-3z" fill={A2} /><path d="M0-46c14 11 18 32 14 54h-28c-4-22 0-43 14-54z" fill={W} /><circle cy="-14" r="7" fill={A1} /><path d="M-7 36q7 24 14 0z" fill="#ffb020" {...N} /></g>,
  Planet: () => <g><circle r="25" fill={A1} /><path d="M-15-8q11-7 24 0M-19 7q17 7 36-2" {...line({ stroke: W, strokeWidth: 3 })} opacity=".5" /><ellipse rx="44" ry="10" transform="rotate(-20)" {...line({ stroke: A2, strokeWidth: 5 })} /></g>,
  Gamepad: () => <g><rect x="-46" y="-24" width="92" height="48" rx="24" fill={A1} /><g fill={W} {...N}><rect x="-31" y="-3" width="20" height="6" rx="3" /><rect x="-24" y="-10" width="6" height="20" rx="3" /></g><circle cx="26" cy="-8" r="5.5" fill={A2} {...N} /><circle cx="36" cy="4" r="5.5" fill={W} {...N} /><circle cx="16" cy="4" r="5.5" fill={W} {...N} /></g>,
  Robot: () => <g><path d="M0-26v-14" {...line({ stroke: A2, strokeWidth: 4 })} /><circle cy="-42" r="5" fill={A2} /><rect x="-28" y="-26" width="56" height="48" rx="11" fill={A1} /><circle cx="-11" cy="-6" r="7" fill={W} {...N} /><circle cx="11" cy="-6" r="7" fill={W} {...N} /><circle cx="-11" cy="-5" r="3" fill={K} {...N} /><circle cx="11" cy="-5" r="3" fill={K} {...N} /><rect x="-12" y="9" width="24" height="6" rx="3" fill={K} {...N} /><rect x="-34" y="-8" width="6" height="16" rx="3" fill={A2} /><rect x="28" y="-8" width="6" height="16" rx="3" fill={A2} /></g>,
  Trophy: () => <g><path d="M-22-32h-14a13 13 0 0 0 15 24M22-32h14a13 13 0 0 1-15 24" {...line({ stroke: A2, strokeWidth: 5 })} /><path d="M-22-36h44v24a22 22 0 0 1-44 0z" fill={A2} /><rect x="-5" y="10" width="10" height="16" fill={A2} /><rect x="-18" y="26" width="36" height="9" rx="3" fill={W} /></g>,
  Atom: () => <g><g {...line({ stroke: W, strokeWidth: 3 })}><ellipse rx="46" ry="17" /><ellipse rx="46" ry="17" transform="rotate(60)" /><ellipse rx="46" ry="17" transform="rotate(120)" /></g><circle r="8" fill={A2} /><circle cx="46" r="4.5" fill={A1} {...N} /><circle cx="-23" cy="-40" r="4.5" fill={A1} {...N} /><circle cx="-23" cy="40" r="4.5" fill={A1} {...N} /></g>,
  Flask: () => <g><path d="M-9-44h18v26l25 54a7 7 0 0 1-6 10h-56a7 7 0 0 1-6-10l25-54z" fill={W} /><path d="M-22 10h44l12 26a7 7 0 0 1-6 10h-56a7 7 0 0 1-6-10z" fill={A2} {...N} /><circle cx="-6" cy="28" r="4" fill={W} opacity=".7" {...N} /><circle cx="8" cy="20" r="3" fill={W} opacity=".7" {...N} /></g>,
  Microscope: () => <g><rect x="-32" y="36" width="64" height="9" rx="3" fill={W} /><path d="M-6 36c34 0 38-44 8-64" {...line({ stroke: A1, strokeWidth: 9 })} /><g transform="rotate(25)"><rect x="-9" y="-48" width="18" height="48" rx="4" fill={A2} /><rect x="-5" y="-2" width="10" height="12" fill={W} /></g><rect x="-24" y="20" width="38" height="6" rx="2" fill={W} /></g>,
  Telescope: () => <g><g transform="rotate(-25)"><rect x="-52" y="-9" width="10" height="18" rx="2" fill={W} /><rect x="-44" y="-12" width="72" height="24" rx="4" fill={A1} /><rect x="26" y="-9" width="22" height="18" rx="3" fill={A2} /></g><path d="M-4 8L-22 46M2 10v38M8 8l16 38" {...line({ stroke: W, strokeWidth: 5 })} /></g>,
  Chart: () => <g><rect x="-44" y="16" width="16" height="22" rx="3" fill={A1} /><rect x="-22" y="0" width="16" height="38" rx="3" fill={A1} /><rect x="0" y="-14" width="16" height="52" rx="3" fill={A1} /><rect x="22" y="-32" width="16" height="70" rx="3" fill={A2} /><path d="M-46-6L-16-24 4-12 38-46" {...line({ stroke: W, strokeWidth: 4 })} /><path d="M26-46h16v16z" fill={W} {...N} /></g>,
  Coins: () => <g>{[0, 1, 2].map((i) => { const y = 24 - i * 14; return <g key={i}><rect x="-26" y={y} width="52" height="12" fill={A2} /><ellipse cy={y + 12} rx="26" ry="9" fill={A2} /><ellipse cy={y} rx="26" ry="9" fill={i === 2 ? W : A1} /></g>; })}<text y="1" textAnchor="middle" fontSize="13" fontWeight="800" fill={K} style={FD} {...N}>৳</text></g>,
  Calculator: () => <g><rect x="-30" y="-40" width="60" height="80" rx="9" fill={W} /><rect x="-22" y="-32" width="44" height="18" rx="4" fill={A1} {...N} />{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-22 + c * 16} y={-6 + r * 16} width="12" height="11" rx="3" fill={c === 2 && r === 2 ? A2 : A1} opacity=".8" {...N} />))}</g>,
  Palette: () => <g><path d="M-2-34C28-34 48-16 48 4c0 15-15 15-21 10-9-6-17 4-9 13 6 7-3 12-20 12C-32 39-48 20-48 0S-22-34-2-34z" fill={W} /><circle cx="-24" cy="-8" r="7" fill={A2} {...N} /><circle cx="-6" cy="-20" r="7" fill={A1} {...N} /><circle cx="16" cy="-14" r="7" fill="#ff6b6b" {...N} /><circle cx="-26" cy="14" r="7" fill="#4dabf7" {...N} /></g>,
  Scroll: () => <g><rect x="-34" y="-26" width="68" height="52" rx="4" fill={W} />{[0, 1, 2, 3].map((i) => <rect key={i} x="-24" y={-16 + i * 11} width={i === 3 ? 30 : 48} height="4" rx="2" fill={A1} {...N} />)}<rect x="-40" y="-33" width="80" height="11" rx="5.5" fill={A2} /><rect x="-40" y="22" width="80" height="11" rx="5.5" fill={A2} /></g>,
  Quill: () => <g transform="rotate(35)"><path d="M0-46C27-30 27 6 0 30-27 6-27-30 0-46z" fill={W} /><path d="M0-38V46" {...line({ stroke: A2, strokeWidth: 3 })} /></g>,
  Globe: () => <g><circle r="38" fill={A1} /><g {...line({ stroke: W, strokeWidth: 2.5 })}><ellipse rx="16" ry="38" /><path d="M-38 0h76M-33-19h66M-33 19h66" /></g><path d="M-22 46h44" {...line({ stroke: W, strokeWidth: 5 })} /></g>,
  Mosque: () => <g><rect x="-68" y="-8" width="14" height="46" fill={A1} /><path d="M-68-8l7-22 7 22z" fill={A2} /><rect x="54" y="-8" width="14" height="46" fill={A1} /><path d="M54-8l7-22 7 22z" fill={A2} /><path d="M-38 38v-20a38 38 0 0 1 76 0v20z" fill={W} /><rect x="-1.5" y="-36" width="3" height="16" fill={A2} {...N} /><path d="M7-58a12 12 0 1 0 5 19 10 10 0 1 1-5-19z" fill={A2} {...N} /><path d="M-12 38v-13a12 12 0 0 1 24 0v13z" fill={A1} {...N} /></g>,
  Gear: () => <g><circle r="26" fill={A1} />{ring(8, 0, (x, y, a, i) => <rect key={i} x="-6" y="-37" width="12" height="15" rx="3" fill={A1} transform={`rotate(${a})`} {...N} />)}<circle r="10" fill={A2} {...N} /></g>,
  Wrench: () => <g transform="rotate(-40)"><rect x="-7" y="-14" width="14" height="66" rx="6" fill={W} /><circle cy="-26" r="18" fill={W} /><circle cy="-26" r="7" fill={A1} {...N} /></g>,
  Heart: () => <g><path d="M0 36C-48 6-36-32 0-13 36-32 48 6 0 36z" fill={A2} /><path d="M-54 4h24l8-18 10 36 9-20h42" {...line({ stroke: W, strokeWidth: 4 })} /></g>,
  Stethoscope: () => <g><path d="M-26-36v22a26 26 0 0 0 52 0v-22M0 12v20a16 16 0 0 0 32 0v-6" {...line({ stroke: W, strokeWidth: 6 })} /><circle cx="32" cy="18" r="10" fill={A2} /><circle cx="-26" cy="-38" r="5" fill={W} /><circle cx="26" cy="-38" r="5" fill={W} /></g>,
  Cross: () => <path d="M-10-34h20v24h24v20h-24v24h-20v-24h-24v-20h24z" fill={W} />,
  Cap: () => <g><path d="M-28 4v20c0 9 56 9 56 0V4l-28 12z" fill={A1} /><path d="M0-30l54 22-54 22-54-22z" fill={W} /><path d="M46-4v30" {...line({ stroke: A2, strokeWidth: 3.5 })} /><circle cx="46" cy="30" r="5" fill={A2} /></g>,
  Building: () => <g><path d="M-52-10L0-42l52 32z" fill={W} />{[-38, -17, 4, 25].map((x) => <rect key={x} x={x} y="-5" width="13" height="38" fill={A1} />)}<rect x="-54" y="33" width="108" height="9" rx="2" fill={W} /></g>,
  Plane: () => <g><path d="M-70 32q20 8 30-10" {...line({ stroke: A2, strokeWidth: 3, strokeDasharray: "2 7" })} /><path d="M-54 2L54-36 20 44 5 11z" fill={W} /><path d="M5 11L54-36" {...line({ stroke: A1, strokeWidth: 3 })} /></g>,
  Bubbles: () => <g><rect x="-50" y="-36" width="66" height="42" rx="13" fill={W} /><path d="M-32 6l-5 15 17-15z" fill={W} /><text x="-17" y="-8" textAnchor="middle" fontSize="20" fontWeight="800" fill={A1} style={FD} {...N}>Hi!</text><rect x="-8" y="0" width="58" height="36" rx="13" fill={A2} /><path d="M32 36l8 13-3-13z" fill={A2} /><text x="21" y="26" textAnchor="middle" fontSize="19" fontWeight="800" fill={K} style={FD} {...N}>Aa</text></g>,
  Laptop: () => <g><rect x="-48" y="-36" width="96" height="64" rx="7" fill={W} /><rect x="-42" y="-30" width="84" height="52" rx="3" fill={K} {...N} /><g {...N}><rect x="-34" y="-22" width="26" height="4" rx="2" fill={A2} /><rect x="-26" y="-12" width="44" height="4" rx="2" fill={W} /><rect x="-26" y="-2" width="30" height="4" rx="2" fill={A1} /><rect x="-34" y="8" width="20" height="4" rx="2" fill={A2} /></g><path d="M-62 32h124l-8 11h-108z" fill={A1} /></g>,
  Brackets: () => <text textAnchor="middle" fontSize="58" fontWeight="800" fontFamily="monospace" fill={A2} {...N}>{"</>"}</text>,
  Bridge: () => <g><rect x="-36" y="-38" width="7" height="64" fill={W} /><rect x="29" y="-38" width="7" height="64" fill={W} /><path d="M-66 24Q-32-44 0 8Q32-44 66 24" {...line({ stroke: A2, strokeWidth: 3.5 })} /><path d="M-66 26h132" {...line({ stroke: W, strokeWidth: 7 })} /><path d="M-62 44q8-7 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0" {...line({ stroke: A1, strokeWidth: 3 })} /></g>,
  SetSquare: () => <g><path d="M-38 36V-32L36 36z" {...line({ stroke: W, strokeWidth: 5 })} /><path d="M-24 20V0l20 20z" fill={A2} {...N} /></g>,
  Scales: () => <g><path d="M0-40V34M-40-28h80" {...line({ stroke: W, strokeWidth: 5 })} /><path d="M-40-28L-58 8M-40-28L-22 8M40-28L22 8M40-28L58 8" {...line({ stroke: W, strokeWidth: 2 })} /><path d="M-60 8h40c0 12-8 17-20 17S-60 20-60 8z" fill={A2} /><path d="M20 8h40c0 12-8 17-20 17S20 20 20 8z" fill={A2} /><rect x="-20" y="34" width="40" height="8" rx="3" fill={A1} /></g>,
  Board: () => <g><rect x="-50" y="-36" width="100" height="66" rx="6" fill={A2} /><rect x="-43" y="-29" width="86" height="52" rx="3" fill={K} {...N} /><path d="M-30-14h40M-30-1h58M-30 12h28" {...line({ stroke: W, strokeWidth: 3, opacity: 0.85 })} /><rect x="-30" y="30" width="60" height="6" rx="3" fill={A1} /></g>,
  Apple: () => <g><path d="M0-14C-10-26-34-20-32 6c2 20 14 32 24 32 4 0 6-2 8-2s4 2 8 2c10 0 22-12 24-32 2-26-22-32-32-20z" fill="#ff6b6b" /><path d="M2-18q14-18 26-10-6 14-26 10z" fill={A2} /></g>,
};

// canvas 420 x 260. `main` is the picture used on its own (sidebar, section titles).
const SPARKS = [["Spark", 40, 30, 0.5], ["Spark", 390, 215, 0.45]];
const SCENES = {
  primary: { main: "Lion", items: [["Cloud", 70, 50, 1.2], ["Cloud", 350, 40, 1], ["Rainbow", 210, 205, 2.4], ["Lion", 210, 150, 1.5], ["Balloon", 66, 140, 1.4], ["Balloon", 354, 128, 1.2], ["Blocks", 84, 226, 0.9], ["Pencil", 342, 214, 1.2], ["Spark", 150, 34, 0.8], ["Spark", 282, 26, 0.7]] },
  junior: { main: "Rocket", shape: "square", items: [["Planet", 320, 78, 1.6], ["Rocket", 172, 126, 2.1], ["Gamepad", 316, 196, 1.4], ["Robot", 52, 208, 0.9], ["Trophy", 232, 220, 0.8], ["Spark", 232, 52, 0.7]] },
  ssc: { main: "Book", items: [["Book", 140, 140, 1.9], ["Pencil", 270, 160, 1.7], ["Cap", 330, 70, 1.1]] },
  "ssc:science": { main: "Microscope", items: [["Microscope", 130, 134, 1.9], ["Flask", 262, 150, 1.5], ["Atom", 336, 64, 1.1], ["Spark", 210, 40, 0.6]] },
  "ssc:commerce": { main: "Chart", items: [["Chart", 140, 140, 2], ["Coins", 282, 170, 1.5], ["Calculator", 342, 68, 1.2]] },
  "ssc:arts": { main: "Palette", items: [["Palette", 140, 138, 1.8], ["Book", 270, 150, 1.3], ["Pencil", 336, 150, 1.5], ["Spark", 222, 42, 0.7]] },
  hsc: { main: "Cap", items: [["Cap", 150, 120, 2.1], ["Book", 292, 160, 1.5], ["Pencil", 340, 66, 1.2]] },
  "hsc:science": { main: "Atom", items: [["Atom", 142, 132, 2], ["Telescope", 296, 160, 1.6], ["Flask", 346, 62, 0.9]] },
  "hsc:commerce": { main: "Chart", items: [["Chart", 140, 140, 2], ["Coins", 292, 170, 1.4], ["Building", 346, 66, 0.9]] },
  "hsc:arts": { main: "Book", items: [["Book", 140, 140, 1.8], ["Scroll", 276, 148, 1.5], ["Quill", 346, 64, 1.2], ["Spark", 212, 36, 0.6]] },
  madrasa: { main: "Mosque", items: [["Mosque", 214, 140, 2.2], ["Spark", 60, 70, 0.8], ["Spark", 70, 200, 0.5], ["Spark", 356, 50, 0.6]] },
  technical: { main: "Gear", items: [["Gear", 142, 140, 2.1], ["Gear", 262, 90, 1.3], ["Wrench", 330, 178, 1.5]] },
  "admission-medical": { main: "Heart", items: [["Heart", 138, 132, 1.8], ["Stethoscope", 292, 150, 1.6], ["Cross", 352, 56, 0.9]] },
  "admission-engineering": { main: "Bridge", items: [["Bridge", 150, 134, 1.9], ["Gear", 330, 70, 1.2], ["SetSquare", 352, 198, 0.9]] },
  "admission-university": { main: "Cap", items: [["Cap", 148, 118, 2.2], ["Building", 300, 162, 1.5], ["Book", 352, 58, 0.9]] },
  university: { main: "Building", items: [["Building", 148, 150, 1.8], ["Book", 304, 176, 1.2], ["Cap", 336, 66, 1.2]] },
  bcs: { main: "Scales", items: [["Scales", 140, 140, 2], ["Building", 334, 176, 1.1], ["Book", 346, 56, 0.9], ["Spark", 222, 40, 0.7]] },
  bank: { main: "Building", items: [["Building", 148, 140, 2], ["Coins", 292, 170, 1.5], ["Chart", 348, 62, 0.8]] },
  "govt-job": { main: "Board", items: [["Board", 150, 130, 1.8], ["Apple", 292, 172, 1.4], ["Book", 346, 62, 1]] },
  ielts: { main: "Plane", items: [["Cloud", 340, 52, 1], ["Plane", 150, 122, 2], ["Globe", 292, 160, 1.7]] },
  english: { main: "Bubbles", items: [["Bubbles", 150, 130, 2.1], ["Book", 304, 172, 1.3], ["Spark", 336, 66, 0.8]] },
  skills: { main: "Laptop", items: [["Laptop", 160, 140, 2.1], ["Brackets", 318, 96, 1.4], ["Gear", 330, 188, 0.8]] },
};

function Piece({ name, x = 0, y = 0, s = 1, r = 0 }) {
  const P = PIECES[name];
  if (!P) return null;
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} style={{ strokeWidth: `calc(var(--art-lw, 0px) / ${s})` }}><P /></g>;
}

// small faint copies of the scene's pictures spread over the banner, plus a bit of ground, so the banner is not just one picture on a flat colour
const SPOTS = [[70, 44, -14], [186, 206, 10], [300, 58, 16], [404, 196, -8], [520, 44, 8], [610, 206, -16], [640, 98, 12], [118, 124, 18], [470, 128, -12]];
function Ground({ family }) {
  if (family === "cartoon") return <g stroke="none"><path d="M0 262V212Q140 168 330 214T700 206T1000 196V262z" fill={A1} opacity=".4" /><path d="M0 262V232Q200 198 420 232T1000 224V262z" fill={A1} opacity=".55" /></g>;
  if (family === "arcade") return <g stroke="none" fill={A2}><rect y="244" width="1000" height="3" opacity=".7" />{Array.from({ length: 42 }, (_, i) => <rect key={i} x={i * 24 + 4} y="252" width="14" height="8" opacity={i % 3 ? 0.18 : 0.4} />)}</g>;
  if (family === "teen") return <g stroke="none"><path d="M0 262V226Q125 196 250 226T500 226 750 226 1000 226V262z" fill={A1} opacity=".22" /><path d="M0 262V244Q125 220 250 244T500 244 750 244 1000 244V262z" fill={A1} opacity=".3" /></g>;
  if (family === "focus") return <path d="M0 250H1000" stroke={A2} strokeWidth="2" opacity=".35" />;
  return <ellipse cx="500" cy="340" rx="640" ry="130" fill={W} opacity=".07" stroke="none" />;
}

export default function ThemeArt({ id, mode = "hero", family = "pro", className = "" }) {
  const scene = SCENES[id] || SCENES.ssc;
  if (mode === "scatter") {
    const names = [...new Set(scene.items.map((i) => i[0]).filter((n) => n !== "Spark" && n !== "Cloud"))];
    return (
      <svg className={`sp-art sp-art--scatter ${className}`} viewBox="0 0 1000 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <Ground family={family} />
        <g opacity=".1">{SPOTS.map(([x, y, r], i) => <Piece key={i} name={names[i % names.length]} x={x} y={y} s={0.42} r={r} />)}</g>
        {[[230, 120, 0.3], [560, 150, 0.26], [380, 120, 0.22]].map(([x, y, sc], i) => <Piece key={`k${i}`} name="Spark" x={x} y={y} s={sc} />)}
      </svg>
    );
  }
  const small = mode === "mini" || mode === "icon";
  return (
    <svg className={`sp-art sp-art--${mode} ${className}`} viewBox={small ? "-72 -66 144 132" : "0 0 420 260"} aria-hidden="true" focusable="false"
      style={{ stroke: "var(--art-line, none)", strokeLinejoin: "round" }}>
      {small ? <Piece name={scene.main} /> : (
        <>
          {scene.shape === "square"
            ? <rect x="122" y="44" width="176" height="176" rx="26" transform="rotate(45 210 132)" fill={W} opacity=".09" stroke="none" />
            : <circle cx="210" cy="132" r="112" fill={W} opacity=".09" stroke="none" />}
          <ellipse cx="210" cy="248" rx="150" ry="9" fill="#000" opacity=".2" stroke="none" />
          {SPARKS.map(([n, x, y, s], i) => <Piece key={`s${i}`} name={n} x={x} y={y} s={s} />)}
          {scene.items.map(([n, x, y, s, r], i) => <Piece key={i} name={n} x={x} y={y} s={s} r={r} />)}
        </>
      )}
    </svg>
  );
}
