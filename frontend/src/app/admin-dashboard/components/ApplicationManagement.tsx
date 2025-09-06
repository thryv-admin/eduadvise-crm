'use client';

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/adminApi';
import { usePopup } from './PopupProvider';
import '../styles/application-management.css';

interface Application {
  id: string;
  studentId: string;
  student: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
  };
  university?: string;
  course?: string;
  country?: string;
  studyLevel?: string;
  status?: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  };
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  applicationDate: string;
  deadline?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  documents: any[];
  documentsCount?: number;
  requirementsCount?: number;
  assignedCounselor?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface ApplicationStatus {
  id: string;
  name: string;
  slug: string;
  color: string;
  description?: string;
  isActive: boolean;
  order: number;
}

export default function ApplicationManagement() {
  const { showSuccess, showError, showWarning } = usePopup();
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationStatuses, setApplicationStatuses] = useState<ApplicationStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [search, setSearch] = useState('');
  
  // Form states
  const [reviewData, setReviewData] = useState({
    status: '',
    notes: '',
    priority: ''
  });
  
  const [statusFormData, setStatusFormData] = useState({
    name: '',
    color: '#2563eb',
    description: '',
    isActive: true
  });
  
  const [editingStatus, setEditingStatus] = useState<ApplicationStatus | null>(null);

  useEffect(() => {
    fetchApplications();
    fetchApplicationStatuses();
  }, [statusFilter, priorityFilter, search]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getApplications(1, 50, search, statusFilter, priorityFilter);
      console.log('Applications response:', response);
      console.log('Applications array:', response.applications);
      setApplications(response.applications || []);
    } catch (error) {
      console.error('Failed to fetch applications:', error);
      // Set mock data for demonstration if API fails
      setApplications([
        {
          id: '1',
          studentId: 'student1',
          student: {
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@example.com',
            username: 'johndoe'
          },
          status: {
            id: '2',
            name: 'Submitted',
            slug: 'submitted',
            color: '#2563eb'
          },
          priority: 'MEDIUM',
          applicationDate: new Date().toISOString(),
          documents: [],
          documentsCount: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchApplicationStatuses = async () => {
    try {
      console.log('Fetching application statuses...');
      const response = await adminAPI.getApplicationStatuses();
      console.log('Application statuses response:', response);
      
      if (Array.isArray(response)) {
        setApplicationStatuses(response);
      } else if (response && Array.isArray(response.statuses)) {
        setApplicationStatuses(response.statuses);
      } else if (response && Array.isArray(response.data)) {
        setApplicationStatuses(response.data);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (error) {
      console.error('Failed to fetch application statuses:', error);
      // Set default statuses
      setApplicationStatuses([
        { id: '1', name: 'Draft', slug: 'draft', color: '#6b7280', isActive: true, order: 1 },
        { id: '2', name: 'Submitted', slug: 'submitted', color: '#2563eb', isActive: true, order: 2 },
        { id: '3', name: 'Under Review', slug: 'under_review', color: '#f59e0b', isActive: true, order: 3 },
        { id: '4', name: 'Approved', slug: 'approved', color: '#10b981', isActive: true, order: 4 },
        { id: '5', name: 'Rejected', slug: 'rejected', color: '#ef4444', isActive: true, order: 5 }
      ]);
    }
  };

  const handleReviewApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplication) return;

    try {
      // Find status by slug (which is what the dropdown sends)
      const targetStatus = applicationStatuses.find(s => s.slug === reviewData.status);
      
      if (!targetStatus) {
        showError('Invalid Status', 'Invalid status selected');
        console.error('Available statuses:', applicationStatuses.map(s => s.slug));
        console.error('Selected status:', reviewData.status);
        return;
      }

      await adminAPI.updateApplicationReviewStatus(selectedApplication.id, {
        statusId: targetStatus.id,
        notes: reviewData.notes,
        priority: reviewData.priority
      });
      
      fetchApplications();
      setShowReviewModal(false);
      setSelectedApplication(null);
      setReviewData({ status: '', notes: '', priority: '' });
    } catch (error) {
      console.error('Failed to update application:', error);
      showError('Update Failed', 'Failed to update application: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleCreateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingStatus) {
        await adminAPI.updateApplicationStatus(editingStatus.id, statusFormData);
      } else {
        await adminAPI.createApplicationStatus(statusFormData);
      }
      
      // Refresh both statuses and applications to show updated data
      fetchApplicationStatuses();
      fetchApplications();
      setShowStatusModal(false);
      setEditingStatus(null);
      setStatusFormData({ name: '', color: '#2563eb', description: '', isActive: true });
    } catch (error) {
      console.error('Failed to save status:', error);
      showError('Save Failed', 'Failed to save status');
    }
  };

  const handleDeleteStatus = async (id: string) => {
    showWarning(
      'Delete Status',
      'Are you sure you want to delete this status?',
      async () => {
        try {
          await adminAPI.deleteApplicationStatus(id);
          // Refresh both statuses and applications to show updated data
          fetchApplicationStatuses();
          fetchApplications();
          showSuccess('Status Deleted', 'Status has been successfully deleted');
        } catch (error) {
          console.error('Failed to delete status:', error);
          showError('Delete Failed', 'Failed to delete status');
        }
      }
    );
  };

  const openReviewModal = (application: Application) => {
    setSelectedApplication(application);
    setReviewData({
      status: application.status?.slug || '',
      notes: application.reviewNotes || '',
      priority: application.priority
    });
    setShowReviewModal(true);
  };

  const openStatusModal = (status?: ApplicationStatus) => {
    if (status) {
      setEditingStatus(status);
      setStatusFormData({
        name: status.name,
        color: status.color,
        description: status.description || '',
        isActive: status.isActive
      });
    } else {
      setEditingStatus(null);
      setStatusFormData({ name: '', color: '#2563eb', description: '', isActive: true });
    }
    setShowStatusModal(true);
  };

  const getStatusBadgeClass = (status: string) => {
    const statusMap: { [key: string]: string } = {
      'DRAFT': 'status-draft',
      'SUBMITTED': 'status-submitted',
      'UNDER_REVIEW': 'status-review',
      'APPROVED': 'status-approved',
      'REJECTED': 'status-rejected',
      'WAITLISTED': 'status-waitlisted'
    };
    return `status-badge ${statusMap[status] || 'status-default'}`;
  };

  const getPriorityBadgeClass = (priority: string) => {
    const priorityMap: { [key: string]: string } = {
      'LOW': 'priority-low',
      'MEDIUM': 'priority-medium',
      'HIGH': 'priority-high',
      'URGENT': 'priority-urgent'
    };
    return `priority-badge ${priorityMap[priority] || 'priority-medium'}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="application-management">
      <div className="application-management-header">
        <h2 className="section-title">Application Management</h2>
        <p className="section-subtitle">Review and manage student applications</p>
      </div>

      {/* Action Bar */}
      <div className="action-bar">
        <div className="filters-section">
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search applications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {Array.isArray(applicationStatuses) && applicationStatuses.map(status => (
              <option key={status.id} value={status.name.toUpperCase()}>
                {status.name}
              </option>
            ))}
          </select>
          <select
            className="form-select priority-filter"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => openStatusModal()}
        >
          Manage Statuses
        </button>
      </div>

      {/* Applications Table */}
      <div className="data-table">
        <div className="table-header">
          <h3 className="table-title">Student Applications ({applications.length})</h3>
        </div>

        <div className="table-content">
          {loading ? (
            <div className="table-loading">
              <div className="loading-spinner"></div>
              <p>Loading applications...</p>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Documents</th>
                  <th>Submitted</th>
                  <th>Last Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      <div className="student-info">
                        <div className="student-name">
                          {application.student.firstName} {application.student.lastName}
                        </div>
                        <div className="student-email">{application.student.email}</div>
                        <div className="student-username">@{application.student.username}</div>
                        {application.university && (
                          <div className="application-details">
                            <strong>{application.university}</strong><br />
                            {application.course} • {application.country}
                            {application.studyLevel && ` • ${application.studyLevel}`}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={getStatusBadgeClass(application.status?.slug || 'draft')}>
                        {application.status?.name || 'Draft'}
                      </span>
                    </td>
                    <td>
                      <span className={getPriorityBadgeClass(application.priority)}>
                        {application.priority}
                      </span>
                    </td>
                    <td className="documents-count">
                      {application.documentsCount || application.documents?.length || 0} files
                      {application.requirementsCount && (
                        <div className="requirements-count">
                          {application.requirementsCount} requirements
                        </div>
                      )}
                    </td>
                    <td className="application-date">
                      {formatDate(application.applicationDate)}
                      {application.deadline && (
                        <div className="deadline">
                          Deadline: {formatDate(application.deadline)}
                        </div>
                      )}
                    </td>
                    <td className="application-date">
                      {formatDate(application.updatedAt)}
                      {application.assignedCounselor && (
                        <div className="assigned-counselor">
                          {application.assignedCounselor.firstName} {application.assignedCounselor.lastName}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="application-actions">
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openReviewModal(application)}
                        >
                          Review
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            // Navigate to detailed view or download documents
                            console.log('View details for:', application.id);
                          }}
                        >
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Application Statuses Management */}
      <div className="status-management">
        <div className="status-header">
          <h3>Application Status</h3>
          <button
            className="btn btn-success btn-sm"
            onClick={() => openStatusModal()}
          >
            Add Status
          </button>
        </div>
        <div className="status-grid">
          {Array.isArray(applicationStatuses) && applicationStatuses.map((status) => (
            <div key={status.id} className="status-card">
              <div className="status-color" style={{ backgroundColor: status.color }}></div>
              <div className="status-info">
                <div className="status-name">{status.name}</div>
                {status.description && (
                  <div className="status-description">{status.description}</div>
                )}
                <div className="status-meta">
                  Order: {status.order} | {status.isActive ? 'Active' : 'Inactive'}
                </div>
              </div>
              <div className="status-actions">
                <button
                  className="btn btn-primary btn-xs"
                  onClick={() => openStatusModal(status)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-xs"
                  onClick={() => handleDeleteStatus(status.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && selectedApplication && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Review Application - {selectedApplication.student.firstName} {selectedApplication.student.lastName}</h3>
              <button className="modal-close" onClick={() => setShowReviewModal(false)}>×</button>
            </div>

            <form onSubmit={handleReviewApplication} className="modal-form">
              <div className="form-group">
                <label className="form-label">Status *</label>
                <select
                  className="form-select"
                  value={reviewData.status}
                  onChange={(e) => setReviewData({ ...reviewData, status: e.target.value })}
                  required
                >
                  <option value="">Select Status</option>
                  {Array.isArray(applicationStatuses) && applicationStatuses.map((status) => (
                    <option key={status.id} value={status.slug}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Priority</label>
                <select
                  className="form-select"
                  value={reviewData.priority}
                  onChange={(e) => setReviewData({ ...reviewData, priority: e.target.value })}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Review Notes</label>
                <textarea
                  className="form-textarea"
                  rows={4}
                  value={reviewData.notes}
                  onChange={(e) => setReviewData({ ...reviewData, notes: e.target.value })}
                  placeholder="Add your review notes here..."
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowReviewModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Update Application
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Management Modal */}
      {showStatusModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingStatus ? 'Edit Status' : 'Create New Status'}</h3>
              <button className="modal-close" onClick={() => setShowStatusModal(false)}>×</button>
            </div>

            <form onSubmit={handleCreateStatus} className="modal-form">
              <div className="form-group">
                <label className="form-label">Status Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={statusFormData.name}
                  onChange={(e) => setStatusFormData({ ...statusFormData, name: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Color *</label>
                <input
                  type="color"
                  className="form-input color-input"
                  value={statusFormData.color}
                  onChange={(e) => setStatusFormData({ ...statusFormData, color: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={statusFormData.description}
                  onChange={(e) => setStatusFormData({ ...statusFormData, description: e.target.value })}
                  placeholder="Optional description for this status..."
                />
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="statusActive"
                  checked={statusFormData.isActive}
                  onChange={(e) => setStatusFormData({ ...statusFormData, isActive: e.target.checked })}
                />
                <label htmlFor="statusActive">Active Status</label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowStatusModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingStatus ? 'Update Status' : 'Create Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
