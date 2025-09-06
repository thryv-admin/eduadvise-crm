'use client';

import React, { useState, useEffect } from 'react';
import '../styles/session-management.css';

interface Session {
  id: number;
  studentName: string;
  studentId: number;
  type: 'individual' | 'group' | 'workshop';
  title: string;
  date: string;
  time: string;
  duration: number;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  mode: 'in-person' | 'online' | 'phone';
  location?: string;
  meetingLink?: string;
  notes?: string;
  agenda?: string[];
}

export default function SessionManagement() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  // New session form state
  const [newSession, setNewSession] = useState({
    studentId: '',
    type: 'individual' as 'individual' | 'group' | 'workshop',
    title: '',
    date: '',
    time: '',
    duration: 60,
    mode: 'online' as 'online' | 'in-person' | 'phone',
    location: '',
    meetingLink: '',
    agenda: ''
  });

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    filterSessions();
  }, [sessions, filterDate, filterStatus, filterType]);

  const fetchSessions = async () => {
    // TODO: Replace with actual API call
    // Simulated data for now
    setTimeout(() => {
      const mockSessions: Session[] = [
        {
          id: 1,
          studentName: 'Alex Chen',
          studentId: 1,
          type: 'individual',
          title: 'College Application Review',
          date: '2024-02-15',
          time: '10:00',
          duration: 60,
          status: 'scheduled',
          mode: 'online',
          meetingLink: 'https://zoom.us/j/123456789',
          agenda: ['Review MIT application', 'Discuss essay feedback', 'Plan next steps'],
          notes: 'Student needs help with personal statement'
        },
        {
          id: 2,
          studentName: 'Sarah Johnson',
          studentId: 2,
          type: 'individual',
          title: 'Medical School Preparation',
          date: '2024-02-16',
          time: '14:00',
          duration: 90,
          status: 'scheduled',
          mode: 'in-person',
          location: 'Office 201',
          agenda: ['MCAT score review', 'Medical school selection', 'Interview preparation'],
          notes: 'Strong candidate, needs confidence building'
        },
        {
          id: 3,
          studentName: 'Michael Brown',
          studentId: 3,
          type: 'individual',
          title: 'Career Guidance Session',
          date: '2024-02-14',
          time: '11:00',
          duration: 45,
          status: 'completed',
          mode: 'online',
          meetingLink: 'https://meet.google.com/abc-defg-hij',
          agenda: ['Explore business programs', 'Discuss internship opportunities'],
          notes: 'Student showed good engagement, follow up on internship applications'
        },
        {
          id: 4,
          studentName: 'Emily Davis',
          studentId: 4,
          type: 'group',
          title: 'Physics Graduate School Workshop',
          date: '2024-02-18',
          time: '15:00',
          duration: 120,
          status: 'scheduled',
          mode: 'in-person',
          location: 'Conference Room A',
          agenda: ['Graduate school application process', 'Research opportunities', 'Funding options'],
          notes: 'Workshop for physics majors interested in graduate studies'
        },
        {
          id: 5,
          studentName: 'Jennifer Lee',
          studentId: 5,
          type: 'individual',
          title: 'Scholarship Application Help',
          date: '2024-02-12',
          time: '09:30',
          duration: 60,
          status: 'no-show',
          mode: 'online',
          meetingLink: 'https://zoom.us/j/987654321',
          notes: 'Student did not attend, need to reschedule'
        }
      ];
      
      setSessions(mockSessions);
      setLoading(false);
    }, 1000);
  };

  const filterSessions = () => {
    let filtered = sessions;

    // Date filter
    if (filterDate) {
      filtered = filtered.filter(session => session.date === filterDate);
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(session => session.status === filterStatus);
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter(session => session.type === filterType);
    }

    // Sort by date and time
    filtered = [...filtered].sort((a, b) => {
      const dateTimeA = new Date(`${a.date}T${a.time}`);
      const dateTimeB = new Date(`${b.date}T${b.time}`);
      return dateTimeA.getTime() - dateTimeB.getTime();
    });

    setFilteredSessions(filtered);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'scheduled': return 'status-badge scheduled';
      case 'completed': return 'status-badge completed';
      case 'cancelled': return 'status-badge cancelled';
      case 'no-show': return 'status-badge no-show';
      default: return 'status-badge';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'individual': return '👤';
      case 'group': return '👥';
      case 'workshop': return '🎯';
      default: return '📅';
    }
  };

  const getModeIcon = (mode: string) => {
    switch (mode) {
      case 'online': return '💻';
      case 'in-person': return '🏢';
      case 'phone': return '📞';
      default: return '📅';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const isUpcoming = (date: string, time: string) => {
    const sessionDateTime = new Date(`${date}T${time}`);
    return sessionDateTime > new Date();
  };

  const viewSessionDetails = (session: Session) => {
    setSelectedSession(session);
    setShowModal(true);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Implement session creation API call
    console.log('Creating new session:', newSession);
    setShowCreateModal(false);
    // Reset form
    setNewSession({
      studentId: '',
      type: 'individual' as 'individual' | 'group' | 'workshop',
      title: '',
      date: '',
      time: '',
      duration: 60,
      mode: 'online' as 'online' | 'in-person' | 'phone',
      location: '',
      meetingLink: '',
      agenda: ''
    });
  };

  const updateSessionStatus = (sessionId: number, newStatus: string) => {
    // TODO: Implement status update API call
    console.log('Update session status:', sessionId, newStatus);
  };

  if (loading) {
    return (
      <div className="session-management loading">
        <div className="loading-spinner"></div>
        <p>Loading sessions...</p>
      </div>
    );
  }

  return (
    <div className="session-management">
      <div className="management-header">
        <div className="header-content">
          <h2 className="section-title">Session Management</h2>
          <p className="section-subtitle">Schedule and manage counseling sessions</p>
        </div>
        <div className="header-actions">
          <div className="view-toggle">
            <button 
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              📋 List
            </button>
            <button 
              className={`view-btn ${viewMode === 'calendar' ? 'active' : ''}`}
              onClick={() => setViewMode('calendar')}
            >
              📅 Calendar
            </button>
          </div>
          <button 
            className="btn primary"
            onClick={() => setShowCreateModal(true)}
          >
            <span className="icon">➕</span>
            Schedule Session
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <div className="filter-controls">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="filter-input"
          />

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="no-show">No Show</option>
          </select>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Types</option>
            <option value="individual">Individual</option>
            <option value="group">Group</option>
            <option value="workshop">Workshop</option>
          </select>
        </div>
      </div>

      {/* Sessions List */}
      <div className="sessions-list">
        {filteredSessions.map(session => (
          <div key={session.id} className={`session-card ${session.status} ${!isUpcoming(session.date, session.time) ? 'past' : ''}`}>
            <div className="session-header">
              <div className="session-basic-info">
                <div className="session-title-row">
                  <span className="type-icon">{getTypeIcon(session.type)}</span>
                  <h3 className="session-title">{session.title}</h3>
                  <span className="mode-icon">{getModeIcon(session.mode)}</span>
                </div>
                <div className="session-subtitle">
                  <span className="student-name">{session.studentName}</span>
                  <span className="session-type">{session.type}</span>
                </div>
              </div>
              <div className="session-status-section">
                <span className={getStatusBadgeClass(session.status)}>
                  {session.status}
                </span>
              </div>
            </div>

            <div className="session-details">
              <div className="detail-row">
                <span className="detail-icon">📅</span>
                <div className="detail-content">
                  <span className="detail-label">Date & Time:</span>
                  <span className="detail-value">
                    {formatDate(session.date)} at {formatTime(session.time)}
                  </span>
                </div>
              </div>

              <div className="detail-row">
                <span className="detail-icon">⏱️</span>
                <div className="detail-content">
                  <span className="detail-label">Duration:</span>
                  <span className="detail-value">{session.duration} minutes</span>
                </div>
              </div>

              <div className="detail-row">
                <span className="detail-icon">{getModeIcon(session.mode)}</span>
                <div className="detail-content">
                  <span className="detail-label">Mode:</span>
                  <span className="detail-value">
                    {session.mode === 'online' ? 'Online' : 
                     session.mode === 'in-person' ? 'In-Person' : 'Phone'}
                  </span>
                </div>
              </div>

              {session.location && (
                <div className="detail-row">
                  <span className="detail-icon">📍</span>
                  <div className="detail-content">
                    <span className="detail-label">Location:</span>
                    <span className="detail-value">{session.location}</span>
                  </div>
                </div>
              )}

              {session.meetingLink && (
                <div className="detail-row">
                  <span className="detail-icon">🔗</span>
                  <div className="detail-content">
                    <span className="detail-label">Meeting Link:</span>
                    <a href={session.meetingLink} className="meeting-link" target="_blank" rel="noopener noreferrer">
                      Join Meeting
                    </a>
                  </div>
                </div>
              )}
            </div>

            {session.agenda && session.agenda.length > 0 && (
              <div className="session-agenda">
                <h4 className="agenda-title">Agenda</h4>
                <ul className="agenda-list">
                  {session.agenda.slice(0, 2).map((item, index) => (
                    <li key={index} className="agenda-item">{item}</li>
                  ))}
                  {session.agenda.length > 2 && (
                    <li className="agenda-more">+{session.agenda.length - 2} more items</li>
                  )}
                </ul>
              </div>
            )}

            {session.notes && (
              <div className="session-notes">
                <p className="notes-text">{session.notes}</p>
              </div>
            )}

            <div className="session-actions">
              <button 
                className="action-btn primary"
                onClick={() => viewSessionDetails(session)}
              >
                View Details
              </button>
              {session.status === 'scheduled' && (
                <>
                  <button className="action-btn secondary">
                    Reschedule
                  </button>
                  <button 
                    className="action-btn danger"
                    onClick={() => updateSessionStatus(session.id, 'cancelled')}
                  >
                    Cancel
                  </button>
                </>
              )}
              {session.status === 'scheduled' && session.meetingLink && (
                <a 
                  href={session.meetingLink}
                  className="action-btn success"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Join Now
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Schedule New Session</h3>
              <button 
                className="close-btn"
                onClick={() => setShowCreateModal(false)}
              >
                ✕
              </button>
            </div>
            
            <form className="modal-body" onSubmit={handleCreateSession}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Student</label>
                  <select
                    value={newSession.studentId}
                    onChange={(e) => setNewSession({...newSession, studentId: e.target.value})}
                    required
                  >
                    <option value="">Select Student</option>
                    <option value="1">Alex Chen</option>
                    <option value="2">Sarah Johnson</option>
                    <option value="3">Michael Brown</option>
                    <option value="4">Emily Davis</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Session Type</label>
                  <select
                    value={newSession.type}
                    onChange={(e) => setNewSession({...newSession, type: e.target.value as 'individual' | 'group' | 'workshop'})}
                    required
                  >
                    <option value="individual">Individual</option>
                    <option value="group">Group</option>
                    <option value="workshop">Workshop</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Session Title</label>
                  <input
                    type="text"
                    value={newSession.title}
                    onChange={(e) => setNewSession({...newSession, title: e.target.value})}
                    placeholder="Enter session title"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Date</label>
                  <input
                    type="date"
                    value={newSession.date}
                    onChange={(e) => setNewSession({...newSession, date: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Time</label>
                  <input
                    type="time"
                    value={newSession.time}
                    onChange={(e) => setNewSession({...newSession, time: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Duration (minutes)</label>
                  <select
                    value={newSession.duration}
                    onChange={(e) => setNewSession({...newSession, duration: parseInt(e.target.value)})}
                    required
                  >
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Mode</label>
                  <select
                    value={newSession.mode}
                    onChange={(e) => setNewSession({...newSession, mode: e.target.value as 'online' | 'in-person' | 'phone'})}
                    required
                  >
                    <option value="online">Online</option>
                    <option value="in-person">In-Person</option>
                    <option value="phone">Phone</option>
                  </select>
                </div>

                {newSession.mode === 'in-person' && (
                  <div className="form-group">
                    <label>Location</label>
                    <input
                      type="text"
                      value={newSession.location}
                      onChange={(e) => setNewSession({...newSession, location: e.target.value})}
                      placeholder="Enter meeting location"
                    />
                  </div>
                )}

                {newSession.mode === 'online' && (
                  <div className="form-group">
                    <label>Meeting Link</label>
                    <input
                      type="url"
                      value={newSession.meetingLink}
                      onChange={(e) => setNewSession({...newSession, meetingLink: e.target.value})}
                      placeholder="Enter meeting link"
                    />
                  </div>
                )}

                <div className="form-group full-width">
                  <label>Agenda (optional)</label>
                  <textarea
                    value={newSession.agenda}
                    onChange={(e) => setNewSession({...newSession, agenda: e.target.value})}
                    placeholder="Enter agenda items (one per line)"
                    rows={3}
                  />
                </div>
              </div>
            </form>

            <div className="modal-footer">
              <button 
                type="button" 
                className="btn secondary" 
                onClick={() => setShowCreateModal(false)}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn primary"
                onClick={handleCreateSession}
              >
                Schedule Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Details Modal */}
      {showModal && selectedSession && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Session Details</h3>
              <button 
                className="close-btn"
                onClick={() => setShowModal(false)}
              >
                ✕
              </button>
            </div>
            
            <div className="modal-body">
              <div className="session-full-details">
                <div className="details-section">
                  <h4>Session Information</h4>
                  <div className="details-grid">
                    <div className="detail-item">
                      <label>Title:</label>
                      <span>{selectedSession.title}</span>
                    </div>
                    <div className="detail-item">
                      <label>Student:</label>
                      <span>{selectedSession.studentName}</span>
                    </div>
                    <div className="detail-item">
                      <label>Type:</label>
                      <span>{selectedSession.type}</span>
                    </div>
                    <div className="detail-item">
                      <label>Status:</label>
                      <span className={getStatusBadgeClass(selectedSession.status)}>
                        {selectedSession.status}
                      </span>
                    </div>
                    <div className="detail-item">
                      <label>Date:</label>
                      <span>{formatDate(selectedSession.date)}</span>
                    </div>
                    <div className="detail-item">
                      <label>Time:</label>
                      <span>{formatTime(selectedSession.time)}</span>
                    </div>
                    <div className="detail-item">
                      <label>Duration:</label>
                      <span>{selectedSession.duration} minutes</span>
                    </div>
                    <div className="detail-item">
                      <label>Mode:</label>
                      <span>{selectedSession.mode}</span>
                    </div>
                    {selectedSession.location && (
                      <div className="detail-item">
                        <label>Location:</label>
                        <span>{selectedSession.location}</span>
                      </div>
                    )}
                    {selectedSession.meetingLink && (
                      <div className="detail-item">
                        <label>Meeting Link:</label>
                        <a href={selectedSession.meetingLink} target="_blank" rel="noopener noreferrer">
                          {selectedSession.meetingLink}
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {selectedSession.agenda && selectedSession.agenda.length > 0 && (
                  <div className="details-section">
                    <h4>Agenda</h4>
                    <ul className="agenda-detailed">
                      {selectedSession.agenda.map((item, index) => (
                        <li key={index}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedSession.notes && (
                  <div className="details-section">
                    <h4>Notes</h4>
                    <div className="notes-content">
                      <p>{selectedSession.notes}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn secondary" onClick={() => setShowModal(false)}>
                Close
              </button>
              {selectedSession.status === 'scheduled' && (
                <button className="btn secondary">
                  Reschedule
                </button>
              )}
              <button className="btn primary">
                Edit Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredSessions.length === 0 && !loading && (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No sessions found</h3>
          <p>Schedule your first counseling session to get started</p>
          <button 
            className="btn primary"
            onClick={() => setShowCreateModal(true)}
          >
            Schedule Session
          </button>
        </div>
      )}
    </div>
  );
}