export type PostCategory =
  | '크루 구해요'
  | '궁금해요'
  | '일상 나눠요'
  | '등반 공유해요'
  | '기타';

export type CommunityFilterTab =
  | '전체'
  | '모집해요'
  | '질문해요'
  | '일상 나눠요'
  | '등반 공유해요';

export type PostVisibility = '전체' | '내가 속한 단체 전체' | '내가 속한 단체';

export interface PostFormatting {
  fontSize: 'sm' | 'base' | 'lg';
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
}

export interface CommunityReport {
  userId: string;
  reason: string;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  parentId: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
  likedUserIds?: string[];
  reportedByUserIds: string[];
  reports?: CommunityReport[];
}

export interface CommunityPost {
  id: string;
  title: string;
  content: string;
  category: PostCategory;
  visibility: PostVisibility;
  targetGroupIds: string[];
  formatting: PostFormatting;
  imageDataUrl?: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
  likedUserIds: string[];
  comments: CommunityComment[];
  reportedByUserIds: string[];
  reports?: CommunityReport[];
  createdAt: string;
  updatedAt: string;
}

export const POST_CATEGORIES: readonly PostCategory[] = [
  '크루 구해요',
  '궁금해요',
  '일상 나눠요',
  '등반 공유해요',
  '기타',
];

export const COMMUNITY_FILTER_TABS: readonly CommunityFilterTab[] = [
  '전체',
  '모집해요',
  '질문해요',
  '일상 나눠요',
  '등반 공유해요',
];

export const POST_VISIBILITIES: readonly PostVisibility[] = [
  '전체',
  '내가 속한 단체 전체',
  '내가 속한 단체',
];

export const REPORT_REASONS = [
  '스팸 / 광고성 게시물',
  '욕설 / 비방 / 혐오 표현',
  '잘못된 등반 안전 정보',
  '개인정보 노출 / 기타',
] as const;

const STORAGE_KEY = 'routefinder_community_posts_v1';

