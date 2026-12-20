// @ts-ignore
import streamSaver from 'streamsaver';
import i18n from "../i18n";

const DAY = 86400000; // milliseconds in a day

// Self-host StreamSaver's man-in-the-middle page and service worker
streamSaver.mitm = `${window.location.origin}/streamsaver/mitm.html`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Returns true if the value is a canonical UUID (all backend ids and tokens are UUIDs).
export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

// Encodes a value for safe interpolation as a single URL path segment.
export function pathSegment(value: string | number): string {
  return encodeURIComponent(String(value));
}

// Dynamically import libsodium-wrappers
let sodiumPromise: Promise<typeof import("libsodium-wrappers-sumo")> | null = null;
export async function getSodium() {
  if (!sodiumPromise) {
    sodiumPromise = import("libsodium-wrappers-sumo");
  }

  const { default: sodium } = await sodiumPromise;
  await sodium.ready;
  return sodium;
}

// Dynamically import @serenity-kit/opaque
let opaquePromise: Promise<typeof import("@serenity-kit/opaque")> | null = null;
export async function getOpaque() {
  if (!opaquePromise) {
    opaquePromise = import("@serenity-kit/opaque");
  }

  const opaque = await opaquePromise;
  await opaque.ready;

  return opaque;
}

// Generic download function
export async function genericDownloadFile({
  fileName,
  download,
  onProgress,
  onSuccess,
  onError,
}: {
  fileName: string;
  download: (
    onChunk: (chunk: Uint8Array, name: string) => Promise<void>,
    onProgress: (percent: number) => void
  ) => Promise<void>;
  onProgress: (percent: number) => void;
  onSuccess?: () => void;
  onError?: () => void;
}) {
  try {
    const supportsStreaming =
      typeof streamSaver !== "undefined" &&
      "serviceWorker" in navigator &&
      window.WritableStream;

    if (supportsStreaming) {
      console.log("Using StreamSaver for streaming download");

      const fileStream = streamSaver.createWriteStream(fileName);
      const writer = fileStream.getWriter();

      try {
        await download(
          async (chunk) => {
            await writer.write(chunk);
          },
          onProgress
        );
      } catch (e) {
        await writer.abort(e);
        throw e;
      }

      await writer.close();
    } else {
      console.log("Using fallback blob download");

      const chunks: Uint8Array[] = [];

      await download(
        async (chunk) => {
          chunks.push(new Uint8Array(chunk));
        },
        onProgress
      );

      const blob = new Blob(chunks as BlobPart[], {
        type: "application/octet-stream",
      });

      const url = URL.createObjectURL(blob);

      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } finally {
        URL.revokeObjectURL(url);
      }
    }

    onSuccess?.();
  } catch (e) {
    onError?.();
    throw e;
  }
}

export const formatSpeed = (bytesPerSecond: number) => {
  if (bytesPerSecond < 1000) return `${bytesPerSecond.toFixed(0)} B/s`;
  if (bytesPerSecond < 1000 * 1000) return `${(bytesPerSecond / 1000).toFixed(1)} kB/s`;
  if (bytesPerSecond < 1000 * 1000 * 1000) return `${(bytesPerSecond / (1000 * 1000)).toFixed(1)} MB/s`;
  return `${(bytesPerSecond / (1000 * 1000 * 1000)).toFixed(2)} GB/s`;
};

export const formatSize = (bytes: any) => {

  // Round to 1 decimal place, but remove trailing .0 if present
  const formatNumber = (n: number) => {
    const rounded = n.toFixed(1);
    return rounded.endsWith(".0") ? rounded.slice(0, -2) : rounded;
  };

  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${formatNumber(bytes / 1024)} KiB`;
  if (bytes < 1024 * 1024 * 1024) return `${formatNumber(bytes / (1024 * 1024))} MiB`;
  if (bytes < 1024 * 1024 * 1024 * 1024) return `${formatNumber(bytes / (1024 * 1024 * 1024))} GiB`;

  return `${formatNumber(bytes / (1024 * 1024 * 1024 * 1024))} TiB`;
};

export function getExpiration(msg: any) {
  const created = new Date(msg.creation_time);
  const expire = new Date(created.getTime() + msg.lifetime * DAY);
  const now = new Date();

  // calendar normalized dates
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expDay = new Date(expire.getFullYear(), expire.getMonth(), expire.getDate());

  const dayDiff = Math.round((expDay.getTime() - today.getTime()) / DAY);

  return {
    created,
    expire,
    now,
    dayDiff,
    expired: now >= expire
  };
}

export function formatCreated(date: string) {
  const d = new Date(date);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export function expireColor(msg: any) {
  const { dayDiff, expired } = getExpiration(msg);

  if (expired) return "error.main";
  if (dayDiff < 1) return "warning.main";
  return "text.secondary";
}

export function relativeExpire(msg: any, short = false) {
  const { expire, dayDiff, expired } = getExpiration(msg);
  const translate = i18n.t.bind(i18n);
  const locale = i18n.language || undefined;

  if (expired) return translate("transfer:expired");

  const time = expire.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  if (dayDiff === 0)
    return translate(short ? "transfer:expiresTodayShort" : "transfer:expiresToday", { time });

  if (dayDiff === 1)
    return translate(short ? "transfer:expiresTomorrowShort" : "transfer:expiresTomorrow", { time });

  const date = expire.toLocaleDateString(locale);
  return translate(short ? "transfer:expiresDateShort" : "transfer:expiresDate", { date, time });
}

export function parseTransferLink(fullLink: string): { transferId: string; password: string } {
  try {
    const url = new URL(fullLink);
    const transferId = url.pathname.split("/").filter(Boolean).pop() ?? "";
    const password = url.hash.substring(1);
    return { transferId, password };
  } catch {
    return { transferId: "", password: "" };
  }
}

// A transfer setting (max downloads, lifetime) must be filled in and between 1 and its max (when there is one).
export function isSettingOutOfRange(value: number | "", max?: number) {
    return value === "" || value < 1 || (!!max && value > max);
}
