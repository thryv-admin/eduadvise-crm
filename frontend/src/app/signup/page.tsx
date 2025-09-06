"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authAPI, auth } from '@/lib/api';
import '../auth/styles.css';
import './signup-styles.css';

interface FormData {
  firstName: string;
  lastName: string;
  email: string;
  usernameEmail: string;
  password: string;
  confirmPassword: string;
}

const SignUp: React.FC = () => {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    firstName: '',
    lastName: '',
    email: '',
    usernameEmail: '',
    password: '',
    confirmPassword: ''
  });
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [isResendDisabled, setIsResendDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailChecked, setEmailChecked] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(timer => timer - 1);
      }, 1000);
    } else {
      setIsResendDisabled(false);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
    
    // Reset email checked status when user changes them
    if (name === 'usernameEmail') setEmailChecked(false);
    if (name === 'email') setEmailVerified(false);
  };

  const checkEmailAvailability = async () => {
    if (!formData.usernameEmail) return;
    
    try {
      setLoading(true);
      await authAPI.checkEmail({ email: formData.usernameEmail });
      setEmailChecked(true);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Email is already registered');
      setEmailChecked(false);
    } finally {
      setLoading(false);
    }
  };

  const checkEmailForOTP = async () => {
    if (!formData.email) return;
    
    try {
      setLoading(true);
      await authAPI.checkEmail({ email: formData.email });
      setEmailVerified(true);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Email is already registered');
      setEmailVerified(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    if (!formData.email) {
      setError('Please enter an email address');
      return;
    }

    if (!emailVerified) {
      await checkEmailForOTP();
      if (!emailVerified) return;
    }

    try {
      setLoading(true);
      await authAPI.sendOTP({ email: formData.email });
      setOtpSent(true);
      setOtpTimer(600); // 10 minutes
      setIsResendDisabled(true);
      setError('');
    } catch (err: any) {
      console.error('Send OTP error:', err);
      setError(err.message || 'Failed to send OTP. Please check your email and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setLoading(true);
      await authAPI.resendOTP({ email: formData.email });
      setOtpTimer(600);
      setIsResendDisabled(true);
      setError('');
    } catch (err: any) {
      console.error('Resend OTP error:', err);
      setError(err.message || 'Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      setError('Please enter the OTP');
      return;
    }

    try {
      setLoading(true);
      await authAPI.verifyOTP({ 
        email: formData.email, 
        otp 
      });
      setOtpVerified(true);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.firstName || !formData.lastName || !formData.email) {
        setError('Please fill all required fields');
        return;
      }
      if (!otpVerified) {
        setError('Please verify your email with OTP');
        return;
      }
    }
    setCurrentStep(prev => prev + 1);
    setError(''); // Clear error when moving to next step
  };

  const handlePrevious = () => {
    setCurrentStep(prev => prev - 1);
    setError(''); // Clear error when moving to previous step
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match!");
      return;
    }

    if (!emailChecked) {
      await checkEmailAvailability();
      if (!emailChecked) return;
    }

    try {
      setLoading(true);
      const response = await authAPI.signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        usernameEmail: formData.usernameEmail,
        email: formData.email,
        password: formData.password
      });

      // Save authentication data
      auth.saveAuth(response.token, response.user);

      // Redirect to student dashboard
      router.push('/student-dashboard');

    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const renderStep1 = () => (
    <>
      <h1 className="signin-title">Personal Information</h1>
      <p className="signin-subtitle">Step 1 of 2</p>
      
      <div className="signin-form-fields">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="input-row">
          <div className="input-group half-width">
            <label htmlFor="firstName" className="input-label">
              First Name *
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              value={formData.firstName}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Enter first name"
              required
              disabled={loading}
            />
          </div>
          
          <div className="input-group half-width">
            <label htmlFor="lastName" className="input-label">
              Last Name *
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Enter last name"
              required
              disabled={loading}
            />
          </div>
        </div>

        <div className="input-group">
          <label htmlFor="email" className="input-label">
            Email Address *
          </label>
          <div className="phone-input-container">
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="input-field phone-input"
              placeholder="Enter your email address"
              required
              disabled={otpVerified || loading}
            />
            {!otpSent && !otpVerified && (
              <button 
                type="button" 
                onClick={handleSendOtp}
                className="otp-button send-otp"
                disabled={!formData.email || loading}
              >
                {loading ? 'Checking...' : 'Send OTP'}
              </button>
            )}
          </div>
        </div>

        {otpSent && !otpVerified && (
          <div className="otp-section">
            <div className="input-group">
              <label htmlFor="otp" className="input-label">
                Enter OTP
              </label>
              <div className="otp-input-container">
                <input
                  type="text"
                  id="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="input-field otp-input"
                  placeholder="123456"
                  maxLength={6}
                  disabled={loading}
                />
                <button 
                  type="button" 
                  onClick={handleVerifyOtp}
                  className="otp-button verify-otp"
                  disabled={!otp || loading}
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </div>
            
            <div className="otp-actions">
              {otpTimer > 0 && (
                <div className="otp-timer">
                  OTP expires in: {formatTime(otpTimer)}
                </div>
              )}
              <button 
                type="button" 
                onClick={handleResendOtp}
                className="resend-otp"
                disabled={isResendDisabled || loading}
              >
                {loading ? 'Sending...' : isResendDisabled ? `Resend in ${formatTime(otpTimer)}` : 'Resend OTP'}
              </button>
            </div>
          </div>
        )}

        {otpVerified && (
          <div className="verification-success">
            ✓ Email verified successfully!
          </div>
        )}

        <button 
          type="button" 
          onClick={handleNext}
          className="signin-button next-button"
          disabled={!otpVerified || loading}
        >
          Next Step →
        </button>
      </div>
    </>
  );

  const renderStep2 = () => (
    <>
      <h1 className="signin-title">Account Details</h1>
      <p className="signin-subtitle">Step 2 of 2</p>
      
      <form onSubmit={handleSubmit} className="signin-form-fields">
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="input-group">
          <label htmlFor="usernameEmail" className="input-label">
            Username/Email *
          </label>
          <div className="email-input-container">
            <input
              type="text"
              id="usernameEmail"
              name="usernameEmail"
              value={formData.usernameEmail}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Enter username or email"
              required
              disabled={loading}
            />
            {formData.usernameEmail && formData.usernameEmail.includes('@') && !emailChecked && (
              <button 
                type="button" 
                onClick={checkEmailAvailability}
                className="otp-button send-otp"
                disabled={loading}
              >
                {loading ? 'Checking...' : 'Check Email'}
              </button>
            )}
          </div>
          {emailChecked && formData.usernameEmail.includes('@') && (
            <div className="verification-success">
              ✓ Email is available!
            </div>
          )}
        </div>
        
        <div className="input-group">
          <label htmlFor="password" className="input-label">
            Password *
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleInputChange}
            className="input-field"
            placeholder="Create a password (min. 6 characters)"
            required
            minLength={6}
            disabled={loading}
          />
        </div>

        <div className="input-group">
          <label htmlFor="confirmPassword" className="input-label">
            Confirm Password *
          </label>
          <input
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleInputChange}
            className="input-field"
            placeholder="Confirm your password"
            required
            minLength={6}
            disabled={loading}
          />
        </div>
        
        <div className="form-options">
          <label className="checkbox-container">
            <input type="checkbox" className="checkbox" required disabled={loading} />
            <span className="checkmark"></span>
            I agree to the Terms & Conditions
          </label>
        </div>
        
        <div className="step-buttons">
          <button 
            type="button" 
            onClick={handlePrevious}
            className="signin-button secondary-button"
            disabled={loading}
          >
            ← Previous
          </button>
          
          <button 
            type="submit" 
            className="signin-button primary-button"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </div>
      </form>
    </>
  );

  return (
    <div className="signin-container">
      <div className="signin-form signup-form multi-step">
        <div className="logo-container">
          <Image 
            src="/edu-logo.svg.png" 
            alt="Edu Logo" 
            width={120} 
            height={120}
            className="signin-logo"
          />
        </div>
        
        <div className="step-indicator">
          <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>1</div>
          <div className="step-line"></div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>2</div>
        </div>
        
        {currentStep === 1 ? renderStep1() : renderStep2()}
        
        <div className="signin-footer">
          <p>Already have an account? <Link href="/auth" className="signup-link">Sign in</Link></p>
          <Link href="/" className="back-home">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignUp;
