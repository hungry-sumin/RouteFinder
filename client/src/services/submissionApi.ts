import type {
  ApiSuccessResponse,
  ClimbingSpot,
  SpotSubmission,
  SubmissionStatus,
} from '../types';
import { authApi } from './http';
import type { CreateSpotPayload } from './spotApi';

export async function createSpotSubmission(
  payload: CreateSpotPayload,
): Promise<SpotSubmission> {
  const { data } = await authApi.post<ApiSuccessResponse<SpotSubmission>>(
    '/api/spot-submissions',
    payload,
  );
  return data.data;
}

export async function fetchSpotSubmissions(
  status?: SubmissionStatus,
): Promise<SpotSubmission[]> {
  const { data } = await authApi.get<ApiSuccessResponse<SpotSubmission[]>>(
    '/api/spot-submissions',
    { params: status ? { status } : undefined },
  );
  return data.data;
}

export async function approveSpotSubmission(
  id: string,
): Promise<ClimbingSpot> {
  const { data } = await authApi.post<ApiSuccessResponse<ClimbingSpot>>(
    `/api/spot-submissions/${id}/approve`,
  );
  return data.data;
}

export async function rejectSpotSubmission(
  id: string,
  rejectionReason?: string,
): Promise<SpotSubmission> {
  const { data } = await authApi.put<ApiSuccessResponse<SpotSubmission>>(
    `/api/spot-submissions/${id}`,
    { status: 'rejected', rejectionReason },
  );
  return data.data;
}

export async function deleteSpotSubmission(id: string): Promise<void> {
  await authApi.delete(`/api/spot-submissions/${id}`);
}
