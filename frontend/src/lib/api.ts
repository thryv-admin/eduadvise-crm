// API Configuration and Utilities
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';

export interface ApiResponse<T = any> {
  success?: boolean;
  message?: string;
  error?: string;
  details?: string;
  [key: string]: any;
}

export interface LoginRequest {
  usernameEmail: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    username?: string;
    role: 'ADMIN' | 'COUNSELOR' | 'STUDENT';
    phoneNumber?: string;
    lastLoginAt: string;
    dashboardUrl: string;
  };
}

export interface SignupRequest {
  firstName: string;
  lastName: string;
  usernameEmail: string;
  email: string;
  password: string;
}

export interface SignupResponse {
  message: string;
  token: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    username?: string;
    role: string;
    dashboardUrl: string;
  };
}

export interface OTPRequest {
  email: string;
}

export interface OTPVerifyRequest {
  email: string;
  otp: string;
}

export interface EmailCheckRequest {
  email: string;
}

// Generic API call function
export async function apiCall<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Add authorization token if available
  const token = localStorage.getItem('token'); // Changed to consistent 'token' key
  if (token) {
    defaultHeaders.Authorization = `Bearer ${token}`;
  }

  const config: RequestInit = {
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      console.error('API Error Details:', {
        url,
        status: response.status,
        statusText: response.statusText,
        data
      });
      throw new Error(data.message || data.error || `HTTP Error: ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error('API call failed:', error);
    throw error;
  }
}

// Authentication API functions
export const authAPI = {
  // Login user
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const apiResponse = await apiCall<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    return apiResponse.data || apiResponse;
  },

  // Register user (student only)
  async signup(userData: SignupRequest): Promise<SignupResponse> {
    const apiResponse = await apiCall<SignupResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return apiResponse.data || apiResponse;
  },

  // Send OTP to phone
  async sendOTP(data: OTPRequest): Promise<ApiResponse> {
    return apiCall('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Verify OTP
  async verifyOTP(data: OTPVerifyRequest): Promise<ApiResponse> {
    return apiCall('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Resend OTP
  async resendOTP(data: OTPRequest): Promise<ApiResponse> {
    return apiCall('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Check email availability
  async checkEmail(data: EmailCheckRequest): Promise<ApiResponse> {
    return apiCall('/auth/check-email', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Logout
  async logout(): Promise<ApiResponse> {
    const response = await apiCall('/auth/logout', {
      method: 'POST',
    });
    
    // Clear local storage
    localStorage.removeItem('token'); // Changed from 'authToken' to 'token'
    localStorage.removeItem('user');
    
    return response;
  },

  // Get current user
  async getCurrentUser(): Promise<ApiResponse> {
    return apiCall('/auth/me');
  },
};

// Student Profile API functions
export const profileAPI = {
  // Get complete student profile
  async getProfile(): Promise<ApiResponse> {
    return apiCall('/student-profiles/profile');
  },

  // Update complete student profile
  async updateProfile(profileData: any): Promise<ApiResponse> {
    return apiCall('/student-profiles/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  // Get profile completion status
  async getCompletionStatus(): Promise<ApiResponse> {
    return apiCall('/student-profiles/completion-status');
  },

  // Auto-fill profile from application
  async autoFillFromApplication(applicationId: string): Promise<ApiResponse> {
    return apiCall(`/student-profiles/auto-fill-from-application/${applicationId}`, {
      method: 'POST',
    });
  },

  // Delete profile section
  async deleteProfileSection(section: string): Promise<ApiResponse> {
    return apiCall(`/student-profiles/profile-section/${section}`, {
      method: 'DELETE',
    });
  },
};

// Student Dashboard API functions
export const studentAPI = {
  // Get dashboard data
  async getDashboard(): Promise<ApiResponse> {
    return apiCall('/students/dashboard');
  },

  // Get student profile (alternative endpoint)
  async getProfile(): Promise<ApiResponse> {
    return apiCall('/students/profile');
  },

  // Update student profile (alternative endpoint)
  async updateProfile(profileData: any): Promise<ApiResponse> {
    return apiCall('/students/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  // Get applications
  async getApplications(params?: { page?: number; limit?: number; status?: string }): Promise<ApiResponse> {
    const queryString = params ? '?' + new URLSearchParams(params as any).toString() : '';
    return apiCall(`/students/applications${queryString}`);
  },

  // Create new application
  async createApplication(applicationData: any): Promise<ApiResponse> {
    return apiCall('/students/applications', {
      method: 'POST',
      body: JSON.stringify(applicationData),
    });
  },

  // Update application
  async updateApplication(id: string, applicationData: any): Promise<ApiResponse> {
    return apiCall(`/students/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(applicationData),
    });
  },

  // Submit application
  async submitApplication(id: string): Promise<ApiResponse> {
    return apiCall(`/students/applications/${id}/submit`, {
      method: 'POST',
    });
  },

  // Delete application (soft delete or status change)
  async deleteApplication(id: string): Promise<ApiResponse> {
    return apiCall(`/students/applications/${id}`, {
      method: 'DELETE',
    });
  },

  // Get counseling sessions
  async getCounselingSessions(params?: { page?: number; limit?: number; status?: string }): Promise<ApiResponse> {
    const queryString = params ? '?' + new URLSearchParams(params as any).toString() : '';
    return apiCall(`/students/counseling-sessions${queryString}`);
  },

  // Request new counseling session
  async requestSession(sessionData: {
    sessionType: string;
    preferredDate: string;
    duration: number;
    description: string;
    agenda?: string;
    meetingType: string;
  }): Promise<ApiResponse> {
    return apiCall('/students/session-requests', {
      method: 'POST',
      body: JSON.stringify(sessionData),
    });
  },

  // Get recent activities
  async getActivities(params?: { page?: number; limit?: number; type?: string }): Promise<ApiResponse> {
    const queryString = params ? '?' + new URLSearchParams(params as any).toString() : '';
    return apiCall(`/students/activities${queryString}`);
  },
};

