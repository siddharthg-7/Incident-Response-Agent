import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from 'remotion';
import { Shield, AlertCircle, Lock, Brain, CheckCircle2 } from 'lucide-react';

const SceneTransition: React.FC<{ duration: number; children: React.ReactNode }> = ({
  duration,
  children,
}) => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' });
  const fadeOut = interpolate(frame, [duration - 10, duration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const slideY = interpolate(frame, [0, 10], [14, 0], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ opacity: Math.min(fadeIn, fadeOut), transform: `translateY(${slideY}px)` }}>
      {children}
    </AbsoluteFill>
  );
};

/* Clean Minimalist Animated SVG Characters (Swiss Light Mode) */
const EngineerCharacter: React.FC<{ mood: 'stressed' | 'calm' | 'onboarding' }> = ({ mood }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.25) * 2.5;
  const handTap = Math.sin(frame * 0.7) * 3;
  const accentColor = mood === 'stressed' ? '#D9381E' : mood === 'calm' ? '#16A34A' : '#6D28D9';

  return (
    <svg width="116" height="116" viewBox="0 0 116 116" className="shrink-0">
      <rect x="4" y="4" width="108" height="108" rx="16" fill="#F7F7F5" stroke="#E5E5E0" strokeWidth="1.5" />
      <g transform={`translate(0, ${bob})`}>
        {/* Shoulders */}
        <path d="M 28 96 C 28 74, 88 74, 88 96" fill="#141413" />
        {/* Head */}
        <circle cx="58" cy="46" r="17" fill="#FFFFFF" stroke="#141413" strokeWidth="2.2" />
        {/* Eyes */}
        <circle cx="52" cy="45" r="2" fill="#141413" />
        <circle cx="64" cy="45" r="2" fill="#141413" />
        {/* Mouth */}
        {mood === 'stressed' ? (
          <path d="M 52 54 Q 58 50 64 54" fill="none" stroke="#D9381E" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M 52 52 Q 58 57 64 52" fill="none" stroke="#141413" strokeWidth="2" strokeLinecap="round" />
        )}
      </g>
      {/* Laptop */}
      <rect x="34" y="76" width="48" height="26" rx="4" fill="#FFFFFF" stroke="#141413" strokeWidth="2" transform={`translate(0, ${handTap * 0.3})`} />
      <circle cx="58" cy="89" r="4" fill={accentColor} />
    </svg>
  );
};

const SentinelBotCharacter: React.FC = () => {
  const frame = useCurrentFrame();
  const hover = Math.sin(frame * 0.2) * 3.5;
  const pulse = 0.7 + 0.3 * Math.sin(frame * 0.35);

  return (
    <svg width="116" height="116" viewBox="0 0 116 116" className="shrink-0">
      <rect x="4" y="4" width="108" height="108" rx="16" fill="#F0FDF4" stroke="#BBF7D0" strokeWidth="1.5" />
      <g transform={`translate(0, ${hover})`}>
        {/* Shield body */}
        <path
          d="M 58 22 L 84 32 V 56 C 84 74, 70 86, 58 92 C 46 86, 32 74, 32 56 V 32 L 58 22 Z"
          fill="#141413"
        />
        {/* Visor */}
        <rect x="42" y="46" width="32" height="12" rx="6" fill="#FFFFFF" />
        <circle cx="51" cy="52" r="2.5" fill="#16A34A" opacity={pulse} />
        <circle cx="65" cy="52" r="2.5" fill="#16A34A" opacity={pulse} />
      </g>
    </svg>
  );
};

const CaptionBar: React.FC<{ text: string }> = ({ text }) => (
  <div className="absolute bottom-10 left-0 right-0 flex justify-center px-12 pointer-events-none">
    <div className="bg-[#141413] text-white px-7 py-3 rounded-lg text-[25px] font-medium tracking-tight">
      {text}
    </div>
  </div>
);

