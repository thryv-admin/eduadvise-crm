'use client';

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/adminApi';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { usePopup } from './PopupProvider';
import '../styles/user-management.css';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  role: 'STUDENT' | 'COUNSELOR';
  createdAt: string;
}

interface Student extends User {
  role: 'STUDENT';
  studentProfile?: any;
  applications?: {
    id: string;
    university: string;
    course: string;
    status?: {
      name: string;
      color?: string;
    };
    createdAt: string;
  }[];
  studentAssignments?: {
    counselor: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }[];
  _count?: {
    applications: number;
    counselingSessions: number;
  };
}

interface Counselor extends User {
  role: 'COUNSELOR';
  counselorProfile?: {
    specialization: string[];
    experience: number;
    maxStudents: number;
    qualifications?: string;
    languages?: string[];
  };
  counselorAssignments?: {
    student: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }[];
  _count?: {
    counselorAssignments: number;
    managedSessions: number;
  };
}

interface CreateCounselorData {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
  phoneNumber?: string;
  specialization: string[];
  experience?: number;
  qualifications?: string;
  languages?: string[];
  maxStudents?: number;
}

interface AssignmentData {
  studentId: string;
  counselorId: string;
}

export default function UserManagement() {
  const { showSuccess, showError, showWarning, showInfo, showConfirm } = usePopup();
  const [activeTab, setActiveTab] = useState<'students' | 'counselors'>('students');
  const [students, setStudents] = useState<Student[]>([]);
  const [counselors, setCounselors] = useState<Counselor[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateCounselorForm, setShowCreateCounselorForm] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [expandedCounselors, setExpandedCounselors] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [pagination, setPagination] = useState({
    total: 0,
    pages: 0,
    page: 1,
    limit: 10
  });
  const [error, setError] = useState<string | null>(null);

  const [createCounselorData, setCreateCounselorData] = useState<CreateCounselorData>({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    password: '',
    phoneNumber: '',
    specialization: [],
    experience: 0,
    qualifications: '',
    languages: [],
    maxStudents: 50
  });

  useEffect(() => {
    if (activeTab === 'students') {
      fetchStudents();
    } else {
      fetchCounselors();
    }
  }, [activeTab, search, statusFilter, pagination.page]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.getStudents(
        pagination.page, 
        pagination.limit, 
        search, 
        statusFilter
      );
      setStudents(response.students);
      setPagination(response.pagination);
    } catch (error: any) {
      console.error('Failed to fetch students:', error);
      setError('Failed to fetch students: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCounselors = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.getCounselors(
        pagination.page, 
        pagination.limit, 
        search, 
        statusFilter
      );
      setCounselors(response.counselors);
      setPagination(response.pagination);
    } catch (error: any) {
      console.error('Failed to fetch counselors:', error);
      setError('Failed to fetch counselors: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (userId: string, newStatus: string) => {
    try {
      setError(null);
      await adminAPI.updateUserStatus(userId, newStatus);
      if (activeTab === 'students') {
        fetchStudents();
      } else {
        fetchCounselors();
      }
    } catch (error: any) {
      console.error('Failed to update user status:', error);
      setError('Failed to update user status: ' + error.message);
    }
  };

  const handleCreateCounselor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      await adminAPI.createCounselor(createCounselorData);
      setShowCreateCounselorForm(false);
      setCreateCounselorData({
        firstName: '',
        lastName: '',
        email: '',
        username: '',
        password: '',
        phoneNumber: '',
        specialization: [],
        experience: 0,
        qualifications: '',
        languages: [],
        maxStudents: 50
      });
      if (activeTab === 'counselors') {
        fetchCounselors();
      }
    } catch (error: any) {
      console.error('Failed to create counselor:', error);
      setError('Failed to create counselor: ' + error.message);
    }
  };

  const handleAssignCounselor = async (counselorId: string) => {
    if (!selectedStudent) return;
    
    try {
      const result = await adminAPI.assignCounselor(selectedStudent.id, counselorId);
      
      // Show appropriate success message based on assignment type
      const isReassignment = result.type === 'reassignment';
      const title = isReassignment ? 'Reassignment Successful' : 'Assignment Successful';
      const message = result.message || `Successfully ${isReassignment ? 'reassigned' : 'assigned'} counselor to ${selectedStudent.firstName} ${selectedStudent.lastName}`;
      
      showSuccess(title, message);
      
      // Close modal and refresh data
      setShowAssignModal(false);
      setSelectedStudent(null);
      fetchStudents(); // Refresh students list to show updated assignments
      
    } catch (error: any) {
      console.error('Failed to assign counselor:', error);
      showError(
        'Assignment Failed', 
        `Failed to assign counselor: ${error.message}`
      );
    }
  };

  const handleUnassignCounselor = async (studentId: string, counselorId?: string) => {
    try {
      const result = await adminAPI.unassignCounselor(studentId, counselorId);
      
      // Show success message
      showSuccess(
        'Unassignment Successful', 
        'Successfully removed counselor assignment'
      );
      
      // Refresh data
      fetchStudents(); // Refresh students list to show updated assignments
      
    } catch (error: any) {
      console.error('Failed to unassign counselor:', error);
      showError(
        'Unassignment Failed', 
        `Failed to unassign counselor: ${error.message}`
      );
    }
  };

  const openAssignModal = (student: Student) => {
    setSelectedStudent(student);
    setShowAssignModal(true);
    
    // Ensure counselors are loaded when opening assign modal
    if (counselors.length === 0) {
      fetchCounselors();
    }
  };

  const handleSpecializationChange = (specialization: string) => {
    const current = createCounselorData.specialization;
    if (current.includes(specialization)) {
      setCreateCounselorData({
        ...createCounselorData,
        specialization: current.filter(s => s !== specialization)
      });
    } else {
      setCreateCounselorData({
        ...createCounselorData,
        specialization: [...current, specialization]
      });
    }
  };

  const handleLanguageChange = (language: string) => {
    const current = createCounselorData.languages || [];
    if (current.includes(language)) {
      setCreateCounselorData({
        ...createCounselorData,
        languages: current.filter(l => l !== language)
      });
    } else {
      setCreateCounselorData({
        ...createCounselorData,
        languages: [...current, language]
      });
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'status-badge status-active';
      case 'INACTIVE': return 'status-badge status-inactive';
      case 'SUSPENDED': return 'status-badge status-suspended';
      default: return 'status-badge status-pending';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const toggleCounselorExpansion = (counselorId: string) => {
    const newExpanded = new Set(expandedCounselors);
    if (newExpanded.has(counselorId)) {
      newExpanded.delete(counselorId);
    } else {
      newExpanded.add(counselorId);
    }
    setExpandedCounselors(newExpanded);
  };

  const getApplicationStatusColor = (status?: { name: string; color?: string }) => {
    if (!status) return '#6c757d';
    return status.color || '#007bff';
  };

  const handleExportStudents = async (format: 'excel' | 'json' = 'excel') => {
    try {
      setExporting(true);
      const response = await adminAPI.exportStudents(format);
      
      if (format === 'excel') {
        // Convert JSON data to Excel
        const worksheet = XLSX.utils.json_to_sheet(response.data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');
        
        // Auto-size columns
        const maxWidth = response.data.reduce((w: any, r: any) => {
          return Object.keys(r).reduce((a, k) => {
            const colWidth = Math.max(a[k] || 0, String(r[k]).length + 2);
            return { ...a, [k]: colWidth };
          }, w);
        }, {});
        
        worksheet['!cols'] = Object.keys(maxWidth).map(k => ({ width: Math.min(maxWidth[k], 50) }));
        
        // Generate Excel file
        const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, `students-export-${timestamp}.xlsx`);
      } else {
        // Download as JSON
        const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
        const blob = new Blob([JSON.stringify(response, null, 2)], { type: 'application/json' });
        saveAs(blob, `students-export-${timestamp}.json`);
      }
      
      // Show success message
      showSuccess('Export Successful', `Successfully exported ${response.data.length} students to ${format.toUpperCase()}`);
      
    } catch (error: any) {
      console.error('Export failed:', error);
      showError('Export Failed', 'Failed to export students: ' + error.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="user-management">
      <div className="user-management-header">
        <h2 className="section-title">User Management</h2>
        <p className="section-subtitle">Manage students and counselors on your platform</p>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
          <button className="error-close" onClick={() => setError(null)}>×</button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button 
          className={`tab-btn ${activeTab === 'students' ? 'active' : ''}`}
          onClick={() => setActiveTab('students')}
        >
          Students ({pagination.total})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'counselors' ? 'active' : ''}`}
          onClick={() => setActiveTab('counselors')}
        >
          Counselors ({pagination.total})
        </button>
        {activeTab === 'counselors' && (
          <button 
            className="btn btn-primary create-counselor-btn"
            onClick={() => setShowCreateCounselorForm(true)}
          >
            + Create Counselor
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="user-filters">
        <input
          type="text"
          className="form-input search-input"
          placeholder={`Search ${activeTab}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="form-select status-filter"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        
        {activeTab === 'students' && (
          <div className="export-buttons">
            <button
              className="btn btn-success btn-sm export-btn"
              onClick={() => handleExportStudents('excel')}
              disabled={exporting}
            >
              {exporting ? '📊 Exporting...' : '📊 Export Excel'}
            </button>
            <button
              className="btn btn-secondary btn-sm export-btn"
              onClick={() => handleExportStudents('json')}
              disabled={exporting}
            >
              {exporting ? '📄 Exporting...' : '📄 Export JSON'}
            </button>
          </div>
        )}
      </div>

      {/* User Table */}
      <div className="data-table">
        <div className="table-header">
          <h3 className="table-title">
            {activeTab === 'students' ? 'All Students' : 'All Counselors'}
          </h3>
        </div>

        <div className="table-content">
          {loading ? (
            <div className="table-loading">
              <div className="loading-spinner"></div>
              <p>Loading {activeTab}...</p>
            </div>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  {activeTab === 'students' ? (
                    <>
                      <th>Applications</th>
                      <th>Sessions</th>
                    </>
                  ) : (
                    <>
                      <th>Experience</th>
                      <th>Students</th>
                      <th>Sessions</th>
                    </>
                  )}
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activeTab === 'students' ? (
                  students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="user-info">
                          <div className="user-name">
                            {student.firstName} {student.lastName}
                          </div>
                          <div className="user-username">@{student.username}</div>
                        </div>
                      </td>
                      <td className="user-email">{student.email}</td>
                      <td>
                        <span className={getStatusBadgeClass(student.status)}>
                          {student.status}
                        </span>
                      </td>
                      <td className="user-stat">{student._count?.applications || 0}</td>
                      <td className="user-stat">{student._count?.counselingSessions || 0}</td>
                      <td className="user-date">{formatDate(student.createdAt)}</td>
                      <td>
                        <div className="user-actions">
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => openAssignModal(student)}
                            title={student.studentAssignments && student.studentAssignments.length > 0 ? "Reassign to different counselor" : "Assign counselor to student"}
                          >
                            {student.studentAssignments && student.studentAssignments.length > 0 ? 'Reassign' : 'Assign Counselor'}
                          </button>
                          {student.studentAssignments && student.studentAssignments.length > 0 && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleUnassignCounselor(student.id)}
                              title="Remove counselor assignment"
                            >
                              Unassign
                            </button>
                          )}
                          {student.status === 'ACTIVE' && (
                            <button
                              className="btn btn-warning btn-sm"
                              onClick={() => handleStatusUpdate(student.id, 'SUSPENDED')}
                            >
                              Suspend
                            </button>
                          )}
                          {student.status !== 'ACTIVE' && (
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleStatusUpdate(student.id, 'ACTIVE')}
                            >
                              Activate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  counselors.map((counselor) => (
                    <React.Fragment key={counselor.id}>
                      <tr>
                        <td>
                          <div className="user-info">
                            <div className="user-name">
                              {counselor.firstName} {counselor.lastName}
                            </div>
                            <div className="user-username">@{counselor.username}</div>
                            {counselor.counselorProfile?.specialization && (
                              <div className="user-specialization">
                                {counselor.counselorProfile.specialization.slice(0, 2).join(', ')}
                                {counselor.counselorProfile.specialization.length > 2 && '...'}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="user-email">{counselor.email}</td>
                        <td>
                          <span className={getStatusBadgeClass(counselor.status)}>
                            {counselor.status}
                          </span>
                        </td>
                        <td className="user-stat">
                          {counselor.counselorProfile?.experience || 0} years
                        </td>
                        <td className="user-stat">
                          {counselor._count?.counselorAssignments || 0}/
                          {counselor.counselorProfile?.maxStudents || 50}
                        </td>
                        <td className="user-stat">{counselor._count?.managedSessions || 0}</td>
                        <td className="user-date">{formatDate(counselor.createdAt)}</td>
                        <td>
                          <div className="user-actions">
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => toggleCounselorExpansion(counselor.id)}
                            >
                              {expandedCounselors.has(counselor.id) ? '▲ Hide' : '▼ Students'}
                            </button>
                            {counselor.status === 'ACTIVE' && (
                              <button
                                className="btn btn-warning btn-sm"
                                onClick={() => handleStatusUpdate(counselor.id, 'SUSPENDED')}
                              >
                                Suspend
                              </button>
                            )}
                            {counselor.status !== 'ACTIVE' && (
                              <button
                                className="btn btn-success btn-sm"
                                onClick={() => handleStatusUpdate(counselor.id, 'ACTIVE')}
                              >
                                Activate
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {/* Expanded Student Details Row */}
                      {expandedCounselors.has(counselor.id) && (
                        <tr className="counselor-students-row">
                          <td colSpan={8}>
                            <div className="assigned-students-container">
                              <h4>Assigned Students ({counselor._count?.counselorAssignments || 0})</h4>
                              {counselor.counselorAssignments && counselor.counselorAssignments.length > 0 ? (
                                <div className="students-grid">
                                  {counselor.counselorAssignments.map((assignment: any) => {
                                    const student = assignment.student;
                                    
                                    return (
                                      <div key={student.id} className="student-card">
                                        <div className="student-info">
                                          <h5>{student.firstName} {student.lastName}</h5>
                                          <p className="student-email">{student.email}</p>
                                          <span className={getStatusBadgeClass(student.status)}>
                                            {student.status}
                                          </span>
                                        </div>
                                        
                                        <div className="student-progress">
                                          <div className="progress-item">
                                            <span className="progress-label">Applications:</span>
                                            <span className="progress-value">
                                              {student._count?.applications || 0}
                                            </span>
                                          </div>
                                          
                                          <div className="progress-item">
                                            <span className="progress-label">Sessions:</span>
                                            <span className="progress-value">
                                              {student._count?.counselingSessions || 0}
                                            </span>
                                          </div>
                                          
                                          {student.applications && student.applications.length > 0 && (
                                            <div className="recent-applications">
                                              <h6>Recent Applications:</h6>
                                              {student.applications.map((app: any) => (
                                                <div key={app.id} className="application-item">
                                                  <div className="app-info">
                                                    <span className="app-university">{app.university}</span>
                                                    <span className="app-course">{app.course}</span>
                                                  </div>
                                                  <div className="app-status">
                                                    <span 
                                                      className="status-indicator"
                                                      style={{ 
                                                        backgroundColor: getApplicationStatusColor(app.status),
                                                        color: 'white',
                                                        padding: '2px 8px',
                                                        borderRadius: '12px',
                                                        fontSize: '12px'
                                                      }}
                                                    >
                                                      {app.status?.name || 'Pending'}
                                                    </span>
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="no-students">No students assigned to this counselor yet.</p>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="pagination">
            <button 
              className="pagination-btn"
              onClick={() => setPagination({...pagination, page: pagination.page - 1})}
              disabled={pagination.page === 1}
            >
              Previous
            </button>
            <span className="pagination-info">
              Page {pagination.page} of {pagination.pages} ({pagination.total} total)
            </span>
            <button 
              className="pagination-btn"
              onClick={() => setPagination({...pagination, page: pagination.page + 1})}
              disabled={pagination.page === pagination.pages}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Create Counselor Modal */}
      {showCreateCounselorForm && (
        <div className="modal-overlay">
          <div className="modal-content counselor-form-modal">
            <div className="modal-header">
              <h3>Create New Counselor</h3>
              <button 
                className="modal-close"
                onClick={() => setShowCreateCounselorForm(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreateCounselor} className="counselor-form">
              <div className="form-row">
                <div className="form-group">
                  <label>First Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createCounselorData.firstName}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      firstName: e.target.value
                    })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Last Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createCounselorData.lastName}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      lastName: e.target.value
                    })}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email *</label>
                  <input
                    type="email"
                    className="form-input"
                    value={createCounselorData.email}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      email: e.target.value
                    })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Username *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={createCounselorData.username}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      username: e.target.value
                    })}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Password *</label>
                  <input
                    type="password"
                    className="form-input"
                    value={createCounselorData.password}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      password: e.target.value
                    })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={createCounselorData.phoneNumber}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      phoneNumber: e.target.value
                    })}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Experience (years)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createCounselorData.experience}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      experience: parseInt(e.target.value) || 0
                    })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label>Max Students</label>
                  <input
                    type="number"
                    className="form-input"
                    value={createCounselorData.maxStudents}
                    onChange={(e) => setCreateCounselorData({
                      ...createCounselorData, 
                      maxStudents: parseInt(e.target.value) || 50
                    })}
                    min="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Specializations</label>
                <div className="checkbox-group">
                  {['Business', 'Engineering', 'Medicine', 'Computer Science', 'Arts', 'Law', 'Education'].map(spec => (
                    <label key={spec} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={createCounselorData.specialization.includes(spec)}
                        onChange={() => handleSpecializationChange(spec)}
                      />
                      {spec}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Languages</label>
                <div className="checkbox-group">
                  {['English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Arabic', 'Hindi'].map(lang => (
                    <label key={lang} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={createCounselorData.languages?.includes(lang)}
                        onChange={() => handleLanguageChange(lang)}
                      />
                      {lang}
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Qualifications</label>
                <textarea
                  className="form-input form-textarea"
                  value={createCounselorData.qualifications}
                  onChange={(e) => setCreateCounselorData({
                    ...createCounselorData, 
                    qualifications: e.target.value
                  })}
                  placeholder="Enter qualifications, certifications, etc."
                />
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="btn btn-secondary"
                  onClick={() => setShowCreateCounselorForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Counselor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Counselor Modal */}
      {showAssignModal && selectedStudent && (
        <div className="modal-overlay">
          <div className="modal-content assign-modal">
            <div className="modal-header">
              <h3>Assign Counselor to {selectedStudent.firstName} {selectedStudent.lastName}</h3>
              <button 
                className="modal-close"
                onClick={() => setShowAssignModal(false)}
              >
                ×
              </button>
            </div>
            <div className="assign-modal-body">
              <p>Select a counselor to assign to this student:</p>
              <div className="counselor-list">
                {loading ? (
                  <div className="loading-message">Loading counselors...</div>
                ) : counselors.length === 0 ? (
                  <div className="no-counselors-message">No counselors available</div>
                ) : (
                  counselors
                    .filter(counselor => counselor.status === 'ACTIVE')
                    .filter(counselor => 
                      (counselor._count?.counselorAssignments || 0) < (counselor.counselorProfile?.maxStudents || 50)
                    )
                    .map(counselor => (
                      <div key={counselor.id} className="counselor-card">
                        <div className="counselor-info">
                          <h4>{counselor.firstName} {counselor.lastName}</h4>
                          <p className="counselor-email">{counselor.email}</p>
                          <p className="counselor-stats">
                            {counselor._count?.counselorAssignments || 0}/{counselor.counselorProfile?.maxStudents || 50} students
                            • {counselor.counselorProfile?.experience || 0} years exp
                          </p>
                          {counselor.counselorProfile?.specialization && (
                            <div className="counselor-specializations">
                              {counselor.counselorProfile.specialization.slice(0, 3).map(spec => (
                                <span key={spec} className="specialization-tag">{spec}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <button 
                          className="btn btn-primary"
                          onClick={() => handleAssignCounselor(counselor.id)}
                        >
                          Assign
                        </button>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
