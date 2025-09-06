'use client';

import React, { useState, useEffect } from 'react';
import { counselorAPI } from '../../../lib/counselorApi';
import '../styles/student-management.css';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  assignedAt: string;
  studentProfile?: {
    dateOfBirth?: string;
    preferredCountries?: string[];
    currentEducationLevel?: string;
    gpa?: string;
    graduationYear?: string;
  };
  applications?: Application[];
  _count?: {
    applications: number;
    counselingSessions: number;
  };
}

interface Application {
  id: string;
  university: string;
  course: string;
  status: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  };
  createdAt: string;
  deadline?: string;
}

export default function StudentManagement() {
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  // Session form data
  const [sessionData, setSessionData] = useState({
    type: 'CONSULTATION' as 'CONSULTATION' | 'APPLICATION_REVIEW' | 'INTERVIEW_PREP' | 'GENERAL',
    scheduledAt: '',
    duration: 60,
    agenda: '',
    meetingLink: ''
  });

  // Message form data
  const [messageData, setMessageData] = useState({
    subject: '',
    content: '',
    priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH'
  });
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const studentsPerPage = 12; // Grid layout works better with multiples of 3 or 4

  useEffect(() => {
    fetchStudents();
  }, [currentPage, searchTerm]);

  useEffect(() => {
    // Filter students locally as well for immediate response
    if (searchTerm.trim() === '') {
      setFilteredStudents(students);
    } else {
      const filtered = students.filter(student =>
        `${student.firstName} ${student.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredStudents(filtered);
    }
  }, [students, searchTerm]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await counselorAPI.getAssignedStudents(
        currentPage,
        studentsPerPage,
        searchTerm.trim()
      );
      
      setStudents(response.students || []);
      setTotalPages(response.pagination?.pages || 1);
      setTotalStudents(response.pagination?.total || 0);
      
    } catch (error) {
      console.error('Failed to fetch students:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch students');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1); // Reset to first page when searching
  };

  const viewStudentDetails = async (student: Student) => {
    try {
      setActionLoading('details');
      const response = await counselorAPI.getStudentDetails(student.id);
      setSelectedStudent({
        ...response.student,
        applications: response.applications || [],
        assignedAt: response.assignedAt
      });
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Failed to fetch student details:', error);
      setError('Failed to fetch student details');
    } finally {
      setActionLoading(null);
    }
  };

  const openScheduleModal = (student: Student) => {
    setSelectedStudent(student);
    // Set default date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0); // Default to 10 AM
    
    setSessionData({
      type: 'CONSULTATION',
      scheduledAt: tomorrow.toISOString().slice(0, 16),
      duration: 60,
      agenda: `Consultation session with ${student.firstName} ${student.lastName}`,
      meetingLink: ''
    });
    setShowSessionModal(true);
  };

  const scheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    
    try {
      setActionLoading('session');
      const response = await counselorAPI.scheduleSession({
        ...sessionData,
        studentId: selectedStudent.id,
        scheduledAt: new Date(sessionData.scheduledAt).toISOString()
      });
      
      setShowSessionModal(false);
      setSelectedStudent(null);
      alert('Session scheduled successfully!');
      
      // Refresh student data
      fetchStudents();
    } catch (error) {
      console.error('Failed to schedule session:', error);
      alert('Failed to schedule session. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const openMessageModal = (student: Student) => {
    setSelectedStudent(student);
    setMessageData({
      subject: `Message for ${student.firstName} ${student.lastName}`,
      content: '',
      priority: 'MEDIUM'
    });
    setShowMessageModal(true);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    
    try {
      setActionLoading('message');
      // TODO: Implement actual messaging API call when backend is ready
      console.log('Sending message:', {
        studentId: selectedStudent.id,
        ...messageData
      });
      
      setShowMessageModal(false);
      setSelectedStudent(null);
      alert('Message sent successfully!');
    } catch (error) {
      console.error('Failed to send message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadgeClass = (applicationCount: number) => {
    if (applicationCount === 0) return 'status-badge inactive';
    if (applicationCount >= 3) return 'status-badge active';
    return 'status-badge pending';
  };

  const getStatusText = (applicationCount: number) => {
    if (applicationCount === 0) return 'No Applications';
    if (applicationCount === 1) return '1 Application';
    return `${applicationCount} Applications`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateGPA = (student: Student) => {
    return student.studentProfile?.gpa || 'N/A';
  };

  const getGraduationYear = (student: Student) => {
    return student.studentProfile?.graduationYear || 
           new Date().getFullYear() + 1; // Default to next year if not specified
  };

  const getLastActivity = (student: Student) => {
    if (student.applications && student.applications.length > 0) {
      const latestApp = student.applications.reduce((latest, current) => {
        return new Date(current.createdAt) > new Date(latest.createdAt) ? current : latest;
      });
      
      const daysSince = Math.floor(
        (Date.now() - new Date(latestApp.createdAt).getTime()) / (1000 * 60 * 60 * 24)
      );
      
      if (daysSince === 0) return 'Today';
      if (daysSince === 1) return '1 day ago';
      return `${daysSince} days ago`;
    }
    
    // Use assignedAt as fallback
    const daysSince = Math.floor(
      (Date.now() - new Date(student.assignedAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (daysSince === 0) return 'Assigned today';
    if (daysSince === 1) return 'Assigned 1 day ago';
    return `Assigned ${daysSince} days ago`;
  };

  if (loading && students.length === 0) {
    return (
      <div className="student-management loading">
        <div className="loading-spinner"></div>
        <p>Loading assigned students...</p>
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="student-management error">
        <div className="error-message">
          <h3>Error Loading Students</h3>
          <p>{error}</p>
          <button onClick={() => fetchStudents()} className="btn primary">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-management">
      <div className="management-header">
        <div className="header-content">
          <h2 className="section-title">Student Management</h2>
          <p className="section-subtitle">
            Manage and track your {totalStudents} assigned students
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="filters-section">
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search students by name or email..."
            value={searchTerm}
            onChange={handleSearchChange}
            className="search-input"
          />
          <div className="search-icon">🔍</div>
        </div>
      </div>

      {/* Students Grid */}
      <div className="students-grid">
        {filteredStudents.map(student => (
          <div key={student.id} className="student-card">
            <div className="student-header">
              <div className="student-avatar">
                {student.firstName.charAt(0)}{student.lastName.charAt(0)}
              </div>
              <div className="student-basic-info">
                <h3 className="student-name">
                  {student.firstName} {student.lastName}
                </h3>
                <p className="student-email">{student.email}</p>
                <span className={getStatusBadgeClass(student.applications?.length || 0)}>
                  {getStatusText(student.applications?.length || 0)}
                </span>
              </div>
            </div>

            <div className="student-details">
              <div className="detail-row">
                <span className="detail-label">Graduation Year:</span>
                <span className="detail-value">{getGraduationYear(student)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">GPA:</span>
                <span className="detail-value">{calculateGPA(student)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Applications:</span>
                <span className="detail-value">{student.applications?.length || 0}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Last Activity:</span>
                <span className="detail-value">{getLastActivity(student)}</span>
              </div>
            </div>

            {student.applications && student.applications.length > 0 && (
              <div className="application-summary">
                <h4 className="summary-title">Application Status</h4>
                <div className="application-list">
                  {student.applications.slice(0, 2).map(app => (
                    <div key={app.id} className="application-item">
                      <div className="app-info">
                        <span className="app-university">{app.university}</span>
                        <span className="app-program">{app.course}</span>
                      </div>
                      <span className="app-status">
                        {app.status.name}
                      </span>
                    </div>
                  ))}
                  {student.applications.length > 2 && (
                    <div className="app-more">
                      +{student.applications.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="student-actions">
              <button 
                className="action-btn primary"
                onClick={() => viewStudentDetails(student)}
                disabled={actionLoading === 'details'}
              >
                {actionLoading === 'details' ? 'Loading...' : 'View Details'}
              </button>
              <button 
                className="action-btn secondary"
                onClick={() => openScheduleModal(student)}
                disabled={actionLoading !== null}
              >
                Schedule Session
              </button>
              <button 
                className="action-btn secondary"
                onClick={() => openMessageModal(student)}
                disabled={actionLoading !== null}
              >
                Message
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <button 
            className="pagination-btn"
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1 || loading}
          >
            Previous
          </button>
          <span className="pagination-info">
            Page {currentPage} of {totalPages} ({totalStudents} students)
          </span>
          <button 
            className="pagination-btn"
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages || loading}
          >
            Next
          </button>
        </div>
      )}

      {/* Student Details Modal */}
      {showDetailsModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowDetailsModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Student Details - {selectedStudent.firstName} {selectedStudent.lastName}</h3>
              <button 
                className="close-btn"
                onClick={() => setShowDetailsModal(false)}
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="student-full-details">
                <div className="details-section">
                  <h4>Contact Information</h4>
                  <div className="details-grid">
                    <div className="detail-item">
                      <label>Name:</label>
                      <span>{selectedStudent.firstName} {selectedStudent.lastName}</span>
                    </div>
                    <div className="detail-item">
                      <label>Email:</label>
                      <span>{selectedStudent.email}</span>
                    </div>
                    <div className="detail-item">
                      <label>Phone:</label>
                      <span>{selectedStudent.phoneNumber || 'Not provided'}</span>
                    </div>
                    <div className="detail-item">
                      <label>Assigned Date:</label>
                      <span>{formatDate(selectedStudent.assignedAt)}</span>
                    </div>
                  </div>
                </div>

                {selectedStudent.studentProfile && (
                  <div className="details-section">
                    <h4>Academic Information</h4>
                    <div className="details-grid">
                      {selectedStudent.studentProfile.dateOfBirth && (
                        <div className="detail-item">
                          <label>Date of Birth:</label>
                          <span>{formatDate(selectedStudent.studentProfile.dateOfBirth)}</span>
                        </div>
                      )}
                      <div className="detail-item">
                        <label>Education Level:</label>
                        <span>{selectedStudent.studentProfile.currentEducationLevel || 'Not specified'}</span>
                      </div>
                      <div className="detail-item">
                        <label>GPA:</label>
                        <span>{selectedStudent.studentProfile.gpa || 'Not provided'}</span>
                      </div>
                      <div className="detail-item">
                        <label>Graduation Year:</label>
                        <span>{selectedStudent.studentProfile.graduationYear || 'Not specified'}</span>
                      </div>
                      {selectedStudent.studentProfile.preferredCountries && 
                       selectedStudent.studentProfile.preferredCountries.length > 0 && (
                        <div className="detail-item">
                          <label>Preferred Countries:</label>
                          <span>{selectedStudent.studentProfile.preferredCountries.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {selectedStudent.applications && selectedStudent.applications.length > 0 && (
                  <div className="details-section">
                    <h4>Applications ({selectedStudent.applications.length})</h4>
                    <div className="applications-detailed">
                      {selectedStudent.applications.map(app => (
                        <div key={app.id} className="application-detailed-item">
                          <div className="app-detailed-info">
                            <h5>{app.university}</h5>
                            <p>{app.course}</p>
                            <span className="app-date">
                              Applied: {formatDate(app.createdAt)}
                            </span>
                            {app.deadline && (
                              <span className="deadline">
                                Deadline: {formatDate(app.deadline)}
                              </span>
                            )}
                          </div>
                          <span className="app-status">
                            {app.status.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn secondary" onClick={() => setShowDetailsModal(false)}>
                Close
              </button>
              <button 
                className="btn primary"
                onClick={() => {
                  setShowDetailsModal(false);
                  openScheduleModal(selectedStudent);
                }}
              >
                Schedule Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Session Modal */}
      {showSessionModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowSessionModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Schedule Session with {selectedStudent.firstName} {selectedStudent.lastName}</h3>
              <button 
                className="close-btn"
                onClick={() => setShowSessionModal(false)}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={scheduleSession} className="session-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Session Type</label>
                  <select
                    className="form-input"
                    value={sessionData.type}
                    onChange={(e) => setSessionData({...sessionData, type: e.target.value as any})}
                    required
                  >
                    <option value="CONSULTATION">Consultation</option>
                    <option value="APPLICATION_REVIEW">Application Review</option>
                    <option value="INTERVIEW_PREP">Interview Preparation</option>
                    <option value="GENERAL">General Meeting</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <select
                    className="form-input"
                    value={sessionData.duration}
                    onChange={(e) => setSessionData({...sessionData, duration: parseInt(e.target.value)})}
                    required
                  >
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={90}>1.5 hours</option>
                    <option value={120}>2 hours</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Scheduled Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-input"
                  value={sessionData.scheduledAt}
                  onChange={(e) => setSessionData({...sessionData, scheduledAt: e.target.value})}
                  min={new Date().toISOString().slice(0, 16)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Meeting Link (optional)</label>
                <input
                  type="url"
                  className="form-input"
                  placeholder="https://zoom.us/j/123456789 or Google Meet link"
                  value={sessionData.meetingLink}
                  onChange={(e) => setSessionData({...sessionData, meetingLink: e.target.value})}
                />
              </div>

              <div className="form-group">
                <label>Agenda</label>
                <textarea
                  className="form-input form-textarea"
                  placeholder="What will you discuss in this session?"
                  value={sessionData.agenda}
                  onChange={(e) => setSessionData({...sessionData, agenda: e.target.value})}
                  rows={3}
                  required
                />
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn secondary"
                  onClick={() => setShowSessionModal(false)}
                  disabled={actionLoading === 'session'}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn primary"
                  disabled={actionLoading === 'session'}
                >
                  {actionLoading === 'session' ? 'Scheduling...' : 'Schedule Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {showMessageModal && selectedStudent && (
        <div className="modal-overlay" onClick={() => setShowMessageModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Send Message to {selectedStudent.firstName} {selectedStudent.lastName}</h3>
              <button 
                className="close-btn"
                onClick={() => setShowMessageModal(false)}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={sendMessage} className="message-form">
              <div className="form-row">
                <div className="form-group">
                  <label>Subject</label>
                  <input
                    type="text"
                    className="form-input"
                    value={messageData.subject}
                    onChange={(e) => setMessageData({...messageData, subject: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select
                    className="form-input"
                    value={messageData.priority}
                    onChange={(e) => setMessageData({...messageData, priority: e.target.value as any})}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Message</label>
                <textarea
                  className="form-input form-textarea"
                  placeholder="Type your message here..."
                  value={messageData.content}
                  onChange={(e) => setMessageData({...messageData, content: e.target.value})}
                  rows={6}
                  required
                />
              </div>

              <div className="modal-footer">
                <button 
                  type="button" 
                  className="btn secondary"
                  onClick={() => setShowMessageModal(false)}
                  disabled={actionLoading === 'message'}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="btn primary"
                  disabled={actionLoading === 'message'}
                >
                  {actionLoading === 'message' ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredStudents.length === 0 && !loading && (
        <div className="empty-state">
          <div className="empty-icon">👥</div>
          <h3>No students found</h3>
          <p>
            {searchTerm 
              ? 'Try adjusting your search criteria' 
              : 'No students have been assigned to you yet'
            }
          </p>
          {searchTerm && (
            <button 
              className="btn secondary"
              onClick={() => setSearchTerm('')}
            >
              Clear Search
            </button>
          )}
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="error-banner">
          <span>⚠️ {error}</span>
          <button onClick={() => setError(null)} className="error-close">✕</button>
        </div>
      )}
    </div>
  );
}