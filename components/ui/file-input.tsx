'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Upload, X, Loader2, ImagePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ImageCropModal } from '@/components/ui/image-crop-modal';
import { compressImage } from '@/lib/utils/image-compression';
import { getPhotoDate } from '@/lib/utils/exif';
import { isHeic, convertHeicToJpeg } from '@/lib/utils/heic';

interface FileInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  /** Redesign look: compact photo tile (size it via className); default is the wide field */
  variant?: 'default' | 'soft';
  onFileChange?: (file: File | null) => void;
  onDateFound?: (date: Date | null) => void;
  preview?: string | null;
  onRemove?: () => void;
  maxSize?: number;
  acceptedFormats?: string[];
  disableDateDetection?: boolean;
}

export const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(
  ({ className, onFileChange, onDateFound, preview, onRemove, maxSize, acceptedFormats, disableDateDetection, accept, variant = 'default', ...props }, ref) => {
    const t = useTranslations('FileInput');
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [cropSrc, setCropSrc] = React.useState<string | null>(null);
    const [isLoading, setIsLoading] = React.useState(false);

    const handleClick = () => {
      inputRef.current?.click();
    };

    const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      // Reset input so same file can be re-selected after cancel
      e.target.value = '';

      if (!file) {
        onFileChange?.(null);
        return;
      }

      setIsLoading(true);
      try {
        if (!disableDateDetection) {
          const date = await getPhotoDate(file);
          onDateFound?.(date);
        }

        const converted = isHeic(file) ? await convertHeicToJpeg(file) : file;

        // Show crop modal with the raw converted image
        const reader = new FileReader();
        reader.onloadend = () => {
          setCropSrc(reader.result as string);
        };
        reader.readAsDataURL(converted);
      } finally {
        setIsLoading(false);
      }
    };

    const handleCropComplete = async (croppedFile: File) => {
      setCropSrc(null);
      const compressed = await compressImage(croppedFile);
      onFileChange?.(compressed);
    };

    const handleCropCancel = () => {
      setCropSrc(null);
    };

    const formatFileSize = (bytes: number) => {
      return `${(bytes / (1024 * 1024)).toFixed(0)}MB`;
    };

    const hiddenInput = (
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        onChange={handleChange}
        {...props}
      />
    );

    const cropModal = cropSrc && (
      <ImageCropModal
        open={!!cropSrc}
        imageSrc={cropSrc}
        onCropComplete={handleCropComplete}
        onCancel={handleCropCancel}
      />
    );

    // Redesign: photo tile. Empty — dashed "+ photo"; filled — cover image, tap to replace, small × to remove.
    if (variant === 'soft') {
      const hint =
        maxSize && acceptedFormats
          ? t('helperText', { size: formatFileSize(maxSize), formats: acceptedFormats.join(', ') })
          : undefined;

      return (
        <div className={cn('relative h-full w-full', className)}>
          {hiddenInput}
          {cropModal}

          {isLoading ? (
            <div className="flex h-full w-full items-center justify-center rounded-xl bg-muted dark:bg-white/[0.06]">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" strokeWidth={1.75} />
              <span className="sr-only">{t('processing')}</span>
            </div>
          ) : preview ? (
            <div className="relative h-full w-full overflow-hidden rounded-xl bg-muted">
              <button
                type="button"
                onClick={handleClick}
                title={t('replacePhoto')}
                className="block h-full w-full outline-none transition-opacity hover:opacity-90 focus-visible:opacity-90"
              >
                <img src={preview} alt="" className="h-full w-full object-cover" />
                <span className="sr-only">{t('replacePhoto')}</span>
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={t('removeButton')}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleClick}
              title={hint}
              className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border text-muted-foreground outline-none transition-colors duration-150 hover:bg-muted/60 hover:text-foreground focus-visible:bg-muted/60 dark:border-white/15 dark:hover:bg-white/[0.04]"
            >
              <ImagePlus className="h-6 w-6" strokeWidth={1.5} />
              <span className="text-[13px]">{t('addPhoto')}</span>
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="w-full">
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={accept}
          onChange={handleChange}
          {...props}
        />

        {cropSrc && (
          <ImageCropModal
            open={!!cropSrc}
            imageSrc={cropSrc}
            onCropComplete={handleCropComplete}
            onCancel={handleCropCancel}
          />
        )}

        {isLoading ? (
          <div className="flex h-11 w-full items-center rounded-xl border-2 border-input bg-background px-4 py-3 text-base justify-center">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">{t('processing')}</span>
          </div>
        ) : preview ? (
          <div className="relative rounded-xl border-2 border-input overflow-hidden">
            <img
              src={preview}
              alt="Preview"
              className="w-full h-48 object-cover"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm border-muted-foreground/20 hover:border-muted-foreground/40 hover:bg-background/90"
              onClick={onRemove}
            >
              <X className="h-4 w-4" />
              {t('removeButton')}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClick}
            className={cn(
              "flex h-11 w-full items-center rounded-xl border-2 border-input bg-background px-4 py-3 text-base transition-all duration-200 hover:border-ring hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50",
              className
            )}
          >
            <Upload className="mr-2 h-4 w-4 text-muted-foreground" />
            <span className="text-muted-foreground">{t('selectButton')}</span>
          </button>
        )}

        {maxSize && acceptedFormats && !preview && (
          <p className="mt-2 text-xs text-muted-foreground">
            {t('helperText', {
              size: formatFileSize(maxSize),
              formats: acceptedFormats.join(', '),
            })}
          </p>
        )}
      </div>
    );
  }
);

FileInput.displayName = 'FileInput';
