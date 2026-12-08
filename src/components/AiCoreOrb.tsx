import React from 'react';

export type CoreOrbState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface AiCoreOrbProps {
  state: CoreOrbState;
  accentHex: string;
  size?: 'sm' | 'lg';
}

export const AiCoreOrb: React.FC<AiCoreOrbProps> = ({
  state,
  accentHex,
  size = 'lg',
}) => {
  const isLarge = size === 'lg';
  const dimClass = isLarge ? 'w-32 h-32' : 'w-11 h-11';
  const isThinking = state === 'thinking';
  const isSpeaking = state === 'speaking';
  const isListening = state === 'listening';

  const coreAnimClass = isThinking
    ? 'animate-orb-think'
    : isSpeaking
      ? 'animate-orb-speak'
      : 'animate-orb-breathe';

  const outerSpinClass =
    isThinking || isSpeaking
      ? 'animate-hud-spin-fast'
      : 'animate-hud-spin-slow';

  const innerSpinClass =
    isThinking || isSpeaking
      ? 'animate-hud-spin-reverse-fast'
      : 'animate-hud-spin-reverse';

  return (
    <div
      className={`relative flex items-center justify-center select-none shrink-0 ${dimClass}`}
      aria-hidden="true"
    >
      {/* Ambient Radial Aura */}
      <div
        className={`absolute inset-0 rounded-full blur-xl transition-opacity duration-300 ${
          isThinking || isSpeaking || isListening ? 'opacity-55' : 'opacity-30'
        }`}
        style={{
          background: `radial-gradient(circle, ${accentHex}66 0%, ${accentHex}14 55%, transparent 75%)`,
        }}
      />

      {/* Acoustic / Energy Ripples when active */}
      {(isListening || isSpeaking || isThinking) && (
        <>
          <span
            className="absolute inset-0 rounded-full border animate-orb-ripple"
            style={{ borderColor: `${accentHex}88` }}
          />
          <span
            className="absolute inset-0 rounded-full border animate-orb-ripple-delayed"
            style={{ borderColor: `${accentHex}55` }}
          />
        </>
      )}

      {/* Concentric HUD Geometry SVG */}
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full overflow-visible"
        fill="none"
      >
        <defs>
          <radialGradient id={`core-grad-${size}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="35%" stopColor={accentHex} stopOpacity="0.9" />
            <stop offset="80%" stopColor={accentHex} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer Segmented HUD Ring */}
        <g className={`origin-center ${outerSpinClass}`}>
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke={accentHex}
            strokeOpacity="0.28"
            strokeWidth="1.25"
            strokeDasharray="18 8 4 8"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke={accentHex}
            strokeOpacity="0.75"
            strokeWidth="2"
            strokeDasharray="24 90"
            strokeLinecap="round"
          />
        </g>

        {/* Middle Counter-Rotating Precision Ring */}
        <g className={`origin-center ${innerSpinClass}`}>
          <circle
            cx="60"
            cy="60"
            r="42"
            stroke={accentHex}
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="10 14 28 14"
          />
          <circle
            cx="60"
            cy="60"
            r="35"
            stroke="#E2E8F0"
            strokeOpacity="0.15"
            strokeWidth="1"
          />
        </g>

        {/* Inner Reactive Energy Core */}
        <g className={`origin-center ${coreAnimClass}`}>
          <circle
            cx="60"
            cy="60"
            r="26"
            fill={`url(#core-grad-${size})`}
          />
          <circle
            cx="60"
            cy="60"
            r="15"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1"
            fill={accentHex}
            fillOpacity="0.35"
          />
          <circle cx="60" cy="60" r="6" fill="#FFFFFF" fillOpacity="0.95" />
        </g>
      </svg>
    </div>
  );
};