const TopChrome: React.FC<{ project?: string; badge?: string }> = ({
  project = 'Payments API',
  badge = 'Connected',
}) => (
  <div className="h-14 bg-white border-b border-[#E5E5E0] px-8 flex items-center justify-between">
    <div className="flex items-center gap-2.5">
      <Shield className="w-5 h-5 text-[#141413]" strokeWidth={1.75} />
      <span className="text-[18px] font-semibold text-[#141413]">Sentinel Memory</span>
    </div>
    <div className="flex items-center gap-3">
      <div className="px-3.5 py-1.5 rounded-md border border-[#E5E5E0] bg-white text-[16px] font-medium text-[#141413]">
        {project} ▾
      </div>
      <div className="px-4 py-1.5 rounded-md bg-[#141413] text-white text-[16px] font-medium">
        Open Dashboard
      </div>
      <div className="px-3 py-1.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] text-[15px] text-[#666662] flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
        {badge}
      </div>
    </div>
  </div>
);

/* ---------------- SCENE 1: Frames 0-132 (4.4s) ---------------- */
const Scene1Problem: React.FC = () => {
  const frame = useCurrentFrame();
  const diagSec = Math.round(interpolate(frame, [10, 115], [40, 428], { extrapolateRight: 'clamp' }));

  return (
    <SceneTransition duration={132}>
      <AbsoluteFill className="bg-[#F7F7F5] p-16 flex flex-col justify-center">
        <div className="max-w-[1560px] w-full mx-auto space-y-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D9381E]" />
              <span className="font-mono text-[18px] text-[#D9381E] font-medium">02:00 AM UTC · PRODUCTION ALERT</span>
            </div>
            <div className="px-4 py-2 rounded-md bg-[#FEF2F2] border border-[#FECACA] font-mono text-[20px] font-semibold text-[#D9381E] tabular-nums">
              Avg. Diagnosis Time: {diagSec}s+
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-8 flex items-start gap-6">
              <EngineerCharacter mood="stressed" />
              <div className="space-y-3.5 flex-1">
                <div className="flex items-center gap-2 text-[22px] font-semibold text-[#141413]">
                  <AlertCircle className="w-5 h-5 text-[#D9381E]" />
                  <span>Recurring Outage</span>
                </div>
                <div className="p-3.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] font-mono text-[16px] text-[#D9381E]">
                  [P1] 504 Timeout · checkout-api
                </div>
                <div className="p-3.5 rounded-md bg-[#FFFBEB] border border-[#FDE68A] font-mono text-[16px] text-[#D97706]">
                  [P0] Exposed AWS Key in PR #42
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg p-8 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[22px] font-semibold text-[#141413]">Stateless AI Chatbot</span>
                <span className="font-mono text-[15px] px-2.5 py-1 rounded bg-[#EFEFEA] text-[#666662]">Memory: 0</span>
              </div>
              <div className="p-4 rounded-md bg-[#F7F7F5] border border-[#E5E5E0] text-[18px] text-[#666662] font-mono">
                &ldquo;Check your server logs and restart the pods...&rdquo;
              </div>
              <div className="text-[17px] text-[#D9381E] font-medium">
                ✕ No memory of last month&apos;s root cause or failed fixes.
              </div>
            </div>
          </div>
        </div>
        <CaptionBar text="Production breaks at 2 AM. Stateless AI forgets your past fixes." />
      </AbsoluteFill>
    </SceneTransition>
  );
};

/* ---------------- SCENE 2: Frames 132-308 (5.87s) ---------------- */
const Scene2Shield: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const redacted = frame > 55;
  const contained = frame > 95;
  const badgePop = spring({ frame: Math.max(0, frame - 95), fps, config: { damping: 16, stiffness: 200 } });

  return (
    <SceneTransition duration={176}>
      <AbsoluteFill className="bg-[#F7F7F5] flex flex-col">
        <TopChrome project="Payments API" badge="Webhook Active" />
        <div className="flex-1 px-16 py-9 max-w-[1640px] w-full mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[32px] font-semibold text-[#141413]">Operations Overview</h1>
              <p className="text-[18px] text-[#666662]">Always-on webhook ingestion and secret redaction</p>
            </div>
            <span className="px-4 py-2 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] font-mono text-[16px] font-medium text-[#16A34A]">
              POST /webhooks/github → 202 Accepted (42ms)
            </span>
          </div>

          <div className="bg-white border border-[#E5E5E0] rounded-lg p-7 flex items-center gap-7">
            <SentinelBotCharacter />
            <div className="flex-1 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-[20px] font-semibold text-[#141413]">
                  <Lock className="w-5 h-5 text-[#141413]" />
                  <span>Ingestion-First Secret Redactor</span>
                </div>
                <span className="font-mono text-[15px] text-[#666662]">PR #42 · checkout_worker.py</span>
              </div>

              <div className="p-4 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] font-mono text-[21px] flex items-center justify-between">
                <div>
                  <span className="text-[#141413]">AWS_KEY=</span>
                  {redacted ? (
                    <span className="px-2.5 py-1 rounded bg-[#F0FDF4] text-[#16A34A] font-semibold">
                      ***REDACTED_AWS_KEY***
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded bg-[#FEF2F2] text-[#D9381E] font-semibold">
                      AKIA9X7DEMO44821FAKE
                    </span>
                  )}
                </div>
                <span className="text-[15px] text-[#666662]">
                  {redacted ? 'Masked before AI & DB' : 'Scanning diff...'}
                </span>
              </div>

              {contained && (
                <div
                  style={{ opacity: badgePop, transform: `scale(${0.96 + 0.04 * badgePop})` }}
                  className="p-3.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-between"
                >
                  <div className="flex items-center gap-2 text-[18px] font-semibold text-[#16A34A]">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>PR #42 Contained · Production Code Untouched</span>
                  </div>
                  <span className="font-mono text-[15px] text-[#141413]">audit_logs: BLOCK_PR</span>
                </div>
              )}
            </div>
          </div>
        </div>
        <CaptionBar text="Always-on webhooks redact secrets and contain threats—without touching your code." />
      </AbsoluteFill>
    </SceneTransition>
  );
};

/* ---------------- SCENE 3: Frames 308-434 (4.2s) ---------------- */
const Scene3TelemetryRecall: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drawProg = interpolate(frame, [5, 70], [0, 1], { extrapolateRight: 'clamp' });
  const recallPop = spring({ frame: Math.max(0, frame - 45), fps, config: { damping: 16, stiffness: 200 } });
  const radarAngle = (frame * 8) % 360;

  return (
    <SceneTransition duration={126}>
      <AbsoluteFill className="bg-[#F7F7F5] flex flex-col">
        <TopChrome project="Auth Service" badge="INC-2026-002" />
        <div className="flex-1 px-16 py-8 max-w-[1640px] w-full mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[17px] px-2.5 py-1 rounded bg-[#EFEFEA] font-semibold">INC-2026-002</span>
              <h1 className="text-[28px] font-semibold text-[#141413]">Spike in Failed SSH Logins on App-Prod-04</h1>
            </div>
            <span className="font-mono text-[17px] px-3 py-1 rounded bg-[#FEF2F2] text-[#D9381E] font-medium">
              8,600 attempts · 1,075/min
            </span>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div className="space-y-5">
              <div className="bg-white border border-[#E5E5E0] rounded-lg p-6">
                <div className="text-[18px] font-semibold text-[#141413] mb-2">Failed Attempts Over Time</div>
                <svg viewBox="0 0 680 210" className="w-full h-[200px]">
                  <line x1="40" y1="185" x2="650" y2="185" stroke="#E5E5E0" strokeWidth="1.5" />
                  <path
                    d="M 40 175 L 160 160 L 280 125 L 400 35 L 520 80 L 650 125"
                    fill="none" stroke="#D9381E" strokeWidth="3.5"
                    strokeDasharray="800" strokeDashoffset={800 * (1 - drawProg)}
                  />
                </svg>
              </div>

              <div className="bg-white border border-[#E5E5E0] rounded-lg p-5">
                <div className="flex items-center justify-between bg-[#F7F7F5] border border-[#E5E5E0] rounded-md p-3.5 font-mono text-[17px]">
                  <span className="px-2.5 py-1 rounded bg-white border border-[#E5E5E0]">203.0.113.88</span>
                  <span className="text-[#D9381E]">── Port 22 · SSH ──▶</span>
                  <span className="px-2.5 py-1 rounded bg-white border border-[#E5E5E0]">app-prod-04</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg p-7 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-[20px] font-semibold text-[#141413]">
                  <Brain className="w-5 h-5 text-[#6D28D9]" />
                  <span>Hindsight Cognitive Memory</span>
                </div>
                <svg width="42" height="42" viewBox="0 0 42 42">
                  <circle cx="21" cy="21" r="18" fill="#F5F3FF" stroke="#6D28D9" strokeWidth="1.5" />
                  <line
                    x1="21" y1="21"
                    x2={21 + 16 * Math.cos((radarAngle * Math.PI) / 180)}
                    y2={21 + 16 * Math.sin((radarAngle * Math.PI) / 180)}
                    stroke="#6D28D9" strokeWidth="2"
                  />
                </svg>
              </div>

              <div
                style={{ opacity: recallPop, transform: `translateY(${(1 - recallPop) * 12}px)` }}
                className="p-5 rounded-md bg-[#F5F3FF] border border-[#DDD6FE] space-y-3"
              >
                <div className="flex items-center justify-between font-mono text-[18px] font-semibold text-[#6D28D9]">
                  <span>INC-AUTH-003</span>
                  <span>98% Match</span>
                </div>
                <div className="text-[18px] text-[#141413] font-medium">
                  Apply VPN CIDR restriction + fail2ban.
                </div>
                <div className="p-3 rounded bg-[#FFFBEB] border border-[#FDE68A] text-[17px] text-[#D97706] font-medium">
                  Avoid: single-IP blocking (attacker rotated IPs).
                </div>
              </div>
            </div>
          </div>
        </div>
        <CaptionBar text="Hindsight recalls your exact past root cause—and warns what failed before." />
      </AbsoluteFill>
    </SceneTransition>
  );
};

/* ---------------- SCENE 4: Frames 434-621 (6.23s) ---------------- */
const Scene4ChartsProof: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drawProg = interpolate(frame, [10, 100], [0, 1], { extrapolateRight: 'clamp' });
  const cardSlide = spring({ frame: Math.max(0, frame - 55), fps, config: { damping: 18, stiffness: 180 } });

  const suggestions = [
    { title: 'Enforce VPN CIDR on Port 22', rec: 'Eliminates external brute-force.', avoid: 'Single-IP blocks' },
    { title: '15m JWKS Rotation Window', rec: 'Prevents 401 key rollover bursts.', avoid: 'Pod restarts' },
    { title: 'Redis volatile-lru Policy', rec: 'Stops login session evictions.', avoid: 'Clearing cookies' },
  ];

  return (
    <SceneTransition duration={187}>
      <AbsoluteFill className="bg-[#F7F7F5] flex flex-col">
        <TopChrome project="Auth Service" badge="bank: project-auth-service" />
        <div className="flex-1 px-16 py-8 max-w-[1640px] w-full mx-auto space-y-5">
          <div className="grid grid-cols-2 gap-8">
            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[20px] font-semibold text-[#141413]">Security Rate Trend</span>
                <span className="font-mono text-[17px] px-3 py-1 rounded bg-[#F0FDF4] text-[#16A34A] font-semibold">
                  100/100 · Optimal
                </span>
              </div>
              <svg viewBox="0 0 680 200" className="w-full h-[195px]">
                <line x1="40" y1="175" x2="650" y2="175" stroke="#E5E5E0" strokeWidth="1.5" />
                <path
                  d="M 40 120 L 240 85 L 440 50 L 640 25"
                  fill="none" stroke="#16A34A" strokeWidth="4"
                  strokeDasharray="700" strokeDashoffset={700 * (1 - drawProg)}
                />
              </svg>
            </div>

            <div className="bg-white border border-[#E5E5E0] rounded-lg p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[20px] font-semibold text-[#141413]">Downfall &amp; MTTD Trend</span>
                <span className="font-mono text-[17px] px-3 py-1 rounded bg-[#F0FDF4] text-[#16A34A] font-semibold">
                  360s → 45s (-87% faster)
                </span>
              </div>
              <svg viewBox="0 0 680 200" className="w-full h-[195px]">
                <line x1="40" y1="175" x2="650" y2="175" stroke="#E5E5E0" strokeWidth="1.5" />
                <rect x="110" y={175 - 105 * drawProg} width="46" height={105 * drawProg} rx="4" fill="#CBD5E1" />
                <rect x="330" y={175 - 65 * drawProg} width="46" height={65 * drawProg} rx="4" fill="#CBD5E1" />
                <rect x="550" y={175 - 28 * drawProg} width="46" height={28 * drawProg} rx="4" fill="#CBD5E1" />
                <path
                  d="M 133 35 L 353 115 L 573 156"
                  fill="none" stroke="#141413" strokeWidth="4"
                  strokeDasharray="600" strokeDashoffset={600 * (1 - drawProg)}
                />
              </svg>
            </div>
          </div>

          <div
            style={{ opacity: cardSlide, transform: `translateY(${(1 - cardSlide) * 16}px)` }}
            className="bg-white border border-[#E5E5E0] rounded-lg p-6"
          >
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-[20px] font-semibold text-[#141413]">Smart Suggestion Box</span>
              <span className="font-mono text-[15px] px-2.5 py-1 rounded bg-[#F5F3FF] text-[#6D28D9]">Hindsight Reflect</span>
            </div>
            <div className="grid grid-cols-3 gap-5">
              {suggestions.map((s) => (
                <div key={s.title} className="p-4 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] space-y-1">
                  <div className="text-[17px] font-semibold text-[#141413]">{s.title}</div>
                  <div className="text-[15px] text-[#666662]">{s.rec}</div>
                  <div className="text-[15px] text-[#D97706] font-medium">Avoid: {s.avoid}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <CaptionBar text="Every resolved incident makes your team faster—automatically." />
      </AbsoluteFill>
    </SceneTransition>
  );
};

/* ---------------- SCENE 5: Frames 621-765 (4.8s) ---------------- */
const Scene5Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fadeToTitle = interpolate(frame, [62, 84], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const titlePop = spring({ frame: Math.max(0, frame - 68), fps, config: { damping: 18, stiffness: 180 } });

  return (
    <SceneTransition duration={144}>
      <AbsoluteFill className="bg-[#F7F7F5] flex items-center justify-center p-16">
        <div
          style={{ opacity: 1 - fadeToTitle }}
          className="max-w-[1120px] w-full bg-white border border-[#E5E5E0] rounded-lg p-9 flex items-center gap-7"
        >
          <EngineerCharacter mood="onboarding" />
          <div className="flex-1 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[24px] font-semibold text-[#141413]">New-Hire Onboarding Panel</span>
              <span className="font-mono text-[15px] text-[#666662]">kb-auth-service + project-auth-service</span>
            </div>
            <div className="p-3.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] font-mono text-[18px] text-[#141413]">
              Q: What breaks most often in Auth Service?
            </div>
            <div className="p-4 rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[18px] text-[#141413]">
              [INC-AUTH-003] Always enforce VPN CIDR on Port 22 + 15m JWKS grace period.
            </div>
          </div>
        </div>

        <div
          style={{ opacity: fadeToTitle, transform: `scale(${0.96 + 0.04 * titlePop})` }}
          className="absolute inset-0 bg-[#F7F7F5] flex flex-col items-center justify-center text-center space-y-5"
        >
          <div className="flex items-center gap-3.5">
            <Shield className="w-10 h-10 text-[#141413]" strokeWidth={1.75} />
            <span className="text-[54px] font-bold tracking-tight text-[#141413]">Sentinel Memory</span>
          </div>
          <p className="text-[26px] text-[#666662] font-medium">
            Always-On Incident Response. Powered by Hindsight Memory.
          </p>
          <div className="flex items-center gap-3 pt-2 font-mono text-[18px] text-[#666662]">
            <span className="px-3.5 py-1.5 rounded bg-white border border-[#E5E5E0]">Hindsight</span>
            <span className="px-3.5 py-1.5 rounded bg-white border border-[#E5E5E0]">Groq</span>
            <span className="px-3.5 py-1.5 rounded bg-white border border-[#E5E5E0]">FastAPI</span>
            <span className="px-3.5 py-1.5 rounded bg-white border border-[#E5E5E0]">React</span>
          </div>
        </div>

        <CaptionBar text="Engineers move on. Your company's operational memory stays." />
      </AbsoluteFill>
    </SceneTransition>
  );
};

export const SentinelDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const progressPct = (frame / durationInFrames) * 100;

  return (
    <AbsoluteFill className="bg-[#F7F7F5]">
      <Audio src={staticFile('audio/final_mix.wav')} />
      <Sequence from={0} durationInFrames={132}><Scene1Problem /></Sequence>
      <Sequence from={132} durationInFrames={176}><Scene2Shield /></Sequence>
      <Sequence from={308} durationInFrames={126}><Scene3TelemetryRecall /></Sequence>
      <Sequence from={434} durationInFrames={187}><Scene4ChartsProof /></Sequence>
      <Sequence from={621} durationInFrames={144}><Scene5Closing /></Sequence>

      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E5E5E0]">
        <div style={{ width: `${progressPct}%` }} className="h-full bg-[#141413]" />
      </div>
    </AbsoluteFill>
  );
};
