import React, { useState, useRef, useEffect } from 'react';
import { Settings, LogOut, RotateCcw, ShieldCheck, Home } from 'lucide-react';

export default function Navbar({
  siteTitle,
  adminSession,
  onNavigate,
  onReloadSite,
  onExitSite,
  onOpenAdminLogin,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="bg-navy-900 text-white shadow-md sticky top-0 z-40 border-b border-navy-700">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <div
          onClick={() => onNavigate('HOME')}
          className="flex items-center gap-3 cursor-pointer select-none"
        >
          <div className="bg-white rounded-xl p-1.5 h-12 w-12 flex items-center justify-center shadow">
            {!logoError ? (
              <img
                src="/logo.png"
                alt="University Store Logo"
                className="h-10 w-10 object-contain"
                onError={() => setLogoError(true)}
              />
            ) : (
              <span className="text-navy-900 font-extrabold text-lg">US</span>
            )}
          </div>
          <div>
            <div className="text-xs text-blue-200 font-semibold tracking-wide">University Store</div>
            <h1 className="text-lg sm:text-xl font-extrabold leading-tight">
              {siteTitle || 'نموذج تعبئة طلب'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('HOME')}
            className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 text-sm font-semibold transition"
          >
            <Home className="w-4 h-4" />
            الرئيسية
          </button>

          {adminSession && (
            <button
              onClick={() => onNavigate('ADMIN')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold transition"
            >
              <ShieldCheck className="w-4 h-4" />
              <span className="hidden sm:inline">لوحة التحكم</span>
            </button>
          )}

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 text-sm font-bold transition"
              aria-label="قائمة الإعدادات"
            >
              <Settings className="w-4 h-4" />
              <span>الإعدادات</span>
            </button>

            {menuOpen && (
              <div className="absolute left-0 mt-2 w-60 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    if (adminSession) onNavigate('ADMIN');
                    else onOpenAdminLogin();
                  }}
                  className="w-full px-4 py-3 text-right flex items-center gap-2.5 hover:bg-navy-900/5 font-bold text-navy-900 border-b border-slate-100"
                >
                  <ShieldCheck className="w-4 h-4 text-navy-600" />
                  {adminSession ? 'فتح لوحة تحكم المسؤول' : 'الدخول كمسؤول'}
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onReloadSite();
                  }}
                  className="w-full px-4 py-3 text-right flex items-center gap-2.5 hover:bg-slate-50 font-semibold text-slate-700 border-b border-slate-100"
                >
                  <RotateCcw className="w-4 h-4 text-blue-600" />
                  إعادة تحميل الموقع
                </button>

                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onExitSite();
                  }}
                  className="w-full px-4 py-3 text-right flex items-center gap-2.5 hover:bg-red-50 font-semibold text-red-600"
                >
                  <LogOut className="w-4 h-4" />
                  الخروج من الموقع
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}