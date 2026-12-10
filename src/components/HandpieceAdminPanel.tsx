import React, { useMemo, useState } from 'react';
import { Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { EnergyDisplayMetric, HandpieceSpec, Wavelength } from '../types/laser';

interface HandpieceAdminPanelProps {
  handpieces: HandpieceSpec[];
  activeHandpieceId: string;
  onSaveHandpiece: (handpiece: HandpieceSpec, isNew: boolean) => void;
  onDeleteHandpiece: (id: string) => void;
  onResetHandpieces: () => void;
}

const HANDPIECE_TYPES: HandpieceSpec['type'][] = [
  'Non-contact',
  'Fiber-tip',
  'Scanner / Patterned',
  'Collimated / PBM',
];

interface HandpieceFormState {
  id: string;
  shortCode: string;
  name: string;
  wavelength: Wavelength;
  spotDiameterMm: number;
  type: HandpieceSpec['type'];
  defaultMetric: EnergyDisplayMetric;
  tipLengthOrNote: string;
}

function inferMetricFromHp(code: string, name: string): EnergyDisplayMetric {
  const combined = `${code} ${name}`.toUpperCase();
  if (/\bPS0[34]\b|\bR15\b|\bR16\b|\bR30/.test(combined)) return 'J/cm2';
  if (combined.includes('MARCCO') || /\bR24\b/.test(combined)) return 'W/cm2';
  if (/\bR21\b/.test(combined)) return 'W';
  return 'mJ';
}

function createBlankHandpieceForm(wavelength: Wavelength): HandpieceFormState {
  return {
    id: '',
    shortCode: '',
    name: '',
    wavelength,
    spotDiameterMm: wavelength === 'Er:YAG' ? 0.9 : 0.3,
    type: wavelength === 'Er:YAG' ? 'Non-contact' : 'Fiber-tip',
    defaultMetric: 'mJ',
    tipLengthOrNote: '',
  };
}

export const HandpieceAdminPanel: React.FC<HandpieceAdminPanelProps> = ({
  handpieces,
  activeHandpieceId,
  onSaveHandpiece,
  onDeleteHandpiece,
  onResetHandpieces,
}) => {
  const [filterWl, setFilterWl] = useState<'ALL' | Wavelength>('ALL');
  const [editingHp, setEditingHp] = useState<HandpieceSpec | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState<HandpieceFormState>(() =>
    createBlankHandpieceForm('Er:YAG')
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredHandpieces = useMemo(() => {
    if (filterWl === 'ALL') return handpieces;
    return handpieces.filter((hp) => hp.wavelength === filterWl);
  }, [handpieces, filterWl]);

  const openCreateForm = () => {
    setFormError(null);
    setConfirmDeleteId(null);
    setEditingHp(null);
    setForm(createBlankHandpieceForm(filterWl === 'Nd:YAG' ? 'Nd:YAG' : 'Er:YAG'));
    setIsCreating(true);
  };

  const openEditForm = (hp: HandpieceSpec) => {
    setFormError(null);
    setConfirmDeleteId(null);
    setEditingHp(hp);
    setIsCreating(false);
    setForm({
      id: hp.id,
      shortCode: hp.shortCode,
      name: hp.name,
      wavelength: hp.wavelength,
      spotDiameterMm: hp.spotDiameterMm,
      type: hp.type,
      defaultMetric: hp.defaultMetric ?? inferMetricFromHp(hp.shortCode, hp.name),
      tipLengthOrNote: hp.tipLengthOrNote,
    });
  };

  const closeForm = () => {
    setIsCreating(false);
    setEditingHp(null);
    setFormError(null);
  };

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = form.shortCode.trim();
    const trimmedName = form.name.trim();
    if (!trimmedCode) {
      setFormError('Short code is required (e.g., H02, R21).');
      return;
    }
    if (!trimmedName) {
      setFormError('Handpiece name is required.');
      return;
    }

    const safeSpotMm = Math.max(0.05, Number(form.spotDiameterMm) || 0.5);
    const isNew = isCreating || !editingHp;
    const baseSlug = trimmedCode.replace(/[^a-zA-Z0-9_-]+/g, '-');
    const idExists = handpieces.some((hp) => hp.id === baseSlug);
    const nextId = isNew
      ? !idExists && baseSlug
        ? baseSlug
        : `hp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`
      : editingHp.id;

    const handpiece: HandpieceSpec = {
      id: nextId,
      shortCode: trimmedCode,
      name: trimmedName,
      wavelength: form.wavelength,
      spotDiameterMm: Number(safeSpotMm.toFixed(2)),
      ...(editingHp?.availableSpotSizesMm
        ? { availableSpotSizesMm: editingHp.availableSpotSizesMm }
        : {}),
      type: form.type,
      defaultMetric: form.defaultMetric,
      tipLengthOrNote:
        form.tipLengthOrNote.trim() ||
        `${trimmedCode} (${safeSpotMm.toFixed(2)} mm ${form.type.toLowerCase()})`,
    };

    onSaveHandpiece(handpiece, isNew);
    closeForm();
  };

  if (isCreating || editingHp) {
    return (
      <form onSubmit={handleSaveSubmit} className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isCreating ? 'Add Handpiece' : 'Edit Handpiece'}
            </h2>
            <p className="text-xs text-slate-500">
              Define code, wavelength, spot size & optical type
            </p>
          </div>
          <button
            type="button"
            onClick={closeForm}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>

        {formError && (
          <div className="px-3 py-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
            {formError}
          </div>
        )}

        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Code *
              </label>
              <input
                type="text"
                required
                value={form.shortCode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, shortCode: e.target.value }))
                }
                placeholder="e.g., H02"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Display Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g., H02 Tipless (0.9 mm)"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Wavelength
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { wl: 'Er:YAG' as Wavelength, label: '2940 nm (Er:YAG)' },
                  { wl: 'Nd:YAG' as Wavelength, label: '1064 nm (Nd:YAG)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.wl}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, wavelength: opt.wl }))
                  }
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                    form.wavelength === opt.wl
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Optical / Delivery Type
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    type: e.target.value as HandpieceSpec['type'],
                  }))
                }
                className="w-full px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {HANDPIECE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Spot Diameter (mm)
              </label>
              <input
                type="number"
                min={0.05}
                max={60}
                step={0.05}
                value={form.spotDiameterMm}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    spotDiameterMm: Number(e.target.value),
                  }))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Screen Energy Unit
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'mJ', label: 'mJ (Pulse Energy)' },
                  { id: 'W', label: 'W (Fiber Avg Power)' },
                  { id: 'J/cm2', label: 'J/cm² (Fluence)' },
                  { id: 'W/cm2', label: 'W/cm² (PBM)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, defaultMetric: opt.id }))
                  }
                  className={`px-2 py-1.5 text-[11px] font-semibold rounded-md border transition-colors ${
                    form.defaultMetric === opt.id
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Tip / Clinical Note
            </label>
            <textarea
              rows={2}
              value={form.tipLengthOrNote}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  tipLengthOrNote: e.target.value,
                }))
              }
              placeholder="Optional description of spot size, fiber tip, or clinical application"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={closeForm}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isCreating ? 'Add Handpiece' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Handpieces Admin
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, or delete Er:YAG & Nd:YAG handpieces
          </p>
        </div>
        {confirmReset ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                onResetHandpieces();
                setConfirmReset(false);
              }}
              className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-2 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            title="Restore built-in LightWalker handpieces"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Wavelength Filter + Add Button */}
      <div className="flex items-center gap-2">
        <select
          aria-label="Filter handpieces by wavelength"
          value={filterWl}
          onChange={(e) => {
            setFilterWl(e.target.value as 'ALL' | Wavelength);
            setConfirmDeleteId(null);
          }}
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
        >
          <option value="ALL">All Wavelengths ({handpieces.length})</option>
          <option value="Er:YAG">
            2940 nm Er:YAG (
            {handpieces.filter((h) => h.wavelength === 'Er:YAG').length})
          </option>
          <option value="Nd:YAG">
            1064 nm Nd:YAG (
            {handpieces.filter((h) => h.wavelength === 'Nd:YAG').length})
          </option>
        </select>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Handpiece</span>
        </button>
      </div>

      {/* Handpiece List */}
      <div className="space-y-2 max-h-[440px] overflow-y-auto pr-0.5">
        {filteredHandpieces.length === 0 ? (
          <div className="py-8 px-4 text-center border border-dashed border-slate-300 rounded-lg bg-slate-50">
            <p className="text-xs text-slate-500 mb-2">
              No handpieces configured for this wavelength.
            </p>
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Handpiece</span>
            </button>
          </div>
        ) : (
          filteredHandpieces.map((hp) => {
            const isActive = activeHandpieceId === hp.id;
            const sameWlCount = handpieces.filter(
              (h) => h.wavelength === hp.wavelength
            ).length;
            const wlTag = hp.wavelength === 'Er:YAG' ? '2940 nm' : '1064 nm';

            return (
              <div
                key={hp.id}
                className={`rounded-lg border p-2.5 transition-colors ${
                  isActive
                    ? 'border-sky-300 bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-slate-900 text-white rounded">
                        {hp.shortCode}
                      </span>
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {hp.name}
                      </span>
                      {isActive && (
                        <span className="text-[10px] font-semibold text-sky-700 bg-sky-100 px-1.5 py-0.5 rounded shrink-0">
                          In Use
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {wlTag} · {hp.type} · Ø {hp.spotDiameterMm} mm ·{' '}
                      {(hp.defaultMetric ?? inferMetricFromHp(hp.shortCode, hp.name))
                        .replace('J/cm2', 'J/cm²')
                        .replace('W/cm2', 'W/cm²')}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {confirmDeleteId === hp.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteHandpiece(hp.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 text-[10px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-1 text-[10px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditForm(hp)}
                          title="Edit handpiece"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={sameWlCount <= 1}
                          onClick={() => setConfirmDeleteId(hp.id)}
                          title={
                            sameWlCount <= 1
                              ? `At least one ${hp.wavelength} handpiece is required`
                              : 'Delete handpiece'
                          }
                          className={`p-1.5 rounded ${
                            sameWlCount <= 1
                              ? 'text-slate-300 cursor-not-allowed'
                              : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
