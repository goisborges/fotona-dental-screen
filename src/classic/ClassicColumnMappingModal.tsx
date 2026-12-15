import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, Upload, X } from 'lucide-react';
import { HandpieceSpec, LaserModelProfile, LaserProtocol } from '../types/laser';
import {
  CLASSIC_FIELD_LABELS,
  ClassicImportValidationReport,
  ClassicTargetField,
  UPLOADED_CLASSIC_TXT_PRESETS,
  hasRequiredClassicColumns,
  isFotonaClassicTxt,
  parseClassicJsonRecords,
  parseCsvMatrix,
  parseFotonaClassicTxt,
  parseMappedClassicCsv,
  suggestClassicColumnMapping,
} from './classicImporter';
import {
  ClassicParameterRangeRule,
  parseClassicRangeFile,
  saveClassicRangeRules,
} from './classicRanges';

interface ClassicColumnMappingModalProps {
  isOpen: boolean;
  profile: LaserModelProfile;
  handpieces: HandpieceSpec[];
  onClose: () => void;
  onApplyImport: (
    protocols: LaserProtocol[],
    mode: 'replace' | 'merge',
    sourceLabel: string,
    report: ClassicImportValidationReport
  ) => void;
  onUpdateRangeRules?: (rules: ClassicParameterRangeRule[]) => void;
}

