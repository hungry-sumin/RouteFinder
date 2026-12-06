import type { ClimbingLog } from '../types';
import { listCommunityPosts } from './communityService';

export type SkillProficiency = '능숙' | '미숙' | '불가능';

export const SKILL_PROFICIENCY_OPTIONS: readonly SkillProficiency[] = [
  '능숙',
  '미숙',
  '불가능',
];

export interface UserClimbingSkills {
  leadClimbing: SkillProficiency;
  leadBelay: SkillProficiency;
  followBelay: SkillProficiency;
  gear: string;
  experienceYears: string;
  experienceNotes: string;
}

export interface UserOrganizationBadge {
  id: string;
  name: string;
  isVerified: boolean;
}

export interface StoredUserProfileExtras {
  userId: string;
  name?: string;
  avatar?: string | null;
  affiliationLabel?: string;
  organizations?: UserOrganizationBadge[];
  skills: UserClimbingSkills;
  isLogsPublic: boolean;
  publicLogsSnapshot?: ClimbingLog[];
  updatedAt: string;
}

const PROFILE_STORAGE_KEY = 'routefinder_user_profile_extras_v1';
const LOG_PHOTO_STORAGE_KEY = 'routefinder_log_local_photos_v1';

export const DEFAULT_CLIMBING_SKILLS: UserClimbingSkills = {
  leadClimbing: '미숙',
  leadBelay: '미숙',
  followBelay: '능숙',
  gear: '',
  experienceYears: '',
  experienceNotes: '',
};

function readAllProfileExtras(): Record<string, StoredUserProfileExtras> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, StoredUserProfileExtras>;
  } catch {
    return {};
  }
}

function writeAllProfileExtras(
  map: Record<string, StoredUserProfileExtras>,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUserProfileExtras(
  userId: string,
): StoredUserProfileExtras | null {
  if (!userId) return null;
  const map = readAllProfileExtras();
  return map[userId] ?? null;
}

export function ensureBasicUserProfile(userId: string, name: string): void {
  if (!userId || !name) return;
  const map = readAllProfileExtras();
  if (map[userId]?.name) return;
  map[userId] = {
    userId,
    name,
    avatar: map[userId]?.avatar ?? null,
    skills: map[userId]?.skills ?? { ...DEFAULT_CLIMBING_SKILLS },
    isLogsPublic: map[userId]?.isLogsPublic ?? false,
    updatedAt: new Date().toISOString(),
  };
  writeAllProfileExtras(map);
}

export function saveUserProfileExtras(
  userId: string,
  patch: Partial<Omit<StoredUserProfileExtras, 'userId' | 'updatedAt'>>,
): StoredUserProfileExtras {
  const map = readAllProfileExtras();
  const existing = map[userId];
  const next: StoredUserProfileExtras = {
    userId,
    name: patch.name !== undefined ? patch.name : existing?.name,
    avatar: patch.avatar !== undefined ? patch.avatar : existing?.avatar,
    affiliationLabel:
      patch.affiliationLabel !== undefined
        ? patch.affiliationLabel
        : existing?.affiliationLabel,
    organizations:
      patch.organizations !== undefined
        ? patch.organizations
        : existing?.organizations,
    skills: patch.skills ?? existing?.skills ?? { ...DEFAULT_CLIMBING_SKILLS },
    isLogsPublic:
      patch.isLogsPublic !== undefined
        ? patch.isLogsPublic
        : (existing?.isLogsPublic ?? false),
    publicLogsSnapshot:
      patch.publicLogsSnapshot !== undefined
        ? patch.publicLogsSnapshot
        : existing?.publicLogsSnapshot,
    updatedAt: new Date().toISOString(),
  };

  map[userId] = next;
  writeAllProfileExtras(map);
  return next;
}

function readAllLogPhotos(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOG_PHOTO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, string>;
  } catch {
    return {};
  }
}

export function getLogLocalPhoto(logId: string): string | null {
  if (!logId) return null;
  const map = readAllLogPhotos();
  return map[logId] ?? null;
}

