import axios from 'axios';

export function extractErrorMessage(
  err: unknown,
  fallback = '요청을 처리하는 중 오류가 발생했습니다.',
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string; error?: { message?: string } }
      | undefined;
    if (data?.message) return data.message;
    if (data?.error?.message) return data.error.message;
    if (err.message) return err.message;
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
