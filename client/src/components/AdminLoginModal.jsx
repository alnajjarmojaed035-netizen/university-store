import React, { useState, useEffect } from 'react';
import { Lock, MailCheck, X, Loader2, ShieldAlert } from 'lucide-react';
import { api } from '../api';

export default function AdminLoginModal({ onClose, onSuccess }) {
  const [password, setPassword] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingInfo, setPendingInfo] = useState(null);

  useEffect(() => {
    if (!pendingInfo?.requestId) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.getLoginStatus(pendingInfo.requestId);
        if (res.status === 'APPROVED') {
          clearInterval(interval);
          onSuccess({ device: res.device, permissions: res.permissions });
        } else if (res.status === 'REJECTED') {
          clearInterval(interval);
          setPendingInfo(null);
          setError('تم رفض طلب الدخول من قبل المدير الأول.');
        } else if (res.status === 'EXPIRED') {
          clearInterval(interval);
          setPendingInfo(null);
          setError('انتهت صلاحية طلب الموافقة. يرجى المحاولة مجدداً.');
        }
      } catch (err) {
        clearInterval(interval);
        setPendingInfo(null);
        setError(err.message);
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [pendingInfo, onSuccess]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.requestLogin(password, deviceName);
      setPendingInfo(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-navy-950/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-navy-900/20 overflow-hidden">
        <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <Lock className="w-5 h-5" />
            <span>الدخول كمسؤول</span>
          </div>
          <button onClick={onClose} className="hover:bg-navy-800 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-sm flex items-start gap-2">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!pendingInfo ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  اسم الجهاز (للتعريف في قائمة الأجهزة)
                </label>
                <input
                  type="text"
                  className="navy-input"
                  placeholder="مثال: هاتف مجاهد / كمبيوتر المتجر"
                  value={deviceName}
                  onChange={(e) => setDeviceName(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  كلمة مرور الإدارة
                </label>
                <input
                  type="password"
                  className="navy-input"
                  placeholder="أدخل كلمة المرور"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <p className="text-xs text-slate-500 leading-relaxed">
                عند التحقق من كلمة المرور، سيتم إرسال إشعار موافقة إلى البريد الإلكتروني الخاص بالمدير الأول ولن يتم الدخول إلا بعد موافقته.
              </p>

              <button type="submit" disabled={loading} className="navy-btn w-full flex items-center justify-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>تحقق وإرسال طلب الموافقة</span>
              </button>
            </form>
          ) : (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 bg-blue-50 text-navy-600 rounded-full flex items-center justify-center mx-auto">
                <MailCheck className="w-8 h-8 animate-pulse" />
              </div>
              <h3 className="font-extrabold text-lg text-navy-900">بانتظار موافقة المدير الأول</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{pendingInfo.message}</p>
              <div className="flex items-center justify-center gap-2 text-xs text-navy-600 font-bold">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري التحقق التلقائي من الموافقة...</span>
              </div>
              <button
                onClick={() => setPendingInfo(null)}
                className="text-sm text-slate-500 hover:text-slate-800 underline"
              >
                إلغاء والعودة
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}