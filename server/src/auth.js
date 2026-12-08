const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const RANK_ORDER = [
  'ASSISTANT_6',
  'ASSISTANT_5',
  'ASSISTANT_4',
  'ASSISTANT_3',
  'ASSISTANT_2',
  'ASSISTANT_1',
  'SECOND_ADMIN',
  'FIRST_ADMIN',
];

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signDeviceToken(device) {
  return jwt.sign(
    { deviceId: device.id, deviceIdentifier: device.deviceIdentifier },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.us_admin_token;
    if (!token) {
      return res.status(401).json({ error: 'غير مصرح بالدخول. يرجى تسجيل الدخول كمسؤول.' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const device = await prisma.adminDevice.findUnique({
      where: { id: decoded.deviceId },
    });

    if (!device || device.deviceIdentifier !== decoded.deviceIdentifier) {
      res.clearCookie('us_admin_token');
      return res.status(401).json({ error: 'تم إخراج هذا الجهاز من النظام.' });
    }

    if (!device.sessionTokenHash || device.sessionTokenHash !== hashToken(token)) {
      res.clearCookie('us_admin_token');
      return res.status(401).json({ error: 'انتهت الجلسة أو تم تسجيل الخروج.' });
    }

    await prisma.adminDevice.update({
      where: { id: device.id },
      data: { lastActiveAt: new Date(), isOnline: true },
    });

    const permissions = await prisma.rankPermission.findUnique({
      where: { rank: device.rank },
    });

    req.device = device;
    req.permissions = permissions || {};
    next();
  } catch (err) {
    res.clearCookie('us_admin_token');
    return res.status(401).json({ error: 'جلسة غير صالحة.' });
  }
}

function requirePermission(permKey) {
  return (req, res, next) => {
    if (!req.device) return res.status(401).json({ error: 'غير مصرح.' });
    if (req.device.rank === 'FIRST_ADMIN') return next();
    if (req.device.rank === 'SECOND_ADMIN' && permKey !== 'FIRST_ADMIN_ONLY') {
      return next();
    }
    if (permKey === 'FIRST_ADMIN_ONLY') {
      return res.status(403).json({ error: 'هذه الصلاحية مخصصة للمدير الأول فقط.' });
    }
    if (permKey === 'MANAGER_ONLY') {
      return res.status(403).json({ error: 'غير مسموح للمساعدين تنفيذ هذا الإجراء.' });
    }
    if (req.permissions && req.permissions[permKey]) {
      return next();
    }
    return res.status(403).json({ error: 'لا تمتلك الصلاحية الكافية لتنفيذ هذا الإجراء.' });
  };
}

module.exports = {
  RANK_ORDER,
  hashToken,
  signDeviceToken,
  requireAuth,
  requirePermission,
};