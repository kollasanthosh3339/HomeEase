import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrBadge({ value, size = 148 }: { value: string; size?: number }) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      color: { dark: '#142B4A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 12,
          background: 'var(--surface-subtle)',
          display: 'grid',
          placeItems: 'center',
          fontSize: 12,
          color: 'var(--text-muted)',
        }}
      >
        Generating QR…
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`QR Code Passport for ${value}`}
      width={size}
      height={size}
      style={{
        borderRadius: 12,
        border: '1px solid var(--border)',
        background: '#fff',
        padding: 6,
      }}
    />
  );
}
