"use client";

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authAPI, auth } from '@/lib/api';
import './styles.css';

const SignIn: React.FC = () => {
  const router = useRouter();
  const [formData, setFormData] = useState({
    usernameEmail: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error when user starts typing
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authAPI.login({
        usernameEmail: formData.usernameEmail,
        password: formData.password
      });

      // Save authentication data
      auth.saveAuth(response.token, response.user);

      // Use the dashboard URL from backend response (priority) or fallback to frontend routing
      const dashboardUrl = response.user.dashboardUrl || auth.getDashboardUrl(response.user.role);
      router.push(dashboardUrl);

    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signin-container">
      <div className="signin-form">
        <div className="logo-container">
          <Image 
            src="/edu-logo.svg.png" 
            alt="Edu Logo" 
            width={120} 
            height={120}
            className="signin-logo"
          />
        </div>
        
        <h1 className="signin-title">Welcome Back</h1>
        <p className="signin-subtitle">Sign in to your account</p>
        
        <form onSubmit={handleSubmit} className="signin-form-fields">
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          <div className="input-group">
            <label htmlFor="usernameEmail" className="input-label">
              Username or Email Address
            </label>
            <input
              type="text"
              id="usernameEmail"
              name="usernameEmail"
              value={formData.usernameEmail}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Enter your username or email"
              required
              disabled={loading}
            />
          </div>
          
          <div className="input-group">
            <label htmlFor="password" className="input-label">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className="input-field"
              placeholder="Enter your password"
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-options">
            <label className="checkbox-container">
              <input type="checkbox" className="checkbox" />
              <span className="checkmark"></span>
              Remember me
            </label>
            <a href="#" className="forgot-password">Forgot password?</a>
          </div>
          
          <button type="submit" className="signin-button" disabled={loading}>
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
        
        <div className="signin-footer">
          <p>Don't have an account? <Link href="/signup" className="signup-link">Sign up</Link></p>
          <Link href="/" className="back-home">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
