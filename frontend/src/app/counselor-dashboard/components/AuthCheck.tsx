'use client';

import React, { useEffect, useState } from 'react';
import { auth } from '@/lib/api';
import { counselorAPI } from '@/lib/counselorApi';

export default function AuthCheck() {
  const [authStatus, setAuthStatus] = useState<{
    hasToken: boolean;
    user: any;
    error: string | null;
    loading: boolean;
  }>({
    hasToken: false,
    user: null,
    error: null,
    loading: true
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const { token, user } = auth.getAuth();
      setAuthStatus(prev => ({ ...prev, hasToken: !!token, user }));

      if (token) {
        // Try to fetch current user to verify token
        const currentUser = await counselorAPI.getCurrentUser();
        setAuthStatus(prev => ({ 
          ...prev, 
          user: currentUser,
          error: null,
          loading: false 
        }));
      } else {
        setAuthStatus(prev => ({ 
          ...prev, 
          error: 'No authentication token found',
          loading: false 
        }));
      }
    } catch (error: any) {
      console.error('Auth check failed:', error);
      setAuthStatus(prev => ({ 
        ...prev, 
        error: error.message || 'Authentication failed',
        loading: false 
      }));
      
      // If token is invalid, clear it
      if (error.message?.includes('403') || error.message?.includes('401')) {
        auth.clearAuth();
        window.location.href = '/auth';
      }
    }
  };

  if (authStatus.loading) {
    return (
      <div style={{ 
        padding: '10px', 
        backgroundColor: '#f0f8ff', 
        border: '1px solid #ddd', 
        borderRadius: '4px',
        marginBottom: '20px',
        fontSize: '14px'
      }}>
        <strong>Auth Status:</strong> Checking authentication...
      </div>
    );
  }

  if (authStatus.error) {
    return (
      <div style={{ 
        padding: '10px', 
        backgroundColor: '#fff2f2', 
        border: '1px solid #ff6b6b', 
        borderRadius: '4px',
        marginBottom: '20px',
        fontSize: '14px'
      }}>
        <strong>Authentication Error:</strong> {authStatus.error}
        <br />
        <button 
          onClick={() => window.location.href = '/auth'}
          style={{
            marginTop: '10px',
            padding: '5px 15px',
            backgroundColor: '#670067',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '10px', 
      backgroundColor: '#f0fff0', 
      border: '1px solid #4caf50', 
      borderRadius: '4px',
      marginBottom: '20px',
      fontSize: '14px'
    }}>
      <strong>✓ Authenticated as:</strong> {authStatus.user?.firstName} {authStatus.user?.lastName} ({authStatus.user?.role})
    </div>
  );
}