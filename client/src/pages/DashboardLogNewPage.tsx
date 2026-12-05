import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';
import { useSpots } from '../hooks/useSpots';
import { createLog } from '../services/communityApi';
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

  const {
    register,
    handleSubmit,
    setValue,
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

  const onSubmit = async (values: NewLogFormValues) => {
    const trimmedPhoto = values.photoUrl.trim();
    if (trimmedPhoto && !trimmedPhoto.startsWith('https://')) {
      toast.error('인증 사진 URL은 https:// 로 시작해야 합니다.');
      return;
    }

    try {
      const matched = spots.find((s) => s.name === values.spotName.trim());
      await createLog({
        spotName: values.spotName.trim(),
        spotId: matched?.id ?? null,
        routeName: values.routeName.trim(),
        grade: values.grade.trim(),
        climbedAt: values.climbedAt,
        memo: values.memo.trim(),
        photoUrl: trimmedPhoto || null,
        isCompleted: values.isCompleted,
      });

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
