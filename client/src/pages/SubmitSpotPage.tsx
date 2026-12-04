import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { createSpotSubmission } from '../services/submissionApi';
import { REGION_OPTIONS, TERRAIN_LABELS, type TerrainType } from '../types';
import { extractErrorMessage } from '../utils/errorMessage';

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
}

export function SubmitSpotPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<SubmitSpotFormValues>({
    defaultValues: {
      region: '서울/경기',
      terrainType: 'natural',
      latitude: 37.5665,
      longitude: 126.978,
    },
  });

  const onSubmit = async (values: SubmitSpotFormValues) => {
    try {
      const difficultyTags = values.difficultyTagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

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
        description: values.description,
        parkingInfo: values.parkingInfo,
      });

      toast.success('신규 등반지 제보가 접수되었습니다. 관리자 검수 후 반영됩니다.');
      reset();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">신규 등반지 제보</h1>
        <p className="mt-1 text-sm text-slate-500">
          제보된 정보는 관리자 검수 승인 트랜잭션을 거쳐 공식 등반지 지도에 등록됩니다.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              등반지명
            </label>
            <input
              {...register('name', { required: true })}
              placeholder="예: 도봉산선인봉"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              지역
            </label>
            <select
              {...register('region', { required: true })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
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
          <label className="block text-xs font-medium text-slate-700">
            주소
          </label>
          <input
            {...register('address', { required: true })}
            placeholder="예: 서울특별시 도봉구 도봉동 산31-1"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              지형
            </label>
            <select
              {...register('terrainType')}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {Object.entries(TERRAIN_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              최소 난이도
            </label>
            <input
              {...register('gradeMin', { required: true })}
              placeholder="예: 5.8"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              최대 난이도
            </label>
            <input
              {...register('gradeMax', { required: true })}
              placeholder="예: 5.12a"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              위도
            </label>
            <input
              type="number"
              step="any"
              {...register('latitude', { valueAsNumber: true, required: true })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              경도
            </label>
            <input
              type="number"
              step="any"
              {...register('longitude', { valueAsNumber: true, required: true })}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            태그 (쉼표 구분)
          </label>
          <input
            {...register('difficultyTagsText')}
            placeholder="예: 5.10a, 멀티피치, 화강암"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            설명
          </label>
          <textarea
            rows={3}
            {...register('description')}
            placeholder="접근 방법, 암질, 주요 루트 소개"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            주차 정보
          </label>
          <input
            {...register('parkingInfo')}
            placeholder="인근 공영주차장 안내"
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {isSubmitting ? '제출 중...' : '등반지 제보 제출하기'}
        </button>
      </form>
    </div>
  );
}
