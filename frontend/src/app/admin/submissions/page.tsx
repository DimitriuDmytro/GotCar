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
} from 'lucide-react';
import { api } from '@/lib/api';
import { PhotoEditorModal } from '@/components/common/PhotoEditorModal';
import { getFeatureLabel } from '@/lib/carOptions';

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

  // Photo Editor modal for submission photos
  const [editingPhotoModal, setEditingPhotoModal] = useState<{ sub: any; photoUrl: string; photoIdx: number } | null>(null);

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
        setSubmissions(res.items || []);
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
          message: `Автомобіль "${sub.brand} ${sub.model}" успішно створено та опубліковано на GodCar!`,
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

  const handleConvertToListing = async (id: string) => {
    try {
      const res = await api.adminConvertSubmission(id);
      if (res.success && res.draft) {
        const d = res.draft;
        const q = new URLSearchParams({
          submissionId: d.submissionId || id,
          brandId: d.brandId || '',
          brandName: d.brandName || '',
          modelId: d.modelId || '',
          modelName: d.modelName || '',
          year: String(d.year || ''),
          mileage: String(d.mileage || ''),
          priceUsd: String(d.priceUsd || ''),
          city: d.city || '',
          vin: d.vin || '',
          description: d.description || '',
          photos: JSON.stringify(d.photos || []),
        });
        router.push(`/admin/listings/create?${q.toString()}`);
      }
    } catch (e: any) {
      alert(e.message || 'Помилка конвертації заявки.');
    }
  };

  const handlePhotoEditedInSubmission = (newUrl: string) => {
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
    return name.includes(q) || brand.includes(q) || model.includes(q) || phone.includes(q) || vin.includes(q) || city.includes(q);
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

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (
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
                {/* Column Header */}
                <div className="p-2 pb-3 border-b border-white/5 flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg ${col.badgeBg} ${col.color} flex items-center justify-center shrink-0`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="leading-tight">
                      <h3 className="font-bold text-xs text-white truncate max-w-[130px]">{col.title}</h3>
                      <div className="text-[10px] text-[#8491A5] font-mono">
                        ${colSum.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className="w-5 h-5 rounded-full bg-white/10 text-white font-bold text-[10px] flex items-center justify-center shrink-0">
                    {colSubmissions.length}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="space-y-3 flex-1 overflow-y-auto">
                  {colSubmissions.length === 0 ? (
                    <div className="h-36 border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center text-center p-3 text-[#8491A5]">
                      <span className="text-[11px] opacity-60">Перетягніть заявку сюди</span>
                    </div>
                  ) : (
                    colSubmissions.map((sub) => {
                      const photos = sub.parsedPhotos || [];
                      const hasPhoto = photos.length > 0;

                      return (
                        <div
                          key={sub.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, sub.id)}
                          onDragEnd={handleDragEnd}
                          className={`group bg-[#151E2E] rounded-2xl p-3 border border-white/5 hover:border-[#246BFD]/50 hover:bg-[#1A263B] shadow-md transition-all duration-200 cursor-grab active:cursor-grabbing select-none relative ${
                            draggingSubId === sub.id ? 'opacity-40 scale-95' : ''
                          }`}
                        >
                          {/* Car Photo Thumbnail (if provided) */}
                          {hasPhoto ? (
                            <div
                              onClick={() => {
                                setSelectedSubDetails(sub);
                                setActiveModalPhotoIdx(0);
                              }}
                              className="relative aspect-[16/9] rounded-xl overflow-hidden mb-2 bg-[#080D18] cursor-pointer group/thumb"
                              title="Натисніть для перегляду та редагування фото"
                            >
                              <img src={photos[0]} alt="" className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform duration-200" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-[11px] font-bold">
                                <Eye className="w-3.5 h-3.5" />
                                <span>Фото ({photos.length})</span>
                              </div>
                              {photos.length > 1 && (
                                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white font-mono text-[9px] font-bold">
                                  +{photos.length - 1} фото
                                </span>
                              )}
                            </div>
                          ) : (
                            <div
                              onClick={() => {
                                setSelectedSubDetails(sub);
                                setActiveModalPhotoIdx(0);
                              }}
                              className="h-9 rounded-xl bg-white/5 border border-dashed border-white/10 mb-2 flex items-center justify-center text-[10px] text-[#8491A5] hover:text-white cursor-pointer transition-colors"
                            >
                              <span>Без фото (клік для деталей)</span>
                            </div>
                          )}

                          {/* Car Title & Price */}
                          <div className="mb-2">
                            <h4 className="font-bold text-xs text-white group-hover:text-[#246BFD] transition-colors leading-tight">
                              {sub.brand} {sub.model}
                            </h4>
                            <div className="flex items-center justify-between text-[11px] mt-0.5">
                              <span className="text-emerald-400 font-black font-mono">
                                ${sub.price?.toLocaleString()} USD
                              </span>
                              <span className="text-[#8491A5] font-semibold">{sub.year} р.</span>
                            </div>
                          </div>

                          {/* Specs Badge Line */}
                          <div className="flex items-center gap-1.5 text-[10px] text-[#8491A5] mb-2 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-white/5 font-mono">
                              {sub.mileage?.toLocaleString()} км
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-white/5">
                              📍 {sub.city}
                            </span>
                          </div>

                          {/* Client Contact Info */}
                          <div className="pt-2 border-t border-white/5 text-[11px] space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white truncate max-w-[120px]">
                                {sub.name}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-[#246BFD]/15 text-[#246BFD] text-[9px] font-bold">
                                {sub.contactMethod}
                              </span>
                            </div>

                            <a
                              href={`tel:${String(sub.phone).replace(/\s+/g, '')}`}
                              className="text-xs text-[#246BFD] hover:underline flex items-center gap-1 font-mono font-bold"
                            >
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>{sub.phone}</span>
                            </a>
                          </div>

                          {/* Admin Notes Preview */}
                          {sub.adminNotes && (
                            <div className="mt-2 p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-300 leading-tight">
                              <div className="font-bold text-[9px] uppercase tracking-wider mb-0.5 opacity-80">Нотатка:</div>
                              <p className="line-clamp-2">{sub.adminNotes}</p>
                            </div>
                          )}

                          {/* Card Action Toolbar */}
                          <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between gap-1">
                            {/* Step Back / Step Forward buttons for touch screens */}
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => handleStepStatus(sub, 'prev')}
                                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                                title="Попередній статус"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStepStatus(sub, 'next')}
                                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                                title="Наступний статус"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              {/* View Details & Photo Gallery */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSubDetails(sub);
                                  setActiveModalPhotoIdx(0);
                                }}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white transition-colors"
                                title="Переглянути всі фото та деталі заявки"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Edit Note */}
                              <button
                                type="button"
                                onClick={() => handleOpenNoteModal(sub)}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-[#8491A5] hover:text-white transition-colors"
                                title="Додати замітку менеджера"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>

                              {/* Configure Listing */}
                              <button
                                type="button"
                                onClick={() => handleConvertToListing(sub.id)}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-[#246BFD] text-[#8491A5] hover:text-white transition-colors"
                                title="Створити оголошення на основі заявки"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                              </button>

                              {/* Direct Publish (if in ready status) */}
                              {sub.status === 'IN_PROGRESS' || sub.status === 'NEW' ? (
                                <button
                                  type="button"
                                  onClick={() => handleDirectPublish(sub)}
                                  disabled={isPublishingId === sub.id}
                                  className="p-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white transition-colors"
                                  title="Опублікувати на сайт в 1 клік"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              ) : null}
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
                      </td>
                      <td className="p-4">
                        {sub.parsedPhotos?.length > 0 ? (
                          <div
                            onClick={() => {
                              setSelectedSubDetails(sub);
                              setActiveModalPhotoIdx(0);
                            }}
                            className="w-14 h-10 rounded-lg overflow-hidden bg-[#080D18] cursor-pointer hover:ring-2 hover:ring-[#246BFD] transition-all relative shrink-0 group/tblthumb"
                            title="Переглянути фото"
                          >
                            <img src={sub.parsedPhotos[0]} alt="" className="w-full h-full object-cover group-hover/tblthumb:scale-105 transition-transform" />
                            {sub.parsedPhotos.length > 1 && (
                              <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/80 text-[8px] font-bold text-white">
                                +{sub.parsedPhotos.length - 1}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="w-14 h-10 rounded-lg bg-white/5 border border-dashed border-white/10 flex items-center justify-center text-[9px] text-[#8491A5]">
                            —
                          </div>
                        )}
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
                            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-[#8491A5] hover:text-white"
                            title="Додати замітку менеджера"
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
                            onClick={() => handleConvertToListing(sub.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold transition-all border border-white/10"
                            title="Відкрити форму редагування перед публікацією"
                          >
                            <Sparkles className="w-3 h-3 text-[#246BFD]" />
                            <span>Налаштувати</span>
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
                <FileText className="w-4 h-4 text-[#246BFD]" />
                <h3 className="font-bold text-sm">Замітка менеджера GodCar</h3>
              </div>
              <button
                onClick={() => setEditingNoteSub(null)}
                className="p-1 rounded-lg text-[#8491A5] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-[#8491A5]">
              Авто: <strong className="text-white">{editingNoteSub.brand} {editingNoteSub.model} ({editingNoteSub.year})</strong> • Клієнт: {editingNoteSub.name}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#8491A5] uppercase tracking-wider mb-1.5">
                Коментар щодо переговорів / СТО / торгівлі:
              </label>
              <textarea
                rows={4}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Наприклад: Клієнт готовий скинути до $38,000, домовилися на діагностику на СТО в середу о 15:00..."
                className="w-full bg-[#080D18] border border-white/10 rounded-xl p-3 text-xs text-white placeholder:text-[#8491A5] focus:outline-none focus:border-[#246BFD] leading-relaxed"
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
                className="px-5 py-2 rounded-xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold shadow-md shadow-[#246BFD]/30 transition-all flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingNote ? 'Збереження...' : 'Зберегти замітку'}</span>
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
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#8491A5] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#246BFD]" />
                    <span>Фотографії клієнта ({selectedSubDetails.parsedPhotos?.length || 0})</span>
                  </span>
                  {selectedSubDetails.parsedPhotos?.length > 0 && (
                    <span className="text-[11px] text-[#8491A5]">
                      Натисніть на кнопку редагування для обробки фото в GodCar Studio
                    </span>
                  )}
                </div>

                {selectedSubDetails.parsedPhotos?.length > 0 ? (
                  <div className="space-y-3">
                    {/* Big Active Preview */}
                    <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#080D18] border border-white/10 group">
                      <img
                        src={selectedSubDetails.parsedPhotos[activeModalPhotoIdx] || selectedSubDetails.parsedPhotos[0]}
                        alt=""
                        className="w-full h-full object-contain"
                      />

                      {/* Studio Edit Button on the preview */}
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPhotoModal({
                            sub: selectedSubDetails,
                            photoUrl: selectedSubDetails.parsedPhotos[activeModalPhotoIdx] || selectedSubDetails.parsedPhotos[0],
                            photoIdx: activeModalPhotoIdx,
                          })
                        }
                        className="absolute top-3 right-3 px-3 py-2 rounded-xl bg-black/75 hover:bg-[#246BFD] backdrop-blur-md text-white text-xs font-bold border border-white/10 shadow-lg flex items-center gap-1.5 transition-all"
                      >
                        <Crop className="w-4 h-4 text-[#246BFD] group-hover:text-white" />
                        <span>Редагувати в GodCar Studio</span>
                      </button>

                      <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-mono text-white/90 border border-white/10">
                        Фото {activeModalPhotoIdx + 1} з {selectedSubDetails.parsedPhotos.length}
                      </div>
                    </div>

                    {/* Thumbnail strip */}
                    {selectedSubDetails.parsedPhotos.length > 1 && (
                      <div className="flex gap-2.5 overflow-x-auto pb-1">
                        {selectedSubDetails.parsedPhotos.map((url: string, idx: number) => (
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
                      <span className="text-[#8491A5] block text-[10px]">Орієнтовна ціна:</span>
                      <strong className="text-emerald-400 font-mono font-bold">${selectedSubDetails.price?.toLocaleString()} USD</strong>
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
                      className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#8491A5] hover:text-white transition-colors flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{selectedSubDetails.adminNotes ? 'Змінити нотатку' : 'Додати нотатку менеджера'}</span>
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
              <a
                href={`tel:${String(selectedSubDetails.phone).replace(/\s+/g, '')}`}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-[#246BFD]" />
                <span>Зателефонувати клієнту</span>
              </a>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleConvertToListing(selectedSubDetails.id)}
                  className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#246BFD]/20 hover:bg-[#246BFD]/30 text-[#246BFD] border border-[#246BFD]/40 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  title="Відкрити форму зі всіма даними та фото для доналаштування"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Налаштувати оголошення</span>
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

      {/* PHOTO EDITOR MODAL (GodCar Studio) for Submissions */}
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
