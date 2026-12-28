import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { formatIDR } from '../utils/storeLogic';

interface QrisSvgProps {
  qrString?: string;
  qrImageUrl?: string;
  orderCode: string;
  amount: number;
  merchantLabel: string;
  modeLabel: string;
}

export function QrisSvg({
  qrString,
  qrImageUrl,
  orderCode,
  amount,
  merchantLabel,
  modeLabel,
}: QrisSvgProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (qrString && !qrImageUrl) {
      QRCode.toDataURL(qrString, {
        width: 480,
        margin: 2,
        color: {
          dark: '#1c1917',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'M',
      })
        .then((url) => {
          if (active) setDataUrl(url);
        })
        .catch(() => {
          if (active) setDataUrl('');
        });
    } else {
      setDataUrl('');
    }
    return () => {
      active = false;
    };
  }, [qrString, qrImageUrl]);

  const resolvedSrc = qrImageUrl || dataUrl;

  const handleDownloadQr = () => {
    if (!resolvedSrc) return;
    const link = document.createElement('a');
    link.href = resolvedSrc;
    link.download = `QRIS-${orderCode}-febyandev.png`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  return (
    <div
      className="bg-[#fffdf8] border-2 border-[#1c1917] shadow-[4px_4px_0px_#1c1917] p-4 space-y-3"
      data-testid="qris-card"
    >
      <div className="flex items-center justify-between border-b-2 border-[#1c1917] pb-2.5 gap-2">
        <div>
          <p className="font-mono text-xs font-extrabold tracking-wider text-[#c84312]">
            {modeLabel}
          </p>
          <p className="font-display text-base font-extrabold text-[#1c1917]">
            {merchantLabel}
          </p>
          <p className="font-mono text-[11px] text-[#57534e]">
            Kode Pesanan: {orderCode}
          </p>
        </div>
        {resolvedSrc && (
          <button
            type="button"
            onClick={handleDownloadQr}
            className="retro-btn-secondary px-2.5 py-1.5 text-xs font-bold flex items-center gap-1 shrink-0"
            aria-label="Simpan gambar kode QRIS"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Simpan QR</span>
          </button>
        )}
      </div>

      {resolvedSrc && (
        <div className="bg-white border-2 border-[#1c1917] p-3 flex items-center justify-center">
          <img
            src={resolvedSrc}
            alt={`Kode QRIS untuk pesanan ${orderCode} senilai ${formatIDR(amount)}`}
            className="w-52 h-52 sm:w-56 sm:h-56 object-contain"
          />
        </div>
      )}

      <div className="flex items-center justify-between bg-[#f4efe4] border border-[#1c1917] px-3 py-2">
        <span className="text-xs font-semibold text-[#57534e]">
          Total Bayar QRIS
        </span>
        <span className="font-mono text-lg font-extrabold text-[#c84312] tabular-nums">
          {formatIDR(amount)}
        </span>
      </div>
    </div>
  );
}
