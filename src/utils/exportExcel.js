import { calculateTankVolumes, calculateLightingMetrics, getTodayISO } from './calculations';
import { toPrice, hasPrice, productNetCost } from './products';

// SheetJS is ~400 kB, so it is loaded on demand (separate chunk) only when exporting.
export async function exportProfileToExcel(profile) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const vols = calculateTankVolumes(profile.length, profile.width, profile.height, profile.glassThickness);
  const lightMetrics = calculateLightingMetrics(profile);

  const overviewRows = [
    { Field: 'Profile Name', Value: profile.name || '' },
    { Field: 'Aquarium Type', Value: profile.type || '' },
    { Field: 'Tech Level', Value: profile.techLevel || '' },
    { Field: 'Setup Date', Value: profile.setupDate || '' },
    { Field: 'Dimensions (L x W x H cm)', Value: `${profile.length || 0} x ${profile.width || 0} x ${profile.height || 0}` },
    { Field: 'Glass Thickness (mm)', Value: profile.glassThickness || 0 },
    { Field: 'Gross Volume (L)', Value: vols.gross },
    { Field: 'Calculated Net Volume (L)', Value: vols.net },
    { Field: 'Actual Estimated Volume (L)', Value: profile.actualVolume || '' },
    { Field: 'Base Substrate', Value: profile.baseSubstrateCustom || profile.baseSubstrate || '' },
    { Field: 'Base Substrate Amount', Value: profile.baseSubstrateAmount || '' },
    { Field: 'Main Substrate', Value: profile.mainSubstrateCustom || profile.mainSubstrate || '' },
    { Field: 'Main Substrate Amount', Value: profile.mainSubstrateAmount || '' },
    { Field: 'Fertilized / Active Soil', Value: profile.isFertilized ? 'Yes' : 'No' },
    { Field: 'Filter', Value: profile.filterModel || '' },
    { Field: 'Water Source', Value: profile.waterSource || '' },
    { Field: 'Estimated Substrate PAR', Value: lightMetrics.valid ? `${lightMetrics.ppfdSubstrate} µmol/m²/s` : 'N/A' },
    { Field: 'Estimated DLI', Value: lightMetrics.valid ? `${lightMetrics.dli} mol/m²/day` : 'N/A' },
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewRows), 'Profile');

  const lightRows = (profile.lights || []).map((l) => ({
    Name: l.name,
    Active: l.active === false ? 'No' : 'Yes',
    Quantity: l.quantity || 1,
    Watts: l.watts || '',
    Lumens: l.lumens || '',
    DimmingPct: l.dimming ?? 100,
    Spectrum: l.spectrum || '',
    Kelvin: l.kelvin || '',
    HasUVA: l.hasUva ? 'Yes' : 'No',
    Mounting: l.mounting || '',
    HeightAboveWaterCm: l.heightAboveWater || '',
    IPRating: l.ipRating || '',
    Schedule: l.startTime && l.endTime ? `${l.startTime} - ${l.endTime}` : '',
    LifespanHours: l.lifespanHours || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lightRows.length ? lightRows : [{ Info: 'No lights' }]), 'Lighting');

  const testRows = (profile.waterTests || []).map((t) => ({
    Date: t.date,
    NH3: t.nh3 ?? '',
    NO2: t.no2 ?? '',
    NO3: t.no3 ?? '',
    pH: t.ph ?? '',
    GH: t.gh ?? '',
    KH: t.kh ?? '',
    Cl2: t.cl2 ?? '',
    CO2: t.co2 ?? '',
    Temp: t.temp ?? '',
    TDS: t.tds ?? '',
    PO4: t.po4 ?? '',
    Fe: t.fe ?? '',
    Salinity: t.salinity ?? '',
    Ca: t.ca ?? '',
    Mg: t.mg ?? '',
    Notes: t.notes || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(testRows.length ? testRows : [{ Info: 'No tests' }]), 'Water Tests');

  const wcRows = (profile.waterChanges || []).map((w) => ({
    Date: w.date,
    Percentage: w.percentage,
    Liters: w.liters || '',
    Notes: w.notes || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(wcRows.length ? wcRows : [{ Info: 'No water changes' }]), 'Water Changes');

  const plantRows = (profile.plants || []).map((p) => ({
    Name: p.name,
    Placement: p.placement || '',
    Notes: p.notes || '',
    HasPhoto: p.photoId ? 'Yes' : 'No',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(plantRows.length ? plantRows : [{ Info: 'No plants' }]), 'Plants');

  const liveRows = (profile.livestock || []).map((f) => ({
    Species: f.name,
    Category: f.category || '',
    Quantity: f.quantity || 1,
    Notes: f.notes || '',
    HasPhoto: f.photoId ? 'Yes' : 'No',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(liveRows.length ? liveRows : [{ Info: 'No livestock' }]), 'Livestock');

  const logRows = (profile.maintenanceLogs || []).map((m) => ({
    Date: m.date,
    Category: m.category || '',
    Notes: m.notes || '',
    Photo: m.photoId ? 'Yes' : '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(logRows.length ? logRows : [{ Info: 'No logs' }]), 'Maintenance Log');

  const taskRows = (profile.maintenanceTasks || []).map((x) => ({
    Task: x.title,
    Category: x.category || '',
    RepeatEveryDays: Number(x.intervalDays) || 'One-time',
    NextDue: x.dueDate || '',
    Time: x.time || '',
    PhoneNotification: x.notify === true ? 'Yes' : '',
    LastDone: x.lastDone || '',
    Notes: x.notes || '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(taskRows.length ? taskRows : [{ Info: 'No tasks' }]), 'Maintenance Schedule');

  const productRows = (profile.products || []).map((p) => ({
    Name: p.name || '',
    Category: p.category || '',
    Status: p.status || 'inUse',
    PricePaid: toPrice(p.price) ?? '',
    SalePrice: p.status === 'sold' ? toPrice(p.salePrice) ?? '' : '',
    NetCost: hasPrice(p) ? productNetCost(p) : '',
    Quantity: p.quantity ?? '',
    PurchaseDate: p.purchaseDate || '',
    Store: p.store || '',
    Brand: p.brand || '',
    Model: p.model || '',
    Link: p.link || '',
    Fields: (p.fields || []).map((f) => `${f.label}: ${f.value}`).join('; '),
    Notes: p.notes || '',
    Photo: p.photoId ? 'Yes' : '',
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(productRows.length ? productRows : [{ Info: 'No products' }]), 'Products');

  const safeName = (profile.name || 'aquarium').replace(/[^a-zA-Z0-9א-ת_-]/g, '_');
  XLSX.writeFile(wb, `${safeName}_export_${getTodayISO()}.xlsx`);
}

export function exportProfileToJSON(profile) {
  // Never export the deletion password hash.
  const { deletePasswordHash: _omit, ...safeProfile } = profile;
  const blob = new Blob([JSON.stringify(safeProfile, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (profile.name || 'aquarium').replace(/[^a-zA-Z0-9א-ת_-]/g, '_');
  a.href = url;
  a.download = `${safeName}_backup_${getTodayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
