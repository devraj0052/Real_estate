import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { PROPERTY_IMAGES } from '../data/seedCatalog';
import type { PropertyImageKey } from '../types/nestiva';

interface PropertyImageProps {
  imageKey: PropertyImageKey;
  alt: string;
  className?: string;
}

export function PropertyImage({ imageKey, alt, className = '' }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);
  const src = PROPERTY_IMAGES[imageKey] || PROPERTY_IMAGES.ahmedabad_pavilion;

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-[#14281D] via-[#1E392A] to-[#2C4C39] flex flex-col items-center justify-center text-white/80 p-6 ${className}`}
      >
        <Building2 className="w-8 h-8 mb-2 text-[#B5CE4B]" aria-hidden="true" />
        <span className="text-xs font-medium text-center text-white/90">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
