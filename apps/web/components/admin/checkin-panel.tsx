'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '@gieo/ui';
import { api, ApiError } from '@/lib/api';
import { AsyncSelectField, eventOption, type Option } from './async-select';
import { TextField } from './fields';
import { Button, Panel, toast } from './ui';

type CheckType = 'IN' | 'OUT';

/** The same QR seen again within this window is ignored, so one scan is one request. */
const REPEAT_WINDOW_MS = 4000;
/** Time between decode attempts; decoding every frame wastes battery on phones. */
const DECODE_INTERVAL_MS = 150;

/**
 * Check-in/out by scanning a registration QR with the device camera. The event and the
 * IN/OUT choice stay selected, so staff keep scanning; each result is a toast.
 */
export function CheckinPanel() {
  const [event, setEvent] = useState<Option | null>(null);
  const eventId = event?.value ?? '';
  const [type, setType] = useState<CheckType>('IN');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // The scan loop reads the current choice through refs so it never restarts on a change.
  const choice = useRef({ eventId, type });
  useEffect(() => {
    choice.current = { eventId, type };
  }, [eventId, type]);
  const busy = useRef(false);
  const lastScan = useRef({ token: '', at: 0 });

  // Scan results show just above the camera, where staff are looking; others use the toast.
  const [scanNotice, setScanNotice] = useState<ScanNoticeItem | null>(null);
  const noticeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(noticeTimer.current), []);
  function showScanNotice(message: string, tone: ScanNoticeItem['tone']) {
    window.clearTimeout(noticeTimer.current);
    setScanNotice({ id: Date.now(), message, tone });
    noticeTimer.current = window.setTimeout(
      () => setScanNotice(null),
      tone === 'error' ? 4000 : 2500,
    );
  }

  async function checkin(token: string, fromScan = false) {
    const report = fromScan ? showScanNotice : toast;
    const { eventId: id, type: kind } = choice.current;
    if (!id) {
      report('Chọn sự kiện trước.', 'error');
      return false;
    }
    try {
      const response = await api<{ type: CheckType; fullName: string }>(
        `/admin/events/${id}/checkin`,
        {
          method: 'POST',
          body: JSON.stringify({ token: token.trim(), type: kind }),
        },
      );
      report(
        `${response.type === 'OUT' ? 'Check-out' : 'Check-in'}: ${response.fullName}`,
        'success',
      );
      return true;
    } catch (error) {
      report(error instanceof ApiError ? error.message : 'Không xử lý được mã này.', 'error');
      return false;
    }
  }

  async function onDecoded(token: string) {
    const now = Date.now();
    if (busy.current) return;
    if (token === lastScan.current.token && now - lastScan.current.at < REPEAT_WINDOW_MS) return;
    lastScan.current = { token, at: now };
    busy.current = true;
    await checkin(token, true);
    busy.current = false;
  }

  return (
    <div className="grid max-w-2xl gap-4">
      <Panel className="grid gap-4 p-5">
        <AsyncSelectField
          label="Sự kiện"
          required
          value={event}
          onChange={(option) => {
            setEvent(option);
            if (!option) setScanning(false);
          }}
          endpoint="/admin/events"
          toOption={eventOption}
        />
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Loại">
          {(
            [
              ['IN', 'Check-in'],
              ['OUT', 'Check-out'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className="text-small border-line aria-pressed:border-brand-600 aria-pressed:bg-brand-600 bg-surface rounded-full border px-4 py-1.5 font-semibold transition-colors duration-300 aria-pressed:text-white"
            >
              {label}
            </button>
          ))}
        </div>
        {scanning ? (
          <div className="relative">
            <Scanner
              onDecoded={(token) => void onDecoded(token)}
              onError={(message) => {
                setCameraError(message);
                setScanning(false);
              }}
            />
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 flex justify-center px-2"
            >
              {scanNotice ? <ScanNotice key={scanNotice.id} item={scanNotice} /> : null}
            </div>
          </div>
        ) : null}
        {cameraError && !scanning ? (
          <p role="alert" className="text-small text-danger">
            {cameraError}
          </p>
        ) : null}
        <Button
          variant={scanning ? 'secondary' : 'primary'}
          className="w-fit"
          disabled={!eventId}
          onClick={() => {
            setCameraError('');
            setScanning((value) => !value);
          }}
        >
          {scanning ? (
            <CameraOff size={17} aria-hidden="true" />
          ) : (
            <Camera size={17} aria-hidden="true" />
          )}
          {scanning ? 'Tắt camera' : 'Quét mã QR'}
        </Button>
      </Panel>
      <ManualEntry disabled={!eventId} onSubmit={checkin} />
    </div>
  );
}

