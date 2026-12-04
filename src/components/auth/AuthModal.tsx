import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AuthState } from '../../hooks/useAuth';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  auth: AuthState;
}

export function AuthModal({ open, onClose, auth }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setNotice(null);
    setSubmitting(true);

    if (mode === 'login') {
      const { error } = await auth.signInWithEmail(email, password);
      setSubmitting(false);
      if (error) {
        setFormError(error);
        return;
      }
      onClose();
      return;
    }

    if (!nickname.trim()) {
      setSubmitting(false);
      setFormError('닉네임을 입력해 주세요.');
      return;
    }

    const { error } = await auth.signUpWithEmail(email, password, nickname);
    setSubmitting(false);
    if (error) {
      setFormError(error);
      return;
    }
    setNotice('회원가입 요청이 완료되었습니다. 이메일 인증 설정에 따라 메일함을 확인해 주세요.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'login' ? 'Routefinder 로그인' : 'Routefinder 회원가입'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!auth.isConfigured && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <code>.env</code> 파일에 <code>VITE_SUPABASE_URL</code>과{' '}
            <code>VITE_SUPABASE_ANON_KEY</code>를 설정하면 로그인 및 실시간 DB 기능이 활성화됩니다.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                닉네임
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="예: 인수봉다람쥐"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700">
              이메일
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="climber@example.com"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              비밀번호
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="6자 이상"
              minLength={6}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              required
            />
          </div>

          {formError && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </p>
          )}
          {notice && (
            <p className="rounded-lg bg-teal-50 px-3 py-2 text-xs text-teal-800">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !auth.isConfigured}
            className="w-full rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? '처리 중...'
              : mode === 'login'
                ? '로그인'
                : '회원가입'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-slate-500">
          {mode === 'login' ? (
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFormError(null);
                setNotice(null);
              }}
              className="font-medium text-teal-700 hover:underline"
            >
              계정이 없으신가요? 회원가입
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
                setNotice(null);
              }}
              className="font-medium text-teal-700 hover:underline"
            >
              이미 계정이 있으신가요? 로그인
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
