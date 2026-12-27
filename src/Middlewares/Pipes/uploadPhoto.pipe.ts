import {
  ArgumentMetadata,
  BadRequestException,
  PayloadTooLargeException,
  PipeTransform,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

function isAllowedImage(file: Express.Multer.File): boolean {
  if (!file?.buffer || !file.mimetype || !ALLOWED.has(file.mimetype))
    return false;
  const b = file.buffer;
  const isPng =
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a &&
    b[6] === 0x1a &&
    b[7] === 0x0a;
  const isJpeg =
    b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isGif =
    b.length >= 6 &&
    (b.toString('ascii', 0, 6) === 'GIF87a' ||
      b.toString('ascii', 0, 6) === 'GIF89a');
  const isWebp =
    b.length >= 12 &&
    b.toString('ascii', 0, 4) === 'RIFF' &&
    b.toString('ascii', 8, 12) === 'WEBP';

  const byContent: Record<string, boolean> = {
    'image/png': isPng,
    'image/jpeg': isJpeg,
    'image/gif': isGif,
    'image/webp': isWebp,
  };
  return byContent[file.mimetype] === true;
}

function validateImage(file: Express.Multer.File): void {
  if (file.size > MAX_FILE_SIZE) {
    throw new PayloadTooLargeException('File is too large');
  }
  if (!isAllowedImage(file)) {
    throw new UnsupportedMediaTypeException('Unsupported image format');
  }
}

export const uploadPhotoPipe: PipeTransform = {
  transform(file: Express.Multer.File, _metadata: ArgumentMetadata) {
    if (!file) throw new BadRequestException('Image file is required');
    validateImage(file);
    return file;
  },
};

export const uploadPhotoPipeOptional: PipeTransform = {
  transform(file: Express.Multer.File | undefined, _metadata: ArgumentMetadata) {
    if (!file) return file;
    validateImage(file);
    return file;
  },
};
