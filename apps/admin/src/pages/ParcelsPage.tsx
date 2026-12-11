import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { adminApi, getWebAppUrl } from '../api/client';
import {
  ADMIN_REGION_OPTIONS,
  AdminParcelItem,
  CreateAdminParcelInput,
  PaginationMeta,
} from '../api/types';
import { AdminPagination } from '../components/AdminPagination';
import { AdminParcelMapPicker } from '../components/AdminParcelMapPicker';

export interface ParcelsPageProps {
  onMutated?: () => void;
}

interface ParcelFormState {
  parcelCode: string;
  title: string;
  regionCode: string;
  addressText: string;
  areaM2: string;
  elevationM: string;
  slopeDeg: string;
  aspectDeg: string;
  ndvi: string;
  mndwi: string;
  distRoadM: string;
  distPowerM: string;
  distWaterM: string;
  floodRiskIndex: string;
  latitude: string;
  longitude: string;
  boundaryGeoJsonText: string;
}

function defaultFormState(): ParcelFormState {
  return {
    parcelCode: '',
    title: '',
    regionCode: 'VN-BAVI',
    addressText: '',
    areaM2: '1950',
    elevationM: '215',
    slopeDeg: '8.5',
    aspectDeg: '165',
    ndvi: '0.72',
    mndwi: '-0.24',
    distRoadM: '65',
    distPowerM: '80',
    distWaterM: '260',
    floodRiskIndex: '0.06',
    latitude: '21.084200',
    longitude: '105.369100',
    boundaryGeoJsonText: '',
  };
}

function parcelToFormState(p: AdminParcelItem): ParcelFormState {
  return {
    parcelCode: p.parcelCode,
    title: p.title,
    regionCode: p.regionCode,
    addressText: p.addressText || '',
    areaM2: String(p.areaM2),
    elevationM: String(p.elevationM),
    slopeDeg: String(p.slopeDeg),
    aspectDeg: String(p.aspectDeg ?? 165),
    ndvi: String(p.ndvi),
    mndwi: String(p.mndwi),
    distRoadM: String(p.distRoadM),
    distPowerM: String(p.distPowerM),
    distWaterM: String(p.distWaterM ?? 300),
    floodRiskIndex: String(p.floodRiskIndex),
    latitude: p.latitude.toFixed(6),
    longitude: p.longitude.toFixed(6),
    boundaryGeoJsonText: '',
  };
}

