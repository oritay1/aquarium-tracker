import React, { useState, useEffect } from 'react';
import {
  Moon, Sun, Globe, Plus, Edit2, Trash2, Download, X, LogOut,
  Activity, Droplets, LineChart as ChartIcon, Lightbulb, Fish, ClipboardList, LayoutDashboard
} from 'lucide-react';
import { TRANSLATIONS } from './config/i18n';
import { WATER_PARAMETERS } from './config/catalogs';
import { subscribeToAuth, signOutUser, subscribeToProfiles, createProfile, updateProfile, deleteProfile, mutateProfileList } from './services/firebase';
import { calculateTankVolumes, daysSince, calculateLightingMetrics, estimateCO2, getParamStatus } from './utils/calculations';
import { exportProfileToExcel, exportProfileToJSON } from './utils/exportExcel';
import SignInScreen from './components/SignInScreen';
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

  const [user, setUser] = useState(undefined); // undefined = checking session, null = signed out
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(''); // '' | 'error' | 'denied'
  const [toast, setToast] = useState('');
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

  useEffect(() => subscribeToAuth((u) => {
    setUser(u);
    if (!u) {
      // Signed out: drop any previously loaded private data from memory.
      setProfiles([]);
      setLoadError('');
      setLoading(true);
    }
  }), []);

  // Subscribe to profiles only while signed in; Firestore rules reject unauthenticated reads.
  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return undefined;
    const unsub = subscribeToProfiles(
      (list) => {
        setProfiles(list);
        setLoading(false);
        setLoadError('');
        setActiveProfileId((prev) => {
          if (prev && list.some((p) => p.id === prev)) return prev;
          return list[0]?.id || '';
        });
      },
      (err) => {
        setLoading(false);
        setLoadError(err?.code === 'permission-denied' ? 'denied' : 'error');
      }
    );
    return () => unsub();
  }, [uid]);

  useEffect(() => {
    if (activeProfileId) localStorage.setItem('aq_profile', activeProfileId);
  }, [activeProfileId]);

  // Auto-dismiss the error toast
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;
  const activeId = activeProfile?.id;

  // Errors propagate to ProfileModal, which shows them and stays open.
  const handleSaveProfile = async (data) => {
    if (editingProfile) {
      await updateProfile(editingProfile.id, data);
    } else {
      const newId = await createProfile(data);
      setActiveProfileId(newId);
    }
  };

  // Transactionally modify one history array of the active profile.
  // Resolves to true on success; on failure shows an error toast and resolves to false
  // (callers keep the user's form input when false).
  const mutateList = async (field, mutator) => {
    if (!activeId) return false;
    try {
      await mutateProfileList(activeId, field, mutator);
      return true;
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
      setToast(t.saveError);
      return false;
    }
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
    const tankType = activeProfile.type || 'freshwater';
    const params = WATER_PARAMETERS.filter((p) => p.types.includes(tankType));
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
              {lightMetrics.valid ? `${lightMetrics.ppfdSubstrate}` : t.notAvailable}
            </div>
            <div className="text-xs text-slate-500">
              {lightMetrics.valid ? `DLI: ${lightMetrics.dli} • ${t.lightLevels[lightMetrics.level] || lightMetrics.level}` : '—'}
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
                const status = getParamStatus(p, val, tankType);
                const statusCls = {
                  ok: 'border-emerald-300 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-800',
                  warn: 'border-amber-300 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-800',
                  danger: 'border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800',
                }[status] || 'border-slate-200 dark:border-slate-700';
                return (
                  <div key={p.key} className={`rounded-xl border p-3 ${statusCls}`}>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{p.label}</div>
                    <div className="text-xl font-bold mt-0.5">{val} <span className="text-xs font-normal">{p.unit}</span></div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">{t.noWaterTests}</p>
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

            {user && !loadError && (
            <button
              onClick={() => { setEditingProfile(null); setProfileModalOpen(true); }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
            >
              <Plus className="w-4 h-4" /> {t.newProfile}
            </button>
            )}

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

            {user && (
              <button
                onClick={() => signOutUser()}
                className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                title={`${t.signOut} (${user.email || ''})`}
                aria-label={t.signOut}
              >
                <LogOut className="w-4 h-4 rtl:-scale-x-100" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {user === undefined ? (
          <div className="text-center py-20 text-slate-500">{t.checkingSession}</div>
        ) : user === null ? (
          <SignInScreen t={t} />
        ) : loadError === 'denied' ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-red-600 dark:text-red-400">{t.accessDenied}</p>
            <p className="text-sm text-slate-500">{t.signedInAs} <span dir="ltr">{user.email}</span></p>
            <button onClick={() => signOutUser()} className="px-5 py-2.5 rounded-xl bg-teal-600 text-white font-medium">
              {t.switchAccount}
            </button>
          </div>
        ) : loading ? (
          <div className="text-center py-20 text-slate-500">{t.syncing}</div>
        ) : loadError && profiles.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <p className="text-red-600 dark:text-red-400">{t.loadError}</p>
            <button onClick={() => window.location.reload()} className="px-5 py-2.5 rounded-xl bg-teal-600 text-white font-medium">
              {t.reload}
            </button>
          </div>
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
            {/* key={activeId} resets any half-filled/edit form state when switching profiles */}
            {activeTab === 'tests' && <WaterTestsTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'charts' && <ChartsTab key={activeId} profile={activeProfile} t={t} lang={lang} />}
            {activeTab === 'waterChanges' && <WaterChangesTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} />}
            {activeTab === 'lighting' && <LightingTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'inhabitants' && <InhabitantsTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} />}
            {activeTab === 'logbook' && <LogbookTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} />}
          </>
        )}
      </main>

      {/* Modals mount only while open, so their form state always starts fresh */}
      {profileModalOpen && (
        <ProfileModal
          onClose={() => { setProfileModalOpen(false); setEditingProfile(null); }}
          onSave={handleSaveProfile}
          initialData={editingProfile}
          t={t}
        />
      )}

      {deleteModalOpen && activeProfile && (
        <DeleteProfileModal
          onClose={() => setDeleteModalOpen(false)}
          profile={activeProfile}
          onConfirm={deleteProfile}
          t={t}
        />
      )}

      {/* Error toast (fixed to the iframe viewport bottom) */}
      {toast && (
        <div role="alert" className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 sm:max-w-sm z-[60] flex items-start gap-3 rounded-xl bg-red-600 text-white shadow-lg p-3 text-sm">
          <span className="flex-1">{toast}</span>
          <button onClick={() => setToast('')} className="p-0.5 rounded hover:bg-red-700" title={t.dismiss} aria-label={t.dismiss}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
