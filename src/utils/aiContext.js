// Builds the compact, plain-text snapshot of one aquarium that is sent to the AI assistant.
// Deterministic for the same data (helps prompt caching) and capped in size.
// English labels on purpose: the model reads them; it answers in the user's language.
import { WATER_PARAMETERS } from '../config/catalogs';
import {
  calculateTankVolumes, calculateLightingMetrics, daysSince, estimateCO2,
  getParamRange, getParamStatus, getTodayISO,
} from './calculations';
import { sortTasksByDue, taskStatus } from './schedule';
import { sortByDateDesc } from './lists';

const MAX_TESTS = 10;
const MAX_WATER_CHANGES = 8;
const MAX_LOGS = 12;
const MAX_NOTE = 200;

const clip = (s, n = MAX_NOTE) => {
  const str = String(s ?? '').replace(/\s+/g, ' ').trim();
  return str.length > n ? `${str.slice(0, n)}…` : str;
};
const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
const line = (label, value) => (value === null || value === undefined || value === '' ? null : `${label}: ${value}`);

function rangeText(r) {
  const target = `${r.min ?? '–'}–${r.max ?? '–'}`;
  const warn = r.warnMin !== undefined || r.warnMax !== undefined ? `; danger beyond ${r.warnMin ?? '–'}/${r.warnMax ?? '–'}` : '';
  return `target ${target}${warn}`;
}

