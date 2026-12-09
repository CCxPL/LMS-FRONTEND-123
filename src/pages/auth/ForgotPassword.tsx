import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  ArrowLeft,
  Loader,
  CheckCircle,
} from 'lucide-react';

import AuthShell, { CourseHiveBrand } from '../../components/common/AuthShell';
import { forgotPasswordApi } from '../../api/authApi';

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    if(isLoading)return;

    setError('');

    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setError('Please enter your email address');
      return;
    }

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    try {
      setIsLoading(true);

      await forgotPasswordApi(cleanEmail);

      setIsSuccess(true);
    } catch (error) {
      console.error(
        'Forgot password request failed:',
        error
      );

      setError(
        'Failed to send reset link. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setIsSuccess(false);
    setEmail('');
    setError('');
  };

  const renderContent = () => {
    if (isSuccess) {
      return (
        <>
          <CourseHiveBrand />

          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3">
              Check Your Email
            </h1>

            <p className="text-gray-600 mb-2 text-sm">
              If an active account exists, a reset link will be sent to:
            </p>

            <p className="text-[#0081d1] font-semibold mb-6 text-sm sm:text-base break-all">
              {email}
            </p>

            <p className="text-gray-500 text-xs mb-8">
              The reset link is valid for one hour. Click the link to reset your password.
              If you don't see the email, check your spam folder.
            </p>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#0081d1] to-[#0057a8] text-white py-3.5 rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300 font-medium"
              >
                Back to Login
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="w-full text-sm text-gray-600 hover:text-[#0081d1] font-medium transition-all"
              >
                Didn't receive email? Try again
              </button>
            </div>
          </div>
        </>
      );
    }

    return (
      <>
        <CourseHiveBrand />

        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2 text-center">
          Forgot Password?
        </h1>

        <p className="text-gray-500 mb-8 text-sm text-center">
          Enter your email address and we'll send you a link
          to reset your password
        </p>

        {error && (
          <div role="alert" className="mb-5 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 text-center">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />

            <input
              type="email" aria-label="Email address" required
              name="email"
              autoComplete="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) =>
                setEmail(e.target.value)
              }
              className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-gray-50 border border-gray-200 focus:bg-white focus:border-[#0081d1] focus:ring-2 focus:ring-[#0081d1]/20 outline-none text-sm transition-all text-gray-900"
              style={{
                backgroundColor: '#f9fafb',
                color: '#000000',
              }}
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-[#0081d1] to-[#0057a8] text-white py-3.5 rounded-xl shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed font-medium"
          >
            {isLoading ? (
              <>
                <Loader className="animate-spin w-5 h-5" />
                Sending...
              </>
            ) : (
              <>Send Reset Link</>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#0081d1] font-medium transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </button>
        </div>
      </>
    );
  };

  return <AuthShell variant="forgot">{renderContent()}</AuthShell>;
};
export default ForgotPassword;
