'use client';

import { Toaster as Sonner } from 'sonner';
import { CircleAlert, CircleCheck, Info, Loader2, TriangleAlert } from 'lucide-react';

type ToasterProps = React.ComponentProps<typeof Sonner>;

// Redesign (Claude-like): neutral card like menus; only the icon carries the status color.
// Surface, close button and icon colors live in globals.css ("Toast notifications").
export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      position="top-center"
      closeButton
      gap={8}
      icons={{
        success: <CircleCheck className="h-[18px] w-[18px]" strokeWidth={1.75} />,
        error: <CircleAlert className="h-[18px] w-[18px]" strokeWidth={1.75} />,
        warning: <TriangleAlert className="h-[18px] w-[18px]" strokeWidth={1.75} />,
        info: <Info className="h-[18px] w-[18px]" strokeWidth={1.75} />,
        loading: <Loader2 className="h-[18px] w-[18px] animate-spin" strokeWidth={1.75} />,
      }}
      toastOptions={{
        classNames: {
          actionButton: '!rounded-lg !bg-primary !px-2.5 !text-[13px] !font-medium !text-primary-foreground',
          cancelButton: '!rounded-lg !bg-muted !px-2.5 !text-[13px] !font-medium !text-foreground/80',
        },
      }}
      {...props}
    />
  );
}
