import { MapPin } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import {
  DEFAULT_SEOUL_CENTER,
  resolveSafeCoordinates,
} from '../../hooks/useKakaoMap';
import { createSpotSubmission } from '../../services/submissionApi';
import { REGION_OPTIONS, TERRAIN_LABELS, type TerrainType } from '../../types';
import { extractErrorMessage } from '../../utils/errorMessage';
import { KakaoMapView } from '../map/KakaoMapView';

interface SubmitSpotFormValues {
  name: string;
  region: string;
  address: string;
  latitude: number;
  longitude: number;
  terrainType: TerrainType;
  gradeMin: string;
  gradeMax: string;
  difficultyTagsText: string;
  description: string;
  parkingInfo: string;
  officialUrl: string;
}

export function SpotSubmissionForm({
  onSuccess,
}: {
  onSuccess: () => void;
}) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { isSubmitting },
  } = useForm<SubmitSpotFormValues>({
    defaultValues: {
      region: '서울/경기',
      terrainType: 'natural',
      latitude: 37.5665,
      longitude: 126.978,
      officialUrl: '',
    },
  });

  const latitude = watch('latitude');
  const longitude = watch('longitude');

  const handleMapClick = (coords: { latitude: number; longitude: number }) => {
    setValue('latitude', coords.latitude, { shouldDirty: true });
    setValue('longitude', coords.longitude, { shouldDirty: true });
  };

  const onSubmit = async (values: SubmitSpotFormValues) => {
    const trimmedUrl = values.officialUrl.trim();
    if (trimmedUrl) {
      let parsed: URL | null = null;
      try {
        parsed = new URL(trimmedUrl);
      } catch {
        toast.error('공식 URL 형식이 올바르지 않습니다.');
        return;
      }
      if (parsed.protocol !== 'https:') {
        toast.error('공식 URL은 https:// 로 시작해야 합니다.');
        return;
      }
    }

    try {
      const difficultyTags = values.difficultyTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const descriptionWithUrl = trimmedUrl
        ? `${values.description.trim()}\n공식 URL: ${trimmedUrl}`.trim()
        : values.description.trim();

      await createSpotSubmission({
        name: values.name,
        region: values.region,
        address: values.address,
        latitude: Number(values.latitude),
        longitude: Number(values.longitude),
        terrainType: values.terrainType,
        gradeMin: values.gradeMin,
        gradeMax: values.gradeMax,
        difficultyTags,
        description: descriptionWithUrl,
        parkingInfo: values.parkingInfo,
      });

      toast.success(
        '신규 암장 제보가 접수되었습니다. 관리자 검수 후 반영됩니다.',
      );
      reset();
      onSuccess();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-[var(--rf-text)]">
          신규 암장 제보
        </h2>
        <span className="text-xs text-[var(--rf-text-muted)]">
          지도를 클릭하면 위도·경도가 자동 입력됩니다
        </span>
      </div>

      <KakaoMapView
        spots={[]}
        selectedSpot={null}
        onMapClick={handleMapClick}
        pickedLocation={resolveSafeCoordinates(
          latitude,
          longitude,
          DEFAULT_SEOUL_CENTER,
        )}
        initialCenter={DEFAULT_SEOUL_CENTER}
        initialLevel={8}
        heightClassName="h-[240px] min-h-[240px]"
      />

      <form onSubmit={handleSubmit(onSubmit)} className="rf-card space-y-4 p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              암장 이름
            </label>
            <input
              {...register('name', { required: true })}
              placeholder="예: 도봉산선인봉"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              지역
            </label>
            <select
              {...register('region', { required: true })}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            >
              {REGION_OPTIONS.filter((r) => r !== '전체').map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            주소
          </label>
          <input
            {...register('address', { required: true })}
            placeholder="예: 서울특별시 도봉구 도봉동 산31-1"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-[var(--rf-text)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--rf-secondary)]" />
              <span>위도</span>
            </label>
            <input
              type="number"
              step="any"
              {...register('latitude', { valueAsNumber: true, required: true })}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-semibold text-[var(--rf-text)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--rf-secondary)]" />
              <span>경도</span>
            </label>
            <input
              type="number"
              step="any"
              {...register('longitude', { valueAsNumber: true, required: true })}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              지형
            </label>
            <select
              {...register('terrainType')}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            >
              {Object.entries(TERRAIN_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              최소 난이도
            </label>
            <input
              {...register('gradeMin', { required: true })}
              placeholder="예: 5.8"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              최대 난이도
            </label>
            <input
              {...register('gradeMax', { required: true })}
              placeholder="예: 5.12a"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              특징 태그 (쉼표 구분)
            </label>
            <input
              {...register('difficultyTagsText')}
              placeholder="예: 슬랩, 크랙, 화강암"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              공식 URL (https:// 선택)
            </label>
            <input
              type="url"
              {...register('officialUrl')}
              placeholder="https://example.com"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            상세 설명
          </label>
          <textarea
            rows={3}
            {...register('description')}
            placeholder="접근 방법, 암질, 주요 루트 소개"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            주차 안내
          </label>
          <input
            {...register('parkingInfo')}
            placeholder="인근 공영주차장 안내"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl py-2.5 text-sm font-semibold text-[var(--rf-text-on-dark)] transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {isSubmitting ? '제출 중...' : '신규 암장 제보 제출하기'}
        </button>
      </form>
    </div>
  );
}
