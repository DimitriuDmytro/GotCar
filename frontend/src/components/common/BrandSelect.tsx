'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X, Check, Car } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export interface BrandItem {
  id?: string;
  name: string;
  slug: string;
  isPopular?: boolean;
  logoUrl?: string | null;
}

interface BrandSelectProps {
  brands: BrandItem[];
  value: string; // selected slug or empty string for all
  onChange: (slug: string) => void;
  placeholder?: string;
  className?: string;
  theme?: 'dark' | 'light';
}

export function BrandSelect({
  brands = [],
  value = '',
  onChange,
  placeholder = 'Всі марки',
  className = '',
  theme = 'dark',
}: BrandSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Find currently selected brand
  const selectedBrand = brands.find(
    (b) => b.slug === value || b.name.toLowerCase() === value.toLowerCase()
  );

  // Filter brands based on search
  const filteredBrands = brands.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  const handleSelect = (slug: string) => {
    onChange(slug);
    setIsOpen(false);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setIsOpen(false);
    setSearch('');
  };

  const isDark = theme === 'dark';

  return (
    <div ref={containerRef} className={`relative ${isOpen ? 'z-50' : 'z-10'} ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between text-left transition-all ${
          isDark
            ? 'bg-[#080D18] text-white border border-white/10 hover:border-white/20 rounded-xl px-3.5 py-3 text-sm font-medium'
            : 'bg-slate-50 text-slate-800 border border-slate-200 hover:border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-semibold'
        } ${isOpen ? 'ring-2 ring-[#246BFD] border-transparent' : ''}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedBrand ? (
            <>
              <BrandLogo
                slug={selectedBrand.slug}
                name={selectedBrand.name}
                logoUrl={selectedBrand.logoUrl}
                className="w-5 h-5 shrink-0"
              />
              <span className="truncate">{selectedBrand.name}</span>
            </>
          ) : (
            <>
              <div
                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                  isDark ? 'bg-white/10 text-[#8491A5]' : 'bg-slate-200 text-slate-500'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
              </div>
              <span className={isDark ? 'text-[#8491A5]' : 'text-slate-500'}>{placeholder}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 ml-2">
          {selectedBrand && (
            <span
              onClick={handleClear}
              className={`p-1 rounded-md transition-colors ${
                isDark ? 'text-[#8491A5] hover:text-white hover:bg-white/10' : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200'
              }`}
              title="Скинути марку"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isDark ? 'text-[#8491A5]' : 'text-slate-400'
            } ${isOpen ? 'rotate-180 text-[#246BFD]' : ''}`}
          />
        </div>
      </button>

      {/* Floating Dropdown */}
      {isOpen && (
        <div
          className={`absolute left-0 top-full mt-2 w-full min-w-[240px] sm:min-w-[280px] max-w-[calc(100vw-2rem)] rounded-2xl shadow-2xl z-[100] overflow-hidden border backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-[#0D1522]/98 border-white/20 text-white shadow-black/80'
              : 'bg-white border-slate-200 text-slate-900 shadow-slate-300/60'
          }`}
        >
          {/* Search Header */}
          <div className={`p-2.5 border-b ${isDark ? 'border-white/10 bg-[#121B2A]' : 'border-slate-100 bg-slate-50'}`}>
            <div className="relative">
              <Search
                className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${
                  isDark ? 'text-[#8491A5]' : 'text-slate-400'
                }`}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Пошук марки (напр. BMW, Audi)..."
                className={`w-full rounded-xl pl-9 pr-7 py-2 text-xs font-medium focus:outline-none transition-all ${
                  isDark
                    ? 'bg-[#080D18] border border-white/10 text-white placeholder-[#8491A5] focus:border-[#246BFD]'
                    : 'bg-white border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#246BFD]'
                }`}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5 divide-y divide-white/5 scrollbar-thin">
            {/* All Brands Option */}
            {!search && (
              <button
                type="button"
                onClick={() => handleSelect('')}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  !value
                    ? isDark
                      ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/25'
                      : 'bg-[#246BFD] text-white'
                    : isDark
                    ? 'hover:bg-white/5 text-slate-300 hover:text-white'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      !value ? 'bg-white/20 text-white' : isDark ? 'bg-white/10 text-[#8491A5]' : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" />
                  </div>
                  <span>Всі марки</span>
                </div>
                {!value && <Check className="w-4 h-4 shrink-0" />}
              </button>
            )}

            {filteredBrands.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                Марку за запитом &quot;{search}&quot; не знайдено
              </div>
            ) : (
              filteredBrands.map((b) => {
                const isSelected = value === b.slug || value.toLowerCase() === b.name.toLowerCase();

                return (
                  <button
                    key={b.slug}
                    type="button"
                    onClick={() => handleSelect(b.slug)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? isDark
                          ? 'bg-[#246BFD] text-white shadow-md shadow-[#246BFD]/25'
                          : 'bg-[#246BFD] text-white'
                        : isDark
                        ? 'hover:bg-white/5 text-slate-300 hover:text-white'
                        : 'hover:bg-slate-100 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center p-0.5 shrink-0 ${
                          isSelected
                            ? 'bg-white text-slate-900'
                            : isDark
                            ? 'bg-white/10 text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <BrandLogo
                          slug={b.slug}
                          name={b.name}
                          logoUrl={b.logoUrl}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="truncate">{b.name}</span>
                    </div>

                    {isSelected ? (
                      <Check className="w-4 h-4 shrink-0" />
                    ) : b.isPopular ? (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-amber-300">
                        Top
                      </span>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
