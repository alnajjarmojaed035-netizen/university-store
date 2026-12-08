const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config();

const {
  RANK_LABELS,
  sendLoginApprovalEmail,
  sendPasswordOtpEmail,
  sendNewOrderEmail,
} = require('./mailer');
const {
  RANK_ORDER,
  hashToken,
  signDeviceToken,
  requireAuth,
  requirePermission,
} = require('./auth');

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 5000;
const MAX_ADMIN_DEVICES = 6;

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('يُسمح برفع ملفات الصور فقط'));
  },
});

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());
app.use('/uploads', express.static(uploadsDir));

function detectDeviceType(ua = '') {
  if (/mobile|android|iphone|ipad/i.test(ua)) {
    if (/iphone|ipad/i.test(ua)) return 'هاتف / iOS';
    if (/android/i.test(ua)) return 'هاتف / Android';
    return 'هاتف محمول';
  }
  if (/windows/i.test(ua)) return 'كمبيوتر / Windows';
  if (/mac/i.test(ua)) return 'كمبيوتر / Mac';
  return 'متصفح ويب';
}

app.get('/api/public/init', async (req, res) => {
  try {
    const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
    const colors = await prisma.colorOption.findMany({
      where: { isAvailable: true },
      orderBy: { id: 'asc' },
    });
    const fabrics = await prisma.fabricOption.findMany({
      where: { isAvailable: true },
      orderBy: { id: 'asc' },
    });
    const designCategories = await prisma.designCategory.findMany({
      orderBy: { code: 'asc' },
      include: {
        items: { orderBy: { number: 'asc' } },
      },
    });
    const customFields = await prisma.customField.findMany({
      where: { isActive: true },
      orderBy: { orderIndex: 'asc' },
    });

    res.json({
      siteTitle: config?.siteTitle || 'نموذج تعبئة طلب',
      colors,
      fabrics,
      designCategories,
      customFields,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'حدث خطأ في تحميل بيانات الموقع.' });
  }
});

app.get('/api/public/draft/:token', async (req, res) => {
  try {
    const draft = await prisma.orderDraft.findUnique({
      where: { draftToken: req.params.token },
    });
    if (!draft) return res.json({ exists: false });
    res.json({ exists: true, orderType: draft.orderType, data: JSON.parse(draft.dataJson) });
  } catch (err) {
    res.status(500).json({ error: 'تعذر استرجاع المسودة.' });
  }
});

app.put('/api/public/draft/:token', async (req, res) => {
  try {
    const { orderType, data } = req.body;
    await prisma.orderDraft.upsert({
      where: { draftToken: req.params.token },
      update: { orderType, dataJson: JSON.stringify(data) },
      create: {
        draftToken: req.params.token,
        orderType,
        dataJson: JSON.stringify(data),
      },
    });
    res.json({ saved: true });
  } catch (err) {
    res.status(500).json({ error: 'تعذر حفظ المسودة.' });
  }
});

