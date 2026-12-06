import { useEffect, useState, type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ImagePlus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import { useSpots } from '../hooks/useSpots';
import { createLog } from '../services/communityApi';
import { saveLogLocalPhoto } from '../services/userProfileService';
import { extractErrorMessage } from '../utils/errorMessage';

interface NewLogFormValues {
  spotName: string;
  routeName: string;
  grade: string;
  climbedAt: string;
  memo: string;
  photoUrl: string;
  isCompleted: boolean;
}

export function DashboardLogNewPage() {
  const { user } = useAuth();
  const { spots } = useSpots();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [localImageDataUrl, setLocalImageDataUrl] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { isSubmitting },
  } = useForm<NewLogFormValues>({
    defaultValues: {
      spotName: searchParams.get('spotName') ?? '',
      routeName: '',
      grade: '',
      climbedAt: new Date().toISOString().slice(0, 10),
      memo: '',
      photoUrl: '',
      isCompleted: true,
    },
  });

  useEffect(() => {
    const spotIdParam = searchParams.get('spotId');
    if (!spotIdParam || spots.length === 0) return;
    const found = spots.find((s) => s.id === spotIdParam);
    if (found) {
      setValue('spotName', found.name);
    }
  }, [searchParams, spots, setValue]);

  const watchedPhotoUrl = watch('photoUrl');
  const previewImageSrc =
    localImageDataUrl ||
    (watchedPhotoUrl.trim().startsWith('https://')
      ? watchedPhotoUrl.trim()
      : '');

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('이미지 파일만 첨부할 수 있습니다.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('이미지는 2MB 이하만 첨부할 수 있습니다.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLocalImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: NewLogFormValues) => {
    const trimmedPhoto = values.photoUrl.trim();
    if (trimmedPhoto && !trimmedPhoto.startsWith('https://')) {
      toast.error('인증 사진 URL은 https:// 로 시작해야 합니다.');
      return;
    }

    try {
      const matched = spots.find((s) => s.name === values.spotName.trim());
      const created = await createLog({
        spotName: values.spotName.trim(),
        spotId: matched?.id ?? null,
        routeName: values.routeName.trim(),
        grade: values.grade.trim(),
        climbedAt: values.climbedAt,
        memo: values.memo.trim(),
        photoUrl: trimmedPhoto || null,
        isCompleted: values.isCompleted,
      });

      if (localImageDataUrl) {
        saveLogLocalPhoto(created.id, localImageDataUrl);
      }

      await queryClient.invalidateQueries({ queryKey: ['my-logs', user?.id] });
      toast.success('등반 기록이 추가되었습니다.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div className="border-b border-[var(--rf-border-subtle)] pb-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>내 등반으로 돌아가기</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="rf-card space-y-4 p-6">
        <h1 className="text-lg font-bold text-[var(--rf-text)]">
          등반 기록 작성
        </h1>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            방문 암장
          </label>
          <input
            list="new-log-spots"
            {...register('spotName', { required: true })}
            placeholder="예: 북한산인수봉"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            required
          />
          <datalist id="new-log-spots">
            {spots.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              루트 / 문제명
            </label>
            <input
              {...register('routeName', { required: true })}
              placeholder="예: 취나드B"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              난이도
            </label>
            <input
              {...register('grade', { required: true })}
              placeholder="예: 5.10b / V4"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              등반 날짜
            </label>
            <input
              type="date"
              {...register('climbedAt', { required: true })}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              인증 사진 URL (https:// 선택)
            </label>
            <input
              type="url"
              {...register('photoUrl')}
              placeholder="https://example.com/photo.jpg"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--rf-text)]">
              이미지 첨부 (선택사항)
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--rf-border)] bg-[var(--rf-accent)] px-3 py-1 text-[11px] font-bold text-[#1d201d] hover:opacity-90">
                <ImagePlus className="h-3.5 w-3.5" />
                <span>사진 선택</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
              {previewImageSrc && (
                <button
                  type="button"
                  onClick={() => {
                    setLocalImageDataUrl('');
                    setValue('photoUrl', '');
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>삭제</span>
                </button>
              )}
            </div>
          </div>

          {previewImageSrc ? (
            <div className="overflow-hidden rounded-lg border border-[var(--rf-border-subtle)] bg-white">
              <img
                src={previewImageSrc}
                alt="첨부 미리보기"
                className="max-h-44 w-full object-cover"
              />
            </div>
          ) : (
            <p className="text-[11px] text-[var(--rf-text-muted)]">
              사진을 첨부하지 않아도 등반 기록을 저장할 수 있습니다.
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            메모
          </label>
          <textarea
            rows={3}
            {...register('memo')}
            placeholder="등반 소감이나 무브 팁을 적어보세요"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-[var(--rf-text)]">
          <input type="checkbox" {...register('isCompleted')} className="h-4 w-4" />
          <span>완등 완료</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-xl py-2.5 text-sm font-semibold text-[var(--rf-text-on-dark)] disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {isSubmitting ? '저장 중...' : '등반 기록 저장하기'}
        </button>
      </form>
    </div>
  );
}