const SEED_POSTS: CommunityPost[] = [
  {
    id: 'seed-post-1',
    title: '자운암장 낙석 조심하세요',
    content:
      '오늘 오전 자운암장 어프로치 구간에서 작은 낙석이 있었습니다. 헬멧 꼭 착용하시고 빌레이 보실 때 머리 위 확인하세요! #북한산인수봉 방문하시는 분들도 해빙기 낙석 주의하시기 바랍니다.',
    category: '궁금해요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-1',
    authorName: '산악안전지킴이',
    authorTier: '[최강 선등자]',
    authorAffiliation: '<북한산산악회>',
    likedUserIds: Array.from({ length: 24 }, (_, i) => `seed-like-${i}`),
    comments: [
      {
        id: 'seed-cmt-1',
        postId: 'seed-post-1',
        parentId: null,
        authorId: 'seed-user-2',
        authorName: '주말리드러',
        authorTier: '[우수 빌레이어]',
        authorAffiliation: '<수도권클라이밍>',
        content: '좋은 정보 감사합니다! 이번 주 주말에 헬멧 꼭 챙겨가야겠네요.',
        createdAt: '2026-12-05T09:30:00Z',
        likedUserIds: ['seed-user-1'],
        reportedByUserIds: [],
      },
      {
        id: 'seed-cmt-2',
        postId: 'seed-post-1',
        parentId: 'seed-cmt-1',
        authorId: 'seed-user-1',
        authorName: '산악안전지킴이',
        authorTier: '[최강 선등자]',
        authorAffiliation: '<북한산산악회>',
        content: '네, 즐겁고 안전한 등반 되세요!',
        createdAt: '2026-12-05T09:45:00Z',
        likedUserIds: [],
        reportedByUserIds: [],
      },
    ],
    reportedByUserIds: [],
    createdAt: '2026-12-05T09:00:00Z',
    updatedAt: '2026-12-05T09:00:00Z',
  },
  {
    id: 'seed-post-2',
    title: '4/25 삼성산 숨은암장 등반 가실 분',
    content:
      '선등 빌레이 가능자가 주변에 없어서 글 올립니다. 저도 선등 빌레이 볼 수 있습니다.\n가능하신 분 개인 메신저나 댓글로 연락주시면 답변드리겠습니다.\n\n등반지 정보 첨부합니다. #숨은암장 #북한산인수봉',
    category: '크루 구해요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-3',
    authorName: '아주대클라이머',
    authorTier: '[최강 선등자]',
    authorAffiliation: '<아주대산악부>',
    likedUserIds: ['seed-like-a', 'seed-like-b', 'seed-like-c'],
    comments: [
      {
        id: 'seed-cmt-3',
        postId: 'seed-post-2',
        parentId: null,
        authorId: 'seed-user-4',
        authorName: '수원클라이머',
        authorTier: '[우수 빌레이어]',
        authorAffiliation: '<아주대산악부>',
        content: '안녕하세요. 빌레이 가능하여 연락드립니다.',
        createdAt: '2026-12-05T08:10:00Z',
        likedUserIds: ['seed-user-3'],
        reportedByUserIds: [],
      },
      {
        id: 'seed-cmt-4',
        postId: 'seed-post-2',
        parentId: 'seed-cmt-3',
        authorId: 'seed-user-3',
        authorName: '아주대클라이머',
        authorTier: '[최강 선등자]',
        authorAffiliation: '<아주대산악부>',
        content: '안녕하세요! 메신저로 개인 연락 드렸습니다.\n연락 주셔서 감사합니다.',
        createdAt: '2026-12-05T08:25:00Z',
        likedUserIds: [],
        reportedByUserIds: [],
      },
    ],
    reportedByUserIds: [],
    createdAt: '2026-12-05T08:00:00Z',
    updatedAt: '2026-12-05T08:00:00Z',
  },
  {
    id: 'seed-post-3',
    title: '오늘 #더클라임연남 첫 V4 완등했습니다!',
    content:
      '두 달 동안 안 풀리던 다이내믹 코디 문제 드디어 완등했어요. 발 스텝 위치를 조금 낮추니까 바로 잡히네요.',
    category: '일상 나눠요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-5',
    authorName: '연남볼더러',
    authorTier: '[실내 볼더러]',
    authorAffiliation: '<연남크루>',
    likedUserIds: ['seed-like-1', 'seed-like-2'],
    comments: [],
    reportedByUserIds: [],
    createdAt: '2026-12-04T20:00:00Z',
    updatedAt: '2026-12-04T20:00:00Z',
  },
  {
    id: 'seed-post-4',
    title: '입문용 암벽화 다운사이징 어느 정도가 좋을까요?',
    content:
      '실내 볼더링 위주로 3개월째 다니고 있는데 두 번째 암벽화는 정사이즈 대비 5mm 정도 작게 신어도 괜찮을까요?',
    category: '궁금해요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-6',
    authorName: '초보등반가',
    authorTier: '[입문 클라이머]',
    authorAffiliation: '<자유등반>',
    likedUserIds: ['seed-like-1'],
    comments: [],
    reportedByUserIds: [],
    createdAt: '2026-12-04T15:00:00Z',
    updatedAt: '2026-12-04T15:00:00Z',
  },
  {
    id: 'seed-post-5',
    title: '#선운산투구바위 원정 등반 루트 컨디션 공유',
    content:
      '어제 #선운산투구바위 다녀왔는데 바위 표면이 바짝 말라 있어 마찰력이 아주 좋았습니다. 그늘 구간은 조금 쌀쌀하니 경량 패딩 챙기세요.',
    category: '등반 공유해요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-7',
    authorName: '투구마스터',
    authorTier: '[리드 클라이머]',
    authorAffiliation: '<전라원정대>',
    likedUserIds: ['seed-like-1', 'seed-like-2'],
    comments: [],
    reportedByUserIds: [],
    createdAt: '2026-12-03T18:00:00Z',
    updatedAt: '2026-12-03T18:00:00Z',
  },
  {
    id: 'seed-post-6',
    title: '평일 저녁 #간현암 리드 파트너 구합니다',
    content:
      '수요일 저녁 또는 금요일 오전 #간현암 5.10~5.11 루트 함께 등반하실 분 찾습니다.',
    category: '크루 구해요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-8',
    authorName: '섬강클라이머',
    authorTier: '[우수 빌레이어]',
    authorAffiliation: '<강원리드>',
    likedUserIds: [],
    comments: [],
    reportedByUserIds: [],
    createdAt: '2026-12-02T14:00:00Z',
    updatedAt: '2026-12-02T14:00:00Z',
  },
  {
    id: 'seed-post-7',
    title: '초크백 세탁 주기 다들 어떻게 하시나요?',
    content:
      '액체 초크랑 가루 초크 같이 쓰다 보니 안쪽이 금방 뭉치는데 세탁기 돌려도 괜찮나요?',
    category: '일상 나눠요',
    visibility: '전체',
    targetGroupIds: [],
    formatting: {
      fontSize: 'base',
      bold: false,
      italic: false,
      underline: false,
      align: 'left',
    },
    authorId: 'seed-user-9',
    authorName: '초크요정',
    authorTier: '[입문 클라이머]',
    authorAffiliation: '<자유등반>',
    likedUserIds: [],
    comments: [],
    reportedByUserIds: [],
    createdAt: '2026-12-01T11:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
  },
];

