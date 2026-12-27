import React, { useMemo, useState, useCallback } from "react";
import { BookOpen, BrainCircuit, Sparkles, ChevronRight, Filter, Trophy, Flame, Play, RotateCcw, ArrowLeft, X, Minus, Plus, ChevronDown, BookText, SpellCheck, Shuffle, Check, ListChecks } from "lucide-react";
import { Word, MistakeRecord, TestConfig, PausedTest, PausedIrregularVerbsTest } from "../types";
import { shuffleArray } from "../utils";

interface HomeProps {
  words: Word[];
  mistakes: MistakeRecord[];
  onStartTest: (config: TestConfig) => void;
  onNavigateManage: () => void;
  onNavigateErrorBook: () => void;
  onNavigateIrregularVerbs: () => void;
  pausedTest: PausedTest | null;
  onResumeTest: () => void;
  pausedIrregularVerbsTest: PausedIrregularVerbsTest | null;
  onResumeIrregularVerbsTest: () => void;
  isAdmin?: boolean;
}

interface FilterState {
  publisher: string;
  grade: number | null;
  semester: string;
}

const NODE_GRADIENTS = [
  "from-teal-400 to-emerald-500",
  "from-sky-400 to-cyan-500",
  "from-emerald-400 to-teal-500",
  "from-cyan-400 to-blue-500",
  "from-teal-500 to-green-500",
  "from-emerald-500 to-cyan-500",
];

const CARD_GRADIENTS = [
  "from-teal-50 to-emerald-50 border-teal-200",
  "from-sky-50 to-cyan-50 border-sky-200",
  "from-emerald-50 to-teal-50 border-emerald-200",
  "from-cyan-50 to-blue-50 border-cyan-200",
  "from-teal-50 to-green-50 border-teal-200",
  "from-emerald-50 to-cyan-50 border-emerald-200",
];

