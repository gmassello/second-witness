import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const SANS = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = 'Menlo, "SF Mono", Monaco, monospace';
const ACCENT = "#4fd1e0";
const TRAIL = "#f5a524";
const TEXT = "#e8eaed";
const MUTED = "#8a8f98";

const k = (t: number, a: number, b: number) =>
  interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });

const stars = Array.from({ length: 260 }, (_, i) => {
  const r = (n: number) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  const a = Math.abs(r(1)), b = Math.abs(r(2)), c = Math.abs(r(3));
  return { x: a * 1920, y: b * 860, size: 0.6 + c * 2.2, phase: c * 6.28 };
});

const HEAD0 = { x: 260, y: 120 };
const HEAD1 = { x: 1180, y: 470 };
const CAM_A = { x: 470, y: 930 };
const CAM_B = { x: 1560, y: 950 };

const Camera = ({ x, y, color, label, on }: { x: number; y: number; color: string; label: string; on: number }) => (
  <g opacity={0.35 + 0.65 * on}>
    <rect x={x - 26} y={y - 18} width={52} height={36} rx={8} fill="#0f1114" stroke={color} strokeWidth={3} />
    <circle cx={x + 8} cy={y} r={9} fill="none" stroke={color} strokeWidth={3} />
    <text x={x} y={y + 58} fill={on > 0.5 ? color : MUTED} fontFamily={MONO} fontSize={26} textAnchor="middle">{label}</text>
  </g>
);

export const Intro = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const fly = k(t, 0.8, 2.8);
  const hx = HEAD0.x + (HEAD1.x - HEAD0.x) * fly;
  const hy = HEAD0.y + (HEAD1.y - HEAD0.y) * fly;
  const tail = 320 * Math.min(1, fly * 3) * (t < 2.8 ? 1 : 1 - k(t, 2.8, 3.6) * 0.6);
  const dx = HEAD1.x - HEAD0.x, dy = HEAD1.y - HEAD0.y, len = Math.hypot(dx, dy);
  const tx = hx - (dx / len) * tail, ty = hy - (dy / len) * tail;
  const seenA = k(t, 1.5, 2.0);
  const seenB = k(t, 2.6, 3.1);
  const track = k(t, 3.1, 3.8);
  const orbit = k(t, 3.6, 5.2);
  const line1 = k(t, 3.8, 4.4) * (1 - k(t, 6.4, 6.9));
  const title = spring({ frame: frame - 6.6 * fps, fps, config: { damping: 14 } });
  const skyFade = 1 - 0.55 * k(t, 6.4, 7.2);
  const orbitPath = `M ${HEAD0.x + 40} ${HEAD0.y + 14} C 620 -80, 1500 -60, 1700 260 S 1400 640, 1180 470`;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 110%, #10202a 0%, #06080b 55%, #020304 100%)" }}>
      <svg width={width} height={height} style={{ position: "absolute", opacity: skyFade }}>
        <defs>
          <linearGradient id="tail" x1={tx} y1={ty} x2={hx} y2={hy} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.7" stopColor="#bfefff" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="1" stopColor="#bfefff" stopOpacity="0" />
          </radialGradient>
        </defs>
        {stars.map((s, i) => (
          <circle key={i} cx={(s.x + t * 6) % 1920} cy={s.y} r={s.size} fill="#fff" opacity={(0.35 + 0.35 * Math.sin(t * 2 + s.phase)) * k(t, 0, 0.8)} />
        ))}
        <path d="M0 1000 Q 300 960 640 990 T 1300 975 T 1920 990 L1920 1080 L0 1080 Z" fill="#030405" />
        {seenA > 0 ? <line x1={CAM_A.x} y1={CAM_A.y - 20} x2={CAM_A.x + (hx - CAM_A.x) * seenA} y2={CAM_A.y - 20 + (hy - CAM_A.y + 20) * seenA} stroke={ACCENT} strokeWidth={3} strokeDasharray="10 8" /> : null}
        {seenB > 0 ? <line x1={CAM_B.x} y1={CAM_B.y - 20} x2={CAM_B.x + (hx - CAM_B.x) * seenB} y2={CAM_B.y - 20 + (hy - CAM_B.y + 20) * seenB} stroke={TRAIL} strokeWidth={3} strokeDasharray="10 8" /> : null}
        {fly > 0 ? (
          <>
            <line x1={tx} y1={ty} x2={hx} y2={hy} stroke="url(#tail)" strokeWidth={6} strokeLinecap="round" />
            <circle cx={hx} cy={hy} r={26 * (1 - 0.6 * track)} fill="url(#glow)" />
          </>
        ) : null}
        {track > 0 ? <line x1={HEAD0.x + (HEAD1.x - HEAD0.x) * 0.55} y1={HEAD0.y + (HEAD1.y - HEAD0.y) * 0.55} x2={HEAD1.x} y2={HEAD1.y} stroke={TRAIL} strokeWidth={5} opacity={track} /> : null}
        {orbit > 0 ? <path d={orbitPath} fill="none" stroke={TRAIL} strokeWidth={3} strokeDasharray="2600" strokeDashoffset={2600 * (1 - orbit)} opacity={0.85} /> : null}
        <Camera x={CAM_A.x} y={CAM_A.y} color={ACCENT} label="camera 1" on={seenA} />
        <Camera x={CAM_B.x} y={CAM_B.y} color={TRAIL} label="camera 2 · second witness" on={seenB} />
        {orbit > 0.2 ? <text x={1720} y={250} fill={TRAIL} fontFamily={MONO} fontSize={28} opacity={orbit}>orbit</text> : null}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center", fontFamily: SANS, fontSize: 52, fontWeight: 600, color: TEXT, opacity: line1, transform: `translateY(${(1 - line1) * 20}px)` }}>
        A meteor gets an orbit only when two cameras see it.
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 410, textAlign: "center", opacity: Math.min(1, title), transform: `scale(${interpolate(title, [0, 1], [0.8, 1])})` }}>
        <div style={{ fontFamily: SANS, fontSize: 120, fontWeight: 800, color: TEXT, letterSpacing: -2 }}>Second Witness</div>
        <div style={{ fontFamily: MONO, fontSize: 34, color: ACCENT, marginTop: 10 }}>who confirms your meteor camera</div>
      </div>
    </AbsoluteFill>
  );
};