function readPosts(): CommunityPost[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_POSTS));
      return SEED_POSTS;
    }
    const parsed = JSON.parse(raw) as CommunityPost[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SEED_POSTS;
    }
    return parsed;
  } catch {
    return SEED_POSTS;
  }
}

function writePosts(posts: CommunityPost[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
  } catch {
    // Ignore storage quota errors
  }
}

export function getShortCategoryLabel(category: PostCategory): string {
  switch (category) {
    case '크루 구해요':
      return '모집';
    case '궁금해요':
      return '질문';
    case '일상 나눠요':
      return '일상';
    case '등반 공유해요':
      return '등반';
    default:
      return '기타';
  }
}

export function matchesCommunityFilter(
  post: CommunityPost,
  filter: CommunityFilterTab,
): boolean {
  if (filter === '전체') return true;
  if (filter === '모집해요') return post.category === '크루 구해요';
  if (filter === '질문해요') return post.category === '궁금해요';
  if (filter === '일상 나눠요') return post.category === '일상 나눠요';
  if (filter === '등반 공유해요') return post.category === '등반 공유해요';
  return true;
}

export function canViewPost(
  post: CommunityPost,
  currentUserId: string | null,
  joinedGroupIds: Set<string>,
): boolean {
  if (post.visibility === '전체') return true;
  if (!currentUserId) return false;
  if (post.authorId === currentUserId) return true;

  if (post.visibility === '내가 속한 단체 전체') {
    return joinedGroupIds.size > 0;
  }

  return post.targetGroupIds.some((gid) => joinedGroupIds.has(gid));
}

export function isPopularPost(post: CommunityPost): boolean {
  return post.likedUserIds.length + post.comments.length >= 10;
}

export function listCommunityPosts(): CommunityPost[] {
  return [...readPosts()].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function getCommunityPostById(postId: string): CommunityPost | null {
  return readPosts().find((p) => p.id === postId) ?? null;
}

export function createCommunityPost(input: {
  title: string;
  content: string;
  category: PostCategory;
  visibility: PostVisibility;
  targetGroupIds: string[];
  formatting: PostFormatting;
  imageDataUrl?: string | null;
  authorId: string;
  authorName: string;
  authorAvatar?: string | null;
  authorTier?: string;
  authorAffiliation?: string;
}): CommunityPost {
  const now = new Date().toISOString();
  const created: CommunityPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    content: input.content.trim(),
    category: input.category,
    visibility: input.visibility,
    targetGroupIds:
      input.visibility === '내가 속한 단체' ? input.targetGroupIds : [],
    formatting: input.formatting,
    imageDataUrl: input.imageDataUrl ?? null,
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatar: input.authorAvatar ?? null,
    authorTier: input.authorTier ?? '[클라이머]',
    authorAffiliation: input.authorAffiliation ?? '<루트파인더>',
    likedUserIds: [],
    comments: [],
    reportedByUserIds: [],
    reports: [],
    createdAt: now,
    updatedAt: now,
  };

  const posts = readPosts();
  writePosts([created, ...posts]);
  return created;
}

