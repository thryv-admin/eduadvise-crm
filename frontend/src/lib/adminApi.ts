// Admin API functions
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3001/api';

class AdminAPI {
  private getAuthHeaders() {
    const token = localStorage.getItem('token'); // Use consistent 'token' key
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Dashboard Stats
  async getDashboardStats() {
    const response = await fetch(`${API_BASE_URL}/admin/dashboard-stats`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch dashboard stats');
    }
    
    return response.json();
  }

  // User Management
  async getStudents(page = 1, limit = 10, search = '', status = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(status && { status })
    });

    const response = await fetch(`${API_BASE_URL}/admin/students?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch students');
    }
    
    return response.json();
  }

  async getCounselors(page = 1, limit = 10, search = '', status = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(status && { status })
    });

    const response = await fetch(`${API_BASE_URL}/admin/counselors?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch counselors');
    }
    
    return response.json();
  }

  async createCounselor(counselorData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/counselors`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(counselorData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create counselor');
    }
    
    return response.json();
  }

  async updateUserStatus(userId: string, status: string) {
    const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ status })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update user status');
    }
    
    return response.json();
  }

  async assignCounselor(studentId: string, counselorId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/assign-counselor`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ studentId, counselorId })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to assign counselor');
    }
    
    return response.json();
  }

  async unassignCounselor(studentId: string, counselorId?: string) {
    const response = await fetch(`${API_BASE_URL}/admin/unassign-counselor`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ studentId, ...(counselorId && { counselorId }) })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to unassign counselor');
    }
    
    return response.json();
  }

  // Application Status Management
  async getApplicationStatuses() {
    const response = await fetch(`${API_BASE_URL}/admin/application-statuses`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch application statuses');
    }
    
    return response.json();
  }

  async createApplicationStatus(statusData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/application-statuses`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(statusData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create application status');
    }
    
    return response.json();
  }

  async updateApplicationStatus(statusId: string, statusData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/application-statuses/${statusId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(statusData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update application status');
    }
    
    return response.json();
  }

  async deleteApplicationStatus(statusId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/application-statuses/${statusId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete application status');
    }
    
    return response.json();
  }

  // Profile Fields Management
  async getProfileFields(category = '', isActive?: boolean, fieldType = '') {
    const params = new URLSearchParams({
      ...(category && { category }),
      ...(isActive !== undefined && { isActive: isActive.toString() }),
      ...(fieldType && { fieldType })
    });

    const response = await fetch(`${API_BASE_URL}/admin/profile-fields?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch profile fields');
    }
    
    return response.json();
  }

  async createProfileField(fieldData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/profile-fields`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(fieldData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create profile field');
    }
    
    return response.json();
  }

  async updateProfileField(fieldId: string, fieldData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/profile-fields/${fieldId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(fieldData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update profile field');
    }
    
    return response.json();
  }

  async deleteProfileField(fieldId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/profile-fields/${fieldId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete profile field');
    }
    
    return response.json();
  }

  async getProfileFieldCategories() {
    const response = await fetch(`${API_BASE_URL}/admin/profile-fields/categories`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch profile field categories');
    }
    
    return response.json();
  }

  async discoverFieldsFromApplications() {
    const response = await fetch(`${API_BASE_URL}/admin/profile-fields/discover-from-applications`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to discover fields from applications');
    }
    
    return response.json();
  }

  // Document Templates Management
  async getDocumentTemplates(category = '', isActive?: boolean, isRequired?: boolean) {
    const params = new URLSearchParams({
      ...(category && { category }),
      ...(isActive !== undefined && { isActive: isActive.toString() }),
      ...(isRequired !== undefined && { isRequired: isRequired.toString() })
    });

    const response = await fetch(`${API_BASE_URL}/admin/document-templates?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch document templates');
    }
    
    return response.json();
  }

  async createDocumentTemplate(templateData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/document-templates`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(templateData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create document template');
    }
    
    return response.json();
  }

  async updateDocumentTemplate(templateId: string, templateData: any) {
    const response = await fetch(`${API_BASE_URL}/admin/document-templates/${templateId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(templateData)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update document template');
    }
    
    return response.json();
  }

  async deleteDocumentTemplate(templateId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/document-templates/${templateId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete document template');
    }
    
    return response.json();
  }

  async getDocumentTemplateCategories() {
    const response = await fetch(`${API_BASE_URL}/admin/document-templates/categories`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch document template categories');
    }
    
    return response.json();
  }

  async seedDefaultDocumentTemplates() {
    const response = await fetch(`${API_BASE_URL}/admin/document-templates/seed-default`, {
      method: 'POST',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to seed default document templates');
    }
    
    return response.json();
  }

  async getApplicableDocumentTemplates(course?: string, country?: string, studyLevel?: string) {
    const params = new URLSearchParams({
      ...(course && { course }),
      ...(country && { country }),
      ...(studyLevel && { studyLevel })
    });

    const response = await fetch(`${API_BASE_URL}/admin/document-templates/for-application?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch applicable document templates');
    }
    
    return response.json();
  }

  // Application Management (Note: These endpoints might need to be implemented in your backend)
  async getApplications(page = 1, limit = 10, search = '', status = '', priority = '') {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(status && { status }),
      ...(priority && { priority })
    });

    const response = await fetch(`${API_BASE_URL}/admin/applications?${params}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch applications');
    }
    
    return response.json();
  }

  async getApplicationDetails(applicationId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/applications/${applicationId}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch application details');
    }
    
    return response.json();
  }

  async updateApplicationReviewStatus(applicationId: string, data: { statusId: string; notes?: string; priority?: string }) {
    const response = await fetch(`${API_BASE_URL}/admin/applications/${applicationId}/status`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update application');
    }
    
    return response.json();
  }

  async assignCounselorToApplication(applicationId: string, counselorId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/applications/${applicationId}/assign-counselor`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ counselorId })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to assign counselor');
    }
    
    return response.json();
  }

  async deleteApplication(applicationId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/applications/${applicationId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete application');
    }
    
    return response.json();
  }

  // System Settings (Note: These endpoints might need to be implemented in your backend)
  async getSystemSettings() {
    const response = await fetch(`${API_BASE_URL}/admin/settings`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to fetch system settings');
    }
    
    return response.json();
  }

  async createSystemSetting(data: any) {
    const response = await fetch(`${API_BASE_URL}/admin/settings`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error('Failed to create system setting');
    }
    
    return response.json();
  }

  async updateSystemSetting(settingId: string, data: any) {
    const response = await fetch(`${API_BASE_URL}/admin/settings/${settingId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error('Failed to update system setting');
    }
    
    return response.json();
  }

  async deleteSystemSetting(settingId: string) {
    const response = await fetch(`${API_BASE_URL}/admin/settings/${settingId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to delete system setting');
    }
    
    return response.json();
  }

  async exportStudents(format: 'excel' | 'json' = 'excel') {
    const response = await fetch(`${API_BASE_URL}/admin/students/export?format=${format}`, {
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to export students');
    }
    
    return response.json();
  }
}

export const adminAPI = new AdminAPI();
