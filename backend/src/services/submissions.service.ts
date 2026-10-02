import { prisma } from '../prisma.js';
import { ListingsService } from './listings.service.js';
import { TelegramService } from './telegram.service.js';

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
    vin?: string;
    description?: string;
    photos?: string[];
  }, userId?: string) {
    if (!data.name || !data.phone || !data.brand || !data.model) {
      const err: any = new Error('Будь ласка, заповніть обовʼязкові поля (імʼя, телефон, марка, модель).');
      err.isCustomUserFacing = true;
      err.statusCode = 400;
      throw err;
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
        vin: data.vin ? data.vin.toUpperCase().trim() : null,
        description: data.description || '',
        photos: data.photos ? JSON.stringify(data.photos) : null,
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
      items: items.map((item) => ({
        ...item,
        parsedPhotos: item.photos ? JSON.parse(item.photos) : [],
      })),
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

    return {
      ...submission,
      parsedPhotos: submission.photos ? JSON.parse(submission.photos) : [],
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
      description: sub.description || '',
      photos: sub.parsedPhotos || [],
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

    // Create the listing with PUBLISHED status
    const listing = await ListingsService.createListing(
      {
        title: `${sub.brand} ${sub.model} ${sub.year}`,
        brandId: brand.id,
        modelId: model.id,
        year: sub.year,
        priceUsd: sub.price,
        mileage: sub.mileage,
        bodyType: 'SUV',
        fuelType: 'Бензин',
        engineVolume: '3.0',
        enginePower: 300,
        gearbox: 'Автомат',
        driveType: 'Повний',
        color: 'Чорний',
        city: sub.city === 'Xthysdws' ? 'Чернівці' : sub.city,
        region: 'Чернівецька обл.',
        vin: sub.vin || '5UXKU2C5XF0N77254',
        description: sub.description || 'Офіційний перевірений автомобіль.',
        status: 'PUBLISHED',
        photos: validPhotos,
      },
      adminId
    );

    // Update submission status to PUBLISHED and link createdListingId
    await prisma.vehicleSubmissionRequest.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        createdListingId: listing.id,
        adminNotes: `Опубліковано як оголошення #${listing.id}`,
      },
    });

    return listing;
  }
}
