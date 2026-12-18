'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Car,
  PlusCircle,
  UploadCloud,
  CheckCircle,
  Trash2,
  Star,
  ArrowLeft,
  Sparkles,
  Video,
  Crop,
  Flame,
  Zap,
  Heart,
  Eye,
  ShieldCheck,
  AlertTriangle,
  FileCheck2,
  Settings,
  Layers,
  Clock,
  Compass,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  GripVertical,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';
import { CAR_FEATURE_CATEGORIES } from '@/lib/carOptions';
import { ACCEPTED_IMAGE_TYPES, processFilesWithHeicSupport } from '@/lib/imageUtils';
import {
  normalizeBodyType,
  normalizeGearbox,
  normalizeDriveType,
  normalizeFuelType,
  normalizeAspiration,
  normalizeCondition,
} from '@/lib/carNormalizers';
import { findBestMatchingModel } from '@/lib/brandModelNormalizer';
import { MarketPriceWidget } from '@/components/admin/MarketPriceWidget';

function CreateListingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Brands & Models
  const [brands, setBrands] = useState<any[]>([]);

  // 1. Basic Information
  const [brandId, setBrandId] = useState(searchParams.get('brandId') || '');
  const [modelId, setModelId] = useState(searchParams.get('modelId') || '');
  const [year, setYear] = useState(searchParams.get('year') || '');
  const [month, setMonth] = useState(searchParams.get('month') || '');
  const [bodyType, setBodyType] = useState(normalizeBodyType(searchParams.get('bodyType')) || '');
  const [color, setColor] = useState(searchParams.get('color') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [region, setRegion] = useState(searchParams.get('region') || '');

  // 2. Engine & Fuel System
  const [fuelType, setFuelType] = useState(normalizeFuelType(searchParams.get('fuelType')) || '');
  const [engineType, setEngineType] = useState(searchParams.get('engineType') || '');
  const [engineVolume, setEngineVolume] = useState(searchParams.get('engineVolume') || '');
  const [enginePower, setEnginePower] = useState(searchParams.get('enginePower') || '');
  const [enginePowerKw, setEnginePowerKw] = useState(searchParams.get('enginePowerKw') || '');
  const [cylindersCount, setCylindersCount] = useState(searchParams.get('cylindersCount') || '');
  const [aspiration, setAspiration] = useState(normalizeAspiration(searchParams.get('aspiration')) || '');
  const [hybridType, setHybridType] = useState(searchParams.get('hybridType') || '');
  const [fuelConsumptionCity, setFuelConsumptionCity] = useState(searchParams.get('fuelConsumptionCity') || '');
  const [fuelConsumptionHighway, setFuelConsumptionHighway] = useState(searchParams.get('fuelConsumptionHighway') || '');
  const [fuelConsumptionCombined, setFuelConsumptionCombined] = useState(searchParams.get('fuelConsumptionCombined') || '');
  const [ecoStandard, setEcoStandard] = useState(searchParams.get('ecoStandard') || '');

  // 3. Transmission & Drivetrain
  const [gearbox, setGearbox] = useState(normalizeGearbox(searchParams.get('gearbox')) || '');
  const [gearsCount, setGearsCount] = useState(searchParams.get('gearsCount') || '');
  const [driveType, setDriveType] = useState(normalizeDriveType(searchParams.get('driveType')) || '');

  // 4. Body & Interior
  const [doorsCount, setDoorsCount] = useState(searchParams.get('doorsCount') || '');
  const [seatsCount, setSeatsCount] = useState(searchParams.get('seatsCount') || '');
  const [condition, setCondition] = useState(normalizeCondition(searchParams.get('condition')) || '');

  // 5. History & Origin
  const [originCountry, setOriginCountry] = useState(searchParams.get('originCountry') || '');
  const [firstRegistrationCountry, setFirstRegistrationCountry] = useState(searchParams.get('firstRegistrationCountry') || '');
  const [ownersCount, setOwnersCount] = useState(searchParams.get('ownersCount') || '');
  const [hasAccident, setHasAccident] = useState(searchParams.get('hasAccident') === 'true');
  const [accidentDescription, setAccidentDescription] = useState(searchParams.get('accidentDescription') || '');
  const [technicalCondition, setTechnicalCondition] = useState(searchParams.get('technicalCondition') || '');
  const [isCustomsCleared, setIsCustomsCleared] = useState(searchParams.get('isCustomsCleared') !== 'false');
  const [hasServiceBook, setHasServiceBook] = useState(searchParams.get('hasServiceBook') === 'true');

  // 6. VIN Verification
  const [vin, setVin] = useState(searchParams.get('vin') || '');
  const [vinVerified, setVinVerified] = useState(searchParams.get('vinVerified') === 'true');
  const [vinData, setVinData] = useState<any>(null);
  const [vinDefinedSpecs, setVinDefinedSpecs] = useState<any[]>([]);
  const [vinUndefinedSpecs, setVinUndefinedSpecs] = useState<any[]>([]);
  const [vinDiscrepancies, setVinDiscrepancies] = useState<any[]>([]);
  const [isDecodingVin, setIsDecodingVin] = useState(false);
  const [vinMessage, setVinMessage] = useState<string | null>(null);

  // 7. Equipment & Features (Multi-select)
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>(() => {
    try {
      const qf = searchParams.get('features');
      if (qf) {
        const parsed = JSON.parse(qf);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  });

  // 8. Price, Marketing & Media
  const [priceUsd, setPriceUsd] = useState(searchParams.get('priceUsd') || '');
  const [isPriceNegotiable, setIsPriceNegotiable] = useState(true);
  const [mileage, setMileage] = useState(searchParams.get('mileage') || '');
  const [description, setDescription] = useState(searchParams.get('description') || '');
  const submissionId = searchParams.get('submissionId');

  // Marketing Booster
  const [isBoostEnabled, setIsBoostEnabled] = useState(false);
  const [oldPriceUsd, setOldPriceUsd] = useState('');
  const [badge, setBadge] = useState('');
  const [isHot, setIsHot] = useState(false);
  const [isFeatured, setIsFeatured] = useState(false);
  const [boostLikes, setBoostLikes] = useState('0');
  const [viewsCount, setViewsCount] = useState('0');
  const [viewersNow, setViewersNow] = useState('');
  const [discountUntil, setDiscountUntil] = useState('');

  // Photos
  const [photoUrls, setPhotoUrls] = useState<string[]>(() => {
    try {
      const qPhotos = searchParams.get('photos');
      if (qPhotos) {
        const parsed = JSON.parse(qPhotos);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter((u: string) => u && !u.startsWith('blob:'));
          if (clean.length > 0) return clean;
        }
      }
    } catch {}
    return [];
  });
  const [newPhotoInput, setNewPhotoInput] = useState('');
  const [mainPhotoIdx, setMainPhotoIdx] = useState(0);
  const [editingPhotoIdx, setEditingPhotoIdx] = useState<number | null>(null);

  // Video
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [newVideoInput, setNewVideoInput] = useState('');
  const [isVideoUploading, setIsVideoUploading] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync photos & submission data
  useEffect(() => {
    const qPhotos = searchParams.get('photos');
    if (qPhotos) {
      try {
        const parsed = JSON.parse(qPhotos);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter((u: string) => u && !u.startsWith('blob:'));
          if (clean.length > 0) setPhotoUrls(clean);
        }
      } catch {}
    }

    if (submissionId) {
      api.adminGetSubmissionById(submissionId).then((res) => {
        if (res.success && res.submission) {
          const sub = res.submission;
          if (!qPhotos) {
            const subPhotos = sub.parsedPhotos?.filter((u: string) => u && !u.startsWith('blob:')) || [];
            if (subPhotos.length > 0) setPhotoUrls(subPhotos);
          }
          if (sub.vin) setVin(sub.vin);
          if (sub.vinVerified !== undefined) setVinVerified(Boolean(sub.vinVerified));
          if (sub.year) setYear(String(sub.year));
          if (sub.price) setPriceUsd(String(sub.price));
          if (sub.mileage) setMileage(String(sub.mileage));
          if (sub.city) setCity(sub.city);
          if (sub.description) setDescription(sub.description);

          if (sub.parsedSpecs) {
            const sp = sub.parsedSpecs;
            if (sp.fuelType) setFuelType(normalizeFuelType(sp.fuelType));
            if (sp.engineType) setEngineType(sp.engineType);
            if (sp.engineVolume) setEngineVolume(sp.engineVolume);
            if (sp.enginePower) setEnginePower(String(sp.enginePower));
            if (sp.enginePowerKw) setEnginePowerKw(String(sp.enginePowerKw));
            if (sp.cylindersCount) setCylindersCount(String(sp.cylindersCount));
            if (sp.aspiration) setAspiration(normalizeAspiration(sp.aspiration));
            if (sp.hybridType) setHybridType(sp.hybridType);
            if (sp.fuelConsumptionCity) setFuelConsumptionCity(String(sp.fuelConsumptionCity));
            if (sp.fuelConsumptionHighway) setFuelConsumptionHighway(String(sp.fuelConsumptionHighway));
            if (sp.fuelConsumptionCombined) setFuelConsumptionCombined(String(sp.fuelConsumptionCombined));
            if (sp.ecoStandard) setEcoStandard(sp.ecoStandard);
            if (sp.gearbox) setGearbox(normalizeGearbox(sp.gearbox));
            if (sp.gearsCount) setGearsCount(String(sp.gearsCount));
            if (sp.driveType) setDriveType(normalizeDriveType(sp.driveType));
            if (sp.bodyType) setBodyType(normalizeBodyType(sp.bodyType));
            if (sp.color) setColor(sp.color);
            if (sp.region) setRegion(sp.region);
            if (sp.month) setMonth(String(sp.month));
            if (sp.doorsCount) setDoorsCount(String(sp.doorsCount));
            if (sp.seatsCount) setSeatsCount(String(sp.seatsCount));
            if (sp.condition) setCondition(normalizeCondition(sp.condition));
            if (sp.originCountry) setOriginCountry(sp.originCountry);
            if (sp.firstRegistrationCountry) setFirstRegistrationCountry(sp.firstRegistrationCountry);
            if (sp.ownersCount) setOwnersCount(String(sp.ownersCount));
            if (sp.technicalCondition) setTechnicalCondition(sp.technicalCondition);
            if (sp.isCustomsCleared !== undefined) setIsCustomsCleared(!!sp.isCustomsCleared);
            if (sp.hasServiceBook !== undefined) setHasServiceBook(!!sp.hasServiceBook);
            if (sp.hasAccident !== undefined) setHasAccident(!!sp.hasAccident);
            if (sp.accidentDescription) setAccidentDescription(sp.accidentDescription);
          }

          if (sub.parsedFeatures && Array.isArray(sub.parsedFeatures) && sub.parsedFeatures.length > 0) {
            setSelectedFeatures(sub.parsedFeatures);
          }

          if (sub.vinData) {
            try {
              const vd = typeof sub.vinData === 'string' ? JSON.parse(sub.vinData) : sub.vinData;
              setVinData(vd);
              if (vd.definedSpecs) setVinDefinedSpecs(vd.definedSpecs);
              if (vd.undefinedSpecs) setVinUndefinedSpecs(vd.undefinedSpecs);
              if (vd.discrepancies) setVinDiscrepancies(vd.discrepancies);
            } catch {}
          }
        }
      }).catch(() => {});
    }
  }, [searchParams, submissionId]);

  // Load brands & models
  useEffect(() => {
    api.getBrands().then((res) => {
      if (res.success && res.brands) {
        setBrands(res.brands);
        const paramBrandId = searchParams.get('brandId');
        const paramBrandName = searchParams.get('brandName');
        const paramModelId = searchParams.get('modelId');
        const paramModelName = searchParams.get('modelName');

        let matchedBrand = res.brands.find((b: any) => b.id === paramBrandId);
        if (!matchedBrand && paramBrandName) {
          matchedBrand = res.brands.find(
            (b: any) => b.name.toLowerCase() === paramBrandName.toLowerCase()
          );
        }

        if (matchedBrand) {
          setBrandId(matchedBrand.id);
          let matchedModel = matchedBrand.models?.find((m: any) => m.id === paramModelId);
          if (!matchedModel && paramModelName) {
            matchedModel = findBestMatchingModel(matchedBrand.name, paramModelName, matchedBrand.models || []);
          }
          if (matchedModel) {
            setModelId(matchedModel.id);
          }
        }
      }
    });
  }, []);

  const activeBrand = brands.find((b) => b.id === brandId);
  const availableModels = activeBrand?.models || [];
  const activeModel = availableModels.find((m: any) => m.id === modelId);

  // Toggle equipment feature
  const toggleFeature = (key: string) => {
    setSelectedFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  // Decode VIN via server
  const handleCheckVin = async () => {
    const cleanVin = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (!cleanVin) {
      setError('Введіть 17-символьний VIN-код.');
      return;
    }
    if (cleanVin.length !== 17) {
      setError(`VIN-код повинен містити 17 символів (введено ${cleanVin.length}).`);
      return;
    }
    if (/[IOQ]/i.test(cleanVin)) {
      setError('VIN-код не може містити літери I, O або Q (згідно з ISO 3779).');
      return;
    }

    setIsDecodingVin(true);
    setError(null);
    setVinMessage(null);

    try {
      const res = await api.checkVin(cleanVin, {
        brand: activeBrand?.name,
        model: activeModel?.name,
        year: Number(year) || undefined,
      });

      if (res.success && res.specs) {
        setVinData(res);
        setVinDefinedSpecs(res.definedSpecs || []);
        setVinUndefinedSpecs(res.undefinedSpecs || []);
        setVinDiscrepancies(res.discrepancies || []);
        setVinMessage(res.message);

        const s = res.specs;
        if (s.modelYear) setYear(String(s.modelYear));
        if (s.engineVolume) setEngineVolume(s.engineVolume.replace('L', '').trim());
        if (s.enginePower) setEnginePower(String(s.enginePower));
        if (s.enginePowerKw) setEnginePowerKw(String(s.enginePowerKw));
        if (s.cylinders) setCylindersCount(String(s.cylinders));
        if (s.fuelType) setFuelType(normalizeFuelType(s.fuelType));
        if (s.driveType) setDriveType(normalizeDriveType(s.driveType));
        if (s.bodyType) setBodyType(normalizeBodyType(s.bodyType));
        if (s.doors) setDoorsCount(String(s.doors));
        if (s.transmission) setGearbox(normalizeGearbox(s.transmission));
        if (s.gearsCount) setGearsCount(String(s.gearsCount));
        if (s.plantCountry) setOriginCountry(s.plantCountry);
        if (s.color) setColor(s.color);

        // Auto-match Brand & Model
        if (s.make) {
          const normMake = s.make.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
          const matchedB = brands.find((b) => {
            const bNorm = b.name.toLowerCase().replace(/[^a-z0-9а-яіїєґ]/gi, '');
            return bNorm === normMake || bNorm.includes(normMake) || normMake.includes(bNorm);
          });
          if (matchedB) {
            setBrandId(matchedB.id);
            if (s.model) {
              const matchedM = findBestMatchingModel(matchedB.name, s.model, matchedB.models || []);
              if (matchedM) setModelId(matchedM.id);
            }
          }
        }
      }
    } catch (err: any) {
      setError(err.message || 'Помилка перевірки VIN.');
    } finally {
      setIsDecodingVin(false);
    }
  };

  // Photo uploads
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string>('');

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setIsUploading(true);
      setUploadStatusMsg('Перевірка та конвертація (HEIC/iPhone)...');
      try {
        const processed = await processFilesWithHeicSupport(files);
        setUploadStatusMsg('Завантаження фото на сервер...');
        const res = await api.uploadPhotos(processed);
        if (res.success && res.urls) {
          setPhotoUrls((prev) => {
            const filtered = prev.filter((u) => !u.includes('unsplash.com'));
            return [...filtered, ...res.urls];
          });
        }
      } catch (err: any) {
        alert(err.message || 'Помилка завантаження фото.');
      } finally {
        setIsUploading(false);
        setUploadStatusMsg('');
        e.target.value = '';
      }
    }
  };

  const handleAddPhoto = () => {
    if (newPhotoInput.trim()) {
      setPhotoUrls((prev) => {
        const filtered = prev.filter((u) => !u.includes('unsplash.com'));
        return [...filtered, newPhotoInput.trim()];
      });
      setNewPhotoInput('');
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setPhotoUrls((prev) => prev.filter((_, i) => i !== idx));
    if (mainPhotoIdx === idx) setMainPhotoIdx(0);
    else if (mainPhotoIdx > idx) setMainPhotoIdx((prev) => prev - 1);
  };

  // Reordering handlers
  const handleMovePhoto = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= photoUrls.length || fromIdx === toIdx) return;
    setPhotoUrls((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIdx, 1);
      updated.splice(toIdx, 0, moved);
      return updated;
    });

    if (mainPhotoIdx === fromIdx) {
      setMainPhotoIdx(toIdx);
    } else if (fromIdx < mainPhotoIdx && toIdx >= mainPhotoIdx) {
      setMainPhotoIdx((p) => p - 1);
    } else if (fromIdx > mainPhotoIdx && toIdx <= mainPhotoIdx) {
      setMainPhotoIdx((p) => p + 1);
    }
  };

  const handleMakeMainPhoto = (idx: number) => {
    handleMovePhoto(idx, 0);
    setMainPhotoIdx(0);
  };

  const handleMakeLastPhoto = (idx: number) => {
    handleMovePhoto(idx, photoUrls.length - 1);
  };

  const [draggedPhotoIdx, setDraggedPhotoIdx] = useState<number | null>(null);
  const [dragOverPhotoIdx, setDragOverPhotoIdx] = useState<number | null>(null);

  const handlePhotoDragStart = (e: React.DragEvent, idx: number) => {
    setDraggedPhotoIdx(idx);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };

  const handlePhotoDragOverItem = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverPhotoIdx !== targetIdx) {
      setDragOverPhotoIdx(targetIdx);
    }
  };

  const handlePhotoDropOnItem = (e: React.DragEvent, targetIdx: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedPhotoIdx !== null && draggedPhotoIdx !== targetIdx) {
      handleMovePhoto(draggedPhotoIdx, targetIdx);
    }
    setDraggedPhotoIdx(null);
    setDragOverPhotoIdx(null);
  };

  const handlePhotoDragEnd = () => {
    setDraggedPhotoIdx(null);
    setDragOverPhotoIdx(null);
  };

  // Video
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsVideoUploading(true);
    try {
      const res = await api.uploadVideo(file);
      if (res.success && res.url) setVideoUrls((prev) => [...prev, res.url]);
    } catch (err: any) {
      alert(err.message || 'Помилка завантаження відео.');
    } finally {
      setIsVideoUploading(false);
      e.target.value = '';
    }
  };

  const handleAddVideoUrl = () => {
    if (newVideoInput.trim()) {
      setVideoUrls((prev) => [...prev, newVideoInput.trim()]);
      setNewVideoInput('');
    }
  };

  const handleRemoveVideo = (index: number) => {
    setVideoUrls((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Handler
  const handleSubmit = async (targetStatus: 'PUBLISHED' | 'DRAFT') => {
    const cleanVin = vin.trim().toUpperCase().replace(/\s+/g, '');
    if (cleanVin && (cleanVin.length !== 17 || /[IOQ]/i.test(cleanVin))) {
      setError('VIN-код повинен містити рівно 17 символів без літер I, O, Q.');
      return;
    }

    if (targetStatus === 'PUBLISHED' && cleanVin && !vinVerified) {
      setError(
        'Публікація неможлива: VIN-код автомобіля обовʼязково повинен бути верифікований адміністратором (поставте позначку «Підтвердити VIN» у Блоці 6).'
      );
      return;
    }

    if (!brandId || !modelId || !priceUsd || !year || !mileage) {
      setError('Будь ласка, заповніть обовʼязкові поля (марка, модель, рік, ціна, пробіг).');
      return;
    }

    if (targetStatus === 'PUBLISHED') {
      const missing = [
        ['тип кузова', bodyType],
        ['паливо', fuelType],
        ['обʼєм двигуна', engineVolume || fuelType === 'Електро'],
        ['коробка передач', gearbox],
        ['привід', driveType],
        ['колір', color.trim()],
        ['місто', city.trim()],
        ['хоча б одне фото', photoUrls.length],
      ]
        .filter(([, value]) => !value)
        .map(([label]) => label);
      if (missing.length > 0) {
        setError(`Для публікації вкажіть: ${missing.join(', ')}.`);
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const photosPayload = photoUrls.map((url, idx) => ({
        url,
        isMain: idx === mainPhotoIdx,
        order: idx,
      }));

      const res = await api.adminCreateListing({
        brandId,
        modelId,
        year: Number(year),
        month: month ? Number(month) : null,
        priceUsd: Number(priceUsd),
        isPriceNegotiable,
        mileage: Number(mileage),
        bodyType,
        fuelType,
        engineType,
        engineVolume,
        enginePower: Number(enginePower) || null,
        enginePowerKw: Number(enginePowerKw) || null,
        cylindersCount: Number(cylindersCount) || null,
        aspiration,
        hybridType,
        fuelConsumptionCity: Number(fuelConsumptionCity) || null,
        fuelConsumptionHighway: Number(fuelConsumptionHighway) || null,
        fuelConsumptionCombined: Number(fuelConsumptionCombined) || null,
        ecoStandard,
        gearbox,
        gearsCount: Number(gearsCount) || null,
        driveType,
        doorsCount: Number(doorsCount) || null,
        seatsCount: Number(seatsCount) || null,
        condition,
        originCountry,
        firstRegistrationCountry,
        ownersCount: Number(ownersCount) || null,
        hasAccident,
        accidentDescription: hasAccident ? accidentDescription : null,
        technicalCondition,
        isCustomsCleared,
        hasServiceBook,
        features: selectedFeatures,
        color,
        city: city.trim(),
        region: region.trim(),
        vin: cleanVin,
        vinVerified,
        vinData: vinData ? JSON.stringify(vinData) : null,
        description,
        status: targetStatus,
        isHot,
        isFeatured,
        isBoostEnabled,
        badge: badge || null,
        oldPriceUsd: oldPriceUsd ? Number(oldPriceUsd) : null,
        boostLikes: Number(boostLikes) || 0,
        viewsCount: Number(viewsCount) || 0,
        viewersNow: viewersNow ? Number(viewersNow) : null,
        discountUntil: discountUntil ? new Date(discountUntil).toISOString() : null,
        photos: photosPayload,
        videos: videoUrls,
      });

      if (res.success) {
        if (submissionId && res.listing?.id) {
          try {
            await api.adminUpdateSubmissionStatus(
              submissionId,
              'PUBLISHED',
              `Опубліковано як оголошення #${res.listing.id}`
            );
          } catch {}
        }
        router.push('/admin/listings');
      }
    } catch (err: any) {
      setError(err.message || 'Помилка збереження оголошення.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => router.back()}
            className="text-xs text-[#8491A5] hover:text-white flex items-center gap-1.5 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Назад до списку</span>
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-white">Додати новий автомобіль</h1>
          <p className="text-xs text-[#8491A5] mt-1">
            Повне налаштування характеристик автомобіля, VIN-верифікація та маркетинг
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('DRAFT')}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all disabled:opacity-50"
          >
            Зберегти як чернетку
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('PUBLISHED')}
            className="px-5 py-2.5 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Публікуємо...' : 'Опублікувати'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-[#151E2E] p-6 sm:p-8 rounded-3xl border border-white/5 space-y-8">
        {/* ========================================================= */}
        {/* БЛОК 1: ОСНОВНА ІНФОРМАЦІЯ */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Car className="w-4 h-4 text-[#246BFD]" />
            <span>1. Основна інформація</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Марка *</label>
              <select
                value={brandId}
                onChange={(e) => {
                  setBrandId(e.target.value);
                  const b = brands.find((x) => x.id === e.target.value);
                  if (b && b.models?.length > 0) setModelId(b.models[0].id);
                  else setModelId('');
                }}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              >
                <option value="">Оберіть марку</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                {brandId && !brands.some((b) => b.id === brandId) && (
                  <option value={brandId}>{brandId}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Модель *</label>
              <select
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
                disabled={!brandId && !modelId}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD] disabled:opacity-40"
              >
                <option value="">Оберіть модель</option>
                {availableModels.map((m: any) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
                {modelId && !availableModels.some((m: any) => m.id === modelId) && (
                  <option value={modelId}>{modelId}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Рік випуску *</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Місяць випуску</label>
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {m} місяць
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Тип кузова</label>
              <select
                value={bodyType}
                onChange={(e) => setBodyType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="SUV">SUV (Кросовер / Позашляховик)</option>
                <option value="Sedan">Седан</option>
                <option value="Coupe">Купе</option>
                <option value="Hatchback">Хетчбек</option>
                <option value="Wagon">Універсал</option>
                <option value="Convertible">Кабріолет</option>
                <option value="Liftback">Ліфтбек</option>
                <option value="Minivan">Мінівен</option>
                <option value="Pickup">Пікап</option>
                {bodyType && !['SUV', 'Sedan', 'Coupe', 'Hatchback', 'Wagon', 'Convertible', 'Liftback', 'Minivan', 'Pickup'].includes(bodyType) && (
                  <option value={bodyType}>{bodyType}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Колір кузова</label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="напр. Чорний"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Місто знаходження</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="напр. Київ"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Область / Регіон</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="напр. Київська обл."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Пробіг, км *</label>
              <input
                type="number"
                value={mileage}
                onChange={(e) => setMileage(e.target.value)}
                placeholder="напр. 188000"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
              />
              {Number(mileage) > 0 && Number(mileage) < 1000 && (
                <p className="mt-1.5 text-xs text-amber-400">
                  Зараз вказано {mileage} км. Якщо це тисячі, введіть {Number(mileage) * 1000}.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 2: ДВИГУН ТА ПАЛИВНА СИСТЕМА */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#246BFD]" />
            <span>2. Двигун та паливна система</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Тип пального</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Бензин">Бензин</option>
                <option value="Дизель">Дизель</option>
                <option value="Гібрид">Гібрид</option>
                <option value="Plug-in Hybrid">Plug-in Hybrid</option>
                <option value="Електро">Електро</option>
                <option value="Газ / Бензин">Газ / Бензин</option>
                {fuelType && !['Бензин', 'Дизель', 'Гібрид', 'Plug-in Hybrid', 'Електро', 'Газ / Бензин'].includes(fuelType) && (
                  <option value={fuelType}>{fuelType}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Конфігурація двигуна</label>
              <select
                value={engineType}
                onChange={(e) => setEngineType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Рядний (I)">Рядний (I)</option>
                <option value="V-подібний (V)">V-подібний (V)</option>
                <option value="Опозитний (Boxer)">Опозитний (Boxer)</option>
                <option value="W-подібний (W)">W-подібний (W)</option>
                <option value="Електромотор">Електромотор</option>
                {engineType && !['Рядний (I)', 'V-подібний (V)', 'Опозитний (Boxer)', 'W-подібний (W)', 'Електромотор'].includes(engineType) && (
                  <option value={engineType}>{engineType}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Обʼєм двигуна (л)</label>
              <input
                type="text"
                value={engineVolume}
                onChange={(e) => setEngineVolume(e.target.value)}
                placeholder="напр. 2.0"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Потужність (к.с.)</label>
              <input
                type="number"
                value={enginePower}
                onChange={(e) => setEnginePower(e.target.value)}
                placeholder="к.с."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Потужність (кВт)</label>
              <input
                type="number"
                value={enginePowerKw}
                onChange={(e) => setEnginePowerKw(e.target.value)}
                placeholder="кВт"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Кількість циліндрів</label>
              <select
                value={cylindersCount}
                onChange={(e) => setCylindersCount(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                <option value="3">3 циліндри</option>
                <option value="4">4 циліндри</option>
                <option value="5">5 циліндрів</option>
                <option value="6">6 циліндрів</option>
                <option value="8">8 циліндрів</option>
                <option value="10">10 циліндрів</option>
                <option value="12">12 циліндрів</option>
                {cylindersCount && !['3', '4', '5', '6', '8', '10', '12'].includes(String(cylindersCount)) && (
                  <option value={cylindersCount}>{cylindersCount} циліндрів</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Тип наддуву</label>
              <select
                value={aspiration}
                onChange={(e) => setAspiration(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Немає">Немає (Без наддуву / Електро)</option>
                <option value="Атмосферний">Атмосферний</option>
                <option value="Турбонаддув (Turbo)">Турбонаддув (Turbo)</option>
                <option value="Бітурбо (Bi-Turbo)">Бітурбо (Bi-Turbo)</option>
                <option value="Твін-турбо (Twin-Turbo)">Твін-турбо (Twin-Turbo)</option>
                <option value="Компресор (Supercharged)">Компресор (Supercharged)</option>
                {aspiration && !['Немає', 'Немає (Без наддуву / Електро)', 'Турбонаддув (Turbo)', 'Бітурбо (Bi-Turbo)', 'Твін-турбо (Twin-Turbo)', 'Атмосферний', 'Компресор (Supercharged)'].includes(aspiration) && (
                  <option value={aspiration}>{aspiration}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Тип гібриду</label>
              <select
                value={hybridType}
                onChange={(e) => setHybridType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Не гібрид">Не гібрид</option>
                <option value="MHEV (Мʼякий гібрид)">MHEV (Мʼякий гібрид)</option>
                <option value="HEV (Класичний гібрид)">HEV (Класичний гібрид)</option>
                <option value="PHEV (Plug-in гібрид)">PHEV (Plug-in гібрид)</option>
                {hybridType && !['Не гібрид', 'MHEV (Мʼякий гібрид)', 'HEV (Класичний гібрид)', 'PHEV (Plug-in гібрид)'].includes(hybridType) && (
                  <option value={hybridType}>{hybridType}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Витрата місто (л/100км)</label>
              <input
                type="number"
                step="0.1"
                value={fuelConsumptionCity}
                onChange={(e) => setFuelConsumptionCity(e.target.value)}
                placeholder="напр. 10.5"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Витрата траса (л/100км)</label>
              <input
                type="number"
                step="0.1"
                value={fuelConsumptionHighway}
                onChange={(e) => setFuelConsumptionHighway(e.target.value)}
                placeholder="напр. 7.2"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Витрата змішаний (л/100км)</label>
              <input
                type="number"
                step="0.1"
                value={fuelConsumptionCombined}
                onChange={(e) => setFuelConsumptionCombined(e.target.value)}
                placeholder="напр. 8.4"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Еко-стандарт</label>
              <select
                value={ecoStandard}
                onChange={(e) => setEcoStandard(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Євро-6">Євро-6</option>
                <option value="Євро-5">Євро-5</option>
                <option value="Євро-4">Євро-4</option>
                {ecoStandard && !['Євро-6', 'Євро-5', 'Євро-4'].includes(ecoStandard) && (
                  <option value={ecoStandard}>{ecoStandard}</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 3: ТРАНСМІСІЯ ТА ХОДОВА */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#246BFD]" />
            <span>3. Трансмісія та ходова частина</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Коробка передач</label>
              <select
                value={gearbox}
                onChange={(e) => setGearbox(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Автомат">Автоматична</option>
                <option value="Механіка">Механічна</option>
                <option value="Робот">Роботизована (DSG/DCT)</option>
                <option value="Варіатор">Варіатор (CVT)</option>
                {gearbox && !['Автомат', 'Механіка', 'Робот', 'Варіатор'].includes(gearbox) && (
                  <option value={gearbox}>{gearbox}</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Кількість передач</label>
              <select
                value={gearsCount}
                onChange={(e) => setGearsCount(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                <option value="1">1 передача (Direct/EV)</option>
                <option value="4">4 передачі</option>
                <option value="5">5 передач</option>
                <option value="6">6 передач</option>
                <option value="7">7 передач</option>
                <option value="8">8 передач</option>
                <option value="9">9 передач</option>
                <option value="10">10 передач</option>
                {gearsCount && !['1', '4', '5', '6', '7', '8', '9', '10'].includes(String(gearsCount)) && (
                  <option value={gearsCount}>{gearsCount} передач</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Привід</label>
              <select
                value={driveType}
                onChange={(e) => setDriveType(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Передній (FWD)">Передній (FWD)</option>
                <option value="Повний (AWD/4WD)">Повний (AWD/4WD)</option>
                <option value="Задній (RWD)">Задній (RWD)</option>
                {driveType && !['Передній (FWD)', 'Повний (AWD/4WD)', 'Задній (RWD)'].includes(driveType) && (
                  <option value={driveType}>{driveType}</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 4: КУЗОВ ТА САЛОН */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#246BFD]" />
            <span>4. Кузов та салон</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Кількість дверей</label>
              <select
                value={doorsCount}
                onChange={(e) => setDoorsCount(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                <option value="2">2 двері</option>
                <option value="3">3 двері</option>
                <option value="4">4 двері</option>
                <option value="5">5 дверей</option>
                {doorsCount && !['2', '3', '4', '5'].includes(String(doorsCount)) && (
                  <option value={doorsCount}>{doorsCount} дверей</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Кількість місць</label>
              <select
                value={seatsCount}
                onChange={(e) => setSeatsCount(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                <option value="2">2 місця</option>
                <option value="4">4 місця</option>
                <option value="5">5 місць</option>
                <option value="7">7 місць</option>
                <option value="8">8 місць</option>
                {seatsCount && !['2', '4', '5', '7', '8'].includes(String(seatsCount)) && (
                  <option value={seatsCount}>{seatsCount} місць</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Загальний стан</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано / Оберіть</option>
                <option value="Ідеальний">Ідеальний (колекційний / без слідів)</option>
                <option value="Відмінний">Відмінний (доглянутий стан)</option>
                <option value="Хороший">Хороший (робочий стан)</option>
                <option value="Потребує ремонту">Потребує ремонту</option>
                {condition && !['Ідеальний', 'Відмінний', 'Хороший', 'Потребує ремонту'].includes(condition) && (
                  <option value={condition}>{condition}</option>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 5: ІСТОРІЯ ТА ПОХОДЖЕННЯ */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#246BFD]" />
            <span>5. Історія, власники та походження</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Країна походження</label>
              <input
                type="text"
                value={originCountry}
                onChange={(e) => setOriginCountry(e.target.value)}
                placeholder="напр. Німеччина або США"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Перша реєстрація</label>
              <input
                type="text"
                value={firstRegistrationCountry}
                onChange={(e) => setFirstRegistrationCountry(e.target.value)}
                placeholder="напр. Україна"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Кількість власників</label>
              <select
                value={ownersCount}
                onChange={(e) => setOwnersCount(e.target.value)}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="">Не вказано</option>
                <option value="1">1 власник</option>
                <option value="2">2 власники</option>
                <option value="3">3 власники</option>
                <option value="4">4+ власників</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Технічний статус</label>
              <input
                type="text"
                value={technicalCondition}
                onChange={(e) => setTechnicalCondition(e.target.value)}
                placeholder="напр. Офіційне обслуговування на Баварія Моторс, без підкрасів"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              />
            </div>
          </div>

          {/* Legal and accident flags */}
          <div className="mt-4 pt-4 border-t border-white/5 flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
              <input
                type="checkbox"
                checked={isCustomsCleared}
                onChange={(e) => setIsCustomsCleared(e.target.checked)}
                className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-[#080D18] border-white/20"
              />
              <span>Розмитнений (100% митне очищення)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
              <input
                type="checkbox"
                checked={hasServiceBook}
                onChange={(e) => setHasServiceBook(e.target.checked)}
                className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-[#080D18] border-white/20"
              />
              <span>Сервісна книжка / електронна історія ТО</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
              <input
                type="checkbox"
                checked={hasAccident}
                onChange={(e) => setHasAccident(e.target.checked)}
                className="w-4 h-4 rounded text-rose-500 focus:ring-0 bg-[#080D18] border-white/20"
              />
              <span>Участь у ДТП</span>
            </label>
          </div>

          {hasAccident && (
            <div className="mt-3">
              <label className="block text-xs font-semibold text-rose-400 mb-1.5">
                Опис пошкоджень та відновлювальних робіт
              </label>
              <textarea
                rows={2}
                value={accidentDescription}
                onChange={(e) => setAccidentDescription(e.target.value)}
                placeholder="Детально опишіть характер пошкоджень та які деталі замінювались..."
                className="w-full bg-[#080D18] border border-rose-500/30 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* БЛОК 6: VIN-ПЕРЕВІРКА ТА ВЕРИФІКАЦІЯ АДМІНІСТРАТОРОМ */}
        {/* ========================================================= */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0c1527] to-[#141e33] border-2 border-[#246BFD]/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-3 gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#246BFD]" />
              <h3 className="text-sm font-black text-white uppercase tracking-wider">
                6. VIN-декодування та верифікація автомобіля
              </h3>
            </div>
            <span className="text-[11px] text-[#8491A5]">
              ISO 3779 • NHTSA • Обов'язкова перевірка адміністратором
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              maxLength={17}
              value={vin}
              onChange={(e) => {
                const val = e.target.value.toUpperCase().replace(/\s+/g, '');
                setVin(val);
                if (/[IOQ]/i.test(val)) {
                  setError('Літери I, O, Q заборонені в міжнародному стандарті VIN (ISO 3779).');
                }
              }}
              placeholder="17 символів (напр. WBA5R7C56M...)"
              className="flex-1 bg-[#080D18] border border-white/20 rounded-xl px-4 py-3 text-xs sm:text-sm font-mono tracking-wider text-white uppercase focus:outline-none focus:border-[#246BFD]"
            />
            <button
              type="button"
              onClick={handleCheckVin}
              disabled={isDecodingVin || vin.trim().length !== 17}
              className="px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-lg shadow-[#246BFD]/30"
            >
              {isDecodingVin ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Декодування...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Перевірити VIN</span>
                </>
              )}
            </button>
          </div>

          {/* Discrepancy Warnings */}
          {vinDiscrepancies && vinDiscrepancies.length > 0 && (
            <div className="p-3.5 bg-amber-500/15 border border-amber-500/30 rounded-xl space-y-1.5 text-xs text-amber-200">
              <p className="font-bold flex items-center gap-1.5 text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Увага: виявлено розбіжності між даними VIN та полями форми:</span>
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-200/90 pl-1">
                {vinDiscrepancies.map((d: any, idx: number) => (
                  <li key={idx}>
                    {d.label}: по VIN «{d.decodedValue}», введено «{d.currentValue}»
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Decoded specs table */}
          {vinData && (
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                <span>Декодовані характеристики NHTSA / ISO-3779:</span>
                <span className="text-emerald-400 flex items-center gap-1 text-[11px]">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Підтверджено міжнародною базою
                </span>
              </div>

              {vinDefinedSpecs && vinDefinedSpecs.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {vinDefinedSpecs.map((item: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-[#080D18] p-2.5 rounded-xl border border-white/10 text-xs"
                    >
                      <span className="text-[10px] text-[#8491A5] block">{item.label}</span>
                      <span className="font-bold text-white block truncate">
                        {item.displayValue || item.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {vinUndefinedSpecs && vinUndefinedSpecs.length > 0 && (
                <div className="text-[11px] text-[#8491A5] bg-[#080D18]/60 p-2.5 rounded-xl border border-white/5">
                  <span className="font-semibold text-slate-300">Не надано VIN-декодером (заповнюється вручну): </span>
                  {vinUndefinedSpecs.map((u: any) => u.label).join(', ')}.
                </div>
              )}
            </div>
          )}

          {/* Admin Verification Switch */}
          <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <label
                htmlFor="adminVinVerified"
                className="text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
              >
                <input
                  id="adminVinVerified"
                  type="checkbox"
                  checked={vinVerified}
                  onChange={(e) => setVinVerified(e.target.checked)}
                  className="w-5 h-5 rounded text-emerald-500 focus:ring-0 bg-[#080D18] border-white/20 cursor-pointer"
                />
                <span className="text-emerald-400 font-bold">
                  Підтвердити VIN (Верифіковано адміністратором GotCar)
                </span>
              </label>
              <p className="text-[11px] text-[#8491A5] mt-1 pl-7">
                Остаточне підтвердження VIN належить адміністратору. Без цієї позначки публікація автомобіля неможлива.
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-xl text-xs font-bold tracking-wider uppercase shrink-0 ${
                vinVerified
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
              }`}
            >
              {vinVerified ? 'ВЕРИФІКОВАНО ✓' : 'НЕ ВЕРИФІКОВАНО ✗'}
            </span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 7: КОМПЛЕКТАЦІЯ ТА ОПЦІЇ (30+ ОПЦІЙ ПО КАТЕГОРІЯХ) */}
        {/* ========================================================= */}
        <div>
          <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#246BFD]" />
              <span>7. Комплектація та додаткові опції</span>
            </h3>
            <span className="text-xs font-bold text-[#246BFD] bg-[#246BFD]/15 px-2.5 py-0.5 rounded-lg">
              Обрано: {selectedFeatures.length} опцій
            </span>
          </div>

          <div className="space-y-6">
            {CAR_FEATURE_CATEGORIES.map((cat, cIdx) => (
              <div key={cIdx} className="space-y-2.5">
                <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                  {cat.title}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {cat.items.map((opt) => {
                    const isSelected = selectedFeatures.includes(opt.key);
                    return (
                      <button
                        type="button"
                        key={opt.key}
                        onClick={() => toggleFeature(opt.key)}
                        className={`p-2.5 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[#246BFD]/20 text-white border-[#246BFD] shadow-sm'
                            : 'bg-[#080D18] text-[#8491A5] border-white/5 hover:border-white/15'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        <div
                          className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border ${
                            isSelected
                              ? 'bg-[#246BFD] border-[#246BFD] text-white'
                              : 'border-white/20 bg-transparent'
                          }`}
                        >
                          {isSelected && <CheckCircle className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ========================================================= */}
        {/* БЛОК 8: ЦІНА, МАРКЕТИНГ, ФОТО ТА МЕДІА */}
        {/* ========================================================= */}
        <div>
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-4 border-b border-white/5 pb-2 flex items-center gap-2">
            <Star className="w-4 h-4 text-[#246BFD]" />
            <span>8. Вартість, маркетинг та медіа</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Ціна USD ($) *</label>
              <input
                type="number"
                value={priceUsd}
                onChange={(e) => setPriceUsd(e.target.value)}
                placeholder="48000"
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-[#246BFD]"
              />
              <span className="text-[10px] text-[#8491A5] mt-1 block">
                Ціна в грн (UAH) буде розрахована автоматично за курсом
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Можливість торгу</label>
              <select
                value={isPriceNegotiable ? 'yes' : 'no'}
                onChange={(e) => setIsPriceNegotiable(e.target.value === 'yes')}
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
              >
                <option value="yes">Торг присутній</option>
                <option value="no">Без торгу (фіксована ціна)</option>
              </select>
            </div>
          </div>

          {/* AUTO.RIA Market Price Analyzer (Admin-Only) */}
          <div className="mb-6">
            <MarketPriceWidget
              brand={activeBrand?.name || searchParams.get('brandName') || ''}
              model={activeModel?.name || searchParams.get('modelName') || ''}
              year={year}
              priceUsd={priceUsd}
              fuelType={fuelType}
              theme="dark"
              onSelectPrice={(p) => setPriceUsd(String(p))}
            />
          </div>

          {/* Marketing & Sales Booster */}
          <div className="bg-gradient-to-br from-[#0c1527] to-[#121c32] p-6 rounded-2xl border-2 border-[#246BFD]/30 space-y-6 mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-4 gap-3">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400 animate-pulse" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-white uppercase tracking-wider">
                      Маркетинг, буст продажів та показники
                    </h3>
                    <span className="text-[10px] font-bold text-[#246BFD] bg-[#246BFD]/15 px-2 py-0.5 rounded-md">
                      GotCar Booster 🚀
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8491A5] mt-0.5">
                    Керування знижками, плашками, онлайн-глядачами та популярністю
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer bg-[#080D18] px-3.5 py-2 rounded-xl border border-white/10 hover:border-white/20 transition-all select-none">
                <input
                  type="checkbox"
                  checked={isBoostEnabled}
                  onChange={(e) => setIsBoostEnabled(e.target.checked)}
                  className="w-4 h-4 rounded text-[#246BFD] focus:ring-0 bg-transparent border-white/30"
                />
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  {isBoostEnabled ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span>Буст АКТИВОВАНО</span>
                    </>
                  ) : (
                    <span>Увімкнути буст</span>
                  )}
                </span>
              </label>
            </div>

            {isBoostEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Стара ціна ($)</label>
                  <input
                    type="number"
                    value={oldPriceUsd}
                    onChange={(e) => setOldPriceUsd(e.target.value)}
                    placeholder="52000"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Маркетинговий бейдж</label>
                  <select
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white"
                  >
                    <option value="">Без плашки</option>
                    <option value="HOT_DEAL">🔥 ГАРЯЧА ПРОПОЗИЦІЯ</option>
                    <option value="TOP_PRICE">💎 ТОП ЦІНА</option>
                    <option value="EXCLUSIVE">⭐ ЕКСКЛЮЗИВ</option>
                    <option value="MINT_CONDITION">✨ ІДЕАЛЬНИЙ СТАН</option>
                    <option value="FRESH_IMPORT">🚗 СВІЖОПРИГНАНЕ</option>
                    <option value="URGENT">⚡ ТЕРМІНОВО</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Глядачів зараз онлайн</label>
                  <input
                    type="number"
                    value={viewersNow}
                    onChange={(e) => setViewersNow(e.target.value)}
                    placeholder="напр. 5"
                    className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white font-mono"
                  />
                </div>

                <div className="flex items-center gap-6 sm:col-span-3 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
                    <input
                      type="checkbox"
                      checked={isHot}
                      onChange={(e) => setIsHot(e.target.checked)}
                      className="w-4 h-4 rounded text-rose-500 focus:ring-0 bg-[#080D18] border-white/20"
                    />
                    <span>Позначити як Hot Deal (isHot)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300 font-semibold">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-400 focus:ring-0 bg-[#080D18] border-white/20"
                    />
                    <span>Закріпити на головній (isFeatured)</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">Опис автомобіля</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Вкажіть комплектацію, стан ЛФП, сервісну історію..."
              className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3.5 text-xs text-white leading-relaxed"
            />
          </div>

          {/* Photos */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
              Фотографії автомобіля
            </label>
            <div className="mb-4">
              <label className="border-2 border-dashed border-white/10 hover:border-[#246BFD] rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#080D18]/50 group">
                <UploadCloud className="w-8 h-8 text-[#246BFD] mb-2 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold text-white text-center">
                  {uploadStatusMsg || (isUploading ? 'Завантаження фотографій...' : 'Завантажити фотографії з пристрою')}
                </span>
                <span className="text-[11px] text-[#8491A5] mt-1 text-center">
                  Формати: JPG, PNG, WEBP та HEIC / HEIF з iPhone
                </span>
                <input
                  type="file"
                  multiple
                  disabled={isUploading}
                  accept={ACCEPTED_IMAGE_TYPES}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newPhotoInput}
                onChange={(e) => setNewPhotoInput(e.target.value)}
                placeholder="Або вставте посилання на фото (URL)"
                className="flex-1 bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddPhoto}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl"
              >
                + Додати URL
              </button>
            </div>

            {photoUrls.length > 0 && (
              <div className="mb-3 flex items-center justify-between text-xs text-[#8491A5] bg-[#080D18] p-2.5 rounded-xl border border-white/10">
                <span className="flex items-center gap-1.5 font-medium">
                  <GripVertical className="w-4 h-4 text-[#246BFD]" />
                  <span>Перетягуйте фото мишкою або керуйте порядком кнопками ⬅️ ➡️</span>
                </span>
                <span className="text-[11px] font-bold text-[#246BFD]">
                  #1 — це головне фото в каталозі
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photoUrls.map((url, idx) => {
                const isMain = idx === 0 || idx === mainPhotoIdx;
                const isDragged = draggedPhotoIdx === idx;
                const isOver = dragOverPhotoIdx === idx;

                return (
                  <div
                    key={idx}
                    draggable
                    onDragStart={(e) => handlePhotoDragStart(e, idx)}
                    onDragOver={(e) => handlePhotoDragOverItem(e, idx)}
                    onDrop={(e) => handlePhotoDropOnItem(e, idx)}
                    onDragEnd={handlePhotoDragEnd}
                    className={`relative aspect-[16/11] rounded-2xl overflow-hidden border-2 bg-slate-900 group transition-all select-none ${
                      isMain
                        ? 'border-[#246BFD] ring-2 ring-[#246BFD]/30 shadow-lg'
                        : isOver
                        ? 'border-[#246BFD] scale-105'
                        : isDragged
                        ? 'opacity-40 border-dashed border-white/30'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <img src={url} alt="" className="w-full h-full object-cover pointer-events-none" />

                    {/* Top bar */}
                    <div className="absolute top-2 inset-x-2 flex items-center justify-between pointer-events-none">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider pointer-events-auto flex items-center gap-1 shadow-sm ${
                          isMain
                            ? 'bg-[#246BFD] text-white'
                            : 'bg-black/75 backdrop-blur-md text-white/90'
                        }`}
                      >
                        {isMain && <Star className="w-3 h-3 fill-white" />}
                        <span>{isMain ? 'Головне' : `#${idx + 1}`}</span>
                      </span>

                      <div className="flex items-center gap-1 pointer-events-auto">
                        <button
                          type="button"
                          onClick={() => setEditingPhotoIdx(idx)}
                          className="p-1.5 rounded-lg bg-black/70 hover:bg-[#246BFD] text-white flex items-center gap-1 transition-colors backdrop-blur-md"
                          title="Редагувати / Smart Blur / Кадрувати"
                        >
                          <Crop className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="p-1.5 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition-colors backdrop-blur-md"
                          title="Видалити фото"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Bottom controls */}
                    <div className="absolute bottom-2 inset-x-2 flex items-center justify-between bg-black/80 backdrop-blur-md p-1 rounded-xl text-white">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMovePhoto(idx, idx - 1)}
                          className="p-1 rounded-md hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                          title="Перемістити лівіше (раніше)"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === photoUrls.length - 1}
                          onClick={() => handleMovePhoto(idx, idx + 1)}
                          className="p-1 rounded-md hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                          title="Перемістити правіше (пізніше)"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-0.5">
                        {!isMain && (
                          <button
                            type="button"
                            onClick={() => handleMakeMainPhoto(idx)}
                            className="px-2 py-0.5 rounded-md bg-[#246BFD] hover:bg-[#1E5AD6] text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                            title="Зробити це фото першим (головним)"
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span>Першим</span>
                          </button>
                        )}
                        {idx < photoUrls.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMakeLastPhoto(idx)}
                            className="p-1 rounded-md hover:bg-white/20 text-white/70 hover:text-white transition-colors"
                            title="Перемістити в самий кінець (останнім)"
                          >
                            <ChevronsRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {editingPhotoIdx !== null && photoUrls[editingPhotoIdx] && (
              <PhotoEditorModal
                isOpen={true}
                imageUrl={photoUrls[editingPhotoIdx]}
                onClose={() => setEditingPhotoIdx(null)}
                onSave={(newUrl) => {
                  setPhotoUrls((prev) => {
                    const updated = [...prev];
                    updated[editingPhotoIdx] = newUrl;
                    return updated;
                  });
                  setEditingPhotoIdx(null);
                }}
              />
            )}
          </div>

          {/* Video */}
          <div>
            <label className="block text-xs font-semibold text-[#8491A5] mb-1.5">
              Відеоогляд автомобіля
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newVideoInput}
                onChange={(e) => setNewVideoInput(e.target.value)}
                placeholder="Вставте URL відео з YouTube, Vimeo або MP4"
                className="flex-1 bg-[#080D18] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleAddVideoUrl}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl"
              >
                + Додати відео
              </button>
            </div>

            {videoUrls.length > 0 && (
              <div className="space-y-2">
                {videoUrls.map((vUrl, vIdx) => (
                  <div key={vIdx} className="flex items-center justify-between p-3 rounded-xl bg-[#080D18] border border-white/5">
                    <span className="truncate font-mono text-[11px] text-white">{vUrl}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveVideo(vIdx)}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 text-xs shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-6 border-t border-white/10">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('DRAFT')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all disabled:opacity-50"
          >
            Зберегти як чернетку (DRAFT)
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('PUBLISHED')}
            className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-lg shadow-[#246BFD]/30 transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Публікуємо...' : 'Опублікувати зараз (PUBLISH)'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CreateListingPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8491A5]">Завантаження форми...</div>}>
      <CreateListingForm />
    </Suspense>
  );
}
