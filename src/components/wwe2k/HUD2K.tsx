/**
 * HUD2K — the in-match HUD, WWE 2K style.
 *
 * Shows the same 10 things 2K's HUD shows:
 *  1. Signature / Finisher prompt — when one is available.
 *  2. Finisher Meter — 3 stocks; spend 1 for a finisher, all 3 for a super finisher.
 *  3. Limb Damage — body parts change color (green -> yellow -> orange -> red)
 *     as they take damage; damaged limbs are easier to submit.
 *  4. Vitality — health that recharges after a few seconds without taking damage.
 *  5. Special Meter — fills up; a full meter lets you do a Signature.
 *  6. Payback — your primary payback and when it's ready.
 *  7. Stamina — attacks and movement cost stamina; empty stamina blocks some actions.
 *  8. Cooldown — timer showing when you'll get up after being knocked down.
 *  9. Danger — in KO matches, warns you when you're close to being knocked out.
 * 10. Managers — each manager in the match gets their own vitality bar.
 *
 * ---------------------------------------------------------------------------
 * WIRING: GameClient renders this with the live bridge state (see the
 * frontend lane handoff). This component is pure display.
 *
 * METER MODELS: `meterModel` picks the layout. '2k25' (default) is the
 * 3-stock finisher pips + one special meter. '2k26' is 2K26's two-meter
 * layout: an independent Signature meter bar next to the Finisher stocks.
 * The engine still has ONE momentum number + the 3-stock bank, so the 2K26
 * layout maps honestly onto it — the signature meter IS momentum (a
 * signature costs 50, exactly the engine's threshold) and the finisher
 * stocks ARE the engine's _finBank. Same data, 2K26 presentation; nothing
 * invented. (2K26 proper runs 5 signatures + 5 finishers on independent
 * meters — Bannon's engine would need a second meter for that; the layout
 * is ready for it when the engine is.)
 * ---------------------------------------------------------------------------
 */

import { AlertTriangle, Flame, Timer, Zap } from 'lucide-react';

