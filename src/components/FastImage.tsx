import React from 'react';
import Image from 'next/image';

interface FastImageProps {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
  quality?: number;
  className?: string;
  width?: number;
  height?: number;
  fill?: boolean;
}

/**
 * Бүх зургийг Vercel Edge дээр AVIF/WebP формат болон дэлгэцийн хэмжээнд яг тааруулан хурдан татна.
 * Хуучин .svg эсвэл гадаад холбоосыг алдаагүй дамжуулна.
 */
export function FastImage({
  src,
  alt,
  sizes,
  priority = false,
  quality = 75,
  className = '',
  width,
  height,
  fill = true,
}: FastImageProps) {
  const isSvgOrExternal = !src.startsWith('/') || /\.svg$/i.test(src);

  if (isSvgOrExternal) {
    return (
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        className={className}
      />
    );
  }

  if (!fill && width && height) {
    return (
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        priority={priority}
        quality={quality}
        className={className}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      quality={quality}
      className={className}
    />
  );
}