export const ParcelsPage: React.FC<ParcelsPageProps> = ({ onMutated }) => {
  const [regionCode, setRegionCode] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [includeCustom, setIncludeCustom] = useState(false);
  const [page, setPage] = useState(1);
  // Default limit = 8 so 24 catalog parcels cleanly display across 3 pages (Page 1 of 3)
  const [limit, setLimit] = useState(8);

  const [items, setItems] = useState<AdminParcelItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 8,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add / Edit Sticky Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingParcel, setEditingParcel] = useState<AdminParcelItem | null>(null);
  const [form, setForm] = useState<ParcelFormState>(defaultFormState);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // In-app Delete Confirmation Modal
  const [deletingTarget, setDeletingTarget] = useState<AdminParcelItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const webEvaluatorUrl = `${getWebAppUrl()}/tools/land-evaluator`;

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getParcels({
        regionCode: regionCode || undefined,
        q: appliedQuery || undefined,
        includeCustom: includeCustom ? true : undefined,
        page,
        limit,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load GIS land parcels.'
      );
    } finally {
      setLoading(false);
    }
  }, [regionCode, appliedQuery, includeCustom, page, limit]);

  useEffect(() => {
    void loadParcels();
  }, [loadParcels]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(searchInput.trim());
  };

  const openCreateModal = () => {
    setEditingParcel(null);
    setForm(defaultFormState());
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (parcel: AdminParcelItem) => {
    setEditingParcel(parcel);
    setForm(parcelToFormState(parcel));
    setFormError(null);
    setEditorOpen(true);
  };

  const updateField = (key: keyof ParcelFormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveParcel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    let parsedBoundary: Record<string, unknown> | undefined;
    if (form.boundaryGeoJsonText.trim()) {
      try {
        const parsed = JSON.parse(form.boundaryGeoJsonText.trim());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setFormError('Custom boundaryGeoJson must be a valid GeoJSON Polygon object.');
          return;
        }
        parsedBoundary = parsed as Record<string, unknown>;
      } catch {
        setFormError('Invalid JSON syntax in Custom boundaryGeoJson field.');
        return;
      }
    }

    const payload: CreateAdminParcelInput = {
      parcelCode: form.parcelCode.trim().toUpperCase(),
      title: form.title.trim(),
      regionCode: form.regionCode.trim().toUpperCase(),
      addressText: form.addressText.trim() || null,
      areaM2: Number(form.areaM2),
      elevationM: Number(form.elevationM),
      slopeDeg: Number(form.slopeDeg),
      aspectDeg: Number(form.aspectDeg),
      ndvi: Number(form.ndvi),
      mndwi: Number(form.mndwi),
      distRoadM: Number(form.distRoadM),
      distPowerM: Number(form.distPowerM),
      distWaterM: Number(form.distWaterM),
      floodRiskIndex: Number(form.floodRiskIndex),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      ...(parsedBoundary ? { boundaryGeoJson: parsedBoundary } : {}),
    };

    setSaving(true);
    try {
      if (editingParcel) {
        await adminApi.updateParcel(editingParcel.id, payload);
        setNotice(
          `Updated parcel ${payload.parcelCode} and resynchronized PostGIS geometry.`
        );
      } else {
        await adminApi.createParcel(payload);
        setNotice(
          `Created catalog parcel ${payload.parcelCode} with PostGIS Point & Polygon.`
        );
      }
      setEditorOpen(false);
      await loadParcels();
      onMutated?.();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save land parcel.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await adminApi.deleteParcel(deletingTarget.id);
      setNotice(`Deleted catalog parcel ${deletingTarget.parcelCode}.`);
      setDeletingTarget(null);
      await loadParcels();
      onMutated?.();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete land parcel.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3 py-2 text-[13.5px] text-[#182218] placeholder:text-[#5C655B]/60 focus:border-[#0C310A] focus:bg-white focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter parcels by region"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-3.5 py-2 text-xs font-medium text-[#182218] focus:border-[#0C310A] focus:bg-white focus:outline-none cursor-pointer"
          >
            <option value="">All Regions</option>
            {ADMIN_REGION_OPTIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#5C655B] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCustom}
              onChange={(e) => {
                setIncludeCustom(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-[#E5E0D5] accent-[#0C310A]"
            />
            <span>Include custom ad-hoc pins</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-64">
              <Search className="h-4 w-4 text-[#5C655B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search code or Vietnamese title..."
                className="w-full rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] pl-9 pr-3.5 py-2 text-xs text-[#182218] placeholder:text-[#5C655B]/70 focus:border-[#0C310A] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-3.5 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
            >
              Filter
            </button>
          </form>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0C310A] hover:bg-[#164513] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#CBE282]" />
            <span>Add Land Parcel</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#2F5D28]/30 bg-[#EEF6DA] px-4 py-3 text-xs font-medium text-[#0C310A] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
            className="text-[#0C310A] hover:opacity-70 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-4 py-3 text-xs font-medium text-[#9B2C1B]"
        >
          {error}
        </div>
      )}

      {/* Parcels Table */}
      <div className="rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-[#E5E0D5] bg-[#FAF8F1] text-xs uppercase tracking-wider font-semibold text-[#5C655B]">
                <th className="px-4 py-3">Parcel Code &amp; Name</th>
                <th className="px-4 py-3">Region</th>
                <th className="px-4 py-3">Area / Slope</th>
                <th className="px-4 py-3">NDVI / Road</th>
                <th className="px-4 py-3">PostGIS WGS84</th>
                <th className="px-4 py-3">Evals</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D5]/70 text-[13.5px]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#2F5D28]" />
                    Loading PostGIS land parcels...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-[#5C655B]">
                    No land parcels match the current filter.
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF8F1]/80 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-[#0C310A]">
                        {p.parcelCode}
                      </p>
                      <p className="text-[13.5px] font-medium text-[#182218] truncate max-w-[260px] mt-0.5">
                        {p.title}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-full border border-[#E5E0D5] bg-[#FAF8F1] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#182218]">
                        {p.regionCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-xs font-semibold tabular-nums text-[#182218]">
                        {Math.round(p.areaM2).toLocaleString('en-US')} m²
                      </p>
                      <p className="font-mono text-xs tabular-nums text-[#5C655B]">
                        {p.slopeDeg.toFixed(1)}° · {Math.round(p.elevationM)}m
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-xs tabular-nums text-[#182218]">
                        NDVI {p.ndvi.toFixed(2)}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-[#5C655B]">
                        Road {Math.round(p.distRoadM)}m
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono text-xs tabular-nums text-[#182218]">
                        {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
                      </p>
                      <p className="text-xs font-medium text-[#2F5D28]">
                        {p.boundaryGeoJson ? 'Polygon 4326' : 'Point Only'}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs font-semibold tabular-nums text-[#182218]">
                      {p.evaluationsCount}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={webEvaluatorUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in WebGIS Evaluator"
                          className="inline-flex items-center justify-center rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] p-1.5 text-[#182218] hover:bg-[#EEF6DA]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E0D5] bg-[#FAF8F1] hover:bg-[#EEF6DA] px-2.5 py-1.5 text-xs font-semibold text-[#182218] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#2F5D28]" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingTarget(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#B4432C]/25 bg-white hover:bg-[#FDE8E4] px-2.5 py-1.5 text-xs font-semibold text-[#9B2C1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          meta={meta}
          loading={loading}
          itemLabel="parcels"
          onPageChange={setPage}
          onPageSizeChange={(nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          }}
        />
      </div>

      {/* Add / Edit Land Parcel Modal — Fixed Header, Scrollable Body, Sticky Footer */}
      {editorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingParcel ? 'Edit Land Parcel' : 'Create Land Parcel'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            data-testid="parcel-editor-modal"
            className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-[#E5E0D5] bg-white shadow-2xl"
          >
            {/* Sticky Header */}
            <div
              data-testid="parcel-modal-header"
              className="shrink-0 px-6 py-4 border-b border-[#E5E0D5] bg-white flex items-center justify-between gap-3"
            >
              <div>
                <h2 className="text-base font-semibold text-[#182218]">
                  {editingParcel ? (
                    <>
                      Edit Parcel:{' '}
                      <span className="font-mono text-[#0C310A]">
                        {editingParcel.parcelCode}
                      </span>
                    </>
                  ) : (
                    'Create Land Parcel'
                  )}
                </h2>
                <p className="text-xs text-[#5C655B] mt-0.5">
                  Atomically updates PostGIS WGS84 Point &amp; Polygon geometry for WebGIS.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-lg hover:bg-[#FAF8F1] text-[#182218] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Independent Scrollable Form Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <form
                id="admin-parcel-form"
                onSubmit={handleSaveParcel}
                className="space-y-6"
              >
                {formError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-4 py-3 text-xs font-medium text-[#9B2C1B]"
                  >
                    {formError}
                  </div>
                )}

                {/* Group 1: Parcel Identity & Region */}
                <section className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2F5D28]">
                    1. Parcel Identity &amp; Region
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="parcel-code"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Parcel Code *
                      </label>
                      <input
                        id="parcel-code"
                        type="text"
                        required
                        value={form.parcelCode}
                        onChange={(e) => updateField('parcelCode', e.target.value)}
                        placeholder="TIE-LP-BAVI-99"
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-region"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Region Code *
                      </label>
                      <select
                        id="parcel-region"
                        value={form.regionCode}
                        onChange={(e) => updateField('regionCode', e.target.value)}
                        className={inputClass}
                      >
                        {ADMIN_REGION_OPTIONS.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-area"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Area (m²) *
                      </label>
                      <input
                        id="parcel-area"
                        type="number"
                        required
                        min={100}
                        max={500000}
                        step="1"
                        value={form.areaM2}
                        onChange={(e) => updateField('areaM2', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="parcel-title"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Parcel Title *
                      </label>
                      <input
                        id="parcel-title"
                        type="text"
                        required
                        value={form.title}
                        onChange={(e) => updateField('title', e.target.value)}
                        placeholder="Đồi thông Yên Bài — Lô mở rộng 99"
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-address"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Address / Locality
                      </label>
                      <input
                        id="parcel-address"
                        type="text"
                        value={form.addressText}
                        onChange={(e) => updateField('addressText', e.target.value)}
                        placeholder="Yên Bài, Ba Vì, Hà Nội"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </section>

                {/* Group 2: Map Coordinates Picker */}
                <section className="space-y-3 pt-4 border-t border-[#E5E0D5]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2F5D28]">
                    2. Map Coordinates Picker
                  </h3>
                  <AdminParcelMapPicker
                    latitude={Number(form.latitude)}
                    longitude={Number(form.longitude)}
                    areaM2={Number(form.areaM2)}
                    regionCode={form.regionCode}
                    onQuickRegion={(code) => updateField('regionCode', code)}
                    onPickCoords={({ latitude, longitude }) => {
                      setForm((prev) => ({
                        ...prev,
                        latitude: latitude.toFixed(6),
                        longitude: longitude.toFixed(6),
                      }));
                    }}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="parcel-lat"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Latitude (WGS84) *
                      </label>
                      <input
                        id="parcel-lat"
                        type="number"
                        required
                        step="0.000001"
                        min={-90}
                        max={90}
                        value={form.latitude}
                        onChange={(e) => updateField('latitude', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="parcel-lng"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Longitude (WGS84) *
                      </label>
                      <input
                        id="parcel-lng"
                        type="number"
                        required
                        step="0.000001"
                        min={-180}
                        max={180}
                        value={form.longitude}
                        onChange={(e) => updateField('longitude', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>
                </section>

                {/* Group 3: Terrain DEM & Remote Sensing */}
                <section className="space-y-3 pt-4 border-t border-[#E5E0D5]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2F5D28]">
                    3. Terrain DEM &amp; Remote Sensing
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    <div>
                      <label
                        htmlFor="parcel-elev"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Elevation (m) *
                      </label>
                      <input
                        id="parcel-elev"
                        type="number"
                        required
                        step="1"
                        value={form.elevationM}
                        onChange={(e) => updateField('elevationM', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-slope"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Slope (deg) *
                      </label>
                      <input
                        id="parcel-slope"
                        type="number"
                        required
                        step="0.1"
                        min={0}
                        max={65}
                        value={form.slopeDeg}
                        onChange={(e) => updateField('slopeDeg', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-aspect"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Aspect (deg)
                      </label>
                      <input
                        id="parcel-aspect"
                        type="number"
                        step="1"
                        min={0}
                        max={360}
                        value={form.aspectDeg}
                        onChange={(e) => updateField('aspectDeg', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-ndvi"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        NDVI (-1..1) *
                      </label>
                      <input
                        id="parcel-ndvi"
                        type="number"
                        required
                        step="0.01"
                        min={-1}
                        max={1}
                        value={form.ndvi}
                        onChange={(e) => updateField('ndvi', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-mndwi"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        MNDWI (-1..1) *
                      </label>
                      <input
                        id="parcel-mndwi"
                        type="number"
                        required
                        step="0.01"
                        min={-1}
                        max={1}
                        value={form.mndwi}
                        onChange={(e) => updateField('mndwi', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>
                </section>

                {/* Group 4: Infrastructure & Risk */}
                <section className="space-y-3 pt-4 border-t border-[#E5E0D5]">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#2F5D28]">
                    4. Infrastructure &amp; Risk
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div>
                      <label
                        htmlFor="parcel-road"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Dist. to Road (m) *
                      </label>
                      <input
                        id="parcel-road"
                        type="number"
                        required
                        min={0}
                        max={20000}
                        step="1"
                        value={form.distRoadM}
                        onChange={(e) => updateField('distRoadM', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-power"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Dist. to Power (m) *
                      </label>
                      <input
                        id="parcel-power"
                        type="number"
                        required
                        min={0}
                        max={20000}
                        step="1"
                        value={form.distPowerM}
                        onChange={(e) => updateField('distPowerM', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-water"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Dist. to Water (m)
                      </label>
                      <input
                        id="parcel-water"
                        type="number"
                        min={0}
                        max={50000}
                        step="1"
                        value={form.distWaterM}
                        onChange={(e) => updateField('distWaterM', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="parcel-flood"
                        className="block text-xs font-semibold text-[#182218] mb-1.5"
                      >
                        Flood Risk (0..1) *
                      </label>
                      <input
                        id="parcel-flood"
                        type="number"
                        required
                        min={0}
                        max={1}
                        step="0.01"
                        value={form.floodRiskIndex}
                        onChange={(e) => updateField('floodRiskIndex', e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="parcel-boundary"
                      className="block text-xs font-semibold text-[#182218] mb-1.5"
                    >
                      Optional Custom GeoJSON Polygon (leave blank to auto-generate from area &amp; center)
                    </label>
                    <textarea
                      id="parcel-boundary"
                      rows={2}
                      value={form.boundaryGeoJsonText}
                      onChange={(e) => updateField('boundaryGeoJsonText', e.target.value)}
                      placeholder='{"type":"Polygon","coordinates":[[[105.3688,21.084],...]]}'
                      className={`${inputClass} font-mono text-xs`}
                    />
                  </div>
                </section>
              </form>
            </div>

            {/* Sticky Footer — Always Visible Inside Viewport */}
            <div
              data-testid="parcel-modal-footer"
              className="shrink-0 border-t border-[#E5E0D5] bg-[#FAF8F1] px-6 py-4 flex items-center justify-end gap-3"
            >
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="rounded-xl border border-[#E5E0D5] bg-white hover:bg-[#F6F4EC] px-4 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="admin-parcel-form"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0C310A] hover:bg-[#164513] disabled:opacity-60 px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Parcel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deletingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E5E0D5] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3 mb-4">
              <div className="h-10 w-10 rounded-xl bg-[#FDE8E4] border border-[#B4432C]/25 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-[#9B2C1B]" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[#182218]">
                  Delete Land Parcel
                </h3>
                <p className="text-xs text-[#5C655B] mt-1 leading-relaxed">
                  Are you sure you want to permanently remove{' '}
                  <strong className="font-mono text-[#182218]">
                    {deletingTarget.parcelCode}
                  </strong>{' '}
                  ({deletingTarget.title})?
                </p>
              </div>
            </div>

            {deletingTarget.evaluationsCount > 0 && !deleteError && (
              <div className="mb-4 rounded-xl border border-[#D97706]/30 bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#92400E]">
                This parcel currently has {deletingTarget.evaluationsCount} linked AI
                evaluation report(s). The backend protects referenced parcels with a{' '}
                <strong>409 Conflict</strong> guard.
              </div>
            )}

            {deleteError && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-[#B4432C]/30 bg-[#FDE8E4] px-3.5 py-2.5 text-xs font-medium text-[#9B2C1B]"
              >
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => {
                  setDeletingTarget(null);
                  setDeleteError(null);
                }}
                className="rounded-xl border border-[#E5E0D5] bg-[#FAF8F1] px-4 py-2 text-xs font-semibold text-[#182218] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#9B2C1B] hover:bg-[#7D2114] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
