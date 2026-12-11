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
import { apiClient } from '../api/client';
import type {
  AdminParcelItem,
  CreateAdminParcelInput,
  PaginationMeta,
} from '../api/types';
import { AdminParcelMapPicker } from './AdminParcelMapPicker';
import { ADMIN_REGION_OPTIONS } from './types';

export interface AdminParcelsTabProps {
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

export const AdminParcelsTab: React.FC<AdminParcelsTabProps> = ({ onMutated }) => {
  const [regionCode, setRegionCode] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [includeCustom, setIncludeCustom] = useState(false);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminParcelItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 25,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add / Edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingParcel, setEditingParcel] = useState<AdminParcelItem | null>(null);
  const [form, setForm] = useState<ParcelFormState>(defaultFormState);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // In-app Delete confirmation modal (never window.confirm)
  const [deletingTarget, setDeletingTarget] = useState<AdminParcelItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAdminParcels({
        regionCode: regionCode || undefined,
        q: appliedQuery || undefined,
        includeCustom: includeCustom ? true : undefined,
        page,
        limit: 25,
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
  }, [regionCode, appliedQuery, includeCustom, page]);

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
        await apiClient.updateAdminParcel(editingParcel.id, payload);
        setNotice(`Updated parcel ${payload.parcelCode} and resynchronized PostGIS geometry.`);
      } else {
        await apiClient.createAdminParcel(payload);
        setNotice(`Created catalog parcel ${payload.parcelCode} with PostGIS Point & Polygon.`);
      }
      setEditorOpen(false);
      await loadParcels();
      onMutated?.();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to save land parcel.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiClient.deleteAdminParcel(deletingTarget.id);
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

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter parcels by region"
            value={regionCode}
            onChange={(e) => {
              setRegionCode(e.target.value);
              setPage(1);
            }}
            className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
          >
            <option value="">All Regions</option>
            {ADMIN_REGION_OPTIONS.map((r) => (
              <option key={r.code} value={r.code}>
                {r.label}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-[#664A42] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCustom}
              onChange={(e) => {
                setIncludeCustom(e.target.checked);
                setPage(1);
              }}
              className="rounded border-[#DFDCD0] accent-[#0C310A]"
            />
            Include custom ad-hoc pins
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-60">
              <Search className="h-3.5 w-3.5 text-[#664A42] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search code or title..."
                className="w-full rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] pl-8 pr-3.5 py-1.5 text-xs text-[#0C310A] placeholder:text-[#664A42]/60 focus:border-[#0C310A] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-3.5 py-1.5 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
            >
              Filter
            </button>
          </form>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#0C310A] px-4 py-1.5 text-xs font-medium text-[#FAF7ED] hover:bg-[#174814] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Land Parcel
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-[14px] border border-[#57772E]/35 bg-[#EDF4D4] px-4 py-3 text-xs text-[#0C310A] flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setNotice(null)}
            className="text-[#0C310A] hover:opacity-70"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[14px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-xs text-[#9B2C1B]"
        >
          {error}
        </div>
      )}

      {/* Parcels Table */}
      <div className="rounded-[17.5px] border border-[#DFDCD0] bg-[#FFFDF6] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="border-b border-[#DFDCD0] bg-[#FAF7ED] text-xs text-[#664A42]">
                <th className="px-4 py-3 font-medium">Parcel Code &amp; Title</th>
                <th className="px-4 py-3 font-medium">Region</th>
                <th className="px-4 py-3 font-medium">Area / Slope</th>
                <th className="px-4 py-3 font-medium">NDVI / Road</th>
                <th className="px-4 py-3 font-medium">PostGIS</th>
                <th className="px-4 py-3 font-medium">Evals</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDCD0]/70 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#664A42]">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-[#4A772F]" />
                    Loading PostGIS land parcels...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[#664A42]">
                    No land parcels match the current filter.
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF7ED]/60 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0C310A]">{p.parcelCode}</p>
                      <p className="text-[#664A42] truncate max-w-[230px]">{p.title}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-full border border-[#DFDCD0] bg-[#FAF7ED] px-2.5 py-0.5 text-xs font-medium text-[#0C310A]">
                        {p.regionCode}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#0C310A] font-medium">
                        {Math.round(p.areaM2).toLocaleString('en-US')} m²
                      </p>
                      <p className="text-[#664A42]">
                        {p.slopeDeg.toFixed(1)}° · {Math.round(p.elevationM)}m
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#0C310A]">NDVI {p.ndvi.toFixed(2)}</p>
                      <p className="text-[#664A42]">Road {Math.round(p.distRoadM)}m</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-[#0C310A]">
                        {p.latitude.toFixed(4)}, {p.longitude.toFixed(4)}
                      </p>
                      <p className="text-[#4A772F]">
                        {p.boundaryGeoJson ? 'Polygon 4326' : 'Point Only'}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-[#0C310A]">
                      {p.evaluationsCount}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`/tools/land-evaluator`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in Land Evaluator"
                          className="inline-flex items-center justify-center rounded-full border border-[#DFDCD0] bg-[#FAF7ED] p-1.5 text-[#0C310A] hover:bg-[#EDF4D4]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className="inline-flex items-center gap-1 rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-2.5 py-1 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingTarget(p);
                          }}
                          className="inline-flex items-center gap-1 rounded-[104px] border border-[#B4432C]/30 bg-[#FFFDF6] px-2.5 py-1 text-xs font-medium text-[#9B2C1B] hover:bg-[#FDE8E4]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[#DFDCD0] bg-[#FAF7ED] flex flex-wrap items-center justify-between gap-2 text-xs text-[#664A42]">
          <span>
            Showing <strong className="text-[#0C310A]">{meta.total}</strong> parcel(s) · Page{' '}
            {meta.page} of {meta.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1 text-xs font-medium text-[#0C310A] disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= meta.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-[104px] border border-[#DFDCD0] bg-[#FFFDF6] px-3 py-1 text-xs font-medium text-[#0C310A] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Parcel Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0C310A]/45">
          <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-[20px] border border-[#DFDCD0] bg-[#FFFDF6] overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-[#DFDCD0] flex items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl text-[#0C310A]">
                  {editingParcel
                    ? `Edit Parcel ${editingParcel.parcelCode}`
                    : 'Add Curated Land Parcel (PostGIS)'}
                </h3>
                <p className="text-xs text-[#664A42] mt-0.5">
                  Synchronizes WGS84 Point &amp; Polygon geometry atomically for Land Evaluator.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close editor"
                onClick={() => setEditorOpen(false)}
                className="p-2 rounded-full hover:bg-[#FAF7ED] text-[#0C310A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveParcel} className="flex-1 overflow-y-auto p-5 space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[#B4432C]/35 bg-[#FDE8E4] px-4 py-3 text-xs text-[#9B2C1B]"
                >
                  {formError}
                </div>
              )}

              <AdminParcelMapPicker
                latitude={Number(form.latitude)}
                longitude={Number(form.longitude)}
                areaM2={Number(form.areaM2)}
                regionCode={form.regionCode}
                onPickCoords={({ latitude, longitude }) => {
                  setForm((prev) => ({
                    ...prev,
                    latitude: latitude.toFixed(6),
                    longitude: longitude.toFixed(6),
                  }));
                }}
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label htmlFor="parcel-code" className="block font-medium text-[#0C310A] mb-1">
                    Parcel Code *
                  </label>
                  <input
                    id="parcel-code"
                    type="text"
                    required
                    value={form.parcelCode}
                    onChange={(e) => updateField('parcelCode', e.target.value)}
                    placeholder="TIE-LP-BAVI-99"
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-region" className="block font-medium text-[#0C310A] mb-1">
                    Region Code *
                  </label>
                  <select
                    id="parcel-region"
                    value={form.regionCode}
                    onChange={(e) => updateField('regionCode', e.target.value)}
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  >
                    {ADMIN_REGION_OPTIONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="parcel-area" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="parcel-title" className="block font-medium text-[#0C310A] mb-1">
                    Title *
                  </label>
                  <input
                    id="parcel-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="Đồi thông Yên Bài — Lô mở rộng 99"
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-address" className="block font-medium text-[#0C310A] mb-1">
                    Address / Locality
                  </label>
                  <input
                    id="parcel-address"
                    type="text"
                    value={form.addressText}
                    onChange={(e) => updateField('addressText', e.target.value)}
                    placeholder="Yên Bài, Ba Vì, Hà Nội"
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-lat" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-lng" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-elev" className="block font-medium text-[#0C310A] mb-1">
                    Elevation (m) *
                  </label>
                  <input
                    id="parcel-elev"
                    type="number"
                    required
                    step="1"
                    value={form.elevationM}
                    onChange={(e) => updateField('elevationM', e.target.value)}
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-slope" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-ndvi" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-mndwi" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-road" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-power" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="parcel-flood" className="block font-medium text-[#0C310A] mb-1">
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
                    className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] focus:border-[#0C310A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label
                  htmlFor="parcel-boundary"
                  className="block font-medium text-[#0C310A] mb-1"
                >
                  Optional Custom GeoJSON Polygon (leave blank to auto-generate from area &amp; center)
                </label>
                <textarea
                  id="parcel-boundary"
                  rows={2}
                  value={form.boundaryGeoJsonText}
                  onChange={(e) => updateField('boundaryGeoJsonText', e.target.value)}
                  placeholder='{"type":"Polygon","coordinates":[[[105.3688,21.084],...]]}'
                  className="w-full rounded-[10px] border border-[#DFDCD0] bg-[#FAF7ED] px-3 py-2 text-xs text-[#0C310A] placeholder:text-[#664A42]/60 focus:border-[#0C310A] focus:outline-none font-mono"
                />
              </div>

              <div className="pt-2 border-t border-[#DFDCD0] flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-5 py-2 text-xs font-medium text-[#0C310A] hover:bg-[#EDF4D4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-[104px] bg-[#0C310A] px-5 py-2 text-xs font-medium text-[#FAF7ED] hover:bg-[#174814] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingParcel ? 'Save Parcel Changes' : 'Create Parcel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deletingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0C310A]/45">
          <div className="w-full max-w-md rounded-[20px] border border-[#DFDCD0] bg-[#FFFDF6] p-6 shadow-xl">
            <div className="flex items-start gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-[#FDE8E4] border border-[#B4432C]/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-[#9B2C1B]" />
              </div>
              <div>
                <h3 className="font-serif text-xl text-[#0C310A]">
                  Delete Land Parcel
                </h3>
                <p className="text-xs text-[#664A42] mt-1">
                  Are you sure you want to permanently remove{' '}
                  <strong className="text-[#0C310A]">
                    {deletingTarget.parcelCode}
                  </strong>{' '}
                  ({deletingTarget.title})?
                </p>
              </div>
            </div>

            {deletingTarget.evaluationsCount > 0 && !deleteError && (
              <div className="mb-4 rounded-[12px] border border-[#D97706]/35 bg-[#FEF3C7] px-3.5 py-2.5 text-xs text-[#92400E]">
                This parcel currently has {deletingTarget.evaluationsCount} linked AI
                evaluation report(s). The backend protects referenced parcels with a{' '}
                <strong>409 Conflict</strong> guard.
              </div>
            )}

            {deleteError && (
              <div
                role="alert"
                className="mb-4 rounded-[12px] border border-[#B4432C]/35 bg-[#FDE8E4] px-3.5 py-2.5 text-xs text-[#9B2C1B]"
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
                className="rounded-[104px] border border-[#DFDCD0] bg-[#FAF7ED] px-4 py-2 text-xs font-medium text-[#0C310A]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-[104px] bg-[#9B2C1B] px-4 py-2 text-xs font-medium text-[#FAF7ED] hover:bg-[#7D2114] disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
