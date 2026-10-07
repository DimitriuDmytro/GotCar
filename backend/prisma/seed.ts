import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting GodCar clean production database seed...');

  // 1. Clean existing records in reverse dependency order
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.savedSearch.deleteMany();
  await prisma.comparison.deleteMany();
  await prisma.like.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.listingView.deleteMany();
  await prisma.report.deleteMany();
  await prisma.review.deleteMany();
  await prisma.listingPhoto.deleteMany();
  await prisma.listingVideo.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.vehicleSubmissionRequest.deleteMany();
  await prisma.adminLog.deleteMany();
  await prisma.generation.deleteMany();
  await prisma.model.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.contactSettings.deleteMany();
  await prisma.siteSettings.deleteMany();

  // 2. Settings
  await prisma.contactSettings.create({
    data: {
      id: 'default',
      phone: '+380 99 491 42 88',
      whatsapp: 'https://wa.me/380994914288',
      viber: 'viber://chat?number=%2B380994914288',
      telegram: 'https://t.me/gotcarofficial',
      instagram: 'https://www.instagram.com/gotcar.official',
      threads: 'https://www.threads.net/@gotcar.official',
      email: 'gotcarofficial@gmail.com',
      address: '',
      workingHours: 'Пн-Сб: 09:00 - 20:00, Нд: 10:00 - 18:00',
    },
  });

  await prisma.siteSettings.create({
    data: {
      id: 'default',
      heroTitle: 'Знайди автомобіль своєї мрії',
      heroSubtitle: 'Переглядай перевірені пропозиції та знаходь авто без зайвих складнощів.',
      usdToUahRate: 41.5,
      eurToUsdRate: 1.08,
    },
  });

  // 3. Admin User
  const adminPassword = process.env.ADMIN_PASSWORD || 'GodCarAdmin2026!';
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const adminUser = await prisma.user.create({
    data: {
      email: process.env.ADMIN_EMAIL || 'admin@gotcar.ua',
      passwordHash: adminPasswordHash,
      phone: '+380994914288',
      role: 'ADMIN',
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      profile: {
        create: {
          firstName: 'Головний',
          lastName: 'Адміністратор',
          city: 'Київ',
        },
      },
    },
  });

  console.log(`✅ Admin created: (${adminUser.email})`);

  // 4. Brands & Models
  const brandsData = [
    {
      name: 'BMW',
      slug: 'bmw',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1555353540-64580b51c258?w=100&auto=format&fit=crop&q=80',
      models: ['X5', 'X6', 'X7', 'M3', 'M5', '3 Series', '5 Series'],
    },
    {
      name: 'Mercedes-Benz',
      slug: 'mercedes-benz',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=100&auto=format&fit=crop&q=80',
      models: ['GLE-Class', 'GLS-Class', 'E-Class', 'S-Class', 'G-Class', 'C-Class'],
    },
    {
      name: 'Audi',
      slug: 'audi',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=100&auto=format&fit=crop&q=80',
      models: ['Q7', 'Q8', 'RS6', 'A6', 'e-tron GT', 'Q5'],
    },
    {
      name: 'Porsche',
      slug: 'porsche',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=100&auto=format&fit=crop&q=80',
      models: ['Cayenne', 'Panamera', '911 Carrera', 'Macan', 'Taycan'],
    },
    {
      name: 'Tesla',
      slug: 'tesla',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=100&auto=format&fit=crop&q=80',
      models: ['Model Y', 'Model 3', 'Model S', 'Model X'],
    },
    {
      name: 'Toyota',
      slug: 'toyota',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1629897048514-3dd7414fe72a?w=100&auto=format&fit=crop&q=80',
      models: ['Land Cruiser 300', 'RAV4', 'Camry', 'Prado 150'],
    },
    {
      name: 'Lexus',
      slug: 'lexus',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=100&auto=format&fit=crop&q=80',
      models: ['RX 350', 'LX 600', 'ES 250', 'GX 460'],
    },
    {
      name: 'Volkswagen',
      slug: 'volkswagen',
      isPopular: true,
      logoUrl: 'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=100&auto=format&fit=crop&q=80',
      models: ['Touareg', 'Tiguan', 'Golf GTI', 'Passat'],
    },
    {
      name: 'Volvo',
      slug: 'volvo',
      isPopular: false,
      models: ['XC90', 'XC60', 'S90'],
    },
    {
      name: 'Ford',
      slug: 'ford',
      isPopular: false,
      models: ['Mustang', 'Explorer', 'F-150'],
    },
    {
      name: 'Honda',
      slug: 'honda',
      isPopular: false,
      models: ['CR-V', 'Civic', 'Accord'],
    },
    {
      name: 'Hyundai',
      slug: 'hyundai',
      isPopular: false,
      models: ['Tucson', 'Santa Fe', 'Ioniq 5'],
    },
    {
      name: 'Kia',
      slug: 'kia',
      isPopular: false,
      models: ['Sportage', 'Sorento', 'EV6'],
    },
    {
      name: 'Skoda',
      slug: 'skoda',
      isPopular: false,
      models: ['Kodiaq', 'Octavia', 'Superb'],
    },
    {
      name: 'Nissan',
      slug: 'nissan',
      isPopular: false,
      models: ['Qashqai', 'X-Trail', 'Patrol'],
    },
    {
      name: 'Mazda',
      slug: 'mazda',
      isPopular: false,
      models: ['CX-5', 'CX-90', 'Mazda 6'],
    },
  ];

  for (const b of brandsData) {
    const brand = await prisma.brand.create({
      data: {
        name: b.name,
        slug: b.slug,
        isPopular: b.isPopular,
        logoUrl: b.logoUrl,
      },
    });

    for (const m of b.models) {
      await prisma.model.create({
        data: {
          brandId: brand.id,
          name: m,
          slug: m.toLowerCase().replace(/\s+/g, '-'),
        },
      });
    }
  }

  console.log(`✅ Seeded ${brandsData.length} brands and their models.`);
  console.log('🏁 GotCar clean production database setup completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