/** Everything the HUD needs, in one plain object. All bars are 0–100 unless noted. */
export interface HudState {
  /** Finisher stocks filled, 0–3. Spend 1 for a finisher, all 3 for a super finisher. */
  finisherMeter: number;
  /** True when a Signature move is ready to fire. */
  signatureReady: boolean;
  /** True when a Finisher move is ready to fire. */
  finisherReady: boolean;
  /** Damage per body part, 0 (fine) to 100 (wrecked). */
  limbDamage: {
    head: number;
    torso: number;
    leftArm: number;
    rightArm: number;
    leftLeg: number;
    rightLeg: number;
  };
  /** Health, 0–100. Recharges after a few seconds without taking damage. */
  vitality: number;
  /** Special meter, 0–100. Full means a Signature is available. */
  specialMeter: number;
  /** Name of the primary payback (e.g. "Resiliency"). Empty string if none set. */
  paybackName: string;
  /** True when the payback is ready to use. */
  paybackReady: boolean;
  /** Stamina, 0–100. Empty stamina blocks some actions. */
  stamina: number;
  /** Seconds left until you get up after being knocked down. 0 when standing. */
  cooldownSeconds: number;
  /** True in KO matches when you are close to being knocked out. */
  danger: boolean;
  /** Managers in the match, each with their own vitality bar. */
  managers: { name: string; vitality: number }[];
  /**
   * Meter layout: '2k25' = 3-stock pips + one special meter (default);
   * '2k26' = two-meter layout (Signature meter bar + Finisher stocks).
   */
  meterModel?: '2k25' | '2k26';
  /**
   * Signature meter, 0–100 (2K26 layout only). When absent, the 2K26 layout
   * falls back to specialMeter — in Bannon's engine the signature meter IS
   * momentum (signature threshold 50), so the two are the same number.
   */
  signatureMeter?: number;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

/** 2K's limb color scale: healthy green, then yellow, orange, red as damage grows. */
function limbColor(damage: number): string {
  if (damage >= 75) return 'bg-red-600';
  if (damage >= 50) return 'bg-orange-500';
  if (damage >= 25) return 'bg-yellow-400';
  return 'bg-emerald-500';
}

function Bar({
  value,
  color,
  label,
  showNumber = false,
}: {
  value: number;
  color: string;
  label: string;
  showNumber?: boolean;
}) {
  const v = clamp(Math.round(value), 0, 100);
  return (
    <div className="w-full">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-widest text-neutral-400">
        <span>{label}</span>
        {showNumber && <span className="text-neutral-300">{v}</span>}
      </div>
      <div className="h-2 w-full rounded-sm bg-neutral-800 overflow-hidden">
        <div className={`h-full ${color} transition-all duration-300`} style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}

export function HUD2K({ state }: { state: HudState }) {
  const stocks = clamp(Math.round(state.finisherMeter), 0, 3);
  const d = state.limbDamage;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 font-sans select-none">
      {/* Danger warning — top center, only in KO matches when close to being knocked out */}
      {state.danger && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-red-600/90 text-white px-4 py-1.5 rounded text-xs font-bold uppercase tracking-widest animate-pulse">
          <AlertTriangle className="w-4 h-4" /> Danger — KO close
        </div>
      )}

      {/* Bottom-left cluster: health, meters, prompts */}
      <div className="absolute left-4 bottom-4 w-72 space-y-2">
        {/* Signature / Finisher prompts */}
        {(state.signatureReady || state.finisherReady) && (
          <div className="flex gap-2">
            {state.signatureReady && (
              <div className="flex items-center gap-1.5 bg-yellow-400 text-black px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5" /> Signature ready
              </div>
            )}
            {state.finisherReady && (
              <div className="flex items-center gap-1.5 bg-red-600 text-white px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5" /> Finisher ready
              </div>
            )}
          </div>
        )}

        {/* Meters — 2K25 layout (3-stock pips + one special meter) or 2K26
            two-meter layout (Signature meter bar + Finisher stocks). */}
        {state.meterModel === '2k26' ? (
          <div className="bg-black/70 border border-neutral-800 rounded px-3 py-2 space-y-2 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-widest text-neutral-400">
                Signature
              </span>
              {state.signatureReady && (
                <span className="text-[9px] font-bold uppercase tracking-wider text-yellow-300">Ready</span>
              )}
            </div>
            <Bar
              value={state.signatureMeter ?? state.specialMeter}
              color="bg-yellow-400"
              label="Signature meter"
            />
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-widest text-neutral-400">
                Finisher
              </span>
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`w-6 h-3 rounded-sm border ${
                      i < stocks ? 'bg-red-600 border-red-500' : 'bg-neutral-800 border-neutral-700'
                    }`}
                    title={i < stocks ? 'Stock filled' : 'Stock empty'}
                  />
                ))}
              </div>
            </div>
            {stocks === 3 && (
              <div className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                Super finisher available — spend all 3 stocks
              </div>
            )}
            <Bar value={state.vitality} color="bg-emerald-500" label="Vitality" showNumber />
            <Bar value={state.stamina} color="bg-sky-400" label="Stamina" />
          </div>
        ) : (
          <div className="bg-black/70 border border-neutral-800 rounded px-3 py-2 space-y-2 backdrop-blur-sm">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-bold uppercase tracking-widest text-neutral-400">
                Finisher meter
              </span>
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`w-6 h-3 rounded-sm border ${
                      i < stocks ? 'bg-red-600 border-red-500' : 'bg-neutral-800 border-neutral-700'
                    }`}
                    title={i < stocks ? 'Stock filled' : 'Stock empty'}
                  />
                ))}
              </div>
            </div>
            {stocks === 3 && (
              <div className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                Super finisher available — spend all 3 stocks
              </div>
            )}
            <Bar value={state.vitality} color="bg-emerald-500" label="Vitality" showNumber />
            <Bar value={state.specialMeter} color="bg-yellow-400" label="Special meter" />
            <Bar value={state.stamina} color="bg-sky-400" label="Stamina" />
          </div>
        )}

        {/* Payback chip */}
        {state.paybackName && (
          <div
            className={`flex items-center justify-between bg-black/70 border rounded px-3 py-1.5 backdrop-blur-sm ${
              state.paybackReady ? 'border-yellow-400/70' : 'border-neutral-800'
            }`}
          >
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
              Payback
            </span>
            <span className="text-[11px] font-bold text-white">{state.paybackName}</span>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                state.paybackReady ? 'text-yellow-300' : 'text-neutral-500'
              }`}
            >
              {state.paybackReady ? 'Ready' : 'Not ready'}
            </span>
          </div>
        )}

        {/* Cooldown — shows while you are down */}
        {state.cooldownSeconds > 0 && (
          <div className="flex items-center gap-2 bg-black/70 border border-neutral-800 rounded px-3 py-1.5 backdrop-blur-sm">
            <Timer className="w-4 h-4 text-neutral-400" />
            <span className="text-[11px] font-bold text-white">
              Getting up in {Math.ceil(state.cooldownSeconds)}s
            </span>
          </div>
        )}
      </div>

      {/* Bottom-right cluster: limb damage + managers */}
      <div className="absolute right-4 bottom-4 flex flex-col items-end gap-2">
        {/* Limb damage — little body diagram, parts colored by damage */}
        <div className="bg-black/70 border border-neutral-800 rounded px-3 py-2 backdrop-blur-sm">
          <div className="text-[9px] font-bold uppercase tracking-widest text-neutral-400 text-center mb-1.5">
            Limb damage
          </div>
          <div className="flex flex-col items-center gap-1">
            <div
              className={`w-4 h-4 rounded-full ${limbColor(d.head)}`}
              title={`Head: ${Math.round(d.head)}% damaged`}
            />
            <div className="flex items-start gap-1">
              <div
                className={`w-2.5 h-8 rounded-sm ${limbColor(d.leftArm)}`}
                title={`Left arm: ${Math.round(d.leftArm)}% damaged`}
              />
              <div
                className={`w-5 h-9 rounded-sm ${limbColor(d.torso)}`}
                title={`Torso: ${Math.round(d.torso)}% damaged`}
              />
              <div
                className={`w-2.5 h-8 rounded-sm ${limbColor(d.rightArm)}`}
                title={`Right arm: ${Math.round(d.rightArm)}% damaged`}
              />
            </div>
            <div className="flex gap-1">
              <div
                className={`w-2.5 h-8 rounded-sm ${limbColor(d.leftLeg)}`}
                title={`Left leg: ${Math.round(d.leftLeg)}% damaged`}
              />
              <div
                className={`w-2.5 h-8 rounded-sm ${limbColor(d.rightLeg)}`}
                title={`Right leg: ${Math.round(d.rightLeg)}% damaged`}
              />
            </div>
          </div>
          <div className="flex justify-center gap-2 mt-1.5 text-[8px] font-bold uppercase tracking-wider text-neutral-500">
            <span className="text-emerald-400">Fine</span>
            <span className="text-yellow-400">Hurt</span>
            <span className="text-orange-400">Bad</span>
            <span className="text-red-400">Wrecked</span>
          </div>
        </div>

        {/* Managers — each gets their own vitality bar */}
        {state.managers.length > 0 && (
          <div className="w-56 bg-black/70 border border-neutral-800 rounded px-3 py-2 space-y-2 backdrop-blur-sm">
            <div className="text-[9px] font-bold uppercase tracking-widest text-neutral-400">
              Managers
            </div>
            {state.managers.map((m) => (
              <Bar key={m.name} value={m.vitality} color="bg-purple-400" label={m.name} showNumber />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
