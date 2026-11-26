'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ArrowLeft, EyeOff, Loader2, Leaf } from 'lucide-react';
import { usersApi, Plant } from '@/lib/api';
import { PlantCard } from '@/components/plants/PlantCard';
import { toast } from 'sonner';
import {
  softEmptyIconClass,
  softEmptyPanelClass,
  softEmptyTextClass,
  softEmptyTitleClass,
} from '@/components/ui/soft-styles';

interface UserPlantsClientProps {
  initialPlants?: Plant[];
  initialHidden?: boolean;
}

export default function UserPlantsClient({
  initialPlants = [],
  initialHidden = false,
}: UserPlantsClientProps) {
  const t = useTranslations('UserPlantsPage');
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [items, setItems] = useState<Plant[]>(initialPlants);
  const [isLoading, setIsLoading] = useState(false);
  const [isHidden, setIsHidden] = useState(initialHidden);

  useEffect(() => {
    if (!userId) return;
    if (initialPlants.length > 0 || initialHidden) return;

    setIsLoading(true);
    usersApi.getUserPlants(userId)
      .then(setItems)
      .catch((error) => {
        if (error?.response?.status === 403) {
          setIsHidden(true);
          return;
        }
        toast.error(t('errors.loadError'));
      })
      .finally(() => setIsLoading(false));
  }, [initialHidden, initialPlants.length, userId, t]);

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <Button variant="soft" size="chip" onClick={() => router.back()} className="mt-2 gap-1.5">
          <ArrowLeft />
          {t('header.backButton')}
        </Button>
        <div>
          <h1 className="font-serif text-3xl font-normal tracking-tight">{t('header.title')}</h1>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {!isLoading && !isHidden && items.length > 0
              ? t('header.count', { count: items.length })
              : t('header.description')}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : isHidden ? (
        <div className={softEmptyPanelClass}>
          <EyeOff className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('hidden.title')}</h3>
          <p className={softEmptyTextClass}>{t('hidden.description')}</p>
        </div>
      ) : items.length === 0 ? (
        <div className={softEmptyPanelClass}>
          <Leaf className={softEmptyIconClass} strokeWidth={1.5} />
          <h3 className={softEmptyTitleClass}>{t('empty.title')}</h3>
          <p className={softEmptyTextClass}>{t('empty.description')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
          {items.map((item, index) => (
            <PlantCard
              key={item._id}
              plant={item}
              index={index}
              href={`/profile/${userId}/plants/${item._id}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
