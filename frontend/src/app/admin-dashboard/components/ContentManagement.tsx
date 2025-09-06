'use client';

import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../../lib/adminApi';
import { usePopup } from './PopupProvider';
import '../styles/content-management.css';

interface ProfileField {
  id: string;
  name: string;
  type: string;
  label: string;
  required: boolean;
  options?: string[];
  category: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

interface DocumentTemplate {
  id: string;
  name: string;
  type: string;
  description?: string;
  requirements: string[];
  isRequired: boolean;
  category: string;
  order: number;
  isActive: boolean;
  createdAt: string;
}

export default function ContentManagement() {
  const { showSuccess, showError, showWarning } = usePopup();
  const [activeTab, setActiveTab] = useState<'profile-fields' | 'documents'>('profile-fields');
  const [profileFields, setProfileFields] = useState<ProfileField[]>([]);
  const [documentTemplates, setDocumentTemplates] = useState<DocumentTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Form states
  const [formData, setFormData] = useState<any>({
    name: '',
    type: '',
    label: '',
    description: '',
    required: false,
    isRequired: false,
    category: '',
    options: [],
    requirements: [],
    isActive: true
  });

  useEffect(() => {
    if (activeTab === 'profile-fields') {
      fetchProfileFields();
    } else {
      fetchDocumentTemplates();
    }
  }, [activeTab]);

  const fetchProfileFields = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getProfileFields();
      // Check if response is an object with a fields property
      if (response && response.fields) {
        setProfileFields(response.fields);
      } else if (Array.isArray(response)) {
        // If response is already an array, use it directly
        setProfileFields(response);
      } else {
        // Handle unexpected response format
        console.error('Unexpected profile fields response format:', response);
        setProfileFields([]);
      }
    } catch (error) {
      console.error('Failed to fetch profile fields:', error);
      setProfileFields([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDocumentTemplates = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getDocumentTemplates();
      // Check if response is an object with a fields property (similar structure to profile fields)
      if (response && response.fields) {
        setDocumentTemplates(response.fields);
      } else if (Array.isArray(response)) {
        // If response is already an array, use it directly
        setDocumentTemplates(response);
      } else {
        // Handle unexpected response format
        console.error('Unexpected document templates response format:', response);
        setDocumentTemplates([]);
      }
    } catch (error) {
      console.error('Failed to fetch document templates:', error);
      setDocumentTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (activeTab === 'profile-fields') {
        if (editingItem) {
          await adminAPI.updateProfileField(editingItem.id, formData);
        } else {
          await adminAPI.createProfileField(formData);
        }
        fetchProfileFields();
      } else {
        if (editingItem) {
          await adminAPI.updateDocumentTemplate(editingItem.id, formData);
        } else {
          await adminAPI.createDocumentTemplate(formData);
        }
        fetchDocumentTemplates();
      }
      handleCloseModal();
    } catch (error) {
      console.error('Failed to save item:', error);
      showError('Save Failed', 'Failed to save item');
    }
  };

  const handleDelete = async (id: string) => {
    showWarning(
      'Delete Item',
      'Are you sure you want to delete this item?',
      async () => {
        try {
          if (activeTab === 'profile-fields') {
            await adminAPI.deleteProfileField(id);
            fetchProfileFields();
            showSuccess('Field Deleted', 'Profile field has been successfully deleted');
          } else {
            await adminAPI.deleteDocumentTemplate(id);
            fetchDocumentTemplates();
            showSuccess('Template Deleted', 'Document template has been successfully deleted');
          }
        } catch (error) {
          console.error('Failed to delete item:', error);
          showError('Delete Failed', 'Failed to delete item');
        }
      }
    );
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({ ...item });
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
    setEditingItem(null);
    setFormData({
      name: '',
      type: '',
      label: '',
      description: '',
      required: false,
      isRequired: false,
      category: '',
      options: [],
      requirements: [],
      isActive: true
    });
  };

  const handleArrayInput = (field: 'options' | 'requirements', value: string) => {
    const items = value.split('\n').filter(item => item.trim() !== '');
    setFormData({ ...formData, [field]: items });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="content-management">
      <div className="content-management-header">
        <h2 className="section-title">Content Management</h2>
        <p className="section-subtitle">Manage profile fields and document templates</p>
      </div>

      {/* Tab Navigation */}
      <div className="tab-navigation">
        <button 
          className={`tab-btn ${activeTab === 'profile-fields' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile-fields')}
        >
          Profile Fields ({profileFields.length})
        </button>
        <button 
          className={`tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          Document Templates ({documentTemplates.length})
        </button>
      </div>

      {/* Create Button */}
      <div className="content-actions">
        <button
          className="btn btn-primary"
          onClick={() => setShowCreateModal(true)}
        >
          Create New {activeTab === 'profile-fields' ? 'Profile Field' : 'Document Template'}
        </button>
      </div>

      {/* Content Table */}
      <div className="data-table">
        <div className="table-header">
          <h3 className="table-title">
            {activeTab === 'profile-fields' ? 'Profile Fields' : 'Document Templates'}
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
                  <th>Type</th>
                  <th>Category</th>
                  <th>Required</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {activeTab === 'profile-fields' ? (
                  profileFields.map((field) => (
                    <tr key={field.id}>
                      <td>
                        <div className="item-info">
                          <div className="item-name">{field.name}</div>
                          <div className="item-label">{field.label}</div>
                        </div>
                      </td>
                      <td>
                        <span className="type-badge">{field.type}</span>
                      </td>
                      <td className="item-category">{field.category}</td>
                      <td>
                        <span className={`status-badge ${field.required ? 'status-required' : 'status-optional'}`}>
                          {field.required ? 'Required' : 'Optional'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${field.isActive ? 'status-active' : 'status-inactive'}`}>
                          {field.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="item-date">{formatDate(field.createdAt)}</td>
                      <td>
                        <div className="item-actions">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleEdit(field)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(field.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  documentTemplates.map((template) => (
                    <tr key={template.id}>
                      <td>
                        <div className="item-info">
                          <div className="item-name">{template.name}</div>
                          {template.description && (
                            <div className="item-description">{template.description}</div>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="type-badge">{template.type}</span>
                      </td>
                      <td className="item-category">{template.category}</td>
                      <td>
                        <span className={`status-badge ${template.isRequired ? 'status-required' : 'status-optional'}`}>
                          {template.isRequired ? 'Required' : 'Optional'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${template.isActive ? 'status-active' : 'status-inactive'}`}>
                          {template.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="item-date">{formatDate(template.createdAt)}</td>
                      <td>
                        <div className="item-actions">
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleEdit(template)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(template.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>
                {editingItem ? 'Edit' : 'Create New'} {activeTab === 'profile-fields' ? 'Profile Field' : 'Document Template'}
              </h3>
              <button className="modal-close" onClick={handleCloseModal}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              {activeTab === 'profile-fields' ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Label *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.label}
                      onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      required
                    >
                      <option value="">Select Type</option>
                      <option value="TEXT">Text</option>
                      <option value="EMAIL">Email</option>
                      <option value="NUMBER">Number</option>
                      <option value="DATE">Date</option>
                      <option value="SELECT">Select</option>
                      <option value="MULTISELECT">Multi-Select</option>
                      <option value="TEXTAREA">Textarea</option>
                      <option value="BOOLEAN">Boolean</option>
                    </select>
                  </div>

                  {(formData.type === 'SELECT' || formData.type === 'MULTISELECT') && (
                    <div className="form-group">
                      <label className="form-label">Options (one per line)</label>
                      <textarea
                        className="form-textarea"
                        rows={4}
                        value={formData.options?.join('\n') || ''}
                        onChange={(e) => handleArrayInput('options', e.target.value)}
                        placeholder="Option 1&#10;Option 2&#10;Option 3"
                      />
                    </div>
                  )}

                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      id="required"
                      checked={formData.required}
                      onChange={(e) => setFormData({ ...formData, required: e.target.checked })}
                    />
                    <label htmlFor="required">Required Field</label>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-textarea"
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Type *</label>
                    <select
                      className="form-select"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      required
                    >
                      <option value="">Select Type</option>
                      <option value="ACADEMIC">Academic</option>
                      <option value="PERSONAL">Personal</option>
                      <option value="FINANCIAL">Financial</option>
                      <option value="LEGAL">Legal</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Requirements (one per line)</label>
                    <textarea
                      className="form-textarea"
                      rows={4}
                      value={formData.requirements?.join('\n') || ''}
                      onChange={(e) => handleArrayInput('requirements', e.target.value)}
                      placeholder="Requirement 1&#10;Requirement 2&#10;Requirement 3"
                    />
                  </div>

                  <div className="form-checkbox">
                    <input
                      type="checkbox"
                      id="isRequired"
                      checked={formData.isRequired}
                      onChange={(e) => setFormData({ ...formData, isRequired: e.target.checked })}
                    />
                    <label htmlFor="isRequired">Required Document</label>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label">Category *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  required
                />
              </div>

              <div className="form-checkbox">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                />
                <label htmlFor="isActive">Active</label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
