/**
 * Maharashtra district and work-category taxonomy.
 *
 * Served to clients through GET /api/config, which is the only place clients
 * read it from. Categories come from docs/PRODUCT.md §4.2. Sub-trades are
 * limited to those named in docs/PRODUCT.md §3 — this is an initial baseline
 * to be confirmed; extend it here rather than inventing values in clients.
 */
export interface District { slug: string; name: string }
export interface SubTrade { slug: string; name: string }
export interface Category { slug: string; name: string; subTrades: SubTrade[] }

export const DISTRICTS: District[] = [
  ['ahilyanagar', 'Ahilyanagar'], ['akola', 'Akola'], ['amravati', 'Amravati'],
  ['beed', 'Beed'], ['bhandara', 'Bhandara'], ['buldhana', 'Buldhana'],
  ['chandrapur', 'Chandrapur'], ['chhatrapati-sambhajinagar', 'Chhatrapati Sambhajinagar'],
  ['dharashiv', 'Dharashiv'], ['dhule', 'Dhule'], ['gadchiroli', 'Gadchiroli'],
  ['gondia', 'Gondia'], ['hingoli', 'Hingoli'], ['jalgaon', 'Jalgaon'], ['jalna', 'Jalna'],
  ['kolhapur', 'Kolhapur'], ['latur', 'Latur'], ['mumbai-city', 'Mumbai City'],
  ['mumbai-suburban', 'Mumbai Suburban'], ['nagpur', 'Nagpur'], ['nanded', 'Nanded'],
  ['nandurbar', 'Nandurbar'], ['nashik', 'Nashik'], ['palghar', 'Palghar'],
  ['parbhani', 'Parbhani'], ['pune', 'Pune'], ['raigad', 'Raigad'], ['ratnagiri', 'Ratnagiri'],
  ['sangli', 'Sangli'], ['satara', 'Satara'], ['sindhudurg', 'Sindhudurg'],
  ['solapur', 'Solapur'], ['thane', 'Thane'], ['wardha', 'Wardha'], ['washim', 'Washim'],
  ['yavatmal', 'Yavatmal'],
].map(([slug, name]) => ({ slug: slug!, name: name! }));

export const CATEGORIES: Category[] = [
  { slug: 'civil', name: 'Civil & infrastructure', subTrades: [
    { slug: 'roads', name: 'Roads' },
    { slug: 'buildings', name: 'Buildings' },
    { slug: 'water', name: 'Water supply' },
  ] },
  { slug: 'transport', name: 'Transport', subTrades: [
    { slug: 'heavy-fleet', name: 'Heavy fleet' },
  ] },
  { slug: 'electrical', name: 'Electrical', subTrades: [
    { slug: 'power', name: 'Power' },
    { slug: 'solar', name: 'Solar' },
  ] },
  { slug: 'plumbing', name: 'Plumbing', subTrades: [] },
  { slug: 'facilities', name: 'Facilities', subTrades: [
    { slug: 'hvac', name: 'HVAC' },
    { slug: 'maintenance', name: 'Maintenance' },
  ] },
  { slug: 'agriculture', name: 'Agriculture', subTrades: [] },
  { slug: 'it', name: 'IT', subTrades: [
    { slug: 'it-surveillance', name: 'IT / surveillance' },
  ] },
  { slug: 'supply', name: 'Supply', subTrades: [
    { slug: 'goods-supply', name: 'Goods supply' },
  ] },
];

export const EXPERIENCE_BANDS = [
  { value: '<1', label: 'Less than 1 year' },
  { value: '1-3', label: '1–3 years' },
  { value: '3-5', label: '3–5 years' },
  { value: '5+', label: '5+ years' },
] as const;

export const PIPELINE_STAGES = [{ value: 'shortlisted', label: 'Shortlisted' }] as const;

export const QUICK_FILTERS = [
  { value: 'today', label: 'Opened Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: 'high', label: 'High Value (₹10 Cr+)' },
] as const;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'closing', label: 'Closing Soon' },
  { value: 'value', label: 'Highest Value' },
  { value: 'fit', label: 'Fit %' },
] as const;

/** ₹10 crore. */
export const HIGH_VALUE_THRESHOLD = 100_000_000;

export const PORTAL_LABELS: Record<string, string> = {
  railway: 'Railway / IREPS',
  gem: 'GeM',
  eproc: 'Maharashtra e-proc',
  'dev-fixture': 'Sample data',
};
