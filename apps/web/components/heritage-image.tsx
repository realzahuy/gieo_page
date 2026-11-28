import Image from 'next/image';
import { heritageImages, type HeritageImageKey } from '@/lib/heritage';

export function HeritageImage({
  image,
  src,
  alt,
  className = '',
  priority = false,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  caption = true,
}: {
  image: HeritageImageKey;
  src?: string | null | undefined;
  alt?: string | undefined;
  className?: string;
  priority?: boolean;
  sizes?: string;
  caption?: boolean;
}) {
  const asset = heritageImages[image];
  return (
    <figure className={`heritage-image ${className}`}>
      <Image
        src={src || asset.src}
        alt={alt ?? asset.alt}
        fill
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        className="heritage-photo"
        unoptimized={Boolean(src && !src.startsWith('/'))}
      />
      {caption && !src ? (
        <figcaption>
          {asset.title}
          <span>Ảnh minh họa di sản</span>
        </figcaption>
      ) : null}
    </figure>
  );
}
