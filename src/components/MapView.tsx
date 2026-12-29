import { useEffect, useState } from 'react';
import { ArrowRight, Infinity as InfinityIcon, RotateCcw, Star } from 'lucide-react';
import type { Mission, PlayerSave, RealmId } from '../types/game';
import { getMissionsByRealm, MISSIONS, REALMS, STAGES } from '../math/engine';
import { MathText } from './MathText';
import { RealmCover } from './RealmCover';

interface MapViewProps {
  save: PlayerSave;
  initialRealm?: RealmId | 'all';
  onStartMission: (mission: Mission, isEndless: boolean) => void;
  onStartEndless: (realm: RealmId) => void;
  onResetProgress: () => void;
}

export function MapView({
  save,
  initialRealm = 'all',
  onStartMission,
  onStartEndless,
  onResetProgress,
}: MapViewProps) {
  const [filter, setFilter] = useState<RealmId | 'all'>(initialRealm);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setFilter(initialRealm);
  }, [initialRealm]);

  const visibleRealms = filter === 'all' ? REALMS : REALMS.filter((r) => r.id === filter);

  const totalStars = Object.values(save.missions).reduce((acc, m) => acc + m.stars, 0);
  const completedCount = Object.keys(save.missions).length;

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10">
      {/* Header + Player Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
            Campaign Map
          </h1>
          <p className="mt-2 text-base text-slate-600 max-w-xl">
            Work through {MISSIONS.length} progressive Grade 10 missions in three stages, or launch endless practice on any topic.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 tabular-nums shrink-0">
          <span>
            <strong className="font-semibold text-slate-900">{completedCount}</strong> / {MISSIONS.length} cleared
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1">
            <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
            <strong className="font-semibold text-slate-900">{totalStars}</strong> / {MISSIONS.length * 3} stars
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            <strong className="font-semibold text-slate-900">{save.xp}</strong> XP
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>
            Streak <strong className="font-semibold text-slate-900">{save.streak}</strong>
          </span>
        </div>
      </div>

      {/* Segmented Realm Filter Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {[
            { id: 'all' as const, label: 'All Topics' },
            ...REALMS.map((realm) => ({ id: realm.id, label: realm.shortName })),
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {completedCount > 0 && (
          <div className="flex items-center gap-2">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset progress</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Clear saved stars & XP?</span>
                <button
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="font-semibold text-red-700 hover:underline cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Realm Mission Sections */}
      <div className="mt-8 space-y-12">
        {STAGES.map((stage) => {
          const stageRealms = visibleRealms.filter((realm) => realm.stage === stage.number);
          if (stageRealms.length === 0) return null;
          return (
            <div key={stage.number} className="space-y-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                  Stage {stage.number}: {stage.title}
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-slate-600">{stage.description}</p>
              </div>
            {stageRealms.map((realm) => {
              const realmMissions = getMissionsByRealm(realm.id);
              const realmStars = realmMissions.reduce(
                (acc, m) => acc + (save.missions[m.id]?.stars ?? 0),
                0
              );

              return (
                <section key={realm.id} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Realm Feature Column */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                      <RealmCover realm={realm} />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-xs text-slate-500">
                        {realm.subtitle} · <span className="tabular-nums">{realmStars} / {realmMissions.length * 3} stars</span>
                      </div>
                      <h3 className="text-2xl font-semibold text-slate-900 tracking-tight">{realm.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{realm.description}</p>
                      <div className="pt-1 flex items-center justify-between">
                        <MathText latex={realm.formulaLatex} className="text-sm text-slate-800" />
                        <button
                          onClick={() => onStartEndless(realm.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-amber-700 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <InfinityIcon className="w-3.5 h-3.5" />
                          <span>Endless Practice</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Mission Rows */}
                  <div className="lg:col-span-8 divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    {realmMissions.map((m) => {
                      const prog = save.missions[m.id];
                      const stars = prog?.stars ?? 0;

                      return (
                        <button
                          key={m.id}
                          onClick={() => onStartMission(m, false)}
                          className="w-full text-left px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors group cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                              <span>{String(m.index).padStart(2, '0')}</span>
                              <span aria-hidden="true">·</span>
                              <span>{m.difficulty}</span>
                              <span aria-hidden="true">·</span>
                              <span>{m.xpReward} XP</span>
                            </div>
                            <div className="mt-0.5 text-base font-semibold text-slate-900 group-hover:text-slate-950 truncate">
                              {m.title}
                            </div>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <div className="flex items-center gap-0.5" aria-label={`${stars} out of 3 stars`}>
                              {[1, 2, 3].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-4 h-4 ${
                                    s <= stars ? 'fill-amber-500 text-amber-600' : 'text-slate-200'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-slate-900 transition-colors">
                              <span>{stars > 0 ? 'Replay' : 'Play'}</span>
                              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
