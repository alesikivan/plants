'use client';

import Image from 'next/image';
import Link from 'next/link';
import { User, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { softGroupClass } from '@/components/ui/soft-styles';

// Redesign building blocks shared by the own profile (/profile) and the public one (/profile/[id])

interface ProfileSectionProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Right side of the heading row, e.g. a "Show all" chip */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

// Serif heading + optional quiet description; content follows without a card around it
export function ProfileSection({ title, description, action, children, className }: ProfileSectionProps) {
  return (
    <section className={cn('space-y-4', className)}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl font-normal tracking-tight">{title}</h2>
          {description && <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{description}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
    </section>
  );
}

// Gray grouped list; rows are separated by hairlines
export function SettingsGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn(softGroupClass, className)}>{children}</div>;
}

interface SettingRowProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  control?: React.ReactNode;
  disabled?: boolean;
  htmlFor?: string;
}

// One settings line: label + hint on the left, control (switch, select…) on the right
export function SettingRow({ label, description, control, disabled, htmlFor }: SettingRowProps) {
  const Text = htmlFor ? 'label' : 'div';
  return (
    <div className={cn('flex items-center justify-between gap-4 px-4 py-3.5', disabled && 'opacity-50')}>
      <Text htmlFor={htmlFor} className={cn('min-w-0 flex-1', htmlFor && !disabled && 'cursor-pointer')}>
        <span className="block text-[15px]">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{description}</span>
        )}
      </Text>
      {control && <div className="shrink-0">{control}</div>}
    </div>
  );
}

interface ProfileAvatarProps {
  src?: string | null;
  name: string;
  /** px */
  size?: number;
  className?: string;
}

// Round avatar; without a photo — brand-tinted circle with a person icon (same as on /users)
export function ProfileAvatar({ src, name, size = 80, className }: ProfileAvatarProps) {
  return (
    <div
      className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/15 dark:bg-primary/20', className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <Image src={src} alt={name} width={size} height={size} className="h-full w-full object-cover" unoptimized />
      ) : (
        <User className="text-primary" style={{ width: size * 0.4, height: size * 0.4 }} strokeWidth={1.5} />
      )}
    </div>
  );
}

interface StatTileProps {
  value: React.ReactNode;
  label: React.ReactNode;
  onClick?: () => void;
  href?: string;
  icon?: LucideIcon;
  className?: string;
}

// Number + caption tile (plants, shelves, followers…); a link with href, a button with onClick
export function StatTile({ value, label, onClick, href, icon: Icon, className }: StatTileProps) {
  const content = (
    <>
      {Icon && <Icon className="mb-1 h-4 w-4 text-muted-foreground" strokeWidth={1.75} />}
      <span className="text-xl font-medium leading-tight tabular-nums">{value}</span>
      <span className="mt-0.5 truncate text-[13px] text-muted-foreground">{label}</span>
    </>
  );
  const base = cn('flex min-w-0 flex-col items-center justify-center rounded-xl bg-muted/60 px-2 py-3 dark:bg-white/[0.04]', className);
  const interactive = cn(
    base,
    'select-none transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/10 dark:hover:bg-white/[0.08]',
  );
  if (href) return <Link href={href} className={interactive}>{content}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={interactive}>{content}</button>;
  return <div className={base}>{content}</div>;
}
