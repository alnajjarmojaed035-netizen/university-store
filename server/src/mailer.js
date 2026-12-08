const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const RANK_LABELS = {
  FIRST_ADMIN: 'مدير أول',
  SECOND_ADMIN: 'مدير ثانٍ',
  ASSISTANT_1: 'مساعد أول',
  ASSISTANT_2: 'مساعد ثانٍ',
  ASSISTANT_3: 'مساعد ثالث',
  ASSISTANT_4: 'مساعد رابع',
  ASSISTANT_5: 'مساعد خامس',
  ASSISTANT_6: 'مساعد سادس',
};

async function sendLoginApprovalEmail({ to, request, existingDevice, isFirstSetup }) {
  const baseUrl = process.env.SERVER_URL || 'http://localhost:5000';
  const approveUrl = (rank) =>
    `${baseUrl}/api/auth/email-decision?token=${encodeURIComponent(request.approvalToken)}&decision=APPROVE&rank=${encodeURIComponent(rank)}`;
  const rejectUrl = `${baseUrl}/api/auth/email-decision?token=${encodeURIComponent(request.approvalToken)}&decision=REJECT`;

  let buttonsHtml = '';

  if (existingDevice) {
    buttonsHtml = `
      <a href="${approveUrl(existingDevice.rank)}" style="display:inline-block;padding:12px 22px;background:#16a34a;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:6px;">
        ✅ موافقة على الدخول (${RANK_LABELS[existingDevice.rank] || existingDevice.rank})
      </a>
    `;
  } else if (isFirstSetup) {
    buttonsHtml = `
      <a href="${approveUrl('FIRST_ADMIN')}" style="display:inline-block;padding:12px 22px;background:#0B1D3A;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;margin:6px;">
        👑 الموافقة كـ مدير أول (الجهاز الأساسي)
      </a>
    `;
  } else {
    buttonsHtml = Object.entries(RANK_LABELS)
      .filter(([key]) => key !== 'FIRST_ADMIN')
      .map(
        ([key, label]) => `
        <a href="${approveUrl(key)}" style="display:inline-block;padding:9px 14px;background:#1A56A0;color:#fff;text-decoration:none;border-radius:6px;font-size:13px;margin:4px;">
          ✅ قبول كـ ${label}
        </a>
      `
      )
      .join('');
  }

  const html = `
    <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#f4f7fb;padding:24px;">
      <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;border:1px solid #dbe4f0;overflow:hidden;">
        <div style="background:#0B1D3A;color:#fff;padding:18px 24px;">
          <h2 style="margin:0;font-size:20px;">University Store — طلب تسجيل دخول إداري</h2>
        </div>
        <div style="padding:24px;color:#1e293b;line-height:1.7;">
          <p>مرحباً <strong>المدير الأول</strong>، هناك محاولة جديدة للدخول إلى لوحة تحكم الموقع:</p>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:14px;margin:16px 0;">
            <div><strong>اسم الجهاز:</strong> ${request.deviceName}</div>
            <div><strong>نوع الجهاز:</strong> ${request.deviceType}</div>
            <div><strong>الحالة:</strong> ${existingDevice ? `جهاز مسجل مسبقاً (${RANK_LABELS[existingDevice.rank]})` : 'جهاز جديد'}</div>
            <div><strong>التاريخ:</strong> ${new Date().toLocaleString('ar-JO')}</div>
          </div>
          <p>يرجى اختيار الإجراء المناسب:</p>
          <div style="margin:18px 0;">
            ${buttonsHtml}
          </div>
          <div style="margin-top:16px;">
            <a href="${rejectUrl}" style="display:inline-block;padding:11px 22px;background:#dc2626;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">
              ❌ رفض الطلب
            </a>
          </div>
          <p style="font-size:12px;color:#64748b;margin-top:20px;">تنتهي صلاحية هذا الطلب خلال 15 دقيقة.</p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"University Store Security" <${process.env.SMTP_USER}>`,
    to,
    subject: `🔐 طلب تسجيل دخول جديد - ${request.deviceName}`,
    html,
  });
}

async function sendPasswordOtpEmail({ to, otp }) {
  const html = `
    <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#f4f7fb;padding:24px;">
      <div style="max-width:520px;margin:auto;background:#fff;border-radius:12px;border:1px solid #dbe4f0;padding:24px;">
        <h2 style="color:#0B1D3A;margin-top:0;">رمز التحقق لتغيير كلمة مرور المدير الأول</h2>
        <p>تم طلب تغيير كلمة المرور من داخل لوحة التحكم. استخدم الرمز التالي لإتمام العملية:</p>
        <div style="font-size:32px;letter-spacing:8px;font-weight:bold;text-align:center;background:#0B1D3A;color:#fff;padding:16px;border-radius:8px;margin:18px 0;">
          ${otp}
        </div>
        <p style="font-size:13px;color:#64748b;">الرمز صالح لمدة 10 دقائق فقط. إذا لم تقم بهذا الطلب، تجاهل هذه الرسالة فوراً.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"University Store Security" <${process.env.SMTP_USER}>`,
    to,
    subject: '🔑 رمز التحقق لتغيير كلمة مرور المدير الأول',
    html,
  });
}

async function sendNewOrderEmail({ to, order }) {
  const html = `
    <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;padding:20px;background:#f4f7fb;">
      <div style="max-width:560px;margin:auto;background:#fff;border-radius:10px;padding:20px;border:1px solid #dbe4f0;">
        <h2 style="color:#0B1D3A;">🛍️ طلب جديد رقم ${order.orderNumber}</h2>
        <p><strong>النوع:</strong> ${order.orderType === 'JACKET' ? 'طلب جاكيت' : 'طلب طقم تخرّج'}</p>
        <p><strong>الاسم:</strong> ${order.customerName}</p>
        <p><strong>الهاتف:</strong> ${order.customerPhone}</p>
        <p><strong>الإجمالي:</strong> ${order.totalPrice} دينار أردني</p>
        <p>يمكنك مراجعة التفاصيل الكاملة من لوحة التحكم.</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"University Store Orders" <${process.env.SMTP_USER}>`,
    to,
    subject: `🛍️ طلب جديد (${order.orderNumber}) - ${order.totalPrice} د.أ`,
    html,
  });
}

module.exports = {
  RANK_LABELS,
  sendLoginApprovalEmail,
  sendPasswordOtpEmail,
  sendNewOrderEmail,
};