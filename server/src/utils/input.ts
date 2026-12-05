import { HttpError } from './httpError.js';

export function isPlainObject(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function requireObject(
  body: unknown,
  message = '요청 본문은 JSON 객체여야 합니다.',
): Record<string, unknown> {
  if (!isPlainObject(body)) {
    throw new HttpError(400, message);
  }
  return body;
}

export function readRequiredString(
  value: unknown,
  field: string,
  minLength = 1,
  maxLength = 200,
): string {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field}은(는) 문자열이어야 합니다.`);
  }
  const trimmed = value.trim();
  if (trimmed.length < minLength || trimmed.length > maxLength) {
    throw new HttpError(
      400,
      `${field}은(는) ${minLength}자 이상 ${maxLength}자 이하여야 합니다.`,
    );
  }
  return trimmed;
}

export function readOptionalString(
  value: unknown,
  field: string,
  maxLength = 1000,
): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field}은(는) 문자열이어야 합니다.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new HttpError(
      400,
      `${field}은(는) ${maxLength}자 이하여야 합니다.`,
    );
  }
  return trimmed;
}

export function readOptionalNullableHttpsUrl(
  value: unknown,
  field: string,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field}은(는) 문자열이어야 합니다.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > 500) {
    throw new HttpError(400, `${field} URL은 500자를 초과할 수 없습니다.`);
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new HttpError(400, `${field}은(는) 올바른 URL 형식이어야 합니다.`);
  }
  if (parsed.protocol !== 'https:') {
    throw new HttpError(
      400,
      `${field} URL은 https:// 프로토콜만 허용됩니다.`,
    );
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname === '0.0.0.0' ||
    hostname === '[::1]' ||
    hostname.startsWith('127.') ||
    hostname.startsWith('10.') ||
    hostname.startsWith('192.168.') ||
    hostname.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname)
  ) {
    throw new HttpError(400, `${field} URL에 내부망 주소는 사용할 수 없습니다.`);
  }
  return parsed.toString();
}

export function readRequiredNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new HttpError(400, `${field}은(는) 유효한 숫자여야 합니다.`);
  }
  if (value < min || value > max) {
    throw new HttpError(
      400,
      `${field}은(는) ${min} 이상 ${max} 이하여야 합니다.`,
    );
  }
  return value;
}

export function readOptionalNumber(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined) return undefined;
  return readRequiredNumber(value, field, min, max);
}

export function readEnumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  field: string,
): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) {
    throw new HttpError(
      400,
      `${field} 값이 올바르지 않습니다. (허용값: ${allowed.join(', ')})`,
    );
  }
  return value as T;
}

export function readOptionalStringArray(
  value: unknown,
  field: string,
  maxItems = 20,
  maxItemLength = 40,
): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new HttpError(400, `${field}은(는) 배열이어야 합니다.`);
  }
  if (value.length > maxItems) {
    throw new HttpError(
      400,
      `${field}은(는) 최대 ${maxItems}개까지 입력할 수 있습니다.`,
    );
  }
  return value.map((item) => {
    if (typeof item !== 'string') {
      throw new HttpError(400, `${field} 항목은 문자열이어야 합니다.`);
    }
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > maxItemLength) {
      throw new HttpError(
        400,
        `${field} 항목은 1자 이상 ${maxItemLength}자 이하여야 합니다.`,
      );
    }
    return trimmed;
  });
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readUuid(value: unknown, field = 'id'): string {
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new HttpError(400, `올바르지 않은 ${field} 형식입니다.`);
  }
  return value;
}
