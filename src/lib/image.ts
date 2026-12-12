// 기록 스크린샷을 올리기 전에 브라우저에서 손질한다.
// 긴 변 2560px 이하·10MB 이하면 원본 그대로(글씨가 흐려지지 않게), 넘으면 줄여서 JPEG로 저장

export const MAX_EDGE = 2560;
export const MAX_BYTES = 10 * 1024 * 1024; // Storage 버킷 제한과 같음
export const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif";

export type PreparedImage = { blob: Blob; type: string; ext: string };

const EXT_OF: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heic" };

function guessType(file: File) {
  if (file.type) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext === "heic" || ext === "heif" ? "image/heic" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
}

const isHeic = (t: string) => t === "image/heic" || t === "image/heif";

function toBlob(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const type = guessType(file);
  if (!EXT_OF[type]) throw new Error("사진 파일(JPG, PNG, WEBP, HEIC)만 올릴 수 있어요.");

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    // 브라우저가 읽지 못하는 형식(예: 크롬의 HEIC): 줄이지 못하니 10MB 이하일 때만 그대로 올린다
    if (file.size <= MAX_BYTES) return { blob: file, type, ext: EXT_OF[type] };
    throw new Error("사진이 너무 커요. 10MB 이하로 줄여서 올려 주세요.");
  }

  try {
    const longEdge = Math.max(bitmap.width, bitmap.height);
    // HEIC는 운영진 PC에서 열리지 않을 수 있어 읽을 수 있으면 JPEG로 바꾼다
    if (longEdge <= MAX_EDGE && file.size <= MAX_BYTES && !isHeic(type)) {
      return { blob: file, type, ext: EXT_OF[type] };
    }

    const scale = Math.min(1, MAX_EDGE / longEdge);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("사진을 처리하지 못했어요. 다른 사진으로 다시 시도해 주세요.");
    ctx.fillStyle = "#fff"; // 투명 PNG가 검게 나오지 않게
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const q of [0.85, 0.7]) {
      const blob = await toBlob(canvas, q);
      if (blob && blob.size <= MAX_BYTES) return { blob, type: "image/jpeg", ext: "jpg" };
    }
    throw new Error("사진이 너무 커요. 다른 사진으로 다시 시도해 주세요.");
  } finally {
    bitmap.close();
  }
}

// crypto.randomUUID는 HTTPS·localhost에서만 있다. 같은 와이파이의 http 주소로 폰에서 열면
// 없으므로, getRandomValues(어디서나 있음)로 v4 UUID를 만든다.
export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
