import Image from 'next/image';

export function BrandWordmark({
  name = 'GIEO',
  light = false,
  descriptor = true,
}: {
  name?: string;
  light?: boolean;
  descriptor?: boolean;
}) {
  return (
    <span className={`brand ${light ? 'brand-light' : ''}`}>
      <Image
        // Brand rule: the wordmark is always the official green artwork. On dark surfaces
        // it sits on a white plate (`.brand-light`) instead of switching to a recoloured file.
        src="/images/gieo-logo.png"
        alt={name}
        width={869}
        height={205}
        priority
        className="brand-logo-img"
      />
      {descriptor ? (
        <span className="brand-descriptor">
          Di sản văn hóa
          <br />
          Sáng tạo cộng đồng
        </span>
      ) : null}
    </span>
  );
}
