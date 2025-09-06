'use client';

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/adminApi';
import { usePopup } from './PopupProvider';
import '../styles/system-settings.css';

interface SystemSetting {
  id: string;
  key: string;
  value: string;
  type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
  description?: string;
  category: string;
  isPublic: boolean;
  updatedAt: string;
}

interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: string;
  status: string;
  lastLogin?: string;
  createdAt: string;
}

export default function SystemSettings() {
  const { showSuccess, showError, showWarning } = usePopup();
  const [activeTab, setActiveTab] = useState<'general' | 'users' | 'security' | 'notifications'>('general');
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingSetting, setEditingSetting] = useState<SystemSetting | null>(null);

  // Form states
  const [settingFormData, setSettingFormData] = useState({
    key: '',
    value: '',
    type: 'STRING' as 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON',
    description: '',
    category: 'GENERAL',
    isPublic: false
  });

  const [securitySettings, setSecuritySettings] = useState({
    sessionTimeout: '3600',
    maxLoginAttempts: '5',
    passwordMinLength: '8',
    requireMFA: false,
    allowRegistration: true,
    emailVerificationRequired: true
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    applicationUpdates: true,
    systemAlerts: true,
    weeklyReports: false
  });

  useEffect(() => {
    if (activeTab === 'general') {
      fetchSettings();
    } else if (activeTab === 'users') {
      fetchAdminUsers();
    }
  }, [activeTab]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      // This endpoint might not exist in your backend yet
      // const response = await adminAPI.getSystemSettings();
      // setSettings(response);
      // Using mock data for demonstration
      setSettings([
        {
          id: '1',
          key: 'SITE_NAME',
          value: 'EduAdvise CRM',
          type: 'STRING',
          description: 'Name of the application',
          category: 'GENERAL',
          isPublic: true,
          updatedAt: new Date().toISOString()
        },
        {
          id: '2',
          key: 'MAX_FILE_SIZE',
          value: '10485760',
          type: 'NUMBER',
          description: 'Maximum file upload size in bytes',
          category: 'UPLOADS',
          isPublic: false,
          updatedAt: new Date().toISOString()
        },
        {
          id: '3',
          key: 'MAINTENANCE_MODE',
          value: 'false',
          type: 'BOOLEAN',
          description: 'Enable maintenance mode',
          category: 'SYSTEM',
          isPublic: false,
          updatedAt: new Date().toISOString()
        }
      ]);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminUsers = async () => {
    try {
      setLoading(true);
      // Mock data for admin users
      setAdminUsers([
        {
          id: '1',
          firstName: 'Super',
          lastName: 'Admin',
          email: 'admin@eduadvise.com',
          username: 'superadmin',
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          lastLogin: new Date().toISOString(),
          createdAt: new Date(Date.now() - 86400000).toISOString()
        }
      ]);
    } catch (error) {
      console.error('Failed to fetch admin users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSetting) {
        // await adminAPI.updateSystemSetting(editingSetting.id, settingFormData);
        console.log('Update setting:', editingSetting.id, settingFormData);
      } else {
        // await adminAPI.createSystemSetting(settingFormData);
        console.log('Create setting:', settingFormData);
      }
      fetchSettings();
      handleCloseModal();
    } catch (error) {
      console.error('Failed to save setting:', error);
      showError('Save Failed', 'Failed to save setting');
    }
  };

  const handleDeleteSetting = async (id: string) => {
    showWarning(
      'Delete Setting',
      'Are you sure you want to delete this setting?',
      async () => {
        try {
          // await adminAPI.deleteSystemSetting(id);
          console.log('Delete setting:', id);
          fetchSettings();
          showSuccess('Setting Deleted', 'Setting has been successfully deleted');
        } catch (error) {
          console.error('Failed to delete setting:', error);
          showError('Delete Failed', 'Failed to delete setting');
        }
      }
    );
  };

  const handleEditSetting = (setting: SystemSetting) => {
    setEditingSetting(setting);
    setSettingFormData({
      key: setting.key,
      value: setting.value,
      type: setting.type,
      description: setting.description || '',
      category: setting.category,
      isPublic: setting.isPublic
    });
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingSetting(null);
    setSettingFormData({
      key: '',
      value: '',
      type: 'STRING' as 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON',
      description: '',
      category: 'GENERAL',
      isPublic: false
    });
  };

  const handleSecurityUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // await adminAPI.updateSecuritySettings(securitySettings);
      console.log('Update security settings:', securitySettings);
      showSuccess('Settings Updated', 'Security settings updated successfully');
    } catch (error) {
      console.error('Failed to update security settings:', error);
      showError('Update Failed', 'Failed to update security settings');
    }
  };

  const handleNotificationUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // await adminAPI.updateNotificationSettings(notificationSettings);
      console.log('Update notification settings:', notificationSettings);
      showSuccess('Settings Updated', 'Notification settings updated successfully');
    } catch (error) {
      console.error('Failed to update notification settings:', error);
      showError('Update Failed', 'Failed to update notification settings');
    }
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

  const getSettingValueDisplay = (setting: SystemSetting) => {
    switch (setting.type) {
      case 'BOOLEAN':
        return setting.value === 'true' ? '✓ Enabled' : '✗ Disabled';
      case 'NUMBER':
        return parseInt(setting.value).toLocaleString();
      case 'JSON':
        return 'JSON Object';
      default:
        return setting.value;
    }
  };

  return (
    <div className="system-settings">
      <div className="system-settings-header">
        <h2 className="section-title">System Settings</h2>
        <p className="section-subtitle">Configure system-wide settings and preferences</p>
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button 
          className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          General Settings
        </button>
        <button 
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Admin Users
        </button>
        <button 
          className={`tab-btn ${activeTab === 'security' ? 'active' : ''}`}
          onClick={() => setActiveTab('security')}
        >
          Security
        </button>
        <button 
          className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          Notifications
        </button>
      </div>

      {/* General Settings Tab */}
      {activeTab === 'general' && (
        <div className="settings-content">
          <div className="settings-actions">
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              Add New Setting
            </button>
          </div>

          <div className="data-table">
            <div className="table-header">
              <h3 className="table-title">System Settings ({settings.length})</h3>
            </div>

            <div className="table-content">
              {loading ? (
                <div className="table-loading">
                  <div className="loading-spinner"></div>
                  <p>Loading settings...</p>
                </div>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Key</th>
                      <th>Value</th>
                      <th>Type</th>
                      <th>Category</th>
                      <th>Visibility</th>
                      <th>Last Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {settings.map((setting) => (
                      <tr key={setting.id}>
                        <td>
                          <div className="setting-key">
                            <div className="key-name">{setting.key}</div>
                            {setting.description && (
                              <div className="key-description">{setting.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="setting-value">
                          {getSettingValueDisplay(setting)}
                        </td>
                        <td>
                          <span className="type-badge">{setting.type}</span>
                        </td>
                        <td className="setting-category">{setting.category}</td>
                        <td>
                          <span className={`visibility-badge ${setting.isPublic ? 'public' : 'private'}`}>
                            {setting.isPublic ? 'Public' : 'Private'}
                          </span>
                        </td>
                        <td className="setting-date">{formatDate(setting.updatedAt)}</td>
                        <td>
                          <div className="setting-actions">
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => handleEditSetting(setting)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteSetting(setting.id)}
                            >
                              Delete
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
        </div>
      )}

      {/* Admin Users Tab */}
      {activeTab === 'users' && (
        <div className="settings-content">
          <div className="data-table">
            <div className="table-header">
              <h3 className="table-title">Admin Users ({adminUsers.length})</h3>
              <button className="btn btn-primary btn-sm">
                Create Admin User
              </button>
            </div>

            <div className="table-content">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Last Login</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="user-info">
                          <div className="user-name">
                            {user.firstName} {user.lastName}
                          </div>
                          <div className="user-username">@{user.username}</div>
                        </div>
                      </td>
                      <td className="user-email">{user.email}</td>
                      <td>
                        <span className="role-badge">{user.role.replace('_', ' ')}</span>
                      </td>
                      <td>
                        <span className={`status-badge status-${user.status.toLowerCase()}`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="user-date">
                        {user.lastLogin ? formatDate(user.lastLogin) : 'Never'}
                      </td>
                      <td className="user-date">{formatDate(user.createdAt)}</td>
                      <td>
                        <div className="user-actions">
                          <button className="btn btn-primary btn-sm">
                            Edit
                          </button>
                          <button className="btn btn-warning btn-sm">
                            Reset Password
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Security Settings Tab */}
      {activeTab === 'security' && (
        <div className="settings-content">
          <form onSubmit={handleSecurityUpdate} className="settings-form">
            <div className="form-section">
              <h3 className="form-section-title">Authentication Settings</h3>
              
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Session Timeout (seconds)</label>
                  <input
                    type="number"
                    className="form-input"
                    value={securitySettings.sessionTimeout}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      sessionTimeout: e.target.value
                    })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Max Login Attempts</label>
                  <input
                    type="number"
                    className="form-input"
                    value={securitySettings.maxLoginAttempts}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      maxLoginAttempts: e.target.value
                    })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password Min Length</label>
                  <input
                    type="number"
                    className="form-input"
                    value={securitySettings.passwordMinLength}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      passwordMinLength: e.target.value
                    })}
                  />
                </div>
              </div>

              <div className="form-checkboxes">
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="requireMFA"
                    checked={securitySettings.requireMFA}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      requireMFA: e.target.checked
                    })}
                  />
                  <label htmlFor="requireMFA">Require Multi-Factor Authentication</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="allowRegistration"
                    checked={securitySettings.allowRegistration}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      allowRegistration: e.target.checked
                    })}
                  />
                  <label htmlFor="allowRegistration">Allow User Registration</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="emailVerificationRequired"
                    checked={securitySettings.emailVerificationRequired}
                    onChange={(e) => setSecuritySettings({
                      ...securitySettings,
                      emailVerificationRequired: e.target.checked
                    })}
                  />
                  <label htmlFor="emailVerificationRequired">Require Email Verification</label>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Update Security Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="settings-content">
          <form onSubmit={handleNotificationUpdate} className="settings-form">
            <div className="form-section">
              <h3 className="form-section-title">Notification Preferences</h3>
              
              <div className="form-checkboxes">
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="emailNotifications"
                    checked={notificationSettings.emailNotifications}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      emailNotifications: e.target.checked
                    })}
                  />
                  <label htmlFor="emailNotifications">Email Notifications</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="smsNotifications"
                    checked={notificationSettings.smsNotifications}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      smsNotifications: e.target.checked
                    })}
                  />
                  <label htmlFor="smsNotifications">SMS Notifications</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="pushNotifications"
                    checked={notificationSettings.pushNotifications}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      pushNotifications: e.target.checked
                    })}
                  />
                  <label htmlFor="pushNotifications">Push Notifications</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="applicationUpdates"
                    checked={notificationSettings.applicationUpdates}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      applicationUpdates: e.target.checked
                    })}
                  />
                  <label htmlFor="applicationUpdates">Application Status Updates</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="systemAlerts"
                    checked={notificationSettings.systemAlerts}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      systemAlerts: e.target.checked
                    })}
                  />
                  <label htmlFor="systemAlerts">System Alerts</label>
                </div>
                <div className="form-checkbox">
                  <input
                    type="checkbox"
                    id="weeklyReports"
                    checked={notificationSettings.weeklyReports}
                    onChange={(e) => setNotificationSettings({
                      ...notificationSettings,
                      weeklyReports: e.target.checked
                    })}
                  />
                  <label htmlFor="weeklyReports">Weekly Reports</label>
                </div>
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                Update Notification Settings
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create/Edit Setting Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingSetting ? 'Edit Setting' : 'Create New Setting'}</h3>
              <button className="modal-close" onClick={handleCloseModal}>×</button>
            </div>

            <form onSubmit={handleSubmitSetting} className="modal-form">
              <div className="form-group">
                <label className="form-label">Setting Key *</label>
                <input
                  type="text"
                  className="form-input"
                  value={settingFormData.key}
                  onChange={(e) => setSettingFormData({ ...settingFormData, key: e.target.value })}
                  placeholder="e.g., SITE_NAME, MAX_FILE_SIZE"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Type *</label>
                <select
                  className="form-select"
                  value={settingFormData.type}
                  onChange={(e) => setSettingFormData({ 
                    ...settingFormData, 
                    type: e.target.value as 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON'
                  })}
                  required
                >
                  <option value="STRING">String</option>
                  <option value="NUMBER">Number</option>
                  <option value="BOOLEAN">Boolean</option>
                  <option value="JSON">JSON</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Value *</label>
                {settingFormData.type === 'BOOLEAN' ? (
                  <select
                    className="form-select"
                    value={settingFormData.value}
                    onChange={(e) => setSettingFormData({ ...settingFormData, value: e.target.value })}
                    required
                  >
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                ) : settingFormData.type === 'JSON' ? (
                  <textarea
                    className="form-textarea"
                    rows={4}
                    value={settingFormData.value}
                    onChange={(e) => setSettingFormData({ ...settingFormData, value: e.target.value })}
                    placeholder='{"key": "value"}'
                    required
                  />
                ) : (
                  <input
                    type={settingFormData.type === 'NUMBER' ? 'number' : 'text'}
                    className="form-input"
                    value={settingFormData.value}
                    onChange={(e) => setSettingFormData({ ...settingFormData, value: e.target.value })}
                    required
                  />
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={settingFormData.category}
                  onChange={(e) => setSettingFormData({ ...settingFormData, category: e.target.value })}
                >
                  <option value="GENERAL">General</option>
                  <option value="SYSTEM">System</option>
                  <option value="SECURITY">Security</option>
                  <option value="UPLOADS">Uploads</option>
                  <option value="EMAIL">Email</option>
                  <option value="SMS">SMS</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  value={settingFormData.description}
                  onChange={(e) => setSettingFormData({ ...settingFormData, description: e.target.value })}
                  placeholder="Brief description of what this setting controls"
                />
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="isPublic"
                  checked={settingFormData.isPublic}
                  onChange={(e) => setSettingFormData({ ...settingFormData, isPublic: e.target.checked })}
                />
                <label htmlFor="isPublic">Public Setting (visible to frontend)</label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSetting ? 'Update Setting' : 'Create Setting'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