type ScanNoticeItem = { id: number; message: string; tone: 'success' | 'error' };

/** Result of the last scan, styled like the Admin toast. */
function ScanNotice({ item }: { item: ScanNoticeItem }) {
  return (
    <p
      className={cn(
        'text-small flex max-w-md animate-[admin-rise_400ms_var(--ease-gentle)] items-center gap-2 rounded-full px-4 py-2.5 font-medium shadow-[var(--shadow-lift)]',
        item.tone === 'error' ? 'bg-danger text-white' : 'bg-brand-950 text-white',
      )}
    >
      {item.tone === 'error' ? (
        <XCircle size={16} className="shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 size={16} className="text-brand-400 shrink-0" aria-hidden="true" />
      )}
      {item.message}
    </p>
  );
}

/** Camera preview that reports every QR it reads. Stops the camera when it unmounts. */
function Scanner({
  onDecoded,
  onError,
}: {
  onDecoded: (token: string) => void;
  onError: (message: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const handlers = useRef({ onDecoded, onError });
  useEffect(() => {
    handlers.current = { onDecoded, onError };
  }, [onDecoded, onError]);

  useEffect(() => {
    let stream: MediaStream | undefined;
    let frame = 0;
    let lastDecode = 0;
    let stopped = false;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });

    function tick(time: number) {
      if (stopped) return;
      frame = requestAnimationFrame(tick);
      const element = video.current;
      if (!element || !context || element.readyState < element.HAVE_ENOUGH_DATA) return;
      if (time - lastDecode < DECODE_INTERVAL_MS) return;
      lastDecode = time;
      const scale = Math.min(1, 640 / element.videoWidth);
      canvas.width = Math.round(element.videoWidth * scale);
      canvas.height = Math.round(element.videoHeight * scale);
      context.drawImage(element, 0, 0, canvas.width, canvas.height);
      const image = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' });
      if (code?.data) handlers.current.onDecoded(code.data);
    }

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        handlers.current.onError('Trình duyệt không hỗ trợ camera. Cần mở trang qua HTTPS.');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (stopped || !video.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        frame = requestAnimationFrame(tick);
      } catch (error) {
        if (stopped) return;
        const denied = error instanceof DOMException && error.name === 'NotAllowedError';
        handlers.current.onError(denied ? 'Chưa được cấp quyền camera.' : 'Không mở được camera.');
      }
    }

    void start();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="rounded-tile relative mx-auto aspect-square w-full max-w-sm overflow-hidden bg-black">
      <video ref={video} muted playsInline className="size-full object-cover" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[15%] rounded-xl border-2 border-white/80 shadow-[0_0_0_100vmax_rgb(0_0_0/0.35)]"
      />
    </div>
  );
}

/** Typed or pasted token, for when the camera cannot read the code. */
function ManualEntry({
  disabled,
  onSubmit,
}: {
  disabled: boolean;
  onSubmit: (token: string) => Promise<boolean>;
}) {
  const [token, setToken] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const ok = await onSubmit(token);
    setPending(false);
    if (ok) setToken('');
  }

  return (
    <Panel className="p-5">
      <form className="grid gap-4" onSubmit={submit}>
        <h2 className="text-small font-semibold">Nhập mã</h2>
        <TextField
          label="Mã QR"
          required
          value={token}
          onChange={setToken}
          placeholder="Dán mã khi không quét được"
        />
        <Button
          type="submit"
          variant="secondary"
          loading={pending}
          disabled={disabled}
          className="w-fit"
        >
          Xác nhận
        </Button>
      </form>
    </Panel>
  );
}
