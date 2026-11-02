'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Inbox,
  Phone,
  Send,
  MessageCircle,
  MessageSquare,
  Sparkles,
  CheckCircle,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Filter,
  Kanban,
  Table as TableIcon,
  Search,
  DollarSign,
  Car,
  FileText,
  Clock,
  ArrowRight,
  X,
  Edit3,
  Check,
  Eye,
  Crop,
  Image as ImageIcon,
  ZoomIn,
  ShieldCheck,
  Zap,
  Compass,
  Layers,
  Trash2,
  Star,
  GripVertical,
  ChevronsRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';
import { getFeatureLabel } from '@/lib/carOptions';
import { MarketPriceWidget } from '@/components/admin/MarketPriceWidget';

interface KanbanColumn {
  id: string;
  title: string;
  color: string;
  badgeBg: string;
  borderColor: string;
  icon: any;
}

const KANBAN_COLUMNS: KanbanColumn[] = [
  {
    id: 'NEW',
    title: '1. Нові заявки',
    color: 'text-amber-400',
    badgeBg: 'bg-amber-500/10',
    borderColor: 'border-amber-500/30',
    icon: Inbox,
  },
  {
    id: 'CONTACTED',
    title: '2. Зідзвонилися',
    color: 'text-purple-400',
    badgeBg: 'bg-purple-500/10',
    borderColor: 'border-purple-500/30',
    icon: Phone,
  },
  {
    id: 'IN_PROGRESS',
    title: '3. Огляд на СТО / Фото',
    color: 'text-sky-400',
    badgeBg: 'bg-sky-500/10',
    borderColor: 'border-sky-500/30',
    icon: Sparkles,
  },
  {
    id: 'PUBLISHED',
    title: '4. Опубліковано',
    color: 'text-emerald-400',
    badgeBg: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/30',
    icon: CheckCircle,
  },
  {
    id: 'CLOSED',
    title: '5. Успішно продано',
    color: 'text-blue-400',
    badgeBg: 'bg-blue-500/10',
    borderColor: 'border-blue-500/30',
    icon: ExternalLink,
  },
  {
    id: 'REJECTED',
    title: '6. Відхилено / Архів',
    color: 'text-rose-400',
    badgeBg: 'bg-rose-500/10',
    borderColor: 'border-rose-500/30',
    icon: Inbox,
  },
];

function AdminSubmissionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlStatus = searchParams.get('status');

  const [submissions, setSubmissions] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [statusFilter, setStatusFilter] = useState(urlStatus || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishingId, setIsPublishingId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [isConvertingId, setIsConvertingId] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<{ message: string; listingId?: string } | null>(null);

  // Drag & drop state
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [draggingSubId, setDraggingSubId] = useState<string | null>(null);

  // Note editor modal state
  const [editingNoteSub, setEditingNoteSub] = useState<any | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Submission detail & Photo gallery modal
  const [selectedSubDetails, setSelectedSubDetails] = useState<any | null>(null);
  const [activeModalPhotoIdx, setActiveModalPhotoIdx] = useState<number>(0);

  const handleReorderModalPhoto = async (fromIdx: number, toIdx: number) => {
    if (!selectedSubDetails) return;
    const currentPhotos = getSubPhotos(selectedSubDetails);
    if (toIdx < 0 || toIdx >= currentPhotos.length || fromIdx === toIdx) return;

    const updated = [...currentPhotos];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);

    const updatedSub = {
      ...selectedSubDetails,
      photos: JSON.stringify(updated),
    };
    setSelectedSubDetails(updatedSub);
    setActiveModalPhotoIdx(toIdx);
    setSubmissions((prev) =>
      prev.map((s) => (s.id === selectedSubDetails.id ? updatedSub : s))
    );

    try {
      await fetch(`/api/submissions/${selectedSubDetails.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ photos: JSON.stringify(updated) }),
      });
    } catch (e) {
      console.error('Failed to sync reordered photos:', e);
    }
  };

  // Photo Editor modal for submission photos
  const [editingPhotoModal, setEditingPhotoModal] = useState<{ sub: any; photoUrl: string; photoIdx: number } | null>(null);

  // Active Stage Tab (null = all kanban columns, or stage ID like 'NEW', 'IN_PROGRESS' for grid view)
  const [activeStageTab, setActiveStageTab] = useState<string | null>(null);

  const getCarColor = (sub: any): string => {
    if (sub.parsedSpecs?.color) return sub.parsedSpecs.color;
    if (sub.color) return sub.color;
    if (typeof sub.specs === 'string') {
      try {
        const parsed = JSON.parse(sub.specs);
        if (parsed.color) return parsed.color;
      } catch {}
    }
    return 'Не вказано';
  };

  const getColorHex = (colorName: string): string => {
    if (!colorName) return '#64748B';
    const c = colorName.toLowerCase();
    if (c.includes('сір') || c.includes('сер') || c.includes('grey') || c.includes('gray')) return '#94A3B8';
    if (c.includes('біл') || c.includes('white')) return '#F8FAFC';
    if (c.includes('чорн') || c.includes('black')) return '#1E293B';
    if (c.includes('синій') || c.includes('блакит') || c.includes('голуб') || c.includes('blue')) return '#3B82F6';
    if (c.includes('червон') || c.includes('red')) return '#EF4444';
    if (c.includes('зелен') || c.includes('green')) return '#10B981';
    if (c.includes('корич') || c.includes('brown')) return '#92400E';
    if (c.includes('жовт') || c.includes('yellow')) return '#F59E0B';
    if (c.includes('срібл') || c.includes('silver')) return '#CBD5E1';
    if (c.includes('беж') || c.includes('beige')) return '#D97706';
    if (c.includes('помаранч') || c.includes('orange')) return '#F97316';
    return '#60A5FA';
  };

  const getSubPhotos = (sub: any): string[] => {
    if (!sub) return [];
    if (Array.isArray(sub.parsedPhotos) && sub.parsedPhotos.length > 0) return sub.parsedPhotos;
    if (typeof sub.photos === 'string') {
      try {
        const p = JSON.parse(sub.photos);
        return Array.isArray(p) ? p : [p];
      } catch {
        return [];
      }
    }
    if (Array.isArray(sub.photos)) return sub.photos;
    return [];
  };

  useEffect(() => {
    if (urlStatus !== null && urlStatus !== undefined) {
      setStatusFilter(urlStatus);
    }
  }, [urlStatus]);

  const loadSubmissions = async () => {
    setIsLoading(true);
    try {
      // In Kanban view, fetch all submissions to populate the pipeline
      const statusParam = viewMode === 'kanban' ? undefined : (statusFilter || undefined);
      const res = await api.adminGetSubmissions({ status: statusParam, limit: 100 });
      if (res.success) {
        const formatted = (res.items || []).map((sub: any) => ({
          ...sub,
          parsedPhotos: getSubPhotos(sub),
        }));
        setSubmissions(formatted);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };


  useEffect(() => {
    loadSubmissions();
  }, [statusFilter, viewMode]);

  const handleStatusChange = async (id: string, newStatus: string) => {
    // Optimistic UI update
    setSubmissions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: newStatus } : s))
    );

    try {
      await api.adminUpdateSubmissionStatus(id, newStatus);
    } catch (e: any) {
      alert(e.message || 'Помилка зміни статусу.');
      loadSubmissions();
    }
  };

  const handleDirectPublish = async (sub: any) => {
    if (!confirm(`Опублікувати авто "${sub.brand} ${sub.model} (${sub.year})" на сайт прямо зараз?`)) {
      return;
    }
    setIsPublishingId(sub.id);
    try {
      const res = await api.adminPublishSubmissionDirect(sub.id);
      if (res.success) {
        setSuccessBanner({
          message: `Автомобіль "${sub.brand} ${sub.model}" успішно створено та опубліковано на GotCar!`,
          listingId: res.listing?.id,
        });
        loadSubmissions();
        if (selectedSubDetails?.id === sub.id) {
          setSelectedSubDetails(null);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Помилка публікації заявки');
    } finally {
      setIsPublishingId(null);
    }
  };

  const handleDeleteSubmission = async (id: string, carTitle?: string) => {
    const title = carTitle || 'це оголошення';
    const isConfirmed = window.confirm(
      `Ви впевнені, що хочете повністю та безповоротно видалити заявку "${title}"?\n\nВсі фотографії, технічні характеристики та зв'язані дані будуть видалені з бази даних. Цю дію неможливо скасувати.`
    );
    if (!isConfirmed) return;

    setIsDeletingId(id);
    try {
      const res = await api.adminDeleteSubmission(id, true);
      if (res.success) {
        setSuccessBanner({
          message: `Заявку "${title}" успішно видалено з системи!`,
        });
        setSubmissions((prev) => prev.filter((s) => s.id !== id));
        if (selectedSubDetails?.id === id) {
          setSelectedSubDetails(null);
        }
      }
    } catch (err: any) {
      alert(err.message || 'Помилка видалення заявки.');
    } finally {
      setIsDeletingId(null);
    }
  };


  const handleConvertToListing = async (subOrId: any, existingListingId?: string | null) => {
    let sub = typeof subOrId === 'object' && subOrId !== null ? subOrId : submissions.find((s) => s.id === subOrId);
    const id = typeof subOrId === 'string' ? subOrId : subOrId?.id;
    const targetListingId = sub?.createdListingId || existingListingId;

    setSelectedSubDetails(null);

    // If the submission already has an active listing, jump straight to editing it!
    if (targetListingId) {
      window.location.href = `/admin/listings/${targetListingId}`;
      return;
    }

    const targetSubId = sub?.id || id;
    if (targetSubId) {
      setIsConvertingId(targetSubId);
      try {
        const convertRes = await api.adminConvertSubmission(targetSubId);
        if (convertRes.success) {
          if (convertRes.existingListingId) {
            window.location.href = `/admin/listings/${convertRes.existingListingId}`;
            return;
          }
          if (convertRes.draft) {
            const d = convertRes.draft;
            const q = new URLSearchParams();
            Object.entries(d).forEach(([key, val]) => {
              if (val !== undefined && val !== null) {
                if (typeof val === 'object') {
                  q.set(key, JSON.stringify(val));
                } else {
                  q.set(key, String(val));
                }
              }
            });
            window.location.href = `/admin/listings/create?${q.toString()}`;
            return;
          }
        }
      } catch (err) {
        console.error('Error converting submission via API, falling back to client draft params:', err);
      } finally {
        setIsConvertingId(null);
      }
    }

    if (!sub && id) {
      setIsConvertingId(id);
      try {
        const res = await api.adminGetSubmissionById(id);
        if (res.success && res.submission) {
          sub = res.submission;
        }
      } catch {}
      setIsConvertingId(null);
    }

    if (sub) {
      let sp: any = sub.parsedSpecs || {};
      if (!sp && sub.specs) {
        try {
          sp = typeof sub.specs === 'string' ? JSON.parse(sub.specs) : sub.specs;
        } catch {}
      }

      const photos = sub.parsedPhotos || [];

      const q = new URLSearchParams({
        submissionId: sub.id,
        brandName: sub.brand || '',
        modelName: sub.model || '',
        year: String(sub.year || ''),
        month: sp.month ? String(sp.month) : '',
        mileage: String(sub.mileage || ''),
        priceUsd: String(sub.price || ''),
        city: sub.city || sp.city || 'Київ',
        region: sub.region || sp.region || 'Київська обл.',
        vin: sub.vin || '',
        vinVerified: String(Boolean(sub.vinVerified)),
        color: sp.color || sub.color || '',
        bodyType: sp.bodyType || sub.bodyType || '',
        fuelType: sp.fuelType || sub.fuelType || '',
        engineType: sp.engineType || '',
        engineVolume: String(sp.engineVolume || ''),
        enginePower: String(sp.enginePower || ''),
        enginePowerKw: String(sp.enginePowerKw || ''),
        cylindersCount: sp.cylindersCount ? String(sp.cylindersCount) : '',
        aspiration: sp.aspiration || '',
        hybridType: sp.hybridType || '',
        fuelConsumptionCity: sp.fuelConsumptionCity ? String(sp.fuelConsumptionCity) : '',
        fuelConsumptionHighway: sp.fuelConsumptionHighway ? String(sp.fuelConsumptionHighway) : '',
        fuelConsumptionCombined: sp.fuelConsumptionCombined ? String(sp.fuelConsumptionCombined) : '',
        ecoStandard: sp.ecoStandard || '',
        gearbox: sp.gearbox || sub.gearbox || '',
        gearsCount: sp.gearsCount ? String(sp.gearsCount) : '',
        driveType: sp.driveType || '',
        doorsCount: sp.doorsCount ? String(sp.doorsCount) : '',
        seatsCount: sp.seatsCount ? String(sp.seatsCount) : '',
        condition: sp.condition || '',
        originCountry: sp.originCountry || '',
        firstRegistrationCountry: sp.firstRegistrationCountry || '',
        ownersCount: sp.ownersCount ? String(sp.ownersCount) : '1',
        technicalCondition: sp.technicalCondition || '',
        isCustomsCleared: String(sp.isCustomsCleared !== undefined ? sp.isCustomsCleared : true),
        hasServiceBook: String(sp.hasServiceBook !== undefined ? sp.hasServiceBook : true),
        hasAccident: String(Boolean(sp.hasAccident || sub.hasAccident)),
        accidentDescription: sp.accidentDescription || sub.accidentDescription || '',
        description: sub.description || '',
        photos: JSON.stringify(photos),
        features: typeof sub.features === 'string' ? sub.features : JSON.stringify(sub.features || []),
      });

      window.location.href = `/admin/listings/create?${q.toString()}`;
      return;
    }

    if (id) {
      window.location.href = `/admin/listings/create?submissionId=${id}`;
    }
  };

  const handlePhotoEditedInSubmission = async (newUrl: string) => {
    if (!editingPhotoModal) return;
    const { sub, photoIdx } = editingPhotoModal;
    const currentPhotos: string[] = sub.parsedPhotos || [];
    const updatedPhotos = [...currentPhotos];
    updatedPhotos[photoIdx] = newUrl;

    setSubmissions((prev) =>
      prev.map((s) => (s.id === sub.id ? { ...s, parsedPhotos: updatedPhotos, photos: JSON.stringify(updatedPhotos) } : s))
    );
    if (selectedSubDetails?.id === sub.id) {
      setSelectedSubDetails((prev: any) => ({ ...prev, parsedPhotos: updatedPhotos, photos: JSON.stringify(updatedPhotos) }));
    }
    setEditingPhotoModal(null);

    // Save to Supabase immediately so the edited photo is persisted
    try {
      await api.adminUpdateSubmission(sub.id, { photos: JSON.stringify(updatedPhotos) });
    } catch (e) {
      console.error('Failed to save edited photo to DB:', e);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggingSubId(id);
  };

  const handleDragEnd = () => {
    setDraggingSubId(null);
    setDragOverCol(null);
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    if (dragOverCol !== colId) {
      setDragOverCol(colId);
    }
  };

  const handleDragLeave = (e: React.DragEvent, colId: string) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (dragOverCol === colId) {
      setDragOverCol(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingSubId;
    setDragOverCol(null);
    setDraggingSubId(null);

    if (id) {
      handleStatusChange(id, targetStatus);
    }
  };

  // Move stage helpers
  const handleStepStatus = (sub: any, direction: 'prev' | 'next') => {
    const colIds = KANBAN_COLUMNS.map((c) => c.id);
    const currIdx = colIds.indexOf(sub.status);
    if (currIdx === -1) return;

    const nextIdx = direction === 'next' ? currIdx + 1 : currIdx - 1;
    if (nextIdx >= 0 && nextIdx < colIds.length) {
      handleStatusChange(sub.id, colIds[nextIdx]);
    }
  };

  // Note saving
  const handleOpenNoteModal = (sub: any) => {
    setEditingNoteSub(sub);
    setNoteInput(sub.adminNotes || '');
  };

  const handleSaveNote = async () => {
    if (!editingNoteSub) return;
    setIsSavingNote(true);
    try {
      await api.adminUpdateSubmissionStatus(editingNoteSub.id, editingNoteSub.status, noteInput);
      setSubmissions((prev) =>
        prev.map((s) => (s.id === editingNoteSub.id ? { ...s, adminNotes: noteInput } : s))
      );
      if (selectedSubDetails?.id === editingNoteSub.id) {
        setSelectedSubDetails((prev: any) => ({ ...prev, adminNotes: noteInput }));
      }
      setEditingNoteSub(null);
    } catch (e: any) {
      alert(e.message || 'Помилка збереження нотатки.');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Filtered submissions
  const filteredSubmissions = submissions.filter((s) => {
    const q = searchQuery.toLowerCase();
    const name = s.name?.toLowerCase() || '';
    const brand = s.brand?.toLowerCase() || '';
    const model = s.model?.toLowerCase() || '';
    const phone = s.phone || '';
    const vin = s.vin?.toLowerCase() || '';
    const city = s.city?.toLowerCase() || '';
    const notes = s.adminNotes?.toLowerCase() || '';
    return name.includes(q) || brand.includes(q) || model.includes(q) || phone.includes(q) || vin.includes(q) || city.includes(q) || notes.includes(q);
  });

  // Calculate Pipeline Metrics
  const totalPipelineSum = filteredSubmissions
    .filter((s) => s.status !== 'REJECTED')
    .reduce((acc, s) => acc + (Number(s.price) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
              <span>Заявки на продаж (CRM Воронка)</span>
            </h1>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#246BFD]/20 text-[#246BFD] border border-[#246BFD]/30 uppercase tracking-wider hidden sm:inline-block">
              Kanban CRM
            </span>
          </div>
          <p className="text-xs text-[#8491A5] mt-1">
            Клієнтські звернення з форми «Продати авто» (/sell). Перетягуйте картки за етапами угоди.
          </p>
        </div>

        {/* View Switcher & Pipeline Stats */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Total Value Badge */}
          <div className="px-3.5 py-2 rounded-xl bg-[#151E2E] border border-white/10 text-xs flex items-center gap-2">
            <span className="text-[#8491A5]">Воронка:</span>
            <span className="font-bold text-emerald-400 font-mono">
              ${totalPipelineSum.toLocaleString()} USD
            </span>
            <span className="text-[#8491A5] text-[10px]">({filteredSubmissions.length} заявок)</span>
          </div>

          {/* Toggle View: Kanban / Table */}
          <div className="flex items-center bg-[#151E2E] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'kanban'
                  ? 'bg-[#246BFD] text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'table'
                  ? 'bg-[#246BFD] text-white shadow-md'
                  : 'text-[#8491A5] hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Таблиця</span>
            </button>
          </div>
        </div>
      </div>

      {/* STAGE TABS BAR */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => {
            setViewMode('kanban');
            setActiveStageTab(null);
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
            viewMode === 'kanban' && activeStageTab === null
              ? 'bg-[#246BFD] text-white shadow-lg shadow-[#246BFD]/30'
              : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
          }`}
        >
          <Kanban className="w-3.5 h-3.5" />
          <span>Всі колонки (Канбан)</span>
          <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px]">
            {filteredSubmissions.length}
          </span>
        </button>

        {KANBAN_COLUMNS.map((col) => {
          const Icon = col.icon;
          const colSubs = filteredSubmissions.filter((s) => s.status === col.id);
          const colSum = colSubs.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
          const isActive = viewMode === 'kanban' && activeStageTab === col.id;

          return (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setViewMode('kanban');
                setActiveStageTab(col.id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ${
                isActive
                  ? 'bg-[#246BFD] text-white shadow-lg shadow-[#246BFD]/30 ring-1 ring-white/30'
                  : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : col.color}`} />
              <span>{col.title}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${isActive ? 'bg-white/25 text-white' : 'bg-white/10 text-slate-300'}`}>
                {colSubs.length}
              </span>
              {colSum > 0 && (
                <span className={`text-[10px] font-mono ${isActive ? 'text-white/80' : 'text-emerald-400'}`}>
                  ${Math.round(colSum / 1000)}k
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            setViewMode('table');
            setActiveStageTab(null);
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 ml-auto ${
            viewMode === 'table'
              ? 'bg-[#246BFD] text-white shadow-lg shadow-[#246BFD]/30'
              : 'bg-[#151E2E] text-[#8491A5] hover:text-white hover:bg-[#1A263B] border border-white/5'
          }`}
        >
          <TableIcon className="w-3.5 h-3.5" />
          <span>Таблиця</span>
        </button>
      </div>

      {/* Control Bar: Search and Table Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#151E2E] p-3 rounded-2xl border border-white/5">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8491A5] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Швидкий пошук за маркою, клієнтом, тел..."
            className="w-full bg-[#080D18] border border-white/10 rounded-xl pl-9 pr-3.5 py-2 text-xs text-white placeholder:text-[#8491A5] focus:outline-none focus:border-[#246BFD]"
          />
        </div>

        {viewMode === 'table' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#080D18] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#246BFD] w-full sm:w-auto"
          >
            <option value="">Всі статуси</option>
            <option value="NEW">1. Нові заявки (NEW)</option>
            <option value="CONTACTED">2. Зідзвонилися (CONTACTED)</option>
            <option value="IN_PROGRESS">3. Огляд на СТО / Фото (IN_PROGRESS)</option>
            <option value="PUBLISHED">4. Опубліковано (PUBLISHED)</option>
            <option value="CLOSED">5. Успішно продано (CLOSED)</option>
            <option value="REJECTED">6. Відхилено (REJECTED)</option>
          </select>
        )}
      </div>

      {/* Success Banner */}
      {successBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center justify-between animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successBanner.message}</span>
            {successBanner.listingId && (
              <Link
                href={`/cars/${successBanner.listingId}`}
                target="_blank"
                className="underline ml-2 text-white hover:text-emerald-300 inline-flex items-center gap-1"
              >
                <span>Відкрити на сайті</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>
          <button onClick={() => setSuccessBanner(null)} className="text-emerald-300 hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {/* KANBAN / STAGE GRID VIEW */}
      {viewMode === 'kanban' && (
        <>
          {/* OPTION A: STAGE GRID VIEW (When a specific stage tab is selected) */}
          {activeStageTab !== null ? (
            (() => {
              const activeColConfig = KANBAN_COLUMNS.find((c) => c.id === activeStageTab) || KANBAN_COLUMNS[0];
              const ActiveColIcon = activeColConfig.icon;
              const stageSubmissions = filteredSubmissions.filter((s) => s.status === activeStageTab);
              const stageSum = stageSubmissions.reduce((acc, s) => acc + (Number(s.price) || 0), 0);

              return (
                <div className="space-y-4 animate-fadeIn">
                  {/* Stage Banner Bar */}
                  <div className="p-4 sm:p-5 rounded-3xl bg-[#151E2E] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
                    <div className="flex items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => setActiveStageTab(null)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#080D18] hover:bg-white/10 text-white font-bold text-xs border border-white/10 transition-all hover:-translate-x-0.5"
                      >
                        <ChevronLeft className="w-4 h-4 text-[#246BFD]" />
                        <span>← Всі колонки</span>
                      </button>

                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl ${activeColConfig.badgeBg} ${activeColConfig.color} flex items-center justify-center shrink-0 shadow-md`}>
                          <ActiveColIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h2 className="text-base sm:text-lg font-black text-white">
                              {activeColConfig.title}
                            </h2>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#246BFD]/20 text-[#246BFD] border border-[#246BFD]/30">
                              {stageSubmissions.length} авто
                            </span>
                          </div>
                          <p className="text-xs text-[#8491A5] mt-0.5">
                            Сумарний бюджет стадії: <strong className="text-emerald-400 font-mono">${stageSum.toLocaleString()} USD</strong>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs text-[#8491A5]">Формат:</span>
                      <span className="px-3 py-1.5 rounded-xl bg-[#080D18] text-white text-xs font-bold border border-white/10 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#246BFD]" />
                        <span>Сітка карток у рядок (як на фото)</span>
                      </span>
                    </div>
                  </div>

                  {/* The Grid: Cards in rows wrapping to next row */}
                  {stageSubmissions.length === 0 ? (
                    <div className="h-64 rounded-3xl bg-[#151E2E] border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-6 text-[#8491A5]">
                      <ActiveColIcon className="w-12 h-12 opacity-30 mb-2" />
                      <p className="text-sm font-bold text-white">У цій стадії поки немає заявок</p>
                      <p className="text-xs text-[#8491A5] mt-1">Ви можете перетягнути сюди картку на дошці Канбан або змінити її статус</p>
                      <button
                        type="button"
                        onClick={() => setActiveStageTab(null)}
                        className="mt-4 px-4 py-2 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold transition-all shadow-md"
                      >
                        Повернутися до всіх колонок
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                      {stageSubmissions.map((sub) => {
                        const photos = getSubPhotos(sub);
                        const hasPhoto = photos.length > 0;
                        const carColor = getCarColor(sub);
                        const colorHex = getColorHex(carColor);

                        return (
                          <div
                            key={sub.id}
                            onClick={() => {
                              setSelectedSubDetails(sub);
                              setActiveModalPhotoIdx(0);
                            }}
                            className="group bg-[#151E2E] rounded-3xl p-4 border border-white/5 hover:border-[#246BFD]/60 hover:bg-[#1A263B] shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 flex flex-col justify-between"
                          >
                            <div>
                              {/* Full Photo 16:9 like in Photo 2 */}
                              {hasPhoto ? (
                                <div className="relative aspect-[16/9] rounded-2xl overflow-hidden mb-3 bg-[#080D18]">
                                  <img
                                    src={photos[0]}
                                    alt=""
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-bold">
                                    <Eye className="w-4 h-4" />
                                    <span>Переглянути ({photos.length})</span>
                                  </div>
                                  {photos.length > 1 && (
                                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-lg bg-black/80 text-white font-mono text-[10px] font-bold">
                                      +{photos.length - 1} фото
                                    </span>
                                  )}
                                  {(sub.status === 'CLOSED' || sub.status === 'SOLD') && (
                                    <div className="absolute inset-0 bg-red-950/35 flex items-center justify-center pointer-events-none overflow-hidden">
                                      <div className="w-[120%] bg-red-600/95 border-y border-white/75 py-1.5 flex items-center justify-center shadow-lg transform -rotate-6">
                                        <span className="text-white font-black italic text-sm tracking-[0.2em] uppercase">
                                          ПРОДАНО
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="aspect-[16/9] rounded-2xl bg-[#080D18] border border-dashed border-white/10 mb-3 flex items-center justify-center text-[#8491A5] text-xs">
                                  <Car className="w-8 h-8 opacity-40 mr-2" />
                                  <span>Без фото (клік для деталей)</span>
                                </div>
                              )}

                              {/* Car Title & Price */}
                              <div className="mb-2">
                                <h3 className="font-black text-sm text-white group-hover:text-[#246BFD] transition-colors leading-tight">
                                  {sub.brand} {sub.model}
                                </h3>
                                <div className="flex items-center justify-between mt-1">
                                  <span className="text-emerald-400 font-black font-mono text-sm">
                                    ${sub.price?.toLocaleString()} USD
                                  </span>
                                  <span className="text-white font-bold text-xs">{sub.year} р.</span>
                                </div>
                              </div>

                              {/* Pills: Mileage, City, Color */}
                              <div className="flex items-center gap-1.5 text-[11px] text-[#8491A5] mb-3 flex-wrap">
                                {sub.mileage && (
                                  <span className="px-2 py-0.5 rounded-lg bg-white/5 font-mono text-slate-300 font-medium">
                                    {sub.mileage.toLocaleString()} км
                                  </span>
                                )}
                                {sub.city && (
                                  <span className="px-2 py-0.5 rounded-lg bg-white/5 text-slate-300">
                                    📍 {sub.city}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded-lg bg-white/5 flex items-center gap-1.5 text-slate-300 font-medium">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full border border-white/40 shadow-sm shrink-0"
                                    style={{ backgroundColor: colorHex }}
                                  />
                                  <span>{carColor}</span>
                                </span>
                              </div>

                              {/* Client info */}
                              <div className="pt-2.5 border-t border-white/5 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-white truncate max-w-[140px]">
                                    {sub.name}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-lg bg-[#246BFD]/20 text-[#246BFD] text-[10px] font-bold uppercase tracking-wider">
                                    {sub.contactMethod}
                                  </span>
                                </div>

                                <a
                                  href={`tel:${String(sub.phone).replace(/\s+/g, '')}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-xs text-[#246BFD] hover:underline flex items-center gap-1 font-mono font-bold pt-0.5"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  <span>{sub.phone}</span>
                                </a>
                              </div>

                              {/* Notes preview */}
                              {sub.adminNotes && (
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenNoteModal(sub);
                                  }}
                                  className="mt-2.5 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 leading-tight cursor-pointer hover:bg-amber-500/20 transition-colors"
                                  title="Клікніть, щоб змінити примітку"
                                >
                                  <div className="font-bold text-[9px] uppercase tracking-wider mb-0.5 opacity-80 flex items-center gap-1">
                                    <FileText className="w-3 h-3 text-amber-400" />
                                    <span>ПРИМІТКА / НОТАТКА:</span>
                                  </div>
                                  <p className="line-clamp-2">{sub.adminNotes}</p>
                                </div>
                              )}
                            </div>

                            {/* Card Action Toolbar */}
                            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-1" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStepStatus(sub, 'prev')}
                                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white"
                                  title="Попередній статус"
                                >
                                  <ChevronLeft className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleStepStatus(sub, 'next')}
                                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white"
                                  title="Наступний статус"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSubDetails(sub);
                                    setActiveModalPhotoIdx(0);
                                  }}
                                  className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white transition-colors"
                                  title="Переглянути фото та повні деталі"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleOpenNoteModal(sub)}
                                  className={`p-2 rounded-xl transition-colors ${
                                    sub.adminNotes
                                      ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 ring-1 ring-amber-500/30'
                                      : 'bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white'
                                  }`}
                                  title={sub.adminNotes ? `Примітка: ${sub.adminNotes}` : 'Додати примітку / нотатку (тел. клієнта тощо)'}
                                >
                                  <FileText className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  disabled={isConvertingId === sub.id}
                                  onClick={() => handleConvertToListing(sub)}
                                  className="p-2 rounded-xl bg-white/5 hover:bg-[#246BFD] text-[#8491A5] hover:text-white transition-colors disabled:opacity-50"
                                  title="Налаштувати оголошення на сайті"
                                >
                                  <Sparkles className={`w-4 h-4 ${isConvertingId === sub.id ? 'animate-spin text-[#246BFD]' : ''}`} />
                                </button>

                                {(sub.status === 'IN_PROGRESS' || sub.status === 'NEW') && (
                                  <button
                                    type="button"
                                    onClick={() => handleDirectPublish(sub)}
                                    disabled={isPublishingId === sub.id}
                                    className="p-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white transition-colors"
                                    title="Опублікувати на сайт в 1 клік"
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDeleteSubmission(sub.id, `${sub.brand} ${sub.model}`)}
                                  className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-[#8491A5] hover:text-rose-400 transition-colors"
                                  title="Повністю видалити заявку"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()
          ) : (
            /* OPTION B: ALL COLUMNS KANBAN VIEW (Compact, Space-Saving Cards) */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 overflow-x-auto pb-4 items-start">
              {KANBAN_COLUMNS.map((col) => {
                const Icon = col.icon;
                const colSubmissions = filteredSubmissions.filter((s) => s.status === col.id);
                const colSum = colSubmissions.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
                const isOver = dragOverCol === col.id;

                return (
                  <div
                    key={col.id}
                    onDragOver={(e) => handleDragOver(e, col.id)}
                    onDragLeave={(e) => handleDragLeave(e, col.id)}
                    onDrop={(e) => handleDrop(e, col.id)}
                    className={`bg-[#0D1522] rounded-3xl border transition-all duration-200 flex flex-col min-h-[580px] p-3 ${
                      isOver
                        ? 'border-[#246BFD] bg-[#142033] shadow-[0_0_20px_rgba(36,107,253,0.25)]'
                        : 'border-white/5 hover:border-white/10'
                    }`}
                  >
                    {/* Column Header: CLICKABLE to open Grid View for this column! */}
                    <div
                      onClick={() => setActiveStageTab(col.id)}
                      className="p-2 pb-3 border-b border-white/5 flex items-center justify-between mb-3 cursor-pointer hover:bg-white/5 rounded-2xl transition-colors group/colhead"
                      title="Клікніть, щоб відкрити список заявок цієї стадії великими картками у рядок"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-7 h-7 rounded-lg ${col.badgeBg} ${col.color} flex items-center justify-center shrink-0 group-hover/colhead:scale-110 transition-transform`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <div className="leading-tight min-w-0">
                          <h3 className="font-bold text-xs text-white group-hover/colhead:text-[#246BFD] transition-colors truncate max-w-[110px]">
                            {col.title}
                          </h3>
                          <div className="text-[10px] text-[#8491A5] font-mono">
                            ${colSum.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="w-5 h-5 rounded-full bg-white/10 text-white font-bold text-[10px] flex items-center justify-center">
                          {colSubmissions.length}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-[#8491A5] opacity-0 group-hover/colhead:opacity-100 transition-opacity" />
                      </div>
                    </div>

                    {/* Compact Cards Container */}
                    <div className="space-y-2.5 flex-1 overflow-y-auto">
                      {colSubmissions.length === 0 ? (
                        <div className="h-36 border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center text-center p-3 text-[#8491A5]">
                          <span className="text-[11px] opacity-60">Перетягніть заявку сюди</span>
                        </div>
                      ) : (
                        colSubmissions.map((sub) => {
                          const photos = getSubPhotos(sub);
                          const hasPhoto = photos.length > 0;
                          const carColor = getCarColor(sub);
                          const colorHex = getColorHex(carColor);

                          return (
                            <div
                              key={sub.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, sub.id)}
                              onDragEnd={handleDragEnd}
                              onClick={() => {
                                setSelectedSubDetails(sub);
                                setActiveModalPhotoIdx(0);
                              }}
                              className={`group bg-[#151E2E] rounded-2xl p-2.5 border border-white/5 hover:border-[#246BFD]/60 hover:bg-[#1A263B] shadow-md transition-all duration-200 cursor-pointer select-none relative transform hover:-translate-y-0.5 ${
                                draggingSubId === sub.id ? 'opacity-40 scale-95' : ''
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                {/* Mini Photo Thumbnail (44x44) */}
                                {hasPhoto ? (
                                  <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#080D18] shrink-0 border border-white/10 relative">
                                    <img
                                      src={photos[0]}
                                      alt=""
                                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                                    />
                                    {photos.length > 1 && (
                                      <span className="absolute bottom-0.5 right-0.5 px-1 py-0.2 rounded bg-black/80 text-[7px] font-bold text-white font-mono">
                                        +{photos.length - 1}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="w-11 h-11 rounded-xl bg-white/5 border border-dashed border-white/10 shrink-0 flex items-center justify-center text-[#8491A5]">
                                    <Car className="w-4 h-4 opacity-50" />
                                  </div>
                                )}

                                {/* Main Vehicle Information: Brand, Model, Year, Price, Color */}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-start justify-between gap-1">
                                    <h4 className="font-black text-xs text-white group-hover:text-[#246BFD] transition-colors truncate">
                                      {sub.brand} {sub.model}
                                    </h4>
                                    <span className="text-emerald-400 font-black font-mono text-xs shrink-0">
                                      ${sub.price?.toLocaleString()}
                                    </span>
                                  </div>
                                  {(sub.status === 'CLOSED' || sub.status === 'SOLD') && (
                                    <div className="mt-1">
                                      <span className="inline-block bg-red-600 text-white font-black italic text-[9px] tracking-widest uppercase px-2 py-0.5 rounded border border-white/25 shadow-sm">
                                        ПРОДАНО
                                      </span>
                                    </div>
                                  )}

                                  <div className="flex items-center gap-1.5 text-[10px] text-[#8491A5] mt-0.5">
                                    <span className="font-semibold text-slate-300">{sub.year} р.</span>
                                    {sub.mileage && (
                                      <>
                                        <span>•</span>
                                        <span>{Math.round(sub.mileage / 1000)} тис. км</span>
                                      </>
                                    )}
                                  </div>

                                  {/* Color with color swatch dot */}
                                  <div className="flex items-center gap-1.5 text-[10px] mt-1">
                                    <span
                                      className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0 shadow-sm"
                                      style={{ backgroundColor: colorHex }}
                                    />
                                    <span className="text-[#8491A5] truncate font-medium">
                                      {carColor}
                                    </span>
                                    {sub.city && (
                                      <>
                                        <span className="text-[#8491A5]">•</span>
                                        <span className="text-[#8491A5] truncate">📍 {sub.city}</span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Note preview if exists */}
                              {sub.adminNotes && (
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenNoteModal(sub);
                                  }}
                                  className="mt-2 p-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[10px] text-amber-300 leading-tight flex items-start gap-1.5 cursor-pointer hover:bg-amber-500/20 transition-colors"
                                  title="Клікніть, щоб змінити примітку"
                                >
                                  <FileText className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                                  <span className="line-clamp-2 font-medium break-words">{sub.adminNotes}</span>
                                </div>
                              )}

                              {/* Footer: Client Info & Quick Steps */}
                              <div className="mt-2 pt-1.5 border-t border-white/5 flex items-center justify-between text-[10px]">
                                <div className="flex flex-col min-w-0 pr-1">
                                  <div className="flex items-center gap-1.5 text-[#8491A5] truncate">
                                    <span className="text-slate-300 font-semibold truncate max-w-[85px]">
                                      {sub.name}
                                    </span>
                                    <span className="px-1.5 py-0.2 rounded bg-[#246BFD]/15 text-[#246BFD] text-[9px] font-bold shrink-0">
                                      {sub.contactMethod}
                                    </span>
                                  </div>
                                  {sub.phone && (
                                    <a
                                      href={`tel:${String(sub.phone).replace(/\s+/g, '')}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="text-[9px] text-[#246BFD] font-mono hover:underline truncate mt-0.5 flex items-center gap-1 font-semibold"
                                      title="Зателефонувати клієнту"
                                    >
                                      <Phone className="w-2.5 h-2.5 shrink-0" />
                                      <span>{sub.phone}</span>
                                    </a>
                                  )}
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => handleStepStatus(sub, 'prev')}
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                                    title="Попередній статус"
                                  >
                                    <ChevronLeft className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleStepStatus(sub, 'next')}
                                    className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                                    title="Наступний статус"
                                  >
                                    <ChevronRight className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSubDetails(sub);
                                      setActiveModalPhotoIdx(0);
                                    }}
                                    className="p-1 rounded-lg bg-[#246BFD]/20 text-[#246BFD] hover:bg-[#246BFD] hover:text-white transition-colors"
                                    title="Відкрити повну картку з фото"
                                  >
                                    <Eye className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenNoteModal(sub)}
                                    className={`p-1 rounded-lg transition-colors ${
                                      sub.adminNotes
                                        ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 ring-1 ring-amber-500/30'
                                        : 'bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-amber-400'
                                    }`}
                                    title={sub.adminNotes ? `Примітка: ${sub.adminNotes}` : 'Додати примітку / нотатку (тел. клієнта тощо)'}
                                  >
                                    <FileText className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSubmission(sub.id, `${sub.brand} ${sub.model}`)}
                                    className="p-1 rounded-lg bg-white/5 hover:bg-rose-500/20 text-[#8491A5] hover:text-rose-400 transition-colors"
                                    title="Повністю видалити заявку"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* CLASSIC TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-[#151E2E] rounded-3xl border border-white/5 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#080D18] text-[#8491A5] uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-4 px-6">Клієнт</th>
                  <th className="p-4">Фото</th>
                  <th className="p-4">Канал зв'язку</th>
                  <th className="p-4">Автомобіль</th>
                  <th className="p-4">Орієнтовна ціна</th>
                  <th className="p-4">Місто / VIN</th>
                  <th className="p-4">Статус</th>
                  <th className="p-4 px-6 text-right">Дія</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-[#8491A5]">
                      Завантаження заявок...
                    </td>
                  </tr>
                ) : filteredSubmissions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-[#8491A5]">
                      Заявок у цій категорії немає.
                    </td>
                  </tr>
                ) : (
                  filteredSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-4 px-6">
                        <div className="font-bold text-white text-xs">{sub.name}</div>
                        <a
                          href={`tel:${String(sub.phone).replace(/\s+/g, '')}`}
                          className="text-[11px] text-[#246BFD] hover:underline font-mono"
                        >
                          {sub.phone}
                        </a>
                        {sub.adminNotes && (
                          <div
                            onClick={() => handleOpenNoteModal(sub)}
                            className="mt-1 px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 line-clamp-1 max-w-[200px] cursor-pointer hover:bg-amber-500/20 transition-colors flex items-center gap-1"
                            title={`Примітка: ${sub.adminNotes}`}
                          >
                            <FileText className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                            <span className="truncate">{sub.adminNotes}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        {(() => {
                          const photos = getSubPhotos(sub);
                          if (photos.length > 0) {
                            return (
                              <div
                                onClick={() => {
                                  setSelectedSubDetails(sub);
                                  setActiveModalPhotoIdx(0);
                                }}
                                className="w-14 h-10 rounded-lg overflow-hidden bg-[#080D18] cursor-pointer hover:ring-2 hover:ring-[#246BFD] transition-all relative shrink-0 group/tblthumb"
                                title="Переглянути фото"
                              >
                                <img src={photos[0]} alt="" className="w-full h-full object-cover group-hover/tblthumb:scale-105 transition-transform" />
                                {photos.length > 1 && (
                                  <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/80 text-[8px] font-bold text-white">
                                    +{photos.length - 1}
                                  </span>
                                )}
                              </div>
                            );
                          }
                          return (
                            <div className="w-14 h-10 rounded-lg bg-white/5 border border-dashed border-white/10 flex items-center justify-center text-[9px] text-[#8491A5]">
                              —
                            </div>
                          );
                        })()}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded-lg bg-white/5 text-white font-mono text-[10px]">
                          {sub.contactMethod}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-white">
                          {sub.brand} {sub.model} ({sub.year})
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          {sub.mileage?.toLocaleString()} км
                        </div>
                      </td>
                      <td className="p-4 font-black text-white">
                        ${sub.price?.toLocaleString()}
                      </td>
                      <td className="p-4">
                        <div>{sub.city}</div>
                        {sub.vin && (
                          <div className="text-[10px] font-mono text-[#8491A5]">{sub.vin}</div>
                        )}
                      </td>
                      <td className="p-4">
                        <select
                          value={sub.status}
                          onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                          className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border-0 cursor-pointer ${
                            sub.status === 'NEW'
                              ? 'bg-amber-500/20 text-amber-400'
                              : sub.status === 'CONTACTED'
                              ? 'bg-purple-500/20 text-purple-400'
                              : sub.status === 'IN_PROGRESS'
                              ? 'bg-sky-500/20 text-sky-400'
                              : sub.status === 'PUBLISHED'
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-slate-500/20 text-slate-400'
                          }`}
                        >
                          <option value="NEW" className="bg-[#151E2E] text-white">1. Нові заявки</option>
                          <option value="CONTACTED" className="bg-[#151E2E] text-white">2. Зідзвонилися</option>
                          <option value="IN_PROGRESS" className="bg-[#151E2E] text-white">3. Огляд на СТО</option>
                          <option value="PUBLISHED" className="bg-[#151E2E] text-white">4. Опубліковано</option>
                          <option value="CLOSED" className="bg-[#151E2E] text-white">5. Продано</option>
                          <option value="REJECTED" className="bg-[#151E2E] text-white">6. Відхилено</option>
                        </select>
                      </td>
                      <td className="p-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSubDetails(sub);
                              setActiveModalPhotoIdx(0);
                            }}
                            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                            title="Переглянути деталі та фото"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenNoteModal(sub)}
                            className={`p-1.5 rounded-xl transition-colors ${
                              sub.adminNotes
                                ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 ring-1 ring-amber-500/30'
                                : 'bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white'
                            }`}
                            title={sub.adminNotes ? `Примітка: ${sub.adminNotes}` : 'Додати примітку / нотатку (тел. клієнта тощо)'}
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {sub.status === 'PUBLISHED' && sub.createdListingId ? (
                            <Link
                              href={`/cars/${sub.createdListingId}`}
                              target="_blank"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-[11px] font-bold border border-emerald-500/30 transition-all"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>На сайті</span>
                            </Link>
                          ) : (
                            <button
                              onClick={() => handleDirectPublish(sub)}
                              disabled={isPublishingId === sub.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-md shadow-emerald-600/25 transition-all disabled:opacity-50"
                              title="Створити оголошення і опублікувати на сайт в 1 клік"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>
                                {isPublishingId === sub.id ? 'Публікуємо...' : 'Опублікувати'}
                              </span>
                            </button>
                          )}

                          <button
                            disabled={isConvertingId === sub.id}
                            onClick={() => handleConvertToListing(sub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition-all border border-white/10 disabled:opacity-50"
                            title="Відкрити форму редагування оголошення"
                          >
                            <Sparkles className={`w-3 h-3 text-[#246BFD] ${isConvertingId === sub.id ? 'animate-spin' : ''}`} />
                            <span>{isConvertingId === sub.id ? 'Завантаження...' : 'Налаштувати'}</span>
                          </button>

                          <button
                            onClick={() => handleDeleteSubmission(sub.id, `${sub.brand} ${sub.model}`)}
                            className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-[#8491A5] hover:text-rose-400 transition-colors"
                            title="Повністю видалити заявку"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NOTE EDITOR MODAL */}
      {editingNoteSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#151E2E] border border-white/10 rounded-3xl w-full max-w-md p-6 text-white shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-sm">Примітка / Нотатка менеджера</h3>
              </div>
              <button
                onClick={() => setEditingNoteSub(null)}
                className="p-1 rounded-lg text-[#8491A5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#8491A5] space-y-1">
              <div>
                Авто: <strong className="text-white">{editingNoteSub.brand} {editingNoteSub.model} ({editingNoteSub.year})</strong>
              </div>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span>Клієнт: <strong className="text-white">{editingNoteSub.name}</strong></span>
                {editingNoteSub.phone && (
                  <span className="flex items-center gap-1 font-mono text-[#246BFD]">
                    <Phone className="w-3 h-3" />
                    <a href={`tel:${String(editingNoteSub.phone).replace(/\s+/g, '')}`} className="hover:underline">
                      {editingNoteSub.phone}
                    </a>
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider">
                  Текст примітки / номер клієнта:
                </label>
                {editingNoteSub.phone && (
                  <button
                    type="button"
                    onClick={() => {
                      const phoneStr = String(editingNoteSub.phone);
                      if (!noteInput.includes(phoneStr)) {
                        setNoteInput((prev) => (prev ? `${prev}\nТел: ${phoneStr}` : `Тел: ${phoneStr}`));
                      }
                    }}
                    className="text-[10px] text-[#246BFD] hover:underline flex items-center gap-1 font-semibold"
                  >
                    + Додати номер
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Введіть номер телефону клієнта (напр. +38097...), додаткові контакти, домовленості, коментарі щодо огляду чи торгу..."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-[#8491A5] focus:outline-none focus:border-[#246BFD] leading-relaxed"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingNoteSub(null)}
                className="px-4 py-2 rounded-xl text-xs text-[#8491A5] hover:text-white"
              >
                Скасувати
              </button>
              <button
                type="button"
                disabled={isSavingNote}
                onClick={handleSaveNote}
                className="px-5 py-2 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-md shadow-[#246BFD]/30 transition-all flex items-center gap-1.5 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingNote ? 'Збереження...' : 'Зберегти нотатку'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* SUBMISSION DETAIL & PHOTO GALLERY MODAL */}
      {selectedSubDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-150">
          <div className="bg-[#0F1623] border border-white/10 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col text-white shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#151E2E]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center">
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-white flex items-center gap-2">
                    <span>{selectedSubDetails.brand} {selectedSubDetails.model} ({selectedSubDetails.year})</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-[#8491A5] font-mono">
                      #{selectedSubDetails.id.slice(-6)}
                    </span>
                  </h3>
                  <p className="text-xs text-[#8491A5]">
                    Заявка від {selectedSubDetails.name} • {new Date(selectedSubDetails.createdAt).toLocaleDateString('uk-UA')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  selectedSubDetails.status === 'NEW'
                    ? 'bg-amber-500/20 text-amber-400'
                    : selectedSubDetails.status === 'CONTACTED'
                    ? 'bg-purple-500/20 text-purple-400'
                    : selectedSubDetails.status === 'IN_PROGRESS'
                    ? 'bg-sky-500/20 text-sky-400'
                    : selectedSubDetails.status === 'PUBLISHED'
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-500/20 text-slate-400'
                }`}>
                  {selectedSubDetails.status}
                </span>
                <button
                  onClick={() => setSelectedSubDetails(null)}
                  className="p-2 rounded-xl text-[#8491A5] hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Photo Gallery Section */}
              <div>
                {(() => {
                  const modalPhotos = getSubPhotos(selectedSubDetails);
                  return (
                    <>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#8491A5] flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-[#246BFD]" />
                          <span>Фотографії клієнта ({modalPhotos.length})</span>
                        </span>
                        {modalPhotos.length > 0 && (
                          <span className="text-[11px] text-[#8491A5]">
                            Натисніть на кнопку редагування для обробки фото в GotCar Studio
                          </span>
                        )}
                      </div>

                      {modalPhotos.length > 0 ? (
                        <div className="space-y-3">
                          {/* Big Active Preview */}
                          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#080D18] border border-white/10 group select-none">
                            <img
                              src={modalPhotos[activeModalPhotoIdx] || modalPhotos[0]}
                              alt=""
                              className="w-full h-full object-contain"
                            />

                            {modalPhotos.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveModalPhotoIdx((prev) =>
                                      prev > 0 ? prev - 1 : modalPhotos.length - 1
                                    )
                                  }
                                  title="Попереднє фото"
                                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/75 hover:bg-[#246BFD] border border-white/25 text-white flex items-center justify-center shadow-xl transition-all active:scale-95"
                                >
                                  <ChevronLeft className="w-6 h-6" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveModalPhotoIdx((prev) =>
                                      prev < modalPhotos.length - 1 ? prev + 1 : 0
                                    )
                                  }
                                  title="Наступне фото"
                                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/75 hover:bg-[#246BFD] border border-white/25 text-white flex items-center justify-center shadow-xl transition-all active:scale-95"
                                >
                                  <ChevronRight className="w-6 h-6" />
                                </button>
                              </>
                            )}

                            {/* Studio Edit Button on the preview */}
                            <button
                              type="button"
                              onClick={() =>
                                setEditingPhotoModal({
                                  sub: selectedSubDetails,
                                  photoUrl: modalPhotos[activeModalPhotoIdx] || modalPhotos[0],
                                  photoIdx: activeModalPhotoIdx,
                                })
                              }
                              className="absolute top-3 right-3 px-3 py-2 rounded-xl bg-black/75 hover:bg-[#246BFD] backdrop-blur-md text-white text-xs font-bold border border-white/10 shadow-lg flex items-center gap-1.5 transition-all"
                            >
                              <Crop className="w-4 h-4 text-[#246BFD] group-hover:text-white" />
                              <span>Редагувати в GotCar Studio</span>
                            </button>

                            <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-mono text-white/90 border border-white/10">
                              Фото {activeModalPhotoIdx + 1} з {modalPhotos.length} {activeModalPhotoIdx === 0 && '★ (Головне)'}
                            </div>
                          </div>

                          {/* Reordering toolbar for modal photos */}
                          {modalPhotos.length > 1 && (
                            <div className="flex items-center justify-between text-xs bg-[#080D18] p-2.5 rounded-xl border border-white/10">
                              <span className="text-[11px] text-[#8491A5] flex items-center gap-1 font-medium">
                                <GripVertical className="w-3.5 h-3.5 text-[#246BFD]" />
                                <span>Порядок фото (№{activeModalPhotoIdx + 1} з {modalPhotos.length}):</span>
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={activeModalPhotoIdx === 0}
                                  onClick={() => handleReorderModalPhoto(activeModalPhotoIdx, activeModalPhotoIdx - 1)}
                                  className="px-2.5 py-1 bg-white/10 hover:bg-white/20 disabled:opacity-30 rounded-lg text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                  title="Перемістити фото вліво"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>Вліво</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={activeModalPhotoIdx === modalPhotos.length - 1}
                                  onClick={() => handleReorderModalPhoto(activeModalPhotoIdx, activeModalPhotoIdx + 1)}
                                  className="px-2.5 py-1 bg-white/10 hover:bg-white/20 disabled:opacity-30 rounded-lg text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                                  title="Перемістити фото вправо"
                                >
                                  <span>Вправо</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                                {activeModalPhotoIdx !== 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleReorderModalPhoto(activeModalPhotoIdx, 0)}
                                    className="px-2.5 py-1 bg-[#246BFD] hover:bg-[#1E5AD6] rounded-lg text-white text-[11px] font-bold flex items-center gap-1 transition-colors shadow-xs"
                                    title="Зробити це фото першим (головною обкладинкою)"
                                  >
                                    <Star className="w-3 h-3 fill-white" />
                                    <span>Зробити першим</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Thumbnail strip */}
                          {modalPhotos.length > 1 && (
                            <div className="flex gap-2.5 overflow-x-auto pb-1">
                              {modalPhotos.map((url: string, idx: number) => (
                                <div
                                  key={idx}
                                  onClick={() => setActiveModalPhotoIdx(idx)}
                                  className={`w-20 h-14 rounded-xl overflow-hidden shrink-0 cursor-pointer border-2 transition-all relative ${
                                    activeModalPhotoIdx === idx
                                      ? 'border-[#246BFD] shadow-md shadow-[#246BFD]/30 scale-105'
                                      : 'border-white/10 opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img src={url} alt="" className="w-full h-full object-cover" />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="h-32 rounded-2xl border-2 border-dashed border-white/10 bg-[#080D18] flex flex-col items-center justify-center text-center p-4 text-[#8491A5]">
                          <ImageIcon className="w-8 h-8 text-white/20 mb-2" />
                          <span className="text-xs font-bold text-white/60">Клієнт не прикріпив фото до цієї заявки</span>
                          <span className="text-[11px] text-white/40 mt-0.5">Ви зможете додати фото під час створення оголошення</span>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>


              {/* Vehicle & Client Data Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Vehicle Details */}
                <div className="p-4 rounded-2xl bg-[#151E2E] border border-white/5 space-y-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8491A5] block">
                    Дані про автомобіль
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">Марка & Модель:</span>
                      <strong className="text-white">{selectedSubDetails.brand} {selectedSubDetails.model}</strong>
                    </div>
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">Рік випуску:</span>
                      <strong className="text-white">{selectedSubDetails.year} рік</strong>
                    </div>
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">Пробіг:</span>
                      <strong className="text-white font-mono">{selectedSubDetails.mileage?.toLocaleString()} км</strong>
                    </div>
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">Ціна з націнкою GotCar:</span>
                      <strong className="text-emerald-400 font-mono font-bold">
                        ${selectedSubDetails.price?.toLocaleString()} USD
                      </strong>
                      {selectedSubDetails.parsedSpecs?.markupUsd > 0 && (
                        <span className="block text-[10px] text-amber-400 font-mono mt-0.5">
                          (Клієнт: ${Number(selectedSubDetails.parsedSpecs.sellerPrice || 0).toLocaleString()} + націнка ${Number(selectedSubDetails.parsedSpecs.markupUsd).toLocaleString()})
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">Місто:</span>
                      <strong className="text-white">{selectedSubDetails.city}</strong>
                    </div>
                    <div>
                      <span className="text-[#8491A5] block text-[10px]">VIN-код:</span>
                      <strong className="text-white font-mono">{selectedSubDetails.vin || 'Не вказано'}</strong>
                    </div>
                  </div>

                  {/* AUTO.RIA Market Price Analyzer inside Submission Modal */}
                  <div className="pt-2 border-t border-white/5">
                    <MarketPriceWidget
                      brand={selectedSubDetails.brand}
                      model={selectedSubDetails.model}
                      year={selectedSubDetails.year}
                      priceUsd={selectedSubDetails.price}
                      fuelType={selectedSubDetails.parsedSpecs?.fuelType || selectedSubDetails.fuelType}
                      theme="dark"
                      compactButton={true}
                    />
                  </div>

                  {selectedSubDetails.description && (
                    <div className="pt-2 border-t border-white/5">
                      <span className="text-[#8491A5] block text-[10px] mb-0.5">Опис від клієнта:</span>
                      <p className="text-xs text-white/90 leading-relaxed bg-[#080D18] p-2.5 rounded-xl border border-white/5">
                        {selectedSubDetails.description}
                      </p>
                    </div>
                  )}
                </div>

                {/* Client Contact Details */}
                <div className="p-4 rounded-2xl bg-[#151E2E] border border-white/5 space-y-3 flex flex-col justify-between">
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#8491A5] block">
                      Контакти клієнта
                    </span>
                    <div className="text-xs space-y-1.5">
                      <div>
                        <span className="text-[#8491A5] block text-[10px]">Власник:</span>
                        <strong className="text-white text-sm">{selectedSubDetails.name}</strong>
                      </div>
                      <div>
                        <span className="text-[#8491A5] block text-[10px]">Номер телефону:</span>
                        <a
                          href={`tel:${String(selectedSubDetails.phone).replace(/\s+/g, '')}`}
                          className="text-sm font-bold text-[#246BFD] hover:underline font-mono inline-flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{selectedSubDetails.phone}</span>
                        </a>
                      </div>
                      <div>
                        <span className="text-[#8491A5] block text-[10px]">Бажаний канал зв'язку:</span>
                        <span className="px-2 py-0.5 rounded-lg bg-[#246BFD]/20 text-[#246BFD] font-bold text-[10px]">
                          {selectedSubDetails.contactMethod}
                        </span>
                      </div>
                    </div>

                    {selectedSubDetails.adminNotes && (
                      <div className="pt-2 border-t border-white/5">
                        <span className="text-amber-400 block text-[10px] font-bold uppercase mb-0.5">Нотатка менеджера:</span>
                        <p className="text-xs text-amber-200 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                          {selectedSubDetails.adminNotes}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => handleOpenNoteModal(selectedSubDetails)}
                      className={`w-full py-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                        selectedSubDetails.adminNotes
                          ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30'
                          : 'bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{selectedSubDetails.adminNotes ? 'Редагувати примітку' : 'Додати примітку / нотатку'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* DETAILED TECHNICAL SPECIFICATIONS FROM CLIENT */}
              {(() => {
                let sp: any = selectedSubDetails.parsedSpecs;
                if (!sp && selectedSubDetails.specs) {
                  try {
                    sp = typeof selectedSubDetails.specs === 'string' ? JSON.parse(selectedSubDetails.specs) : selectedSubDetails.specs;
                  } catch {}
                }

                if (!sp) return null;

                return (
                  <div className="p-5 rounded-2xl bg-[#151E2E] border border-white/5 space-y-4">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                        <Zap className="w-4 h-4 text-[#246BFD]" />
                        <span>Повні технічні характеристики автомобіля</span>
                      </span>
                      <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-lg">
                        Заповнено клієнтом
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      {/* Engine */}
                      <div className="p-3 rounded-xl bg-[#080D18] border border-white/5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#8491A5] flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-400" />
                          <span>Двигун & Паливо</span>
                        </span>
                        <div className="font-bold text-white text-sm">
                          {sp.engineVolume ? `${sp.engineVolume} л` : '—'} • {sp.fuelType || '—'}
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          Потужність: {sp.enginePower ? `${sp.enginePower} к.с.` : '—'} {sp.enginePowerKw ? `(${sp.enginePowerKw} кВт)` : ''}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {sp.engineType || ''} {sp.cylindersCount ? `• ${sp.cylindersCount} цил.` : ''} {sp.aspiration ? `• ${sp.aspiration}` : ''}
                        </div>
                        {sp.hybridType && sp.hybridType !== 'Не гібрид' && (
                          <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                            {sp.hybridType}
                          </span>
                        )}
                        {(sp.fuelConsumptionCity || sp.fuelConsumptionHighway || sp.fuelConsumptionCombined) && (
                          <div className="text-[10px] text-slate-400 pt-1 border-t border-white/5">
                            Витрати: {sp.fuelConsumptionCity ? `м: ${sp.fuelConsumptionCity} л` : ''} {sp.fuelConsumptionHighway ? `тр: ${sp.fuelConsumptionHighway} л` : ''} {sp.fuelConsumptionCombined ? `зм: ${sp.fuelConsumptionCombined} л` : ''}
                          </div>
                        )}
                      </div>

                      {/* Transmission & Drivetrain */}
                      <div className="p-3 rounded-xl bg-[#080D18] border border-white/5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#8491A5] flex items-center gap-1">
                          <Compass className="w-3 h-3 text-sky-400" />
                          <span>Трансмісія & Привід</span>
                        </span>
                        <div className="font-bold text-white text-sm">
                          {sp.gearbox || '—'} {sp.gearsCount ? `(${sp.gearsCount} пер.)` : ''}
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          Привід: <strong className="text-white">{sp.driveType || '—'}</strong>
                        </div>
                        {sp.ecoStandard && (
                          <div className="text-[10px] text-slate-400">
                            Еко-стандарт: {sp.ecoStandard}
                          </div>
                        )}
                      </div>

                      {/* Body & Interior */}
                      <div className="p-3 rounded-xl bg-[#080D18] border border-white/5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#8491A5] flex items-center gap-1">
                          <Layers className="w-3 h-3 text-purple-400" />
                          <span>Кузов & Стан</span>
                        </span>
                        <div className="font-bold text-white text-sm">
                          {sp.bodyType || '—'} • {sp.color || 'Колір не вказано'}
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          Дверей: {sp.doorsCount || '—'} • Місць: {sp.seatsCount || '—'}
                        </div>
                        <div className="text-[11px] text-emerald-400 font-bold">
                          Стан: {sp.condition || '—'}
                        </div>
                      </div>

                      {/* History & Status */}
                      <div className="p-3 rounded-xl bg-[#080D18] border border-white/5 space-y-1">
                        <span className="text-[10px] uppercase font-bold text-[#8491A5] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-emerald-400" />
                          <span>Історія & Документи</span>
                        </span>
                        <div className="text-[11px] text-[#8491A5]">
                          Походження: <strong className="text-white">{sp.originCountry || '—'}</strong>
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          Реєстрація: <strong className="text-white">{sp.firstRegistrationCountry || '—'}</strong>
                        </div>
                        <div className="text-[11px] text-[#8491A5]">
                          Власників: <strong className="text-white">{sp.ownersCount ? `${sp.ownersCount}` : '—'}</strong>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1">
                          {sp.isCustomsCleared && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold">
                              Розмитнений
                            </span>
                          )}
                          {sp.hasServiceBook && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 text-[9px] font-bold">
                              Сервісна книга
                            </span>
                          )}
                          {sp.hasAccident ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 text-[9px] font-bold">
                              Був у ДТП
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[9px] font-bold">
                              Без ДТП
                            </span>
                          )}
                        </div>
                        {sp.hasAccident && sp.accidentDescription && (
                          <p className="text-[10px] text-rose-300 mt-1 p-1 rounded bg-rose-500/10">
                            {sp.accidentDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* EQUIPMENT AND FEATURES CHECKLIST */}
              {(() => {
                let featuresList: string[] = selectedSubDetails.parsedFeatures || [];
                if ((!featuresList || featuresList.length === 0) && selectedSubDetails.features) {
                  try {
                    featuresList = typeof selectedSubDetails.features === 'string' ? JSON.parse(selectedSubDetails.features) : selectedSubDetails.features;
                  } catch {}
                }

                if (!featuresList || featuresList.length === 0) return null;

                return (
                  <div className="p-5 rounded-2xl bg-[#151E2E] border border-white/5 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-[#246BFD]" />
                        <span>Комплектація та додаткові опції ({featuresList.length})</span>
                      </span>
                      <span className="text-[11px] text-[#246BFD] font-bold bg-[#246BFD]/15 px-2.5 py-0.5 rounded-lg">
                        Обрано клієнтом
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {featuresList.map((key: string) => (
                        <span
                          key={key}
                          className="px-2.5 py-1 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-300 text-xs font-medium flex items-center gap-1.5 shadow-xs"
                        >
                          <CheckCircle className="w-3.5 h-3.5 text-blue-400" />
                          <span>{getFeatureLabel(key)}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 px-6 border-t border-white/10 bg-[#151E2E]">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <a
                  href={`tel:${String(selectedSubDetails.phone).replace(/\s+/g, '')}`}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4 text-[#246BFD]" />
                  <span>Зателефонувати</span>
                </a>

                <button
                  type="button"
                  disabled={isDeletingId === selectedSubDetails.id}
                  onClick={() =>
                    handleDeleteSubmission(
                      selectedSubDetails.id,
                      `${selectedSubDetails.brand} ${selectedSubDetails.model} (${selectedSubDetails.year})`
                    )
                  }
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-400 hover:text-white border border-rose-500/30 text-xs font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                  title="Повністю та безповоротно видалити оголошення"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isDeletingId === selectedSubDetails.id ? 'Видаляємо...' : 'Повністю видалити'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={isConvertingId === selectedSubDetails.id}
                  onClick={() => handleConvertToListing(selectedSubDetails)}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#246BFD]/20 hover:bg-[#246BFD]/30 text-[#246BFD] border border-[#246BFD]/40 text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  title="Відкрити форму зі всіма даними та фото для доналаштування"
                >
                  <Sparkles className={`w-4 h-4 ${isConvertingId === selectedSubDetails.id ? 'animate-spin text-[#246BFD]' : ''}`} />
                  <span>{isConvertingId === selectedSubDetails.id ? 'Завантаження...' : 'Налаштувати оголошення'}</span>
                </button>

                <button
                  type="button"
                  disabled={isPublishingId === selectedSubDetails.id}
                  onClick={() => handleDirectPublish(selectedSubDetails)}
                  className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                  title="Опублікувати авто на сайт в 1 клік"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>{isPublishingId === selectedSubDetails.id ? 'Публікуємо...' : 'Опублікувати на сайт'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHOTO EDITOR MODAL (GotCar Studio) for Submissions */}
      {editingPhotoModal && (
        <PhotoEditorModal
          isOpen={true}
          onClose={() => setEditingPhotoModal(null)}
          imageUrl={editingPhotoModal.photoUrl}
          onSave={handlePhotoEditedInSubmission}
        />
      )}
    </div>
  );
}

export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#8491A5]">Завантаження воронки заявок...</div>}>
      <AdminSubmissionsContent />
    </Suspense>
  );
}
