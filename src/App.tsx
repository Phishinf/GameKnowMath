import { useCallback, useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { HERO_IMAGE, MISSIONS, REALMS, STAGES, generateEndlessMission, getMissionsByRealm } from './math/engine';
import { isChallenge, isQuadraticMission } from './types/game';
import type { Mission, PlayerSave, RealmId } from './types/game';
import { loadSave, persistSave, resetSave } from './utils/storage';
import { playClick } from './utils/audio';
import { MapView } from './components/MapView';
import { ChallengeView } from './components/ChallengeView';
import { MissionView } from './components/MissionView';
import { RealmCover } from './components/RealmCover';
import { QuadraticView } from './components/QuadraticView';
import { MathText } from './components/MathText';
import { NumberHub } from './components/NumberHub';
import { NumberGame } from './components/NumberGame';
import { LEVELS, NUMBER_TOPICS, levelKey } from './math/numbers';
import type { Level, NumberTopicId } from './math/numbers';

type ActiveRoute = 'HOME' | 'MAP' | 'PLAY' | 'NUMBERS' | 'NUMBER_PLAY';

export default function App() {
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [route, setRoute] = useState<ActiveRoute>('HOME');
  const [mapFilter, setMapFilter] = useState<RealmId | 'all'>('all');
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [isEndless, setIsEndless] = useState(false);
  const [endlessCounter, setEndlessCounter] = useState(1);
  const [numberRound, setNumberRound] = useState<{ topic: NumberTopicId; level: Level } | null>(null);

  const updateSave = useCallback((updater: (prev: PlayerSave) => PlayerSave) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    updateSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, [updateSave]);

  const handleStartMission = useCallback(
    (mission: Mission, endlessFlag = false) => {
      playClick(save.muted);
      setActiveMission(mission);
      setIsEndless(endlessFlag);
      setRoute('PLAY');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [save.muted]
  );

  const handleStartEndless = useCallback(
    (realm: RealmId) => {
      const generated = generateEndlessMission(realm, endlessCounter);
      setEndlessCounter((c) => c + 1);
      handleStartMission(generated, true);
    },
    [endlessCounter, handleStartMission]
  );

  const handleCompleteMission = useCallback(
    (stars: number, attempts: number, xpEarned: number) => {
      if (!activeMission) return;
      updateSave((prev) => {
        const nextStreak = prev.streak + 1;
        const nextMissions = { ...prev.missions };

        if (!isEndless) {
          const existing = nextMissions[activeMission.id];
          nextMissions[activeMission.id] = {
            stars: existing ? Math.max(existing.stars, stars) : stars,
            bestAttempts: existing ? Math.min(existing.bestAttempts, attempts) : attempts,
            completedAt: Date.now(),
          };
        }

        return {
          ...prev,
          xp: prev.xp + xpEarned,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          totalSolved: prev.totalSolved + 1,
          missions: nextMissions,
        };
      });
    },
    [activeMission, isEndless, updateSave]
  );

  const handleNextMission = useCallback(() => {
    if (!activeMission) {
      setRoute('MAP');
      return;
    }
    if (isEndless) {
      handleStartEndless(activeMission.realm);
      return;
    }
    const realmList = getMissionsByRealm(activeMission.realm);
    const idx = realmList.findIndex((m) => m.id === activeMission.id);
    if (idx >= 0 && idx < realmList.length - 1) {
      handleStartMission(realmList[idx + 1], false);
    } else {
      setMapFilter(activeMission.realm);
      setRoute('MAP');
    }
  }, [activeMission, handleStartEndless, handleStartMission, isEndless]);

  const openNumbers = useCallback(() => {
    playClick(save.muted);
    setRoute('NUMBERS');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [save.muted]);

  const handleStartNumberLevel = useCallback(
    (topic: NumberTopicId, level: Level) => {
      playClick(save.muted);
      setNumberRound({ topic, level });
      setRoute('NUMBER_PLAY');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [save.muted]
  );

  const handleNumberSolved = useCallback(
    (clean: boolean) => {
      updateSave((prev) => {
        const streak = clean ? prev.streak + 1 : 0;
        return {
          ...prev,
          xp: prev.xp + (clean ? 20 : 10),
          streak,
          bestStreak: Math.max(prev.bestStreak, streak),
          totalSolved: prev.totalSolved + 1,
        };
      });
    },
    [updateSave]
  );

  const handleNumberRoundDone = useCallback(
    (topic: NumberTopicId, level: Level, stars: number) => {
      const key = levelKey(topic, level);
      updateSave((prev) => ({
        ...prev,
        numbers: { ...prev.numbers, [key]: Math.max(prev.numbers[key] ?? 0, stars) },
      }));
    },
    [updateSave]
  );

  const handleResetProgress = useCallback(() => {
    setSave(resetSave());
  }, []);

  const hasNextMission = (() => {
    if (!activeMission || isEndless) return false;
    const realmList = getMissionsByRealm(activeMission.realm);
    const idx = realmList.findIndex((m) => m.id === activeMission.id);
    return idx >= 0 && idx < realmList.length - 1;
  })();

  const totalCleared = Object.keys(save.missions).length;
  const totalStars = Object.values(save.missions).reduce((acc, m) => acc + m.stars, 0);

  const numberStars = Object.values(save.numbers).reduce((acc, stars) => acc + stars, 0);
  const maxNumberStars = NUMBER_TOPICS.length * LEVELS.length * 3;

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F172A]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#F5F7FA]/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            onClick={() => {
              playClick(save.muted);
              setRoute('HOME');
            }}
            className="text-xl font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vectoria
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              onClick={() => {
                playClick(save.muted);
                setRoute('HOME');
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'HOME' ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-amber-600' : ''
              }`}
            >
              Overview
            </button>
            <button
              onClick={openNumbers}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                route === 'NUMBERS' || route === 'NUMBER_PLAY' ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-violet-600' : ''
              }`}
            >
              Numbers
            </button>
            {REALMS.map((realm) => (
              <button
                key={realm.id}
                onClick={() => {
                  playClick(save.muted);
                  setMapFilter(realm.id);
                  setRoute('MAP');
                }}
                className={`hidden xl:block hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  route === 'MAP' && mapFilter === realm.id ? 'text-slate-900' : ''
                }`}
              >
                {realm.shortName}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single primary action */}
          <button
            onClick={() => {
              playClick(save.muted);
              setMapFilter('all');
              setRoute('MAP');
            }}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {totalCleared > 0 ? 'Campaign Map' : 'Start Playing'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {route === 'HOME' && (
          <div>
            {/* Hero Section */}
            <section className="blueprint-grid border-b border-slate-200/80">
              <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center">
                  <div className="text-xs font-medium text-slate-500 mb-3">
                    Grade 10 Math Adventure · Interactive Coordinate Studio
                  </div>
                  <h1 className="text-[clamp(2.3rem,4.2vw,3.5rem)] leading-[1.08] font-semibold tracking-tight text-slate-900 text-balance">
                    Bend curves, lock angles, and solve the grid.
                  </h1>
                  <p className="mt-5 text-base leading-relaxed text-slate-600 max-w-md">
                    Build your number skills with seven quick games, then take them through three stages, from simple equations to quadratics and probability.
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      onClick={openNumbers}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>{numberStars > 0 ? 'Continue Numbers' : 'Start with Numbers'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        const firstUnsolved = MISSIONS.find((m) => !save.missions[m.id]) ?? MISSIONS[0];
                        handleStartMission(firstUnsolved, false);
                      }}
                      className="px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {totalCleared > 0 ? 'Continue Missions' : 'Launch Mission 1'}
                    </button>
                    <button
                      onClick={() => {
                        playClick(save.muted);
                        setMapFilter('all');
                        setRoute('MAP');
                      }}
                      className="px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Browse {MISSIONS.length} Missions
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7 flex">
                  <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-200 aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[380px]">
                    <img
                      src={HERO_IMAGE}
                      alt="Vectoria mathematical observatory overlooking mountain ridges with brass astrolabe arcs"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Progress / Curriculum Strip */}
            <section className="bg-white border-b border-slate-200/80">
              <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 tabular-nums">
                <div>
                  <div className="text-2xl font-semibold text-slate-900 font-display">{STAGES.length} Stages</div>
                  <div className="text-xs text-slate-500 mt-0.5">{REALMS.length} topics, from equations to probability</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-slate-900 font-display">{totalCleared} / {MISSIONS.length}</div>
                  <div className="text-xs text-slate-500 mt-0.5">Handcrafted missions cleared</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-slate-900 font-display inline-flex items-center gap-1.5">
                    <span>{totalStars} / {MISSIONS.length * 3}</span>
                    <Star className="w-5 h-5 fill-amber-500 text-amber-600" />
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">Mastery stars earned</div>
                </div>
                <div>
                  <div className="text-2xl font-semibold text-slate-900 font-display">{save.xp} XP</div>
                  <div className="text-xs text-slate-500 mt-0.5">Saved locally in your browser</div>
                </div>
              </div>
            </section>

            {/* Numbers */}
            <section className="max-w-[1320px] mx-auto px-5 sm:px-8 pt-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">Start with Numbers</h2>
                  <p className="mt-1.5 text-sm sm:text-base text-slate-600">
                    Seven topics, each with its own game and three levels.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 tabular-nums">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
                  <strong className="font-semibold text-slate-900">{numberStars}</strong> / {maxNumberStars} stars
                </span>
              </div>
              <NumberHub numbers={save.numbers} onStart={handleStartNumberLevel} />
            </section>

            {/* Stages Showcase */}
            <section className="max-w-[1320px] mx-auto px-5 sm:px-8 py-14">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
                <div>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
                    Three stages, six topics
                  </h2>
                  <p className="mt-1.5 text-sm sm:text-base text-slate-600">
                    Work through them in order, or jump straight to the topic you need.
                  </p>
                </div>
              </div>

              <div className="space-y-12">
                {STAGES.map((stage) => (
                  <div key={stage.number}>
                    <h3 className="text-xl font-semibold tracking-tight text-slate-900">
                      Stage {stage.number}: {stage.title}
                    </h3>
                    <p className="mt-1 mb-5 text-sm text-slate-600">{stage.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                      {REALMS.filter((realm) => realm.stage === stage.number).map((realm) => {
                        const realmMissions = getMissionsByRealm(realm.id);
                        const cleared = realmMissions.filter((m) => Boolean(save.missions[m.id])).length;

                        return (
                          <article
                            key={realm.id}
                            className="flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden group"
                          >
                            <div className="aspect-[16/9] w-full overflow-hidden bg-slate-200 border-b border-slate-200">
                              <RealmCover realm={realm} className="transition-transform duration-300 group-hover:scale-[1.03]" />
                            </div>
                            <div className="flex-1 flex flex-col p-6">
                              <div className="text-xs text-slate-500">
                                {realm.subtitle} · <span className="tabular-nums">{cleared} / {realmMissions.length} cleared</span>
                              </div>
                              <h4 className="mt-1.5 text-xl font-semibold text-slate-900 tracking-tight">
                                {realm.title}
                              </h4>
                              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                                {realm.description}
                              </p>
                              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                                <MathText latex={realm.formulaLatex} className="text-sm text-slate-900" />
                                <button
                                  onClick={() => {
                                    playClick(save.muted);
                                    setMapFilter(realm.id);
                                    setRoute('MAP');
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <span>Open realm</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {route === 'NUMBERS' && (
          <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 mb-8 border-b border-slate-200">
              <div>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">Numbers</h1>
                <p className="mt-2 text-base text-slate-600 max-w-xl">
                  Each level is five fresh questions. Get them right first time, without a hint, to earn three stars.
                </p>
              </div>
              <div className="flex items-center gap-5 text-sm text-slate-600 tabular-nums shrink-0">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
                  <strong className="font-semibold text-slate-900">{numberStars}</strong> / {maxNumberStars} stars
                </span>
                <span><strong className="font-semibold text-slate-900">{save.xp}</strong> XP</span>
                <span>Streak <strong className="font-semibold text-slate-900">{save.streak}</strong></span>
              </div>
            </div>
            <NumberHub numbers={save.numbers} onStart={handleStartNumberLevel} />
          </div>
        )}

        {route === 'NUMBER_PLAY' && numberRound && (
          <NumberGame
            key={levelKey(numberRound.topic, numberRound.level)}
            topicId={numberRound.topic}
            level={numberRound.level}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onBack={openNumbers}
            onSolved={handleNumberSolved}
            onRoundDone={handleNumberRoundDone}
            onStartLevel={handleStartNumberLevel}
          />
        )}

        {route === 'MAP' && (
          <MapView
            save={save}
            initialRealm={mapFilter}
            onStartMission={handleStartMission}
            onStartEndless={handleStartEndless}
            onResetProgress={handleResetProgress}
          />
        )}

        {route === 'PLAY' && activeMission && (isQuadraticMission(activeMission) ? (
          <QuadraticView
            key={activeMission.id}
            mission={activeMission}
            realmTotal={getMissionsByRealm(activeMission.realm).length}
            isEndless={isEndless}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onBackToMap={() => {
              setMapFilter(activeMission.realm);
              setRoute('MAP');
            }}
            onComplete={handleCompleteMission}
            onNextMission={handleNextMission}
            hasNextMission={hasNextMission}
          />
        ) : isChallenge(activeMission) ? (
          <ChallengeView
            key={activeMission.id}
            mission={activeMission}
            realmTotal={getMissionsByRealm(activeMission.realm).length}
            isEndless={isEndless}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onBackToMap={() => {
              setMapFilter(activeMission.realm);
              setRoute('MAP');
            }}
            onComplete={handleCompleteMission}
            onNextMission={handleNextMission}
            hasNextMission={hasNextMission}
          />
        ) : (
          <MissionView
            mission={activeMission}
            realmTotal={getMissionsByRealm(activeMission.realm).length}
            isEndless={isEndless}
            muted={save.muted}
            onToggleMute={handleToggleMute}
            onBackToMap={() => {
              setMapFilter(activeMission.realm);
              setRoute('MAP');
            }}
            onComplete={handleCompleteMission}
            onNextMission={handleNextMission}
            hasNextMission={hasNextMission}
          />
        ))}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Vectoria · Grade 10 Mathematics Adventure</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              onClick={() => {
                setMapFilter('all');
                setRoute('MAP');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Campaign Map
            </button>
            {REALMS.map((realm) => (
              <button
                key={realm.id}
                onClick={() => handleStartEndless(realm.id)}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Practice {realm.shortName}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
