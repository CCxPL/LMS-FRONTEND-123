import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, CheckCircle2, ArrowRight, Loader } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import AuthShell, { CourseHiveBrand } from '../../components/common/AuthShell';
import { useToast } from '../../context/ToastContext';

const ForcePasswordChange: React.FC = () => {
  const { user, changePassword } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, text: '', color: '' };

    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    if (strength <= 2) return { strength, text: 'Weak', color: 'bg-red-500' };
    if (strength <= 3) return { strength, text: 'Fair', color: 'bg-yellow-500' };
    return { strength, text: 'Strong', color: 'bg-green-500' };
  };

  const passwordStrength = getPasswordStrength(newPassword);

  const getRoleDashboard = () => {
    switch (user?.role) {
      case 'super-admin': return '/super-admin/dashboard';
      case 'admin': return '/admin/dashboard';
      case 'teacher': return '/teacher/dashboard';
      case 'student': return '/student/dashboard';
      default: return '/login';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(isLoading)return;

    if (!oldPassword || !newPassword || !confirmPassword) {
      showToast('Please fill all fields', 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }

    if (newPassword.length < 12 || new TextEncoder().encode(newPassword).length > 72) {
      showToast('Password must be at least 12 characters and at most 72 UTF-8 bytes', 'error');
      return;
    }

    if (oldPassword === newPassword) {
      showToast('New password must be different from your current password', 'error');
      return;
    }

    setIsLoading(true);

    try {
      const success = await changePassword(oldPassword, newPassword);

      if (success) {
        showToast('Password changed successfully!', 'success');
        navigate(getRoleDashboard(), { replace: true });
      } else {
        showToast('Current password is incorrect', 'error');
      }
    } catch (error) {
      showToast('Failed to change password', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return <AuthShell variant="change">
    <CourseHiveBrand />
    <h1 className="text-3xl font-bold text-gray-900 mb-2">Change password</h1>
    <p className="text-gray-500 mb-6 text-sm">Welcome, {user?.name}. Set a new password to continue.</p>
    <div className="mb-5 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex gap-2 text-sm text-yellow-900"><AlertCircle className="w-5 h-5 shrink-0"/> Enter your current password, then choose a new one.</div>
          <form onSubmit={handleSubmit} className="space-y-3">

            {/* Current Password */}
            <div className="relative">
              <input
                type={showOldPassword ? 'text' : 'password'}
                placeholder="Current password" aria-label="Current password" autoComplete="current-password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full pl-3 pr-12 py-3 rounded-lg bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
                required
              />
              <button type="button" onClick={() => setShowOldPassword(!showOldPassword)} aria-label={showOldPassword?'Hide password':'Show password'} aria-pressed={showOldPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showOldPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* New Password */}
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                placeholder="New password (min 12 characters)" aria-label="New password" autoComplete="new-password" minLength={12}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-3 pr-12 py-3 rounded-lg bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
                required
              />
              <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} aria-label={showNewPassword?'Hide password':'Show password'} aria-pressed={showNewPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Password Strength */}
            {newPassword && (
              <div className="mt-1">
                <div className="flex items-center justify-between text-xs mb-0.5">
                  <span className="text-gray-500 text-[10px]">Strength</span>
                  <span className={`font-semibold text-[10px] ${passwordStrength.text === 'Weak' ? 'text-red-600' :
                    passwordStrength.text === 'Fair' ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>{passwordStrength.text}</span>
                </div>
                <div className="h-0.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className={`h-full ${passwordStrength.color} transition-all duration-300 rounded-full`}
                    style={{ width: `${(passwordStrength.strength / 5) * 100}%` }} />
                </div>
              </div>
            )}

            {/* Confirm Password */}
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Confirm new password" aria-label="Confirm new password" autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-3 pr-12 py-3 rounded-lg bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
                required
              />
              <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} aria-label={showConfirmPassword?'Hide password':'Show password'} aria-pressed={showConfirmPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>

            {confirmPassword && newPassword === confirmPassword && (
              <div className="flex items-center gap-1 text-green-600 text-[10px]">
                <CheckCircle2 className="w-2.5 h-2.5" />
                <span>Passwords match!</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-linear-to-r from-[#0081d1] to-[#0057a8] text-white py-2.5 rounded-lg shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed font-medium text-xs mt-4"
            >
              {isLoading ? (
                <><Loader className="animate-spin w-3.5 h-3.5" /> Updating...</>
              ) : (
                <><span>Change Password</span><ArrowRight className="w-3.5 h-3.5" /></>
              )}
            </button>
          </form>
  </AuthShell>;
};
export default ForcePasswordChange;
