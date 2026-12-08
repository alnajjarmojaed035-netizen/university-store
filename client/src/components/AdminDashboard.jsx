import React, { useState, useEffect, useCallback } from 'react';
import {
  Palette,
  Image as ImageIcon,
  Layers,
  Sliders,
  Laptop,
  KeyRound,
  ShoppingBag,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  LogOut,
  Plus,
  Check,
  X,
  Pencil,
} from 'lucide-react';
import Jacket3D from './Jacket3D';
import { api } from '../api';

const PLACEMENT_LABELS = {
  CHEST_LEFT: 'الصدر (يسار)',
  CHEST_RIGHT: 'الصدر (يمين)',
  BACK_TOP: 'أعلى الظهر',
  BACK_CENTER: 'وسط الظهر',
  SLEEVE_LEFT: 'الكم الأيسر',
  SLEEVE_RIGHT: 'الكم الأيمن',
};

function OrderJacketViewer({ jackets = [] }) {
  const [idx, setIdx] = useState(0);
  if (!jackets.length) return null;
  const j = jackets[idx] || jackets[0];
  const sleeveIsLeather = (j.sleeveFabric || '').includes('جلد');

  return (
    <div className="space-y-4">
      {jackets.length > 1 && (
        <div className="flex flex-wrap gap-1.5">
          {jackets.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                i === idx ? 'bg-navy-900 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              جاكيت {i + 1}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6">
          <Jacket3D
            chestColor={j.chestColor || '#FFFFFF'}
            backColor={j.backColor || '#FFFFFF'}
            sleevesColor={j.sleevesColor || '#FFFFFF'}
            trimColor={j.trimColor || '#FFFFFF'}
            sleeveIsLeather={sleeveIsLeather}
            designs={j.designs || []}
            heightClass="h-[320px]"
          />
        </div>

        <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5 text-sm">
          <div className="font-extrabold text-navy-900 border-b pb-2 flex items-center justify-between">
            <span>تفاصيل جاكيت رقم {idx + 1}</span>
            {j.calculatedPrice && <span className="text-navy-600">{j.calculatedPrice} د.أ</span>}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full border" style={{ background: j.chestColor }} />
              <span><strong>الصدر:</strong> {j.chestColor}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full border" style={{ background: j.backColor }} />
              <span><strong>الظهر:</strong> {j.backColor}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full border" style={{ background: j.sleevesColor }} />
              <span><strong>الأكمام:</strong> {j.sleevesColor}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 h-4 rounded-full border" style={{ background: j.trimColor }} />
              <span><strong>الياقة والأطراف:</strong> {j.trimColor}</span>
            </div>
          </div>

          <div className="text-xs text-slate-700">
            <strong>الأقمشة:</strong> الجسم ({j.bodyFabric || '—'}) • الأكمام ({j.sleeveFabric || '—'})
          </div>

          <div className="text-xs text-slate-700">
            <strong>المقاس:</strong> {j.sizeType === 'CUSTOM' ? 'تفصيل خاص' : j.sizeType}
          </div>

          {j.sizeType === 'CUSTOM' && j.customMeasurements && (
            <div className="bg-white border rounded-xl p-2.5 text-[11px] grid grid-cols-2 gap-1.5">
              <span>الكتف: {j.customMeasurements.shoulder || '—'}</span>
              <span>الظهر: {j.customMeasurements.backLength || '—'}</span>
              <span>الصدر: {j.customMeasurements.chest || '—'}</span>
              <span>الكم: {j.customMeasurements.sleeveLength || '—'}</span>
              <span>طول الخصر: {j.customMeasurements.waistLength || '—'}</span>
              <span>الورك: {j.customMeasurements.hip || '—'}</span>
            </div>
          )}

          <div className="text-xs">
            <strong>الرسومات ({(j.designs || []).length}):</strong>
            {!(j.designs || []).length ? (
              <span className="text-slate-500"> بدون رسومات</span>
            ) : (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {j.designs.map((d, di) => (
                  <span key={di} className="bg-white border border-blue-200 px-2 py-0.5 rounded-lg font-bold text-navy-900">
                    {d.categoryCode}-{d.number} ({PLACEMENT_LABELS[d.placement] || d.placement})
                  </span>
                ))}
              </div>
            )}
          </div>

          {(j.tailoringNotes || j.hasExtraTailoring) && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-xs">
              {j.hasExtraTailoring && <div className="font-bold text-amber-900">✓ تفصيل إضافي خاص (+5 د.أ)</div>}
              {j.tailoringNotes && <div><strong>الملاحظات:</strong> {j.tailoringNotes}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard({ adminSession, onRefreshPublic, onLogout }) {
  const { device, permissions } = adminSession;
  const isFirstAdmin = device.rank === 'FIRST_ADMIN';
  const isManager = isFirstAdmin || device.rank === 'SECOND_ADMIN';

  const [tab, setTab] = useState('ORDERS');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [orders, setOrders] = useState([]);
  const [colors, setColors] = useState([]);
  const [fabrics, setFabrics] = useState([]);
  const [categories, setCategories] = useState([]);
  const [fields, setFields] = useState([]);
  const [devicesData, setDevicesData] = useState({ maxDevices: 6, devices: [], pendingRequests: [] });
  const [allPerms, setAllPerms] = useState([]);

  const [newColor, setNewColor] = useState({ name: '', hexCode: '#0B1D3A', file: null });
  const [editingColorId, setEditingColorId] = useState(null);
  const [editColorData, setEditColorData] = useState({ name: '', hexCode: '#000000' });

  const [newFabric, setNewFabric] = useState({ name: '', description: '', partTarget: 'BOTH' });
  const [newCatCode, setNewCatCode] = useState('');
  const [designForm, setDesignForm] = useState({ categoryId: '', title: '', file: null });
  const [newField, setNewField] = useState({
    target: 'JACKET',
    label: '',
    fieldType: 'TEXT',
    optionsText: '',
    extraPrice: 0,
    isRequired: false,
  });
  const [siteTitleInput, setSiteTitleInput] = useState('نموذج تعبئة طلب');
  const [selectedDevice, setSelectedDevice] = useState(null);

  const [pwStep, setPwStep] = useState(1);
  const [currentPassword, setCurrentPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const notify = (text) => {
    setErr('');
    setMsg(text);
    onRefreshPublic();
  };

  const loadTabData = useCallback(async () => {
    setErr('');
    try {
      if (tab === 'ORDERS') {
        const res = await api.getAdminOrders();
        setOrders(res.orders);
      } else if (tab === 'COLORS') {
        const res = await api.getAdminColors();
        setColors(res.colors);
      } else if (tab === 'DESIGNS') {
        const res = await api.getAdminDesigns();
        setCategories(res.categories);
        if (res.categories.length && !designForm.categoryId) {
          setDesignForm((f) => ({ ...f, categoryId: res.categories[0].id }));
        }
      } else if (tab === 'FABRICS') {
        const res = await api.getAdminFabrics();
        setFabrics(res.fabrics);
      } else if (tab === 'FIELDS') {
        const res = await api.getAdminFields();
        setFields(res.fields);
      } else if (tab === 'DEVICES') {
        const res = await api.getAdminDevices();
        setDevicesData(res);
      } else if (tab === 'SETTINGS' && isFirstAdmin) {
        const res = await api.getPermissions();
        setAllPerms(res.permissions);
      }
    } catch (e) {
      setErr(e.message);
    }
  }, [tab, isFirstAdmin, designForm.categoryId]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const tabs = [
    { id: 'ORDERS', label: 'الطلبات الواردة', icon: ShoppingBag, show: isManager || permissions.canViewOrders },
    { id: 'COLORS', label: 'الألوان', icon: Palette, show: isManager || permissions.canManageColors },
    { id: 'DESIGNS', label: 'الرسومات (A/B/C)', icon: ImageIcon, show: isManager || permissions.canManageDesigns },
    { id: 'FABRICS', label: 'الأقمشة', icon: Layers, show: isManager || permissions.canManageFabrics },
    { id: 'FIELDS', label: 'خانات الطلبات', icon: Sliders, show: isManager || permissions.canEditFields },
    { id: 'DEVICES', label: 'الأجهزة والرتب (6)', icon: Laptop, show: isManager },
    { id: 'SETTINGS', label: 'الإعدادات وكلمة المرور', icon: KeyRound, show: isManager },
  ].filter((t) => t.show);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="bg-navy-900 text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-blue-200">لوحة تحكم المسؤول — University Store</div>
          <h2 className="text-xl font-extrabold">
            {device.deviceName} <span className="text-sm font-bold bg-blue-600 px-2.5 py-0.5 rounded-lg mr-2">{device.rankLabel}</span>
          </h2>
        </div>
        <button
          onClick={onLogout}
          className="bg-red-600 hover:bg-red-700 px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" /> تسجيل الخروج
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => { setMsg(''); setErr(''); setTab(t.id); }}
              className={`px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 border transition ${
                tab === t.id
                  ? 'bg-navy-900 text-white border-navy-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && <div className="bg-green-50 border border-green-200 text-green-800 p-3 rounded-xl text-sm font-bold">{msg}</div>}
      {err && <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-sm font-bold">{err}</div>}

      {/* 1. الطلبات الواردة مع المجسم ثلاثي الأبعاد */}
      {tab === 'ORDERS' && (
        <div className="space-y-6">
          {orders.length === 0 ? (
            <div className="navy-card p-8 text-center text-slate-500">لا توجد طلبات واردة حتى الآن.</div>
          ) : (
            orders.map((o) => (
              <div key={o.id} className="navy-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div>
                    <span className="font-extrabold text-lg text-navy-900">{o.orderNumber}</span>
                    <span className="mr-2 text-xs font-bold px-2.5 py-1 rounded-full bg-navy-900/10 text-navy-900">
                      {o.orderType === 'JACKET' ? 'طلب جاكيت' : 'طلب طقم تخرّج'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-navy-900">{o.totalPrice} دينار أردني</span>
                    <select
                      className="border rounded-lg px-2.5 py-1 text-sm font-bold"
                      value={o.status}
                      onChange={async (e) => {
                        await api.updateOrderStatus(o.id, e.target.value);
                        loadTabData();
                      }}
                    >
                      <option value="NEW">جديد</option>
                      <option value="IN_PROGRESS">قيد التنفيذ</option>
                      <option value="COMPLETED">مكتمل</option>
                      <option value="CANCELLED">ملغي</option>
                    </select>
                  </div>
                </div>

                <div className="text-sm text-slate-700 flex flex-wrap gap-4">
                  <span><strong>العميل:</strong> {o.customerName}</span>
                  <span><strong>الهاتف:</strong> {o.customerPhone}</span>
                  <span><strong>التاريخ:</strong> {new Date(o.createdAt).toLocaleString('ar-JO')}</span>
                </div>

                {o.orderType === 'JACKET' ? (
                  <OrderJacketViewer jackets={o.details?.jackets || []} />
                ) : (
                  <div className="bg-slate-50 border rounded-xl p-4 text-sm space-y-1.5">
                    <div><strong>العدد:</strong> {o.details?.quantity || 1}</div>
                    {o.details?.fields && Object.entries(o.details.fields).map(([k, v]) => (
                      <div key={k}><strong>{k}:</strong> {typeof v === 'boolean' ? (v ? 'نعم' : 'لا') : v}</div>
                    ))}
                    {o.details?.notes && <div><strong>الملاحظات:</strong> {o.details.notes}</div>}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 2. إدارة الألوان (إضافة بالكود أو اللوحة أو صورة + تعديل + حذف) */}
      {tab === 'COLORS' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const fd = new FormData();
              fd.append('name', newColor.name);
              fd.append('hexCode', newColor.hexCode);
              if (newColor.file) fd.append('image', newColor.file);
              await api.createColor(fd);
              setNewColor({ name: '', hexCode: '#0B1D3A', file: null });
              notify('تمت إضافة اللون بنجاح');
              loadTabData();
            }}
            className="lg:col-span-4 navy-card p-5 space-y-4"
          >
            <h3 className="font-extrabold text-navy-900">إضافة لون جديد</h3>
            <div>
              <label className="block text-xs font-bold mb-1">اسم اللون</label>
              <input className="navy-input" required placeholder="مثال: خمري غامق" value={newColor.name} onChange={(e) => setNewColor({ ...newColor, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">كود اللون أو اختياره من اللوحة</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  className="w-14 h-11 rounded-xl cursor-pointer border shrink-0"
                  value={/^#[0-9A-Fa-f]{6}$/.test(newColor.hexCode) ? newColor.hexCode : '#0B1D3A'}
                  onChange={(e) => setNewColor({ ...newColor, hexCode: e.target.value.toUpperCase() })}
                />
                <input
                  type="text"
                  dir="ltr"
                  className="navy-input font-mono text-sm"
                  placeholder="#0B1D3A"
                  value={newColor.hexCode}
                  onChange={(e) => setNewColor({ ...newColor, hexCode: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">صورة مرجعية من معرض الهاتف (اختياري)</label>
              <input type="file" accept="image/*" className="text-xs w-full" onChange={(e) => setNewColor({ ...newColor, file: e.target.files[0] })} />
            </div>
            <button type="submit" className="navy-btn w-full flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> إضافة لون
            </button>
          </form>

          <div className="lg:col-span-8 navy-card p-5 grid sm:grid-cols-2 gap-3">
            {colors.map((c) => (
              <div key={c.id} className="border rounded-xl p-3 space-y-2">
                {editingColorId === c.id ? (
                  <div className="space-y-2">
                    <input
                      className="navy-input text-sm"
                      value={editColorData.name}
                      onChange={(e) => setEditColorData({ ...editColorData, name: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        className="w-11 h-10 rounded-lg border"
                        value={/^#[0-9A-Fa-f]{6}$/.test(editColorData.hexCode) ? editColorData.hexCode : '#000000'}
                        onChange={(e) => setEditColorData({ ...editColorData, hexCode: e.target.value.toUpperCase() })}
                      />
                      <input
                        type="text"
                        dir="ltr"
                        className="navy-input font-mono text-xs"
                        value={editColorData.hexCode}
                        onChange={(e) => setEditColorData({ ...editColorData, hexCode: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          await api.updateColor(c.id, editColorData);
                          setEditingColorId(null);
                          notify('تم تعديل اللون');
                          loadTabData();
                        }}
                        className="px-3 py-1 bg-green-600 text-white rounded-lg text-xs font-bold"
                      >
                        حفظ
                      </button>
                      <button
                        onClick={() => setEditingColorId(null)}
                        className="px-3 py-1 bg-slate-200 rounded-lg text-xs font-bold"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {c.imageUrl ? (
                        <img src={c.imageUrl} alt={c.name} className="w-10 h-10 rounded-full object-cover border" />
                      ) : (
                        <span className="w-10 h-10 rounded-full border" style={{ background: c.hexCode }} />
                      )}
                      <div>
                        <div className="font-bold text-sm">{c.name}</div>
                        <div className="text-xs text-slate-500 font-mono" dir="ltr">{c.hexCode}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditingColorId(c.id);
                          setEditColorData({ name: c.name, hexCode: c.hexCode });
                        }}
                        className="p-1.5 text-navy-700 hover:bg-slate-100 rounded-lg"
                        title="تعديل"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={async () => {
                          await api.updateColor(c.id, { isAvailable: !c.isAvailable });
                          notify('تم تحديث حالة اللون');
                          loadTabData();
                        }}
                        className={`px-2 py-1 rounded-lg text-xs font-bold ${c.isAvailable ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}
                      >
                        {c.isAvailable ? 'متاح' : 'مخفي'}
                      </button>
                      <button
                        onClick={async () => {
                          await api.deleteColor(c.id);
                          notify('تم حذف اللون');
                          loadTabData();
                        }}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. إدارة خانات الرسومات والرسومات */}
      {tab === 'DESIGNS' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await api.createDesignCategory({ code: newCatCode });
                setNewCatCode('');
                notify('تم إنشاء خانة رسومات جديدة');
                loadTabData();
              }}
              className="navy-card p-5 space-y-3"
            >
              <h3 className="font-extrabold text-navy-900">إنشاء خانة جديدة (مثل B أو C)</h3>
              <div className="flex gap-2">
                <input
                  className="navy-input"
                  placeholder="رمز الخانة (مثال: B)"
                  value={newCatCode}
                  onChange={(e) => setNewCatCode(e.target.value)}
                  required
                />
                <button type="submit" className="navy-btn shrink-0">إضافة خانة</button>
              </div>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!designForm.file) return setErr('يرجى اختيار صورة الرسمة');
                const fd = new FormData();
                fd.append('categoryId', designForm.categoryId);
                fd.append('title', designForm.title);
                fd.append('image', designForm.file);
                await api.uploadDesign(fd);
                setDesignForm({ ...designForm, title: '', file: null });
                notify('تم رفع الرسمة بنجاح');
                loadTabData();
              }}
              className="navy-card p-5 space-y-3"
            >
              <h3 className="font-extrabold text-navy-900">إضافة رسمة جديدة (حد أقصى 100 لكل خانة)</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                <select
                  className="navy-input"
                  value={designForm.categoryId}
                  onChange={(e) => setDesignForm({ ...designForm, categoryId: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>خانة ({c.code}) — {c.items.length}/100</option>
                  ))}
                </select>
                <input
                  className="navy-input"
                  placeholder="عنوان اختياري"
                  value={designForm.title}
                  onChange={(e) => setDesignForm({ ...designForm, title: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <input type="file" accept="image/*" className="text-xs flex-1" onChange={(e) => setDesignForm({ ...designForm, file: e.target.files[0] })} />
                <button type="submit" className="navy-btn shrink-0">رفع الرسمة</button>
              </div>
            </form>
          </div>

          {categories.map((cat) => (
            <div key={cat.id} className="navy-card p-5 space-y-3">
              <div className="font-extrabold text-navy-900">
                الخانة ({cat.code}) — {cat.items.length} / {cat.maxItems} رسمة
              </div>
              {cat.items.length === 0 ? (
                <p className="text-sm text-slate-500">لا توجد رسومات في هذه الخانة حتى الآن.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-3">
                  {cat.items.map((item) => (
                    <div key={item.id} className="border rounded-xl p-2 text-center relative group">
                      <img src={item.imageUrl} alt="" className="w-16 h-16 object-contain mx-auto" />
                      <div className="text-xs font-extrabold mt-1">{cat.code}-{item.number}</div>
                      <button
                        onClick={async () => {
                          await api.deleteDesign(item.id);
                          notify('تم حذف الرسمة');
                          loadTabData();
                        }}
                        className="absolute top-1 left-1 bg-red-600 text-white p-1 rounded-lg opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. إدارة الأقمشة */}
      {tab === 'FABRICS' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.createFabric(newFabric);
              setNewFabric({ name: '', description: '', partTarget: 'BOTH' });
              notify('تمت إضافة القماش');
              loadTabData();
            }}
            className="lg:col-span-4 navy-card p-5 space-y-3"
          >
            <h3 className="font-extrabold text-navy-900">إضافة نوع قماش</h3>
            <input className="navy-input" placeholder="اسم القماش" required value={newFabric.name} onChange={(e) => setNewFabric({ ...newFabric, name: e.target.value })} />
            <select className="navy-input" value={newFabric.partTarget} onChange={(e) => setNewFabric({ ...newFabric, partTarget: e.target.value })}>
              <option value="BOTH">الجسم والأكمام</option>
              <option value="BODY">الجسم فقط</option>
              <option value="SLEEVE">الأكمام فقط</option>
            </select>
            <button type="submit" className="navy-btn w-full">حفظ القماش</button>
          </form>

          <div className="lg:col-span-8 navy-card p-5 space-y-2.5">
            {fabrics.map((f) => (
              <div key={f.id} className="border rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="font-bold">{f.name}</div>
                  <div className="text-xs text-slate-500">الاستخدام: {f.partTarget}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await api.updateFabric(f.id, { isAvailable: !f.isAvailable });
                      notify('تم التحديث');
                      loadTabData();
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${f.isAvailable ? 'bg-green-100 text-green-800' : 'bg-slate-200'}`}
                  >
                    {f.isAvailable ? 'متاح' : 'معطل'}
                  </button>
                  <button
                    onClick={async () => {
                      await api.deleteFabric(f.id);
                      notify('تم الحذف');
                      loadTabData();
                    }}
                    className="p-1.5 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. إدارة خانات الطلبات الديناميكية */}
      {tab === 'FIELDS' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.createField({
                target: newField.target,
                label: newField.label,
                fieldType: newField.fieldType,
                options: newField.fieldType === 'SELECT' ? newField.optionsText.split(',').map((s) => s.trim()).filter(Boolean) : null,
                extraPrice: Number(newField.extraPrice || 0),
                isRequired: newField.isRequired,
              });
              setNewField({ target: 'JACKET', label: '', fieldType: 'TEXT', optionsText: '', extraPrice: 0, isRequired: false });
              notify('تمت إضافة الخانة');
              loadTabData();
            }}
            className="lg:col-span-4 navy-card p-5 space-y-3"
          >
            <h3 className="font-extrabold text-navy-900">إضافة خانة طلب جديدة</h3>
            <select className="navy-input" value={newField.target} onChange={(e) => setNewField({ ...newField, target: e.target.value })}>
              <option value="JACKET">طلب جاكيت</option>
              <option value="GRADUATION">طلب طقم تخرّج</option>
            </select>
            <input className="navy-input" placeholder="عنوان الخانة" required value={newField.label} onChange={(e) => setNewField({ ...newField, label: e.target.value })} />
            <select className="navy-input" value={newField.fieldType} onChange={(e) => setNewField({ ...newField, fieldType: e.target.value })}>
              <option value="TEXT">نص</option>
              <option value="NUMBER">رقم</option>
              <option value="SELECT">قائمة خيارات</option>
              <option value="CHECKBOX">مربع اختيار (نعم/لا)</option>
            </select>
            {newField.fieldType === 'SELECT' && (
              <input className="navy-input" placeholder="الخيارات مفصولة بفاصلة ," value={newField.optionsText} onChange={(e) => setNewField({ ...newField, optionsText: e.target.value })} />
            )}
            <input type="number" className="navy-input" placeholder="رسوم إضافية (اختياري)" value={newField.extraPrice} onChange={(e) => setNewField({ ...newField, extraPrice: e.target.value })} />
            <button type="submit" className="navy-btn w-full">إضافة الخانة</button>
          </form>

          <div className="lg:col-span-8 navy-card p-5 space-y-2.5">
            {fields.map((f) => (
              <div key={f.id} className="border rounded-xl p-3 flex items-center justify-between">
                <div>
                  <div className="font-bold">{f.label} <span className="text-xs text-navy-600">({f.target === 'JACKET' ? 'جاكيت' : 'تخرّج'})</span></div>
                  <div className="text-xs text-slate-500">النوع: {f.fieldType} • رسوم: {f.extraPrice} د.أ</div>
                </div>
                <button
                  onClick={async () => {
                    await api.deleteField(f.id);
                    notify('تم حذف الخانة');
                    loadTabData();
                  }}
                  className="p-1.5 text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. إدارة الأجهزة الستة والرتب */}
      {tab === 'DEVICES' && (
        <div className="space-y-6">
          <div className="navy-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-navy-900">الأجهزة المصرح لها بالدخول</h3>
              <span className="px-3 py-1 rounded-full bg-navy-900 text-white text-xs font-extrabold">
                {devicesData.devices.length} / {devicesData.maxDevices} أجهزة
              </span>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {devicesData.devices.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDevice(d)}
                  className={`border rounded-2xl p-4 cursor-pointer transition hover:border-navy-600 ${
                    selectedDevice?.id === d.id ? 'border-navy-900 bg-navy-900/5 ring-2 ring-navy-900/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-extrabold text-navy-900">{d.deviceName}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${d.isOnline ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}>
                      {d.isOnline ? 'متصل' : 'غير متصل'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div><strong>النوع:</strong> {d.deviceType}</div>
                    <div><strong>الرتبة:</strong> {d.rankLabel}</div>
                  </div>
                </div>
              ))}
            </div>

            {selectedDevice && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="font-bold text-sm">
                  إجراءات الجهاز المختار: <span className="text-navy-900">{selectedDevice.deviceName} ({selectedDevice.rankLabel})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={async () => {
                      try {
                        await api.changeDeviceRank(selectedDevice.id, 'PROMOTE');
                        notify('تمت ترقية الرتبة');
                        setSelectedDevice(null);
                        loadTabData();
                      } catch (e) { setErr(e.message); }
                    }}
                    className="px-3 py-2 rounded-xl bg-green-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <ArrowUpCircle className="w-4 h-4" /> ترقية الرتبة
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await api.changeDeviceRank(selectedDevice.id, 'DEMOTE');
                        notify('تم خفض الرتبة');
                        setSelectedDevice(null);
                        loadTabData();
                      } catch (e) { setErr(e.message); }
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <ArrowDownCircle className="w-4 h-4" /> خفض الرتبة
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await api.removeDevice(selectedDevice.id);
                        notify('تم إخراج الجهاز من النظام');
                        setSelectedDevice(null);
                        loadTabData();
                      } catch (e) { setErr(e.message); }
                    }}
                    className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" /> إخراج الجهاز من النظام
                  </button>
                </div>
              </div>
            )}
          </div>

          {isFirstAdmin && devicesData.pendingRequests?.length > 0 && (
            <div className="navy-card p-5 space-y-3">
              <h3 className="font-extrabold text-navy-900">طلبات الدخول بانتظار الموافقة</h3>
              {devicesData.pendingRequests.map((req) => (
                <div key={req.id} className="border rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <strong>{req.deviceName}</strong> — {req.deviceType}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={async () => {
                        await api.decideLoginRequest(req.id, 'APPROVE', 'ASSISTANT_6');
                        notify('تمت الموافقة');
                        loadTabData();
                      }}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-4 h-4" /> موافقة
                    </button>
                    <button
                      onClick={async () => {
                        await api.decideLoginRequest(req.id, 'REJECT');
                        notify('تم رفض الطلب');
                        loadTabData();
                      }}
                      className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                    >
                      <X className="w-4 h-4" /> رفض
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. الإعدادات وتغيير كلمة مرور المدير الأول وصلاحيات المساعدين */}
      {tab === 'SETTINGS' && (
        <div className="space-y-6">
          <div className="navy-card p-5 space-y-3 max-w-xl">
            <h3 className="font-extrabold text-navy-900">إعدادات عنوان الموقع</h3>
            <div className="flex gap-2">
              <input className="navy-input" value={siteTitleInput} onChange={(e) => setSiteTitleInput(e.target.value)} />
              <button
                onClick={async () => {
                  await api.updateSettings({ siteTitle: siteTitleInput });
                  notify('تم حفظ عنوان الموقع');
                }}
                className="navy-btn shrink-0"
              >
                حفظ
              </button>
            </div>
          </div>

          {isFirstAdmin && (
            <>
              <div className="navy-card p-5 space-y-4 max-w-xl">
                <h3 className="font-extrabold text-navy-900">تغيير كلمة مرور المدير الأول (مع التحقق بالبريد)</h3>
                {pwStep === 1 ? (
                  <div className="space-y-3">
                    <input
                      type="password"
                      className="navy-input"
                      placeholder="كلمة المرور الحالية"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <button
                      onClick={async () => {
                        try {
                          const r = await api.requestPasswordOtp(currentPassword);
                          setMsg(r.message);
                          setPwStep(2);
                        } catch (e) { setErr(e.message); }
                      }}
                      className="navy-btn"
                    >
                      إرسال رمز التحقق إلى بريدي
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      className="navy-input"
                      placeholder="رمز التحقق (6 أرقام من الإيميل)"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                    />
                    <input
                      type="password"
                      className="navy-input"
                      placeholder="كلمة المرور الجديدة (8 خانات فأكثر)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      onClick={async () => {
                        try {
                          const r = await api.confirmPasswordChange(otp, newPassword);
                          setMsg(r.message);
                          setPwStep(1);
                          setCurrentPassword('');
                          setOtp('');
                          setNewPassword('');
                        } catch (e) { setErr(e.message); }
                      }}
                      className="navy-btn"
                    >
                      اعتماد كلمة المرور الجديدة
                    </button>
                  </div>
                )}
              </div>

              <div className="navy-card p-5 space-y-3 overflow-x-auto">
                <h3 className="font-extrabold text-navy-900">صلاحيات المساعدين (1 إلى 6)</h3>
                <table className="w-full text-xs sm:text-sm text-right">
                  <thead>
                    <tr className="border-b bg-slate-50">
                      <th className="p-2">الرتبة</th>
                      <th className="p-2">تعديل الخانات</th>
                      <th className="p-2">الألوان</th>
                      <th className="p-2">الرسومات</th>
                      <th className="p-2">الأقمشة</th>
                      <th className="p-2">عرض الطلبات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allPerms
                      .filter((p) => p.rank.startsWith('ASSISTANT'))
                      .map((p) => (
                        <tr key={p.rank} className="border-b">
                          <td className="p-2 font-bold">{p.rank}</td>
                          {['canEditFields', 'canManageColors', 'canManageDesigns', 'canManageFabrics', 'canViewOrders'].map((k) => (
                            <td key={k} className="p-2">
                              <input
                                type="checkbox"
                                checked={p[k]}
                                className="w-4 h-4 accent-navy-900"
                                onChange={async (e) => {
                                  await api.updatePermissions(p.rank, { [k]: e.target.checked });
                                  loadTabData();
                                }}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}