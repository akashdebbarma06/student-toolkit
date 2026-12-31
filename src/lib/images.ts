// Read dimensions before allocating a full bitmap, including highly compressed inputs.
async function checkDimensions(file: File) {
  const bytes = new DataView(await file.slice(0, 1024 * 1024).arrayBuffer());
  let width = 0;
  let height = 0;
  if (bytes.byteLength >= 24 && bytes.getUint32(0) === 0x89504e47) {
    width = bytes.getUint32(16);
    height = bytes.getUint32(20);
  } else {
    let offset = 2;
    while (offset + 9 < bytes.byteLength && bytes.getUint8(offset) === 0xff) {
      const marker = bytes.getUint8(++offset);
      if (marker === 0xff) continue;
      if (marker === 0xda || marker === 0xd9) break;
      const length = bytes.getUint16(++offset);
      if (length < 2) break;
      if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
        height = bytes.getUint16(offset + 3);
        width = bytes.getUint16(offset + 5);
        break;
      }
      offset += length;
    }
  }
  if (!width || !height) throw new Error("Cannot read image dimensions. Try exporting a new JPG or PNG.");
  if (width * height > 24000000 || Math.max(width, height) > 8192) {
    throw new Error("Choose an image up to 24 megapixels and 8192 pixels on either side.");
  }
}

export async function withImage<T>(file: File, use: (bitmap: ImageBitmap) => T | Promise<T>) {
  await checkDimensions(file);
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("Could not decode this image. Try a smaller JPG or PNG.");
  });
  try {
    return await use(image);
  } finally {
    image.close();
  }
}

export function surface(width: number, height: number, background?: string) {
  if (![width, height].every((v) => Number.isInteger(v) && v >= 1 && v <= 8192) ||
    width * height > 24000000) {
    throw new Error("Use whole dimensions from 1 to 8192 pixels, up to 24 megapixels total.");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot create an image here. Try a smaller size.");
  ctx.imageSmoothingQuality = "high";
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  return ctx;
}

export function crop(ctx: CanvasRenderingContext2D, image: ImageBitmap,
  x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = width / scale;
  const h = height / scale;
  ctx.drawImage(image, (image.width - w) / 2, (image.height - h) / 2, w, h, x, y, width, height);
}

export function encode(ctx: CanvasRenderingContext2D, type = "image/png", quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    ctx.canvas.toBlob((blob) => {
      ctx.canvas.width = ctx.canvas.height = 0;
      if (blob && blob.type === type) resolve(blob);
      else reject(new Error("Image export failed. Try a smaller size."));
    }, type, quality);
  });
}
