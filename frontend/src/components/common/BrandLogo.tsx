'use client';

import React from 'react';
import {
  AcuraLogo,
  AlfaRomeoLogo,
  AstonMartinLogo,
  AudiLogo,
  BMWLogo,
  BYDLogo,
  BentleyLogo,
  BugattiLogo,
  BuickLogo,
  CadillacLogo,
  ChevroletLogo,
  ChryslerLogo,
  DodgeLogo,
  FerrariLogo,
  FiatLogo,
  FordLogo,
  GMCLogo,
  GenesisLogo,
  HondaLogo,
  HummerLogo,
  HyundaiLogo,
  InfinitiLogo,
  JaguarLogo,
  JeepLogo,
  KiaLogo,
  KoenigseggLogo,
  LamborghiniLogo,
  LandroverLogo,
  LexusLogo,
  LincolnLogo,
  LotusLogo,
  LucidLogo,
  MBLogo,
  MaseratiLogo,
  MazdaLogo,
  MclarenLogo,
  MiniLogo,
  MitsubishiLogo,
  NissanLogo,
  PaganiLogo,
  PolestarLogo,
  PorscheIcon,
  RAMLogo,
  RivianLogo,
  RollsRoyceLogo,
  SubaruLogo,
  TeslaLogo,
  ToyotaLogo,
  VinfastLogo,
  VolkswagenLogo,
  VolvoLogo,
} from '@cardog-icons/react';

// Custom sharp vector SVGs for brands not in cardog library
function SkodaSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="50" cy="50" r="44" stroke="#256B34" strokeWidth="5" fill="#0C2814" />
      <path d="M46 22 L64 50 L46 78 L58 50 Z" fill="#2ECC71" />
      <circle cx="40" cy="50" r="6" fill="#2ECC71" />
      <path d="M40 28 C28 36 28 64 40 72 C32 60 32 40 40 28 Z" fill="#2ECC71" />
    </svg>
  );
}

function RenaultSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M50 8 L84 50 L50 92 L16 50 Z" stroke="#E6A100" strokeWidth="9" fill="none" strokeLinejoin="miter" />
      <path d="M50 26 L68 50 L50 74 L32 50 Z" stroke="#FFFFFF" strokeWidth="6" fill="none" strokeLinejoin="miter" />
    </svg>
  );
}

function PeugeotSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M22 15 H78 V60 C78 78 50 92 50 92 C50 92 22 78 22 60 Z" fill="#0A0F1D" stroke="#3B82F6" strokeWidth="4" />
      <path d="M46 32 C46 32 50 26 60 28 C60 32 56 36 54 40 C62 40 68 46 66 54 C64 60 56 62 52 62 L48 76 H42 L46 58 C40 56 38 48 42 40 Z" fill="#60A5FA" />
    </svg>
  );
}

function CitroenSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M22 38 L50 16 L78 38 L68 46 L50 30 L32 46 Z" fill="#DC2626" />
      <path d="M22 70 L50 48 L78 70 L68 78 L50 62 L32 78 Z" fill="#DC2626" />
    </svg>
  );
}

function CupraSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M50 18 L68 44 L50 54 L32 44 Z" fill="#C27A4E" />
      <path d="M25 46 L46 60 L50 82 L42 82 L38 66 L20 52 Z" fill="#C27A4E" />
      <path d="M75 46 L54 60 L50 82 L58 82 L62 66 L80 52 Z" fill="#C27A4E" />
    </svg>
  );
}

function OpelSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="50" cy="50" r="40" stroke="#F59E0B" strokeWidth="6" fill="none" />
      <polygon points="14,54 56,42 42,54 86,44 46,58 58,48" fill="#F59E0B" />
    </svg>
  );
}

function SuzukiSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M76 22 L24 45 L24 55 L58 42 L24 58 L24 78 L76 55 L76 45 L42 58 L76 42 Z" fill="#EF4444" />
    </svg>
  );
}

function SeatSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M26 30 L74 30 L64 45 L42 45 L38 52 L68 52 L60 70 L26 70 L34 55 L56 55 L60 48 L30 48 Z" fill="#DC2626" />
    </svg>
  );
}

function DaewooSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <ellipse cx="50" cy="70" rx="36" ry="12" stroke="#2563EB" strokeWidth="5" fill="none" />
      <path d="M50 25 C50 45 42 65 30 70 C40 60 42 45 42 30 Z" fill="#2563EB" />
      <path d="M50 25 C50 45 58 65 70 70 C60 60 58 45 58 30 Z" fill="#2563EB" />
      <path d="M50 20 L53 68 L47 68 Z" fill="#2563EB" />
    </svg>
  );
}

function ZeekrSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="24" y="24" width="22" height="52" rx="4" fill="#0284C7" />
      <rect x="54" y="24" width="22" height="52" rx="4" fill="#0284C7" />
      <rect x="30" y="38" width="10" height="24" fill="#080D18" />
      <rect x="60" y="38" width="10" height="24" fill="#080D18" />
    </svg>
  );
}

function SmartSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M50 20 C32 20 20 34 20 50 C20 66 32 80 50 80 C58 80 66 76 72 70 L64 62 C60 66 55 68 50 68 C38 68 32 58 32 50 C32 42 38 32 50 32 C55 32 60 34 64 38 L72 30 C66 24 58 20 50 20 Z" fill="#94A3B8" />
      <polygon points="68,36 84,50 68,64" fill="#F59E0B" />
    </svg>
  );
}

function MGSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <polygon points="30,15 70,15 88,35 88,65 70,85 30,85 12,65 12,35" stroke="#DC2626" strokeWidth="6" fill="#1E293B" />
      <text x="50" y="58" fontSize="26" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="#DC2626">MG</text>
    </svg>
  );
}

function GeelySvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="18" y="28" width="64" height="44" rx="8" stroke="#2563EB" strokeWidth="4" fill="#0F172A" />
      <line x1="39" y1="28" x2="39" y2="72" stroke="#2563EB" strokeWidth="2" />
      <line x1="61" y1="28" x2="61" y2="72" stroke="#2563EB" strokeWidth="2" />
      <line x1="18" y1="50" x2="82" y2="50" stroke="#2563EB" strokeWidth="2" />
    </svg>
  );
}

function CherySvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <ellipse cx="50" cy="50" rx="42" ry="26" stroke="#DC2626" strokeWidth="5" fill="none" />
      <path d="M40 64 L50 36 L60 64 M44 54 H56" stroke="#DC2626" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function HavalSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="12" y="34" width="76" height="32" rx="6" fill="#DC2626" />
      <text x="50" y="56" fontSize="15" fontWeight="900" fontFamily="sans-serif" textAnchor="middle" fill="#FFFFFF" letterSpacing="1">HAVAL</text>
    </svg>
  );
}

function ZazSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="50" cy="50" r="42" stroke="#2563EB" strokeWidth="5" fill="#0F172A" />
      <path d="M35 34 H65 L48 50 C58 50 65 56 65 65 C65 72 58 78 48 78 C38 78 32 72 32 65" stroke="#2563EB" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Master map of brand slug -> Component
const BRAND_COMPONENT_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  // Top Premium & Popular
  'bmw': BMWLogo,
  'mercedes-benz': MBLogo,
  'mercedes': MBLogo,
  'audi': AudiLogo,
  'porsche': PorscheIcon,
  'volkswagen': VolkswagenLogo,
  'vw': VolkswagenLogo,
  'tesla': TeslaLogo,
  'toyota': ToyotaLogo,
  'lexus': LexusLogo,
  'land-rover': LandroverLogo,
  'volvo': VolvoLogo,
  'ford': FordLogo,
  'honda': HondaLogo,
  'hyundai': HyundaiLogo,
  'kia': KiaLogo,
  'nissan': NissanLogo,
  'mazda': MazdaLogo,
  'subaru': SubaruLogo,
  'mitsubishi': MitsubishiLogo,
  'jeep': JeepLogo,
  'chevrolet': ChevroletLogo,
  'dodge': DodgeLogo,
  'ram': RAMLogo,
  'mini': MiniLogo,
  'alfa-romeo': AlfaRomeoLogo,
  'fiat': FiatLogo,
  'infiniti': InfinitiLogo,
  'acura': AcuraLogo,
  'genesis': GenesisLogo,
  'chrysler': ChryslerLogo,
  'cadillac': CadillacLogo,
  'lincoln': LincolnLogo,
  'byd': BYDLogo,
  'maserati': MaseratiLogo,
  'bentley': BentleyLogo,
  'aston-martin': AstonMartinLogo,
  'rolls-royce': RollsRoyceLogo,
  'ferrari': FerrariLogo,
  'lamborghini': LamborghiniLogo,
  'jaguar': JaguarLogo,
  'bugatti': BugattiLogo,
  'polestar': PolestarLogo,
  'lotus': LotusLogo,
  'lucid': LucidLogo,
  'rivian': RivianLogo,
  'gmc': GMCLogo,
  'buick': BuickLogo,
  'hummer': HummerLogo,
  'koenigsegg': KoenigseggLogo,
  'mclaren': MclarenLogo,
  'pagani': PaganiLogo,
  'vinfast': VinfastLogo,

  // Custom high-definition SVGs
  'skoda': SkodaSvg,
  'renault': RenaultSvg,
  'peugeot': PeugeotSvg,
  'citroen': CitroenSvg,
  'cupra': CupraSvg,
  'seat': SeatSvg,
  'opel': OpelSvg,
  'suzuki': SuzukiSvg,
  'daewoo': DaewooSvg,
  'zeekr': ZeekrSvg,
  'smart': SmartSvg,
  'mg': MGSvg,
  'geely': GeelySvg,
  'chery': CherySvg,
  'haval': HavalSvg,
  'zaz': ZazSvg,
};

export interface BrandLogoProps {
  name?: string;
  slug?: string;
  logoUrl?: string | null;
  className?: string;
}

export function BrandLogo({ name = '', slug = '', logoUrl, className = 'w-6 h-6' }: BrandLogoProps) {
  // Normalize slug
  const normalizedSlug = (slug || name)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');

  const Component = BRAND_COMPONENT_MAP[normalizedSlug];

  if (Component) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`}>
        <Component className="w-full h-full object-contain" />
      </span>
    );
  }

  // If there's a valid remote logo URL (and not an unsplash car picture)
  if (logoUrl && !logoUrl.includes('unsplash.com')) {
    return (
      <img
        src={logoUrl}
        alt={name || slug}
        className={`object-contain inline-block shrink-0 ${className}`}
        loading="lazy"
      />
    );
  }

  // Fallback: Elegant metallic monogram emblem badge
  const initial = (name || slug || '?').charAt(0).toUpperCase();

  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-gradient-to-br from-slate-700 via-slate-800 to-slate-950 text-white font-black text-xs border border-white/20 shadow-inner shrink-0 ${className}`}
      title={name || slug}
    >
      {initial}
    </span>
  );
}
