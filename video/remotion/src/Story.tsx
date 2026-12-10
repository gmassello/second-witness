import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export type Card = { from: number; to: number; number: string; who: string; quote: string; quoted?: boolean };
export type Panel = { title: string; command: string; lines: string[] };
export type Term = Panel & { from: number; to: number; badge: string; ask?: string; answer?: string[]; answerAts?: number[]; delay: number; answerAt: number };
export type Focus = { from: number; to: number; x: number; y: number; scale: number };
export type StoryProps = {
  base: string;
  focus?: Focus[];
  pulses?: number[];
  seconds: number;
  cards: Card[];
  badges?: { from: number; to: number; text: string }[];
  terminals: Term[];
  arch: { from: number; to: number };
  insert: { src: string; from: number; to: number; startFrom?: number };
  live?: Live;
  steps?: { from: number; to: number; text: string }[];
};
export type Voice = { number: string; who: string; quote: string };
export type Live = {
  from: number;
  to: number;
  url: string;
  since: string;
  cameras: number;
  countries: number;
  month: string;
  at: { count: number; voices: number; questions: number };
  praise: Voice[];
  asks: Voice[];
  questions: string[];
};

const SANS = '"Inter", "Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = 'Menlo, "SF Mono", Monaco, monospace';
const BG = "#0b0c0e";
const SURFACE = "#111316";
const LINE = "#23252a";
const TEXT = "#e8eaed";
const MUTED = "#8a8f98";
const ACCENT = "#4fd1e0";
const TRAIL = "#f5a524";

const ease = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

const fadeInOut = (frame: number, fps: number, len: number) =>
  Math.min(ease(frame, 0, 0.4 * fps), 1 - ease(frame, len - 0.4 * fps, len));

