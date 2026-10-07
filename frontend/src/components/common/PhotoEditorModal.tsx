'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Maximize2,
  Check,
  RefreshCw,
  Sliders,
  Move,
  Crop,
  Layers,
  Sparkles,
  FlipHorizontal,
  Grid,
  Minimize2,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { api } from '@/lib/api';

interface PhotoEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl: string;
  onSave: (newUrl: string) => void;
}

type AspectRatioPreset = '16:9' | '16:10' | '4:3' | '3:2' | '1:1' | '3:4' | '9:16' | 'free';

export function PhotoEditorModal({
  isOpen,
  onClose,
  imageUrl,
  onSave,
}: PhotoEditorModalProps) {
  // Preset or custom ratio
  const [aspectRatioPreset, setAspectRatioPreset] = useState<AspectRatioPreset>('16:10');
  const [ratioW, setRatioW] = useState<number>(16);
  const [ratioH, setRatioH] = useState<number>(10);

  // Background style when image doesn't fill the frame
  const [bgStyle, setBgStyle] = useState<'dark' | 'blur' | 'graphite'>('dark');

  // Transformations
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [fineRotate, setFineRotate] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  // Natural image size & container measurement
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({ width: 600, height: 450 });
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [loadedBlobUrl, setLoadedBlobUrl] = useState<string>('');

  // Interaction states
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Update container size dynamically on resize
  useEffect(() => {
    if (!isOpen) return;

    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setContainerSize({ width: rect.width, height: rect.height });
        }
      }
    };

    updateSize();
    window.addEventListener('resize', updateSize);
    const timer = setTimeout(updateSize, 100);
    return () => {
      window.removeEventListener('resize', updateSize);
      clearTimeout(timer);
    };
  }, [isOpen]);

  // Fetch image as blob URL to guarantee zero canvas tainting on export
  useEffect(() => {
    if (!isOpen || !imageUrl) return;
    let active = true;

    if (imageUrl.startsWith('data:') || imageUrl.startsWith('blob:')) {
      setLoadedBlobUrl(imageUrl);
      return;
    }

    fetch(imageUrl)
      .then((res) => res.blob())
      .then((blob) => {
        if (active) {
          const localUrl = URL.createObjectURL(blob);
          setLoadedBlobUrl(localUrl);
        }
      })
      .catch(() => {
        if (active) setLoadedBlobUrl(imageUrl);
      });

    return () => {
      active = false;
    };
  }, [isOpen, imageUrl]);

  // Reset transforms whenever modal opens or new image is provided
  useEffect(() => {
    if (isOpen) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setRotation(0);
      setFineRotate(0);
      setFlipH(false);
      setAspectRatioPreset('16:10');
      setRatioW(16);
      setRatioH(10);
      setBgStyle('blur');
      setIsLoaded(false);
    }
  }, [isOpen, imageUrl]);

  // Compute active aspect ratio multiplier
  const effectiveRatio = ratioH > 0 ? ratioW / ratioH : 16 / 10;

  // Compute Crop Frame size to maximize space within container with padding
  const padding = 32;
  const maxW = Math.max(200, containerSize.width - padding * 2);
  const maxH = Math.max(150, containerSize.height - padding * 2);

  let frameW = maxW;
  let frameH = maxW / effectiveRatio;

  if (frameH > maxH) {
    frameH = maxH;
    frameW = maxH * effectiveRatio;
  }

  // Calculate base fit and cover scales
  const calcBaseScales = useCallback(() => {
    if (!naturalSize.width || !naturalSize.height) return { fit: 1, cover: 1 };
    const isRotated90 = (rotation / 90) % 2 !== 0;
    const effImgW = isRotated90 ? naturalSize.height : naturalSize.width;
    const effImgH = isRotated90 ? naturalSize.width : naturalSize.height;

    const fit = Math.min(frameW / effImgW, frameH / effImgH);
    const cover = Math.max(frameW / effImgW, frameH / effImgH);
    return { fit, cover };
  }, [naturalSize, rotation, frameW, frameH]);

  // Set preset
  const handleSelectPreset = (preset: AspectRatioPreset) => {
    setAspectRatioPreset(preset);
    if (preset === '16:9') {
      setRatioW(16);
      setRatioH(9);
    } else if (preset === '16:10') {
      setRatioW(16);
      setRatioH(10);
    } else if (preset === '4:3') {
      setRatioW(4);
      setRatioH(3);
    } else if (preset === '3:2') {
      setRatioW(3);
      setRatioH(2);
    } else if (preset === '1:1') {
      setRatioW(1);
      setRatioH(1);
    } else if (preset === '3:4') {
      setRatioW(3);
      setRatioH(4);
    } else if (preset === '9:16') {
      setRatioW(9);
      setRatioH(16);
    }
    // auto recenter
    setPan({ x: 0, y: 0 });
  };

  // Swap orientation (horizontal <-> vertical)
  const handleSwapOrientation = () => {
    const newW = ratioH;
    const newH = ratioW;
    setRatioW(newW);
    setRatioH(newH);
    setPan({ x: 0, y: 0 });

    if (aspectRatioPreset === '16:9') setAspectRatioPreset('9:16');
    else if (aspectRatioPreset === '9:16') setAspectRatioPreset('16:9');
    else if (aspectRatioPreset === '4:3') setAspectRatioPreset('3:4');
    else if (aspectRatioPreset === '3:4') setAspectRatioPreset('4:3');
    else setAspectRatioPreset('free');
  };

  // Magic 1-click Adaptation for vertical / portrait photos
  const handleAdaptVerticalPhoto = () => {
    setAspectRatioPreset('16:10');
    setRatioW(16);
    setRatioH(10);
    setBgStyle('blur');
    setPan({ x: 0, y: 0 });
    setFineRotate(0);
    setRotation(0);
    if (naturalSize.width && naturalSize.height) {
      const targetRatio = 16 / 10;
      let fH = maxW / targetRatio;
      if (fH > maxH) fH = maxH;
      const fitZoom = Math.min((fH * targetRatio) / naturalSize.width, fH / naturalSize.height);
      setZoom(fitZoom * 0.98);
    }
  };

  // Fit image to frame height (especially useful for vertical car photos)
  const handleFitHeight = () => {
    if (!naturalSize.height) return;
    const isRotated90 = (rotation / 90) % 2 !== 0;
    const effImgH = isRotated90 ? naturalSize.width : naturalSize.height;
    setZoom((frameH / effImgH) * 0.98);
    setPan({ x: 0, y: 0 });
  };

  // Fit image to frame width
  const handleFitWidth = () => {
    if (!naturalSize.width) return;
    const isRotated90 = (rotation / 90) % 2 !== 0;
    const effImgW = isRotated90 ? naturalSize.height : naturalSize.width;
    setZoom(frameW / effImgW);
    setPan({ x: 0, y: 0 });
  };

  // One-click Fit or Fill
  const handleAutoFit = () => {
    const { fit } = calcBaseScales();
    setZoom(fit * 0.98);
    setPan({ x: 0, y: 0 });
    setFineRotate(0);
  };

  const handleAutoFill = () => {
    const { cover } = calcBaseScales();
    setZoom(cover);
    setPan({ x: 0, y: 0 });
    setFineRotate(0);
  };

  // Image load handler
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
    setIsLoaded(true);

    const isPortrait = img.naturalHeight > img.naturalWidth;
    const fit = Math.min(frameW / img.naturalWidth, frameH / img.naturalHeight);
    const cover = Math.max(frameW / img.naturalWidth, frameH / img.naturalHeight);

    // If it's a vertical photo, auto-adapt into horizontal frame with blurred background sides
    if (isPortrait) {
      setAspectRatioPreset('16:10');
      setRatioW(16);
      setRatioH(10);
      setBgStyle('blur');
      setZoom(fit * 0.98);
    } else {
      setZoom(cover);
    }
  };

  // Mouse pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    },
    [isDragging, dragStart]
  );

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY * -0.0012;
    setZoom((prev) => Math.min(Math.max(0.1, prev + prev * delta), 6.0));
  };

  const handleRotateCw = () => {
    setRotation((prev) => (prev + 90) % 360);
    setPan({ x: 0, y: 0 });
  };

  const handleRotateCcw = () => {
    setRotation((prev) => (prev - 90 + 360) % 360);
    setPan({ x: 0, y: 0 });
  };

  const handleReset = () => {
    setRotation(0);
    setFineRotate(0);
    setFlipH(false);
    setPan({ x: 0, y: 0 });
    handleSelectPreset('16:10');
    if (naturalSize.width) {
      const cover = Math.max(frameW / naturalSize.width, frameH / naturalSize.height);
      setZoom(cover);
    }
  };

  // Export cropped canvas (WYSIWYG Pixel-Perfect)
  const handleSaveCrop = async () => {
    if (!imageRef.current || !naturalSize.width) return;
    setIsSaving(true);

    try {
      const img = imageRef.current;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Не вдалося ініціалізувати canvas.');

      // Standard high-resolution export width
      const targetW = 1600;
      const targetH = Math.round(targetW / effectiveRatio);

      canvas.width = targetW;
      canvas.height = targetH;

      // Scale multiplier between preview frame pixels and export canvas pixels
      const scaleMultiplier = targetW / frameW;

      // 1. Draw Background
      if (bgStyle === 'blur') {
        ctx.save();
        const imgRatio = naturalSize.width / naturalSize.height;
        const frameRatio = targetW / targetH;
        let sW = naturalSize.width;
        let sH = naturalSize.height;
        let sX = 0;
        let sY = 0;
        if (imgRatio > frameRatio) {
          sW = naturalSize.height * frameRatio;
          sX = (naturalSize.width - sW) / 2;
        } else {
          sH = naturalSize.width / frameRatio;
          sY = (naturalSize.height - sH) / 2;
        }

        // Two-step bilinear downscale + upscale for reliable 100% cross-browser blur
        const lowW = 64;
        const lowH = Math.max(1, Math.round(lowW / frameRatio));
        const c1 = document.createElement('canvas');
        c1.width = lowW;
        c1.height = lowH;
        const ctx1 = c1.getContext('2d');
        if (ctx1) {
          ctx1.imageSmoothingEnabled = true;
          ctx1.drawImage(img, sX, sY, sW, sH, 0, 0, lowW, lowH);

          const midW = 256;
          const midH = Math.max(1, Math.round(midW / frameRatio));
          const c2 = document.createElement('canvas');
          c2.width = midW;
          c2.height = midH;
          const ctx2 = c2.getContext('2d');
          if (ctx2) {
            ctx2.imageSmoothingEnabled = true;
            ctx2.drawImage(c1, 0, 0, midW, midH);

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if ('filter' in ctx) {
              try {
                ctx.filter = 'blur(35px) brightness(0.65)';
              } catch {}
            }
            ctx.drawImage(c2, 0, 0, targetW, targetH);
          } else {
            ctx.drawImage(c1, 0, 0, targetW, targetH);
          }
        } else {
          ctx.drawImage(img, sX, sY, sW, sH, 0, 0, targetW, targetH);
        }

        // Dark overlay so center photo pops with high contrast
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.restore();
      } else if (bgStyle === 'graphite') {
        ctx.fillStyle = '#151E2E';
        ctx.fillRect(0, 0, targetW, targetH);
      } else {
        ctx.fillStyle = '#080D18';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      // 2. Draw Transformed Car Photo
      ctx.save();
      // Move to center of canvas
      ctx.translate(targetW / 2, targetH / 2);

      // Apply rotation
      const totalAngle = ((rotation + fineRotate) * Math.PI) / 180;
      ctx.rotate(totalAngle);

      // Apply horizontal flip
      if (flipH) {
        ctx.scale(-1, 1);
      }

      // Apply user pan (scaled to target resolution)
      ctx.translate(pan.x * scaleMultiplier, pan.y * scaleMultiplier);

      // Render image at exact computed size
      const drawW = naturalSize.width * zoom * scaleMultiplier;
      const drawH = naturalSize.height * zoom * scaleMultiplier;

      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      // Convert canvas to Blob
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
      );

      if (!blob) throw new Error('Помилка формування зображення.');

      // Upload to GodCar backend
      const file = new File([blob], `godcar-edit-${Date.now()}.jpg`, { type: 'image/jpeg' });
      try {
        const uploadRes = await api.uploadPhotos([file]);
        if (uploadRes.success && uploadRes.urls?.length > 0) {
          onSave(uploadRes.urls[0]);
          onClose();
          return;
        }
      } catch (uploadErr) {
        console.warn('Backend upload failed, using Data URL fallback:', uploadErr);
      }

      // Fallback: Data URL
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      onSave(dataUrl);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Не вдалося зберегти відредаговане фото.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-6xl bg-[#0F1623] border border-white/10 rounded-3xl shadow-2xl flex flex-col max-h-[94vh] overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-white/10 bg-[#151E2E]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#246BFD]/20 text-[#246BFD] flex items-center justify-center">
              <Crop className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <span>Студійний редактор фото</span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#246BFD]/20 text-[#246BFD] border border-[#246BFD]/30">
                  GodCar Studio
                </span>
              </h2>
              <p className="text-[11px] text-[#8491A5]">
                Точне позиціонування, кадрування без спотворень та збереження у високій якості
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-[#8491A5] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body: Canvas Viewport (Left) & Controls Panel (Right) */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden min-h-0">
          {/* Viewport / Interactive Canvas (Col 1-8) */}
          <div
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
            className="relative lg:col-span-8 bg-[#080D18] flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing select-none p-4"
          >
            {/* Dark background workbench grid */}
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(circle, #246BFD 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />

            {/* THE ACTIVE CROP BOX: Strictly clips the photo so what you see is 100% what you get! */}
            <div
              style={{
                width: `${frameW}px`,
                height: `${frameH}px`,
              }}
              className={`relative rounded-2xl overflow-hidden border-2 border-[#246BFD] shadow-[0_0_50px_rgba(36,107,253,0.35)] transition-all duration-150 flex items-center justify-center ${
                bgStyle === 'graphite' ? 'bg-[#151E2E]' : 'bg-[#080D18]'
              }`}
            >
              {/* Optional Blurred Backdrop layer */}
              {bgStyle === 'blur' && (
                <div
                  className="absolute inset-0 pointer-events-none scale-125 blur-2xl opacity-60 bg-cover bg-center"
                  style={{ backgroundImage: `url(${loadedBlobUrl || imageUrl})` }}
                />
              )}

              {/* The Transformed Photo Layer INSIDE the frame */}
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rotation + fineRotate}deg) scale(${flipH ? -1 : 1}, 1)`,
                  transformOrigin: 'center center',
                  transition: isDragging ? 'none' : 'transform 0.08s ease-out',
                }}
                className="absolute will-change-transform flex items-center justify-center pointer-events-none"
              >
                <img
                  ref={imageRef}
                  src={loadedBlobUrl || imageUrl}
                  alt="Car preview"
                  crossOrigin="anonymous"
                  onLoad={handleImageLoad}
                  style={{
                    width: `${naturalSize.width * zoom}px`,
                    maxWidth: 'none',
                    height: 'auto',
                  }}
                  className="drop-shadow-2xl select-none"
                />
              </div>

              {/* Rule of Thirds Grid Overlay */}
              {showGrid && (
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-25 border border-white">
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-r border-b border-white" />
                  <div className="border-b border-white" />
                  <div className="border-r border-white" />
                  <div className="border-r border-white" />
                  <div />
                </div>
              )}

              {/* Center Crosshair */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                <div className="w-8 h-0.5 bg-[#246BFD]" />
                <div className="h-8 w-0.5 bg-[#246BFD] absolute" />
              </div>

              {/* Frame Resolution Badge */}
              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono text-white/80 border border-white/10 pointer-events-none">
                {Math.round(frameW)} × {Math.round(frameH)} px
              </div>
            </div>

            {/* Quick Canvas Helpers (Top/Bottom) */}
            <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
              <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-mono text-[#8491A5] border border-white/10">
                Масштаб: <strong className="text-white">{Math.round(zoom * 100)}%</strong>
              </span>
              {fineRotate !== 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md text-[11px] font-mono text-amber-400 border border-white/10">
                  Кут: {fineRotate > 0 ? `+${fineRotate}` : fineRotate}°
                </span>
              )}
            </div>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-[11px] text-[#8491A5] flex items-center gap-3 pointer-events-none">
              <span className="flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-[#246BFD]" />
                <span>Затисніть для переміщення</span>
              </span>
              <span className="w-1 h-1 rounded-full bg-white/20" />
              <span>Коліщатко — зум</span>
            </div>
          </div>

          {/* Controls Panel (Right, Col 9-12) */}
          <div className="lg:col-span-4 bg-[#151E2E] border-t lg:border-t-0 lg:border-l border-white/10 p-5 overflow-y-auto space-y-5">
            {/* Control 0: Magic Vertical Photo Adaptation */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#246BFD]/20 to-indigo-600/20 border border-[#246BFD]/40 space-y-2 shadow-lg">
              <div className="flex items-center justify-between text-xs font-black text-white">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                  <span>1-Клік: Адаптація книжкового фото</span>
                </div>
                <span className="text-[10px] font-bold text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                  Для сайту
                </span>
              </div>
              <button
                type="button"
                onClick={handleAdaptVerticalPhoto}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#246BFD] to-indigo-600 hover:from-[#1D58D8] hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-[#246BFD]/30 transition-all flex items-center justify-center gap-2 transform active:scale-95"
              >
                <span>↔️ Горизонтальний (16:10) + Блюр боків</span>
              </button>
              <p className="text-[10px] text-[#8491A5] leading-tight">
                Робить вертикальне фото горизонтальним без обрізки авто та заповнює бокові поля стилізованим розмиттям.
              </p>
            </div>

            {/* Control 1: Fit & Fill Quick Actions */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-white uppercase tracking-wider block">
                Розміщення та підгонка авто в кадрі
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleFitHeight}
                  className="py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-[#246BFD]/20 hover:border-[#246BFD]/40 border border-white/10 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5 group"
                  title="Вмістити висоту авто у кадр (ідеально для книжкових фото)"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[#246BFD]" />
                  <span>↕️ За висотою</span>
                </button>
                <button
                  type="button"
                  onClick={handleFitWidth}
                  className="py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-[#246BFD]/20 hover:border-[#246BFD]/40 border border-white/10 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5 group"
                  title="Розтягнути по ширині кадру"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#246BFD]" />
                  <span>↔️ За шириною</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoFit}
                  className="py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-[#246BFD]/20 hover:border-[#246BFD]/40 border border-white/10 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5 group"
                  title="Вмістити все авто повністю"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Вмістити все</span>
                </button>
                <button
                  type="button"
                  onClick={handleAutoFill}
                  className="py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-[#246BFD]/20 hover:border-[#246BFD]/40 border border-white/10 text-xs font-bold text-white transition-all flex items-center justify-center gap-1.5 group"
                  title="Заповнити весь кадр без полів"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Заповнити кадр</span>
                </button>
              </div>
            </div>

            {/* Control 2: Zoom Slider */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-[#246BFD]" />
                  <span>Масштаб фото (Зум)</span>
                </span>
                <span className="font-mono text-[#246BFD] font-bold">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.max(0.1, prev - 0.1))}
                  className="p-1.5 rounded-lg bg-[#080D18] text-[#8491A5] hover:text-white"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min="0.1"
                  max="4.0"
                  step="0.02"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  className="flex-1 accent-[#246BFD] cursor-pointer h-1.5 bg-[#080D18] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setZoom((prev) => Math.min(5.0, prev + 0.1))}
                  className="p-1.5 rounded-lg bg-[#080D18] text-[#8491A5] hover:text-white"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Control 3: Aspect Ratio Formats */}
            <div className="space-y-2.5 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-white uppercase tracking-wider block">
                  Формат та пропорції кадру
                </span>
                <button
                  type="button"
                  onClick={handleSwapOrientation}
                  className="text-[10px] font-bold text-[#246BFD] hover:text-white px-2 py-1 rounded-lg bg-[#246BFD]/10 hover:bg-[#246BFD]/20 border border-[#246BFD]/30 transition-all flex items-center gap-1"
                  title="Поміняти ширину та висоту місцями"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Ширина ↔ Висота</span>
                </button>
              </div>

              {/* Group A: Horizontal Formats */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-semibold text-[#8491A5] block">
                  ↔️ Горизонтальні (для сайту та карток GotCar):
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: '16:10', label: '16:10', sub: 'Картка GotCar ⭐' },
                    { id: '16:9', label: '16:9', sub: 'Широкий екран' },
                    { id: '4:3', label: '4:3', sub: 'Класичний альбом' },
                    { id: '3:2', label: '3:2', sub: 'Фотокамера' },
                  ].map((preset) => {
                    const isActive = aspectRatioPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id as AspectRatioPreset)}
                        className={`p-2 rounded-xl border text-left transition-all ${
                          isActive
                            ? 'border-[#246BFD] bg-[#246BFD]/20 text-white shadow-sm shadow-[#246BFD]/30'
                            : 'border-white/5 bg-[#080D18] text-[#8491A5] hover:border-white/10 hover:text-white'
                        }`}
                      >
                        <div className="font-bold text-xs">{preset.label}</div>
                        <div className="text-[9px] opacity-75">{preset.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Group B: Square & Vertical Formats */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-semibold text-[#8491A5] block">
                  ↕️ Інші формати:
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: '1:1', label: '1:1', sub: 'Квадрат' },
                    { id: '3:4', label: '3:4', sub: 'Портрет' },
                    { id: '9:16', label: '9:16', sub: 'Stories' },
                    { id: 'free', label: 'Вільний', sub: 'Повзунки' },
                  ].map((preset) => {
                    const isActive = aspectRatioPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset.id as AspectRatioPreset)}
                        className={`p-1.5 rounded-xl border text-center transition-all ${
                          isActive
                            ? 'border-[#246BFD] bg-[#246BFD]/20 text-white shadow-sm shadow-[#246BFD]/30'
                            : 'border-white/5 bg-[#080D18] text-[#8491A5] hover:border-white/10 hover:text-white'
                        }`}
                      >
                        <div className="font-bold text-[11px]">{preset.label}</div>
                        <div className="text-[8px] opacity-75 truncate">{preset.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Free format custom sliders */}
              {aspectRatioPreset === 'free' && (
                <div className="p-3 rounded-xl bg-[#080D18] border border-white/10 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between text-[11px] text-[#8491A5]">
                    <span>Пропорція кадру:</span>
                    <strong className="text-white font-mono">{ratioW} : {ratioH} ({effectiveRatio.toFixed(2)})</strong>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setRatioW(16); setRatioH(10); }}
                      className="flex-1 py-1 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-[#8491A5] hover:text-white"
                    >
                      16:10 Гориз.
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRatioW(1); setRatioH(1); }}
                      className="flex-1 py-1 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-[#8491A5] hover:text-white"
                    >
                      1:1 Квадрат
                    </button>
                    <button
                      type="button"
                      onClick={() => { setRatioW(10); setRatioH(16); }}
                      className="flex-1 py-1 px-2 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-[#8491A5] hover:text-white"
                    >
                      10:16 Верт.
                    </button>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#8491A5]">
                      <span>Ширина кадру (X):</span>
                      <input
                        type="number"
                        min="1"
                        max="32"
                        value={ratioW}
                        onChange={(e) => setRatioW(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-12 px-1.5 py-0.5 rounded bg-[#151E2E] border border-white/10 text-white font-mono text-center font-bold"
                      />
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="32"
                      value={ratioW}
                      onChange={(e) => setRatioW(parseInt(e.target.value))}
                      className="w-full accent-[#246BFD] cursor-pointer h-1.5 bg-[#151E2E] rounded-lg"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#8491A5]">
                      <span>Висота кадру (Y):</span>
                      <input
                        type="number"
                        min="1"
                        max="32"
                        value={ratioH}
                        onChange={(e) => setRatioH(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-12 px-1.5 py-0.5 rounded bg-[#151E2E] border border-white/10 text-white font-mono text-center font-bold"
                      />
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="32"
                      value={ratioH}
                      onChange={(e) => setRatioH(parseInt(e.target.value))}
                      className="w-full accent-[#246BFD] cursor-pointer h-1.5 bg-[#151E2E] rounded-lg"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Control 4: Background Style for letterboxed images */}
            <div className="space-y-2 pt-2 border-t border-white/5">
              <span className="text-[11px] font-bold text-white uppercase tracking-wider block">
                Стиль полів (фон за авто)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'blur', label: '✨ Розмиття', desc: 'Авто-блюр (Топ)' },
                  { id: 'dark', label: 'Темний', desc: '#080D18' },
                  { id: 'graphite', label: 'Графіт', desc: '#151E2E' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBgStyle(b.id as any)}
                    className={`p-2 rounded-xl border text-center transition-all ${
                      bgStyle === b.id
                        ? 'border-[#246BFD] bg-[#246BFD]/20 text-white font-bold'
                        : 'border-white/5 bg-[#080D18] text-[#8491A5] hover:text-white'
                    }`}
                  >
                    <div className="text-xs">{b.label}</div>
                    <div className="text-[9px] opacity-60">{b.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Control 5: Rotate & Horizon Alignment */}
            <div className="space-y-3 pt-2 border-t border-white/5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-white uppercase tracking-wider">
                  Обертання та вирівнювання
                </span>
                <button
                  type="button"
                  onClick={() => setShowGrid((p) => !p)}
                  className={`p-1 px-2 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                    showGrid
                      ? 'border-[#246BFD]/40 text-[#246BFD] bg-[#246BFD]/10'
                      : 'border-white/10 text-[#8491A5]'
                  }`}
                >
                  <Grid className="w-3 h-3" />
                  <span>Сітка</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRotateCcw}
                  className="flex-1 py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-white/10 border border-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  title="Поворот на 90° проти годинникової"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#8491A5]" />
                  <span>-90°</span>
                </button>

                <button
                  type="button"
                  onClick={handleRotateCw}
                  className="flex-1 py-2 px-2.5 rounded-xl bg-[#080D18] hover:bg-white/10 border border-white/5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  title="Поворот на 90° за годинниковою"
                >
                  <RotateCw className="w-3.5 h-3.5 text-[#8491A5]" />
                  <span>+90°</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFlipH((p) => !p)}
                  className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    flipH
                      ? 'border-[#246BFD] bg-[#246BFD]/20 text-white'
                      : 'border-white/5 bg-[#080D18] text-[#8491A5] hover:text-white'
                  }`}
                  title="Дзеркальне відображення по горизонталі"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Дзеркало</span>
                </button>
              </div>

              {/* Fine Horizon Tilt Slider */}
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[11px] text-[#8491A5]">
                  <span>Вирівнювання горизонту дороги:</span>
                  <span className="font-mono text-white font-bold">{fineRotate}°</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="-30"
                    max="30"
                    step="0.5"
                    value={fineRotate}
                    onChange={(e) => setFineRotate(parseFloat(e.target.value))}
                    className="flex-1 accent-[#246BFD] cursor-pointer h-1.5 bg-[#080D18] rounded-lg"
                  />
                  {fineRotate !== 0 && (
                    <button
                      type="button"
                      onClick={() => setFineRotate(0)}
                      className="text-[10px] text-rose-400 hover:underline shrink-0"
                    >
                      0°
                    </button>
                  )}
                </div>
              </div>

              {/* Reset Everything */}
              <button
                type="button"
                onClick={handleReset}
                className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#8491A5] hover:text-white transition-colors"
              >
                Скинути всі налаштування
              </button>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-white/10 space-y-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveCrop}
                className="w-full py-3.5 rounded-2xl bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs sm:text-sm font-bold shadow-lg shadow-[#246BFD]/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 transform hover:-translate-y-0.5 active:translate-y-0"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Збереження та експорт...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Зберегти відредаговане фото</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-transparent hover:bg-white/5 text-[#8491A5] hover:text-white text-xs font-semibold transition-colors"
              >
                Скасувати
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
