const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const prisma = new PrismaClient();

async function main() {
  const initialPassword = process.env.INITIAL_ADMIN_PASSWORD || 'Admin@US2026!';
  const passwordHash = await bcrypt.hash(initialPassword, 12);

  await prisma.systemConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteTitle: 'نموذج تعبئة طلب',
      firstAdminEmail: process.env.FIRST_ADMIN_EMAIL || 'alnajjarmojaed035@gmail.com',
      adminPasswordHash: passwordHash,
    },
  });

  const ranks = [
    { rank: 'FIRST_ADMIN', canManageSettings: true },
    { rank: 'SECOND_ADMIN', canManageSettings: true },
    { rank: 'ASSISTANT_1', canManageSettings: false },
    { rank: 'ASSISTANT_2', canManageSettings: false },
    { rank: 'ASSISTANT_3', canManageSettings: false },
    { rank: 'ASSISTANT_4', canManageSettings: false },
    { rank: 'ASSISTANT_5', canManageSettings: false },
    { rank: 'ASSISTANT_6', canManageSettings: false },
  ];

  for (const r of ranks) {
    await prisma.rankPermission.upsert({
      where: { rank: r.rank },
      update: {},
      create: {
        rank: r.rank,
        canEditFields: true,
        canManageColors: true,
        canManageDesigns: true,
        canManageFabrics: true,
        canManageGraduation: true,
        canManageSettings: r.canManageSettings,
        canViewOrders: true,
      },
    });
  }

  const existingColors = await prisma.colorOption.count();
  if (existingColors === 0) {
    const defaultColors = [
      { name: 'أحمر', hexCode: '#DC2626', isRainbow: true },
      { name: 'برتقالي', hexCode: '#EA580C', isRainbow: true },
      { name: 'أصفر', hexCode: '#EAB308', isRainbow: true },
      { name: 'أخضر', hexCode: '#16A34A', isRainbow: true },
      { name: 'أزرق', hexCode: '#2563EB', isRainbow: true },
      { name: 'نيلي', hexCode: '#4F46E5', isRainbow: true },
      { name: 'بنفسجي', hexCode: '#9333EA', isRainbow: true },
      { name: 'كحلي', hexCode: '#0B1D3A', isRainbow: false },
      { name: 'أسود', hexCode: '#111827', isRainbow: false },
      { name: 'أبيض', hexCode: '#F9FAFB', isRainbow: false },
    ];
    await prisma.colorOption.createMany({ data: defaultColors });
  }

  await prisma.designCategory.upsert({
    where: { code: 'A' },
    update: {},
    create: {
      code: 'A',
      name: 'المجموعة A',
      maxItems: 100,
    },
  });

  const existingFabrics = await prisma.fabricOption.count();
  if (existingFabrics === 0) {
    await prisma.fabricOption.createMany({
      data: [
        { name: 'جوخ فاخر', description: 'مناسب لجسم الجاكيت (الصدر والظهر)', partTarget: 'BODY' },
        { name: 'جلد صناعي فاخر', description: 'مناسب للأكمام', partTarget: 'SLEEVE' },
        { name: 'قطن مبطن', description: 'مناسب لكامل الجاكيت', partTarget: 'BOTH' },
      ],
    });
  }

  const existingGradFields = await prisma.customField.count({ where: { target: 'GRADUATION' } });
  if (existingGradFields === 0) {
    await prisma.customField.createMany({
      data: [
        { target: 'GRADUATION', label: 'الجامعة / الكلية', fieldKey: 'university', fieldType: 'TEXT', isRequired: true, orderIndex: 1 },
        { target: 'GRADUATION', label: 'التخصص / العبارة المطلوبة على الوشاح', fieldKey: 'sash_text', fieldType: 'TEXT', isRequired: true, orderIndex: 2 },
        { target: 'GRADUATION', label: 'المقاس (الطول)', fieldKey: 'gown_size', fieldType: 'SELECT', optionsJson: JSON.stringify(['S (155-165)', 'M (165-175)', 'L (175-185)', 'XL (185+)']), isRequired: true, orderIndex: 3 },
        { target: 'GRADUATION', label: 'إضافة تطريز إضافي خاص على الوشاح', fieldKey: 'extra_embroidery', fieldType: 'CHECKBOX', extraPrice: 5, isRequired: false, orderIndex: 4 },
      ],
    });
  }

  console.log('SEED_OK');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });