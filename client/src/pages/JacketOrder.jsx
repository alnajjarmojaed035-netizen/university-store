import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  Trash2,
  RefreshCw,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Save,
  X,
} from 'lucide-react';
import Jacket3D from '../components/Jacket3D';
import { api, getDraftToken } from '../api';

const EMPTY_JACKET = () => ({
  chestColor: '#FFFFFF',
  backColor: '#FFFFFF',
  sleevesColor: '#FFFFFF',
  trimColor: '#FFFFFF',
  bodyFabric: 'جوخ فاخر',
  sleeveFabric: 'جلد صناعي فاخر',
  designs: [],
  sizeType: 'M',
  customMeasurements: {
    shoulder: '',
    backLength: '',
    chest: '',
    sleeveLength: '',
    waistLength: '',
    hip: '',
  },
  tailoringNotes: '',
  hasExtraTailoring: false,
  customValues: {},
});

const PLACEMENTS = [
  { value: 'CHEST_LEFT', label: 'الصدر (يسار)' },
  { value: 'CHEST_RIGHT', label: 'الصدر (يمين)' },
  { value: 'BACK_TOP', label: 'أعلى الظهر' },
  { value: 'BACK_CENTER', label: 'وسط الظهر' },
  { value: 'SLEEVE_LEFT', label: 'الكم الأيسر' },
  { value: 'SLEEVE_RIGHT', label: 'الكم الأيمن' },
];

const PART_TABS = [
  { key: 'chestColor', label: 'الصدر' },
  { key: 'backColor', label: 'الظهر' },
  { key: 'sleevesColor', label: 'الأكمام' },
  { key: 'trimColor', label: 'الياقة والأطراف' },
];

