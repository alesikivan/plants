'use client';

import { useState, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import { Minus, Plus, Square, RectangleVertical } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getCroppedImg } from '@/lib/utils/image-crop';
import {
  softDialogContentClass,
  softDialogHeaderClass,
  softDialogTitleClass,
} from '@/components/ui/soft-styles';

interface ImageCropModalProps {
  open: boolean;
  imageSrc: string;
  onCropComplete: (croppedFile: File) => void;
  onCancel: () => void;
  /** Replaces "Отмена" label — e.g. "Пропустить" for queue mode */
  cancelLabel?: string;
  /** Show "1 из 3" progress in the title */
  queueInfo?: { current: number; total: number };
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.2;

const ASPECTS = [
  { value: 1, icon: Square, labelKey: 'formatSquare' },
  { value: 5 / 7, icon: RectangleVertical, labelKey: 'formatPortrait' },
] as const;

export function ImageCropModal({
  open,
  imageSrc,
  onCropComplete,
  onCancel,
  cancelLabel,
  queueInfo,
}: ImageCropModalProps) {
  const t = useTranslations('ImageCropModal');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [aspect, setAspect] = useState<number>(1);

  const handleCropComplete = useCallback((_: Area, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const croppedFile = await getCroppedImg(imageSrc, croppedAreaPixels);
      onCropComplete(croppedFile);
    } finally {
      setIsProcessing(false);
    }
  };

  const title = queueInfo
    ? t('titleQueue', { current: queueInfo.current, total: queueInfo.total })
    : t('title');

  const zoomPercent = ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * 100;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent
        className={cn(softDialogContentClass, 'gap-0 sm:max-w-[440px] [&>div:first-child]:p-0')}
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader className={cn(softDialogHeaderClass, 'static m-0 px-5 pb-4 pt-5')}>
          <DialogTitle className={softDialogTitleClass}>{title}</DialogTitle>
        </DialogHeader>

        {/* Crop area — inset with rounded corners */}
        <div className="px-5">
          <div
            className="relative w-full overflow-hidden rounded-xl bg-neutral-900"
            style={{ aspectRatio: aspect === 1 ? '1' : '5/7', maxHeight: '55svh' }}
          >
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={handleCropComplete}
              style={{
                containerStyle: { borderRadius: 0 },
                cropAreaStyle: { border: '1px solid rgba(255,255,255,0.7)', color: 'rgba(0,0,0,0.55)' },
              }}
            />
          </div>
        </div>

        {/* Controls: format switch + zoom. Stacked on phones, one row on wider screens */}
        <div className="flex flex-col gap-3 px-5 pt-4 sm:flex-row sm:items-center sm:gap-4">
          <div
            role="radiogroup"
            aria-label={t('toggleFormat')}
            className="flex shrink-0 rounded-[10px] bg-muted p-0.5 dark:bg-white/[0.06]"
          >
            {ASPECTS.map(({ value, icon: Icon, labelKey }) => {
              const active = aspect === value;
              return (
                <button
                  key={labelKey}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setAspect(value)}
                  className={cn(
                    'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] transition-colors sm:flex-none',
                    active
                      ? 'bg-background font-medium text-foreground shadow-sm dark:bg-white/[0.12]'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {t(labelKey)}
                </button>
              );
            })}
          </div>

          <div className="flex flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z - ZOOM_STEP))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
              aria-label={t('zoomOut')}
            >
              <Minus className="h-4 w-4" strokeWidth={1.75} />
            </button>

            <div className="relative flex flex-1 items-center">
              <div className="pointer-events-none absolute inset-0 flex items-center">
                <div className="h-1 w-full overflow-hidden rounded-full bg-muted dark:bg-white/10">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${zoomPercent}%` }} />
                </div>
              </div>
              <input
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.01}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label={t('zoom')}
                className="relative h-6 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:h-[18px] [&::-moz-range-thumb]:w-[18px] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-black/10 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:shadow [&::-webkit-slider-thumb]:h-[18px] [&::-webkit-slider-thumb]:w-[18px] [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-black/10 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow"
              />
            </div>

            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z + ZOOM_STEP))}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground dark:hover:bg-white/[0.06]"
              aria-label={t('zoomIn')}
            >
              <Plus className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <DialogFooter className="static m-0 flex-row gap-2 border-0 px-5 pb-5 pt-5 sm:space-x-0">
          <Button
            type="button"
            variant="soft"
            size="field"
            onClick={onCancel}
            disabled={isProcessing}
            className="flex-1"
          >
            {cancelLabel ?? t('cancel')}
          </Button>
          <Button
            type="button"
            variant="flat"
            size="field"
            onClick={handleConfirm}
            disabled={isProcessing || !croppedAreaPixels}
            className="flex-1"
          >
            {isProcessing ? t('processing') : t('apply')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
