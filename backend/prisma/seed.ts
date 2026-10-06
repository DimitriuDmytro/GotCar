import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting GodCar database seed...');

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
      phone: '+380 67 111 22 33',
      whatsapp: 'https://wa.me/380671112233',
      viber: 'viber://chat?number=%2B380671112233',
      telegram: 'https://t.me/gotcarofficial',
      instagram: 'https://www.instagram.com/gotcar.official',
      email: 'info@gotcar.ua',
      address: 'м. Київ, вул. Автомобільна, 1 (Автохаб GotCar)',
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

  // 3. Admin & User
  const adminPassword = process.env.ADMIN_PASSWORD || 'GodCarAdmin2026!';
  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  const adminUser = await prisma.user.create({
    data: {
      email: process.env.ADMIN_EMAIL || 'admin@godcar.ua',
      passwordHash: adminPasswordHash,
      phone: '+380671112233',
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

  const demoUserPasswordHash = await bcrypt.hash('UserGodCar2026!', 10);
  const demoUser = await prisma.user.create({
    data: {
      email: 'user@godcar.ua',
      passwordHash: demoUserPasswordHash,
      phone: '+380501234567',
      role: 'USER',
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      profile: {
        create: {
          firstName: 'Олександр',
          lastName: 'Коваленко',
          city: 'Київ',
        },
      },
    },
  });

  console.log(`✅ Users created: Admin (${adminUser.email}), Demo User (${demoUser.email})`);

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

  const brandMap = new Map<string, any>();
  const modelMap = new Map<string, any>();

  for (const b of brandsData) {
    const brand = await prisma.brand.create({
      data: {
        name: b.name,
        slug: b.slug,
        isPopular: b.isPopular,
        logoUrl: b.logoUrl,
      },
    });
    brandMap.set(b.name, brand);

    for (const m of b.models) {
      const model = await prisma.model.create({
        data: {
          brandId: brand.id,
          name: m,
          slug: m.toLowerCase().replace(/\s+/g, '-'),
        },
      });
      modelMap.set(`${b.name}-${m}`, model);
    }
  }

  console.log(`✅ Seeded ${brandsData.length} brands and their models.`);

  // 5. High-quality Listings
  const listingsData = [
    {
      title: 'BMW X5 xDrive40i M Sport 2022',
      slug: 'bmw-x5-xdrive40i-m-sport-2022-god101',
      brand: 'BMW',
      model: 'X5',
      year: 2022,
      priceUsd: 48000,
      priceUah: 1992000,
      mileage: 42000,
      bodyType: 'SUV',
      fuelType: 'Бензин',
      engineVolume: '3.0',
      enginePower: 340,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Чорний сапфір',
      city: 'Київ',
      region: 'Київська обл.',
      vin: 'WBAJU8100N0V12345',
      vinVerified: true,
      description: 'Офіційний автомобіль в ідеальному стані. Повний заводський M Sport пакет, адаптивна пневмопідвіска, лазерні фари BMW Laserlight, панорамний скляний дах Sky Lounge, преміальна акустика Harman Kardon, кругові камери 360, безключовий доступ, дотяжки дверей. Автомобіль повністю обслуговувався виключно на офіційному дилері BMW.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 1420,
      contactClicksCount: 38,
      sharesCount: 12,
      photos: [
        'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1556189250-72ba954cfc2b?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Mercedes-Benz GLE 400d 4MATIC Coupe 2021',
      slug: 'mercedes-benz-gle-400d-4matic-coupe-2021-god102',
      brand: 'Mercedes-Benz',
      model: 'GLE-Class',
      year: 2021,
      priceUsd: 62500,
      priceUah: 2593750,
      mileage: 55000,
      bodyType: 'Coupe',
      fuelType: 'Дизель',
      engineVolume: '2.9',
      enginePower: 330,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Сірий селеніт',
      city: 'Львів',
      region: 'Львівська обл.',
      vin: 'W1N1673231A987654',
      vinVerified: true,
      description: 'Купеподібний позашляховик у максимальній комплектації AMG Line. Пневмопідвіска AIRMATIC, преміум-аудіо Burmester Surround, вентиляція та підігрів усіх сидінь, матричні фари MULTIBEAM LED, панорама, проекція на лобове скло, Apple CarPlay / Android Auto. Без жодного підкрасу.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 980,
      contactClicksCount: 29,
      sharesCount: 9,
      photos: [
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Porsche Cayenne GTS Coupe 2022',
      slug: 'porsche-cayenne-gts-coupe-2022-god103',
      brand: 'Porsche',
      model: 'Cayenne',
      year: 2022,
      priceUsd: 95000,
      priceUah: 3942500,
      mileage: 28000,
      bodyType: 'SUV',
      fuelType: 'Бензин',
      engineVolume: '4.0',
      enginePower: 460,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Крейда (Chalk)',
      city: 'Київ',
      region: 'Київська обл.',
      vin: 'WP1AA2AY5NDA12345',
      vinVerified: true,
      description: 'Легендарний Porsche Cayenne GTS з бітурбованим V8 4.0L. Спортивна вихлопна система з чорними насадками, керамічні гальма PCCB, пакет Sport Chrono, адаптивні спортивні сидіння 18-позиційні з памʼяттю, стеля Alcantara, преміум аудіо BOSE. На офіційній гарантії Porsche Approved.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 2150,
      contactClicksCount: 64,
      sharesCount: 31,
      photos: [
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Audi Q8 50 TDI quattro S-Line 2020',
      slug: 'audi-q8-50-tdi-quattro-s-line-2020-god104',
      brand: 'Audi',
      model: 'Q8',
      year: 2020,
      priceUsd: 54000,
      priceUah: 2241000,
      mileage: 68000,
      bodyType: 'SUV',
      fuelType: 'Дизель',
      engineVolume: '3.0',
      enginePower: 286,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Білий металік',
      city: 'Одеса',
      region: 'Одеська обл.',
      vin: 'WAUZZZF15LA054321',
      vinVerified: true,
      description: 'Стильний флагманський кросовер у пакеті S-Line Black Edition. Повнокероване шасі, пневмопідвіска, фари HD Matrix LED, віртуальна панель Audi Virtual Cockpit Plus, контурне підсвічування салону (30 кольорів), подвійне скло з шумоізоляцією, колеса R22.',
      status: 'PUBLISHED',
      isFeatured: false,
      viewsCount: 750,
      contactClicksCount: 18,
      sharesCount: 5,
      photos: [
        'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Tesla Model Y Long Range Dual Motor 2023',
      slug: 'tesla-model-y-long-range-dual-motor-2023-god105',
      brand: 'Tesla',
      model: 'Model Y',
      year: 2023,
      priceUsd: 37500,
      priceUah: 1556250,
      mileage: 19000,
      bodyType: 'SUV',
      fuelType: 'Електро',
      engineVolume: 'Електро',
      enginePower: 384,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Синій перламутр',
      city: 'Дніпро',
      region: 'Дніпропетровська обл.',
      vin: '5YJYGDEF6PA112233',
      vinVerified: true,
      description: 'Європейська версія (CCS2 порт швидкісної зарядки, процесор AMD Ryzen). Повний привід, запас ходу 533 км за циклом WLTP. Безпека та активні асистенти водіння Autopilot 3.0, тепловий насос, подвійне скління, преміум звук з сабвуфером. Стан нового автомобіля.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 1640,
      contactClicksCount: 42,
      sharesCount: 18,
      photos: [
        'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1536700503339-1e4b06520771?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Toyota Land Cruiser 300 3.5 V6 GR Sport 2022',
      slug: 'toyota-land-cruiser-300-3-5-v6-gr-sport-2022-god106',
      brand: 'Toyota',
      model: 'Land Cruiser 300',
      year: 2022,
      priceUsd: 89000,
      priceUah: 3693500,
      mileage: 32000,
      bodyType: 'SUV',
      fuelType: 'Бензин',
      engineVolume: '3.5',
      enginePower: 415,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Чорний перламутр',
      city: 'Харків',
      region: 'Харківська обл.',
      vin: 'JTJHY05J405012345',
      vinVerified: true,
      description: 'Офіційний позашляховик у топовій спецверсії GR Sport з електронною системою стабілізаторів E-KDSS та блокуванням усіх трьох диференціалів. Салон з чорно-бордовою шкірою, аудіосистема JBL Synthesis на 14 динаміків, камери Multi-Terrain Monitor, проекція HUD.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 1890,
      contactClicksCount: 52,
      sharesCount: 22,
      photos: [
        'https://images.unsplash.com/photo-1594502184342-2e12f877aa73?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Lexus RX 350 AWD F-Sport 2021',
      slug: 'lexus-rx-350-awd-f-sport-2021-god107',
      brand: 'Lexus',
      model: 'RX 350',
      year: 2021,
      priceUsd: 44500,
      priceUah: 1846750,
      mileage: 45000,
      bodyType: 'SUV',
      fuelType: 'Бензин',
      engineVolume: '3.5',
      enginePower: 300,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Сріблястий титан',
      city: 'Київ',
      region: 'Київська обл.',
      vin: '2T2BZMCA4MC334455',
      vinVerified: true,
      description: 'Офіційний автомобіль з атмосферним V6 3.5 л, відомим максимальною надійністю. Пакет F-Sport, адаптивна підвіска AVS, сидіння з вираженою бічною підтримкою, камери 360, бездротова зарядка для смартфонів, фари BladeScan LED. Ідеальний стан лакофарбового покриття.',
      status: 'PUBLISHED',
      isFeatured: false,
      viewsCount: 890,
      contactClicksCount: 26,
      sharesCount: 8,
      photos: [
        'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Volkswagen Touareg R-Line 3.0 TDI 2021',
      slug: 'volkswagen-touareg-r-line-3-0-tdi-2021-god108',
      brand: 'Volkswagen',
      model: 'Touareg',
      year: 2021,
      priceUsd: 51000,
      priceUah: 2116500,
      mileage: 58000,
      bodyType: 'SUV',
      fuelType: 'Дизель',
      engineVolume: '3.0',
      enginePower: 286,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Темно-сірий металік',
      city: 'Вінниця',
      region: 'Вінницька обл.',
      vin: 'WVGZZZCRZMD667788',
      vinVerified: true,
      description: 'Офіційний Touareg в оригінальному R-Line виконанні. Пневматична підвіска з регулюванням кліренсу, Innovision Cockpit з величезним дисплеєм 15 дюймів, матричні фари IQ.Light, нічне бачення Night Vision, підрулювання задніх коліс, панорамний дах.',
      status: 'PUBLISHED',
      isFeatured: false,
      viewsCount: 670,
      contactClicksCount: 15,
      sharesCount: 4,
      photos: [
        'https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'BMW M3 Competition M xDrive 2023',
      slug: 'bmw-m3-competition-m-xdrive-2023-god109',
      brand: 'BMW',
      model: 'M3',
      year: 2023,
      priceUsd: 87000,
      priceUah: 3610500,
      mileage: 14000,
      bodyType: 'Sedan',
      fuelType: 'Бензин',
      engineVolume: '3.0',
      enginePower: 510,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Зелений Isle of Man',
      city: 'Київ',
      region: 'Київська обл.',
      vin: 'WBA33AY07P0R99887',
      vinVerified: true,
      description: 'Справжній спортивний болід на кожен день. 510 к.с., розгін 0-100 км/год за 3.5 секунди. Карбонові ковші M Carbon, карбоновий дах, пакет M Driver (максимальна швидкість 290 км/год), вихлоп M Performance, повна бронеплівка з першого дня.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 3100,
      contactClicksCount: 88,
      sharesCount: 45,
      photos: [
        'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Mercedes-Benz G 63 AMG 2021',
      slug: 'mercedes-benz-g-63-amg-2021-god110',
      brand: 'Mercedes-Benz',
      model: 'G-Class',
      year: 2021,
      priceUsd: 175000,
      priceUah: 7262500,
      mileage: 39000,
      bodyType: 'SUV',
      fuelType: 'Бензин',
      engineVolume: '4.0',
      enginePower: 585,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Чорний обсидіан',
      city: 'Київ',
      region: 'Київська обл.',
      vin: 'WDB4632761X776655',
      vinVerified: true,
      description: 'Культовий «Гелендваген» G 63 AMG у стані колекційного авто. Пакет AMG Night II, ексклюзивний шкіряний салон designo Nappa з ромбоподібною прострочкою, спортивна вихлопна система AMG з боковими патрубками, аудіосистема Burmester 3D, камери 360.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 4200,
      contactClicksCount: 110,
      sharesCount: 67,
      photos: [
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Volvo XC90 Recharge T8 Inscription 2022',
      slug: 'volvo-xc90-recharge-t8-inscription-2022-god111',
      brand: 'Volvo',
      model: 'XC90',
      year: 2022,
      priceUsd: 56000,
      priceUah: 2324000,
      mileage: 36000,
      bodyType: 'SUV',
      fuelType: 'Гібрид',
      engineVolume: '2.0',
      enginePower: 455,
      gearbox: 'Автомат',
      driveType: 'Повний',
      color: 'Білий перламутр',
      city: 'Львів',
      region: 'Львівська обл.',
      vin: 'YV4BR0CU7N1554433',
      vinVerified: true,
      description: '7-місний підзаряджаний гібрид (PHEV) з батареєю збільшеної ємності (до 70 км на чистій електриці). Комплектація Inscription: акустика Bowers & Wilkins, кришталевий важіль КПП Orrefors, панорама, вентиляція та масаж передніх крісел, комплекс систем безпеки City Safety.',
      status: 'PUBLISHED',
      isFeatured: false,
      viewsCount: 810,
      contactClicksCount: 22,
      sharesCount: 7,
      photos: [
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
      ],
    },
    {
      title: 'Porsche 911 Carrera 4S (992) 2021',
      slug: 'porsche-911-carrera-4s-992-2021-god112',
      brand: 'Porsche',
      model: '911 Carrera',
      year: 2021,
      priceUsd: 128000,
      priceUah: 5312000,
      mileage: 22000,
      bodyType: 'Coupe',
      fuelType: 'Бензин',
      engineVolume: '3.0',
      enginePower: 450,
      gearbox: 'Робот',
      driveType: 'Повний',
      color: 'GT Silver Metallic',
      city: 'Київ',
      region: 'Київська обл.',
      vin: 'WP0AB2A93MS109876',
      vinVerified: true,
      description: 'Ікона автоспорту в поколінні 992 з повним приводом. Розгін 0-100 за 3.4 сек (Sport Chrono). Спортивний вихлоп, адаптивні матричні фари PDLS Plus, 20/21 Carrera Classic колеса, преміум аудіо BOSE, система підйому передньої осі на нерівностях.',
      status: 'PUBLISHED',
      isFeatured: true,
      viewsCount: 3890,
      contactClicksCount: 94,
      sharesCount: 52,
      photos: [
        'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?w=1200&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&auto=format&fit=crop&q=80',
      ],
    },
  ];

  const createdListings: any[] = [];
  for (const item of listingsData) {
    const brand = brandMap.get(item.brand);
    const model = modelMap.get(`${item.brand}-${item.model}`);

    if (!brand || !model) {
      console.warn(`Could not find brand or model for ${item.brand} ${item.model}`);
      continue;
    }

    const listing = await prisma.listing.create({
      data: {
        slug: item.slug,
        title: item.title,
        brandId: brand.id,
        modelId: model.id,
        year: item.year,
        priceUsd: item.priceUsd,
        priceUah: item.priceUah,
        mileage: item.mileage,
        bodyType: item.bodyType,
        fuelType: item.fuelType,
        engineVolume: item.engineVolume,
        enginePower: item.enginePower,
        gearbox: item.gearbox,
        driveType: item.driveType,
        color: item.color,
        city: item.city,
        region: item.region,
        vin: item.vin,
        vinVerified: item.vinVerified,
        description: item.description,
        status: item.status,
        isFeatured: item.isFeatured,
        viewsCount: item.viewsCount,
        contactClicksCount: item.contactClicksCount,
        sharesCount: item.sharesCount,
        photos: {
          create: item.photos.map((url, idx) => ({
            url,
            isMain: idx === 0,
            order: idx,
          })),
        },
      },
    });

    createdListings.push(listing);
  }

  console.log(`✅ Created ${createdListings.length} rich vehicle listings.`);

  // 6. Connect Favorites & Likes for demo user
  if (createdListings.length > 2) {
    await prisma.favorite.create({
      data: {
        userId: demoUser.id,
        listingId: createdListings[0].id, // BMW X5
      },
    });
    await prisma.favorite.create({
      data: {
        userId: demoUser.id,
        listingId: createdListings[2].id, // Porsche Cayenne
      },
    });
    await prisma.like.create({
      data: {
        userId: demoUser.id,
        listingId: createdListings[0].id,
      },
    });
    await prisma.like.create({
      data: {
        userId: demoUser.id,
        listingId: createdListings[1].id,
      },
    });
    await prisma.like.create({
      data: {
        userId: demoUser.id,
        listingId: createdListings[2].id,
      },
    });
  }

  // 7. Seed Vehicle Submission Requests (for Sell Flow & Admin test)
  await prisma.vehicleSubmissionRequest.create({
    data: {
      userId: demoUser.id,
      name: 'Олександр Коваленко',
      phone: '+380501234567',
      contactMethod: 'TELEGRAM',
      brand: 'BMW',
      model: 'X6',
      year: 2021,
      mileage: 48000,
      price: 59000,
      city: 'Київ',
      vin: 'WBA5U710009876543',
      description: 'Автомобіль у відмінному стані, без ДТП, купувався в офіційного дилера. Комплектація M Sport, чорний салон.',
      status: 'NEW',
    },
  });

  await prisma.vehicleSubmissionRequest.create({
    data: {
      name: 'Дмитро Мельник',
      phone: '+380679876543',
      contactMethod: 'WHATSAPP',
      brand: 'Audi',
      model: 'Q7',
      year: 2022,
      mileage: 38000,
      price: 61000,
      city: 'Львів',
      vin: 'WAUZZZ4M0ND019283',
      description: '3.0 TDI, пневмопідвіска, 7 місць, лазерні фари, один власник.',
      status: 'CONTACTED',
      adminNotes: 'Звʼязався менеджер Андрій, клієнт надіслав додаткові фото в WhatsApp.',
    },
  });

  // 8. Notifications for Demo User
  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      type: 'NEW_MATCH',
      title: 'Знайдено нове авто за вашим збереженим пошуком',
      message: 'BMW X5 xDrive40i M Sport 2022 за $48,000 щойно зʼявився на платформі GodCar.',
      linkUrl: `/cars/${createdListings[0].id}`,
      isRead: false,
    },
  });

  await prisma.notification.create({
    data: {
      userId: demoUser.id,
      type: 'PRICE_DROP',
      title: 'Ціна на збережене авто знизилась!',
      message: 'Ціну на Audi Q8 50 TDI знижено на $2,000. Нова ціна: $54,000.',
      linkUrl: `/cars/${createdListings[3]?.id || createdListings[0].id}`,
      isRead: true,
    },
  });

  // 9. Initial Live Chat Conversation
  const conversation = await prisma.conversation.create({
    data: {
      userId: demoUser.id,
      listingId: createdListings[0].id,
      subject: `Питання щодо ${createdListings[0].title}`,
      lastMessageText: 'Доброго дня! Чи можливий огляд автомобіля на офіційному СТО BMW у Києві?',
      unreadAdminCount: 1,
      unreadUserCount: 0,
      messages: {
        create: [
          {
            senderId: demoUser.id,
            text: 'Доброго дня! Зацікавив цей BMW X5. Чи є сервісна книга та повна історія обслуговування?',
            isRead: true,
          },
          {
            senderId: adminUser.id,
            text: 'Вітаємо! Так, автомобіль обслуговувався виключно на офіційному дилері «АВТ Баварія Київ». Усі акти виконаних робіт у наявності.',
            isRead: true,
          },
          {
            senderId: demoUser.id,
            text: 'Доброго дня! Чи можливий огляд автомобіля на офіційному СТО BMW у Києві?',
            isRead: false,
          },
        ],
      },
    },
  });

  // 10. Audit Log
  await prisma.adminLog.create({
    data: {
      adminId: adminUser.id,
      action: 'ADMIN_PUBLISHED_LISTING',
      entity: 'Listing',
      entityId: createdListings[0].id,
      metadata: JSON.stringify({ title: createdListings[0].title, priceUsd: 48000 }),
    },
  });

  console.log('🏁 GodCar Database Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
