import React, { useState } from "react";
import { Trash2, AlertCircle, CheckCircle2, BookOpen, Library, Download } from "lucide-react";
import { WordLibrary } from "./WordLibrary";
import { ManualWordEntry } from "./ManualWordEntry";
import { irregularVerbs } from "../data/irregular-verbs";
import * as db from "../db";

interface VocabularyManagerProps {
  currentUserId: number;
  totalWords: number;
  onClearAll: () => void;
}

type Tab = "library" | "add";

export const VocabularyManager: React.FC<VocabularyManagerProps> = ({
  currentUserId,
  totalWords,
  onClearAll,
}) => {
  const [tab, setTab] = useState<Tab>("library");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const handleClear = () => {
    if (window.confirm("Are you sure? This will permanently delete ALL imported words and learning progress.")) {
      onClearAll();
      setSuccess("All data cleared");
    }
  };

  const handleImportIrregularVerbs = async () => {
    if (importing) return;
    setImporting(true);
    setError(null);
    setSuccess(null);
    try {
      await db.addWords(irregularVerbs, currentUserId);
      setSuccess(`Successfully imported ${irregularVerbs.length} irregular verbs`);
    } catch (e: any) {
      setError(e.message || "Failed to import irregular verbs");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Tabs */}
      <div className="flex gap-1 bg-stone-100 rounded-xl p-1">
        <button
          type="button"
          onClick={() => setTab("library")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === "library"
              ? "bg-white text-stone-900 shadow-sm"
              : "text-stone-500 hover:text-stone-700"
          }`}
        >
          <Library className="w-4 h-4" />
          Word Library
        </button>
        <button
          type="button"
          onClick={() => setTab("add")}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
            tab === "add"
              ? "bg-white text-stone-900 shadow-sm"
              : "text-stone-500 hover:text-stone-700"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Add Words
        </button>
      </div>

      {/* Error/Success */}
      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="ml-auto cursor-pointer">
            <span className="text-lg leading-none">&times;</span>
          </button>
        </div>
      )}
      {success && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-emerald-700 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess(null)} className="ml-auto cursor-pointer">
            <span className="text-lg leading-none">&times;</span>
          </button>
        </div>
      )}

      {/* Import Section */}
      <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl border border-teal-200/60 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-stone-800">Irregular Verbs</h3>
            <p className="text-sm text-stone-500">Import {irregularVerbs.length} irregular verbs into your word library</p>
          </div>
          <button
            onClick={handleImportIrregularVerbs}
            disabled={importing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            {importing ? "Importing..." : "Import"}
          </button>
        </div>
      </div>

      {/* Tab content */}
      {tab === "library" ? (
        <WordLibrary currentUserId={currentUserId} />
      ) : (
        <ManualWordEntry totalWords={totalWords} />
      )}

      {/* Danger zone */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5">
        <h3 className="text-sm font-bold text-rose-600 mb-1">Danger Zone</h3>
        <p className="text-xs text-stone-400 mb-3">Permanently delete all imported words and learning progress.</p>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-2 px-4 py-2 border border-rose-300 text-rose-600 rounded-xl text-sm font-medium hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          Clear All Data
        </button>
      </div>
    </div>
  );
};