app.post('/api/public/orders', async (req, res) => {
  try {
    const { orderType, customerName, customerPhone, details, draftToken } = req.body;

    if (!customerName?.trim() || !customerPhone?.trim()) {
      return res.status(400).json({ error: 'يرجى إدخال الاسم ورقم الهاتف.' });
    }

    let totalPrice = 0;

    if (orderType === 'JACKET') {
      const jackets = details?.jackets;
      if (!Array.isArray(jackets) || jackets.length < 1 || jackets.length > 30) {
        return res.status(400).json({ error: 'عدد الجاكيتات يجب أن يكون بين 1 و 30.' });
      }

      const activeCustomFields = await prisma.customField.findMany({
        where: { target: 'JACKET', isActive: true },
      });

      const computedJackets = jackets.map((j, idx) => {
        const designs = Array.isArray(j.designs) ? j.designs : [];
        if (designs.length > 10) {
          throw new Error(`الجاكيت رقم ${idx + 1} يتجاوز الحد الأقصى للرسومات (10 رسومات).`);
        }

        const basePrice = 45;
        const extraDesignFee = designs.length > 5 ? (designs.length - 5) * 3 : 0;
        const customSizeFee = j.sizeType === 'CUSTOM' ? 5 : 0;
        const extraTailoringFee = j.hasExtraTailoring ? 5 : 0;

        let dynamicFieldsFee = 0;
        if (j.customValues) {
          for (const field of activeCustomFields) {
            if (field.extraPrice > 0 && j.customValues[field.fieldKey]) {
              dynamicFieldsFee += field.extraPrice;
            }
          }
        }

        const jacketPrice = basePrice + extraDesignFee + customSizeFee + extraTailoringFee + dynamicFieldsFee;
        totalPrice += jacketPrice;

        return {
          ...j,
          calculatedPrice: jacketPrice,
        };
      });

      details.jackets = computedJackets;
    } else if (orderType === 'GRADUATION') {
      const quantity = Math.max(1, Math.min(100, Number(details?.quantity || 1)));
      const baseGradPrice = 25;
      const activeFields = await prisma.customField.findMany({
        where: { target: 'GRADUATION', isActive: true },
      });
      let extraPerItem = 0;
      for (const f of activeFields) {
        if (f.extraPrice > 0 && details?.fields?.[f.fieldKey]) {
          extraPerItem += f.extraPrice;
        }
      }
      totalPrice = (baseGradPrice + extraPerItem) * quantity;
    } else {
      return res.status(400).json({ error: 'نوع الطلب غير صالح.' });
    }

    const orderNumber = `US-${Date.now().toString().slice(-6)}`;
    const order = await prisma.order.create({
      data: {
        orderNumber,
        orderType,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        detailsJson: JSON.stringify(details),
        totalPrice,
      },
    });

    if (draftToken) {
      await prisma.orderDraft.deleteMany({ where: { draftToken } });
    }

    const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
    if (config?.firstAdminEmail && process.env.SMTP_PASS && !process.env.SMTP_PASS.includes('PUT_YOUR')) {
      sendNewOrderEmail({ to: config.firstAdminEmail, order }).catch((e) =>
        console.error('Order email error:', e.message)
      );
    }

    res.status(201).json({
      success: true,
      orderNumber: order.orderNumber,
      totalPrice: order.totalPrice,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'تعذر إرسال الطلب.' });
  }
});

