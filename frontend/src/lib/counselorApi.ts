// Counselor API functions
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';

class CounselorAPI {
  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Debug method to check current user
  async getCurrentUser() {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get current user');
    }
    
    return response.json();
  }

  // Dashboard Stats
  async getDashboardStats() {
    const response = await fetch(`${API_BASE_URL}/counselors/dashboard`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch dashboard stats');
    }
    
    return response.json();
  }

  // Student Management
  async getAssignedStudents(page = 1, limit = 10, search = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search })
    });

    const response = await fetch(`${API_BASE_URL}/counselors/students?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch assigned students');
    }
    
    return response.json();
  }

  async getStudentDetails(studentId: string) {
    const response = await fetch(`${API_BASE_URL}/counselors/students/${studentId}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch student details');
    }
    
    return response.json();
  }

  // Session Management
  async getSessions(page = 1, limit = 10, status = '', studentId = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(status && { status }),
      ...(studentId && { studentId })
    });

    const response = await fetch(`${API_BASE_URL}/counselors/sessions?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch sessions');
    }
    
    return response.json();
  }

  async scheduleSession(sessionData: any) {
    const response = await fetch(`${API_BASE_URL}/counselors/sessions`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(sessionData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to schedule session');
    }
    
    return response.json();
  }

  async updateSession(sessionId: string, sessionData: any) {
    const response = await fetch(`${API_BASE_URL}/counselors/sessions/${sessionId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(sessionData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update session');
    }
    
    return response.json();
  }

  // Message Management
  async sendMessage(studentId: string, messageData: {
    subject: string;
    content: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  }) {
    const response = await fetch(`${API_BASE_URL}/counselors/messages`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        studentId,
        ...messageData
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to send message');
    }

    return response.json();
  }

  // Application Management
  async getApplications(page = 1, limit = 10, status = '', studentId = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(status && { status }),
      ...(studentId && { studentId })
    });

    const response = await fetch(`${API_BASE_URL}/counselors/applications?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch applications');
    }
    
    return response.json();
  }

  async getApplicationStatuses() {
    const response = await fetch(`${API_BASE_URL}/counselors/application-statuses`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch application statuses');
    }
    
    return response.json();
  }

  async getApplicationDetails(applicationId: string) {
    const response = await fetch(`${API_BASE_URL}/counselors/applications/${applicationId}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch application details');
    }
    
    return response.json();
  }

  async updateApplicationStatus(applicationId: string, statusId: string, comment?: string) {
    const response = await fetch(`${API_BASE_URL}/counselors/applications/${applicationId}/status`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        statusId,
        ...(comment && { comment })
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update application status');
    }
    
    return response.json();
  }

  async requestCorrections(applicationId: string, correctionData: {
    type: 'DOCUMENT' | 'FIELD' | 'GENERAL';
    message: string;
    items?: string[];
    priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  }) {
    const response = await fetch(`${API_BASE_URL}/counselors/applications/${applicationId}/request-corrections`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(correctionData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to send correction request');
    }
    
    return response.json();
  }

  async exportApplications(filters?: {
    format?: 'csv' | 'json';
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const params = new URLSearchParams();
    
    if (filters?.format) params.append('format', filters.format);
    if (filters?.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters?.dateFrom) params.append('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.append('dateTo', filters.dateTo);

    const response = await fetch(`${API_BASE_URL}/counselors/applications/export?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to export applications');
    }
    
    // Handle file download
    const contentType = response.headers.get('content-type');
    const contentDisposition = response.headers.get('content-disposition');
    const filename = contentDisposition?.match(/filename="(.+)"/)?.[1] || 
                    `applications_export_${new Date().toISOString().split('T')[0]}.${filters?.format || 'csv'}`;
    
    if (contentType?.includes('application/json') || filters?.format === 'json') {
      const blob = new Blob([JSON.stringify(await response.json(), null, 2)], { 
        type: 'application/json' 
      });
      this.downloadBlob(blob, filename);
    } else {
      const blob = new Blob([await response.text()], { 
        type: 'text/csv' 
      });
      this.downloadBlob(blob, filename);
    }
    
    return { message: 'Export completed successfully', filename };
  }

  private downloadBlob(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }
}

export const counselorAPI = new CounselorAPI();