import { ArrowRight, Compass, MapPin, Mountain, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const FEATURES = [
  {
    icon: MapPin,
    title: '전국 암장 탐색',
    description:
      '블로그와 SNS에 흩어진 자연암벽·실내볼더링·리드 암장 정보를 지역·난이도별로 통합 탐색합니다.',
    to: '/spots',
    cta: '암장 목록 보기',
  },
  {
    icon: Users,
    title: '동호인 커뮤니티 & 메신저',
    description:
      '함께 등반할 크루를 모집하고, 오른쪽 등반 메신저에서 #암장명 태그로 정보를 즉시 공유합니다.',
    to: '/community',
    cta: '커뮤니티 이동',
  },
  {
    icon: Compass,
    title: '개인 등반 기록',
    description:
      '완등 루트, 난이도, 컨디션 메모를 아카이빙해 나만의 등반 성장 기록을 관리합니다.',
    to: '/dashboard',
    cta: '내 등반 기록',
  },
];

export function HomePage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <section
        className="rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: 'var(--rf-secondary)',
          borderColor: 'var(--rf-border)',
          color: 'var(--rf-text-on-dark)',
        }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--rf-accent)]">
          <Mountain className="h-4 w-4" />
          <span>찾고, 모이고, 기록하다</span>
        </div>

        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          암벽등반가를 위한 올인원 커뮤니티, Routefinder
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--rf-text-on-dark)]/80">
          전국 암벽등반지 정보 탐색부터 소규모 크루 모집, 실시간{' '}
          <code>#태그</code> 채팅, 개인 완등 기록까지 한 화면에서 연결됩니다.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            to="/spots"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#1d201d] transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--rf-accent)' }}
          >
            <span>암장 목록 탐색하기</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            to="/community"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-medium text-[var(--rf-text-on-dark)] transition-colors hover:bg-white/10"
          >
            <span>커뮤니티 둘러보기</span>
          </Link>

          {!user && (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--rf-accent)]/60 px-4 py-2.5 text-sm font-medium text-[var(--rf-accent)] transition-colors hover:bg-white/5"
            >
              <span>이메일 로그인</span>
            </Link>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <article
              key={feature.title}
              className="rf-card flex flex-col justify-between p-5"
            >
              <div>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--rf-accent-soft)',
                    color: 'var(--rf-secondary)',
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-3.5 text-base font-bold text-[var(--rf-text)]">
                  {feature.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--rf-text-muted)]">
                  {feature.description}
                </p>
              </div>

              <div className="mt-4 border-t border-[var(--rf-border-subtle)]/70 pt-3">
                <Link
                  to={feature.to}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--rf-secondary)] hover:underline"
                >
                  <span>{feature.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
