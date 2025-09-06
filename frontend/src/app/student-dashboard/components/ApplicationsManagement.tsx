'use client';

import React, { useState, useEffect } from 'react';
import { studentAPI, profileAPI, dynamicProfileAPI } from '../../../lib/api';
import ApplicationForm from './ApplicationForm';
import { usePopup } from './PopupProvider';

interface Application {
  id: string;
  studentId: string;
  
  // Basic Application Details
  university: string;
  course: string;
  country: string;
  studyLevel?: string;
  
  // Personal Information
  dateOfBirth?: string;
  nationality?: string;
  passportNumber?: string;
  currentAddress?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  permanentAddress?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  emergencyContact?: {
    name?: string;
    phone?: string;
    relation?: string;
  };
  
  // Educational Background
  currentEducation?: {
    institution?: string;
    degree?: string;
    fieldOfStudy?: string;
    startDate?: string;
    endDate?: string;
    gpa?: string;
  };
  educationHistory?: Array<{
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    gpa: string;
  }>;
  currentGPA?: string;
  graduationYear?: string;
  
  // Test Scores
  ieltsScore?: string;
  toeflScore?: string;
  greScore?: string;
  gmatScore?: string;
  testScores?: Array<{
    testType: string;
    score: string;
    date: string;
  }>;
  
  // Experience
  workExperience?: Array<{
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    isCurrentJob: boolean;
    responsibilities: string;
  }>;
  extracurriculars?: Array<{
    activity: string;
    role: string;
    startDate: string;
    endDate: string;
    description: string;
  }>;
  achievements?: Array<{
    title: string;
    description: string;
    date: string;
  }>;
  
  // Application Statements
  personalStatement?: string;
  sop?: string;
  whyThisCourse?: string;
  careerGoals?: string;
  
  // Financial Information
  budgetRange?: string;
  scholarshipNeeded?: boolean;
  
  // Timeline
  applicationDate: string;
  deadline?: string;
  preferredStartDate?: string;
  
  // Status and Metadata (from backend relations)
  status: {
    id: string;
    name: string;
    slug: string;
    color?: string;
  } | null;
  
  // Relationships
  assignedCounselor?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  
  // Documents (from backend)
  documentInstances?: Array<{
    id: string;
    name: string;
    fileName: string;
    uploadedAt: string;
    status: string;
  }>;
  
  // Additional Information
  notes?: string;
  additionalInfo?: Record<string, any>;
  
  // Timestamps
  createdAt: string;
  updatedAt: string;
}

interface ApplicationFormData {
  // Basic Details - Required
  university: string;
  course: string;
  country: string;
  studyLevel: string;
  deadline: string;
  preferredStartDate: string;
  
  // Personal Information
  dateOfBirth: string;
  nationality: string;
  passportNumber: string;
  currentAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  permanentAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  
  // Educational Background
  currentEducation: {
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    gpa: string;
  };
  educationHistory: Array<{
    institution: string;
    degree: string;
    fieldOfStudy: string;
    startDate: string;
    endDate: string;
    gpa: string;
  }>;
  currentGPA: string;
  graduationYear: string;
  
  // Test Scores
  ieltsScore: string;
  toeflScore: string;
  greScore: string;
  gmatScore: string;
  testScores: Array<{
    testType: string;
    score: string;
    date: string;
  }>;
  
  // Experience
  workExperience: Array<{
    company: string;
    position: string;
    startDate: string;
    endDate: string;
    isCurrentJob: boolean;
    responsibilities: string;
  }>;
  extracurriculars: Array<{
    activity: string;
    role: string;
    startDate: string;
    endDate: string;
    description: string;
  }>;
  achievements: Array<{
    title: string;
    description: string;
    date: string;
  }>;
  
  // Application Essays
  personalStatement: string;
  sop: string; // Statement of Purpose
  whyThisCourse: string;
  careerGoals: string;
  
  // Financial Information
  budgetRange: string;
  scholarshipNeeded: boolean;
  
  // Additional Information
  additionalInfo: Record<string, any>;
}

