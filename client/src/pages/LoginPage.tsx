import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

interface LoginFormValues {
  email: string;
  password: string;
}

export function LoginPage() {
  const { user, isConfigured, signInWithEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginFormValues>();

  if (user) {
    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname ?? '/';
    return <Navigate to={redirectTo} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    const { error } = await signInWithEmail(values.email, values.password);
    if (error) {
      setFormError(error);
      return;
    }
    toast.success('로그인되었습니다.');
    const redirectTo =
      (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname ?? '/';
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rf-card p-6 sm:p-7">
        <h1 className="text-xl font-bold text-[var(--rf-text)]">
          이메일 로그인
        </h1>
        <p className="mt-1 text-xs text-[var(--rf-text-muted)]">
          Routefinder 계정(이메일·비밀번호)으로 로그인하세요.
        </p>

        {!isConfigured && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <code>client/.env</code>에 Supabase 공개 키가 설정되지 않았습니다.
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              이메일
            </label>
            <input
              type="email"
              {...register('email', { required: true })}
              placeholder="climber@example.com"
              className="mt-1.5 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2.5 text-sm focus:border-[var(--rf-secondary)] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              비밀번호
            </label>
            <input
              type="password"
              {...register('password', { required: true, minLength: 6 })}
              placeholder="6자 이상 입력"
              className="mt-1.5 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2.5 text-sm focus:border-[var(--rf-secondary)] focus:outline-none"
              required
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !isConfigured}
            className="w-full rounded-xl py-2.5 text-sm font-semibold text-[var(--rf-text-on-dark)] transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{ backgroundColor: 'var(--rf-secondary)' }}
          >
            {isSubmitting ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--rf-text-muted)]">
          계정이 없으신가요?{' '}
          <Link
            to="/signup"
            className="font-semibold text-[var(--rf-secondary)] hover:underline"
          >
            회원가입
          </Link>
        </p>
      </div>
    </div>
  );
}
