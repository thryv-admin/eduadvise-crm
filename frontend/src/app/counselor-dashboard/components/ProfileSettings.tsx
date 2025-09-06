'use client';

import React, { useState, useEffect } from 'react';
import '../styles/profile-settings.css';

interface CounselorProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  title: string;
  department: string;
  bio: string;
  specializations: string[];
  education: string[];
  certifications: string[];
  experience: number;
  availableHours: {
    monday: { start: string; end: string; available: boolean };
    tuesday: { start: string; end: string; available: boolean };
    wednesday: { start: string; end: string; available: boolean };
    thursday: { start: string; end: string; available: boolean };
    friday: { start: string; end: string; available: boolean };
    saturday: { start: string; end: string; available: boolean };
    sunday: { start: string; end: string; available: boolean };
  };
  preferences: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    sessionReminders: boolean;
    weeklyReports: boolean;
    theme: 'light' | 'dark' | 'auto';
    language: string;
  };
}

export default function ProfileSettings() {
  const [profile, setProfile] = useState<CounselorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    // TODO: Replace with actual API call
    // Simulated data for now
    setTimeout(() => {
      const mockProfile: CounselorProfile = {
        id: 1,
        firstName: 'Dr. Jennifer',
        lastName: 'Wilson',
        email: 'jennifer.wilson@university.edu',
        phone: '(555) 123-4567',
        title: 'Senior Academic Counselor',
        department: 'Student Affairs',
        bio: 'Experienced academic counselor with over 8 years of experience helping students achieve their educational goals. Specialized in STEM programs and graduate school applications.',
        specializations: ['STEM Programs', 'Graduate School Applications', 'Career Counseling', 'Academic Planning'],
        education: [
          'Ph.D. in Educational Psychology - Stanford University (2015)',
          'M.Ed. in Counseling - Harvard Graduate School (2010)',
          'B.A. in Psychology - UC Berkeley (2008)'
        ],
        certifications: [
          'Licensed Professional Counselor (LPC)',
          'Certified Career Counselor (CCC)',
          'Academic Advisor Certificate'
        ],
        experience: 8,
        availableHours: {
          monday: { start: '09:00', end: '17:00', available: true },
          tuesday: { start: '09:00', end: '17:00', available: true },
          wednesday: { start: '10:00', end: '16:00', available: true },
          thursday: { start: '09:00', end: '17:00', available: true },
          friday: { start: '09:00', end: '15:00', available: true },
          saturday: { start: '10:00', end: '14:00', available: false },
          sunday: { start: '10:00', end: '14:00', available: false }
        },
        preferences: {
          emailNotifications: true,
          smsNotifications: false,
          sessionReminders: true,
          weeklyReports: true,
          theme: 'light',
          language: 'en'
        }
      };
      
      setProfile(mockProfile);
      setLoading(false);
    }, 1000);
  };

  const handleSave = async (section: string) => {
    setSaving(true);
    try {
      // TODO: Implement actual API call to save profile
      console.log('Saving profile section:', section, profile);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile. Please try again.' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      setTimeout(() => setMessage(null), 3000);
      return;
    }

    setSaving(true);
    try {
      // TODO: Implement actual API call to change password
      console.log('Changing password');
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to change password. Please try again.' });
      setTimeout(() => setMessage(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const addSpecialization = () => {
    if (profile) {
      setProfile({
        ...profile,
        specializations: [...profile.specializations, '']
      });
    }
  };

  const removeSpecialization = (index: number) => {
    if (profile) {
      setProfile({
        ...profile,
        specializations: profile.specializations.filter((_, i) => i !== index)
      });
    }
  };

  const updateSpecialization = (index: number, value: string) => {
    if (profile) {
      const newSpecializations = [...profile.specializations];
      newSpecializations[index] = value;
      setProfile({
        ...profile,
        specializations: newSpecializations
      });
    }
  };

  if (loading) {
    return (
      <div className="profile-settings loading">
        <div className="loading-spinner"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-settings error">
        <div className="error-message">
          <h3>Error Loading Profile</h3>
          <p>Unable to load profile information. Please refresh the page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-settings">
      <div className="settings-header">
        <h2 className="section-title" >Profile Settings</h2>
        <p className="section-subtitle">Manage your profile information and preferences</p>
        
        {message && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}
      </div>

      <div className="settings-container">
        {/* Navigation Tabs */}
        <div className="settings-nav">
          <button 
            className={`nav-tab ${activeTab === 'personal' ? 'active' : ''}`}
            onClick={() => setActiveTab('personal')}
          >
            <span className="tab-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
            </span>
            Personal Info
          </button>
          <button 
            className={`nav-tab ${activeTab === 'professional' ? 'active' : ''}`}
            onClick={() => setActiveTab('professional')}
          >
            <span className="tab-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
              </svg>
            </span>
            Professional
          </button>
          <button 
            className={`nav-tab ${activeTab === 'availability' ? 'active' : ''}`}
            onClick={() => setActiveTab('availability')}
          >
            <span className="tab-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12,6 12,12 16,14"></polyline>
              </svg>
            </span>
            Availability
          </button>
          <button 
            className={`nav-tab ${activeTab === 'preferences' ? 'active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <span className="tab-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M12 1v6m0 6v6m11-7h-6m-6 0H1m19-4.5a4.5 4.5 0 0 1-9 0 4.5 4.5 0 0 1 9 0ZM7 19.5a4.5 4.5 0 0 1-9 0 4.5 4.5 0 0 1 9 0Z"></path>
              </svg>
            </span>
            Preferences
          </button>
          <button 
            className={`nav-tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <span className="tab-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <circle cx="12" cy="16" r="1"></circle>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
            </span>
            Security
          </button>
        </div>

        {/* Tab Content */}
        <div className="settings-content">
          {/* Personal Information Tab */}
          {activeTab === 'personal' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>Personal Information</h3>
                <p>Update your basic personal details</p>
              </div>

              <form className="settings-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label>First Name</label>
                    <input
                      type="text"
                      value={profile.firstName}
                      onChange={(e) => setProfile({...profile, firstName: e.target.value})}
                      placeholder="Enter first name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Last Name</label>
                    <input
                      type="text"
                      value={profile.lastName}
                      onChange={(e) => setProfile({...profile, lastName: e.target.value})}
                      placeholder="Enter last name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>
                    <input
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({...profile, email: e.target.value})}
                      placeholder="Enter email address"
                    />
                  </div>

                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({...profile, phone: e.target.value})}
                      placeholder="Enter phone number"
                    />
                  </div>

                  <div className="form-group full-width">
                    <label>Bio</label>
                    <textarea
                      value={profile.bio}
                      onChange={(e) => setProfile({...profile, bio: e.target.value})}
                      placeholder="Write a brief bio about yourself"
                      rows={4}
                    />
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn primary"
                    onClick={() => handleSave('personal')}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Professional Information Tab */}
          {activeTab === 'professional' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>Professional Information</h3>
                <p>Manage your professional credentials and specializations</p>
              </div>

              <form className="settings-form">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Job Title</label>
                    <input
                      type="text"
                      value={profile.title}
                      onChange={(e) => setProfile({...profile, title: e.target.value})}
                      placeholder="Enter job title"
                    />
                  </div>

                  <div className="form-group">
                    <label>Department</label>
                    <input
                      type="text"
                      value={profile.department}
                      onChange={(e) => setProfile({...profile, department: e.target.value})}
                      placeholder="Enter department"
                    />
                  </div>

                  <div className="form-group">
                    <label>Years of Experience</label>
                    <input
                      type="number"
                      value={profile.experience}
                      onChange={(e) => setProfile({...profile, experience: parseInt(e.target.value)})}
                      min="0"
                      max="50"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Specializations</label>
                  <div className="specializations-list">
                    {profile.specializations.map((spec, index) => (
                      <div key={index} className="specialization-item">
                        <input
                          type="text"
                          value={spec}
                          onChange={(e) => updateSpecialization(index, e.target.value)}
                          placeholder="Enter specialization"
                        />
                        <button
                          type="button"
                          className="remove-btn"
                          onClick={() => removeSpecialization(index)}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="add-btn"
                      onClick={addSpecialization}
                    >
                      ➕ Add Specialization
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>Education</label>
                  <div className="education-list">
                    {profile.education.map((edu, index) => (
                      <div key={index} className="education-item">
                        <input
                          type="text"
                          value={edu}
                          onChange={(e) => {
                            const newEducation = [...profile.education];
                            newEducation[index] = e.target.value;
                            setProfile({...profile, education: newEducation});
                          }}
                          placeholder="Enter education details"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label>Certifications</label>
                  <div className="certifications-list">
                    {profile.certifications.map((cert, index) => (
                      <div key={index} className="certification-item">
                        <input
                          type="text"
                          value={cert}
                          onChange={(e) => {
                            const newCertifications = [...profile.certifications];
                            newCertifications[index] = e.target.value;
                            setProfile({...profile, certifications: newCertifications});
                          }}
                          placeholder="Enter certification"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn primary"
                    onClick={() => handleSave('professional')}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Availability Tab */}
          {activeTab === 'availability' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>Availability Settings</h3>
                <p>Set your working hours for each day of the week</p>
              </div>

              <form className="settings-form">
                <div className="availability-grid">
                  {Object.entries(profile.availableHours).map(([day, hours]) => (
                    <div key={day} className="availability-day">
                      <div className="day-header">
                        <label className="day-label">{day.charAt(0).toUpperCase() + day.slice(1)}</label>
                        <label className="checkbox-container">
                          <input
                            type="checkbox"
                            checked={hours.available}
                            onChange={(e) => setProfile({
                              ...profile,
                              availableHours: {
                                ...profile.availableHours,
                                [day]: {...hours, available: e.target.checked}
                              }
                            })}
                          />
                          <span className="checkbox-label">Available</span>
                        </label>
                      </div>
                      
                      {hours.available && (
                        <div className="time-inputs">
                          <div className="time-group">
                            <label>Start Time</label>
                            <input
                              type="time"
                              value={hours.start}
                              onChange={(e) => setProfile({
                                ...profile,
                                availableHours: {
                                  ...profile.availableHours,
                                  [day]: {...hours, start: e.target.value}
                                }
                              })}
                            />
                          </div>
                          <div className="time-group">
                            <label>End Time</label>
                            <input
                              type="time"
                              value={hours.end}
                              onChange={(e) => setProfile({
                                ...profile,
                                availableHours: {
                                  ...profile.availableHours,
                                  [day]: {...hours, end: e.target.value}
                                }
                              })}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn primary"
                    onClick={() => handleSave('availability')}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Preferences Tab */}
          {activeTab === 'preferences' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>Application Preferences</h3>
                <p>Configure your notification and display preferences</p>
              </div>

              <form className="settings-form">
                <div className="preferences-grid">
                  <div className="preference-group">
                    <h4>Notifications</h4>
                    <div className="preference-items">
                      <label className="preference-item">
                        <input
                          type="checkbox"
                          checked={profile.preferences.emailNotifications}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, emailNotifications: e.target.checked}
                          })}
                        />
                        <div className="preference-content">
                          <span className="preference-label">Email Notifications</span>
                          <span className="preference-description">Receive updates via email</span>
                        </div>
                      </label>

                      <label className="preference-item">
                        <input
                          type="checkbox"
                          checked={profile.preferences.smsNotifications}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, smsNotifications: e.target.checked}
                          })}
                        />
                        <div className="preference-content">
                          <span className="preference-label">SMS Notifications</span>
                          <span className="preference-description">Receive text message alerts</span>
                        </div>
                      </label>

                      <label className="preference-item">
                        <input
                          type="checkbox"
                          checked={profile.preferences.sessionReminders}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, sessionReminders: e.target.checked}
                          })}
                        />
                        <div className="preference-content">
                          <span className="preference-label">Session Reminders</span>
                          <span className="preference-description">Get reminded before scheduled sessions</span>
                        </div>
                      </label>

                      <label className="preference-item">
                        <input
                          type="checkbox"
                          checked={profile.preferences.weeklyReports}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, weeklyReports: e.target.checked}
                          })}
                        />
                        <div className="preference-content">
                          <span className="preference-label">Weekly Reports</span>
                          <span className="preference-description">Receive weekly activity summaries</span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="preference-group">
                    <h4>Display Settings</h4>
                    <div className="preference-items">
                      <div className="form-group">
                        <label>Theme</label>
                        <select
                          value={profile.preferences.theme}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, theme: e.target.value as 'light' | 'dark' | 'auto'}
                          })}
                        >
                          <option value="light">Light</option>
                          <option value="dark">Dark</option>
                          <option value="auto">Auto</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Language</label>
                        <select
                          value={profile.preferences.language}
                          onChange={(e) => setProfile({
                            ...profile,
                            preferences: {...profile.preferences, language: e.target.value}
                          })}
                        >
                          <option value="en">English</option>
                          <option value="es">Spanish</option>
                          <option value="fr">French</option>
                          <option value="zh">Chinese</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button 
                    type="button"
                    className="btn primary"
                    onClick={() => handleSave('preferences')}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="settings-section">
              <div className="section-header">
                <h3>Security Settings</h3>
                <p>Manage your account security and password</p>
              </div>

              <form className="settings-form" onSubmit={handlePasswordChange}>
                <div className="form-group">
                  <label>Current Password</label>
                  <input
                    type="password"
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                    placeholder="Enter current password"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    value={passwordData.newPassword}
                    onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                    placeholder="Enter new password"
                    minLength={8}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordData.confirmPassword}
                    onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                    placeholder="Confirm new password"
                    minLength={8}
                    required
                  />
                </div>

                <div className="security-info">
                  <h4>Password Requirements:</h4>
                  <ul>
                    <li>At least 8 characters long</li>
                    <li>Include uppercase and lowercase letters</li>
                    <li>Include at least one number</li>
                    <li>Include at least one special character</li>
                  </ul>
                </div>

                <div className="form-actions">
                  <button 
                    type="submit"
                    className="btn primary"
                    disabled={saving}
                  >
                    {saving ? 'Changing Password...' : 'Change Password'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}