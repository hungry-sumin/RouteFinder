import type { ClimbingGroup } from '../types';

export const COMMUNITY_CATEGORIES = [
  '전체',
  '모집해요',
  '질문해요',
  '일상 나눠요',
  '등반 공유해요',
] as const;

export type CommunityCategory = (typeof COMMUNITY_CATEGORIES)[number];

export interface GroupPresentationMeta {
  category: Exclude<CommunityCategory, '전체'>;
  regionHint: string | null;
  cleanDescription: string;
}

const META_LINE_REGEX = /^\[([^\]]+)\]\s*/;

export function formatDescriptionWithMeta(
  category: Exclude<CommunityCategory, '전체'>,
  region: string,
  description: string,
): string {
  const trimmed = description.trim();
  const regionPart = region && region !== '전체' ? ` · ${region}` : '';
  const prefix = `[${category}${regionPart}]`;
  return trimmed ? `${prefix} ${trimmed}` : prefix;
}

export function extractGroupMeta(group: ClimbingGroup): GroupPresentationMeta {
  const rawDesc = group.description ?? '';
  const metaMatch = rawDesc.match(META_LINE_REGEX);
  let category: Exclude<CommunityCategory, '전체'> = '모집해요';
  let regionHint: string | null = null;
  let cleanDescription = rawDesc;

  if (metaMatch) {
    const inside = metaMatch[1];
    const [rawCat, rawReg] = inside.split('·').map((s) => s.trim());
    if (
      rawCat === '모집해요' ||
      rawCat === '질문해요' ||
      rawCat === '일상 나눠요' ||
      rawCat === '등반 공유해요'
    ) {
      category = rawCat;
    }
    if (rawReg) {
      regionHint = rawReg;
    }
    cleanDescription = rawDesc.slice(metaMatch[0].length).trim();
    return { category, regionHint, cleanDescription };
  }

  const combined = `${group.title} ${rawDesc}`.toLowerCase();
  if (combined.includes('질문') || combined.includes('문의') || combined.includes('?')) {
    category = '질문해요';
  } else if (combined.includes('일상') || combined.includes('잡담')) {
    category = '일상 나눠요';
  } else if (
    combined.includes('공유') ||
    combined.includes('후기') ||
    combined.includes('완등')
  ) {
    category = '등반 공유해요';
  }

  return { category, regionHint, cleanDescription };
}
