import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { useSpots } from '../../hooks/useSpots';
import { getLogLocalPhoto } from '../../services/userProfileService';
import type { ClimbingLog } from '../../types';

export interface LogFormValues {
  spotName: string;
  routeName: string;
  grade: string;
  climbedAt: string;
  memo: string;
  photoUrl: string;
  localImageDataUrl: string;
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
  const [localImageDataUrl, setLocalImageDataUrl] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm<LogFormValues>({
    defaultValues: {
      spotName: defaultSpotName,
      routeName: '',
      grade: '',
      climbedAt: new Date().toISOString().slice(0, 10),
      memo: '',
      photoUrl: '',
      localImageDataUrl: '',
      isCompleted: true,
    },
  });

  const watchedPhotoUrl = watch('photoUrl');

  useEffect(() => {
    if (!open) return;
    if (editingLog) {
      const storedLocal = getLogLocalPhoto(editingLog.id) ?? '';
      setLocalImageDataUrl(storedLocal);
      reset({
        spotName: editingLog.spotName,
        routeName: editingLog.routeName,
        grade: editingLog.grade,
        climbedAt: editingLog.climbedAt,
        memo: editingLog.memo,
        photoUrl: editingLog.photoUrl ?? '',
        localImageDataUrl: storedLocal,
        isCompleted: editingLog.isCompleted,
      });
    } else {
      setLocalImageDataUrl('');
      reset({
        spotName: defaultSpotName,
        routeName: '',
        grade: '',
        climbedAt: new Date().toISOString().slice(0, 10),
        memo: '',
        photoUrl: '',
        localImageDataUrl: '',
        isCompleted: true,
      });
    }
  }, [open, editingLog, defaultSpotName, reset]);

  if (!open) return null;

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
        setValue('localImageDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setLocalImageDataUrl('');
    setValue('localImageDataUrl', '');
    setValue('photoUrl', '');
  };

  const previewImageSrc =
    localImageDataUrl ||
    (watchedPhotoUrl.trim().startsWith('https://')
      ? watchedPhotoUrl.trim()
      : '');

  const submitForm = async (values: LogFormValues) => {
    await onSave(
      {
        ...values,
        localImageDataUrl,
      },
      editingLog?.id,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <div className="rf-panel max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto">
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

          {/* Optional Image Attachment */}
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
                    onClick={handleRemoveImage}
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
                  className="max-h-40 w-full object-cover"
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
