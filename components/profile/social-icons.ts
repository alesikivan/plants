import { Instagram, Mail, Phone, Send, type LucideIcon } from 'lucide-react';

export const SOCIAL_TYPES = ['telegram', 'instagram', 'phone', 'email'] as const;

export const SOCIAL_ICONS: Record<string, LucideIcon> = {
  telegram: Send,
  instagram: Instagram,
  phone: Phone,
  email: Mail,
};

