export type AdminTabId =
  | 'overview'
  | 'leads'
  | 'estimates'
  | 'evaluations'
  | 'parcels';

export interface AdminTabDefinition {
  id: AdminTabId;
  path: string;
  label: string;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export const ADMIN_TABS: AdminTabDefinition[] = [
  {
    id: 'overview',
    path: '/admin',
    label: 'Overview',
    shortLabel: 'Overview',
    title: 'Operations Overview',
    subtitle: 'Real-time KPIs, PostGIS telemetry, and Python ML engine health.',
  },
  {
    id: 'leads',
    path: '/admin/leads',
    label: 'Leads & Inquiries',
    shortLabel: 'Leads',
    title: 'Leads & Submissions',
    subtitle: 'Manage onboarding quizzes, partner inquiries, and newsletter subscribers.',
  },
  {
    id: 'estimates',
    path: '/admin/estimates',
    label: 'Project Estimates',
    shortLabel: 'Estimates',
    title: 'Pro-Forma Cost Estimates',
    subtitle: 'Inspect client configurator submissions and export spreadsheets.',
  },
  {
    id: 'evaluations',
    path: '/admin/evaluations',
    label: 'AI Evaluations',
    shortLabel: 'Evaluations',
    title: 'AI & GIS Land Evaluations',
    subtitle: 'Review Random Forest suitability audits and open shareable reports.',
  },
  {
    id: 'parcels',
    path: '/admin/parcels',
    label: 'Land Parcels GIS',
    shortLabel: 'Parcels',
    title: 'Curated Land Parcels (PostGIS)',
    subtitle: 'Create, edit, and synchronize catalog parcels with WGS84 Point & Polygon geometry.',
  },
];

export function resolveAdminTab(pathname: string): AdminTabId | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin') return 'overview';
  if (clean === '/admin/leads') return 'leads';
  if (clean === '/admin/estimates') return 'estimates';
  if (clean === '/admin/evaluations') return 'evaluations';
  if (clean === '/admin/parcels') return 'parcels';
  return null;
}

export interface AdminRegionOption {
  code: string;
  label: string;
  center: [number, number]; // [lng, lat]
  zoom: number;
}

export const ADMIN_REGION_OPTIONS: AdminRegionOption[] = [
  { code: 'VN-BAVI', label: 'Ba Vì (VN-BAVI)', center: [105.382, 21.078], zoom: 12.2 },
  { code: 'VN-SOCSON', label: 'Sóc Sơn (VN-SOCSON)', center: [105.818, 21.292], zoom: 12.2 },
  { code: 'VN-LUONGSON', label: 'Lương Sơn (VN-LUONGSON)', center: [105.518, 20.862], zoom: 12.2 },
  { code: 'VN-DALAT', label: 'Đà Lạt (VN-DALAT)', center: [108.458, 11.918], zoom: 11.8 },
  { code: 'VN-BAOLOC', label: 'Bảo Lộc (VN-BAOLOC)', center: [107.805, 11.552], zoom: 12.0 },
  { code: 'US-CATSKILLS', label: 'Catskills (US-CATSKILLS)', center: [-74.65, 41.92], zoom: 9.2 },
  { code: 'US-HUDSON', label: 'Hudson Valley (US-HUDSON)', center: [-73.92, 41.98], zoom: 9.5 },
];

export const STANDARD_PLAN_SLUGS: Array<{ slug: string; label: string }> = [
  { slug: 'adu', label: 'ADU' },
  { slug: 'small-bar', label: 'Small Bar' },
  { slug: 'medium-bar', label: 'Medium Bar' },
  { slug: 'big-bar', label: 'Big Bar' },
  { slug: 'small-l', label: 'Small L' },
  { slug: 'big-l', label: 'Big L' },
  { slug: 'dogtrot', label: 'Dogtrot' },
  { slug: 'village', label: 'Village' },
];

export const GRADE_BADGE_STYLES: Record<string, { label: string; className: string }> = {
  A_EXCELLENT: {
    label: 'Grade A',
    className: 'bg-[#D5E798] text-[#0C310A] border-[#57772E]/40',
  },
  B_GOOD: {
    label: 'Grade B',
    className: 'bg-[#EDF4D4] text-[#0C310A] border-[#57772E]/30',
  },
  C_MODERATE_PREP: {
    label: 'Grade C',
    className: 'bg-[#FEF3C7] text-[#92400E] border-[#D97706]/35',
  },
  D_HIGH_RISK: {
    label: 'Grade D',
    className: 'bg-[#FDE8E4] text-[#9B2C1B] border-[#B4432C]/35',
  },
};

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatUsd(val: unknown): string {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return '—';
  return `$${Math.round(num).toLocaleString('en-US')}`;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
