import type { ClimbingGroup } from '../types';

export type CrewType = 'crew' | 'org';
export type JoinPolicy = 'free' | 'approval';
export type VerificationStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface PendingJoinRequest {
  userId: string;
  userName: string;
  userAvatar?: string | null;
  requestedAt: string;
}

export interface CrewMetadata {
  groupId: string;
  crewType: CrewType;
  titleOverride?: string;
  dateLabel?: string;
  spotName?: string;
  meetingPlace?: string;
  meetingTime?: string;
  entryCode: string;
  pinCode?: string;
  affiliation?: string;
  activityRegion?: string;
  joinPolicy: JoinPolicy;
  description?: string;
  pendingUserIds?: string[];
  pendingRequests?: PendingJoinRequest[];
  approvedUserIds?: string[];
  verificationStatus?: VerificationStatus;
  verificationEvidence?: string;
  applicantId?: string;
  applicantName?: string;
  applicantEmail?: string;
  requestedAt?: string;
  reviewedAt?: string;
}

const STORAGE_KEY = 'routefinder_crew_meta_v1';

export function readAllCrewMetaMap(): Record<string, CrewMetadata> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, CrewMetadata>;
  } catch {
    return {};
  }
}

function writeAllCrewMetaMap(map: Record<string, CrewMetadata>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function generateEntryCode(groupId?: string): string {
  const seed = (groupId ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (seed.length >= 6) {
    return seed.slice(0, 6);
  }
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getCrewMeta(groupId: string): CrewMetadata | null {
  const map = readAllCrewMetaMap();
  return map[groupId] ?? null;
}

export function listAllCrewMeta(): CrewMetadata[] {
  return Object.values(readAllCrewMetaMap());
}

export function saveCrewMeta(meta: CrewMetadata): void {
  const map = readAllCrewMetaMap();
  map[meta.groupId] = meta;
  writeAllCrewMetaMap(map);
}

export function updateCrewVerificationStatus(
  groupId: string,
  status: VerificationStatus,
): CrewMetadata | null {
  const map = readAllCrewMetaMap();
  const existing = map[groupId];
  if (!existing) return null;
  const updated: CrewMetadata = {
    ...existing,
    verificationStatus: status,
    reviewedAt: new Date().toISOString(),
  };
  map[groupId] = updated;
  writeAllCrewMetaMap(map);
  return updated;
}

export function isGroupOfficiallyVerified(
  groupId: string,
  metaMap?: Record<string, CrewMetadata>,
): boolean {
  const meta = metaMap ? metaMap[groupId] : getCrewMeta(groupId);
  return meta?.crewType === 'org' && meta.verificationStatus === 'approved';
}

export function findGroupByEntryCode(
  groups: ClimbingGroup[],
  code: string,
): { group: ClimbingGroup; meta: CrewMetadata | null } | undefined {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return undefined;
  const map = readAllCrewMetaMap();

  const group = groups.find((group) => {
    const meta = map[group.id];
    const groupCode = (meta?.entryCode ?? generateEntryCode(group.id)).toUpperCase();
    return groupCode === normalized || group.id.toUpperCase() === normalized;
  });
  return group ? { group, meta: map[group.id] ?? null } : undefined;
}

export function isOrganizationGroup(
  group: ClimbingGroup,
  metaMap?: Record<string, CrewMetadata>,
): boolean {
  const meta = metaMap ? metaMap[group.id] : getCrewMeta(group.id);
  if (meta) return meta.crewType === 'org';
  return group.title.includes('[단체]') || (group.description ?? '').includes('[단체]');
}

function normalizeLabel(value?: string): string {
  return (value ?? '').replace(/[<>\s]/g, '').toLowerCase();
}

export function isAffiliationOfficiallyVerified(
  affiliationText: string | undefined,
  groups: ClimbingGroup[],
  metaMap: Record<string, CrewMetadata>,
  targetGroupIds?: string[],
): boolean {
  if (targetGroupIds && targetGroupIds.length > 0) {
    const anyTargetVerified = targetGroupIds.some((gid) =>
      isGroupOfficiallyVerified(gid, metaMap),
    );
    if (anyTargetVerified) return true;
  }

  const normalized = normalizeLabel(affiliationText);
  if (!normalized) return false;

  const groupTitleById = new Map(groups.map((g) => [g.id, g.title]));
  return Object.values(metaMap).some((meta) => {
    if (meta.crewType !== 'org' || meta.verificationStatus !== 'approved') {
      return false;
    }
    const titleNorm = normalizeLabel(
      meta.titleOverride ?? groupTitleById.get(meta.groupId),
    );
    const affNorm = normalizeLabel(meta.affiliation);
    return (
      (titleNorm.length > 0 && titleNorm === normalized) ||
      (affNorm.length > 0 && affNorm === normalized)
    );
  });
}

export function getPendingRequestsForGroup(
  meta?: CrewMetadata | null,
): PendingJoinRequest[] {
  if (!meta) return [];
  const rich = meta.pendingRequests ?? [];
  const seen = new Set(rich.map((r) => r.userId));
  const legacy: PendingJoinRequest[] = (meta.pendingUserIds ?? [])
    .filter((uid) => !seen.has(uid))
    .map((uid) => ({
      userId: uid,
      userName: '가입 신청자',
      userAvatar: null,
      requestedAt: meta.requestedAt ?? new Date().toISOString(),
    }));
  return [...rich, ...legacy];
}

export function addPendingJoinRequest(
  groupId: string,
  applicant: { userId: string; userName: string; userAvatar?: string | null },
): CrewMetadata | null {
  const map = readAllCrewMetaMap();
  const existing = map[groupId];
  if (!existing) return null;

  const currentRequests = getPendingRequestsForGroup(existing).filter(
    (r) => r.userId !== applicant.userId,
  );
  const nextRequests: PendingJoinRequest[] = [
    ...currentRequests,
    {
      userId: applicant.userId,
      userName: applicant.userName,
      userAvatar: applicant.userAvatar ?? null,
      requestedAt: new Date().toISOString(),
    },
  ];

  const updated: CrewMetadata = {
    ...existing,
    pendingRequests: nextRequests,
    pendingUserIds: nextRequests.map((r) => r.userId),
  };
  map[groupId] = updated;
  writeAllCrewMetaMap(map);
  return updated;
}

export function approvePendingJoinRequest(
  groupId: string,
  applicantUserId: string,
): CrewMetadata | null {
  const map = readAllCrewMetaMap();
  const existing = map[groupId];
  if (!existing) return null;

  const nextRequests = getPendingRequestsForGroup(existing).filter(
    (r) => r.userId !== applicantUserId,
  );
  const nextApproved = Array.from(
    new Set([...(existing.approvedUserIds ?? []), applicantUserId]),
  );

  const updated: CrewMetadata = {
    ...existing,
    pendingRequests: nextRequests,
    pendingUserIds: nextRequests.map((r) => r.userId),
    approvedUserIds: nextApproved,
  };
  map[groupId] = updated;
  writeAllCrewMetaMap(map);
  return updated;
}

export function rejectPendingJoinRequest(
  groupId: string,
  applicantUserId: string,
): CrewMetadata | null {
  const map = readAllCrewMetaMap();
  const existing = map[groupId];
  if (!existing) return null;

  const nextRequests = getPendingRequestsForGroup(existing).filter(
    (r) => r.userId !== applicantUserId,
  );

  const updated: CrewMetadata = {
    ...existing,
    pendingRequests: nextRequests,
    pendingUserIds: nextRequests.map((r) => r.userId),
  };
  map[groupId] = updated;
  writeAllCrewMetaMap(map);
  return updated;
}
