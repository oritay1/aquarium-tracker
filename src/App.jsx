import React, { useState, useEffect } from 'react';
import {
  Moon, Sun, Globe, Plus, Edit2, Trash2, Download,
  Activity, Droplets, LineChart as ChartIcon, Lightbulb, Fish, ClipboardList, LayoutDashboard
} from 'lucide-react';
import { TRANSLATIONS } from './config/i18n';
import { WATER_PARAMETERS } from './config/catalogs';
import { subscribeToProfiles, createProfile, updateProfile, deleteProfile } from './services/firebase';
import { calculateTankVolumes, daysSince, calculateLightingMetrics, estimateCO2 } from './utils/calculations';
import { exportProfileToExcel, exportProfileToJSON } from './utils/exportExcel';
import ProfileModal from './components/ProfileModal';
import DeleteProfileModal from './components/DeleteProfileModal';
import WaterTestsTab from './components/WaterTestsTab';
import ChartsTab from './components/ChartsTab';
import WaterChangesTab from './components/WaterChangesTab';
import LightingTab from './components/LightingTab';
import InhabitantsTab from './components/InhabitantsTab';
import LogbookTab from './components/LogbookTab';

export default function App() {
  // App-level preferences (separated from profile data)
  const [lang, setLang] = useState(() => localStorage.getItem('aq_lang') || 'he');
  const [dark, setDark] = useState(() => localStorage.getItem('aq_theme') === 'dark');
  const [activeProfileId, setActiveProfileId] = useState(() => localStorage.getItem('aq_profile') || '');

  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    localStorage.setItem('aq_lang', lang);
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('aq_theme', dark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  useEffect(() => {
    const unsub = subscribeToProfiles(
      (list) => {
        setProfiles(list);
        setLoading(false);
        setActiveProfileId((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (activeProfileId) localStorage.setItem('aq_profile', activeProfileId);
  }, [activeProfileId]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;

  const handleSaveProfile = async (data) => {
    if (editingProfile) {
      await updateProfile(editingProfile.id, data);
    } else {
      const newId = await createProfile(data);
      setActiveProfileId(newId);
    }
    setEditingProfile(null);
  };

  const handleUpdateActive = async (updates) => {
    if (!activeProfile) return;
    await updateProfile(activeProfile.id, updates);
  };

  const handleDeleteProfile = async (id) => {
    await deleteProfile(id);
  };

  const tabs = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'tests', label: t.waterTests, icon: Activity },
    { id: 'charts', label: t.charts, icon: ChartIcon },
    { id: 'waterChanges', label: t.waterChanges, icon: Droplets },
    { id: 'lighting', label: t.lighting, icon: Lightbulb },
    { id: 'inhabitants', label: t.inhabitants, icon: Fish },
    { id: 'logbook', label: t.logbook, icon: ClipboardList },
  ];

  const renderDashboard = () => {
    if (!activeProfile) return null;
    const vols = calculateTankVolumes(activeProfile.length, activeProfile.width, activeProfile.height, activeProfile.glassThickness);
    const ageDays = daysSince(activeProfile.setupDate);
    const lastWC = activeProfile.waterChanges?.[0];
    const wcDays = lastWC ? daysSince(lastWC.date) : null;
    const lightMetrics = calculateLightingMetrics(activeProfile);
    const latestTest = activeProfile.waterTests?.[0];
    const params = WATER_PARAMETERS.filter((p) => p.types.includes(activeProfile.type || 'freshwater'));
    const co2Est = latestTest ? estimateCO2(latestTest.ph, latestTest.kh) : null;

    return (
      <div className="space-y-6">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500">{t.actualVolume}</div>
            <div className="text-2xl font-bold text-teal-600 dark:text-teal-400">{activeProfile.actualVolume || vols.net} L</div>
            <div className="text-xs text-slate-500">{activeProfile.type === 'saltwater' ? t.saltwater : t.freshwater} • {activeProfile.techLevel === 'highTech' ? t.highTech : t.lowTech}</div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500">{t.tankAge}</div>
            <div className="text-2xl font-bold">{ageDays !== null ? `${ageDays} ${t.days}` : '—'}</div>
            <div className="text-xs text-slate-500">{activeProfile.setupDate || ''}</div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500">{t.lastWaterChange}</div>
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">
              {wcDays === null ? t.never : wcDays === 0 ? t.today : t.daysAgo.replace('{n}', wcDays)}
            </div>
            <div className="text-xs text-slate-500">{lastWC ? `${lastWC.percentage}% (${lastWC.date})` : ''}</div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-800 p-4 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500">{t.estimatedPar}</div>
            <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {lightMetrics.valid ? `${lightMetrics.ppfdSubstrate}` : 'N/A'}
            </div>
            <div className="text-xs text-slate-500">
              {lightMetrics.valid ? `DLI: ${lightMetrics.dli} • ${lightMetrics.level}` : '—'}
            </div>
          </div>
        </div>

        {/* Latest Water Parameters Status Cards */}
        <div className="rounded-2xl bg-white dark:bg-slate-800 p-5 border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base">{t.waterTests} {latestTest && <span className="text-xs font-normal text-slate-500">({latestTest.date})</span>}</h3>
            {co2Est !== null && <span className="text-xs px-2.5 py-1 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300">CO₂ ~{co2Est} mg/L</span>}
          </div>
          {latestTest ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {params.filter((p) => latestTest[p.key] !== undefined).map((p) => {
                const val = latestTest[p.key];
                let statusCls = 'border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800';
                if (val > p.warnMax || (p.key === 'ph' && val < p.min - 0.5)) {
                  statusCls = 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800';
                } else if (val > p.max || val < p.min) {
                  statusCls = 'border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800';
                }
                return (
                  <div key={p.key} className={`rounded-xl border p-3 ${statusCls}`}>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{p.label}</div>
                    <div className="text-xl font-bold mt-0.5">{val} <span className="text-xs font-normal">{p.unit}</span></div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{lang === 'he' ? 'טרם הוזנו בדיקות מים.' : 'No water tests recorded yet.'}</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold bg-gradient-to-r from-teal-600 to-sky-600 bg-clip-text text-transparent">
              {t.appTitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profiles.length > 0 && (
              <select
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-medium"
                value={activeProfileId}
                onChange={(e) => setActiveProfileId(e.target.value)}
              >
                {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            )}

            <button
              onClick={() => { setEditingProfile(null); setProfileModalOpen(true); }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
            >
              <Plus className="w-4 h-4" /> {t.newProfile}
            </button>

            {activeProfile && (
              <>
                <button
                  onClick={() => { setEditingProfile(activeProfile); setProfileModalOpen(true); }}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title={t.editProfile}
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <div className="relative">
                  <button
                    onClick={() => setExportMenuOpen((v) => !v)}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title={t.exportData}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  {exportMenuOpen && (
                    <div className="absolute end-0 mt-2 w-44 rounded-xl bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-40">
                      <button onClick={() => { exportProfileToExcel(activeProfile); setExportMenuOpen(false); }} className="w-full text-start px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700">
                        {t.exportExcel}
                      </button>
                      <button onClick={() => { exportProfileToJSON(activeProfile); setExportMenuOpen(false); }} className="w-full text-start px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700">
                        {t.exportJson}
                      </button>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setDeleteModalOpen(true)}
                  className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                  title={t.deleteProfile}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              onClick={() => setLang((l) => (l === 'he' ? 'en' : 'he'))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
            >
              <Globe className="w-3.5 h-3.5" /> {lang === 'he' ? 'EN' : 'עב'}
            </button>

            <button
              onClick={() => setDark((d) => !d)}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700"
            >
              {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {loading ? (
          <div className="text-center py-20 text-slate-500">{t.syncing}</div>
        ) : !activeProfile ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-slate-500">{t.noProfiles}</p>
            <button onClick={() => setProfileModalOpen(true)} className="px-5 py-2.5 rounded-xl bg-teal-600 text-white font-medium">
              + {t.newProfile}
            </button>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <nav className="flex gap-2 overflow-x-auto pb-3 mb-6">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition ${
                      active
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {tab.label}
                  </button>
                );
              })}
            </nav>

            {activeTab === 'dashboard' && renderDashboard()}
            {activeTab === 'tests' && <WaterTestsTab profile={activeProfile} onUpdate={handleUpdateActive} t={t} lang={lang} />}
            {activeTab === 'charts' && <ChartsTab profile={activeProfile} lang={lang} />}
            {activeTab === 'waterChanges' && <WaterChangesTab profile={activeProfile} onUpdate={handleUpdateActive} t={t} />}
            {activeTab === 'lighting' && <LightingTab profile={activeProfile} onUpdate={handleUpdateActive} t={t} lang={lang} />}
            {activeTab === 'inhabitants' && <InhabitantsTab profile={activeProfile} onUpdate={handleUpdateActive} t={t} lang={lang} />}
            {activeTab === 'logbook' && <LogbookTab profile={activeProfile} onUpdate={handleUpdateActive} t={t} lang={lang} />}
          </>
        )}
      </main>

      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => { setProfileModalOpen(false); setEditingProfile(null); }}
        onSave={handleSaveProfile}
        initialData={editingProfile}
        t={t}
      />

      <DeleteProfileModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        profile={activeProfile}
        onConfirm={handleDeleteProfile}
        t={t}
      />
    </div>
  );
}
