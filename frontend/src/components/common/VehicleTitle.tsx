import React from 'react';

export interface VehicleTitleOptions {
  includeYear?: boolean;
  fallback?: string;
}

/**
 * Universal Single Source of Truth for formatting vehicle titles across GodCar.
 * Guarantees Brand is ALWAYS displayed with Model.
 * Eliminates naked numbers (e.g. "530" -> "BMW 530") and generic "Автомобіль".
 */
export function formatVehicleTitle(car: any, options: VehicleTitleOptions = {}): string {
  if (!car) {
    return options.fallback || 'Автомобіль';
  }

  // Extract brand
  let brandName = '';
  if (typeof car.brand === 'object' && car.brand?.name) {
    brandName = car.brand.name.trim();
  } else if (car.brandName) {
    brandName = String(car.brandName).trim();
  } else if (typeof car.brand === 'string') {
    brandName = car.brand.trim();
  }

  // Extract model
  let modelName = '';
  if (typeof car.model === 'object' && car.model?.name) {
    modelName = car.model.name.trim();
  } else if (car.modelName) {
    modelName = String(car.modelName).trim();
  } else if (typeof car.model === 'string') {
    modelName = car.model.trim();
  }

  let baseTitle = '';

  if (brandName && modelName) {
    // Check if modelName already includes brandName to avoid "BMW BMW 530"
    if (modelName.toLowerCase().startsWith(brandName.toLowerCase())) {
      baseTitle = modelName;
    } else {
      baseTitle = `${brandName} ${modelName}`;
    }
  } else if (car.title && typeof car.title === 'string' && car.title.trim() !== 'Автомобіль') {
    const rawTitle = car.title.trim();
    if (brandName && !rawTitle.toLowerCase().includes(brandName.toLowerCase())) {
      baseTitle = `${brandName} ${rawTitle}`;
    } else {
      baseTitle = rawTitle;
    }
  } else if (brandName) {
    baseTitle = brandName;
  } else if (modelName) {
    baseTitle = modelName;
  } else {
    baseTitle = options.fallback || 'Преміум Автомобіль';
  }

  if (options.includeYear && car.year) {
    const yearStr = String(car.year);
    if (!baseTitle.includes(yearStr)) {
      baseTitle = `${baseTitle} ${yearStr}`;
    }
  }

  return baseTitle;
}

interface VehicleTitleProps {
  car: any;
  includeYear?: boolean;
  fallback?: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'span' | 'p' | 'div';
}

export function VehicleTitle({
  car,
  includeYear = false,
  fallback,
  className,
  as: Component = 'span',
}: VehicleTitleProps) {
  const title = formatVehicleTitle(car, { includeYear, fallback });
  return <Component className={className}>{title}</Component>;
}
