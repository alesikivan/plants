'use client';

import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const t = useTranslations('Pagination');
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <p className="text-[13px] tabular-nums text-muted-foreground">
        {t('range', { from, to, total })}
      </p>
      <div className="flex items-center gap-1">
        <Button
          variant="soft"
          size="chip"
          className="w-8 px-0"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="px-2 text-[13px] tabular-nums text-muted-foreground">
          {page} / {totalPages}
        </span>
        <Button
          variant="soft"
          size="chip"
          className="w-8 px-0"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
