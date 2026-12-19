import React, { useState, useEffect } from 'react';
import {
  Moon, Sun, Globe, Plus, Edit2, Trash2, Download, X, HelpCircle,
  Activity, Droplets, LineChart as ChartIcon, Lightbulb, Fish, ClipboardList, LayoutDashboard, CalendarClock, Package
} from 'lucide-react';
import { TRANSLATIONS } from './config/i18n';
import { DEFAULT_DASHBOARD } from './config/dashboard';
import {
  subscribeToAuth, signOutUser, subscribeToProfiles, createProfile, updateProfile, deleteProfile,
  mutateProfileLists, subscribeToUserSettings, saveUserSettings, enablePushNotifications, PUSH_VAPID_KEY,
} from './services/firebase';
import { PUSH_TOKEN_STORAGE_KEY } from './utils/push';
import { countDueTasks } from './utils/schedule';
import { exportProfileToExcel, exportProfileToJSON } from './utils/exportExcel';
import SignInScreen from './components/SignInScreen';
import UserMenu from './components/UserMenu';
import Tutorial from './components/Tutorial';
import Tooltip from './components/Tooltip';
import Dashboard from './components/Dashboard';
import ScheduleTab from './components/ScheduleTab';
import ProfileModal from './components/ProfileModal';
import DeleteProfileModal from './components/DeleteProfileModal';
import WaterTestsTab from './components/WaterTestsTab';
import ChartsTab from './components/ChartsTab';
import WaterChangesTab from './components/WaterChangesTab';
import LightingTab from './components/LightingTab';
import InhabitantsTab from './components/InhabitantsTab';
import LogbookTab from './components/LogbookTab';
import ProductsTab from './components/ProductsTab';

