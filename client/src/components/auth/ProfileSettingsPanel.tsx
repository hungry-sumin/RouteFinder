import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, KeyRound, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { deactivateMyAccount, updateMyProfile } from '../../services/authApi';
import { extractErrorMessage } from '../../utils/errorMessage';

const DEACTIVATE_CONFIRM_TEXT = '계정 비활성화';

export function ProfileSettingsPanel() {
  const { user, refreshUser, signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [confirmText, setConfirmText] = useState('');
  const [deactivating, setDeactivating] = useState(false);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedAvatar = avatar.trim();
    if (trimmedAvatar && !trimmedAvatar.startsWith('https://')) {
      toast.error('아바타 URL은 https:// 로 시작해야 합니다.');
      return;
    }

    setSavingProfile(true);
    try {
      await updateMyProfile({
        name: name.trim(),
        avatar: trimmedAvatar || null,
      });
      await refreshUser();
      toast.success('프로필이 수정되었습니다.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      toast.error('Supabase 인증이 설정되지 않았습니다.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('새 비밀번호가 일치하지 않습니다.');
      return;
    }

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);

    if (error) {
      toast.error(error.message);
      return;
    }

    setNewPassword('');
    setConfirmPassword('');
    toast.success('비밀번호가 변경되었습니다.');
  };

  const handleDeactivateAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (confirmText.trim() !== DEACTIVATE_CONFIRM_TEXT) {
      toast.error(
        `확인 문구('${DEACTIVATE_CONFIRM_TEXT}')를 정확히 입력해 주세요.`,
      );
      return;
    }

    setDeactivating(true);
    try {
      await deactivateMyAccount();
      await signOut();
      queryClient.clear();
      toast.info('계정이 비활성화되어 로그아웃되었습니다.');
      navigate('/');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSaveProfile} className="rf-card space-y-4 p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--rf-text)]">
          <User className="h-4 w-4 text-[var(--rf-secondary)]" />
          <span>프로필 수정</span>
        </h2>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            닉네임
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--rf-text)]">
            아바타 URL (https:// 선택)
          </label>
          <input
            type="url"
            value={avatar}
            onChange={(e) => setAvatar(e.target.value)}
            placeholder="https://example.com/avatar.png"
            className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--rf-text-on-dark)] disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {savingProfile ? '저장 중...' : '프로필 저장'}
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="rf-card space-y-4 p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--rf-text)]">
          <KeyRound className="h-4 w-4 text-[var(--rf-secondary)]" />
          <span>비밀번호 변경</span>
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              새 비밀번호 (6자 이상)
            </label>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--rf-text)]">
              새 비밀번호 확인
            </label>
            <input
              type="password"
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--rf-border-subtle)] bg-[var(--rf-surface-elevated)] px-3.5 py-2 text-sm"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="rounded-xl px-4 py-2 text-xs font-semibold text-[var(--rf-text-on-dark)] disabled:opacity-50"
          style={{ backgroundColor: 'var(--rf-secondary)' }}
        >
          {savingPassword ? '변경 중...' : '비밀번호 변경'}
        </button>
      </form>

      <form
        onSubmit={handleDeactivateAccount}
        className="space-y-3 rounded-2xl border-[1.5px] border-rose-700 bg-rose-50/80 p-5"
      >
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-rose-800">
          <AlertTriangle className="h-4 w-4" />
          <span>위험 구역 · 계정 비활성화</span>
        </h2>
        <p className="text-xs leading-relaxed text-rose-800/90">
          계정을 비활성화하면 즉시 로그아웃되며 기존 토큰은 차단됩니다. 계속하려면
          아래 입력란에 <strong>{DEACTIVATE_CONFIRM_TEXT}</strong>를 입력해
          주세요.
        </p>

        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={DEACTIVATE_CONFIRM_TEXT}
          className="w-full rounded-xl border border-rose-300 bg-white px-3.5 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={
            deactivating || confirmText.trim() !== DEACTIVATE_CONFIRM_TEXT
          }
          className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
        >
          {deactivating ? '처리 중...' : '계정 비활성화 실행'}
        </button>
      </form>
    </div>
  );
}
