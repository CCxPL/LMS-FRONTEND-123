import React, { useState } from 'react';
import { isAxiosError } from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

import {
  Mail,
  Lock,
  ArrowRight,
  Loader, Eye, EyeOff,
} from 'lucide-react';

import AuthShell, { CourseHiveBrand } from '../../components/common/AuthShell';
import DeviceConflictModal from '../../components/common/DeviceConflictModal';

const Login: React.FC = () => {
  const navigate = useNavigate();

  const {
    login,
    forceLogin,
    dismissDeviceConflict,
    deviceConflict,
    isLoading,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword,setShowPassword]=useState(false);
  const [error, setError] = useState('');
  const [forceLoading, setForceLoading] = useState(false);

  const handleLoginSuccess = () => {
    const storedUser = localStorage.getItem('lms_auth_user');

    if (!storedUser) {
      setError('Unable to load logged in user.');
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      if (user.mustChangePassword) {
        navigate('/force-password-change', {
          replace: true,
        });

        return;
      }

      navigate(`/${user.role}/dashboard`, {
        replace: true,
      });
    } catch (error) {
      console.error(
        'Failed to read logged in user:',
        error
      );

      setError(
        'Something went wrong while logging in.'
      );
    }
  };

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if(isLoading)return;

    setError('');

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setError('Please fill in all fields');
      return;
    }

    try {
      await login({
        email: cleanEmail,
        password,
      });

      handleLoginSuccess();
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 409 && err.response.data?.code === 'DEVICE_CONFLICT') {
        return;
      }

      if (isAxiosError(err)) {
        const status = err.response?.status;
        if (!err.response) setError('Unable to connect to the server. Please check your connection and try again.');
        else if (status === 401) setError('Invalid email or password. Check your credentials or use Forgot Password.');
        else if (status === 429) setError('Too many requests. Please try again later.');
        else if (status && status >= 500) setError('The server could not sign you in. Please try again later.');
        else setError('Unable to sign in. Please check your details and try again.');
      } else {
        setError('Unable to complete sign-in. Please refresh and try again.');
      }
    }
  };

  const handleForceLogin = async () => {
    setForceLoading(true);
    setError('');

    try {
      await forceLogin();

      handleLoginSuccess();
    } catch (error) {
      console.error(
        'Force login failed:',
        error
      );

      setError(
        'Force login failed. Please try again.'
      );
    } finally {
      setForceLoading(false);
    }
  };

  const renderLoginForm = () => (
    <>
      {error && (
        <div role="alert" className="mb-5 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 text-center">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {/* EMAIL */}
        <div className="relative">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />

          <input
            type="email" aria-label="Email address" required
            name="email"
            autoComplete="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
            className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
            style={{
              backgroundColor: '#f9fafb',
              color: '#000000',
            }}
          />
        </div>

        {/* PASSWORD */}
        <div className="relative">
          <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />

          <input
            type={showPassword?'text':'password'} aria-label="Password" required
            name="password"
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
            }}
            className="w-full pl-12 pr-12 py-3.5 rounded-xl bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
            style={{
              backgroundColor: '#f9fafb',
              color: '#000000',
            }}
          />
          <button type="button" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500">{showPassword?<EyeOff className="w-5 h-5"/>:<Eye className="w-5 h-5"/>}</button>
        </div>

        {/* FORGOT PASSWORD */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() =>
              navigate('/forgot-password')
            }
            className="text-sm text-[#0081d1] hover:text-[#0057a8] font-medium hover:underline transition-all"
          >
            Forgot Password?
          </button>
        </div>

        {/* LOGIN BUTTON */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#0081d1] to-[#0057a8] text-white py-3.5 rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed font-medium"
        >
          {isLoading ? (
            <>
              <Loader className="animate-spin w-5 h-5" />
              Signing in...
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
      </form>
    </>
  );

  return <AuthShell variant="login">
      {deviceConflict && <DeviceConflictModal onForceLogin={handleForceLogin} onCancel={dismissDeviceConflict} isLoading={forceLoading} />}
      <CourseHiveBrand />
      <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">Welcome Back</h1>
      <p className="text-gray-500 mb-8 text-sm text-center">Sign in to continue your learning journey</p>
      {renderLoginForm()}
  </AuthShell>;
};
export default Login;