export default function ApplicationsManagement() {
  // Enhanced State Management
  const [applications, setApplications] = useState<Application[]>([]);
  const [filteredApplications, setFilteredApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [editingApplication, setEditingApplication] = useState<Application | null>(null);
  const [editingInline, setEditingInline] = useState<string | null>(null); // For inline editing
  const { showSuccess, showError, showWarning } = usePopup();
  
  // Dashboard Stats
  interface DashboardStats {
    totalApplications: number;
    acceptedApplications: number;
    pendingApplications: number;
    completedSessions: number;
  }
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  
  // UI State
  const [selectedApplications, setSelectedApplications] = useState<string[]>([]);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [sortBy, setSortBy] = useState<'createdAt' | 'deadline' | 'university'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Auto-fill state
  interface AutoFillResults {
    updated: boolean;
    fieldsUpdated: string[];
    profileAutoFill?: {
      updated: boolean;
      fieldsUpdated: string[];
    };
  }
  const [autoFillLoading, setAutoFillLoading] = useState<string | null>(null);
  const [autoFillResults, setAutoFillResults] = useState<AutoFillResults | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [filters, setFilters] = useState({
    status: '',
    country: '',
    studyLevel: ''
  });

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  // Load applications and dashboard data
  useEffect(() => {
    loadApplications();
    loadDashboardStats();
  }, [currentPage, statusFilter, filters.status]);

  // Filter and sort applications
  useEffect(() => {
    let filtered = [...applications];
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(app => 
        app.university.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.course.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.country.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply additional filters
    if (filters.country) {
      filtered = filtered.filter(app => app.country === filters.country);
    }
    
    if (filters.studyLevel) {
      filtered = filtered.filter(app => app.studyLevel === filters.studyLevel);
    }
    
    // Sort applications
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'deadline':
          aValue = a.deadline ? new Date(a.deadline).getTime() : 0;
          bValue = b.deadline ? new Date(b.deadline).getTime() : 0;
          break;
        case 'university':
          aValue = a.university.toLowerCase();
          bValue = b.university.toLowerCase();
          break;
        default: // createdAt
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
    
    setFilteredApplications(filtered);
  }, [applications, searchQuery, sortBy, sortOrder, filters]);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const response = await studentAPI.getApplications({
        page: currentPage,
        limit: 10,
        ...(statusFilter && { status: statusFilter }),
        ...(filters.status && { status: filters.status })
      });

      if (response.success !== false) {
        setApplications(response.applications || []);
        
        if (response.pagination) {
          setTotalPages(response.pagination.pages);
        }
      } else {
        setError(response.error || 'Failed to load applications');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load applications');
      console.error('Load applications error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardStats = async () => {
    try {
      const response = await studentAPI.getDashboard();
      if (response.success !== false && response.stats) {
        setDashboardStats(response.stats);
      }
    } catch (err: any) {
      console.error('Failed to load dashboard stats:', err);
    }
  };

  const fetchApplications = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.page,
        limit: pagination.limit
      };
      
      if (filters.status) params.status = filters.status;
      
      const response = await studentAPI.getApplications(params);
      
      if (response.applications) {
        setApplications(response.applications);
        setPagination(prev => ({
          ...prev,
          total: response.pagination.total,
          pages: response.pagination.pages
        }));
      }
    } catch (error) {
      console.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: Application['status']) => {
    if (!status) return '#6b7280';
    return status.color || '#6b7280';
  };

  const getStatusLabel = (status: Application['status']) => {
    if (!status) return 'Unknown';
    return status.name;
  };

  const calculateCompletionPercentage = (application: Application) => {
    const requiredFields = [
      'university', 'course', 'country', 'studyLevel', 'deadline',
      'personalStatement', 'whyThisCourse', 'currentGPA', 'graduationYear'
    ];
    
    let completedFields = 0;
    requiredFields.forEach(field => {
      if (application[field as keyof Application]) {
        completedFields++;
      }
    });
    
    return Math.round((completedFields / requiredFields.length) * 100);
  };

  const handleCreateApplication = async (formData: ApplicationFormData) => {
    try {
      setLoading(true);
      
      // Convert form data to backend expected format
      const applicationData = {
        ...formData,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : undefined,
        preferredStartDate: formData.preferredStartDate ? new Date(formData.preferredStartDate).toISOString() : undefined,
        dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined
      };
      
      const response = await studentAPI.createApplication(applicationData);
      
      if (response.success || response.application) {
        await loadApplications(); // Refresh the list
        await loadDashboardStats();
        setShowApplicationForm(false);
        setEditingApplication(null);
        
        // Show success popup message
        showSuccess('Application Created', 'Your application has been successfully created!');
        
        // Show auto-fill results if available
        if (response.profileAutoFill) {
          setAutoFillResults({
            updated: response.profileAutoFill.updated,
            fieldsUpdated: response.profileAutoFill.fieldsUpdated || []
          });
        }
        
        setError(null);
      } else {
        setError(response.error || 'Failed to create application');
      }
    } catch (error: any) {
      console.error('Error creating application:', error);
      setError(error.message || 'Failed to create application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateApplication = async (formData: ApplicationFormData) => {
    if (!editingApplication) return;
    
    try {
      setLoading(true);
      
      // Convert form data to backend expected format
      const applicationData = {
        ...formData,
        deadline: formData.deadline ? new Date(formData.deadline).toISOString() : undefined,
        preferredStartDate: formData.preferredStartDate ? new Date(formData.preferredStartDate).toISOString() : undefined,
        dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined
      };
      
      const response = await studentAPI.updateApplication(editingApplication.id, applicationData);
      
      if (response.success || response.application) {
        await loadApplications(); // Refresh the list
        setShowApplicationForm(false);
        setEditingApplication(null);
        
        // Show success popup message
        showSuccess('Application Updated', 'Your application has been successfully updated!');
        
        setError(null);
      } else {
        setError(response.error || 'Failed to update application');
      }
    } catch (error: any) {
      console.error('Error updating application:', error);
      setError(error.message || 'Failed to update application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitApplication = async (applicationId: string) => {
    showWarning(
      'Submit Application',
      'Are you sure you want to submit this application? You won\'t be able to edit it after submission.',
      async () => {
        try {
          setLoading(true);
          const response = await studentAPI.submitApplication(applicationId);
          
          if (response.success) {
            await loadApplications(); // Refresh the list
            await loadDashboardStats();
            
            // Show success popup message
            showSuccess('Application Submitted', 'Your application has been successfully submitted!');
            
            setError(null);
          } else {
            showError('Submit Failed', response.error || 'Failed to submit application');
          }
        } catch (error: any) {
          console.error('Error submitting application:', error);
          showError('Submit Failed', error.message || 'Failed to submit application. Please try again.');
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const handleDeleteApplication = async (applicationId: string) => {
    const applicationToDelete = applications.find(app => app.id === applicationId);
    const applicationName = applicationToDelete ? `${applicationToDelete.university} - ${applicationToDelete.course}` : 'this application';
    
    showWarning(
      'Delete Application',
      `Are you sure you want to delete ${applicationName}? This action cannot be undone.`,
      async () => {
        try {
          setLoading(true);
          const response = await studentAPI.deleteApplication(applicationId);
          
          if (response.success) {
            await loadApplications(); // Refresh the list
            await loadDashboardStats();
            setError(null);
            showSuccess('Application Deleted', 'Application has been successfully deleted.');
          } else {
            showError('Delete Failed', response.error || 'Failed to delete application');
          }
        } catch (error: any) {
          console.error('Error deleting application:', error);
          showError('Delete Failed', error.message || 'Failed to delete application. Please try again.');
        } finally {
          setLoading(false);
        }
      }
    );
  };

  // Auto-fill functionality
  const handleAutoFillFromProfile = async (applicationId: string) => {
    try {
      setAutoFillLoading(applicationId);
      
      // Get student profile data
      const profileResponse = await profileAPI.getProfile();
      if (!profileResponse.success || !profileResponse.profile) {
        setError('Failed to fetch profile data for auto-fill');
        return;
      }

      // Get dynamic profile data
      const dynamicProfileResponse = await dynamicProfileAPI.getProfile();
      
      // Merge profile data with application
      const profileData = profileResponse.profile;
      const dynamicData = dynamicProfileResponse.success ? dynamicProfileResponse.profile : {};
      
      const autoFillData: Partial<ApplicationFormData> = {
        // Personal Information from profile
        dateOfBirth: profileData.dateOfBirth || '',
        nationality: profileData.nationality || '',
        passportNumber: profileData.passportNumber || '',
        currentAddress: profileData.currentAddress || {
          street: '', city: '', state: '', country: '', zipCode: ''
        },
        permanentAddress: profileData.permanentAddress || {
          street: '', city: '', state: '', country: '', zipCode: ''
        },
        emergencyContact: profileData.emergencyContact || {
          name: '', phone: '', relation: ''
        },
        
        // Educational Background
        currentEducation: profileData.currentEducation || {
          institution: '', degree: '', fieldOfStudy: '', startDate: '', endDate: '', gpa: ''
        },
        educationHistory: profileData.educationHistory || [],
        currentGPA: profileData.currentGPA || '',
        graduationYear: profileData.graduationYear || '',
        
        // Test Scores
        ieltsScore: profileData.ieltsScore || '',
        toeflScore: profileData.toeflScore || '',
        greScore: profileData.greScore || '',
        gmatScore: profileData.gmatScore || '',
        testScores: profileData.testScores || [],
        
        // Experience
        workExperience: profileData.workExperience || [],
        extracurriculars: profileData.extracurriculars || [],
        achievements: profileData.achievements || [],
        
        // Essays and statements from dynamic profile
        personalStatement: dynamicData.personalStatement || '',
        sop: dynamicData.sop || '',
        careerGoals: dynamicData.careerGoals || ''
      };

      // Update the application with auto-filled data
      const response = await studentAPI.updateApplication(applicationId, autoFillData);
      
      if (response.success || response.application) {
        await loadApplications();
        
        // Show results
        const fieldsUpdated = Object.keys(autoFillData).filter(key => 
          autoFillData[key as keyof typeof autoFillData]
        );
        
        setAutoFillResults({
          updated: true,
          fieldsUpdated: fieldsUpdated
        });
        
        setError(null);
      } else {
        setError(response.error || 'Failed to auto-fill application');
      }
    } catch (error: any) {
      console.error('Error auto-filling application:', error);
      setError(error.message || 'Failed to auto-fill application');
    } finally {
      setAutoFillLoading(null);
    }
  };

  const handleAutoFillToProfile = async (applicationId: string) => {
    try {
      setAutoFillLoading(applicationId);
      
      // Get the application data
      const application = applications.find(app => app.id === applicationId);
      if (!application) {
        setError('Application not found');
        return;
      }

      // Update profile with application data
      const profileUpdateData = {
        dateOfBirth: application.dateOfBirth,
        nationality: application.nationality,
        passportNumber: application.passportNumber,
        currentAddress: application.currentAddress,
        permanentAddress: application.permanentAddress,
        emergencyContact: application.emergencyContact,
        currentEducation: application.currentEducation,
        educationHistory: application.educationHistory,
        currentGPA: application.currentGPA,
        graduationYear: application.graduationYear,
        ieltsScore: application.ieltsScore,
        toeflScore: application.toeflScore,
        greScore: application.greScore,
        gmatScore: application.gmatScore,
        testScores: application.testScores,
        workExperience: application.workExperience,
        extracurriculars: application.extracurriculars,
        achievements: application.achievements
      };

      // Update main profile
      const profileResponse = await profileAPI.updateProfile(profileUpdateData);
      
      // Update dynamic profile with essays
      const dynamicUpdateData = {
        dynamicFields: {
          personalStatement: application.personalStatement,
          sop: application.sop,
          careerGoals: application.careerGoals
        },
        fieldsToUpdate: ['personalStatement', 'sop', 'careerGoals']
      };
      
      const dynamicResponse = await dynamicProfileAPI.updateProfile(dynamicUpdateData);
      
      if (profileResponse.success && dynamicResponse.success) {
        const fieldsUpdated = [
          ...Object.keys(profileUpdateData).filter(key => 
            profileUpdateData[key as keyof typeof profileUpdateData]
          ),
          ...Object.keys(dynamicUpdateData).filter(key => 
            dynamicUpdateData[key as keyof typeof dynamicUpdateData]
          )
        ];
        
        setAutoFillResults({
          updated: true,
          fieldsUpdated: fieldsUpdated,
          profileAutoFill: {
            updated: true,
            fieldsUpdated: fieldsUpdated
          }
        });
        
        setError(null);
      } else {
        setError('Failed to update profile with application data');
      }
    } catch (error: any) {
      console.error('Error auto-filling profile:', error);
      setError(error.message || 'Failed to auto-fill profile');
    } finally {
      setAutoFillLoading(null);
    }
  };

  // Bulk operations
  const handleBulkDelete = async () => {
    if (selectedApplications.length === 0) return;
    
    showWarning(
      'Delete Multiple Applications',
      `Are you sure you want to delete ${selectedApplications.length} applications? This action cannot be undone.`,
      async () => {
        try {
          setLoading(true);
          
          // Delete applications one by one
          const deletePromises = selectedApplications.map(id => 
            studentAPI.deleteApplication(id)
          );
          
          await Promise.all(deletePromises);
          
          setSelectedApplications([]);
          setShowBulkActions(false);
          await loadApplications();
          await loadDashboardStats();
          
          setError(null);
          showSuccess('Applications Deleted', `Successfully deleted ${selectedApplications.length} applications.`);
        } catch (error: any) {
          console.error('Error in bulk delete:', error);
          showError('Bulk Delete Failed', error.message || 'Failed to delete applications');
        } finally {
          setLoading(false);
        }
      }
    );
  };

  const handleBulkStatusUpdate = async (newStatus: string) => {
    if (selectedApplications.length === 0) return;

    try {
      setLoading(true);
      
      // Update status for selected applications
      const updatePromises = selectedApplications.map(id => 
        studentAPI.updateApplication(id, { status: newStatus })
      );
      
      await Promise.all(updatePromises);
      
      setSelectedApplications([]);
      setShowBulkActions(false);
      await loadApplications();
      await loadDashboardStats();
      
      setError(null);
    } catch (error: any) {
      console.error('Error in bulk status update:', error);
      setError(error.message || 'Failed to update application statuses');
    } finally {
      setLoading(false);
    }
  };

  // Selection handling
  const handleSelectApplication = (applicationId: string) => {
    setSelectedApplications(prev => {
      const newSelected = prev.includes(applicationId)
        ? prev.filter(id => id !== applicationId)
        : [...prev, applicationId];
      
      setShowBulkActions(newSelected.length > 0);
      return newSelected;
    });
  };

  const handleSelectAll = () => {
    const allIds = applications.map(app => app.id);
    setSelectedApplications(allIds);
    setShowBulkActions(allIds.length > 0);
  };

  const handleDeselectAll = () => {
    setSelectedApplications([]);
    setShowBulkActions(false);
  };

  const handleEditApplication = (application: Application) => {
    // Set the application being edited inline
    setEditingInline(application.id);
    setEditingApplication(application);
    // Don't show the form at the bottom, we'll show it inline
    setShowApplicationForm(false);
    
    // Auto-scroll to the application being edited with minimal scroll
    setTimeout(() => {
      const applicationElement = document.getElementById(`application-${application.id}`);
      if (applicationElement) {
        applicationElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Minimal adjustment to ensure visibility without over-scrolling
        setTimeout(() => {
          window.scrollBy(0, -20);
        }, 500);
      }
    }, 100);
  };

  const handleInlineEditCancel = () => {
    setEditingInline(null);
    setEditingApplication(null);
  };

  const handleInlineEditSave = async (formData: ApplicationFormData) => {
    if (!editingApplication) return;

    try {
      setIsSubmitting(true);
      
      // Convert form data to API format
      const applicationData = {
        university: formData.university,
        course: formData.course,
        country: formData.country,
        studyLevel: formData.studyLevel,
        deadline: formData.deadline,
        personalStatement: formData.personalStatement,
        additionalInfo: formData.additionalInfo
      };

      const response = await studentAPI.updateApplication(editingApplication.id, applicationData);
      
      if (response.success) {
        await loadApplications();
        await loadDashboardStats();
        setEditingInline(null);
        setEditingApplication(null);
        setError(null);
        showSuccess('Application Updated', 'Application has been successfully updated.');
      } else {
        showError('Update Failed', response.error || 'Failed to update application');
      }
    } catch (error: any) {
      console.error('Error updating application:', error);
      showError('Update Failed', error.message || 'Failed to update application. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFormCancel = () => {
    setShowApplicationForm(false);
    setEditingApplication(null);
  };

  const convertApplicationToFormData = (application: Application): Partial<ApplicationFormData> => {
    return {
      university: application.university,
      course: application.course,
      country: application.country,
      studyLevel: application.studyLevel || '',
      deadline: application.deadline ? new Date(application.deadline).toISOString().split('T')[0] : '',
      preferredStartDate: application.preferredStartDate ? new Date(application.preferredStartDate).toISOString().split('T')[0] : '',
      
      dateOfBirth: application.dateOfBirth ? new Date(application.dateOfBirth).toISOString().split('T')[0] : '',
      nationality: application.nationality || '',
      passportNumber: application.passportNumber || '',
      currentAddress: {
        street: application.currentAddress?.street || '',
        city: application.currentAddress?.city || '',
        state: application.currentAddress?.state || '',
        country: application.currentAddress?.country || '',
        zipCode: application.currentAddress?.zipCode || ''
      },
      permanentAddress: {
        street: application.permanentAddress?.street || '',
        city: application.permanentAddress?.city || '',
        state: application.permanentAddress?.state || '',
        country: application.permanentAddress?.country || '',
        zipCode: application.permanentAddress?.zipCode || ''
      },
      emergencyContact: {
        name: application.emergencyContact?.name || '',
        phone: application.emergencyContact?.phone || '',
        relation: application.emergencyContact?.relation || ''
      },
      
      currentEducation: {
        institution: application.currentEducation?.institution || '',
        degree: application.currentEducation?.degree || '',
        fieldOfStudy: application.currentEducation?.fieldOfStudy || '',
        startDate: application.currentEducation?.startDate || '',
        endDate: application.currentEducation?.endDate || '',
        gpa: application.currentEducation?.gpa || ''
      },
      educationHistory: application.educationHistory || [],
      currentGPA: application.currentGPA || '',
      graduationYear: application.graduationYear || '',
      
      ieltsScore: application.ieltsScore || '',
      toeflScore: application.toeflScore || '',
      greScore: application.greScore || '',
      gmatScore: application.gmatScore || '',
      testScores: application.testScores || [],
      
      workExperience: application.workExperience || [],
      extracurriculars: application.extracurriculars || [],
      achievements: application.achievements || [],
      
      personalStatement: application.personalStatement || '',
      sop: application.sop || '',
      whyThisCourse: application.whyThisCourse || '',
      careerGoals: application.careerGoals || '',
      
      budgetRange: application.budgetRange || '',
      scholarshipNeeded: application.scholarshipNeeded || false,
      
      additionalInfo: application.additionalInfo || {}
    };
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div className="student-spinner"></div>
        <p>Loading applications...</p>
      </div>
    );
  }

  return (
    <div className="applications-management">
      <div className="applications-header">
        <div className="header-left">
          <h2>My Applications</h2>
          <p>Track your university applications and their progress</p>
          {dashboardStats && (
            <div className="dashboard-stats">
              <div className="stat-item">
                <span className="stat-number">{dashboardStats.totalApplications}</span>
                <span className="stat-label">Total Applications</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{dashboardStats.acceptedApplications}</span>
                <span className="stat-label">Accepted</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{dashboardStats.pendingApplications}</span>
                <span className="stat-label">Pending</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">{dashboardStats.completedSessions}</span>
                <span className="stat-label">Sessions Completed</span>
              </div>
            </div>
          )}
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setShowApplicationForm(true);
            // Auto-scroll to form after a brief delay to ensure it's rendered
            setTimeout(() => {
              const formElement = document.querySelector('.application-form-section');
              if (formElement) {
                formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                // Additional manual scroll adjustment for navbar clearance
                setTimeout(() => {
                  window.scrollBy(0, -40);
                }, 500);
              }
            }, 100);
          }}
          disabled={isSubmitting}
        >
          <span>+</span>
          New Application
        </button>
      </div>

      {/* Enhanced Filters with Bulk Operations */}
      <div className="filters-section">
        <div className="filters-row">
          <div className="filter-group">
            <label htmlFor="status-filter">Status:</label>
            <select
              id="status-filter"
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="REJECTED">Rejected</option>
              <option value="WAITLISTED">Waitlisted</option>
            </select>
          </div>
          
          <div className="filter-group">
            <label htmlFor="country-filter">Country:</label>
            <select
              id="country-filter"
              value={filters.country}
              onChange={(e) => setFilters(prev => ({ ...prev, country: e.target.value }))}
            >
              <option value="">All Countries</option>
              <option value="USA">USA</option>
              <option value="UK">UK</option>
              <option value="Canada">Canada</option>
              <option value="Australia">Australia</option>
              <option value="Germany">Germany</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="level-filter">Study Level:</label>
            <select
              id="level-filter"
              value={filters.studyLevel}
              onChange={(e) => setFilters(prev => ({ ...prev, studyLevel: e.target.value }))}
            >
              <option value="">All Levels</option>
              <option value="undergraduate">Undergraduate</option>
              <option value="postgraduate">Postgraduate</option>
              <option value="phd">PhD</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="search-query">Search:</label>
            <input
              id="search-query"
              type="text"
              placeholder="Search universities, courses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="filter-actions">
            <button
              className="btn-secondary"
              onClick={() => {
                setFilters({ status: '', country: '', studyLevel: '' });
                setSearchQuery('');
              }}
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Bulk Operations Bar */}
        {showBulkActions && (
          <div className="bulk-actions-bar">
            <div className="bulk-info">
              <span>{selectedApplications.length} applications selected</span>
            </div>
            <div className="bulk-actions">
              <button
                className="btn-secondary"
                onClick={handleDeselectAll}
              >
                Deselect All
              </button>
              <select
                onChange={(e) => {
                  if (e.target.value === 'delete') {
                    handleBulkDelete();
                  } else {
                    handleBulkStatusUpdate(e.target.value);
                  }
                  e.target.value = '';
                }}
                defaultValue=""
              >
                <option value="" disabled>Bulk Actions</option>
                <option value="DRAFT">Mark as Draft</option>
                <option value="SUBMITTED">Mark as Submitted</option>
                <option value="delete">Delete Selected</option>
              </select>
            </div>
          </div>
        )}

        {/* View Controls */}
        <div className="view-controls">
          <div className="selection-controls">
            <button
              className="btn-outline small"
              onClick={selectedApplications.length === applications.length ? handleDeselectAll : handleSelectAll}
            >
              {selectedApplications.length === applications.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          
          <div className="sort-controls">
            <label>Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
            >
              <option value="createdAt">Date Created</option>
              <option value="deadline">Deadline</option>
              <option value="university">University</option>
            </select>
            <button
              className="btn-outline small"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
          
          <div className="view-mode-controls">
            <button
              className={`btn-outline small ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              List
            </button>
            <button
              className={`btn-outline small ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              Grid
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          {error}
          <button 
            className="error-close"
            onClick={() => setError(null)}
          >
            ×
          </button>
        </div>
      )}

      {/* Auto-fill Results */}
      {autoFillResults && (
        <div className="auto-fill-results">
          <div className="success-message">
            <span className="success-icon">✅</span>
            Auto-fill completed! Updated {autoFillResults.fieldsUpdated.length} fields.
            {autoFillResults.profileAutoFill && (
              <span> Profile also updated with {autoFillResults.profileAutoFill.fieldsUpdated.length} fields.</span>
            )}
            <button 
              className="success-close"
              onClick={() => setAutoFillResults(null)}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Applications List */}
      <div className="applications-list">
        {filteredApplications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📚</div>
            <h3>No Applications Yet</h3>
            <p>Start your journey by creating your first university application</p>
            <button 
              className="btn-primary"
              onClick={() => {
                setShowApplicationForm(true);
                // Auto-scroll to form after a brief delay to ensure it's rendered
                setTimeout(() => {
                  const formElement = document.querySelector('.application-form-section');
                  if (formElement) {
                    formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    // Additional manual scroll adjustment for navbar clearance
                    setTimeout(() => {
                      window.scrollBy(0, -40);
                    }, 500);
                  }
                }, 100);
              }}
            >
              Create First Application
            </button>
          </div>
        ) : (
          <div className={`applications-grid ${viewMode}`}>
            {filteredApplications.map((application) => (
              <React.Fragment key={application.id}>
                <div 
                  id={`application-${application.id}`}
                  className={`application-card ${selectedApplications.includes(application.id) ? 'selected' : ''}`}
                >
                <div className="card-header">
                  <div className="selection-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedApplications.includes(application.id)}
                      onChange={() => handleSelectApplication(application.id)}
                    />
                  </div>
                  <div className="application-info">
                    <h3>{application.university}</h3>
                    <p className="course-name">{application.course}</p>
                    <div className="application-meta">
                      <span className="country">🌍 {application.country}</span>
                      <span className="level">🎓 {application.studyLevel}</span>
                      {application.deadline && (
                        <span className="deadline">⏰ Due: {new Date(application.deadline).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                  <div className="application-status">
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(application.status) }}
                    >
                      {getStatusLabel(application.status)}
                    </span>
                  </div>
                </div>

                <div className="application-progress">
                  <div className="progress-info">
                    <span>Completion: {calculateCompletionPercentage(application)}%</span>
                    {application.assignedCounselor && (
                      <span className="counselor-info">
                        👨‍🏫 {application.assignedCounselor.firstName} {application.assignedCounselor.lastName}
                      </span>
                    )}
                  </div>
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${calculateCompletionPercentage(application)}%` }}
                    />
                  </div>
                </div>

                {/* Enhanced Auto-fill Section */}
                <div className="auto-fill-section">
                  <div className="auto-fill-buttons">
                    <button
                      className="btn-auto-fill"
                      onClick={() => handleAutoFillFromProfile(application.id)}
                      disabled={autoFillLoading === application.id || isSubmitting}
                      title="Fill application fields from your profile"
                    >
                      {autoFillLoading === application.id ? (
                        <span className="loading-spinner">⏳</span>
                      ) : (
                        <span>📋</span>
                      )}
                      Auto-fill from Profile
                    </button>
                    <button
                      className="btn-auto-fill"
                      onClick={() => handleAutoFillToProfile(application.id)}
                      disabled={autoFillLoading === application.id || isSubmitting}
                      title="Update your profile with application data"
                    >
                      {autoFillLoading === application.id ? (
                        <span className="loading-spinner">⏳</span>
                      ) : (
                        <span>👤</span>
                      )}
                      Auto-fill to Profile
                    </button>
                  </div>
                </div>

                {/* Document Status */}
                {application.documentInstances && application.documentInstances.length > 0 && (
                  <div className="documents-section">
                    <h4>Documents ({application.documentInstances.length})</h4>
                    <div className="document-list">
                      {application.documentInstances.slice(0, 3).map(doc => (
                        <div key={doc.id} className="document-item">
                          <span className="document-name">📄 {doc.name}</span>
                          <span className={`document-status ${doc.status.toLowerCase()}`}>
                            {doc.status}
                          </span>
                        </div>
                      ))}
                      {application.documentInstances.length > 3 && (
                        <div className="document-more">
                          +{application.documentInstances.length - 3} more documents
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="application-actions">
                  {(application.status?.slug === 'draft' || !application.status) && (
                    <>
                      <button
                        className="btn-secondary"
                        onClick={() => handleEditApplication(application)}
                        disabled={isSubmitting}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn-primary"
                        onClick={() => handleSubmitApplication(application.id)}
                        disabled={isSubmitting || calculateCompletionPercentage(application) < 80}
                        title={calculateCompletionPercentage(application) < 80 ? 'Complete at least 80% to submit' : ''}
                      >
                        🚀 Submit Application
                      </button>
                      <button
                        className="btn-danger"
                        onClick={() => handleDeleteApplication(application.id)}
                        disabled={isSubmitting}
                        title="Delete this application"
                      >
                        🗑️ Delete
                      </button>
                    </>
                  )}
                  {application.status?.slug !== 'draft' && application.status && (
                    <>
                      <button className="btn-outline">
                        👁️ View Details
                      </button>
                      <button
                        className="btn-secondary"
                        onClick={() => handleEditApplication(application)}
                        disabled={isSubmitting}
                      >
                        ✏️ View/Edit
                      </button>
                    </>
                  )}
                </div>

                {/* Application Timeline */}
                <div className="application-timeline">
                  <div className="timeline-item">
                    <span className="timeline-date">Created: {new Date(application.createdAt).toLocaleDateString()}</span>
                  </div>
                  {application.updatedAt !== application.createdAt && (
                    <div className="timeline-item">
                      <span className="timeline-date">Updated: {new Date(application.updatedAt).toLocaleDateString()}</span>
                    </div>
                  )}
                  {application.deadline && (
                    <div className="timeline-item">
                      <span className={`timeline-date ${new Date(application.deadline) < new Date() ? 'overdue' : ''}`}>
                        Deadline: {new Date(application.deadline).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
                </div>

                {/* Inline Edit Form */}
                {editingInline === application.id && (
                  <div className="inline-edit-form">
                    <div className="inline-form-header">
                      <h3>Edit Application: {application.university}</h3>
                      <button
                        className="btn-close-inline"
                        onClick={() => setEditingInline(null)}
                        title="Close inline editor"
                      >
                        ✕
                      </button>
                    </div>
                    <ApplicationForm
                      onSubmit={handleUpdateApplication}
                      onCancel={() => setEditingInline(null)}
                      initialData={editingApplication ? convertApplicationToFormData(editingApplication) : undefined}
                      isSubmitting={isSubmitting}
                    />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredApplications.length > 0 && totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1 || loading}
          >
            ← Previous
          </button>
          
          <span className="pagination-info">
            Page {currentPage} of {totalPages} ({filteredApplications.length} applications shown)
          </span>
          
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages || loading}
          >
            Next →
          </button>
        </div>
      )}

      {/* Application Form Component - appears below the applications list as requested */}
      {showApplicationForm && (
        <div className="application-form-section">
          <div className="form-header">
            <h2>{editingApplication ? 'Edit Application' : 'Create New Application'}</h2>
            <p>Complete all sections to submit your application</p>
          </div>
          <ApplicationForm
            onSubmit={editingApplication ? handleUpdateApplication : handleCreateApplication}
            onCancel={handleFormCancel}
            initialData={editingApplication ? convertApplicationToFormData(editingApplication) : undefined}
            isSubmitting={isSubmitting}
          />
        </div>
      )}

      <style jsx>{`
        .applications-management {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }

        .applications-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #f0f0f0;
        }

        .header-left h2 {
          font-size: 28px;
          font-weight: 700;
          color: #1a1a1a;
          margin: 0 0 8px 0;
        }

        .header-left p {
          color: #666;
          margin: 0 0 16px 0;
          font-size: 16px;
        }

        .dashboard-stats {
          display: flex;
          gap: 24px;
          margin-top: 16px;
        }

        .stat-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .stat-number {
          font-size: 24px;
          font-weight: 700;
          color: #6366f1;
          line-height: 1;
        }

        .stat-label {
          font-size: 12px;
          color: #6b7280;
          margin-top: 4px;
          font-weight: 500;
        }

        .btn-primary {
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: white;
          border: none;
          padding: 12px 24px;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 8px;
          transition: all 0.2s;
        }

        .btn-primary:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 25px rgba(99, 102, 241, 0.3);
        }

        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .btn-secondary {
          background: #f8fafc;
          color: #475569;
          border: 1px solid #e2e8f0;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-secondary:hover {
          background: #e2e8f0;
          color: #334155;
        }

        .btn-outline {
          background: transparent;
          color: #94a3b8;
          border: 1px solid #e2e8f0;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: not-allowed;
        }

        .filters-section {
          background: #f8fafc;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 30px;
        }

        .filters-row {
          display: flex;
          gap: 20px;
          align-items: end;
          flex-wrap: wrap;
        }

        .filter-group {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .filter-group label {
          font-weight: 500;
          color: #374151;
          font-size: 14px;
        }

        .filter-group select,
        .filter-group input {
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          background: white;
          font-size: 14px;
          min-width: 150px;
        }

        .filter-actions {
          display: flex;
          align-items: end;
        }

        .bulk-actions-bar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 16px;
          padding: 12px 16px;
          background: #eef2ff;
          border: 1px solid #c7d2fe;
          border-radius: 8px;
        }

        .bulk-info {
          color: #4338ca;
          font-weight: 500;
        }

        .bulk-actions {
          display: flex;
          gap: 12px;
          align-items: center;
        }

        .bulk-actions select {
          padding: 6px 10px;
          border: 1px solid #c7d2fe;
          border-radius: 4px;
          background: white;
        }

        .view-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .selection-controls,
        .sort-controls,
        .view-mode-controls {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .sort-controls label {
          font-weight: 500;
          color: #374151;
          font-size: 14px;
        }

        .btn-outline.small {
          padding: 4px 8px;
          font-size: 12px;
          min-width: auto;
        }

        .btn-outline.active {
          background: #6366f1;
          color: white;
          border-color: #6366f1;
        }

        .error-message,
        .auto-fill-results {
          margin-bottom: 20px;
          padding: 12px 16px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .error-message {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
        }

        .auto-fill-results {
          background: #f0fdf4;
          border: 1px solid #bbf7d0;
          color: #166534;
        }

        .success-message {
          display: flex;
          align-items: center;
          gap: 8px;
          flex: 1;
        }

        .error-close,
        .success-close {
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          color: inherit;
          margin-left: auto;
        }

        .applications-grid {
          display: grid;
          gap: 20px;
        }

        .applications-grid.list {
          grid-template-columns: 1fr;
        }

        .applications-grid.grid {
          grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
        }

        .application-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
          transition: all 0.2s;
          position: relative;
          scroll-margin-top: 100px;
        }

        .application-card:hover {
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
          transform: translateY(-2px);
        }

        .application-card.selected {
          border-color: #6366f1;
          box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.2);
        }

        .card-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          margin-bottom: 16px;
        }

        .selection-checkbox {
          padding-top: 4px;
        }

        .selection-checkbox input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: #6366f1;
        }

        .auto-fill-section {
          margin: 16px 0;
          padding: 12px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
        }

        .auto-fill-buttons {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .btn-auto-fill {
          background: #f1f5f9;
          color: #475569;
          border: 1px solid #cbd5e1;
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .btn-auto-fill:hover:not(:disabled) {
          background: #e2e8f0;
          border-color: #94a3b8;
        }

        .btn-auto-fill:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .loading-spinner {
          animation: spin 1s linear infinite;
        }

        .documents-section {
          margin: 16px 0;
          padding: 12px;
          background: #fefefe;
          border: 1px solid #f0f0f0;
          border-radius: 8px;
        }

        .documents-section h4 {
          margin: 0 0 8px 0;
          font-size: 14px;
          font-weight: 600;
          color: #374151;
        }

        .document-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .document-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 12px;
        }

        .document-name {
          color: #6b7280;
        }

        .document-status {
          font-weight: 500;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 10px;
          text-transform: uppercase;
        }

        .document-status.approved {
          background: #d1fae5;
          color: #065f46;
        }

        .document-status.pending {
          background: #fef3c7;
          color: #92400e;
        }

        .document-status.rejected {
          background: #fee2e2;
          color: #991b1b;
        }

        .document-more {
          font-size: 11px;
          color: #9ca3af;
          font-style: italic;
        }

        .application-timeline {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid #f1f5f9;
        }

        .timeline-item {
          margin-bottom: 4px;
        }

        .timeline-date {
          font-size: 12px;
          color: #6b7280;
        }

        .timeline-date.overdue {
          color: #dc2626;
          font-weight: 600;
        }

        .btn-danger {
          background: #fef2f2;
          color: #dc2626;
          border: 1px solid #fecaca;
          padding: 8px 16px;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-danger:hover:not(:disabled) {
          background: #fee2e2;
          border-color: #fca5a5;
        }

        .btn-danger:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .counselor-info {
          font-size: 12px;
          color: #059669;
          background: #ecfdf5;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .application-card {
          background: white;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
          transition: all 0.2s;
        }

        .application-card:hover {
          box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
          transform: translateY(-2px);
        }

        .application-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 16px;
        }

        .application-info h3 {
          font-size: 20px;
          font-weight: 600;
          color: #1a1a1a;
          margin: 0 0 4px 0;
        }

        .course-name {
          color: #6366f1;
          font-weight: 500;
          margin: 0 0 8px 0;
        }

        .application-meta {
          display: flex;
          gap: 16px;
          font-size: 14px;
          color: #6b7280;
        }

        .status-badge {
          color: white;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .application-progress {
          margin: 16px 0;
        }

        .progress-info {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
          font-size: 14px;
          color: #374151;
        }

        .progress-bar {
          background: #f3f4f6;
          height: 6px;
          border-radius: 3px;
          overflow: hidden;
        }

        .progress-fill {
          background: linear-gradient(90deg, #10b981, #34d399);
          height: 100%;
          transition: width 0.3s ease;
        }

        .application-actions {
          display: flex;
          gap: 12px;
          padding-top: 16px;
          border-top: 1px solid #f1f5f9;
        }

        .empty-state {
          text-align: center;
          padding: 60px 20px;
          background: white;
          border-radius: 12px;
          border: 2px dashed #e2e8f0;
        }

        .empty-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .empty-state h3 {
          font-size: 24px;
          color: #1a1a1a;
          margin: 0 0 8px 0;
        }

        .empty-state p {
          color: #6b7280;
          margin: 0 0 24px 0;
        }

        .pagination {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 16px;
          margin-top: 40px;
          padding: 20px 0;
        }

        .pagination-btn {
          background: white;
          border: 1px solid #d1d5db;
          padding: 8px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
          transition: all 0.2s;
        }

        .pagination-btn:hover:not(:disabled) {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .pagination-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .pagination-info {
          color: #6b7280;
          font-size: 14px;
        }

        .application-form-section {
          margin-top: 40px;
          padding-top: 40px;
          border-top: 2px solid #f0f0f0;
          scroll-margin-top: 120px;
        }

        .form-header {
          margin-bottom: 30px;
          text-align: center;
        }

        .form-header h2 {
          font-size: 24px;
          font-weight: 600;
          color: #1a1a1a;
          margin: 0 0 8px 0;
        }

        .form-header p {
          color: #6b7280;
          margin: 0;
        }

        .student-spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f4f6;
          border-top: 4px solid #6366f1;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @media (max-width: 768px) {
          .applications-header {
            flex-direction: column;
            gap: 20px;
            align-items: stretch;
          }

          .filters-section {
            flex-direction: column;
            gap: 16px;
          }

          .application-header {
            flex-direction: column;
            gap: 12px;
          }

          .application-actions {
            flex-direction: column;
          }
        }
      `}</style>
    </div>
  );
}