app.post('/api/auth/request-login', async (req, res) => {
  try {
    const { password, deviceIdentifier, deviceName } = req.body;
    if (!password || !deviceIdentifier) {
      return res.status(400).json({ error: 'يرجى إدخال كلمة المرور ومعرّف الجهاز.' });
    }

    const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
    const isValid = await bcrypt.compare(password, config.adminPasswordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'كلمة المرور غير صحيحة.' });
    }

    const existingDevice = await prisma.adminDevice.findUnique({
      where: { deviceIdentifier },
    });
    const totalDevices = await prisma.adminDevice.count();

    if (!existingDevice && totalDevices >= MAX_ADMIN_DEVICES) {
      return res.status(403).json({
        error: `تم الوصول للحد الأقصى للأجهزة (${MAX_ADMIN_DEVICES} أجهزة). يجب إخراج جهاز مسجل أولاً.`,
      });
    }

    const approvalToken = crypto.randomBytes(32).toString('hex');
    const detectedType = detectDeviceType(req.headers['user-agent']);
    const cleanName = (deviceName || '').trim() || `جهاز (${detectedType})`;

    const loginRequest = await prisma.loginRequest.create({
      data: {
        deviceIdentifier,
        deviceName: existingDevice ? existingDevice.deviceName : cleanName,
        deviceType: detectedType,
        approvalToken,
        assignedRank: existingDevice
          ? existingDevice.rank
          : totalDevices === 0
          ? 'FIRST_ADMIN'
          : 'ASSISTANT_6',
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    await sendLoginApprovalEmail({
      to: config.firstAdminEmail,
      request: loginRequest,
      existingDevice,
      isFirstSetup: totalDevices === 0,
    });

    res.json({
      requestId: loginRequest.id,
      message: `تم التحقق من كلمة المرور وإرسال طلب الموافقة إلى بريد المدير الأول (${config.firstAdminEmail}). يرجى انتظار الموافقة.`,
    });
  } catch (err) {
    console.error('Login request error:', err);
    res.status(500).json({ error: 'فشل إرسال إيميل التحقق. تأكد من إعدادات SMTP في ملف .env.' });
  }
});

app.get('/api/auth/email-decision', async (req, res) => {
  try {
    const { token, decision, rank } = req.query;
    const request = await prisma.loginRequest.findUnique({
      where: { approvalToken: String(token || '') },
    });

    if (!request) {
      return res.status(404).send('<h2 dir="rtl">رابط غير صالح أو غير موجود.</h2>');
    }
    if (request.status !== 'PENDING') {
      return res.send(`<h2 dir="rtl">تم البت في هذا الطلب مسبقاً (${request.status}).</h2>`);
    }
    if (new Date() > request.expiresAt) {
      return res.status(400).send('<h2 dir="rtl">انتهت صلاحية طلب الدخول.</h2>');
    }

    if (decision === 'REJECT') {
      await prisma.loginRequest.update({
        where: { id: request.id },
        data: { status: 'REJECTED' },
      });
      return res.send('<div dir="rtl" style="font-family:Tahoma;padding:30px;text-align:center;"><h2 style="color:#dc2626;">❌ تم رفض طلب تسجيل الدخول.</h2></div>');
    }

    const existingDevice = await prisma.adminDevice.findUnique({
      where: { deviceIdentifier: request.deviceIdentifier },
    });
    const totalDevices = await prisma.adminDevice.count();

    if (!existingDevice && totalDevices >= MAX_ADMIN_DEVICES) {
      await prisma.loginRequest.update({
        where: { id: request.id },
        data: { status: 'REJECTED' },
      });
      return res.status(403).send(
        `<div dir="rtl" style="font-family:Tahoma;padding:30px;text-align:center;"><h2 style="color:#dc2626;">⚠️ تعذر القبول: تم الوصول للحد الأقصى (${MAX_ADMIN_DEVICES} أجهزة).</h2><p>قم بإخراج أحد الأجهزة من لوحة التحكم أولاً.</p></div>`
      );
    }

    const chosenRank = RANK_ORDER.includes(rank) ? rank : request.assignedRank;

    await prisma.loginRequest.update({
      where: { id: request.id },
      data: { status: 'APPROVED', assignedRank: chosenRank },
    });

    res.send(`
      <div dir="rtl" style="font-family:Tahoma;padding:40px;text-align:center;background:#f4f7fb;min-height:100vh;">
        <div style="max-width:480px;margin:auto;background:#fff;padding:30px;border-radius:12px;border:1px solid #dbe4f0;">
          <h2 style="color:#16a34a;">✅ تمت الموافقة على تسجيل الدخول بنجاح</h2>
          <p><strong>الجهاز:</strong> ${request.deviceName}</p>
          <p><strong>الرتبة المعتمدة:</strong> ${RANK_LABELS[chosenRank] || chosenRank}</p>
          <p style="color:#64748b;">يمكن للمستخدم الآن الدخول فوراً من نافذة المتصفح.</p>
        </div>
      </div>
    `);
  } catch (err) {
    console.error(err);
    res.status(500).send('<h2 dir="rtl">حدث خطأ أثناء معالجة الطلب.</h2>');
  }
});

app.get('/api/auth/login-status/:requestId', async (req, res) => {
  try {
    const request = await prisma.loginRequest.findUnique({
      where: { id: Number(req.params.requestId) },
    });
    if (!request) return res.status(404).json({ error: 'الطلب غير موجود.' });
    if (request.status === 'PENDING' && new Date() > request.expiresAt) {
      return res.json({ status: 'EXPIRED' });
    }
    if (request.status === 'PENDING' || request.status === 'REJECTED') {
      return res.json({ status: request.status });
    }

    let device = await prisma.adminDevice.findUnique({
      where: { deviceIdentifier: request.deviceIdentifier },
    });

    if (!device) {
      const totalDevices = await prisma.adminDevice.count();
      if (totalDevices >= MAX_ADMIN_DEVICES) {
        return res.status(403).json({ status: 'REJECTED', error: 'تم الوصول للحد الأقصى للأجهزة (6 أجهزة).' });
      }
      device = await prisma.adminDevice.create({
        data: {
          deviceIdentifier: request.deviceIdentifier,
          deviceName: request.deviceName,
          deviceType: request.deviceType,
          rank: request.assignedRank,
          isOnline: true,
        },
      });
    }

    const token = signDeviceToken(device);
    await prisma.adminDevice.update({
      where: { id: device.id },
      data: {
        sessionTokenHash: hashToken(token),
        isOnline: true,
        lastActiveAt: new Date(),
      },
    });

    res.cookie('us_admin_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    const permissions = await prisma.rankPermission.findUnique({ where: { rank: device.rank } });

    res.json({
      status: 'APPROVED',
      device: {
        id: device.id,
        deviceName: device.deviceName,
        deviceType: device.deviceType,
        rank: device.rank,
        rankLabel: RANK_LABELS[device.rank],
      },
      permissions,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'خطأ في فحص حالة الدخول.' });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({
    device: {
      id: req.device.id,
      deviceName: req.device.deviceName,
      deviceType: req.device.deviceType,
      rank: req.device.rank,
      rankLabel: RANK_LABELS[req.device.rank],
    },
    permissions: req.permissions,
  });
});

app.post('/api/auth/logout', async (req, res) => {
  try {
    const token = req.cookies?.us_admin_token;
    if (token) {
      const hashed = hashToken(token);
      await prisma.adminDevice.updateMany({
        where: { sessionTokenHash: hashed },
        data: { isOnline: false, sessionTokenHash: null },
      });
    }
    res.clearCookie('us_admin_token');
    res.json({ loggedOut: true });
  } catch (err) {
    res.clearCookie('us_admin_token');
    res.json({ loggedOut: true });
  }
});

app.post('/api/admin/password/request-otp', requireAuth, requirePermission('FIRST_ADMIN_ONLY'), async (req, res) => {
  try {
    const { currentPassword } = req.body;
    const config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
    const valid = await bcrypt.compare(currentPassword || '', config.adminPasswordHash);
    if (!valid) return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة.' });

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = await bcrypt.hash(otp, 10);

    await prisma.passwordResetOtp.create({
      data: {
        codeHash,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await sendPasswordOtpEmail({ to: config.firstAdminEmail, otp });
    res.json({ message: `تم إرسال رمز التحقق إلى ${config.firstAdminEmail}` });
  } catch (err) {
    res.status(500).json({ error: 'تعذر إرسال رمز التحقق.' });
  }
});

app.post('/api/admin/password/confirm', requireAuth, requirePermission('FIRST_ADMIN_ONLY'), async (req, res) => {
  try {
    const { otp, newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 8 خانات على الأقل.' });
    }

    const latestOtp = await prisma.passwordResetOtp.findFirst({
      where: { used: false },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestOtp || new Date() > latestOtp.expiresAt) {
      return res.status(400).json({ error: 'رمز التحقق منتهي الصلاحية أو غير موجود.' });
    }

    const validOtp = await bcrypt.compare(String(otp || ''), latestOtp.codeHash);
    if (!validOtp) return res.status(400).json({ error: 'رمز التحقق غير صحيح.' });

    const newHash = await bcrypt.hash(newPassword, 12);
    await prisma.systemConfig.update({
      where: { id: 1 },
      data: { adminPasswordHash: newHash },
    });
    await prisma.passwordResetOtp.update({
      where: { id: latestOtp.id },
      data: { used: true },
    });

    res.json({ success: true, message: 'تم تغيير كلمة مرور المدير الأول بنجاح.' });
  } catch (err) {
    res.status(500).json({ error: 'تعذر تحديث كلمة المرور.' });
  }
});

app.get('/api/admin/devices', requireAuth, async (req, res) => {
  const devices = await prisma.adminDevice.findMany({ orderBy: { id: 'asc' } });
  const pendingRequests =
    req.device.rank === 'FIRST_ADMIN'
      ? await prisma.loginRequest.findMany({
          where: { status: 'PENDING', expiresAt: { gt: new Date() } },
          orderBy: { createdAt: 'desc' },
        })
      : [];

  res.json({
    maxDevices: MAX_ADMIN_DEVICES,
    devices: devices.map((d) => ({
      id: d.id,
      deviceName: d.deviceName,
      deviceType: d.deviceType,
      rank: d.rank,
      rankLabel: RANK_LABELS[d.rank],
      isOnline: d.isOnline,
      lastActiveAt: d.lastActiveAt,
      isCurrentDevice: d.id === req.device.id,
    })),
    pendingRequests,
  });
});

app.post('/api/admin/login-requests/:id/decide', requireAuth, requirePermission('FIRST_ADMIN_ONLY'), async (req, res) => {
  const { decision, rank } = req.body;
  const request = await prisma.loginRequest.findUnique({ where: { id: Number(req.params.id) } });
  if (!request || request.status !== 'PENDING') {
    return res.status(404).json({ error: 'الطلب غير موجود أو تم البت فيه.' });
  }
  if (decision === 'REJECT') {
    await prisma.loginRequest.update({ where: { id: request.id }, data: { status: 'REJECTED' } });
    return res.json({ status: 'REJECTED' });
  }
  const totalDevices = await prisma.adminDevice.count();
  const exists = await prisma.adminDevice.findUnique({ where: { deviceIdentifier: request.deviceIdentifier } });
  if (!exists && totalDevices >= MAX_ADMIN_DEVICES) {
    return res.status(403).json({ error: 'تم الوصول للحد الأقصى (6 أجهزة).' });
  }
  const chosenRank = RANK_ORDER.includes(rank) ? rank : request.assignedRank;
  await prisma.loginRequest.update({
    where: { id: request.id },
    data: { status: 'APPROVED', assignedRank: chosenRank },
  });
  res.json({ status: 'APPROVED' });
});

app.post('/api/admin/devices/:id/rank', requireAuth, requirePermission('MANAGER_ONLY'), async (req, res) => {
  const target = await prisma.adminDevice.findUnique({ where: { id: Number(req.params.id) } });
  if (!target) return res.status(404).json({ error: 'الجهاز غير موجود.' });

  if (target.rank === 'FIRST_ADMIN' && req.device.rank !== 'FIRST_ADMIN') {
    return res.status(403).json({ error: 'لا يمكن للمدير الثاني تعديل رتبة المدير الأول.' });
  }

  const { action } = req.body;
  const currentIdx = RANK_ORDER.indexOf(target.rank);
  const nextIdx = action === 'PROMOTE' ? currentIdx + 1 : currentIdx - 1;

  if (nextIdx < 0 || nextIdx >= RANK_ORDER.length) {
    return res.status(400).json({ error: 'لا يمكن الترقية أو الخفض أكثر من ذلك.' });
  }

  const nextRank = RANK_ORDER[nextIdx];
  if (req.device.rank === 'SECOND_ADMIN' && (nextRank === 'FIRST_ADMIN' || nextRank === 'SECOND_ADMIN')) {
    return res.status(403).json({ error: 'فقط المدير الأول يملك صلاحية منح رتب المديرين.' });
  }

  const updated = await prisma.adminDevice.update({
    where: { id: target.id },
    data: { rank: nextRank },
  });
  res.json({ device: updated });
});

app.delete('/api/admin/devices/:id', requireAuth, requirePermission('MANAGER_ONLY'), async (req, res) => {
  const target = await prisma.adminDevice.findUnique({ where: { id: Number(req.params.id) } });
  if (!target) return res.status(404).json({ error: 'الجهاز غير موجود.' });
  if (target.rank === 'FIRST_ADMIN') {
    return res.status(403).json({ error: 'لا يمكن إخراج المدير الأول من النظام.' });
  }
  await prisma.adminDevice.delete({ where: { id: target.id } });
  res.json({ deleted: true });
});

app.get('/api/admin/permissions', requireAuth, requirePermission('FIRST_ADMIN_ONLY'), async (req, res) => {
  const list = await prisma.rankPermission.findMany();
  res.json({ permissions: list });
});

app.put('/api/admin/permissions/:rank', requireAuth, requirePermission('FIRST_ADMIN_ONLY'), async (req, res) => {
  const updated = await prisma.rankPermission.update({
    where: { rank: req.params.rank },
    data: req.body,
  });
  res.json({ permission: updated });
});

app.get('/api/admin/colors', requireAuth, async (req, res) => {
  const colors = await prisma.colorOption.findMany({ orderBy: { id: 'asc' } });
  res.json({ colors });
});

app.post('/api/admin/colors', requireAuth, requirePermission('canManageColors'), upload.single('image'), async (req, res) => {
  const { name, hexCode, isAvailable } = req.body;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const color = await prisma.colorOption.create({
    data: {
      name: name || 'لون جديد',
      hexCode: hexCode || '#000000',
      imageUrl,
      isAvailable: isAvailable !== 'false',
    },
  });
  res.status(201).json({ color });
});

app.patch('/api/admin/colors/:id', requireAuth, requirePermission('canManageColors'), async (req, res) => {
  const color = await prisma.colorOption.update({
    where: { id: Number(req.params.id) },
    data: req.body,
  });
  res.json({ color });
});

app.delete('/api/admin/colors/:id', requireAuth, requirePermission('canManageColors'), async (req, res) => {
  await prisma.colorOption.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
});

app.get('/api/admin/fabrics', requireAuth, async (req, res) => {
  const fabrics = await prisma.fabricOption.findMany({ orderBy: { id: 'asc' } });
  res.json({ fabrics });
});

app.post('/api/admin/fabrics', requireAuth, requirePermission('canManageFabrics'), async (req, res) => {
  const fabric = await prisma.fabricOption.create({ data: req.body });
  res.status(201).json({ fabric });
});

app.patch('/api/admin/fabrics/:id', requireAuth, requirePermission('canManageFabrics'), async (req, res) => {
  const fabric = await prisma.fabricOption.update({
    where: { id: Number(req.params.id) },
    data: req.body,
  });
  res.json({ fabric });
});

app.delete('/api/admin/fabrics/:id', requireAuth, requirePermission('canManageFabrics'), async (req, res) => {
  await prisma.fabricOption.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
});

app.get('/api/admin/designs', requireAuth, async (req, res) => {
  const categories = await prisma.designCategory.findMany({
    orderBy: { code: 'asc' },
    include: { items: { orderBy: { number: 'asc' } } },
  });
  res.json({ categories });
});

app.post('/api/admin/design-categories', requireAuth, requirePermission('canManageDesigns'), async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  if (!code) return res.status(400).json({ error: 'يرجى كتابة رمز الخانة مثل B أو C.' });
  const cat = await prisma.designCategory.create({
    data: { code, name: req.body.name || `المجموعة ${code}`, maxItems: 100 },
  });
  res.status(201).json({ category: cat });
});

app.post('/api/admin/designs', requireAuth, requirePermission('canManageDesigns'), upload.single('image'), async (req, res) => {
  try {
    const categoryId = Number(req.body.categoryId);
    const category = await prisma.designCategory.findUnique({
      where: { id: categoryId },
      include: { items: true },
    });
    if (!category) return res.status(404).json({ error: 'الخانة غير موجودة.' });
    if (category.items.length >= category.maxItems) {
      return res.status(400).json({ error: `تم الوصول للحد الأقصى (${category.maxItems} رسمة) في الخانة ${category.code}.` });
    }
    if (!req.file) return res.status(400).json({ error: 'يرجى رفع صورة الرسمة.' });

    const maxNumber = category.items.reduce((max, item) => Math.max(max, item.number), 0);
    const design = await prisma.designItem.create({
      data: {
        categoryId,
        number: maxNumber + 1,
        title: req.body.title || `رسمة ${category.code}-${maxNumber + 1}`,
        imageUrl: `/uploads/${req.file.filename}`,
      },
    });
    res.status(201).json({ design });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/designs/:id', requireAuth, requirePermission('canManageDesigns'), async (req, res) => {
  await prisma.designItem.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
});

app.get('/api/admin/fields', requireAuth, async (req, res) => {
  const fields = await prisma.customField.findMany({ orderBy: { orderIndex: 'asc' } });
  res.json({ fields });
});

app.post('/api/admin/fields', requireAuth, requirePermission('canEditFields'), async (req, res) => {
  const { target, label, fieldType, options, extraPrice, isRequired } = req.body;
  const fieldKey = `custom_${Date.now()}`;
  const field = await prisma.customField.create({
    data: {
      target,
      label,
      fieldKey,
      fieldType: fieldType || 'TEXT',
      optionsJson: options ? JSON.stringify(options) : null,
      extraPrice: Number(extraPrice || 0),
      isRequired: Boolean(isRequired),
    },
  });
  res.status(201).json({ field });
});

app.patch('/api/admin/fields/:id', requireAuth, requirePermission('canEditFields'), async (req, res) => {
  const data = { ...req.body };
  if (data.options) {
    data.optionsJson = JSON.stringify(data.options);
    delete data.options;
  }
  const field = await prisma.customField.update({
    where: { id: Number(req.params.id) },
    data,
  });
  res.json({ field });
});

app.delete('/api/admin/fields/:id', requireAuth, requirePermission('canEditFields'), async (req, res) => {
  await prisma.customField.delete({ where: { id: Number(req.params.id) } });
  res.json({ deleted: true });
});

app.put('/api/admin/settings', requireAuth, requirePermission('canManageSettings'), async (req, res) => {
  const { siteTitle } = req.body;
  const updated = await prisma.systemConfig.update({
    where: { id: 1 },
    data: { siteTitle },
  });
  res.json({ siteTitle: updated.siteTitle });
});

app.get('/api/admin/orders', requireAuth, requirePermission('canViewOrders'), async (req, res) => {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
  res.json({
    orders: orders.map((o) => ({
      ...o,
      details: JSON.parse(o.detailsJson),
    })),
  });
});

app.patch('/api/admin/orders/:id', requireAuth, requirePermission('canViewOrders'), async (req, res) => {
  const updated = await prisma.order.update({
    where: { id: Number(req.params.id) },
    data: { status: req.body.status },
  });
  res.json({ order: updated });
});

const clientDist = path.join(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(clientDist, 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});