export default function JacketOrder({ publicData, onBack }) {
  const { colors = [], fabrics = [], designCategories = [], customFields = [] } = publicData;
  const jacketFields = customFields.filter((f) => f.target === 'JACKET');
  const draftToken = getDraftToken('JACKET');

  const [jackets, setJackets] = useState([EMPTY_JACKET()]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeColorPart, setActiveColorPart] = useState('chestColor');
  const [openCategoryId, setOpenCategoryId] = useState(null);
  const [replaceTargetIdx, setReplaceTargetIdx] = useState(null);
  const [previewModal, setPreviewModal] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const local = localStorage.getItem('us_jacket_draft_local');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed.jackets) && parsed.jackets.length > 0) {
          setJackets(parsed.jackets);
          setCustomerName(parsed.customerName || '');
          setCustomerPhone(parsed.customerPhone || '');
          return;
        }
      } catch {}
    }
    api
      .getDraft(draftToken)
      .then((res) => {
        if (res.exists && res.data?.jackets?.length) {
          setJackets(res.data.jackets);
          setCustomerName(res.data.customerName || '');
          setCustomerPhone(res.data.customerPhone || '');
        }
      })
      .catch(() => {});
  }, [draftToken]);

  useEffect(() => {
    if (submittedOrder) return;
    const data = { jackets, customerName, customerPhone };
    localStorage.setItem('us_jacket_draft_local', JSON.stringify(data));
    const timer = setTimeout(() => {
      api.saveDraft(draftToken, 'JACKET', data).catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [jackets, customerName, customerPhone, draftToken, submittedOrder]);

  useEffect(() => {
    if (!openCategoryId && designCategories.length > 0) {
      setOpenCategoryId(designCategories[0].id);
    }
  }, [designCategories, openCategoryId]);

  const currentJacket = jackets[activeIdx] || jackets[0];

  const updateCurrentJacket = (updater) => {
    setJackets((prev) =>
      prev.map((j, idx) =>
        idx === activeIdx ? (typeof updater === 'function' ? updater(j) : { ...j, ...updater }) : j
      )
    );
  };

  const handleCountChange = (val) => {
    const count = Math.max(1, Math.min(30, Number(val) || 1));
    setJackets((prev) => {
      if (count === prev.length) return prev;
      if (count < prev.length) return prev.slice(0, count);
      const extra = Array.from({ length: count - prev.length }, () => EMPTY_JACKET());
      return [...prev, ...extra];
    });
    if (activeIdx >= count) setActiveIdx(count - 1);
  };

  const calcJacketPrice = (j) => {
    const designCount = j.designs?.length || 0;
    const base = 45;
    const extraDesigns = designCount > 5 ? (designCount - 5) * 3 : 0;
    const customSizeFee = j.sizeType === 'CUSTOM' ? 5 : 0;
    const extraTailorFee = j.hasExtraTailoring ? 5 : 0;
    let dynamicFee = 0;
    jacketFields.forEach((f) => {
      if (f.extraPrice > 0 && j.customValues?.[f.fieldKey]) dynamicFee += f.extraPrice;
    });
    return base + extraDesigns + customSizeFee + extraTailorFee + dynamicFee;
  };

  const totalOrderPrice = useMemo(
    () => jackets.reduce((sum, j) => sum + calcJacketPrice(j), 0),
    [jackets, jacketFields]
  );

  const getColorLabel = (hex) => {
    if (!hex || hex === '#FFFFFF' || hex === '#E5E7EB' || hex === '#CBD5E1') return 'فارغ (بدون لون)';
    const found = colors.find((c) => c.hexCode.toLowerCase() === hex.toLowerCase());
    return found ? found.name : hex;
  };

  const handleSelectDesign = (cat, item) => {
    setError('');
    const newEntry = {
      id: item.id,
      categoryCode: cat.code,
      number: item.number,
      title: item.title,
      imageUrl: item.imageUrl,
      placement: PLACEMENTS[currentJacket.designs.length % PLACEMENTS.length].value,
    };

    if (replaceTargetIdx !== null) {
      updateCurrentJacket((j) => {
        const updated = [...j.designs];
        newEntry.placement = updated[replaceTargetIdx]?.placement || newEntry.placement;
        updated[replaceTargetIdx] = newEntry;
        return { ...j, designs: updated };
      });
      setReplaceTargetIdx(null);
      return;
    }

    if (currentJacket.designs.length >= 10) {
      setError('الحد الأقصى المسموح به هو 10 رسومات للجاكيت الواحد.');
      return;
    }

    updateCurrentJacket((j) => ({
      ...j,
      designs: [...j.designs, newEntry],
    }));
  };

  const handleConfirmOrder = async () => {
    setError('');
    if (!customerName.trim() || !customerPhone.trim()) {
      setError('يرجى إدخال اسم الزبون ورقم الهاتف قبل تأكيد الطلب.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitOrder({
        orderType: 'JACKET',
        customerName,
        customerPhone,
        draftToken,
        details: { jackets },
      });
      localStorage.removeItem('us_jacket_draft_local');
      setSubmittedOrder(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <div className="navy-card p-8 space-y-4">
          <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto" />
          <h2 className="text-2xl font-extrabold text-navy-900">تم تأكيد طلب الجاكيت بنجاح!</h2>
          <p className="text-slate-600">
            رقم الطلب الخاص بك: <strong className="text-navy-900">{submittedOrder.orderNumber}</strong>
          </p>
          <p className="text-xl font-extrabold text-navy-900">
            الإجمالي: {submittedOrder.totalPrice} دينار أردني
          </p>
          <button onClick={onBack} className="navy-btn mt-4">
            العودة للرئيسية
          </button>
        </div>
      </div>
    );
  }

  if (reviewMode) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-extrabold text-navy-900">مراجعة الطلب قبل الإرسال</h2>
          <button
            onClick={() => setReviewMode(false)}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white font-bold text-slate-700 hover:bg-slate-50"
          >
            العودة لتعديل التصميم
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-sm font-bold">
            {error}
          </div>
        )}

        <div className="navy-card p-5 grid sm:grid-cols-3 gap-4 bg-navy-900 text-white">
          <div>
            <div className="text-xs text-blue-200">عدد الجاكيتات المطلوبة</div>
            <div className="text-2xl font-extrabold">{jackets.length} جاكيت</div>
          </div>
          <div>
            <div className="text-xs text-blue-200">إجمالي الرسومات</div>
            <div className="text-2xl font-extrabold">
              {jackets.reduce((s, j) => s + j.designs.length, 0)} رسمة
            </div>
          </div>
          <div>
            <div className="text-xs text-blue-200">الإجمالي النهائي</div>
            <div className="text-2xl font-extrabold text-blue-300">{totalOrderPrice} دينار أردني</div>
          </div>
        </div>

        <div className="space-y-4">
          {jackets.map((j, idx) => (
            <div key={idx} className="navy-card p-5 space-y-3">
              <div className="flex items-center justify-between border-b pb-2.5">
                <h3 className="font-extrabold text-lg text-navy-900">جاكيت رقم {idx + 1}</h3>
                <span className="font-extrabold text-navy-900 bg-navy-900/10 px-3 py-1 rounded-lg">
                  السعر: {calcJacketPrice(j)} د.أ
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full border" style={{ background: j.chestColor }} />
                  <span><strong>الصدر:</strong> {getColorLabel(j.chestColor)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full border" style={{ background: j.backColor }} />
                  <span><strong>الظهر:</strong> {getColorLabel(j.backColor)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full border" style={{ background: j.sleevesColor }} />
                  <span><strong>الأكمام:</strong> {getColorLabel(j.sleevesColor)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full border" style={{ background: j.trimColor }} />
                  <span><strong>الياقة والأطراف:</strong> {getColorLabel(j.trimColor)}</span>
                </div>
              </div>

              <div className="text-sm text-slate-700 grid sm:grid-cols-2 gap-2 pt-2">
                <div><strong>الأقمشة:</strong> الجسم ({j.bodyFabric}) • الأكمام ({j.sleeveFabric})</div>
                <div>
                  <strong>المقاس:</strong> {j.sizeType === 'CUSTOM' ? 'تفصيل خاص (+5 د.أ)' : j.sizeType}
                </div>
              </div>

              {j.sizeType === 'CUSTOM' && (
                <div className="bg-slate-50 p-3 rounded-xl text-xs grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <span>الكتف: {j.customMeasurements.shoulder || '—'}</span>
                  <span>الظهر: {j.customMeasurements.backLength || '—'}</span>
                  <span>الصدر: {j.customMeasurements.chest || '—'}</span>
                  <span>الكم: {j.customMeasurements.sleeveLength || '—'}</span>
                  <span>طول الخصر: {j.customMeasurements.waistLength || '—'}</span>
                  <span>الورك: {j.customMeasurements.hip || '—'}</span>
                </div>
              )}

              <div className="text-sm">
                <strong>الرسومات المختارة ({j.designs.length} / 10):</strong>{' '}
                {j.designs.length === 0 ? (
                  <span className="text-slate-500">بدون رسومات</span>
                ) : (
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {j.designs.map((d, di) => (
                      <span key={di} className="bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg text-xs font-bold text-navy-900">
                        {d.categoryCode}-{d.number} ({PLACEMENTS.find((p) => p.value === d.placement)?.label})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {(j.tailoringNotes || j.hasExtraTailoring) && (
                <div className="text-sm bg-amber-50 border border-amber-200 p-3 rounded-xl">
                  {j.hasExtraTailoring && <div className="font-bold text-amber-900">✓ يتضمن تفصيل إضافي خاص (+5 د.أ)</div>}
                  {j.tailoringNotes && <div><strong>الملاحظات:</strong> {j.tailoringNotes}</div>}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="navy-card p-6 space-y-4">
          <h3 className="font-extrabold text-lg text-navy-900">بيانات التواصل لتأكيد الطلب</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold mb-1">الاسم الكامل *</label>
              <input
                className="navy-input"
                placeholder="أدخل اسمك الكامل"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">رقم الهاتف *</label>
              <input
                className="navy-input"
                placeholder="07XXXXXXXX"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => setReviewMode(false)}
              className="px-6 py-3 rounded-xl border border-slate-300 font-bold hover:bg-slate-50"
            >
              العودة للتعديل
            </button>
            <button onClick={handleConfirmOrder} disabled={submitting} className="navy-btn flex-1 py-3 text-lg">
              {submitting ? 'جاري اعتماد الطلب...' : `تأكيد الطلب (${totalOrderPrice} دينار أردني)`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sleeveIsLeather = (currentJacket.sleeveFabric || '').includes('جلد');

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button onClick={onBack} className="flex items-center gap-1.5 text-navy-900 font-bold hover:underline">
          <ArrowRight className="w-4 h-4" />
          العودة للرئيسية
        </button>

        <div className="flex items-center gap-3">
          <span className="text-xs text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full font-bold flex items-center gap-1">
            <Save className="w-3.5 h-3.5" /> محفوظ مؤقتاً تلقائياً
          </span>
          <div className="bg-navy-900 text-white px-4 py-1.5 rounded-xl font-extrabold text-sm">
            إجمالي الطلب: {totalOrderPrice} د.أ
          </div>
        </div>
      </div>

      {/* بطاقة تحديد العدد بأسلوب نظيف مثل بسطة */}
      <div className="navy-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="font-extrabold text-navy-900">عدد الجاكيتات (1 - 30):</label>
            <div className="inline-flex items-center border border-slate-300 rounded-full bg-slate-50 px-1.5 py-1 gap-2">
              <button
                type="button"
                onClick={() => handleCountChange(jackets.length - 1)}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={1}
                max={30}
                value={jackets.length}
                onChange={(e) => handleCountChange(e.target.value)}
                className="w-12 text-center font-extrabold bg-transparent outline-none text-navy-900"
              />
              <button
                type="button"
                onClick={() => handleCountChange(jackets.length + 1)}
                className="w-8 h-8 rounded-full bg-navy-900 text-white flex items-center justify-center hover:bg-navy-800"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="text-sm font-bold text-slate-600">
            تصميم: <span className="text-navy-900">الجاكيت رقم {activeIdx + 1} من {jackets.length}</span>
            {' '}— السعر: <span className="text-navy-600 font-extrabold">{calcJacketPrice(currentJacket)} د.أ</span>
          </div>
        </div>

        {jackets.length > 1 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t">
            {jackets.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveIdx(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  idx === activeIdx
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                جاكيت {idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-sm font-bold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <Jacket3D
            chestColor={currentJacket.chestColor}
            backColor={currentJacket.backColor}
            sleevesColor={currentJacket.sleevesColor}
            trimColor={currentJacket.trimColor}
            sleeveIsLeather={sleeveIsLeather}
            designs={currentJacket.designs}
          />

          <button
            type="button"
            onClick={() => setPreviewModal(true)}
            className="w-full py-3 rounded-xl bg-navy-800 hover:bg-navy-900 text-white font-bold flex items-center justify-center gap-2 shadow"
          >
            <Eye className="w-5 h-5" />
            معاينة التصميم النهائي للجاكيت ({activeIdx + 1})
          </button>

          <div className="navy-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-navy-900">1. الألوان والأقمشة</h3>
              <button
                type="button"
                onClick={() => updateCurrentJacket({ [activeColorPart]: '#FFFFFF' })}
                className="text-xs text-slate-500 hover:text-navy-900 underline"
              >
                تفريغ لون هذا الجزء
              </button>
            </div>
            <p className="text-xs text-slate-500">اختر الجزء المطلوب تلوينه من الجاكيت ثم اختر اللون المناسب له.</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {PART_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveColorPart(t.key)}
                  className={`py-2 px-2 rounded-xl text-xs font-bold border transition flex items-center justify-center gap-1.5 ${
                    activeColorPart === t.key
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-400 shrink-0"
                    style={{ background: currentJacket[t.key] }}
                  />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5 pt-1">
              {colors.map((c) => {
                const isSelected = currentJacket[activeColorPart]?.toLowerCase() === c.hexCode.toLowerCase();
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => updateCurrentJacket({ [activeColorPart]: c.hexCode })}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition ${
                      isSelected ? 'border-navy-900 bg-navy-900/5 ring-2 ring-navy-900/20' : 'border-slate-200 hover:border-slate-300'
                    }`}
                    title={c.name}
                  >
                    {c.imageUrl ? (
                      <img src={c.imageUrl} alt={c.name} className="w-8 h-8 rounded-full object-cover border" />
                    ) : (
                      <span className="w-8 h-8 rounded-full border shadow-inner" style={{ backgroundColor: c.hexCode }} />
                    )}
                    <span className="text-[11px] font-bold text-slate-700 truncate w-full text-center">{c.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">قماش الجسم (الصدر والظهر)</label>
                <select
                  className="navy-input text-sm"
                  value={currentJacket.bodyFabric}
                  onChange={(e) => updateCurrentJacket({ bodyFabric: e.target.value })}
                >
                  {fabrics
                    .filter((f) => f.partTarget === 'BODY' || f.partTarget === 'BOTH')
                    .map((f) => <option key={f.id} value={f.name}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">قماش الأكمام</label>
                <select
                  className="navy-input text-sm"
                  value={currentJacket.sleeveFabric}
                  onChange={(e) => updateCurrentJacket({ sleeveFabric: e.target.value })}
                >
                  {fabrics
                    .filter((f) => f.partTarget === 'SLEEVE' || f.partTarget === 'BOTH')
                    .map((f) => <option key={f.id} value={f.name}>{f.name}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="navy-card p-5 space-y-4 border-r-4 border-r-navy-900">
            <div className="bg-amber-50 border border-amber-300 text-amber-950 p-3.5 rounded-xl text-sm font-bold flex items-start gap-2.5 leading-relaxed">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <span>
                «إذا كنت ترغب في إضافة رسمة خاصة غير موجودة ضمن الرسومات المتاحة، يُرجى كتابة رقم الخانة التي تحتوي على الرسمة الخاصة في الملاحظات، مع توضيح أنها رسمة خاصة».
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm space-y-2">
              <div className="font-extrabold text-navy-900">تفاصيل الأسعار (بالدينار الأردني):</div>
              <ul className="list-disc list-inside space-y-1 text-slate-700">
                <li>سعر الجاكيت بالمقاسات العادية (S / M / L / XL): <strong>45 ديناراً</strong> ويشمل من 0 إلى 5 رسومات.</li>
                <li>كل رسمة إضافية بعد الخامسة (من 6 إلى 10 رسومات): <strong>+3 دنانير</strong> للرسمة (بحد أقصى 10 رسومات للجاكيت).</li>
                <li>اختيار <strong>تفصيل خاص</strong> للمقاس: <strong>+5 دنانير</strong> على السعر الأساسي (50 ديناراً لـ 0–5 رسومات).</li>
                <li>طلب <strong>تفصيل إضافي خاص</strong> في الملاحظات: <strong>+5 دنانير</strong> إضافية.</li>
              </ul>
            </div>
          </div>

          <div className="navy-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-lg text-navy-900">2. الرسومات والتطريزات</h3>
                <p className="text-xs text-slate-500">تستطيع اختيار من 0 إلى 10 رسومات وتحديد مكانها على المجسم.</p>
              </div>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-navy-900 text-white">
                المختارة: {currentJacket.designs.length} / 10
              </span>
            </div>

            {replaceTargetIdx !== null && (
              <div className="bg-blue-50 border border-blue-300 text-navy-900 p-3 rounded-xl text-sm font-bold flex items-center justify-between">
                <span>وضع الاستبدال: اختر الرسمة الجديدة لاستبدال الرسمة رقم {replaceTargetIdx + 1}</span>
                <button onClick={() => setReplaceTargetIdx(null)} className="text-xs underline">إلغاء</button>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {designCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setOpenCategoryId(cat.id)}
                  className={`px-4 py-2 rounded-xl font-extrabold text-sm border transition ${
                    openCategoryId === cat.id
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                  }`}
                >
                  خانة ({cat.code}) — {cat.items.length}/100
                </button>
              ))}
            </div>

            {designCategories
              .filter((c) => c.id === openCategoryId)
              .map((cat) => (
                <div key={cat.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-navy-900">
                      تصاميم الخانة ({cat.code}) {cat.name ? `- ${cat.name}` : ''}
                    </span>
                    <span className="text-xs text-slate-500">اضغط على أي رسمة لإضافتها للجاكيت</span>
                  </div>

                  {cat.items.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-sm">
                      هذه الخانة ({cat.code}) فارغة حالياً.
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-72 overflow-y-auto p-1">
                      {cat.items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectDesign(cat, item)}
                          className="bg-white border border-slate-200 hover:border-navy-600 rounded-xl p-2 flex flex-col items-center gap-1.5 transition group"
                        >
                          <img
                            src={item.imageUrl}
                            alt={item.title || `${cat.code}-${item.number}`}
                            className="w-16 h-16 object-contain"
                          />
                          <div className="text-xs font-extrabold text-navy-900">
                            {cat.code}-{item.number}
                          </div>
                          <span className="text-[10px] bg-navy-900/10 text-navy-900 px-2 py-0.5 rounded-full font-bold group-hover:bg-navy-900 group-hover:text-white transition flex items-center gap-0.5">
                            <Plus className="w-3 h-3" />
                            {replaceTargetIdx !== null ? 'استبدال' : 'إضافة رسمة'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

            {currentJacket.designs.length > 0 && (
              <div className="space-y-2 pt-2 border-t">
                <div className="font-bold text-sm text-navy-900">الرسومات المضافة لهذا الجاكيت:</div>
                <div className="space-y-2">
                  {currentJacket.designs.map((d, dIdx) => (
                    <div
                      key={dIdx}
                      className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <img src={d.imageUrl} alt="" className="w-10 h-10 object-contain bg-white rounded-lg border p-0.5" />
                        <div>
                          <div className="font-extrabold text-sm text-navy-900">
                            خانة {d.categoryCode} — رقم {d.number}
                          </div>
                          <select
                            className="text-xs border rounded-lg px-2 py-1 mt-0.5 bg-white"
                            value={d.placement}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateCurrentJacket((j) => {
                                const arr = [...j.designs];
                                arr[dIdx] = { ...arr[dIdx], placement: val };
                                return { ...j, designs: arr };
                              });
                            }}
                          >
                            {PLACEMENTS.map((p) => (
                              <option key={p.value} value={p.value}>{p.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReplaceTargetIdx(dIdx)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-navy-900 text-xs font-bold flex items-center gap-1"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> استبدال
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentJacket((j) => ({
                              ...j,
                              designs: j.designs.filter((_, i) => i !== dIdx),
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> حذف
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="navy-card p-5 space-y-4">
            <div>
              <h3 className="font-extrabold text-lg text-navy-900">3. المقاس والقياسات الخاصة</h3>
              <p className="text-xs text-slate-500">اختر مقاساً جاهزاً أو اضغط على تفصيل خاص لإدخال قياساتك.</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {['S', 'M', 'L', 'XL'].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => updateCurrentJacket({ sizeType: sz })}
                  className={`py-3 rounded-xl font-extrabold border transition ${
                    currentJacket.sizeType === sz
                      ? 'bg-navy-900 text-white border-navy-900'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {sz}
                </button>
              ))}
              <button
                type="button"
                onClick={() => updateCurrentJacket({ sizeType: 'CUSTOM' })}
                className={`py-3 px-2 rounded-xl font-extrabold border text-sm transition col-span-2 sm:col-span-1 ${
                  currentJacket.sizeType === 'CUSTOM'
                    ? 'bg-navy-900 text-white border-navy-900'
                    : 'bg-blue-50 text-navy-900 border-navy-900/20 hover:bg-blue-100'
                }`}
              >
                تفصيل خاص (+5 د.أ)
              </button>
            </div>

            {currentJacket.sizeType === 'CUSTOM' && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  ['shoulder', 'قياس الكتف'],
                  ['backLength', 'قياس الظهر'],
                  ['chest', 'قياس الصدر'],
                  ['sleeveLength', 'قياس الكم'],
                  ['waistLength', 'طول الخصر'],
                  ['hip', 'قياس الورك'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-bold text-slate-700 mb-1">{label} (سم)</label>
                    <input
                      type="text"
                      className="navy-input text-sm"
                      placeholder="مثال: 45"
                      value={currentJacket.customMeasurements[key]}
                      onChange={(e) =>
                        updateCurrentJacket((j) => ({
                          ...j,
                          customMeasurements: { ...j.customMeasurements, [key]: e.target.value },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {jacketFields.length > 0 && (
              <div className="space-y-3 pt-2 border-t">
                {jacketFields.map((f) => {
                  const opts = f.optionsJson ? JSON.parse(f.optionsJson) : [];
                  const val = currentJacket.customValues?.[f.fieldKey] || '';
                  return (
                    <div key={f.id}>
                      <label className="block text-sm font-bold mb-1">
                        {f.label} {f.extraPrice > 0 && <span className="text-navy-600">(+{f.extraPrice} د.أ)</span>}
                      </label>
                      {f.fieldType === 'SELECT' ? (
                        <select
                          className="navy-input"
                          value={val}
                          onChange={(e) =>
                            updateCurrentJacket((j) => ({
                              ...j,
                              customValues: { ...j.customValues, [f.fieldKey]: e.target.value },
                            }))
                          }
                        >
                          <option value="">اختر...</option>
                          {opts.map((o, i) => <option key={i} value={o}>{o}</option>)}
                        </select>
                      ) : f.fieldType === 'CHECKBOX' ? (
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) =>
                              updateCurrentJacket((j) => ({
                                ...j,
                                customValues: { ...j.customValues, [f.fieldKey]: e.target.checked },
                              }))
                            }
                            className="w-4 h-4 accent-navy-900"
                          />
                          <span className="text-sm">تفعيل</span>
                        </label>
                      ) : (
                        <input
                          type={f.fieldType === 'NUMBER' ? 'number' : 'text'}
                          className="navy-input"
                          value={val}
                          onChange={(e) =>
                            updateCurrentJacket((j) => ({
                              ...j,
                              customValues: { ...j.customValues, [f.fieldKey]: e.target.value },
                            }))
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-2 border-t space-y-3">
              <label className="block text-sm font-bold text-navy-900">
                ملاحظات خاصة بالتفصيل أو الرسومات الخاصة:
              </label>
              <textarea
                rows={3}
                className="navy-input"
                placeholder="اكتب أي تعديلات إضافية أو رقم خانة الرسمة الخاصة..."
                value={currentJacket.tailoringNotes}
                onChange={(e) => updateCurrentJacket({ tailoringNotes: e.target.value })}
              />

              <label className="flex items-center gap-2.5 bg-blue-50 border border-blue-200 p-3 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  className="w-4 h-4 accent-navy-900"
                  checked={currentJacket.hasExtraTailoring}
                  onChange={(e) => updateCurrentJacket({ hasExtraTailoring: e.target.checked })}
                />
                <span className="text-sm font-bold text-navy-900">
                  يتضمن هذا الجاكيت طلباً لتفصيل إضافي خاص (+5 دنانير أردنية تُضاف تلقائياً)
                </span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {jackets.length > 1 && activeIdx > 0 && (
              <button
                type="button"
                onClick={() => setActiveIdx((i) => i - 1)}
                className="px-5 py-3 rounded-xl bg-white border border-slate-300 font-bold flex items-center gap-2 hover:bg-slate-50"
              >
                <ArrowRight className="w-4 h-4" />
                الجاكيت السابق
              </button>
            )}

            {jackets.length > 1 && activeIdx < jackets.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIdx((i) => i + 1)}
                className="navy-btn flex-1 py-3 flex items-center justify-center gap-2"
              >
                <span>الجاكيت التالي (جاكيت {activeIdx + 2})</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setReviewMode(true)}
                className="navy-btn flex-1 py-3.5 text-lg flex items-center justify-center gap-2"
              >
                <span>مراجعة وتأكيد الطلب ({totalOrderPrice} دينار أردني)</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {previewModal && (
        <div className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-5 space-y-4 max-h-[95vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-xl font-extrabold text-navy-900">
                معاينة التصميم النهائي — الجاكيت رقم {activeIdx + 1}
              </h3>
              <button onClick={() => setPreviewModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-6 h-6" />
              </button>
            </div>
            <Jacket3D
              chestColor={currentJacket.chestColor}
              backColor={currentJacket.backColor}
              sleevesColor={currentJacket.sleevesColor}
              trimColor={currentJacket.trimColor}
              sleeveIsLeather={sleeveIsLeather}
              designs={currentJacket.designs}
              heightClass="h-[460px]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm bg-slate-50 p-3.5 rounded-xl">
              <span><strong>المقاس:</strong> {currentJacket.sizeType === 'CUSTOM' ? 'تفصيل خاص' : currentJacket.sizeType}</span>
              <span><strong>عدد الرسومات:</strong> {currentJacket.designs.length} / 10</span>
              <span className="font-extrabold text-navy-900">السعر: {calcJacketPrice(currentJacket)} دينار أردني</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}