export function updateCommunityPost(
  postId: string,
  userId: string,
  patch: Partial<
    Pick<
      CommunityPost,
      | 'title'
      | 'content'
      | 'category'
      | 'visibility'
      | 'targetGroupIds'
      | 'formatting'
      | 'imageDataUrl'
    >
  >,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1 || posts[idx].authorId !== userId) return null;

  const updated: CommunityPost = {
    ...posts[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  posts[idx] = updated;
  writePosts(posts);
  return updated;
}

export function deleteCommunityPost(postId: string, userId: string): boolean {
  const posts = readPosts();
  const target = posts.find((p) => p.id === postId);
  if (!target || target.authorId !== userId) return false;
  writePosts(posts.filter((p) => p.id !== postId));
  return true;
}

export function toggleCommunityPostLike(
  postId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const current = posts[idx];
  const exists = current.likedUserIds.includes(userId);
  const nextLikes = exists
    ? current.likedUserIds.filter((id) => id !== userId)
    : [...current.likedUserIds, userId];

  posts[idx] = { ...current, likedUserIds: nextLikes };
  writePosts(posts);
  return posts[idx];
}

export function addCommunityComment(
  postId: string,
  input: {
    parentId: string | null;
    authorId: string;
    authorName: string;
    authorAvatar?: string | null;
    authorTier?: string;
    authorAffiliation?: string;
    content: string;
  },
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const newComment: CommunityComment = {
    id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    postId,
    parentId: input.parentId,
    authorId: input.authorId,
    authorName: input.authorName,
    authorAvatar: input.authorAvatar ?? null,
    authorTier: input.authorTier ?? '[우수 빌레이어]',
    authorAffiliation: input.authorAffiliation ?? '<루트파인더>',
    content: input.content.trim(),
    createdAt: new Date().toISOString(),
    likedUserIds: [],
    reportedByUserIds: [],
    reports: [],
  };

  posts[idx] = {
    ...posts[idx],
    comments: [...posts[idx].comments, newComment],
  };
  writePosts(posts);
  return posts[idx];
}

export function toggleCommunityCommentLike(
  postId: string,
  commentId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId) return c;
      const likes = c.likedUserIds ?? [];
      const exists = likes.includes(userId);
      return {
        ...c,
        likedUserIds: exists
          ? likes.filter((id) => id !== userId)
          : [...likes, userId],
      };
    }),
  };
  writePosts(posts);
  return posts[idx];
}

export function updateCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
  content: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId || c.authorId !== userId) return c;
      return {
        ...c,
        content: content.trim(),
        updatedAt: new Date().toISOString(),
      };
    }),
  };
  writePosts(posts);
  return posts[idx];
}

export function deleteCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
): CommunityPost | null {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return null;

  const post = posts[idx];
  const target = post.comments.find((c) => c.id === commentId);
  if (!target) return null;
  if (target.authorId !== userId && post.authorId !== userId) return null;

  posts[idx] = {
    ...post,
    comments: post.comments.filter(
      (c) => c.id !== commentId && c.parentId !== commentId,
    ),
  };
  writePosts(posts);
  return posts[idx];
}

export function reportCommunityPost(
  postId: string,
  userId: string,
  reason = '기타',
): { post: CommunityPost | null; alreadyReported: boolean } {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return { post: null, alreadyReported: false };

  if (posts[idx].reportedByUserIds.includes(userId)) {
    return { post: posts[idx], alreadyReported: true };
  }

  posts[idx] = {
    ...posts[idx],
    reportedByUserIds: [...posts[idx].reportedByUserIds, userId],
    reports: [
      ...(posts[idx].reports ?? []),
      { userId, reason, createdAt: new Date().toISOString() },
    ],
  };
  writePosts(posts);
  return { post: posts[idx], alreadyReported: false };
}

export function reportCommunityComment(
  postId: string,
  commentId: string,
  userId: string,
  reason = '기타',
): { post: CommunityPost | null; alreadyReported: boolean } {
  const posts = readPosts();
  const idx = posts.findIndex((p) => p.id === postId);
  if (idx === -1) return { post: null, alreadyReported: false };

  const target = posts[idx].comments.find((c) => c.id === commentId);
  if (!target) return { post: posts[idx], alreadyReported: false };
  if (target.reportedByUserIds.includes(userId)) {
    return { post: posts[idx], alreadyReported: true };
  }

  posts[idx] = {
    ...posts[idx],
    comments: posts[idx].comments.map((c) => {
      if (c.id !== commentId) return c;
      return {
        ...c,
        reportedByUserIds: [...c.reportedByUserIds, userId],
        reports: [
          ...(c.reports ?? []),
          { userId, reason, createdAt: new Date().toISOString() },
        ],
      };
    }),
  };
  writePosts(posts);
  return { post: posts[idx], alreadyReported: false };
}
