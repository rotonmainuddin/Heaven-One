import React, { useState } from 'react';
import { Check, Ruler, Sparkles } from 'lucide-react';
import type { BodyBuild, FitPreference, GarmentSize, SizeProfile } from '../types';

interface SizeRecommenderProps {
  visitorId: string;
  currentProfile: SizeProfile | null;
  onProfileSaved: (profile: SizeProfile) => void;
}

const SIZE_SPECS: Array<{
  size: GarmentSize;
  chest: string;
  length: string;
  shoulder: string;
  idealWeight: string;
}> = [
  { size: 'S', chest: '42"', length: '27.5"', shoulder: '20.5"', idealWeight: '50–60 kg' },
  { size: 'M', chest: '44"', length: '28.5"', shoulder: '21.5"', idealWeight: '60–70 kg' },
  { size: 'L', chest: '46"', length: '29.5"', shoulder: '22.5"', idealWeight: '70–82 kg' },
  { size: 'XL', chest: '48"', length: '30.5"', shoulder: '23.5"', idealWeight: '82–94 kg' },
  { size: 'XXL', chest: '50"', length: '31.5"', shoulder: '24.5"', idealWeight: '94–110 kg' },
];

export const SizeRecommender: React.FC<SizeRecommenderProps> = ({
  visitorId,
  currentProfile,
  onProfileSaved,
}) => {
  const [heightCm, setHeightCm] = useState<number>(currentProfile?.heightCm || 174);
  const [weightKg, setWeightKg] = useState<number>(currentProfile?.weightKg || 72);
  const [build, setBuild] = useState<BodyBuild>(currentProfile?.build || 'Athletic');
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    currentProfile?.fitPreference || 'Oversized Drop'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const computeLocalProfile = (): SizeProfile => {
      let score = (heightCm - 155) * 0.45 + (weightKg - 50) * 0.65;
      if (build === 'Athletic') score += 2.5;
      if (build === 'Broad') score += 5.5;
      if (fitPreference === 'Oversized Drop') score += 5.5;
      if (fitPreference === 'True Boxy') score -= 2.5;

      let recommendedSize: GarmentSize = 'M';
      if (score < 13) recommendedSize = 'S';
      else if (score < 24) recommendedSize = 'M';
      else if (score < 35) recommendedSize = 'L';
      else if (score < 46) recommendedSize = 'XL';
      else recommendedSize = 'XXL';

      const thresholds = [13, 24, 35, 46];
      const minDist = Math.min(...thresholds.map((t) => Math.abs(score - t)));
      const confidence = Math.min(98, Math.max(84, Math.round(86 + minDist * 1.4)));
      return {
        heightCm: Math.round(heightCm),
        weightKg: Math.round(weightKg),
        build,
        fitPreference,
        recommendedSize,
        confidence,
        updatedAt: new Date().toISOString(),
      };
    };

    try {
      const res = await fetch('/api/size-recommend', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Visitor-Id': visitorId,
        },
        body: JSON.stringify({ heightCm, weightKg, build, fitPreference }),
      });
      if (res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Could not compute recommendation.');
          return;
        }
        onProfileSaved(data.sizeProfile);
        return;
      }
      onProfileSaved(computeLocalProfile());
    } catch {
      onProfileSaved(computeLocalProfile());
    } finally {
      setLoading(false);
    }
  };

  const activeSize = currentProfile?.recommendedSize;

  return (
    <section id="fit-engine" className="border-b border-zinc-800/80 bg-[#0d0d10]">
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          {/* Left Form */}
          <div className="space-y-6 lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-[0.16em] text-zinc-400 uppercase">
                03. Automated Fit Engine
              </p>
              <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#f4f4f0]">
                Precision Drop-Shoulder Sizing
              </h2>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                HEAVEN ONE tees are cut boxy with dropped shoulders. Enter your measurements to
                lock your recommended size across every product card.
              </p>
            </div>

            <form onSubmit={handleCalculate} className="space-y-5 border border-zinc-800 bg-[#111114] p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="fit-height"
                    className="block text-xs font-medium text-zinc-300 mb-2"
                  >
                    Height (cm)
                  </label>
                  <input
                    id="fit-height"
                    type="number"
                    min={130}
                    max={220}
                    value={heightCm}
                    onChange={(e) => setHeightCm(Number(e.target.value))}
                    className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="fit-weight"
                    className="block text-xs font-medium text-zinc-300 mb-2"
                  >
                    Weight (kg)
                  </label>
                  <input
                    id="fit-weight"
                    type="number"
                    min={35}
                    max={160}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="h-11 w-full border border-zinc-800 bg-zinc-950 px-3 font-mono-tabular text-sm text-white focus:border-[#d4af37] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-2">Shoulder Build</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Slim', 'Athletic', 'Broad'] as BodyBuild[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBuild(b)}
                      className={`h-10 border text-xs font-medium transition-colors ${
                        build === b
                          ? 'border-[#d4af37] bg-[#d4af37] text-[#09090b]'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-zinc-300 mb-2">
                  Desired Streetwear Drape
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['True Boxy', 'Oversized Drop', 'Relaxed'] as FitPreference[]).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => setFitPreference(fit)}
                      className={`h-10 border px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        fitPreference === fit
                          ? 'border-[#d4af37] bg-[#d4af37] text-[#09090b]'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-600'
                      }`}
                    >
                      {fit}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="relative btn-shine overflow-hidden flex h-12 w-full items-center justify-center gap-2 bg-[#f4f4f0] px-5 text-xs font-semibold tracking-wider text-[#09090b] uppercase transition-colors hover:bg-[#d4af37] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                <span>{loading ? 'Calculating...' : 'Compute & Save My Size'}</span>
              </button>
            </form>
          </div>

          {/* Right Result + Garment Measurement Matrix */}
          <div className="space-y-6 lg:col-span-7">
            <div className="border border-zinc-800 bg-[#111114] p-6 sm:p-8">
              {currentProfile ? (
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#d4af37] font-medium">
                      <Check className="h-4 w-4" />
                      <span>Calibrated & Saved to Your Profile</span>
                    </div>
                    <h3 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-white">
                      Recommended Size: {currentProfile.recommendedSize}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      Based on {currentProfile.heightCm} cm · {currentProfile.weightKg} kg ·{' '}
                      {currentProfile.build} build · {currentProfile.fitPreference} fit
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tabular text-3xl font-semibold text-[#d4af37]">
                      {currentProfile.confidence}%
                    </span>
                    <p className="text-[11px] text-zinc-400">Fit Confidence</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 border-b border-zinc-800 pb-6">
                  <div>
                    <p className="text-xs text-zinc-400">Measurement Chart</p>
                    <h3 className="mt-1 font-display text-2xl font-medium text-white">
                      HEAVEN ONE Drop-Shoulder Spec Sheet
                    </h3>
                  </div>
                  <Ruler className="h-6 w-6 text-[#d4af37]" />
                </div>
              )}

              <div className="mt-6 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 pr-4 font-medium">Size</th>
                      <th className="py-3 px-4 font-medium">Chest (Round)</th>
                      <th className="py-3 px-4 font-medium">Length</th>
                      <th className="py-3 px-4 font-medium">Shoulder Drop</th>
                      <th className="py-3 pl-4 font-medium text-right">Ideal Weight</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70 font-mono-tabular">
                    {SIZE_SPECS.map((row) => {
                      const isMatch = activeSize === row.size;
                      return (
                        <tr
                          key={row.size}
                          className={isMatch ? 'bg-[#d4af37]/12 text-[#f4f4f0]' : 'text-zinc-300'}
                        >
                          <td className="py-3.5 pr-4 font-semibold">
                            {row.size}
                            {isMatch && (
                              <span className="ml-2 text-[10px] text-[#d4af37] font-sans uppercase">
                                Match
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">{row.chest}</td>
                          <td className="py-3.5 px-4">{row.length}</td>
                          <td className="py-3.5 px-4">{row.shoulder}</td>
                          <td className="py-3.5 pl-4 text-right text-zinc-400">{row.idealWeight}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