export const Home: React.FC<HomeProps> = ({
  words,
  mistakes,
  onStartTest,
  onNavigateManage,
  onNavigateErrorBook,
  onNavigateIrregularVerbs,
  pausedTest,
  onResumeTest,
  pausedIrregularVerbsTest,
  onResumeIrregularVerbsTest,
  isAdmin = false,
}) => {
  const [showFilter, setShowFilter] = useState(false);
  const [filter, setFilter] = useState<FilterState>({
    publisher: "",
    grade: null,
    semester: "",
  });

  const availablePublishers = useMemo(() => {
    const set = new Set<string>();
    words.forEach((w) => { if (w.publisher) set.add(w.publisher); });
    return Array.from(set).sort();
  }, [words]);

  const availableGrades = useMemo(() => {
    const set = new Set<number>();
    words.forEach((w) => { if (w.grade != null) set.add(w.grade); });
    return Array.from(set).sort((a, b) => a - b);
  }, [words]);

  const availableSemesters = useMemo(() => {
    const set = new Set<string>();
    words.forEach((w) => { if (w.semester) set.add(w.semester); });
    return Array.from(set).sort();
  }, [words]);

  const filteredWords = useMemo(() => {
    return words.filter((w) => {
      if (filter.publisher && w.publisher !== filter.publisher) return false;
      if (filter.grade != null && w.grade !== filter.grade) return false;
      if (filter.semester && w.semester !== filter.semester) return false;
      return true;
    });
  }, [words, filter]);

  const hasMetadata = availablePublishers.length > 0 || availableGrades.length > 0;
  const isFiltered = filter.publisher !== "" || filter.grade !== null || filter.semester !== "";

  const [wordCountModal, setWordCountModal] = useState<{
    unitName: string;
    total: number;
    value: number;
  } | null>(null);

  const [randomTestMode, setRandomTestMode] = useState(false);
  const [selectedUnits, setSelectedUnits] = useState<Set<string>>(new Set());
  const [randomTestModal, setRandomTestModal] = useState<{
    total: number;
    errorBookCount: number;
    value: number;
  } | null>(null);

  const [showCustomQuiz, setShowCustomQuiz] = useState(false);
  const [customQuizCount, setCustomQuizCount] = useState(20);

  const errorBookWordIds = useMemo(() => new Set(mistakes.map(m => m.wordId)), [mistakes]);

  const toggleUnitSelection = (unitName: string) => {
    setSelectedUnits(prev => {
      const next = new Set(prev);
      if (next.has(unitName)) next.delete(unitName);
      else next.add(unitName);
      return next;
    });
  };

  const openRandomTestModal = () => {
    const selectedUnitNames = Array.from(selectedUnits);
    if (selectedUnitNames.length === 0) return;
    const pool = filteredWords.filter(w => selectedUnitNames.includes(w.unit));
    const errorBookInPool = pool.filter(w => errorBookWordIds.has(w.id));
    setRandomTestModal({
      total: pool.length,
      errorBookCount: errorBookInPool.length,
      value: Math.min(20, pool.length),
    });
  };

  const confirmRandomTest = useCallback(() => {
    if (!randomTestModal) return;
    const selectedUnitNames = Array.from(selectedUnits);
    const pool = filteredWords.filter(w => selectedUnitNames.includes(w.unit));
    const count = Math.min(randomTestModal.value, pool.length);

    const errorBookWords = shuffleArray(pool.filter(w => errorBookWordIds.has(w.id)));
    const otherWords = shuffleArray(pool.filter(w => !errorBookWordIds.has(w.id)));

    const selected = [...errorBookWords, ...otherWords].slice(0, count);
    setRandomTestModal(null);
    setRandomTestMode(false);
    setSelectedUnits(new Set());
    onStartTest({ mode: "unit", unitName: selectedUnitNames.join(", "), words: selected });
  }, [randomTestModal, selectedUnits, filteredWords, errorBookWordIds, onStartTest]);

  const units = useMemo(() => {
    const unitMap = new Map<string, number>();
    filteredWords.forEach((w) => {
      unitMap.set(w.unit, (unitMap.get(w.unit) || 0) + 1);
    });
    return Array.from(unitMap.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    );
  }, [filteredWords]);

  const dueReviews = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const today = now.getTime();
    return mistakes.filter((m) => m.nextReviewDate <= today);
  }, [mistakes]);

  const totalMistakes = mistakes.length;

  const handleStartReview = () => {
    const reviewWords = dueReviews
      .map((m) => words.find((w) => w.id === m.wordId))
      .filter((w): w is Word => w !== undefined);
    if (reviewWords.length > 0) {
      onStartTest({ mode: "review", words: reviewWords });
    }
  };

  const handleStartUnit = (unitName: string) => {
    const unitWords = filteredWords.filter((w) => w.unit === unitName);
    if (unitWords.length > 100) {
      setWordCountModal({
        unitName,
        total: unitWords.length,
        value: 20,
      });
      return;
    }
    onStartTest({ mode: "unit", unitName, words: unitWords });
  };

  const confirmWordCount = useCallback(() => {
    if (!wordCountModal) return;
    const count = Math.min(wordCountModal.value, wordCountModal.total);
    const unitWords = filteredWords
      .filter((w) => w.unit === wordCountModal.unitName);
    const shuffled = [...unitWords];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setWordCountModal(null);
    onStartTest({ mode: "unit", unitName: wordCountModal.unitName, words: shuffled.slice(0, count) });
  }, [wordCountModal, filteredWords, onStartTest]);

  const mistakeWordIdSet = useMemo(() => new Set(mistakes.map((m) => m.wordId)), [mistakes]);

  const selectedUnitWords = useMemo(() => {
    if (selectedUnits.size === 0) return [];
    return filteredWords.filter((w) => selectedUnits.has(w.unit));
  }, [filteredWords, selectedUnits]);

  const totalSelectedWords = selectedUnitWords.length;
  const errorBookInSelection = useMemo(
    () => selectedUnitWords.filter((w) => mistakeWordIdSet.has(w.id)),
    [selectedUnitWords, mistakeWordIdSet],
  );

  const handleStartCustomQuiz = useCallback(() => {
    if (selectedUnits.size === 0) return;
    const count = Math.min(customQuizCount, totalSelectedWords);
    if (count === 0) return;

    const errorWords = shuffleArray(errorBookInSelection);
    const normalWords = shuffleArray(selectedUnitWords.filter((w) => !mistakeWordIdSet.has(w.id)));

    const selected = [...errorWords, ...normalWords].slice(0, count);
    const unitLabel = selectedUnits.size === 1
      ? Array.from(selectedUnits)[0]
      : `${selectedUnits.size} Units`;

    setShowCustomQuiz(false);
    onStartTest({ mode: "unit", unitName: unitLabel, words: selected });
  }, [selectedUnits, customQuizCount, totalSelectedWords, errorBookInSelection, selectedUnitWords, mistakeWordIdSet, onStartTest]);

  const toggleUnit = useCallback((unit: string) => {
    setSelectedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unit)) next.delete(unit);
      else next.add(unit);
      return next;
    });
  }, []);

  if (words.length === 0) {
    return (
      <div className="text-center py-24">
        <div className="w-24 h-24 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <BookOpen className="w-12 h-12 text-brand-500" />
        </div>
        <h2 className="text-3xl font-bold text-stone-800 mb-3">
          Welcome to VocabMaster
        </h2>
        <p className="text-stone-500 mb-8 max-w-md mx-auto">
          {isAdmin
            ? "Import a vocabulary list to begin your learning journey."
            : "No vocabulary available yet. Please contact your administrator."}
        </p>
        {isAdmin && (
          <button
            onClick={onNavigateManage}
            className="inline-flex items-center px-8 py-3.5 bg-brand-500 text-white rounded-xl font-semibold hover:bg-brand-600 transition-all shadow-bubble hover:shadow-lg hover:-translate-y-0.5"
          >
            <Sparkles className="w-5 h-5 mr-2" />
            Go to Management
          </button>
        )}
      </div>
    );
  }

  const activeFilterCount = [filter.publisher, filter.semester].filter(Boolean).length + (filter.grade != null ? 1 : 0);

  return (
    <div className="pb-24 w-full max-w-2xl mx-auto">
      {/* Hero Stats Row */}
      <div className="flex items-center gap-3 mb-7">
        <div className="flex items-center gap-2.5 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl px-4 py-3 border border-amber-200/60 shadow-sm flex-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-sm">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">Ready to Review</p>
            <p className="text-xl font-bold text-amber-800">{dueReviews.length}</p>
          </div>
        </div>

        <button
          onClick={onNavigateErrorBook}
          className="flex items-center gap-2.5 bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl px-4 py-3 border border-rose-200/60 shadow-sm flex-1 hover:from-rose-100 hover:to-pink-100 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-400 to-pink-500 flex items-center justify-center shadow-sm">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">Mistakes</p>
            <p className="text-xl font-bold text-rose-800">{totalMistakes}</p>
          </div>
        </button>

        {hasMetadata && (
          <button
            onClick={() => setShowFilter((v) => !v)}
            className={`rounded-2xl px-4 py-3 border transition-all cursor-pointer ${
              showFilter || isFiltered
                ? "bg-brand-500 border-brand-500 text-white shadow-bubble"
                : "bg-stone-50 border-stone-200 text-stone-500 hover:bg-stone-100"
            }`}
          >
            <div className="flex flex-col items-center gap-0.5">
              <Filter className="w-5 h-5" />
              {isFiltered && (
                <span className="text-[10px] font-bold leading-none">{activeFilterCount}</span>
              )}
            </div>
          </button>
        )}
      </div>

      <div className="flex gap-3 mb-6">
        <button
          onClick={onNavigateIrregularVerbs}
          className="flex-1 p-4 bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl border border-teal-200/60 shadow-sm hover:from-teal-100 hover:to-emerald-100 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 bg-gradient-to-br from-teal-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-sm">
              <SpellCheck className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-bold text-stone-800 text-sm">Irregular Verbs Test</p>
              <p className="text-xs text-stone-500">Practice irregular verb past tenses</p>
            </div>
            <ChevronRight className="w-5 h-5 text-stone-400" />
          </div>
        </button>
        {pausedIrregularVerbsTest && (
          <button
            onClick={onResumeIrregularVerbsTest}
            className="px-5 py-4 bg-teal-500 text-white rounded-2xl font-semibold text-sm hover:bg-teal-600 active:scale-[0.98] transition-all shadow-bubble shrink-0 cursor-pointer"
          >
            Resume
          </button>
        )}
      </div>

      <button
        onClick={() => {
          setSelectedUnits(new Set());
          setCustomQuizCount(Math.min(20, filteredWords.length));
          setShowCustomQuiz(true);
        }}
        className="w-full mb-6 p-4 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl border border-violet-200/60 shadow-sm hover:from-violet-100 hover:to-purple-100 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-gradient-to-br from-violet-400 to-purple-500 rounded-xl flex items-center justify-center shadow-sm">
            <ListChecks className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-bold text-stone-800 text-sm">Custom Quiz</p>
            <p className="text-xs text-stone-500">Select units &amp; set question count, error book words prioritized</p>
          </div>
          <ChevronRight className="w-5 h-5 text-stone-400" />
        </div>
      </button>

      {pausedTest && (
        <div className="mb-6 p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl border border-amber-200 shadow-card animate-slide-down">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 bg-amber-100 rounded-xl flex items-center justify-center shrink-0">
              <ArrowLeft className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-stone-800 text-sm">Test Paused</p>
              <p className="text-xs text-stone-500">
                {pausedTest.config.mode === "review" ? "Review" : pausedTest.config.unitName} &middot; {pausedTest.currentIndex + 1} of {pausedTest.questions.length}
              </p>
            </div>
            <button
              onClick={onResumeTest}
              className="px-5 py-2.5 bg-amber-500 text-white rounded-xl font-semibold text-sm hover:bg-amber-600 active:scale-[0.98] transition-all shadow-bubble shrink-0 cursor-pointer"
            >
              Resume
            </button>
          </div>
        </div>
      )}

      {showFilter && hasMetadata && (
        <div className="mb-6 p-5 bg-white rounded-2xl border border-stone-200 shadow-card space-y-4 animate-slide-down">
          {availablePublishers.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Publisher</p>
              <div className="flex flex-wrap gap-2">
                {["", ...availablePublishers].map((pub) => (
                  <button
                    key={pub || "all"}
                    onClick={() => setFilter((f) => ({ ...f, publisher: pub }))}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
                      filter.publisher === pub
                        ? "bg-brand-500 text-white shadow-sm"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {pub || "All"}
                  </button>
                ))}
              </div>
            </div>
          )}
          {availableGrades.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Grade</p>
              <div className="flex flex-wrap gap-2">
                {[null, ...availableGrades].map((g) => (
                  <button
                    key={g ?? "all"}
                    onClick={() => setFilter((f) => ({ ...f, grade: g }))}
                    className={`w-10 h-10 rounded-full text-sm font-medium transition-all cursor-pointer ${
                      filter.grade === g
                        ? "bg-brand-500 text-white shadow-sm"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {g ?? "A"}
                  </button>
                ))}
              </div>
            </div>
          )}
          {availableSemesters.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">Semester</p>
              <div className="flex flex-wrap gap-2">
                {["", ...availableSemesters].map((sem) => (
                  <button
                    key={sem || "all"}
                    onClick={() => setFilter((f) => ({ ...f, semester: sem }))}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
                      filter.semester === sem
                        ? "bg-brand-500 text-white shadow-sm"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {sem || "All"}
                  </button>
                ))}
              </div>
            </div>
          )}
          {isFiltered && (
            <button
              onClick={() => setFilter({ publisher: "", grade: null, semester: "" })}
              className="text-sm text-brand-600 font-medium hover:underline cursor-pointer"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Smart Review Card */}
      {dueReviews.length > 0 && (
        <div className="mb-8 bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 rounded-2xl p-5 text-white shadow-bubble">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-brand-100 text-xs font-semibold uppercase tracking-wider">Smart Review</p>
              <p className="text-4xl font-bold mt-1">{dueReviews.length}</p>
              <p className="text-brand-100 text-xs mt-0.5">words waiting for you</p>
            </div>
            <div className="w-14 h-14 bg-white/15 rounded-full flex items-center justify-center backdrop-blur-sm">
              <RotateCcw className="w-6 h-6" />
            </div>
          </div>
          <button
            onClick={handleStartReview}
            className="w-full py-3 rounded-xl font-semibold text-sm bg-white text-brand-700 hover:bg-brand-50 active:scale-[0.98] transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Start Review
          </button>
        </div>
      )}

      {/* Units Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-stone-800">
            {randomTestMode ? "Select Units" : "Study Units"}
          </h2>
          {!isFiltered && (
            <p className="text-xs text-stone-400 mt-0.5">
              {randomTestMode
                ? `${selectedUnits.size} selected &middot; Tap units to choose`
                : `${filteredWords.length} words &middot; ${units.length} units`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isFiltered && !randomTestMode && (
            <span className="text-xs font-medium text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
              {filteredWords.length} words
            </span>
          )}
          {randomTestMode ? (
            <>
              <button
                onClick={() => { setRandomTestMode(false); setSelectedUnits(new Set()); }}
                className="text-xs font-medium text-stone-500 hover:text-stone-700 px-3 py-1.5 rounded-full bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={openRandomTestModal}
                disabled={selectedUnits.size === 0}
                className="text-xs font-medium text-white px-3 py-1.5 rounded-full bg-brand-500 hover:bg-brand-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1"
              >
                <Check className="w-3 h-3" />
                Next ({selectedUnits.size})
              </button>
            </>
          ) : (
            <button
              onClick={() => setRandomTestMode(true)}
              className="text-xs font-medium text-brand-600 px-3 py-1.5 rounded-full bg-brand-50 hover:bg-brand-100 transition-colors cursor-pointer flex items-center gap-1"
            >
              <Shuffle className="w-3 h-3" />
              Random Test
            </button>
          )}
        </div>
      </div>

      {/* Unit Grid */}
      {units.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7 text-stone-400" />
          </div>
          <p className="text-stone-400 font-medium">No units found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {units.map(([unitName, count], idx) => {
            const gradientIdx = idx % NODE_GRADIENTS.length;
            const isSelected = selectedUnits.has(unitName);
            const unitWords = filteredWords.filter(w => w.unit === unitName);
            const errorBookInUnit = unitWords.filter(w => errorBookWordIds.has(w.id)).length;
            return (
              <button
                key={unitName}
                onClick={() => randomTestMode ? toggleUnitSelection(unitName) : handleStartUnit(unitName)}
                className={`group text-left rounded-2xl border bg-gradient-to-br ${CARD_GRADIENTS[gradientIdx]} p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer relative ${
                  randomTestMode && isSelected ? "ring-2 ring-brand-500 ring-offset-2" : ""
                }`}
              >
                {randomTestMode && (
                  <div className={`absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
                    isSelected ? "bg-brand-500 border-brand-500" : "border-stone-300 bg-white"
                  }`}>
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                  </div>
                )}
                <h3 className="font-bold text-stone-800 group-hover:text-brand-700 transition-colors text-sm leading-tight mb-1 line-clamp-2 pr-6">
                  {unitName}
                </h3>
                <p className="text-xs text-stone-400">
                  {count} words
                  {errorBookInUnit > 0 && (
                    <span className="text-rose-400 ml-1">&middot; {errorBookInUnit} in error book</span>
                  )}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Word Count Modal */}
      {wordCountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-6 animate-slide-down">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-stone-800">How many words?</h3>
              <button
                onClick={() => setWordCountModal(null)}
                className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>

            <p className="text-sm text-stone-500 mb-5">
              This unit has <span className="font-semibold text-stone-700">{wordCountModal.total} words</span>.
              How many would you like to test?
            </p>

            <div className="flex items-center justify-center gap-5 mb-6">
              <button
                onClick={() =>
                  setWordCountModal((m) =>
                    m ? { ...m, value: Math.max(1, m.value - 5) } : m
                  )
                }
                className="w-11 h-11 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer active:scale-90"
              >
                <Minus className="w-5 h-5 text-stone-600" />
              </button>

              <div className="text-center">
                <span className="text-4xl font-bold text-brand-600 tabular-nums">
                  {wordCountModal.value}
                </span>
                <span className="text-sm text-stone-400 block mt-0.5">
                  of {wordCountModal.total}
                </span>
              </div>

              <button
                onClick={() =>
                  setWordCountModal((m) =>
                    m ? { ...m, value: Math.min(m.total, m.value + 5) } : m
                  )
                }
                className="w-11 h-11 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer active:scale-90"
              >
                <Plus className="w-5 h-5 text-stone-600" />
              </button>
            </div>

            <input
              type="range"
              min={1}
              max={wordCountModal.total}
              value={wordCountModal.value}
              onChange={(e) =>
                setWordCountModal((m) =>
                  m ? { ...m, value: parseInt(e.target.value, 10) } : m
                )
              }
              className="w-full mb-6 accent-brand-500 h-2 rounded-full appearance-none cursor-pointer bg-stone-200 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand-500 [&::-webkit-slider-thumb]:shadow-md"
            />

            <div className="flex gap-3">
              <button
                onClick={() => setWordCountModal(null)}
                className="flex-1 py-3 rounded-xl font-semibold text-stone-500 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={confirmWordCount}
                className="flex-1 py-3 rounded-xl font-semibold text-white bg-brand-500 hover:bg-brand-600 transition-colors cursor-pointer active:scale-[0.98] shadow-bubble"
              >
                Start
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Quiz Modal */}
      {showCustomQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 animate-slide-down max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-stone-800">Custom Quiz</h3>
              <button
                onClick={() => setShowCustomQuiz(false)}
                className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>

            <p className="text-sm text-stone-500 mb-4">
              Select units to include. Error book words in those units will be tested first.
            </p>

            {/* Unit Selection */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Units</p>
                {units.length > 0 && (
                  <button
                    onClick={() => {
                      if (selectedUnits.size === units.length) {
                        setSelectedUnits(new Set());
                      } else {
                        setSelectedUnits(new Set(units.map(([u]) => u)));
                      }
                    }}
                    className="text-xs text-brand-600 font-medium hover:underline cursor-pointer"
                  >
                    {selectedUnits.size === units.length ? "Deselect All" : "Select All"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {units.map(([unitName, count]) => {
                  const isSelected = selectedUnits.has(unitName);
                  const errorCount = filteredWords
                    .filter((w) => w.unit === unitName && mistakeWordIdSet.has(w.id)).length;
                  return (
                    <button
                      key={unitName}
                      onClick={() => toggleUnit(unitName)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all cursor-pointer ${
                        isSelected
                          ? "bg-violet-500 text-white shadow-sm"
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                      }`}
                    >
                      {unitName}
                      <span className="ml-1 opacity-70">({count})</span>
                      {errorCount > 0 && (
                        <span className={`ml-1 ${isSelected ? "text-violet-200" : "text-rose-400"}`}>
                          {errorCount}✗
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {units.length === 0 && (
                <p className="text-sm text-stone-400">No units available</p>
              )}
            </div>

            {/* Summary */}
            {selectedUnits.size > 0 && (
              <div className="mb-5 p-3 bg-violet-50 rounded-xl border border-violet-200 text-sm">
                <p className="text-violet-700">
                  <span className="font-semibold">{totalSelectedWords}</span> words across{" "}
                  <span className="font-semibold">{selectedUnits.size}</span> unit{selectedUnits.size > 1 ? "s" : ""}
                  {errorBookInSelection.length > 0 && (
                    <> · <span className="font-semibold text-rose-600">{errorBookInSelection.length}</span> error book words will be prioritized</>
                  )}
                </p>
              </div>
            )}

            {/* Question Count */}
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2">
                Number of Questions
              </p>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setCustomQuizCount((v) => Math.max(1, v - 5))}
                  disabled={selectedUnits.size === 0}
                  className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer active:scale-90 disabled:opacity-40"
                >
                  <Minus className="w-4 h-4 text-stone-600" />
                </button>
                <div className="flex-1 text-center">
                  <span className="text-3xl font-bold text-violet-600 tabular-nums">
                    {customQuizCount}
                  </span>
                  <span className="text-sm text-stone-400 block mt-0.5">
                    {totalSelectedWords > 0 ? `of ${totalSelectedWords} max` : "select units first"}
                  </span>
                </div>
                <button
                  onClick={() => setCustomQuizCount((v) => Math.min(totalSelectedWords || 1, v + 5))}
                  disabled={selectedUnits.size === 0}
                  className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors cursor-pointer active:scale-90 disabled:opacity-40"
                >
                  <Plus className="w-4 h-4 text-stone-600" />
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={totalSelectedWords || 1}
                value={customQuizCount}
                onChange={(e) => setCustomQuizCount(parseInt(e.target.value, 10))}
                disabled={selectedUnits.size === 0}
                className="w-full mt-3 accent-violet-500 h-2 rounded-full appearance-none cursor-pointer bg-stone-200 disabled:opacity-40 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-500 [&::-webkit-slider-thumb]:shadow-md"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowCustomQuiz(false)}
                className="flex-1 py-3 rounded-xl font-semibold text-stone-500 bg-stone-100 hover:bg-stone-200 transition-colors cursor-pointer active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={handleStartCustomQuiz}
                disabled={selectedUnits.size === 0 || customQuizCount === 0}
                className="flex-1 py-3 rounded-xl font-semibold text-white bg-violet-500 hover:bg-violet-600 transition-colors cursor-pointer active:scale-[0.98] shadow-bubble disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Start Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