export function buildAquariumContext(profile) {
  if (!profile) return '';
  const type = profile.type || 'freshwater';
  const out = [];
  const today = getTodayISO();

  // --- Tank
  const vols = calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness);
  const age = daysSince(profile.setupDate);
  const substrate = [profile.baseSubstrate === 'Custom / Other' ? profile.baseSubstrateCustom : profile.baseSubstrate,
    profile.mainSubstrate === 'Custom / Other' ? profile.mainSubstrateCustom : profile.mainSubstrate].filter(Boolean).join(' + ');
  out.push(`TODAY: ${today}`, '', '## Tank');
  out.push(...[
    line('Name', clip(profile.name, 80)),
    line('Type', `${type}, ${profile.techLevel === 'highTech' ? 'high-tech (CO2 injection likely)' : 'low-tech'}`),
    line('Set up', profile.setupDate ? `${profile.setupDate} (${age} days ago)` : null),
    line('Dimensions (cm, L×W×H)', [profile.length, profile.width, profile.height].every(num) ? `${num(profile.length)}×${num(profile.width)}×${num(profile.height)}` : null),
    line('Volume (L)', vols.net ? `net ${vols.net}${num(profile.actualVolume) ? `, actual water ~${num(profile.actualVolume)}` : ''}` : null),
    line('Substrate', clip(substrate, 120)),
    line('Fertilized', profile.isFertilized === undefined ? null : profile.isFertilized ? 'yes' : 'no'),
    line('Filter', clip(profile.filterModel, 80)),
    line('Water source', clip(profile.waterSource, 80)),
  ].filter(Boolean));

  // --- Water parameters
  const params = WATER_PARAMETERS.filter((p) => !p.types || p.types.includes(type));
  const tests = sortByDateDesc(profile.waterTests || []);
  out.push('', '## Water parameters (latest measured value of each)');
  let anyParam = false;
  for (const p of params) {
    const latest = tests.find((tst) => num(tst[p.key]) !== null);
    const r = getParamRange(p, type);
    if (!latest) continue;
    anyParam = true;
    const v = num(latest[p.key]);
    const status = getParamStatus(p, v, type);
    out.push(`- ${p.nameEn} (${p.key}): ${v}${p.unit ? ` ${p.unit}` : ''} on ${latest.date} → ${String(status).toUpperCase()} (${rangeText(r)})`);
  }
  if (!anyParam) out.push('- no water tests recorded');
  const latestTest = tests[0];
  const co2 = latestTest ? estimateCO2(latestTest.ph, latestTest.kh) : null;
  if (co2 !== null) out.push(`- Estimated CO2 from pH/KH of ${latestTest.date}: ~${co2} mg/L (rough; inaccurate if buffers/fertilizers affect KH)`);

  if (tests.length) {
    out.push('', `## Recent water tests (newest first, up to ${MAX_TESTS})`);
    for (const tst of tests.slice(0, MAX_TESTS)) {
      const vals = params.filter((p) => num(tst[p.key]) !== null).map((p) => `${p.key}=${num(tst[p.key])}`).join(', ');
      out.push(`- ${tst.date}: ${vals || '(no values)'}${tst.notes ? ` — "${clip(tst.notes)}"` : ''}`);
    }
  }

  // --- Water changes
  const wcs = sortByDateDesc(profile.waterChanges || []);
  out.push('', '## Water changes');
  if (!wcs.length) out.push('- none recorded');
  for (const wc of wcs.slice(0, MAX_WATER_CHANGES)) {
    out.push(`- ${wc.date}: ${num(wc.percentage) ?? '?'}%${num(wc.liters) ? ` (${num(wc.liters)} L)` : ''}${wc.notes ? ` — "${clip(wc.notes)}"` : ''}`);
  }
  if (wcs.length >= 2) {
    const recent = wcs.slice(0, MAX_WATER_CHANGES);
    const span = daysSince(recent[recent.length - 1].date) - daysSince(recent[0].date);
    if (span > 0) out.push(`- average interval: ~${Math.round(span / (recent.length - 1))} days`);
  }

  // --- Lighting
  const lights = profile.lights || [];
  out.push('', '## Lighting');
  if (!lights.length) out.push('- no lights recorded');
  for (const l of lights) {
    out.push(`- ${clip(l.name, 60) || 'light'}${num(l.quantity) > 1 ? ` ×${num(l.quantity)}` : ''}: ${l.active === false ? 'OFF (inactive)' : 'on'}, ${num(l.watts) ?? '?'} W, ${num(l.lumens) ?? '?'} lm, spectrum ${l.spectrum || '?'}${num(l.kelvin) ? `, ${num(l.kelvin)}K` : ''}${l.hasUva ? ', UVA' : ''}, dimming ${num(l.dimming) ?? 100}%, ${l.startTime || '?'}–${l.endTime || '?'}${num(l.heightAboveWater) ? `, ${num(l.heightAboveWater)} cm above water` : ''}`);
  }
  const m = calculateLightingMetrics(profile);
  if (m.valid) {
    out.push(`- Calculated (estimate): ${m.totalWatts} W, ${m.lumensPerLiter} lm/L, PPFD surface ~${m.ppfdSurface}, PPFD substrate ~${m.ppfdSubstrate} µmol/m²/s, DLI ~${m.dli} mol/m²/day, photoperiod ~${m.avgHours} h, level ${m.level}`);
  }

  // --- Inhabitants
  const plants = profile.plants || [];
  const live = profile.livestock || [];
  out.push('', '## Plants');
  if (!plants.length) out.push('- none recorded');
  for (const p of plants) out.push(`- ${clip(p.name, 80)} (${p.placement || '?'})${p.notes ? ` — "${clip(p.notes)}"` : ''}`);
  out.push('', '## Livestock');
  if (!live.length) out.push('- none recorded');
  for (const a of live) out.push(`- ${num(a.quantity) ?? 1}× ${clip(a.name, 80)} (${a.category || '?'})${a.notes ? ` — "${clip(a.notes)}"` : ''}`);

  // --- Schedule
  const tasks = sortTasksByDue(profile.maintenanceTasks || []);
  out.push('', '## Maintenance schedule');
  if (!tasks.length) out.push('- no tasks');
  for (const tk of tasks) {
    const s = taskStatus(tk);
    const when = s.kind === 'overdue' ? `OVERDUE by ${s.days} d` : s.kind === 'today' ? 'due today' : `due ${tk.dueDate}`;
    out.push(`- ${clip(tk.title, 80)} [${tk.category}] ${num(tk.intervalDays) ? `every ${num(tk.intervalDays)} d` : 'one-time'}, ${when}${tk.lastDone ? `, last done ${tk.lastDone}` : ''}`);
  }

  // --- Log
  const logs = sortByDateDesc(profile.maintenanceLogs || []);
  out.push('', `## Maintenance log (newest first, up to ${MAX_LOGS})`);
  if (!logs.length) out.push('- empty');
  for (const lg of logs.slice(0, MAX_LOGS)) out.push(`- ${lg.date} [${lg.category}] ${clip(lg.notes)}`);

  return out.join('\n');
}
