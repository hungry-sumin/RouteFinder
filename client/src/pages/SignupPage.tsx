import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

interface SignupFormValues {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
}

export function SignupPage() {
  const { user, isConfigured, signUpWithEmail } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<SignupFormValues>();

  if (user) {
    return <Navigate to="/" replace />;
  }

  const onSubmit = async (values: SignupFormValues) => {
    setFormError(null);
    if (values.password !== values.passwordConfirm) {
      setFormError('비밀번호가 일치하지 않습니다.');
      return;
    }

    const { error } = await signUpWithEmail(
      values.email,
      values.password,
      values.name,
    );
    if (error) {
      setFormError(error);
      return;
    }
    toast.success('회원가입이 완료되었습니다. 로그인해 주세요.');
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rf-card p-6 sm:p-7">
        <h1 className="text-xl font-bold text-[var(--rf-text)]">
          이메일 회원가입
        </h1>
        <p className="mt-1 text-xs text-[var(--rf-text-muted)]">
          이메일과 비밀번호로 Routefinder 계정을 만드세요.
        </p>

        {!isConfigured && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            <code>client/.env</code>에 Supabase 공개 키가 설정되지 않았습니다.
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              이름 (닉네임)
            </label>
            <input
              type="text"
              {...register('name', { required: true })}
              placeholder="예: 인수봉클라이머"
              className="mt-1.5 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2.5 text-sm focus:border-[var(--rf-secondary)] focus:outline-none"
              required
            />
          </div>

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

          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              비밀번호 확인
            </label>
            <input
              type="password"
              {...register('passwordConfirm', { required: true, minLength: 6 })}
              placeholder="비밀번호 재입력"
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
            {isSubmitting ? '가입 처리 중...' : '회원가입'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[var(--rf-text-muted)]">
          이미 계정이 있으신가요?{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--rf-secondary)] hover:underline"
          >
            로그인
          </Link>
        </p>
      </div>
    </div>
  );
}
