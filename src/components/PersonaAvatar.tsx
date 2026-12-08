import React from 'react';
import { PersonaId } from '../types/assistant';

interface PersonaAvatarProps {
  personaId: PersonaId;
  accentHex: string;
  size?: 'sm' | 'md';
}

export const PersonaAvatar: React.FC<PersonaAvatarProps> = ({
  personaId,
  accentHex,
  size = 'md',
}) => {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';

  return (
    <div
      className={`${dim} rounded-lg flex items-center justify-center shrink-0 border border-white/10 bg-[#0B1120]`}
      style={{
        boxShadow: `0 0 14px -4px ${accentHex}55`,
      }}
      aria-hidden="true"
    >
      {personaId === 'jarvis' && (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <circle
            cx="12"
            cy="12"
            r="8.5"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeDasharray="10 4"
          />
          <circle cx="12" cy="12" r="4.5" stroke={accentHex} strokeWidth="1.5" />
          <circle cx="12" cy="12" r="1.75" fill={accentHex} />
        </svg>
      )}

      {personaId === 'aria' && (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <path
            d="M12 4.5C15.5 4.5 18.5 7.4 18.5 11C18.5 15.2 14.4 18.5 12 19.7C9.6 18.5 5.5 15.2 5.5 11C5.5 7.4 8.5 4.5 12 4.5Z"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <circle cx="12" cy="11" r="2.5" fill={accentHex} fillOpacity="0.85" />
        </svg>
      )}

      {personaId === 'unit7' && (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <rect
            x="4.5"
            y="6"
            width="15"
            height="12"
            rx="2.5"
            stroke={accentHex}
            strokeWidth="1.5"
          />
          <circle cx="9.2" cy="11.5" r="1.4" fill={accentHex} />
          <circle cx="14.8" cy="11.5" r="1.4" fill={accentHex} />
          <path
            d="M9 15H15"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M12 3.5V6"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {personaId === 'cyberops' && (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <path
            d="M12 3.5L19 6.7V11.8C19 16.1 16 19.6 12 20.8C8 19.6 5 16.1 5 11.8V6.7L12 3.5Z"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M9 12L11 14L15.2 9.8"
            stroke={accentHex}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {personaId === 'devcore' && (
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <path
            d="M8.5 8L4.5 12L8.5 16"
            stroke={accentHex}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15.5 8L19.5 12L15.5 16"
            stroke={accentHex}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13.5 6L10.5 18"
            stroke={accentHex}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      )}
    </div>
  );
};
