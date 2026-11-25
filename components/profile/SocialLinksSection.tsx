'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { SocialLink } from '@/lib/types/user';
import { SocialLinkItem } from './SocialLinkItem';
import { AddSocialLinkDialog } from './AddSocialLinkDialog';
import { Loader2 } from 'lucide-react';
import { softGroupClass } from '@/components/ui/soft-styles';

interface SocialLinksSectionProps {
  socialLinks: SocialLink[];
  onUpdate?: (socialLinks: SocialLink[]) => Promise<void>;
  isReadOnly?: boolean;
}

const MAX_LINKS = 4;

export function SocialLinksSection({
  socialLinks = [],
  onUpdate,
  isReadOnly = false,
}: SocialLinksSectionProps) {
  const t = useTranslations('SocialLinksSection');
  const [links, setLinks] = useState<SocialLink[]>(socialLinks);
  const [isSaving, setIsSaving] = useState(false);

  const handleAddLink = async (newLink: SocialLink) => {
    const updatedLinks = [...links, newLink];
    setLinks(updatedLinks);
    await saveLinks(updatedLinks);
  };

  const handleUpdateLink = async (index: number, updatedLink: SocialLink) => {
    const updatedLinks = [...links];
    updatedLinks[index] = updatedLink;
    setLinks(updatedLinks);
    await saveLinks(updatedLinks);
  };

  const handleDeleteLink = async (index: number) => {
    const updatedLinks = links.filter((_, i) => i !== index);
    setLinks(updatedLinks);
    await saveLinks(updatedLinks);
  };

  const saveLinks = async (updatedLinks: SocialLink[]) => {
    if (!onUpdate) return;
    setIsSaving(true);
    try {
      const cleanLinks = updatedLinks.map(({ type, value, isPublic }) => ({ type, value, isPublic }));
      await onUpdate(cleanLinks as SocialLink[]);
    } finally {
      setIsSaving(false);
    }
  };

  // Public profile: just a row of chips
  if (isReadOnly) {
    if (links.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-2">
        {links.map((link, index) => (
          <SocialLinkItem key={`${link.type}-${index}`} link={link} onUpdate={() => {}} onDelete={() => {}} isReadOnly />
        ))}
      </div>
    );
  }

  // Own profile: grouped rows + "add" row at the bottom
  return (
    <div>
      <div className={softGroupClass}>
        {links.map((link, index) => (
          <SocialLinkItem
            key={`${link.type}-${index}`}
            link={link}
            onUpdate={(updatedLink) => handleUpdateLink(index, updatedLink)}
            onDelete={() => handleDeleteLink(index)}
          />
        ))}
        {links.length < MAX_LINKS && (
          <AddSocialLinkDialog existingTypes={links.map((link) => link.type)} onAdd={handleAddLink} />
        )}
      </div>

      {isSaving && (
        <div className="mt-2 flex items-center gap-1.5 px-1 text-[13px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          {t('saving')}
        </div>
      )}
    </div>
  );
}
