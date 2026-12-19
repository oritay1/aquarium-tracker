// Dashboard widget catalog. Layout = ordered array of widget ids, stored per user in
// Firestore userSettings/{uid}.dashboard. Chart widgets use the id `chart:<waterParamKey>`.
// size: 'small' = 1 column (of 4 on desktop / 2 on mobile), 'half' = 2 columns, 'wide' = full row.
export const DASHBOARD_WIDGETS = [
  { id: 'volume', size: 'small' },
  { id: 'tankAge', size: 'small' },
  { id: 'lastWaterChange', size: 'small' },
  { id: 'lastTest', size: 'small' },
  { id: 'par', size: 'small' },
  { id: 'dli', size: 'small' },
  { id: 'co2', size: 'small' },
  { id: 'nextTask', size: 'small' },
  { id: 'waterParams', size: 'wide' },
  { id: 'tasks', size: 'half' },
  { id: 'recentLogs', size: 'half' },
  { id: 'inhabitants', size: 'half' },
  { id: 'expenses', size: 'small' },
];

export const CHART_WIDGET_PREFIX = 'chart:';
export const CHART_WIDGET_SIZE = 'half';

export const DEFAULT_DASHBOARD = ['volume', 'tankAge', 'lastWaterChange', 'par', 'waterParams', 'tasks', 'recentLogs'];

export function widgetSize(id) {
  if (id.startsWith(CHART_WIDGET_PREFIX)) return CHART_WIDGET_SIZE;
  return DASHBOARD_WIDGETS.find((w) => w.id === id)?.size || 'small';
}

export function isKnownWidget(id, paramKeys) {
  if (id.startsWith(CHART_WIDGET_PREFIX)) return paramKeys.includes(id.slice(CHART_WIDGET_PREFIX.length));
  return DASHBOARD_WIDGETS.some((w) => w.id === id);
}
