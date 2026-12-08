import React from 'react';
import { PERSONAS } from '../config/personas';
import { PersonaId } from '../types/assistant';
import { PersonaAvatar } from './PersonaAvatar';

interface PersonaSelectorProps {
  selectedPersonaId: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
}

export const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  selectedPersonaId,
  onSelectPersona,
}) => {
  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside
        className="hidden lg:flex flex-col w-72 shrink-0 border-r border-white/[0.08] bg-[#0B101B]/60 p-4 gap-3 overflow-y-auto"
        aria-label="AI Persona Selector"
      >
        <div className="px-1 pt-1 pb-1">
          <h2 className="font-display text-sm font-semibold text-slate-200">
            Assistant Personas
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Switch tone, expertise, and voice profile
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {PERSONAS.map((persona) => {
            const isActive = persona.id === selectedPersonaId;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => onSelectPersona(persona.id)}
                aria-pressed={isActive}
                className={`w-full text-left rounded-xl p-3 border transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[#121B2E] border-white/20'
                    : 'bg-transparent border-white/[0.06] hover:bg-white/[0.03] hover:border-white/12'
                }`}
                style={
                  isActive
                    ? {
                        borderColor: `${persona.accentHex}66`,
                        boxShadow: `0 0 20px -8px ${persona.accentHex}55`,
                      }
                    : undefined
                }
              >
                <div className="flex items-start gap-3">
                  <PersonaAvatar
                    personaId={persona.id}
                    accentHex={persona.accentHex}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-semibold text-white truncate">
                        {persona.name}
                      </span>
                      {isActive && (
                        <span
                          className="text-[11px] font-medium shrink-0"
                          style={{ color: persona.accentHex }}
                        >
                          Active
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {persona.role}
                    </div>
                    <p className="text-[11px] text-slate-400/90 mt-1.5 line-clamp-2 leading-relaxed">
                      {persona.tagline}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-3 border-t border-white/[0.07] px-1">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Session memory clears automatically on refresh. Switching personas
            updates system directives for subsequent replies.
          </p>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Horizontal Strip */}
      <div
        className="lg:hidden shrink-0 border-b border-white/[0.08] bg-[#0B101B]/80 px-4 py-2.5 overflow-x-auto"
        aria-label="AI Persona Selector"
      >
        <div className="flex items-center gap-2 min-w-max">
          {PERSONAS.map((persona) => {
            const isActive = persona.id === selectedPersonaId;
            return (
              <button
                key={persona.id}
                type="button"
                onClick={() => onSelectPersona(persona.id)}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[#121B2E] text-white'
                    : 'bg-transparent border-white/10 text-slate-400 hover:text-slate-200'
                }`}
                style={
                  isActive
                    ? { borderColor: `${persona.accentHex}77` }
                    : undefined
                }
              >
                <PersonaAvatar
                  personaId={persona.id}
                  accentHex={persona.accentHex}
                  size="sm"
                />
                <span>{persona.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