// Keep in sync with the `tabs` array below.
const TAB_IDS = ['dashboard', 'tests', 'charts', 'waterChanges', 'lighting', 'inhabitants', 'products', 'schedule', 'logbook'];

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
  // ?tab=<id> opens a specific tab (used by notification clicks, e.g. ?tab=schedule).
  const [activeTab, setActiveTab] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('tab');
    return TAB_IDS.includes(requested) ? requested : 'dashboard';
  });
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [userSettings, setUserSettings] = useState({}); // userSettings/{uid} document
  const [settingsLoaded, setSettingsLoaded] = useState(false); // true only after a successful read
  const [tutorialOpen, setTutorialOpen] = useState(false); // opened manually via the "?" button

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
      setUserSettings({});
      setSettingsLoaded(false);
      setTutorialOpen(false);
      setLoadError('');
      setLoading(true);
    }
  }), []);

  const uid = user?.uid;

  // Phone notifications: refresh this device's FCM token once per session (tokens can rotate).
  useEffect(() => {
    if (!uid || !PUSH_VAPID_KEY || !localStorage.getItem(PUSH_TOKEN_STORAGE_KEY)) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    enablePushNotifications(uid)
      .then((tokenId) => localStorage.setItem(PUSH_TOKEN_STORAGE_KEY, tokenId))
      .catch((err) => console.warn('Push token refresh failed:', err));
  }, [uid]);

  // Subscribe to profiles only while signed in; Firestore rules reject unauthenticated reads.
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

  // Per-user settings (dashboard layout). On error the defaults are used.
  useEffect(() => {
    if (!uid) return undefined;
    return subscribeToUserSettings(
      uid,
      (data) => {
        setUserSettings(data);
        setSettingsLoaded(true);
      },
      () => setUserSettings({}) // settingsLoaded stays false, so the tutorial is not auto-shown on errors
    );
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

  // Transactionally modify history arrays of the active profile: `mutateLists({ field: mutator, ... })`.
  // Resolves to true on success; on failure shows an error toast and resolves to false
  // (callers keep the user's form input when false).
  const mutateLists = async (mutators) => {
    if (!activeId) return false;
    try {
      await mutateProfileLists(activeId, mutators);
      return true;
    } catch (err) {
      console.error(`Failed to update ${Object.keys(mutators).join(', ')}:`, err);
      setToast(t.saveError);
      return false;
    }
  };
  const mutateList = (field, mutator) => mutateLists({ [field]: mutator });

  const dashboardLayout = Array.isArray(userSettings.dashboard) ? userSettings.dashboard : DEFAULT_DASHBOARD;
  const handleLayoutChange = async (layout) => {
    setUserSettings((prev) => ({ ...prev, dashboard: layout })); // optimistic
    try {
      await saveUserSettings(uid, { dashboard: layout });
    } catch (err) {
      console.error('Failed to save dashboard layout:', err);
      setToast(t.saveError);
    }
  };

  // Onboarding: shown automatically once per user (until tutorialCompletedAt is saved), and on demand.
  const showTutorial = tutorialOpen || (settingsLoaded && !userSettings.tutorialCompletedAt && loadError !== 'denied');
  const closeTutorial = async () => {
    setTutorialOpen(false);
    if (userSettings.tutorialCompletedAt) return;
    const completedAt = new Date().toISOString();
    setUserSettings((prev) => ({ ...prev, tutorialCompletedAt: completedAt })); // optimistic
    try {
      await saveUserSettings(uid, { tutorialCompletedAt: completedAt });
    } catch (err) {
      console.error('Failed to save tutorial state:', err); // worst case: the tutorial shows again next visit
    }
  };

  const dueCount = countDueTasks(activeProfile?.maintenanceTasks);

  const tabs = [
    { id: 'dashboard', label: t.dashboard, icon: LayoutDashboard },
    { id: 'tests', label: t.waterTests, icon: Activity },
    { id: 'charts', label: t.charts, icon: ChartIcon },
    { id: 'waterChanges', label: t.waterChanges, icon: Droplets },
    { id: 'lighting', label: t.lighting, icon: Lightbulb },
    { id: 'inhabitants', label: t.inhabitants, icon: Fish },
    { id: 'products', label: t.products, icon: Package },
    { id: 'schedule', label: t.schedule, icon: CalendarClock, badge: dueCount },
    { id: 'logbook', label: t.logbook, icon: ClipboardList },
  ];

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
                <Tooltip label={t.tipEditProfile}>
                  <button
                    onClick={() => { setEditingProfile(activeProfile); setProfileModalOpen(true); }}
                    className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label={t.editProfile}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                </Tooltip>
                <div className="relative">
                  <Tooltip label={t.tipExport}>
                    <button
                      onClick={() => setExportMenuOpen((v) => !v)}
                      className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label={t.exportData}
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </Tooltip>
                  {exportMenuOpen && (
                    <div className="absolute end-0 mt-2 w-44 rounded-xl bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-40">
                      <button onClick={() => { setExportMenuOpen(false); exportProfileToExcel(activeProfile).catch(err => { console.error(err); setToast(t.exportError); }); }} className="w-full text-start px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700">
                        {t.exportExcel}
                      </button>
                      <button onClick={() => { exportProfileToJSON(activeProfile); setExportMenuOpen(false); }} className="w-full text-start px-3 py-2 text-xs hover:bg-slate-100 dark:hover:bg-slate-700">
                        {t.exportJson}
                      </button>
                    </div>
                  )}
                </div>
                <Tooltip label={t.tipDeleteProfile}>
                  <button
                    onClick={() => setDeleteModalOpen(true)}
                    className="p-1.5 rounded-lg border border-red-200 dark:border-red-900 text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                    aria-label={t.deleteProfile}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Tooltip>
              </>
            )}

            {user && (
              <Tooltip label={t.tipOpenTutorial}>
                <button
                  onClick={() => setTutorialOpen(true)}
                  className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label={t.openTutorial}
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </Tooltip>
            )}

            <Tooltip label={t.tipSwitchLang}>
              <button
                onClick={() => setLang((l) => (l === 'he' ? 'en' : 'he'))}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.switchLanguage}
              >
                <Globe className="w-3.5 h-3.5" /> {lang === 'he' ? 'EN' : 'עב'}
              </button>
            </Tooltip>

            <Tooltip label={dark ? t.tipLightMode : t.tipDarkMode}>
              <button
                onClick={() => setDark((d) => !d)}
                className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={dark ? t.tipLightMode : t.tipDarkMode}
              >
                {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
            </Tooltip>

            {user && <UserMenu user={user} t={t} onOpenTutorial={() => setTutorialOpen(true)} />}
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
                    {tab.badge > 0 && (
                      <Tooltip label={t.tasksDue}>
                        <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${active ? 'bg-white text-red-600' : 'bg-red-600 text-white'}`}>
                          {tab.badge}
                        </span>
                      </Tooltip>
                    )}
                  </button>
                );
              })}
            </nav>

            {activeTab === 'dashboard' && (
              <Dashboard
                key={activeId}
                profile={activeProfile}
                t={t}
                lang={lang}
                layout={dashboardLayout}
                onLayoutChange={handleLayoutChange}
                onMutateMany={mutateLists}
                onNavigate={setActiveTab}
              />
            )}
            {/* key={activeId} resets any half-filled/edit form state when switching profiles */}
            {activeTab === 'tests' && <WaterTestsTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'charts' && <ChartsTab key={activeId} profile={activeProfile} t={t} lang={lang} />}
            {activeTab === 'waterChanges' && <WaterChangesTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'lighting' && <LightingTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'inhabitants' && <InhabitantsTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'schedule' && <ScheduleTab key={activeId} profile={activeProfile} onMutate={mutateList} onMutateMany={mutateLists} t={t} lang={lang} userEmail={user.email} uid={user.uid} />}
            {activeTab === 'products' && <ProductsTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
            {activeTab === 'logbook' && <LogbookTab key={activeId} profile={activeProfile} onMutate={mutateList} t={t} lang={lang} />}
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
          lang={lang}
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

      {user && showTutorial && <Tutorial lang={lang} t={t} onClose={closeTutorial} onToggleLang={() => setLang((l) => (l === 'he' ? 'en' : 'he'))} />}

      {/* Error toast (fixed to the iframe viewport bottom) */}
      {toast && (
        <div role="alert" className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 sm:max-w-sm z-[60] flex items-start gap-3 rounded-xl bg-red-600 text-white shadow-lg p-3 text-sm">
          <span className="flex-1">{toast}</span>
          <Tooltip label={t.dismiss}>
            <button onClick={() => setToast('')} className="p-0.5 rounded hover:bg-red-700" aria-label={t.dismiss}>
              <X className="w-4 h-4" />
            </button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
