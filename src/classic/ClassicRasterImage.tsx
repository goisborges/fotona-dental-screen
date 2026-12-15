import React, { useState } from 'react';
import {
  ClassicAssetKey,
  ClassicAssetOverrides,
  resolveClassicAssetUrl,
} from './assets';

interface ClassicRasterImageProps {
  assetKey: ClassicAssetKey;
  overrides: ClassicAssetOverrides;
  alt: string;
  className?: string;
  fallback: React.ReactNode;
}

export const ClassicRasterImage: React.FC<ClassicRasterImageProps> = ({
  assetKey,
  overrides,
  alt,
  className,
  fallback,
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const src = resolveClassicAssetUrl(assetKey, overrides);

  if (!src || failedUrl === src) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => setFailedUrl(src)}
    />
  );
};
