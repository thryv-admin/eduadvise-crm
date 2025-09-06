'use client';

import React, { useState, useEffect } from 'react';
import { counselorAPI } from '../../../lib/counselorApi';
import '../styles/application-tracking.css';

interface Application {
  id: string;
  studentId: string;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber?: string;
    profilePicture?: string;
  };
  university: string;
  course: string;
  status: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  };
  applicationType?: {
    id: string;
    name: string;
    description?: string;
  };
  deadline?: string;
  applicationDate: string;
  documentInstances?: {
    id: string;
    name?: string;
    fileName: string;
    fileUrl?: string;
    fileSizeBytes?: number;
    mimeType?: string;
    status?: string;
    isValidated?: boolean;
    validationNotes?: string;
    uploadedAt: string;
    template?: {
      id: string;
      name: string;
      category?: string;
      description?: string;
      isRequired?: boolean;
    };
  }[];
  notes?: string;
  country?: string;
  studyLevel?: string;
  
  // Personal Information
  dateOfBirth?: string;
  nationality?: string;
  passportNumber?: string;
  currentAddress?: any;
  permanentAddress?: any;
  emergencyContact?: any;
  
  // Educational Background
  currentEducation?: any;
  educationHistory?: any[];
  currentGPA?: string;
  graduationYear?: string;
  
  // Test Scores
  ieltsScore?: string;
  toeflScore?: string;
  greScore?: string;
  gmatScore?: string;
  testScores?: any;
  
  // Experience
  workExperience?: any[];
  extracurriculars?: any[];
  achievements?: any[];
  
  // Application Specifics
  personalStatement?: string;
  sop?: string;
  whyThisCourse?: string;
  careerGoals?: string;
  
  // Financial
  budgetRange?: string;
  scholarshipNeeded?: boolean;
  
  // Additional Information
  additionalInfo?: any;
  
  // Dynamic fields and other extended data
  dynamicFieldValues?: any[];
  statusHistory?: any[];
  requirements?: any[];
  studentProfile?: any;
}

interface ApplicationStatus {
  id: string;
  studentId: string;
  student: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  university: string;
  course: string;
  status: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  };
  applicationType?: {
    id: string;
    name: string;
    description?: string;
  };
  deadline?: string;
  applicationDate: string;
  documentInstances?: {
    id: string;
    fileName: string;
    uploadedAt: string;
    documentTemplate: {
      name: string;
      type: string;
    };
  }[];
  notes?: string;
  country?: string;
  studyLevel?: string;
}

interface ApplicationStatus {
  id: string;
  name: string;
  slug: string;
  color?: string;
}

