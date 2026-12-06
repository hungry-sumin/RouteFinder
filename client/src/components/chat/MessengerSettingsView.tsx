import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { CREW_META_QUERY_KEY, useCrewMetaMap } from '../../hooks/useCrewMetaMap';
import { createGroup } from '../../services/communityApi';
import type { AppUser, ClimbingGroup } from '../../types';
import {
  generateEntryCode,
  isOrganizationGroup,
  saveCrewMeta,
  type JoinPolicy,
  type VerificationStatus,
} from '../../utils/crewMetaStorage';
import { extractErrorMessage } from '../../utils/errorMessage';

interface MessengerSettingsViewProps {
  user: AppUser | null;
  group: ClimbingGroup | null;
  groups: ClimbingGroup[];
  onBack: () => void;
  onSaved: (groupId?: string) => void;
}

type SettingsMode = 'create' | 'edit';

const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  none: '미신청',
  pending: '관리자 승인 대기 중',
  approved: '공식 단체 인증 완료',
  rejected: '인증 보류/거절됨',
};

export function MessengerSettingsView({
  user,
  group,
  groups,
  onBack,
  onSaved,
}: MessengerSettingsViewProps) {
  const queryClient = useQueryClient();
  const metaMap = useCrewMetaMap();

  const myLedOrgs = useMemo(() => {
    if (!user) return [];
    return groups.filter(
      (item) =>
        item.createdBy === user.id && isOrganizationGroup(item, metaMap),
    );
  }, [groups, metaMap, user]);

  const [mode, setMode] = useState<SettingsMode>('create');
  const [editingGroupId, setEditingGroupId] = useState<string>('');
  const [orgName, setOrgName] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [activityRegion, setActivityRegion] = useState('');
  const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>('free');
  const [description, setDescription] = useState('');
  const [requestVerification, setRequestVerification] = useState(false);
  const [verificationEvidence, setVerificationEvidence] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (mode !== 'edit') return;
    const preferred =
      (group && myLedOrgs.find((org) => org.id === group.id)) ?? myLedOrgs[0];
    if (preferred && !editingGroupId) {
      setEditingGroupId(preferred.id);
    }
  }, [editingGroupId, group, mode, myLedOrgs]);

  const editingGroup = useMemo(
    () => myLedOrgs.find((org) => org.id === editingGroupId) ?? myLedOrgs[0] ?? null,
    [editingGroupId, myLedOrgs],
  );

  const editingMeta = editingGroup ? metaMap[editingGroup.id] ?? null : null;

  const loadFormForMode = (nextMode: SettingsMode, targetGroupId?: string) => {
    setMode(nextMode);
    if (nextMode === 'create') {
      setOrgName('');
      setAffiliation('');
      setActivityRegion('');
      setJoinPolicy('free');
      setDescription('');
      setRequestVerification(false);
      setVerificationEvidence('');
      return;
    }

    const target =
      myLedOrgs.find((org) => org.id === (targetGroupId ?? editingGroupId)) ??
      myLedOrgs[0];
    if (!target) return;

    setEditingGroupId(target.id);
    const meta = metaMap[target.id];
    setOrgName(meta?.titleOverride ?? target.title);
    setAffiliation(meta?.affiliation ?? '');
    setActivityRegion(meta?.activityRegion ?? '');
    setJoinPolicy(meta?.joinPolicy ?? 'free');
    setDescription(meta?.description ?? target.description ?? '');
    const status = meta?.verificationStatus ?? 'none';
    setRequestVerification(status === 'pending' || status === 'approved');
    setVerificationEvidence(meta?.verificationEvidence ?? '');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      toast.error('로그인 후 단체를 등록하거나 설정할 수 있습니다.');
      return;
    }

    const cleanName = orgName.trim();
    if (cleanName.length < 2) {
      toast.error('단체명을 2자 이상 입력해 주세요.');
      return;
    }

    const cleanAffiliation = affiliation.trim();
    const cleanRegion = activityRegion.trim();
    const cleanIntro = description.trim();
    const cleanEvidence = verificationEvidence.trim();

    if (requestVerification && cleanEvidence.length < 3) {
      toast.error('공식 단체 인증 신청 시 간단한 증빙/소속 확인 메모를 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'create') {
        const policyLabel = joinPolicy === 'free' ? '자유' : '승인';
        const safeDescription = [
          '[단체]',
          cleanIntro || `${cleanName} 공식 단체 채팅방입니다.`,
          cleanAffiliation ? `소속: ${cleanAffiliation}` : null,
          cleanRegion ? `활동지역: ${cleanRegion}` : null,
          `가입조건: ${policyLabel}`,
        ]
          .filter(Boolean)
          .join(' | ')
          .slice(0, 480);

        const created = await createGroup({
          title: cleanName,
          description: safeDescription,
          maxMembers: 30,
        });

        const entryCode = generateEntryCode(created.id);
        saveCrewMeta({
          groupId: created.id,
          crewType: 'org',
          titleOverride: cleanName,
          affiliation: cleanAffiliation || undefined,
          activityRegion: cleanRegion || undefined,
          joinPolicy,
          entryCode,
          description: cleanIntro || undefined,
          verificationStatus: requestVerification ? 'pending' : 'none',
          verificationEvidence: requestVerification ? cleanEvidence : undefined,
          applicantId: user.id,
          applicantName: user.name,
          applicantEmail: user.email,
          requestedAt: requestVerification ? new Date().toISOString() : undefined,
        });

        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['groups'] }),
          queryClient.invalidateQueries({ queryKey: ['my-joined-groups'] }),
          queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY }),
        ]);

        toast.success(
          requestVerification
            ? `단체가 등록되었습니다! (입장코드: ${entryCode}) 공식 인증 심사가 접수되었습니다.`
            : `단체가 등록되었습니다! (입장코드: ${entryCode})`,
        );
        onSaved(created.id);
        return;
      }

      if (!editingGroup) {
        toast.error('수정할 단체를 찾을 수 없습니다.');
        return;
      }

      const prevStatus = editingMeta?.verificationStatus ?? 'none';
      let nextStatus: VerificationStatus = prevStatus;
      if (requestVerification) {
        nextStatus = prevStatus === 'approved' ? 'approved' : 'pending';
      } else if (prevStatus !== 'approved') {
        nextStatus = 'none';
      }

      saveCrewMeta({
        groupId: editingGroup.id,
        crewType: 'org',
        titleOverride: cleanName,
        affiliation: cleanAffiliation || undefined,
        activityRegion: cleanRegion || undefined,
        joinPolicy,
        entryCode: editingMeta?.entryCode ?? generateEntryCode(editingGroup.id),
        description: cleanIntro || undefined,
        pendingUserIds: editingMeta?.pendingUserIds,
        verificationStatus: nextStatus,
        verificationEvidence: requestVerification
          ? cleanEvidence || editingMeta?.verificationEvidence
          : undefined,
        applicantId: editingMeta?.applicantId ?? user.id,
        applicantName: editingMeta?.applicantName ?? user.name,
        applicantEmail: editingMeta?.applicantEmail ?? user.email,
        requestedAt:
          nextStatus === 'pending'
            ? editingMeta?.requestedAt ?? new Date().toISOString()
            : editingMeta?.requestedAt,
        reviewedAt: editingMeta?.reviewedAt,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['groups'] }),
        queryClient.invalidateQueries({ queryKey: CREW_META_QUERY_KEY }),
      ]);

      toast.success('단체 정보가 저장되었습니다.');
      onSaved(editingGroup.id);
    } catch (error) {
      toast.error(extractErrorMessage(error, '단체 저장 중 오류가 발생했습니다.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-4 text-center">
        <p className="text-xs font-semibold text-[var(--rf-muted)]">
          로그인 후 새로운 등반 단체를 등록하거나 관리할 수 있습니다.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-3 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-4 py-1 text-xs font-bold text-[var(--rf-text)]"
        >
          돌아가기
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col p-4">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1 text-[11px] font-bold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
        >
          ← 메신저 홈
        </button>
        {mode === 'edit' && editingGroup && (
          <span className="text-[11px] font-semibold text-[var(--rf-muted)]">
            입장코드: {editingMeta?.entryCode ?? generateEntryCode(editingGroup.id)}
          </span>
        )}
      </div>

      <h3 className="border-b-2 border-[var(--rf-border)] pb-2 text-center text-sm font-extrabold text-[var(--rf-text)]">
        단체 설정
      </h3>

      {myLedOrgs.length > 0 && (
        <div className="mt-2.5 flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => loadFormForMode('create')}
            className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 text-[11px] font-bold transition-colors ${
              mode === 'create'
                ? 'bg-[var(--rf-secondary)] text-white'
                : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
            }`}
          >
            새 단체 등록
          </button>
          <button
            type="button"
            onClick={() => loadFormForMode('edit')}
            className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-3 py-1 text-[11px] font-bold transition-colors ${
              mode === 'edit'
                ? 'bg-[var(--rf-secondary)] text-white'
                : 'bg-[var(--rf-bg)] text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]'
            }`}
          >
            내 단체 정보 수정 ({myLedOrgs.length})
          </button>
        </div>
      )}

      <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
        {mode === 'edit' && myLedOrgs.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]">
              대상 단체
            </label>
            <select
              value={editingGroup?.id ?? ''}
              onChange={(event) => loadFormForMode('edit', event.target.value)}
              className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] px-3 py-1 text-xs font-semibold text-[var(--rf-text)] outline-none"
            >
              {myLedOrgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {metaMap[org.id]?.titleOverride ?? org.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label
            htmlFor="org-name"
            className="w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]"
          >
            단체명
          </label>
          <input
            id="org-name"
            type="text"
            value={orgName}
            onChange={(event) => setOrgName(event.target.value)}
            placeholder="아주대 산악부"
            required
            className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-text)] placeholder:text-[var(--rf-muted)] outline-none focus:border-[var(--rf-accent-strong)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="org-affiliation"
            className="w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]"
          >
            소속
          </label>
          <input
            id="org-affiliation"
            type="text"
            value={affiliation}
            onChange={(event) => setAffiliation(event.target.value)}
            placeholder="아주대/대학산악연맹"
            className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-text)] placeholder:text-[var(--rf-muted)] outline-none focus:border-[var(--rf-accent-strong)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="org-region"
            className="w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]"
          >
            활동지역
          </label>
          <input
            id="org-region"
            type="text"
            value={activityRegion}
            onChange={(event) => setActivityRegion(event.target.value)}
            placeholder="서울 경기권 암장"
            className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-text)] placeholder:text-[var(--rf-muted)] outline-none focus:border-[var(--rf-accent-strong)]"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]">
            가입조건
          </span>
          <div className="flex items-center gap-2">
            {(
              [
                { key: 'free', label: '자유' },
                { key: 'approval', label: '승인' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setJoinPolicy(opt.key)}
                className={`rounded-full border-[1.5px] border-[var(--rf-border)] px-4 py-1 text-xs font-bold transition-colors ${
                  joinPolicy === opt.key
                    ? 'bg-[var(--rf-accent)] text-[var(--rf-text)]'
                    : 'bg-[var(--rf-bg)] text-[var(--rf-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-2">
          <label
            htmlFor="org-description"
            className="mt-1.5 w-16 shrink-0 text-xs font-extrabold text-[var(--rf-text)]"
          >
            단체 소개
          </label>
          <input
            id="org-description"
            type="text"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="아주대학교 산악부입니다:)"
            className="flex-1 rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--rf-text)] placeholder:text-[var(--rf-muted)] outline-none focus:border-[var(--rf-accent-strong)]"
          />
        </div>

        <div className="rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-bg)] p-2.5">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--rf-text)]">
            <input
              type="checkbox"
              checked={requestVerification}
              onChange={(event) => setRequestVerification(event.target.checked)}
              disabled={editingMeta?.verificationStatus === 'approved'}
              className="h-3.5 w-3.5 accent-[var(--rf-secondary)]"
            />
            <span>공식 단체 인증 신청 (선택사항)</span>
          </label>
          <p className="mt-1 text-[10px] leading-relaxed text-[var(--rf-muted)]">
            관리자 승인 시 단체명 앞에 공식 산 모양 인증 마크가 표시됩니다.
          </p>

          {mode === 'edit' && editingMeta?.verificationStatus && (
            <p className="mt-1 text-[11px] font-bold text-[var(--rf-secondary)]">
              현재 상태: {VERIFICATION_LABEL[editingMeta.verificationStatus]}
            </p>
          )}

          {requestVerification && (
            <input
              type="text"
              value={verificationEvidence}
              onChange={(event) => setVerificationEvidence(event.target.value)}
              disabled={editingMeta?.verificationStatus === 'approved'}
              placeholder="공식 증빙 메모 (예: 대학 산악연맹 등록번호 / 공식 계정)"
              className="mt-2 w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] px-3 py-1 text-[11px] font-medium text-[var(--rf-text)] placeholder:text-[var(--rf-muted)] outline-none disabled:opacity-60"
            />
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-3 w-full rounded-full border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-secondary)] py-2 text-xs font-extrabold text-white transition-colors hover:bg-[var(--rf-header-bg)] disabled:opacity-60"
      >
        {isSubmitting
          ? '처리 중...'
          : mode === 'create'
            ? '단체 설정하기'
            : '단체 정보 저장하기'}
      </button>
    </form>
  );
}