const MessageCard = ({ card }: { card: Card }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = (card.to - card.from) * fps;
  const o = fadeInOut(frame, fps, len);
  const y = interpolate(ease(frame, 0, 0.5 * fps), [0, 1], [40, 0]);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "flex-start", padding: "0 0 70px 70px" }}>
      <div style={{ opacity: o, transform: `translateY(${y}px)`, maxWidth: 1180, background: "rgba(17,19,22,0.96)", border: `1px solid ${LINE}`, borderLeft: `6px solid ${ACCENT}`, borderRadius: 14, padding: "26px 34px", boxShadow: "0 18px 60px rgba(0,0,0,0.55)" }}>
        <div style={{ fontFamily: MONO, fontSize: 24, color: MUTED, marginBottom: 12 }}>GMN mailing list · {card.number} · {card.who}</div>
        <div style={{ fontFamily: SANS, fontSize: 44, lineHeight: 1.25, color: TEXT, fontWeight: 500 }}>
          {card.quoted === false ? card.quote : `“${card.quote}”`}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Terminal = ({ panel, delay }: { panel: Panel; delay: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = ease(frame, delay * fps, (delay + 0.5) * fps);
  const typed = Math.floor(interpolate(frame, [(delay + 0.3) * fps, (delay + 1.8) * fps], [0, panel.command.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const shown = ease(frame, (delay + 2.0) * fps, (delay + 2.4) * fps);
  return (
    <div style={{ opacity: o, background: "#07080a", border: `1px solid ${LINE}`, borderRadius: 12, padding: "18px 22px", marginBottom: 26 }}>
      <div style={{ fontFamily: SANS, fontSize: 24, color: ACCENT, fontWeight: 600, marginBottom: 10 }}>{panel.title}</div>
      <div style={{ fontFamily: MONO, fontSize: 21, color: TEXT, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>$ {panel.command.slice(0, typed)}</div>
      <div style={{ opacity: shown, fontFamily: MONO, fontSize: 20, color: MUTED, marginTop: 10, whiteSpace: "pre-wrap" }}>
        {panel.lines.map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
    </div>
  );
};

const Badge = ({ text, len }: { text: string; len: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", justifyContent: "flex-start", padding: "40px 40px 0 0" }}>
      <div style={{ opacity: fadeInOut(frame, fps, len), background: ACCENT, color: "#06222a", fontFamily: SANS, fontWeight: 700, fontSize: 30, padding: "10px 20px", borderRadius: 10 }}>{text}</div>
    </AbsoluteFill>
  );
};

const Surface = ({ t, len }: { t: Term; len: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inn = spring({ frame, fps, config: { damping: 200 } });
  const out = ease(frame, len - 0.5 * fps, len);
  const scale = interpolate(inn, [0, 1], [0.9, 1]) * (1 - 0.1 * out);
  const answered = ease(frame, t.answerAt * fps, (t.answerAt + 0.5) * fps);
  return (
    <AbsoluteFill style={{ background: BG, opacity: Math.min(inn, 1 - out) }}>
      <div style={{ position: "absolute", left: 90, right: 90, top: 60, transform: `scale(${scale})` }}>
        <div style={{ display: "inline-block", background: ACCENT, color: "#06222a", fontFamily: SANS, fontWeight: 700, fontSize: 30, padding: "10px 20px", borderRadius: 10, marginBottom: 26 }}>{t.badge}</div>
        {t.ask ? <div style={{ fontFamily: SANS, fontSize: 38, color: TEXT, marginBottom: 22, opacity: ease(frame, 0.4 * fps, 0.9 * fps) }}>“{t.ask}”</div> : null}
        <div style={{ zoom: 1.5 }}>
          <Terminal panel={t} delay={t.delay} />
        </div>
        {t.answer ? (
          <div style={{ opacity: answered, background: SURFACE, border: `1px solid ${LINE}`, borderLeft: `6px solid ${TRAIL}`, borderRadius: 12, padding: "16px 24px" }}>
            {t.answer.map((l, i) => (
              <div key={i} style={{ opacity: t.answerAts?.[i] === undefined ? 1 : ease(frame, t.answerAts[i] * fps, (t.answerAts[i] + 0.5) * fps), fontFamily: SANS, fontSize: 44, color: TEXT, lineHeight: 1.4 }}>{l}</div>
            ))}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const Node = ({ x, y, w, label, sub, at, color = ACCENT }: { x: number; y: number; w: number; label: string; sub?: string; at: number; color?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at * fps, fps, config: { damping: 18 } });
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, s), transform: `scale(${interpolate(s, [0, 1], [0.85, 1])})`, background: SURFACE, border: `2px solid ${color}`, borderRadius: 16, padding: "20px 22px", textAlign: "center" }}>
      <div style={{ fontFamily: SANS, fontSize: 32, fontWeight: 700, color: TEXT }}>{label}</div>
      {sub ? <div style={{ fontFamily: MONO, fontSize: 21, color: MUTED, marginTop: 8 }}>{sub}</div> : null}
    </div>
  );
};

const Arrow = ({ x1, y1, x2, y2, at }: { x1: number; y1: number; x2: number; y2: number; at: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = ease(frame, at * fps, (at + 0.6) * fps);
  const len = Math.hypot(x2 - x1, y2 - y1);
  return (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ACCENT} strokeWidth={5} strokeDasharray={len} strokeDashoffset={len * (1 - k)} markerEnd={k > 0.95 ? "url(#head)" : undefined} />
  );
};

const Architecture = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 60, textAlign: "center", fontFamily: SANS, fontSize: 46, fontWeight: 700, color: TEXT, opacity: ease(frame, 0, 0.5 * fps) }}>
        How Second Witness uses Relate
      </div>
      <svg style={{ position: "absolute", left: 0, top: 0 }} width={width} height={height}>
        <defs>
          <marker id="head" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill={ACCENT} />
          </marker>
        </defs>
        <Arrow x1={400} y1={300} x2={520} y2={300} at={0.9} />
        <Arrow x1={900} y1={300} x2={1020} y2={300} at={1.9} />
        <Arrow x1={1250} y1={370} x2={1250} y2={470} at={3.0} />
        <Arrow x1={1250} y1={600} x2={270} y2={720} at={4.2} />
        <Arrow x1={1250} y1={600} x2={760} y2={720} at={4.6} />
        <Arrow x1={1250} y1={600} x2={1220} y2={720} at={5.0} />
        <Arrow x1={1250} y1={600} x2={1650} y2={720} at={5.4} />
      </svg>
      <Node x={60} y={240} w={340} label="GMN public files" sub="monthly + daily trajectories" at={0.3} color={MUTED} />
      <Node x={520} y={240} w={380} label="Loader" sub="islands, cut points, could-pair" at={1.3} />
      <Node x={1020} y={240} w={460} label="gmn.rl" sub="one Relate file · 12 months" at={2.3} color={TRAIL} />
      <Node x={1000} y={470} w={500} label="queries/*.cypher" sub="16 queries · the only place that decides" at={3.4} color={TRAIL} />
      <Node x={60} y={720} w={420} label="MCP server" sub="relate-db · tools for agents" at={4.6} />
      <Node x={520} y={720} w={480} label="Browser · in production" sub="Relate WebAssembly, in memory" at={5.0} color={TRAIL} />
      <Node x={1040} y={720} w={360} label="relate CLI" sub="relate --load <url>" at={5.4} />
      <Node x={1440} y={720} w={420} label="Python script" sub="relate-db · relate.connect()" at={5.8} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center", fontFamily: MONO, fontSize: 26, color: MUTED, opacity: ease(frame, 6.6 * fps, 7.2 * fps) }}>
        allShortestPaths for the witness chain · CALL {"{"} … UNION ALL … {"}"} to rank whom to talk to
      </div>
    </AbsoluteFill>
  );
};

const Pill = ({ text, color = ACCENT }: { text: string; color?: string }) => (
  <span style={{ display: "inline-block", background: color, color: "#06222a", fontFamily: SANS, fontWeight: 800, fontSize: 30, padding: "8px 18px", borderRadius: 10, letterSpacing: 2 }}>{text}</span>
);

const VoiceRow = ({ v, at, color }: { v: Voice; at: number; color: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = ease(frame, at * fps, (at + 0.45) * fps);
  return (
    <div style={{ opacity: k, transform: `translateX(${(1 - k) * -30}px)`, background: SURFACE, border: `1px solid ${LINE}`, borderLeft: `6px solid ${color}`, borderRadius: 12, padding: "14px 22px", marginBottom: 16 }}>
      <div style={{ fontFamily: MONO, fontSize: 20, color: MUTED, marginBottom: 6 }}>{v.number} · {v.who}</div>
      <div style={{ fontFamily: SANS, fontSize: 34, color: TEXT, lineHeight: 1.2 }}>{v.quote}</div>
    </div>
  );
};

const LiveScene = ({ l, len }: { l: Live; len: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const out = 1 - ease(frame, len - 0.4 * fps, len);
  const head = ease(frame, 0, 0.6 * fps);
  const count = Math.round(l.cameras * ease(frame, l.at.count * fps, (l.at.count + 0.9) * fps));
  const countOn = ease(frame, l.at.count * fps, (l.at.count + 0.4) * fps) * (1 - ease(frame, (l.at.voices - 0.4) * fps, l.at.voices * fps));
  const voicesOn = ease(frame, l.at.voices * fps, (l.at.voices + 0.4) * fps) * (1 - ease(frame, (l.at.questions - 0.4) * fps, l.at.questions * fps));
  const qOn = ease(frame, l.at.questions * fps, (l.at.questions + 0.4) * fps);
  const big = 1 - ease(frame, (l.at.count - 0.5) * fps, l.at.count * fps);
  return (
    <AbsoluteFill style={{ background: BG, opacity: out }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: interpolate(big, [0, 1], [50, 330]), textAlign: "center", opacity: head }}>
        <Pill text="● LIVE · IN PRODUCTION" />
        <div style={{ fontFamily: SANS, fontSize: interpolate(big, [0, 1], [54, 96]), fontWeight: 800, color: TEXT, marginTop: 22 }}>Second Witness</div>
        <div style={{ fontFamily: MONO, fontSize: interpolate(big, [0, 1], [26, 38]), color: ACCENT, marginTop: 10 }}>{l.url} · since {l.since}</div>
      </div>
      <AbsoluteFill style={{ opacity: countOn, justifyContent: "center", alignItems: "center", paddingTop: 140 }}>
        <div style={{ fontFamily: SANS, fontSize: 190, fontWeight: 800, color: TRAIL, lineHeight: 1 }}>{count.toLocaleString("en-US")}</div>
        <div style={{ fontFamily: SANS, fontSize: 52, color: TEXT, marginTop: 18 }}>cameras in {l.countries} countries uploaded to GMN</div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: MUTED, marginTop: 14 }}>{l.month} · the operators it is built for</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, right: 90, top: 270, display: "flex", gap: 60, opacity: voicesOn }}>
        <div style={{ flex: 1.15 }}>
          <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: ACCENT, marginBottom: 18 }}>They thanked it</div>
          {l.praise.map((v, i) => <VoiceRow key={i} v={v} at={l.at.voices + 0.2 + i * 0.45} color={ACCENT} />)}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: SANS, fontSize: 34, fontWeight: 700, color: TRAIL, marginBottom: 18 }}>…and asked for more</div>
          {l.asks.map((v, i) => <VoiceRow key={i} v={v} at={l.at.voices + 2.2 + i * 0.45} color={TRAIL} />)}
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, textAlign: "center", opacity: qOn }}>
        <div style={{ fontFamily: SANS, fontSize: 40, fontWeight: 700, color: ACCENT, marginBottom: 26 }}>The questions it answers</div>
        {l.questions.map((q, i) => (
          <div key={i} style={{ opacity: ease(frame, (l.at.questions + 0.2 + i * 0.35) * fps, (l.at.questions + 0.6 + i * 0.35) * fps), fontFamily: SANS, fontSize: 50, color: TEXT, lineHeight: 1.55 }}>{q}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const StepLabel = ({ text, len }: { text: string; len: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", justifyContent: "flex-end", padding: "0 40px 40px 0" }}>
      <div style={{ opacity: fadeInOut(frame, fps, len), background: "rgba(17,19,22,0.94)", border: `2px solid ${TRAIL}`, color: TEXT, fontFamily: SANS, fontWeight: 700, fontSize: 30, padding: "10px 20px", borderRadius: 10 }}>{text}</div>
    </AbsoluteFill>
  );
};

const Camera = ({ p }: { p: StoryProps }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  let s = 1, cx = width / 2, cy = height / 2;
  for (const f of p.focus ?? []) {
    if (t < f.from || t > f.to) continue;
    const k = Math.min(ease(t, f.from, f.from + 0.9), 1 - ease(t, f.to - 0.8, f.to));
    s = 1 + (f.scale - 1) * k;
    cx = width / 2 + (f.x - width / 2) * k;
    cy = height / 2 + (f.y - height / 2) * k;
  }
  let pulse = 0;
  for (const at of p.pulses ?? []) {
    const q = (t - (at - 0.5)) / 1.0;
    if (q > 0 && q < 1) pulse = Math.max(pulse, Math.sin(Math.PI * q));
  }
  const shrink = 1 - 0.1 * pulse;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${shrink})`, borderRadius: 24 * pulse, overflow: "hidden", boxShadow: pulse ? `0 0 0 ${2 * pulse}px ${ACCENT}` : undefined }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${width / 2}px, ${height / 2}px) scale(${s}) translate(${-cx}px, ${-cy}px)` }}>
          <OffthreadVideo src={staticFile(p.base)} muted style={{ width, height, objectFit: "cover" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Story = (p: StoryProps) => {
  const { fps } = useVideoConfig();
  const f = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Camera p={p} />
      {(p.badges ?? []).map((b, i) => (
        <Sequence key={"b" + i} from={f(b.from)} durationInFrames={f(b.to - b.from)}>
          <Badge text={b.text} len={f(b.to - b.from)} />
        </Sequence>
      ))}
      {p.terminals.map((t, i) => (
        <Sequence key={"t" + i} from={f(t.from)} durationInFrames={f(t.to - t.from)}>
          <Surface t={t} len={f(t.to - t.from)} />
        </Sequence>
      ))}
      {p.cards.map((c, i) => (
        <Sequence key={i} from={f(c.from)} durationInFrames={f(c.to - c.from)}>
          <MessageCard card={c} />
        </Sequence>
      ))}
      <Sequence from={f(p.arch.from)} durationInFrames={f(p.arch.to - p.arch.from)}>
        <Architecture />
      </Sequence>
      {p.live ? (
        <Sequence from={f(p.live.from)} durationInFrames={f(p.live.to - p.live.from)}>
          <LiveScene l={p.live} len={f(p.live.to - p.live.from)} />
        </Sequence>
      ) : null}
      {(p.steps ?? []).map((st, i) => (
        <Sequence key={"s" + i} from={f(st.from)} durationInFrames={f(st.to - st.from)}>
          <StepLabel text={st.text} len={f(st.to - st.from)} />
        </Sequence>
      ))}
      <Sequence from={f(p.insert.from)} durationInFrames={f(p.insert.to - p.insert.from)}>
        <AbsoluteFill style={{ background: BG }}>
          <OffthreadVideo src={staticFile(p.insert.src)} startFrom={f(p.insert.startFrom ?? 0)} muted style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
