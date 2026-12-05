import { useMemo, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import { createGroup } from '../../services/communityApi';
import { generateEntryCode, saveCrewMeta } from '../../utils/crewMetaStorage';
import { extractErrorMessage } from '../../utils/errorMessage';
import { SpotPickerModal } from './SpotPickerModal';

interface MessengerCreateViewProps {
  onBack: () => void;
  onCreated: (groupId: string) => void;
}

export function MessengerCreateView({
  onBack,
  onCreated,
}: MessengerCreateViewProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [month, setMonth] = useState(() =>
    String(new Date().getMonth() + 1).padStart(2, '0'),
  );
  const [day, setDay] = useState(() =>
    String(new Date().getDate()).padStart(2, '0'),
  );
  const [spotName, setSpotName] = useState('');
  const [spotId, setSpotId] = useState<string | null>(null);
  const [meetingPlace, setMeetingPlace] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [maxMembers, setMaxMembers] = useState(4);
  const entryCode = useMemo(() => generateEntryCode(), []);
  const [pinCode, setPinCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pickerTarget, setPickerTarget] = useState<'spot' | 'meeting' | null>(
    null,
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info('로그인 후 등반 크루를 모집할 수 있습니다.');
      return;
    }

    const mm = Number(month);
    const dd = Number(day);
    if (!Number.isInteger(mm) || mm < 1 || mm > 12 || !Number.isInteger(dd) || dd < 1 || dd > 31) {
      toast.error('날짜의 월(1~12)과 일(1~31)을 올바르게 입력해 주세요.');
      return;
    }

    const trimmedSpot = spotName.trim();
    if (!trimmedSpot) {
      toast.error('등반지를 입력하거나 MAP 버튼으로 선택해 주세요.');
      return;
    }

    const trimmedPin = pinCode.trim();
    if (trimmedPin && !/^\d{6}$/.test(trimmedPin)) {
      toast.error('비밀번호는 6자리 숫자이거나 비워 두어야 합니다.');
      return;
    }

    const resolvedMeetingPlace = meetingPlace.trim() || trimmedSpot;
    const resolvedTime = meetingTime.trim() || '시간 협의';
    const dateLabel = `${String(mm).padStart(2, '0')}/${String(dd).padStart(2, '0')}`;

    setSubmitting(true);
    try {
      const created = await createGroup({
        title: `${dateLabel} ${trimmedSpot}`,
        description: `[모집해요] ${dateLabel} · ${resolvedTime} ${resolvedMeetingPlace} | 코드:${entryCode}`,
        spotId,
        difficultyLevel: '초급~중급',
        maxMembers,
      });

      saveCrewMeta({
        groupId: created.id,
        crewType: 'crew',
        dateLabel,
        spotName: trimmedSpot,
        meetingPlace: resolvedMeetingPlace,
        meetingTime: resolvedTime,
        entryCode,
        pinCode: trimmedPin || undefined,
        joinPolicy: 'free',
        description: `${resolvedTime} ${resolvedMeetingPlace} 집합`,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['groups'] }),
        queryClient.invalidateQueries({ queryKey: ['my-joined-groups', user.id] }),
      ]);

      toast.success(
        `크루가 생성되었습니다! 입장코드: ${entryCode} (자동 방장 설정 완료)`,
      );
      onCreated(created.id);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto p-4">
      <div className="relative flex items-center justify-center pb-2.5">
        <button
          type="button"
          onClick={onBack}
          className="absolute left-0 rounded-full p-1 text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
          aria-label="뒤로가기"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h2 className="text-base font-bold text-[var(--rf-text)]">
          등반 크루 모집하기
        </h2>
      </div>
      <div className="mb-4 h-[2px] w-full bg-[var(--rf-border)]" />

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col justify-between gap-4"
      >
        <div className="space-y-3 text-xs">
          {/* 1) 날짜 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">날짜</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="05"
                className="w-20 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1.5 text-center font-bold text-[var(--rf-text)] focus:outline-none"
              />
              <span className="text-base font-bold text-[var(--rf-text)]">
                /
              </span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={day}
                onChange={(e) => setDay(e.target.value)}
                placeholder="14"
                className="w-20 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1.5 text-center font-bold text-[var(--rf-text)] focus:outline-none"
              />
            </div>
          </div>

          {/* 2) 등반지 + MAP */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">등반지</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={spotName}
                onChange={(e) => {
                  setSpotName(e.target.value);
                  setSpotId(null);
                }}
                placeholder="ex. 삼성산 수운암장"
                className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setPickerTarget('spot')}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rf-border)] text-[10px] font-bold text-[var(--rf-text-on-dark)] hover:opacity-90"
                style={{ backgroundColor: 'var(--rf-header-bg)' }}
              >
                MAP
              </button>
            </div>
          </div>

          {/* 3) 집합장소 + MAP */}
          <div className="grid grid-cols-[72px_1fr] items-start gap-2">
            <label className="pt-2 font-bold text-[var(--rf-text)]">
              집합장소
            </label>
            <div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={meetingPlace}
                  onChange={(e) => setMeetingPlace(e.target.value)}
                  placeholder="ex. 삼막사 주차장"
                  className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('meeting')}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--rf-border)] text-[10px] font-bold text-[var(--rf-text-on-dark)] hover:opacity-90"
                  style={{ backgroundColor: 'var(--rf-header-bg)' }}
                >
                  MAP
                </button>
              </div>
              <p className="mt-1 pl-1 text-[10px] font-semibold text-[var(--rf-text-muted)]">
                *미표기시 등반지와 동일
              </p>
            </div>
          </div>

          {/* 4) 집합시간 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">집합시간</label>
            <input
              type="text"
              value={meetingTime}
              onChange={(e) => setMeetingTime(e.target.value)}
              placeholder="ex. 5시"
              className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
            />
          </div>

          {/* 5) 최대 인원 */}
          <div className="grid grid-cols-[72px_1fr] items-center gap-2">
            <label className="font-bold text-[var(--rf-text)]">최대 인원</label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMaxMembers((prev) => Math.max(2, prev - 1))}
                className="rounded-lg p-1 text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
                aria-label="인원 감소"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="min-w-[60px] rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-4 py-1 text-center font-bold text-[var(--rf-text)]">
                {maxMembers}
              </span>
              <button
                type="button"
                onClick={() => setMaxMembers((prev) => Math.min(30, prev + 1))}
                className="rounded-lg p-1 text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
                aria-label="인원 증가"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* 6) 입장코드 */}
          <div className="grid grid-cols-[72px_1fr] items-start gap-2">
            <label className="pt-2 font-bold text-[var(--rf-text)]">
              입장코드
            </label>
            <div>
              <input
                type="text"
                readOnly
                value={entryCode}
                className="w-full cursor-not-allowed rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-bold tracking-wider text-[var(--rf-text)]"
              />
              <p className="mt-1 pl-1 text-[10px] font-semibold text-[var(--rf-text-muted)]">
                *자동 부여, 수정 불가능
              </p>
            </div>
          </div>

          {/* 7) 비밀번호 */}
          <div className="grid grid-cols-[72px_1fr] items-start gap-2">
            <label className="pt-2 font-bold text-[var(--rf-text)]">
              비밀번호
            </label>
            <div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="6자리 숫자"
                className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-text-muted)] focus:outline-none"
              />
              <p className="mt-1 pl-1 text-[10px] font-semibold text-[var(--rf-text-muted)]">
                *미표기시 비번x
              </p>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full border-[1.5px] border-[var(--rf-border)] py-2.5 text-xs font-bold text-[var(--rf-text-on-dark)] transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {submitting ? '생성 중...' : '등반 크루 만들기'}
        </button>
      </form>

      <SpotPickerModal
        open={pickerTarget !== null}
        title={
          pickerTarget === 'spot'
            ? '등반지 위치 선택'
            : '집합 장소 위치 선택'
        }
        onClose={() => setPickerTarget(null)}
        onSelect={(picked) => {
          if (pickerTarget === 'spot') {
            setSpotName(picked.name);
            setSpotId(picked.spotId);
          } else {
            setMeetingPlace(picked.name);
          }
        }}
      />
    </div>
  );
}