export default function ApplicationTracking() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<Application[]>([]);
  const [applicationStatuses, setApplicationStatuses] = useState<ApplicationStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [editingInline, setEditingInline] = useState<string | null>(null);
  const [editingApplication, setEditingApplication] = useState<Application | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('deadline');
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalApplications, setTotalApplications] = useState(0);
  const applicationsPerPage = 10;

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [currentPage, statusFilter]);

  useEffect(() => {
    filterApplications();
  }, [applications, searchTerm, sortBy]);

  const fetchInitialData = async () => {
    try {
      const statusesResponse = await counselorAPI.getApplicationStatuses();
      setApplicationStatuses(statusesResponse.statuses || []);
    } catch (error) {
      console.error('Error fetching application statuses:', error);
      setApplicationStatuses([]); // Set empty array as fallback
      setError('Failed to load application statuses');
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(currentPage === 1); // Only show loading for first page
      const response = await counselorAPI.getApplications(
        currentPage,
        applicationsPerPage,
        statusFilter === 'all' ? '' : statusFilter
      );
      
      setApplications(response.applications || []);
      setTotalApplications(response.pagination?.total || 0);
      setTotalPages(response.pagination?.pages || 1);
      setError(null);
    } catch (error) {
      console.error('Error fetching applications:', error);
      setError(`Failed to load applications: ${error instanceof Error ? error.message : 'Unknown error'}`);
      // Don't clear applications on error, keep showing previous data
    } finally {
      setLoading(false);
    }
  };

  const filterApplications = () => {
    let filtered = [...applications];

    // Search filter (client-side)
    if (searchTerm.trim()) {
      filtered = filtered.filter(app =>
        `${app.student.firstName} ${app.student.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.university.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.course.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Sort applications
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'deadline':
          if (!a.deadline && !b.deadline) return 0;
          if (!a.deadline) return 1;
          if (!b.deadline) return -1;
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        case 'student':
          return `${a.student.firstName} ${a.student.lastName}`.localeCompare(`${b.student.firstName} ${b.student.lastName}`);
        case 'university':
          return a.university.localeCompare(b.university);
        case 'status':
          return a.status.name.localeCompare(b.status.name);
        case 'date':
          return new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime();
        default:
          return 0;
      }
    });

    setFilteredApplications(filtered);
  };

  const getStatusBadgeClass = (status: { slug: string }) => {
    switch (status.slug) {
      case 'submitted': return 'status-badge submitted';
      case 'under-review': return 'status-badge under-review';
      case 'accepted': return 'status-badge accepted';
      case 'rejected': return 'status-badge rejected';
      case 'draft': return 'status-badge draft';
      case 'waitlisted': return 'status-badge waitlisted';
      default: return 'status-badge';
    }
  };

  const getPriorityFromDeadline = (deadline?: string): 'high' | 'medium' | 'low' => {
    if (!deadline) return 'low';
    const daysUntil = getDaysUntilDeadline(deadline);
    if (daysUntil <= 7) return 'high';
    if (daysUntil <= 30) return 'medium';
    return 'low';
  };

  const getPriorityClass = (deadline?: string) => {
    const priority = getPriorityFromDeadline(deadline);
    switch (priority) {
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      case 'low': return 'priority-low';
      default: return 'priority-medium';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysUntilDeadline = (deadline: string) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getProgressPercentage = (application: Application): number => {
    if (!application.documentInstances || application.documentInstances.length === 0) {
      return application.status.slug === 'draft' ? 20 : 50;
    }
    
    // Calculate based on document completion and status
    let baseProgress = 0;
    
    switch (application.status.slug) {
      case 'draft': baseProgress = 20; break;
      case 'under-review': baseProgress = 75; break;
      case 'submitted': baseProgress = 100; break;
      case 'accepted': baseProgress = 100; break;
      case 'rejected': baseProgress = 100; break;
      case 'waitlisted': baseProgress = 100; break;
      default: baseProgress = 50;
    }
    
    return baseProgress;
  };

  const viewApplicationDetails = async (application: Application) => {
    setSelectedApplication(application);
    setShowModal(true);
    
    // Fetch comprehensive application details
    try {
      const detailsResponse = await counselorAPI.getApplicationDetails(application.id);
      setSelectedApplication(detailsResponse.application);
    } catch (error) {
      console.error('Error fetching detailed application data:', error);
      // Continue with basic data if detailed fetch fails
    }
  };

  const updateApplicationStatus = async (applicationId: string, statusId: string, comment?: string) => {
    try {
      setActionLoading(applicationId);
      await counselorAPI.updateApplicationStatus(applicationId, statusId, comment);
      
      // Refresh applications
      fetchApplications();
      
      // Close modal if open
      if (showModal) {
        setShowModal(false);
        setSelectedApplication(null);
      }
      
      setError(null);
    } catch (error) {
      console.error('Error updating application status:', error);
      setError('Failed to update application status');
    } finally {
      setActionLoading(null);
    }
  };

  const InlineEditForm: React.FC<{ 
    application: Application; 
    onSave: (data: Partial<Application>) => void; 
    onCancel: () => void;
    isLoading: boolean;
  }> = ({ application, onSave, onCancel, isLoading }) => {
    const [formData, setFormData] = useState({
      university: application.university || '',
      course: application.course || '',
      deadline: application.deadline ? application.deadline.split('T')[0] : '',
      country: application.country || '',
      studyLevel: application.studyLevel || '',
      notes: application.notes || ''
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setFormData(prev => ({
        ...prev,
        [e.target.name]: e.target.value
      }));
    };

    return (
      <div className="inline-edit-form">
        <div className="inline-form-header">
          <h4>Edit Application: {application.student.firstName} {application.student.lastName}</h4>
          <button 
            className="close-inline-btn"
            onClick={onCancel}
            type="button"
          >
            ✕
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="inline-form">
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="university">University:</label>
              <input
                type="text"
                id="university"
                name="university"
                value={formData.university}
                onChange={handleChange}
                className="form-input"
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="course">Course:</label>
              <input
                type="text"
                id="course"
                name="course"
                value={formData.course}
                onChange={handleChange}
                className="form-input"
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="deadline">Deadline:</label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                value={formData.deadline}
                onChange={handleChange}
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="country">Country:</label>
              <input
                type="text"
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="studyLevel">Study Level:</label>
              <select
                id="studyLevel"
                name="studyLevel"
                value={formData.studyLevel}
                onChange={handleChange}
                className="form-input"
              >
                <option value="">Select Level</option>
                <option value="Bachelor">Bachelor's</option>
                <option value="Master">Master's</option>
                <option value="PhD">PhD</option>
                <option value="Diploma">Diploma</option>
              </select>
            </div>
          </div>
          
          <div className="form-group full-width">
            <label htmlFor="notes">Notes:</label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              className="form-input"
              rows={3}
              placeholder="Add notes about this application..."
            />
          </div>
          
          <div className="form-actions">
            <button 
              type="button" 
              className="btn secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn primary"
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    );
  };

  const handleEditInline = (application: Application) => {
    setEditingInline(application.id);
    setEditingApplication(application);
    // Auto scroll to the application being edited
    setTimeout(() => {
      const element = document.getElementById(`application-${application.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleCancelInlineEdit = () => {
    setEditingInline(null);
    setEditingApplication(null);
  };

  const handleSaveInlineEdit = async (updatedData: Partial<Application>) => {
    if (!editingApplication) return;

    try {
      setActionLoading(editingApplication.id);
      
      // Here you would call the API to update the application
      // await counselorAPI.updateApplication(editingApplication.id, updatedData);
      
      // For now, simulate the update
      setApplications(prev => prev.map(app => 
        app.id === editingApplication.id 
          ? { ...app, ...updatedData }
          : app
      ));
      
      setEditingInline(null);
      setEditingApplication(null);
      setError(null);
    } catch (error) {
      console.error('Error updating application:', error);
      setError('Failed to update application');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRequestCorrections = async (type: 'DOCUMENT' | 'FIELD' | 'GENERAL', message: string) => {
    if (!selectedApplication) return;
    
    try {
      setActionLoading(selectedApplication.id);
      await counselorAPI.requestCorrections(selectedApplication.id, {
        type,
        message,
        priority: 'MEDIUM'
      });
      
      alert('Correction request sent successfully!');
      setError(null);
    } catch (error) {
      console.error('Error requesting corrections:', error);
      setError('Failed to send correction request');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExportApplications = async (filters: {
    format: 'csv' | 'json';
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }) => {
    try {
      setActionLoading('export');
      await counselorAPI.exportApplications(filters);
      setError(null);
      setShowExportModal(false);
      alert('Applications exported successfully! Check your downloads.');
    } catch (error) {
      console.error('Error exporting applications:', error);
      setError('Failed to export applications');
    } finally {
      setActionLoading(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const contactStudent = async (application: Application) => {
    try {
      setActionLoading(application.id);
      
      // Send a pre-filled message about the application
      const messageData = {
        subject: `Regarding your ${application.university} application`,
        content: `Dear ${application.student.firstName},\n\nI hope this message finds you well. I wanted to reach out regarding your application for ${application.course} at ${application.university}.\n\n[Please add your message here]\n\nBest regards,\nYour Counselor`,
        priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH'
      };
      
      await counselorAPI.sendMessage(application.student.id, messageData);
      setError(null);
      alert('Message sent successfully!');
    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message to student');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && applications.length === 0) {
    return (
      <div className="application-tracking loading">
        <div className="loading-spinner"></div>
        <p>Loading applications...</p>
      </div>
    );
  }

  return (
    <div className="application-tracking">
      <div className="tracking-header">
        <div className="header-content">
          <h2 className="section-title">Application Tracking</h2>
          <p className="section-subtitle">Monitor student application progress and deadlines</p>
        </div>
        <div className="header-actions">
          <button 
            className="btn secondary"
            onClick={() => setShowExportModal(true)}
            disabled={actionLoading === 'export'}
          >
            <span className="icon">📊</span>
            {actionLoading === 'export' ? 'Exporting...' : 'Export Applications'}
          </button>
          <button className="btn primary">
            <span className="icon">📋</span>
            Generate Report
          </button>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="error-close" onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Filters and Search */}
      <div className="filters-section">
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search by student, university, or program..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <div className="search-icon">🔍</div>
        </div>
        
        <div className="filter-controls">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            {applicationStatuses.map(status => (
              <option key={status.id} value={status.slug}>
                {status.name}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="filter-select"
          >
            <option value="deadline">Sort by Deadline</option>
            <option value="student">Sort by Student</option>
            <option value="university">Sort by University</option>
            <option value="status">Sort by Status</option>
            <option value="date">Sort by Application Date</option>
          </select>
        </div>
      </div>

      {/* Applications List */}
      <div className="applications-list">
        {filteredApplications.map(application => {
          const progress = getProgressPercentage(application);
          const priority = getPriorityFromDeadline(application.deadline);
          
          // Check if this application is being edited inline
          if (editingInline === application.id && editingApplication) {
            return (
              <div key={application.id} id={`application-${application.id}`} className="application-card editing">
                <InlineEditForm
                  application={editingApplication}
                  onSave={handleSaveInlineEdit}
                  onCancel={handleCancelInlineEdit}
                  isLoading={actionLoading === application.id}
                />
              </div>
            );
          }
          
          return (
            <div key={application.id} id={`application-${application.id}`} className={`application-card ${getPriorityClass(application.deadline)}`}>
              <div className="application-header">
                <div className="app-basic-info">
                  <h3 className="student-name">
                    {application.student.firstName} {application.student.lastName}
                  </h3>
                  <div className="app-title">
                    <span className="university">{application.university}</span>
                    <span className="program">{application.course}</span>
                  </div>
                </div>
                <div className="app-status-section">
                  <span 
                    className={getStatusBadgeClass(application.status)}
                    style={{backgroundColor: application.status.color}}
                  >
                    {application.status.name}
                  </span>
                  <div className={`priority-indicator ${getPriorityClass(application.deadline)}`}>
                    {priority.toUpperCase()}
                  </div>
                </div>
              </div>

              <div className="application-progress">
                <div className="progress-header">
                  <span className="progress-label">Progress</span>
                  <span className="progress-value">{progress}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{width: `${progress}%`}}
                  ></div>
                </div>
              </div>

              <div className="application-details">
                {application.deadline && (
                  <div className="detail-item">
                    <span className="detail-label">Deadline:</span>
                    <span className={`detail-value ${getDaysUntilDeadline(application.deadline) <= 7 ? 'urgent' : ''}`}>
                      {formatDate(application.deadline)}
                      <small>({getDaysUntilDeadline(application.deadline)} days)</small>
                    </span>
                  </div>
                )}
                <div className="detail-item">
                  <span className="detail-label">Applied:</span>
                  <span className="detail-value">{formatDate(application.applicationDate)}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Documents:</span>
                  <span className="detail-value">
                    {application.documentInstances?.length || 0} uploaded
                  </span>
                </div>
                {application.country && (
                  <div className="detail-item">
                    <span className="detail-label">Country:</span>
                    <span className="detail-value">{application.country}</span>
                  </div>
                )}
              </div>

              {application.documentInstances && application.documentInstances.length > 0 && (
                <div className="document-status-summary">
                  {application.documentInstances.slice(0, 3).map(doc => (
                    <div key={doc.id} className="document-item">
                      <span className="doc-name">{doc.template?.name || doc.name || 'Document'}</span>
                      <span className="doc-status submitted">
                        Uploaded
                      </span>
                    </div>
                  ))}
                  {application.documentInstances.length > 3 && (
                    <div className="doc-more">
                      +{application.documentInstances.length - 3} more documents
                    </div>
                  )}
                </div>
              )}

              {application.notes && (
                <div className="application-notes">
                  <span className="notes-label">Notes:</span>
                  <p className="notes-text">{application.notes}</p>
                </div>
              )}

              <div className="application-actions">
                <button 
                  className="action-btn primary"
                  onClick={() => viewApplicationDetails(application)}
                  disabled={actionLoading === application.id}
                >
                  View Details
                </button>
                <button 
                  className="action-btn edit"
                  onClick={() => handleEditInline(application)}
                  disabled={actionLoading === application.id || editingInline !== null}
                >
                  Edit
                </button>
                <select 
                  className="action-select"
                  onChange={(e) => {
                    if (e.target.value) {
                      updateApplicationStatus(application.id, e.target.value);
                      e.target.value = '';
                    }
                  }}
                  disabled={actionLoading === application.id}
                >
                  <option value="">Update Status</option>
                  {applicationStatuses.filter(s => s.id !== application.status.id).map(status => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
                <button 
                  className="action-btn secondary"
                  onClick={() => contactStudent(application)}
                  disabled={actionLoading === application.id}
                >
                  Contact Student
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {currentPage} of {totalPages} ({totalApplications} total applications)
          </span>
          <button 
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div className="modal-overlay" onClick={() => setShowExportModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📊 Export Applications</h3>
              <button 
                className="close-btn"
                onClick={() => setShowExportModal(false)}
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const filters = {
                    format: formData.get('format') as 'csv' | 'json',
                    status: formData.get('status') as string || undefined,
                    dateFrom: formData.get('dateFrom') as string || undefined,
                    dateTo: formData.get('dateTo') as string || undefined,
                  };
                  handleExportApplications(filters);
                }}
                className="export-form"
              >
                <div className="form-group">
                  <label htmlFor="format">Export Format:</label>
                  <select name="format" id="format" required className="form-select">
                    <option value="csv">CSV (Excel Compatible)</option>
                    <option value="json">JSON (Detailed Data)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="exportStatus">Filter by Status:</label>
                  <select name="status" id="exportStatus" className="form-select">
                    <option value="">All Status</option>
                    {applicationStatuses.map(status => (
                      <option key={status.id} value={status.slug}>
                        {status.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="dateFrom">From Date:</label>
                    <input 
                      type="date" 
                      name="dateFrom" 
                      id="dateFrom" 
                      className="form-input"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="dateTo">To Date:</label>
                    <input 
                      type="date" 
                      name="dateTo" 
                      id="dateTo" 
                      className="form-input"
                    />
                  </div>
                </div>

                <div className="export-info">
                  <h4>📋 Export Details:</h4>
                  <ul>
                    <li><strong>CSV Format:</strong> Includes all key application data in spreadsheet format</li>
                    <li><strong>JSON Format:</strong> Complete structured data with all details</li>
                    <li><strong>Data Included:</strong> Student info, application details, test scores, documents, statements</li>
                    <li><strong>Current Filter:</strong> {statusFilter !== 'all' ? `Status: ${statusFilter}` : 'All applications'}</li>
                    <li><strong>Total Applications:</strong> {totalApplications} applications</li>
                  </ul>
                </div>

                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn secondary" 
                    onClick={() => setShowExportModal(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn primary"
                    disabled={actionLoading === 'export'}
                  >
                    {actionLoading === 'export' ? 'Exporting...' : '📥 Export Applications'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Application Details Modal */}
      {showModal && selectedApplication && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content comprehensive" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-section">
                <h3>Comprehensive Application Details</h3>
                <span className={getStatusBadgeClass(selectedApplication.status)}>
                  {selectedApplication.status.name}
                </span>
              </div>
              <button 
                className="close-btn"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body comprehensive-details">
              {/* Student Information */}
              <div className="details-section">
                <h4>📋 Student Information</h4>
                <div className="details-grid">
                  <div className="detail-item">
                    <label>Full Name:</label>
                    <span>{selectedApplication.student.firstName} {selectedApplication.student.lastName}</span>
                  </div>
                  <div className="detail-item">
                    <label>Email:</label>
                    <span>{selectedApplication.student.email}</span>
                  </div>
                  {selectedApplication.student.phoneNumber && (
                    <div className="detail-item">
                      <label>Phone:</label>
                      <span>{selectedApplication.student.phoneNumber}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Application Details */}
              <div className="details-section">
                <h4>🎓 Application Details</h4>
                <div className="details-grid">
                  <div className="detail-item">
                    <label>University:</label>
                    <span>{selectedApplication.university}</span>
                  </div>
                  <div className="detail-item">
                    <label>Program:</label>
                    <span>{selectedApplication.course}</span>
                  </div>
                  <div className="detail-item">
                    <label>Country:</label>
                    <span>{selectedApplication.country || 'Not specified'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Study Level:</label>
                    <span>{selectedApplication.studyLevel || 'Not specified'}</span>
                  </div>
                  <div className="detail-item">
                    <label>Application Date:</label>
                    <span>{formatDate(selectedApplication.applicationDate)}</span>
                  </div>
                  {selectedApplication.deadline && (
                    <div className="detail-item">
                      <label>Deadline:</label>
                      <span className={getDaysUntilDeadline(selectedApplication.deadline) <= 7 ? 'urgent' : ''}>
                        {formatDate(selectedApplication.deadline)} ({getDaysUntilDeadline(selectedApplication.deadline)} days)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Personal Information from Application */}
              {(selectedApplication.dateOfBirth || selectedApplication.nationality || selectedApplication.passportNumber) && (
                <div className="details-section">
                  <h4>👤 Personal Information</h4>
                  <div className="details-grid">
                    {selectedApplication.dateOfBirth && (
                      <div className="detail-item">
                        <label>Date of Birth:</label>
                        <span>{formatDate(selectedApplication.dateOfBirth)}</span>
                      </div>
                    )}
                    {selectedApplication.nationality && (
                      <div className="detail-item">
                        <label>Nationality:</label>
                        <span>{selectedApplication.nationality}</span>
                      </div>
                    )}
                    {selectedApplication.passportNumber && (
                      <div className="detail-item">
                        <label>Passport Number:</label>
                        <span>{selectedApplication.passportNumber}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Educational Background */}
              {(selectedApplication.currentEducation || selectedApplication.currentGPA || selectedApplication.graduationYear) && (
                <div className="details-section">
                  <h4>🎒 Educational Background</h4>
                  <div className="details-grid">
                    {selectedApplication.currentGPA && (
                      <div className="detail-item">
                        <label>Current GPA:</label>
                        <span>{selectedApplication.currentGPA}</span>
                      </div>
                    )}
                    {selectedApplication.graduationYear && (
                      <div className="detail-item">
                        <label>Graduation Year:</label>
                        <span>{selectedApplication.graduationYear}</span>
                      </div>
                    )}
                  </div>
                  {selectedApplication.currentEducation && (
                    <div className="detail-item full-width">
                      <label>Current Education:</label>
                      <div className="education-details">
                        {typeof selectedApplication.currentEducation === 'string' 
                          ? selectedApplication.currentEducation 
                          : JSON.stringify(selectedApplication.currentEducation, null, 2)
                        }
                      </div>
                    </div>
                  )}
                  {selectedApplication.educationHistory && (
                    <div className="detail-item full-width">
                      <label>Education History:</label>
                      <div className="education-history">
                        {Array.isArray(selectedApplication.educationHistory) 
                          ? selectedApplication.educationHistory.map((edu, index) => (
                              <div key={index} className="education-item">
                                {typeof edu === 'object' ? JSON.stringify(edu, null, 2) : edu}
                              </div>
                            ))
                          : JSON.stringify(selectedApplication.educationHistory, null, 2)
                        }
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Test Scores */}
              {(selectedApplication.ieltsScore || selectedApplication.toeflScore || selectedApplication.greScore || selectedApplication.gmatScore) && (
                <div className="details-section">
                  <h4>📊 Test Scores</h4>
                  <div className="details-grid">
                    {selectedApplication.ieltsScore && (
                      <div className="detail-item">
                        <label>IELTS Score:</label>
                        <span>{selectedApplication.ieltsScore}</span>
                      </div>
                    )}
                    {selectedApplication.toeflScore && (
                      <div className="detail-item">
                        <label>TOEFL Score:</label>
                        <span>{selectedApplication.toeflScore}</span>
                      </div>
                    )}
                    {selectedApplication.greScore && (
                      <div className="detail-item">
                        <label>GRE Score:</label>
                        <span>{selectedApplication.greScore}</span>
                      </div>
                    )}
                    {selectedApplication.gmatScore && (
                      <div className="detail-item">
                        <label>GMAT Score:</label>
                        <span>{selectedApplication.gmatScore}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Work Experience */}
              {selectedApplication.workExperience && (
                <div className="details-section">
                  <h4>💼 Work Experience</h4>
                  <div className="experience-content">
                    {Array.isArray(selectedApplication.workExperience) 
                      ? selectedApplication.workExperience.map((exp, index) => (
                          <div key={index} className="experience-item">
                            {typeof exp === 'object' ? JSON.stringify(exp, null, 2) : exp}
                          </div>
                        ))
                      : JSON.stringify(selectedApplication.workExperience, null, 2)
                    }
                  </div>
                </div>
              )}

              {/* Statements */}
              {(selectedApplication.personalStatement || selectedApplication.sop || selectedApplication.whyThisCourse || selectedApplication.careerGoals) && (
                <div className="details-section">
                  <h4>📝 Statements & Essays</h4>
                  {selectedApplication.personalStatement && (
                    <div className="statement-item">
                      <label>Personal Statement:</label>
                      <div className="statement-content">{selectedApplication.personalStatement}</div>
                    </div>
                  )}
                  {selectedApplication.sop && (
                    <div className="statement-item">
                      <label>Statement of Purpose:</label>
                      <div className="statement-content">{selectedApplication.sop}</div>
                    </div>
                  )}
                  {selectedApplication.whyThisCourse && (
                    <div className="statement-item">
                      <label>Why This Course:</label>
                      <div className="statement-content">{selectedApplication.whyThisCourse}</div>
                    </div>
                  )}
                  {selectedApplication.careerGoals && (
                    <div className="statement-item">
                      <label>Career Goals:</label>
                      <div className="statement-content">{selectedApplication.careerGoals}</div>
                    </div>
                  )}
                </div>
              )}

              {/* Documents */}
              {selectedApplication.documentInstances && selectedApplication.documentInstances.length > 0 && (
                <div className="details-section">
                  <h4>📎 Documents ({selectedApplication.documentInstances.length})</h4>
                  <div className="documents-comprehensive">
                    {selectedApplication.documentInstances.map(doc => (
                      <div key={doc.id} className="document-comprehensive-item">
                        <div className="doc-header">
                          <h5>{doc.name || doc.fileName}</h5>
                          <span className={`doc-status ${doc.status ? doc.status.toLowerCase() : 'uploaded'}`}>
                            {doc.status || 'Uploaded'}
                          </span>
                        </div>
                        <div className="doc-details">
                          {doc.template && (
                            <p className="doc-category">{doc.template.category} - {doc.template.name}</p>
                          )}
                          <p className="doc-filename">{doc.fileName}</p>
                          <p className="upload-date">Uploaded: {formatDate(doc.uploadedAt)}</p>
                          {doc.fileSizeBytes && (
                            <p className="file-size">Size: {(doc.fileSizeBytes / 1024 / 1024).toFixed(2)} MB</p>
                          )}
                          {doc.isValidated && (
                            <p className="validation-status">✅ Validated</p>
                          )}
                          {doc.validationNotes && (
                            <p className="validation-notes">Notes: {doc.validationNotes}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Additional Information */}
              {(selectedApplication.budgetRange || selectedApplication.scholarshipNeeded || selectedApplication.additionalInfo) && (
                <div className="details-section">
                  <h4>ℹ️ Additional Information</h4>
                  <div className="details-grid">
                    {selectedApplication.budgetRange && (
                      <div className="detail-item">
                        <label>Budget Range:</label>
                        <span>{selectedApplication.budgetRange}</span>
                      </div>
                    )}
                    {selectedApplication.scholarshipNeeded && (
                      <div className="detail-item">
                        <label>Scholarship Needed:</label>
                        <span>{selectedApplication.scholarshipNeeded ? 'Yes' : 'No'}</span>
                      </div>
                    )}
                  </div>
                  {selectedApplication.additionalInfo && (
                    <div className="detail-item full-width">
                      <label>Additional Information:</label>
                      <div className="additional-info">
                        {typeof selectedApplication.additionalInfo === 'object' 
                          ? JSON.stringify(selectedApplication.additionalInfo, null, 2)
                          : selectedApplication.additionalInfo
                        }
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              {selectedApplication.notes && (
                <div className="details-section">
                  <h4>📝 Notes</h4>
                  <div className="notes-content">
                    <p>{selectedApplication.notes}</p>
                  </div>
                </div>
              )}

              {/* Correction Request Section */}
              <div className="details-section correction-section">
                <h4>⚠️ Request Corrections</h4>
                <div className="correction-form">
                  <select
                    className="correction-type-select"
                    onChange={(e) => {
                      const type = e.target.value as 'DOCUMENT' | 'FIELD' | 'GENERAL';
                      if (type) {
                        const message = prompt(`Enter correction message for ${type.toLowerCase()} corrections:`);
                        if (message) {
                          handleRequestCorrections(type, message);
                        }
                      }
                      e.target.value = '';
                    }}
                  >
                    <option value="">Request Corrections...</option>
                    <option value="DOCUMENT">Document Corrections</option>
                    <option value="FIELD">Field Corrections</option>
                    <option value="GENERAL">General Corrections</option>
                  </select>
                  <p className="correction-help">
                    Select a correction type to request specific changes from the student.
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-footer comprehensive-footer">
              <button className="btn secondary" onClick={() => setShowModal(false)}>
                Close
              </button>
              <select 
                className="status-update-select"
                onChange={(e) => {
                  if (e.target.value) {
                    const comment = prompt('Add a comment for this status change (optional):');
                    updateApplicationStatus(selectedApplication.id, e.target.value, comment || undefined);
                  }
                }}
              >
                <option value="">Update Status</option>
                {applicationStatuses.filter(s => s.id !== selectedApplication.status.id).map(status => (
                  <option key={status.id} value={status.id}>
                    {status.name}
                  </option>
                ))}
              </select>
              <button 
                className="btn primary"
                onClick={() => contactStudent(selectedApplication)}
                disabled={actionLoading === selectedApplication.id}
              >
                📧 Contact Student
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredApplications.length === 0 && !loading && (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No applications found</h3>
          <p>
            {searchTerm || statusFilter !== 'all' 
              ? 'Try adjusting your search criteria or filters'
              : 'No applications have been submitted by your assigned students yet'
            }
          </p>
        </div>
      )}
    </div>
  );
}