// Dynamic Profiles API functions
export const dynamicProfileAPI = {
  // Get profile with dynamic fields
  async getProfile(): Promise<ApiResponse> {
    return apiCall('/dynamic-profiles/profile');
  },

  // Update profile with dynamic fields
  async updateProfile(profileData: { basicInfo?: any; dynamicFields?: any; fieldsToUpdate?: string[] }): Promise<ApiResponse> {
    return apiCall('/dynamic-profiles/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  },

  // Get available profile fields
  async getAvailableFields(category?: string): Promise<ApiResponse> {
    const queryString = category ? `?category=${category}` : '';
    return apiCall(`/dynamic-profiles/available-fields${queryString}`);
  },

  // Auto-fill profile from application
  async autoFillFromApplication(applicationId: string): Promise<ApiResponse> {
    return apiCall(`/dynamic-profiles/auto-fill-from-application/${applicationId}`, {
      method: 'POST',
    });
  },

  // Auto-fill application from profile (reverse)
  async autoFillApplication(applicationId: string): Promise<ApiResponse> {
    return apiCall(`/dynamic-profiles/auto-fill-application/${applicationId}`, {
      method: 'POST',
    });
  },
};

// Utility functions
export const auth = {
  // Save authentication data
  saveAuth(token: string, user: any) {
    localStorage.setItem('token', token); // Changed from 'authToken' to 'token'
    localStorage.setItem('user', JSON.stringify(user));
  },

  // Get stored authentication data
  getAuth() {
    const token = localStorage.getItem('token'); // Changed from 'authToken' to 'token'
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    return { token, user };
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    const token = localStorage.getItem('token'); // Changed from 'authToken' to 'token'
    return !!token;
  },

  // Clear authentication data
  clearAuth() {
    localStorage.removeItem('token'); // Changed from 'authToken' to 'token'
    localStorage.removeItem('user');
  },

  // Get user role
  getUserRole(): string | null {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.role;
    }
    return null;
  },

  // Get dashboard URL based on role
  getDashboardUrl(role: string): string {
    switch (role) {
      case 'ADMIN':
        return '/admin-dashboard';
      case 'COUNSELOR':
        return '/counselor-dashboard';
      case 'STUDENT':
        return '/student-dashboard';
      default:
        return '/dashboard';
    }
  },
};
