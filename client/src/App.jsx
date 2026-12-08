import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import AdminLoginModal from './components/AdminLoginModal';
import Home from './pages/Home';
import JacketOrder from './pages/JacketOrder';
import GraduationOrder from './pages/GraduationOrder';
import AdminDashboard from './components/AdminDashboard';
import { api, clearAllDraftTokens } from './api';

export default function App() {
  const [publicData, setPublicData] = useState({
    siteTitle: 'نموذج تعبئة طلب',
    colors: [],
    fabrics: [],
    designCategories: [],
    customFields: [],
  });
  const [page, setPage] = useState('HOME');
  const [adminSession, setAdminSession] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const loadInit = useCallback(async () => {
    try {
      const data = await api.getPublicInit();
      setPublicData(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    loadInit();
    api.getMe().then(setAdminSession).catch(() => setAdminSession(null));
  }, [loadInit]);

  const handleReloadSite = () => {
    clearAllDraftTokens();
    window.location.href = '/';
  };

  const handleExitSite = async () => {
    await api.logout().catch(() => {});
    setAdminSession(null);
    setPage('EXITED');
  };

  if (page === 'EXITED') {
    return (
      <div className="min-h-screen bg-navy-900 text-white flex items-center justify-center p-4 text-center">
        <div className="max-w-md bg-navy-800 border border-navy-700 p-8 rounded-3xl space-y-4">
          <h2 className="text-2xl font-extrabold">تم تسجيل خروجك من الموقع</h2>
          <p className="text-blue-200 text-sm">شكراً لزيارتك University Store. تم إنهاء الجلسة بأمان.</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-white text-navy-900 font-bold px-6 py-2.5 rounded-xl hover:bg-blue-50 transition"
          >
            الدخول إلى الموقع من جديد
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        siteTitle={publicData.siteTitle}
        adminSession={adminSession}
        onNavigate={setPage}
        onReloadSite={handleReloadSite}
        onExitSite={handleExitSite}
        onOpenAdminLogin={() => setShowLoginModal(true)}
      />

      <main className="flex-1">
        {page === 'HOME' && <Home onSelectOrder={(type) => setPage(type)} />}
        {page === 'JACKET' && (
          <JacketOrder publicData={publicData} onBack={() => setPage('HOME')} />
        )}
        {page === 'GRADUATION' && (
          <GraduationOrder fields={publicData.customFields} onBack={() => setPage('HOME')} />
        )}
        {page === 'ADMIN' && adminSession && (
          <AdminDashboard
            adminSession={adminSession}
            onRefreshPublic={loadInit}
            onLogout={async () => {
              await api.logout();
              setAdminSession(null);
              setPage('HOME');
            }}
          />
        )}
      </main>

      {showLoginModal && (
        <AdminLoginModal
          onClose={() => setShowLoginModal(false)}
          onSuccess={(session) => {
            setAdminSession(session);
            setShowLoginModal(false);
            setPage('ADMIN');
          }}
        />
      )}
    </div>
  );
}