import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Check,
  Edit3,
  ExternalLink,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { AdminReportsTab } from '../components/admin/AdminReportsTab';
import { OrgVerificationTab } from '../components/admin/OrgVerificationTab';
import { EmptyState } from '../components/common/EmptyState';
import { fetchAllUsers, updateUserType } from '../services/authApi';
import { listCommunityReports } from '../services/communityService';
import {
  createSpot,
  deleteSpot,
  fetchSpots,
  updateSpot,
  type CreateSpotPayload,
} from '../services/spotApi';
import {
  approveSpotSubmission,
  deleteSpotSubmission,
  fetchSpotSubmissions,
  rejectSpotSubmission,
} from '../services/submissionApi';
import {
  REGION_OPTIONS,
  type ClimbingSpot,
  type TerrainType,
  type UserType,
} from '../types';
import { extractErrorMessage } from '../utils/errorMessage';
import {
  ROCK_TERRAIN_OPTIONS,
  formatTerrainsString,
  getSpotTerrains,
  mergeTerrainsIntoDifficultyTags,
  type RockTerrain,
} from '../utils/spotTerrain';

type AdminTab = 'submissions' | 'spots' | 'users' | 'verifications' | 'reports';

function extractSafeHttpsUrl(text: string): string | null {
  const match = text.match(/https:\/\/[^\s)]+/i);
  if (!match) return null;
  try {
    const parsed = new URL(match[0]);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function AdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<AdminTab>('submissions');
  const [subFilter, setSubFilter] = useState<'pending' | 'all'>('pending');
  const [roleAlert, setRoleAlert] = useState<string | null>(null);

  // Spot create / partial-update form state
  const [editingSpot, setEditingSpot] = useState<ClimbingSpot | null>(null);
  const [spotFormOpen, setSpotFormOpen] = useState(false);
  const [detailSpotId, setDetailSpotId] = useState<string | null>(null);
  const [spotName, setSpotName] = useState('');
  const [spotRegion, setSpotRegion] = useState('서울/경기');
  const [spotAddress, setSpotAddress] = useState('');
  const [spotLat, setSpotLat] = useState('37.5665');
  const [spotLng, setSpotLng] = useState('126.978');
  const [spotTerrain, setSpotTerrain] = useState<TerrainType>('natural');
  const [spotTerrains, setSpotTerrains] = useState<RockTerrain[]>(['크랙']);
  const [subTerrainOverrides, setSubTerrainOverrides] = useState<
    Record<string, RockTerrain[]>
  >({});
  const [spotGradeMin, setSpotGradeMin] = useState('5.8');
  const [spotGradeMax, setSpotGradeMax] = useState('5.12a');
  const [spotDesc, setSpotDesc] = useState('');

  const { data: submissions = [], isLoading: loadingSubs } = useQuery({
    queryKey: ['admin-submissions', subFilter],
    queryFn: () =>
      fetchSpotSubmissions(subFilter === 'pending' ? 'pending' : undefined),
  });

  const { data: spots = [], isLoading: loadingSpots } = useQuery({
    queryKey: ['admin-spots'],
    queryFn: () => fetchSpots(),
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllUsers,
  });

  const { data: communityReports = [] } = useQuery({
    queryKey: ['admin-community-reports'],
    queryFn: () => listCommunityReports(),
  });

  const toggleSpotTerrain = (terrain: RockTerrain) => {
    setSpotTerrains((prev) => {
      if (prev.includes(terrain)) {
        if (prev.length === 1) {
          toast.info('최소 1개 이상의 지형을 선택해 주세요.');
          return prev;
        }
        return prev.filter((item) => item !== terrain);
      }
      return [...prev, terrain];
    });
  };

  const toggleSubmissionTerrain = (
    subId: string,
    baseTerrains: RockTerrain[],
    terrain: RockTerrain,
  ) => {
    setSubTerrainOverrides((prev) => {
      const current = prev[subId] ?? baseTerrains;
      if (current.includes(terrain)) {
        if (current.length === 1) {
          toast.info('최소 1개 이상의 지형을 선택해 주세요.');
          return prev;
        }
        return { ...prev, [subId]: current.filter((item) => item !== terrain) };
      }
      return { ...prev, [subId]: [...current, terrain] };
    });
  };

  const handleApprove = async (id: string) => {
    try {
      const approvedSpot = await approveSpotSubmission(id);
      const customTerrains = subTerrainOverrides[id];
      if (customTerrains && customTerrains.length > 0) {
        await updateSpot(approvedSpot.id, {
          terrain: formatTerrainsString(customTerrains),
          difficultyTags: mergeTerrainsIntoDifficultyTags(
            approvedSpot.difficultyTags,
            customTerrains,
          ),
        });
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-spots'] }),
        queryClient.invalidateQueries({ queryKey: ['spots'] }),
      ]);
      toast.success('제보가 승인되어 암장 목록에 등록되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleReject = async (id: string) => {
    try {
      await rejectSpotSubmission(id, '검토 기준 미충족');
      await queryClient.invalidateQueries({ queryKey: ['admin-submissions'] });
      toast.info('제보가 거절 처리되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    try {
      await deleteSpotSubmission(id);
      await queryClient.invalidateQueries({ queryKey: ['admin-submissions'] });
      toast.info('제보가 삭제되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const openCreateSpot = () => {
    setEditingSpot(null);
    setSpotName('');
    setSpotRegion('서울/경기');
    setSpotAddress('');
    setSpotLat('37.5665');
    setSpotLng('126.978');
    setSpotTerrain('natural');
    setSpotTerrains(['크랙']);
    setSpotGradeMin('5.8');
    setSpotGradeMax('5.12a');
    setSpotDesc('');
    setSpotFormOpen(true);
  };

  const openEditSpot = (spot: ClimbingSpot) => {
    setEditingSpot(spot);
    setSpotName(spot.name);
    setSpotRegion(spot.region);
    setSpotAddress(spot.address);
    setSpotLat(String(spot.latitude));
    setSpotLng(String(spot.longitude));
    setSpotTerrain(spot.terrainType);
    setSpotTerrains(getSpotTerrains(spot));
    setSpotGradeMin(spot.gradeMin);
    setSpotGradeMax(spot.gradeMax);
    setSpotDesc(spot.description);
    setSpotFormOpen(true);
  };

  const handleSubmitSpot = async (e: FormEvent) => {
    e.preventDefault();
    const selectedTerrains = spotTerrains.length > 0 ? spotTerrains : (['크랙'] as RockTerrain[]);
    const joinedTerrain = formatTerrainsString(selectedTerrains);

    try {
      if (editingSpot) {
        // Send ONLY changed fields so omitted fields preserve existing DB values
        const partialPayload: Partial<CreateSpotPayload> = {};
        if (spotName.trim() !== editingSpot.name) {
          partialPayload.name = spotName.trim();
        }
        if (spotRegion !== editingSpot.region) {
          partialPayload.region = spotRegion;
        }
        if (spotAddress.trim() !== editingSpot.address) {
          partialPayload.address = spotAddress.trim();
        }
        const nextLat = Number(spotLat);
        if (nextLat !== editingSpot.latitude) {
          partialPayload.latitude = nextLat;
        }
        const nextLng = Number(spotLng);
        if (nextLng !== editingSpot.longitude) {
          partialPayload.longitude = nextLng;
        }
        if (spotTerrain !== editingSpot.terrainType) {
          partialPayload.terrainType = spotTerrain;
        }
        const prevJoinedTerrain = formatTerrainsString(getSpotTerrains(editingSpot));
        if (joinedTerrain !== prevJoinedTerrain) {
          partialPayload.terrain = joinedTerrain;
          partialPayload.difficultyTags = mergeTerrainsIntoDifficultyTags(
            editingSpot.difficultyTags,
            selectedTerrains,
          );
        }
        if (spotGradeMin.trim() !== editingSpot.gradeMin) {
          partialPayload.gradeMin = spotGradeMin.trim();
        }
        if (spotGradeMax.trim() !== editingSpot.gradeMax) {
          partialPayload.gradeMax = spotGradeMax.trim();
        }
        if (spotDesc.trim() !== editingSpot.description) {
          partialPayload.description = spotDesc.trim();
        }

        if (Object.keys(partialPayload).length === 0) {
          toast.info('변경된 항목이 없습니다.');
          setSpotFormOpen(false);
          return;
        }

        await updateSpot(editingSpot.id, partialPayload);
        toast.success('암장 정보가 부분 수정되었습니다.');
      } else {
        await createSpot({
          name: spotName.trim(),
          region: spotRegion,
          address: spotAddress.trim(),
          latitude: Number(spotLat),
          longitude: Number(spotLng),
          terrainType: spotTerrain,
          terrain: joinedTerrain,
          difficultyTags: selectedTerrains,
          gradeMin: spotGradeMin.trim(),
          gradeMax: spotGradeMax.trim(),
          description: spotDesc.trim(),
        });
        toast.success('새 암장이 등록되었습니다.');
      }
      setSpotFormOpen(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-spots'] }),
        queryClient.invalidateQueries({ queryKey: ['spots'] }),
      ]);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteSpot = async (id: string) => {
    if (!window.confirm('이 암장을 삭제하시겠습니까?')) return;
    try {
      await deleteSpot(id);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-spots'] }),
        queryClient.invalidateQueries({ queryKey: ['spots'] }),
      ]);
      toast.info('암장이 삭제되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleRoleChange = async (userId: string, nextType: UserType) => {
    setRoleAlert(null);
    try {
      await updateUserType(userId, nextType);
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('사용자 권한이 변경되었습니다.');
    } catch (err) {
      const msg = extractErrorMessage(err);
      setRoleAlert(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Rounded Charcoal Header */}
      <div
        className="rounded-2xl border-[1.5px] px-5 py-3 text-center shadow-sm"
        style={{
          backgroundColor: 'var(--rf-header-bg)',
          borderColor: 'var(--rf-border)',
          color: 'var(--rf-text-on-dark)',
        }}
      >
        <h1 className="inline-flex items-center gap-2 text-base font-bold tracking-wide sm:text-lg">
          <ShieldCheck className="h-5 w-5 text-[var(--rf-accent)]" />
          <span>관리자 콘솔</span>
        </h1>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border-[1.5px] border-[var(--rf-border)] bg-[var(--rf-surface)] p-1.5 sm:rounded-full">
        {(
          [
            { key: 'submissions', label: '암장 제보 승인 대기' },
            { key: 'spots', label: '등록 암장 관리' },
            { key: 'users', label: '사용자 관리' },
            { key: 'verifications', label: '단체 인증 심사' },
            {
              key: 'reports',
              label:
                communityReports.length > 0
                  ? `신고 관리 (${communityReports.length})`
                  : '신고 관리',
            },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === item.key
                ? 'bg-[var(--rf-secondary)] text-[var(--rf-text-on-dark)]'
                : 'bg-[var(--rf-accent)] text-[#1d201d] hover:bg-[var(--rf-accent-hover)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 4: 단체 인증 심사 */}
      {tab === 'verifications' && <OrgVerificationTab />}

      {/* Tab 5: 신고 관리 */}
      {tab === 'reports' && <AdminReportsTab />}

      {/* Tab 1: 암장 제보 승인 대기 */}
      {tab === 'submissions' && (
        <section className="rf-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--rf-text)]">
              암장 제보 승인 대기 목록
            </h2>
            <div className="inline-flex rounded-full border border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSubFilter('pending')}
                className={`rounded-full px-3 py-1 ${
                  subFilter === 'pending'
                    ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                    : 'text-[var(--rf-text-muted)]'
                }`}
              >
                대기 중
              </button>
              <button
                type="button"
                onClick={() => setSubFilter('all')}
                className={`rounded-full px-3 py-1 ${
                  subFilter === 'all'
                    ? 'bg-[var(--rf-accent)] text-[#1d201d]'
                    : 'text-[var(--rf-text-muted)]'
                }`}
              >
                전체
              </button>
            </div>
          </div>

          {loadingSubs ? (
            <p className="py-8 text-center text-sm text-[var(--rf-text-muted)]">
              불러오는 중...
            </p>
          ) : submissions.length === 0 ? (
            <EmptyState
              title="검토할 제보가 없습니다"
              description="현재 대기 중인 암장 제보가 없습니다."
            />
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => {
                const officialUrl = extractSafeHttpsUrl(sub.description);
                const baseSubTerrains = getSpotTerrains(sub);
                const activeSubTerrains =
                  subTerrainOverrides[sub.id] ?? baseSubTerrains;
                return (
                  <article
                    key={sub.id}
                    className="rounded-2xl border border-[var(--rf-border)] bg-[var(--rf-secondary)] p-4 text-[var(--rf-text-on-dark)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[var(--rf-bg)] px-3 py-0.5 text-xs font-bold text-[var(--rf-text)]">
                            {sub.name}
                          </span>
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#1d201d]"
                            style={{ backgroundColor: 'var(--rf-accent)' }}
                          >
                            {sub.status}
                          </span>
                          <span className="text-xs opacity-85">
                            {sub.region} · {formatTerrainsString(activeSubTerrains)} (
                            {sub.gradeMin}~{sub.gradeMax})
                          </span>
                        </div>
                        {sub.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] font-semibold text-[var(--rf-accent)]">
                              지형 선택:
                            </span>
                            {ROCK_TERRAIN_OPTIONS.map((terrainOption) => {
                              const selected =
                                activeSubTerrains.includes(terrainOption);
                              return (
                                <button
                                  key={terrainOption}
                                  type="button"
                                  onClick={() =>
                                    toggleSubmissionTerrain(
                                      sub.id,
                                      baseSubTerrains,
                                      terrainOption,
                                    )
                                  }
                                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                                    selected
                                      ? 'border-[var(--rf-border)] bg-[var(--rf-accent)] text-[#1d201d]'
                                      : 'border-white/25 bg-black/20 text-white/80 hover:bg-black/35'
                                  }`}
                                >
                                  #{terrainOption}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <p className="text-xs opacity-90">
                          주소: {sub.address} ({sub.latitude}, {sub.longitude})
                        </p>
                        <p className="text-xs opacity-80">
                          제보자: {sub.submitterName} ({sub.submitterEmail})
                        </p>
                        {sub.description && (
                          <p className="rounded-xl bg-black/20 p-2.5 text-xs whitespace-pre-line">
                            {sub.description}
                          </p>
                        )}
                        {officialUrl && (
                          <a
                            href={officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--rf-accent)] hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>공식 URL 확인</span>
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {sub.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleApprove(sub.id)}
                              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-[#1d201d]"
                              style={{ backgroundColor: 'var(--rf-accent)' }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>승인</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleReject(sub.id)}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>거절</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteSubmission(sub.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: 등록 암장 관리 */}
      {tab === 'spots' && (
        <section className="rf-card space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--rf-text)]">
              등록 암장 목록 ({spots.length}곳)
            </h2>
            <button
              type="button"
              onClick={openCreateSpot}
              className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold text-[#1d201d]"
              style={{ backgroundColor: 'var(--rf-accent)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>암장 신규 등록</span>
            </button>
          </div>

          {spotFormOpen && (
            <form
              onSubmit={handleSubmitSpot}
              className="space-y-3 rounded-2xl border border-[var(--rf-border)] bg-[var(--rf-bg)] p-4"
            >
              <h3 className="text-sm font-bold text-[var(--rf-text)]">
                {editingSpot ? `암장 수정: ${editingSpot.name}` : '새 암장 등록'}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  value={spotName}
                  onChange={(e) => setSpotName(e.target.value)}
                  placeholder="암장명"
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                  required
                />
                <select
                  value={spotRegion}
                  onChange={(e) => setSpotRegion(e.target.value)}
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                >
                  {REGION_OPTIONS.filter((r) => r !== '전체').map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5 rounded-xl border border-[var(--rf-border-subtle)] bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--rf-text)]">
                    지형 (복수 선택 가능)
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--rf-text-muted)]">
                    선택됨: {formatTerrainsString(spotTerrains)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ROCK_TERRAIN_OPTIONS.map((terrainOption) => {
                    const selected = spotTerrains.includes(terrainOption);
                    return (
                      <button
                        key={terrainOption}
                        type="button"
                        onClick={() => toggleSpotTerrain(terrainOption)}
                        className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                          selected
                            ? 'border-[var(--rf-border)] bg-[var(--rf-accent)] text-[#1d201d]'
                            : 'border-[var(--rf-border-subtle)] bg-[var(--rf-bg)] text-[var(--rf-text-muted)] hover:bg-[var(--rf-accent-soft)]'
                        }`}
                      >
                        #{terrainOption}
                      </button>
                    );
                  })}
                </div>
              </div>
              <input
                value={spotAddress}
                onChange={(e) => setSpotAddress(e.target.value)}
                placeholder="주소"
                className="w-full rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <input
                  type="number"
                  step="any"
                  value={spotLat}
                  onChange={(e) => setSpotLat(e.target.value)}
                  placeholder="위도"
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                  required
                />
                <input
                  type="number"
                  step="any"
                  value={spotLng}
                  onChange={(e) => setSpotLng(e.target.value)}
                  placeholder="경도"
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                  required
                />
                <input
                  value={spotGradeMin}
                  onChange={(e) => setSpotGradeMin(e.target.value)}
                  placeholder="최소 난이도"
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                  required
                />
                <input
                  value={spotGradeMax}
                  onChange={(e) => setSpotGradeMax(e.target.value)}
                  placeholder="최대 난이도"
                  className="rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
                  required
                />
              </div>
              <textarea
                rows={2}
                value={spotDesc}
                onChange={(e) => setSpotDesc(e.target.value)}
                placeholder="설명"
                className="w-full rounded-xl border border-[var(--rf-border-subtle)] bg-white px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSpotFormOpen(false)}
                  className="rounded-xl border border-[var(--rf-border-subtle)] px-3 py-1.5 text-xs font-semibold"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-4 py-1.5 text-xs font-semibold text-[var(--rf-text-on-dark)]"
                  style={{ backgroundColor: 'var(--rf-secondary)' }}
                >
                  저장
                </button>
              </div>
            </form>
          )}

          {loadingSpots ? (
            <p className="py-8 text-center text-sm text-[var(--rf-text-muted)]">
              불러오는 중...
            </p>
          ) : (
            <div className="space-y-2">
              {spots.map((spot) => {
                const expanded = detailSpotId === spot.id;
                return (
                  <div
                    key={spot.id}
                    className="rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-4 py-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setDetailSpotId(expanded ? null : spot.id)
                          }
                          className="text-left font-bold text-sm text-[var(--rf-text)] hover:underline"
                        >
                          {spot.name}
                        </button>
                        <span className="ml-2 text-[var(--rf-text-muted)]">
                          {spot.region} · {formatTerrainsString(getSpotTerrains(spot))} ·{' '}
                          {spot.gradeMin}~{spot.gradeMax}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditSpot(spot)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--rf-border-subtle)] bg-white px-2.5 py-1 font-semibold hover:bg-[var(--rf-accent-soft)]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>수정</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSpot(spot.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white hover:bg-rose-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-2 border-t border-[var(--rf-border-subtle)] pt-2 text-[var(--rf-text-muted)]">
                        <p>주소: {spot.address}</p>
                        <p className="mt-0.5">
                          좌표: {spot.latitude}, {spot.longitude}
                        </p>
                        <p className="mt-1">{spot.description}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: 사용자 관리 */}
      {tab === 'users' && (
        <section className="rf-card space-y-4 p-5">
          <h2 className="flex items-center gap-1.5 text-base font-bold text-[var(--rf-text)]">
            <Users className="h-4 w-4 text-[var(--rf-secondary)]" />
            <span>사용자 목록 및 권한 관리</span>
          </h2>

          {roleAlert && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-700 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{roleAlert}</span>
            </div>
          )}

          {loadingUsers ? (
            <p className="py-8 text-center text-sm text-[var(--rf-text-muted)]">
              불러오는 중...
            </p>
          ) : users.length === 0 ? (
            <EmptyState
              title="활성 사용자가 없습니다"
              description="등록된 활성 계정이 없습니다."
            />
          ) : (
            <div className="space-y-2">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-4 py-3 text-xs"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--rf-text)]">
                      {u.name}
                    </p>
                    <p className="text-[var(--rf-text-muted)]">
                      {u.email} · 상태: {u.isActive ? '활성' : '비활성'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-bold text-[#1d201d]"
                      style={{
                        backgroundColor:
                          u.userType === 'admin'
                            ? 'var(--rf-accent)'
                            : 'var(--rf-bg)',
                      }}
                    >
                      {u.userType}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleRoleChange(
                          u.id,
                          u.userType === 'admin' ? 'user' : 'admin',
                        )
                      }
                      className="rounded-lg border border-[var(--rf-border-subtle)] bg-white px-3 py-1.5 font-semibold text-[var(--rf-text)] hover:bg-[var(--rf-accent-soft)]"
                    >
                      {u.userType === 'admin'
                        ? '일반 사용자로 전환'
                        : '관리자로 승격'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
