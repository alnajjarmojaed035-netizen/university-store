import React from 'react';
import { Shirt, ArrowLeft, Sparkles, Palette, Rotate3d, Ruler } from 'lucide-react';

export default function Home({ onSelectOrder }) {
  return (
    <div className="min-h-[calc(100vh-74px)] bg-gradient-to-b from-navy-950 via-navy-900 to-slate-100">
      <div className="max-w-5xl mx-auto px-4 pt-12 pb-16">
        <div className="text-center text-white space-y-6 mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs sm:text-sm font-bold text-blue-200">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span>UNIVERSITY STORE • JORDAN</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
            صمّم جاكيت السينيور
            <span className="block text-blue-300 mt-1">بكل تفاصيله ثلاثية الأبعاد</span>
          </h2>

          <p className="text-blue-100/85 max-w-xl mx-auto text-sm sm:text-base leading-relaxed">
            اختر ألوان الصدر والظهر والأكمام، أضف رسوماتك وتطريزاتك المفضلة، وحدد مقاسك بدقة مع معاينة حية بزاوية 360 درجة.
          </p>

          <div className="pt-2 flex justify-center">
            <button
              onClick={() => onSelectOrder('JACKET')}
              className="group relative inline-flex items-center gap-3 px-7 py-4 rounded-full bg-gradient-to-r from-blue-600 via-navy-600 to-blue-500 hover:brightness-110 text-white font-extrabold text-base sm:text-lg shadow-[0_0_30px_rgba(37,99,235,0.45)] transition-all duration-200 hover:-translate-y-0.5"
            >
              <span className="w-9 h-9 rounded-full bg-white text-navy-900 flex items-center justify-center group-hover:-translate-x-1 transition">
                <ArrowLeft className="w-5 h-5" />
              </span>
              <span>ابدأ تصميم وطلب الجاكيت الآن</span>
            </button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <button
            onClick={() => onSelectOrder('JACKET')}
            className="w-full group text-right bg-white/95 backdrop-blur border border-navy-900/15 hover:border-navy-600 rounded-3xl p-6 sm:p-8 shadow-xl transition-all duration-200 hover:-translate-y-1"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-navy-900 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                  <Shirt className="w-8 h-8 text-blue-300" />
                </div>
                <div>
                  <span className="text-xs font-extrabold text-navy-600 bg-blue-50 px-3 py-1 rounded-full">
                    السعر الأساسي يبدأ من 45 د.أ
                  </span>
                  <h3 className="text-2xl font-extrabold text-navy-900 mt-1.5">طلب جاكيت</h3>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 font-extrabold text-sm text-white bg-navy-900 px-4 py-2.5 rounded-xl group-hover:bg-navy-800">
                تعبئة النموذج
                <ArrowLeft className="w-4 h-4" />
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-100 text-xs font-bold text-slate-600">
              <div className="flex items-center gap-1.5">
                <Rotate3d className="w-4 h-4 text-navy-600 shrink-0" />
                <span>مجسم 3D 360°</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-navy-600 shrink-0" />
                <span>ألوان لكل جزء</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-navy-600 shrink-0" />
                <span>حتى 10 رسومات</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Ruler className="w-4 h-4 text-navy-600 shrink-0" />
                <span>مقاس عادي أو تفصيل</span>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}