export function saveLogLocalPhoto(
  logId: string,
  dataUrl: string | null,
): void {
  if (typeof window === 'undefined' || !logId) return;
  try {
    const map = readAllLogPhotos();
    if (!dataUrl) {
      delete map[logId];
    } else {
      map[logId] = dataUrl;
    }
    window.localStorage.setItem(LOG_PHOTO_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveLogPhotoUrl(
  log: Pick<ClimbingLog, 'id' | 'photoUrl'>,
): string | null {
  return getLogLocalPhoto(log.id) || log.photoUrl || null;
}

export interface ResolvedPublicProfile {
  userId: string;
  name: string;
  avatar: string | null;
  affiliationLabel?: string;
  organizations: UserOrganizationBadge[];
  skills: UserClimbingSkills | null;
  isLogsPublic: boolean;
  publicLogs: ClimbingLog[];
}

export function resolvePublicUserProfile(userId: string): ResolvedPublicProfile | null {
  const stored = getUserProfileExtras(userId);
  const posts = listCommunityPosts();

  let fallbackName: string | undefined;
  let fallbackAvatar: string | null | undefined;
  let fallbackAffiliation: string | undefined;

  for (const post of posts) {
    if (post.authorId === userId) {
      fallbackName = post.authorName;
      fallbackAvatar = post.authorAvatar ?? null;
      fallbackAffiliation = post.authorAffiliation;
      break;
    }
    const matchedComment = post.comments.find((c) => c.authorId === userId);
    if (matchedComment) {
      fallbackName = matchedComment.authorName;
      fallbackAvatar = matchedComment.authorAvatar ?? null;
      fallbackAffiliation = matchedComment.authorAffiliation;
      break;
    }
  }

  if (!stored && !fallbackName) {
    return null;
  }

  const isLogsPublic = stored?.isLogsPublic ?? false;
  const rawLogs = isLogsPublic ? (stored?.publicLogsSnapshot ?? []) : [];
  const publicLogs = rawLogs.map((log) => ({
    ...log,
    photoUrl: resolveLogPhotoUrl(log),
  }));

  return {
    userId,
    name: stored?.name ?? fallbackName ?? '알 수 없는 사용자',
    avatar: stored?.avatar !== undefined ? stored.avatar : (fallbackAvatar ?? null),
    affiliationLabel: stored?.affiliationLabel ?? fallbackAffiliation,
    organizations: stored?.organizations ?? [],
    skills: stored?.skills ?? null,
    isLogsPublic,
    publicLogs,
  };
}

function formatExperienceBadge(rawYears?: string): string | null {
  const trimmed = (rawYears ?? '').trim();
  if (!trimmed) return null;
  const withoutPrefix = trimmed.replace(/^경력\s*/i, '').trim();
  if (!withoutPrefix) return null;
  if (withoutPrefix.includes('년') || withoutPrefix.includes('개월')) {
    return `경력 ${withoutPrefix}`;
  }
  return `경력 ${withoutPrefix}년`;
}

export function formatBelayAndExperienceSummary(
  skills?: UserClimbingSkills | null,
  fallbackLabel = '빌레이 미설정',
): string {
  let belayLabel = fallbackLabel;

  if (skills) {
    if (skills.leadBelay === '능숙' || skills.leadBelay === '미숙') {
      belayLabel = `선등 빌레이 ${skills.leadBelay}`;
    } else if (
      skills.followBelay === '능숙' ||
      skills.followBelay === '미숙'
    ) {
      belayLabel = `후등 빌레이 ${skills.followBelay}`;
    }
  }

  const expLabel = formatExperienceBadge(skills?.experienceYears);
  return expLabel ? `${belayLabel} · ${expLabel}` : belayLabel;
}

export function getClimbingBadgeSummary(
  userId: string,
  fallbackLabel = '빌레이 미설정',
): string {
  const stored = getUserProfileExtras(userId);
  return formatBelayAndExperienceSummary(stored?.skills, fallbackLabel);
}
