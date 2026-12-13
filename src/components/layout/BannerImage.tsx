import React from 'react';

interface BannerImageProps {
  alt: string;
  className?: string;
  /** Above-the-fold image that should load right away; everything else is lazy. */
  priority?: boolean;
}

/**
 * Isometric composter banner: a single 768px WebP (~17 KB) used on every page.
 * (The original JPG was 447 KB.)
 */
export const BannerImage: React.FC<BannerImageProps> = ({ alt, className, priority = false }) => (
  <img
    src="/images/komposter-isometric.webp"
    alt={alt}
    width={768}
    height={429}
    decoding="async"
    loading={priority ? 'eager' : 'lazy'}
    // React 18 only passes the lowercase attribute through (camelCase triggers a warning)
    {...{ fetchpriority: priority ? 'high' : 'auto' }}
    className={className}
  />
);
