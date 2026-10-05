import { prisma } from '../prisma.js';
import { ListingsService } from './listings.service.js';
import { TelegramService } from './telegram.service.js';
import { VinCheckService } from './vin.service.js';

export class SubmissionsService {
  static async createSubmission(data: {
    name: string;
    phone: string;
    contactMethod: string;
    brand: string;
    model: string;
    year: number;
    mileage: number;
    price: number;
    city: string;
    vin: string;
    vinData?: any;
    description?: string;
    photos?: string[];
    specs?: any;
    features?: string[];
  }, userId?: string) {
    if (!data.name || !data.phone || !data.brand || !data.model) {
      const err: any = new Error('Будь ласка, заповніть обовʼязкові поля (імʼя, телефон, марка, модель).');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    if (!data.vin || !data.vin.trim()) {
      const err: any = new Error('VIN-код автомобіля обовʼязковий для подання заявки на продаж.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const vinValidation = VinCheckService.validateVin(data.vin);
    if (!vinValidation.valid || !vinValidation.cleanVin) {
      const err: any = new Error(vinValidation.error || 'Некоректний формат VIN-коду (має містити 17 символів без літер I, O, Q).');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const cleanVin = vinValidation.cleanVin;
    let vinDataString: string | null = null;

    if (data.vinData) {
      vinDataString = typeof data.vinData === 'string' ? data.vinData : JSON.stringify(data.vinData);
    } else {
      try {
        const decoded = await VinCheckService.checkVin(cleanVin, userId, {
          brand: data.brand,
          model: data.model,
          year: Number(data.year) || undefined,
        });
        vinDataString = JSON.stringify(decoded);
      } catch (e) {
        // External decoding failure is non-fatal for client submission, but VIN is saved
      }
    }

    let specsString: string | null = null;
    if (data.specs) {
      specsString = typeof data.specs === 'string' ? data.specs : JSON.stringify(data.specs);
    }

    let featuresString: string | null = null;
    if (data.features) {
      featuresString = typeof data.features === 'string' ? data.features : JSON.stringify(data.features);
    }

    const submission = await prisma.vehicleSubmissionRequest.create({
      data: {
        userId: userId || null,
        name: data.name,
        phone: data.phone,
        contactMethod: data.contactMethod || 'TELEGRAM',
        brand: data.brand.trim(),
        model: data.model.trim(),
        year: Number(data.year) || new Date().getFullYear(),
        mileage: Number(data.mileage) || 0,
        price: Number(data.price) || 0,
        city: data.city || 'Київ',
        vin: cleanVin,
        vinVerified: false,
        vinData: vinDataString,
        description: data.description || '',
        photos: data.photos ? JSON.stringify(data.photos) : null,
        specs: specsString,
        features: featuresString,
        status: 'NEW',
      },
    });

    // Send instant alert to admin Telegram bot
    TelegramService.sendNewSubmissionNotification(submission).catch(() => {});

    return submission;
  }

  static async getSubmissions(filters: { status?: string; page?: number; limit?: number }) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters.status && filters.status !== 'undefined' && filters.status !== 'ALL' && filters.status !== '') {
      where.status = filters.status;
    }

    const [total, items] = await Promise.all([
      prisma.vehicleSubmissionRequest.count({ where }),
      prisma.vehicleSubmissionRequest.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, email: true, phone: true } } },
      }),
    ]);

    return {
      items: items.map((item) => {
        let parsedSpecs: any = null;
        let parsedFeatures: string[] = [];
        try {
          if (item.specs) parsedSpecs = JSON.parse(item.specs);
        } catch {}
        try {
          if (item.features) parsedFeatures = JSON.parse(item.features);
        } catch {}

        return {
          ...item,
          parsedPhotos: item.photos ? JSON.parse(item.photos) : [],
          parsedSpecs,
          parsedFeatures,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getById(id: string) {
    const submission = await prisma.vehicleSubmissionRequest.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!submission) {
      const err: any = new Error('Заявку не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    let parsedSpecs: any = null;
    let parsedFeatures: string[] = [];
    try {
      if (submission.specs) parsedSpecs = JSON.parse(submission.specs);
    } catch {}
    try {
      if (submission.features) parsedFeatures = JSON.parse(submission.features);
    } catch {}

    return {
      ...submission,
      parsedPhotos: submission.photos ? JSON.parse(submission.photos) : [],
      parsedSpecs,
      parsedFeatures,
    };
  }

  static async updateStatus(id: string, status: string, adminNotes?: string) {
    return prisma.vehicleSubmissionRequest.update({
      where: { id },
      data: {
        status,
        ...(adminNotes !== undefined ? { adminNotes } : {}),
      },
    });
  }

  static async convertToDraftListing(id: string, adminId: string) {
    const sub = await this.getById(id);

    // Try finding matching brand and model in database
    const allBrands = await prisma.brand.findMany({ include: { models: true } });
    const brand = allBrands.find(
      (b) => b.name.toLowerCase() === sub.brand.toLowerCase() || b.slug.toLowerCase() === sub.brand.toLowerCase()
    );

    let model = null;
    if (brand) {
      model = brand.models.find(
        (m) => m.name.toLowerCase() === sub.model.toLowerCase() || m.slug.toLowerCase() === sub.model.toLowerCase()
      );
    }

    // Mark submission IN_PROGRESS
    await prisma.vehicleSubmissionRequest.update({
      where: { id },
      data: { status: 'IN_PROGRESS' },
    });

    return {
      submissionId: sub.id,
      brandId: brand?.id || '',
      brandName: sub.brand,
      modelId: model?.id || '',
      modelName: sub.model,
      year: sub.year,
      mileage: sub.mileage,
      priceUsd: sub.price,
      city: sub.city,
      vin: sub.vin || '',
      vinData: sub.vinData || null,
      description: sub.description || '',
      photos: sub.parsedPhotos || [],
      specs: sub.parsedSpecs || null,
      features: sub.parsedFeatures || [],
    };
  }

  static async publishSubmissionDirect(id: string, adminId: string) {
    const sub = await this.getById(id);

    // Find brand or create fallback
    let brand = await prisma.brand.findFirst({
      where: { name: { contains: sub.brand } },
    });
    if (!brand) {
      brand = await prisma.brand.findFirst();
    }

    let model = null;
    if (brand) {
      model = await prisma.model.findFirst({
        where: { brandId: brand.id, name: { contains: sub.model } },
      });
      if (!model) {
        model = await prisma.model.findFirst({ where: { brandId: brand.id } });
      }
    }

    if (!brand || !model) {
      const err: any = new Error('Не знайдено відповідної марки чи моделі в системі.');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
    }

    const defaultCarPhoto = 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=1200';
    let validPhotos = sub.parsedPhotos.filter((p: string) => p && !p.startsWith('blob:'));
    if (validPhotos.length === 0) {
      validPhotos = [defaultCarPhoto];
    }

    const subSpecs = sub.parsedSpecs || {};

    // Create the listing with PUBLISHED status using client-provided technical specs
    const listing = await ListingsService.createListing(
      {
        title: `${sub.brand} ${sub.model} ${sub.year}`,
        brandId: brand.id,
        modelId: model.id,
        year: sub.year,
        month: subSpecs.month ? Number(subSpecs.month) : null,
        priceUsd: sub.price,
        mileage: sub.mileage,
        bodyType: subSpecs.bodyType || 'SUV',
        fuelType: subSpecs.fuelType || 'Бензин',
        engineVolume: subSpecs.engineVolume || '3.0',
        enginePower: subSpecs.enginePower ? Number(subSpecs.enginePower) : 300,
        enginePowerKw: subSpecs.enginePowerKw ? Number(subSpecs.enginePowerKw) : null,
        engineType: subSpecs.engineType || null,
        cylindersCount: subSpecs.cylindersCount ? Number(subSpecs.cylindersCount) : null,
        aspiration: subSpecs.aspiration || null,
        hybridType: subSpecs.hybridType || null,
        fuelConsumptionCity: subSpecs.fuelConsumptionCity ? Number(subSpecs.fuelConsumptionCity) : null,
        fuelConsumptionHighway: subSpecs.fuelConsumptionHighway ? Number(subSpecs.fuelConsumptionHighway) : null,
        fuelConsumptionCombined: subSpecs.fuelConsumptionCombined ? Number(subSpecs.fuelConsumptionCombined) : null,
        ecoStandard: subSpecs.ecoStandard || null,
        gearbox: subSpecs.gearbox || 'Автомат',
        gearsCount: subSpecs.gearsCount ? Number(subSpecs.gearsCount) : null,
        driveType: subSpecs.driveType || 'Повний (AWD/4WD)',
        doorsCount: subSpecs.doorsCount ? Number(subSpecs.doorsCount) : null,
        seatsCount: subSpecs.seatsCount ? Number(subSpecs.seatsCount) : null,
        condition: subSpecs.condition || 'Ідеальний',
        originCountry: subSpecs.originCountry || null,
        firstRegistrationCountry: subSpecs.firstRegistrationCountry || null,
        ownersCount: subSpecs.ownersCount ? Number(subSpecs.ownersCount) : null,
        hasAccident: !!subSpecs.hasAccident,
        accidentDescription: subSpecs.accidentDescription || null,
        technicalCondition: subSpecs.technicalCondition || null,
        isCustomsCleared: subSpecs.isCustomsCleared !== undefined ? !!subSpecs.isCustomsCleared : true,
        hasServiceBook: !!subSpecs.hasServiceBook,
        features: sub.parsedFeatures || [],
        color: subSpecs.color || 'Не вказано',
        city: sub.city === 'Xthysdws' ? 'Чернівці' : sub.city,
        region: subSpecs.region || 'Київська обл.',
        vin: sub.vin,
        vinVerified: true,
        vinData: sub.vinData || null,
        description: sub.description || 'Офіційний перевірений автомобіль.',
        status: 'PUBLISHED',
        photos: validPhotos,
      },
      adminId
    );

    // Update submission status to PUBLISHED, verified, and link createdListingId
    await prisma.vehicleSubmissionRequest.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        vinVerified: true,
        createdListingId: listing.id,
        adminNotes: `Опубліковано як оголошення #${listing.id}`,
      },
    });

    return listing;
  }

  static async deleteSubmission(id: string, adminId: string, deleteLinkedListing = true) {
    const sub = await prisma.vehicleSubmissionRequest.findUnique({ where: { id } });
    if (!sub) {
      const err: any = new Error('Заявку не знайдено.');
      err.isCustomUserFacing = true;
      err.statusCode = 404;
      throw err;
    }

    // If there is an associated createdListingId and deleteLinkedListing is true
    if (sub.createdListingId && deleteLinkedListing) {
      try {
        await prisma.listing.delete({ where: { id: sub.createdListingId } });
      } catch (e) {
        // If listing was already deleted, ignore error
      }
    }

    await prisma.vehicleSubmissionRequest.delete({ where: { id } });

    await prisma.adminLog.create({
      data: {
        adminId,
        action: 'ADMIN_DELETED_SUBMISSION',
        entity: 'VehicleSubmissionRequest',
        entityId: id,
        metadata: JSON.stringify({ brand: sub.brand, model: sub.model, name: sub.name, price: sub.price }),
      },
    });

    return { success: true };
  }
}
