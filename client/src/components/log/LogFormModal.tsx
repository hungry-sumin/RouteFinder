import { useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useSpots } from '../../hooks/useSpots';
import type { ClimbingLog } from '../../types';

export interface LogFormValues {
  spotName: string;
  routeName: string;
  grade: string;
  climbedAt: string;
  memo: string;
  photoUrl: string;
  isCompleted: boolean;
}

interface LogFormModalProps {
  open: boolean;
  editingLog: ClimbingLog | null;
  defaultSpotName?: string;
  onClose: () => void;
  onSave: (values: LogFormValues, editingId?: string) => Promise<void>;
}

export function LogFormModal({
  open,
  editingLog,
  defaultSpotName = '',
  onClose,
  onSave,
}: LogFormModalProps) {
  const { spots } = useSpots();

  const {
    register,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<LogFormValues>({
    defaultValues: {
      spotName: defaultSpotName,
      routeName: '',
      grade: '',
      climbedAt: new Date().toISOString().slice(0, 10),
      memo: '',
      photoUrl: '',
      isCompleted: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (editingLog) {
      reset({
        spotName: editingLog.spotName,
        routeName: editingLog.routeName,
        grade: editingLog.grade,
        climbedAt: editingLog.climbedAt,
        memo: editingLog.memo,
        photoUrl: editingLog.photoUrl ?? '',
        isCompleted: editingLog.isCompleted,
      });
    } else {
      reset({
        spotName: defaultSpotName,
        routeName: '',
        grade: '',
        climbedAt: new Date().toISOString().slice(0, 10),
        memo: '',
        photoUrl: '',
        isCompleted: true,
      });
    }
  }, [open, editingLog, defaultSpotName, reset]);

  if (!open) return null;

  const submitForm = async (values: LogFormValues) => {
    await onSave(values, editingLog?.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="rf-panel w-full max-w-lg">
        <div className="rf-panel-header flex items-center justify-between px-5 py-3">
          <span className="text-sm font-bold">
            {editingLog ? '등반 기록 수정' : '새 등반 기록 추가'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-white/10"
            aria-label="닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e: FormEvent) => void handleSubmit(submitForm)(e)}
          className="space-y-3.5 p-5"
        >
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              방문 암장
            </label>
            <input
              list="log-spot-options"
              {...register('spotName', { required: true })}
              placeholder="예: 더클라임연남"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
              required
            />
            <datalist id="log-spot-options">
              {spots.map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--rf-text)]">
                루트 / 문제명
              </label>
              <input
                {...register('routeName', { required: true })}
                placeholder="예: 파랑 3번 / 취나드B"
                className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--rf-text)]">
                완등 난이도
              </label>
              <input
                {...register('grade', { required: true })}
                placeholder="예: V4 / 5.10b"
                className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                placeholder="https://example.com/climb.jpg"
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
              placeholder="핵심 무브, 컨디션, 파트너 기록"
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--rf-text)]">
            <input
              type="checkbox"
              {...register('isCompleted')}
              className="h-4 w-4 rounded border-[var(--rf-border-subtle)]"
            />
            <span>완등 완료</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--rf-border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--rf-text)]"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--rf-text-on-dark)] disabled:opacity-50"
              style={{ backgroundColor: 'var(--rf-secondary)' }}
            >
              {isSubmitting ? '저장 중...' : editingLog ? '수정 저장' : '기록 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