export const ClassicColumnMappingModal: React.FC<ClassicColumnMappingModalProps> = ({
  isOpen,
  profile,
  handpieces,
  onClose,
  onApplyImport,
  onUpdateRangeRules,
}) => {
  const [fileName, setFileName] = useState<string>('');
  const [csvMatrix, setCsvMatrix] = useState<string[][] | null>(null);
  const [mapping, setMapping] = useState<Record<number, ClassicTargetField>>({});
  const [report, setReport] = useState<ClassicImportValidationReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rangeMessage, setRangeMessage] = useState<string | null>(null);
  const [loadingPresetId, setLoadingPresetId] = useState<string | null>(null);

  const previewRows = useMemo(() => {
    if (!csvMatrix) return [];
    return csvMatrix.slice(1, 5);
  }, [csvMatrix]);

  if (!isOpen) return null;

  const handleLoadBuiltInTxt = async (presetId: string, url: string, labelName: string) => {
    setError(null);
    setLoadingPresetId(presetId);
    try {
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      const parsed = parseFotonaClassicTxt(text, profile, handpieces);
      setFileName(labelName);
      setCsvMatrix(null);
      setReport(parsed);
    } catch (err) {
      setError(
        err instanceof Error
          ? `Unable to load ${labelName}: ${err.message}`
          : `Unable to load ${labelName}.`
      );
    } finally {
      setLoadingPresetId(null);
    }
  };

  const handleProcedureFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setReport(null);
    setCsvMatrix(null);

    try {
      const text = await file.text();
      setFileName(file.name);
      const lower = file.name.toLowerCase();

      if (lower.endsWith('.txt') || isFotonaClassicTxt(text)) {
        const parsed = parseFotonaClassicTxt(text, profile, handpieces);
        if (parsed.protocols.length === 0) {
          throw new Error('No Classic procedure rows found in .txt memory file.');
        }
        setReport(parsed);
        return;
      }

      if (lower.endsWith('.json') || text.trim().startsWith('{') || text.trim().startsWith('[')) {
        const parsed = parseClassicJsonRecords(text, profile, handpieces);
        setReport(parsed);
        return;
      }

      const matrix = parseCsvMatrix(text);
      if (matrix.length < 2) {
        throw new Error('CSV must include a header row and at least one procedure row.');
      }
      const headers = matrix[0];
      const suggested = suggestClassicColumnMapping(headers);
      setCsvMatrix(matrix);
      setMapping(suggested);

      if (hasRequiredClassicColumns(suggested)) {
        const parsed = parseMappedClassicCsv(matrix, suggested, profile, handpieces);
        setReport(parsed);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse file.');
    }
  };

  const handleRangeFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setRangeMessage(null);
    try {
      const text = await file.text();
      const rules = parseClassicRangeFile(file.name, text);
      saveClassicRangeRules(rules);
      onUpdateRangeRules?.(rules);
      setRangeMessage(`Loaded ${rules.length} parameter range rules from ${file.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse range file.');
    }
  };

  const handleMappingChange = (colIdx: number, nextField: ClassicTargetField) => {
    const next = { ...mapping, [colIdx]: nextField };
    setMapping(next);
    if (csvMatrix && hasRequiredClassicColumns(next)) {
      setReport(parseMappedClassicCsv(csvMatrix, next, profile, handpieces));
    } else {
      setReport(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="LightWalker NE Classic Importer"
    >
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden my-auto">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              LightWalker NE Data Importer (.txt / CSV / JSON)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Load your Fotona memory `.txt` exports, mapped CSV spreadsheets, or parameter range files without touching other laser models.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close importer"
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Quick-Load Uploaded .txt Configurations */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800">
                Your Uploaded Fotona Memory `.txt` Configurations
              </span>
              <span className="text-[11px] text-slate-500">Parsed dynamically</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {UPLOADED_CLASSIC_TXT_PRESETS.map((src) => (
                <button
                  key={src.id}
                  type="button"
                  disabled={loadingPresetId !== null}
                  onClick={() => handleLoadBuiltInTxt(src.id, src.url, src.fileName)}
                  className="text-left p-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#2a63c8] hover:bg-sky-50/40 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {src.label}
                    </span>
                    <FileText className="w-3.5 h-3.5 text-[#2a63c8] shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                    {loadingPresetId === src.id ? 'Parsing file...' : src.description}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Local File Upload Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-white bg-[#2a63c8] hover:bg-[#1f4ba0] rounded-lg cursor-pointer transition-colors">
              <Upload className="w-4 h-4 shrink-0" />
              <span>Upload Custom .txt / .csv / .json</span>
              <input
                type="file"
                accept=".txt,.csv,.json,text/plain,text/csv,application/json"
                onChange={handleProcedureFile}
                className="hidden"
              />
            </label>

            <label className="flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg cursor-pointer transition-colors">
              <Upload className="w-4 h-4 shrink-0" />
              <span>Upload Min/Max Range File (CSV/JSON)</span>
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleRangeFile}
                className="hidden"
              />
            </label>
          </div>

          {rangeMessage && (
            <div className="px-3 py-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {rangeMessage}
            </div>
          )}

          {error && (
            <div className="px-3 py-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Interactive Column Mapping for CSV */}
          {csvMatrix && csvMatrix[0] && (
            <div className="rounded-lg border border-slate-200 p-3 space-y-2.5 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  CSV Column Mapping ({csvMatrix.length - 1} data rows)
                </span>
                {!hasRequiredClassicColumns(mapping) && (
                  <span className="text-[11px] font-medium text-amber-700">
                    Map at least Procedure Name
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                {csvMatrix[0].map((header, colIdx) => (
                  <div
                    key={`${header}-${colIdx}`}
                    className="flex items-center justify-between gap-2 p-2 rounded border border-slate-200 bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-800 truncate">
                        {header || `Column ${colIdx + 1}`}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        e.g. {previewRows[0]?.[colIdx] || '—'}
                      </div>
                    </div>
                    <select
                      value={mapping[colIdx] ?? 'ignore'}
                      onChange={(e) =>
                        handleMappingChange(colIdx, e.target.value as ClassicTargetField)
                      }
                      className="text-[11px] bg-white border border-slate-300 rounded px-2 py-1 max-w-[175px]"
                    >
                      {Object.entries(CLASSIC_FIELD_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Validation Report */}
          {report && (
            <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {fileName} · Validation Report
                    </div>
                    <div className="text-[11px] text-slate-600 font-mono-tabular">
                      {report.importedCount} imported · {report.skippedCount} skipped ·{' '}
                      {report.topCategoriesFound.length} categories
                      {report.subCategoriesFound.length > 0
                        ? ` · ${report.subCategoriesFound.length} sub-groups`
                        : ''}
                    </div>
                  </div>
                </div>
              </div>

              {report.topCategoriesFound.length > 0 && (
                <div className="text-[11px] text-slate-700">
                  <span className="font-semibold">Groups: </span>
                  {report.topCategoriesFound.join(' · ')}
                </div>
              )}

              {(report.warnings.length > 0 || report.reasons.length > 0) && (
                <div className="max-h-24 overflow-y-auto text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2 space-y-0.5">
                  {report.warnings.map((w, i) => (
                    <div key={`w-${i}`}>{w}</div>
                  ))}
                  {report.reasons.slice(0, 8).map((r, i) => (
                    <div key={`r-${i}`}>{r}</div>
                  ))}
                  {report.reasons.length > 8 && (
                    <div>+{report.reasons.length - 8} more skipped-row notices</div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onApplyImport(report.protocols, 'replace', fileName, report);
                    onClose();
                  }}
                  className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Replace LightWalker NE Catalog
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onApplyImport(report.protocols, 'merge', fileName, report);
                    onClose();
                  }}
                  className="px-3 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
                >
                  Merge Into Catalog
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
