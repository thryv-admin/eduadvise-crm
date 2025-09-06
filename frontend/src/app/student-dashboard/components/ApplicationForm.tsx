'use client';

import { useState, useEffect } from 'react';
import { usePopup } from './PopupProvider';
import { studentAPI } from '../../../lib/api';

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

interface ApplicationFormProps {
  onSubmit: (data: ApplicationFormData) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  initialData?: Partial<ApplicationFormData>;
}

export default function ApplicationForm({ 
  onSubmit, 
  onCancel, 
  isSubmitting, 
  initialData 
}: ApplicationFormProps) {
  const [activeTab, setActiveTab] = useState('basic');
  const { showError, showWarning } = usePopup();
  const [formData, setFormData] = useState<ApplicationFormData>({
    // Basic Details
    university: '',
    course: '',
    country: '',
    studyLevel: '',
    deadline: '',
    preferredStartDate: '',
    
    // Personal Information
    dateOfBirth: '',
    nationality: '',
    passportNumber: '',
    currentAddress: {
      street: '',
      city: '',
      state: '',
      country: '',
      zipCode: ''
    },
    permanentAddress: {
      street: '',
      city: '',
      state: '',
      country: '',
      zipCode: ''
    },
    emergencyContact: {
      name: '',
      phone: '',
      relation: ''
    },
    
    // Educational Background
    currentEducation: {
      institution: '',
      degree: '',
      fieldOfStudy: '',
      startDate: '',
      endDate: '',
      gpa: ''
    },
    educationHistory: [],
    currentGPA: '',
    graduationYear: '',
    
    // Test Scores
    ieltsScore: '',
    toeflScore: '',
    greScore: '',
    gmatScore: '',
    testScores: [],
    
    // Experience
    workExperience: [],
    extracurriculars: [],
    achievements: [],
    
    // Application Essays
    personalStatement: '',
    sop: '',
    whyThisCourse: '',
    careerGoals: '',
    
    // Financial Information
    budgetRange: '',
    scholarshipNeeded: false,
    
    // Additional Information
    additionalInfo: {},
    
    ...initialData
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleNestedChange = (parentField: string, childField: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [parentField]: {
        ...(prev[parentField as keyof ApplicationFormData] as any),
        [childField]: value
      }
    }));
  };

  const handleArrayAdd = (field: string, newItem: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: [...(prev[field as keyof ApplicationFormData] as any[]), newItem]
    }));
  };

  const handleArrayRemove = (field: string, index: number) => {
    setFormData(prev => ({
      ...prev,
      [field]: (prev[field as keyof ApplicationFormData] as any[]).filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.university || !formData.course || !formData.country) {
      showError('Missing Information', 'Please fill in all required fields (University, Course, Country)');
      return;
    }
    
    // Clean up empty objects and arrays before submitting
    const cleanedData = { ...formData };
    
    // Remove empty address objects
    Object.keys(cleanedData.currentAddress).forEach(key => {
      if (!cleanedData.currentAddress[key as keyof typeof cleanedData.currentAddress]) {
        delete cleanedData.currentAddress[key as keyof typeof cleanedData.currentAddress];
      }
    });
    
    if (Object.keys(cleanedData.currentAddress).length === 0) {
      delete (cleanedData as any).currentAddress;
    }
    
    // Remove empty strings and null values
    Object.keys(cleanedData).forEach(key => {
      if (cleanedData[key as keyof ApplicationFormData] === '' || 
          cleanedData[key as keyof ApplicationFormData] === null || 
          cleanedData[key as keyof ApplicationFormData] === undefined) {
        delete (cleanedData as any)[key];
      }
    });
    
    onSubmit(cleanedData);
  };

  const calculateCompletionPercentage = () => {
    const totalFields = [
      'university', 'course', 'country', 'studyLevel', 'deadline',
      'personalStatement', 'whyThisCourse', 'currentGPA', 'graduationYear'
    ];
    
    let completedFields = 0;
    totalFields.forEach(field => {
      if (formData[field as keyof ApplicationFormData]) {
        completedFields++;
      }
    });
    
    return Math.round((completedFields / totalFields.length) * 100);
  };

  const tabs = [
    { id: 'basic', label: 'Basic Details', required: true },
    { id: 'personal', label: 'Personal Info' },
    { id: 'education', label: 'Education & Tests' },
    { id: 'experience', label: 'Experience' },
    { id: 'essays', label: 'Essays & Goals' },
    { id: 'financial', label: 'Financial Info' }
  ];

  return (
    <div className="component-card" style={{ marginBottom: '24px' }}>
      {/* Form Header */}
      <div className="card-header" style={{ borderBottom: '1px solid var(--gray-200)', paddingBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h2 className="card-title">
              {initialData ? 'Edit Application' : 'Create New Application'}
            </h2>
            <p style={{ color: 'var(--gray-600)', fontSize: '14px', margin: '8px 0 0 0' }}>
              Fill in the application details. Fields marked with * are required.
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--primary-purple)' }}>
              {calculateCompletionPercentage()}%
            </div>
            <div style={{ fontSize: '12px', color: 'var(--gray-500)' }}>
              Complete
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ borderBottom: '1px solid var(--gray-200)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', padding: '16px 0' }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '8px 0',
                border: 'none',
                background: 'none',
                fontSize: '14px',
                fontWeight: '500',
                color: activeTab === tab.id ? 'var(--primary-purple)' : 'var(--gray-600)',
                borderBottom: activeTab === tab.id ? '2px solid var(--primary-purple)' : '2px solid transparent',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              {tab.label}
              {tab.required && <span style={{ color: '#ef4444' }}> *</span>}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Basic Details Tab */}
        {activeTab === 'basic' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Basic Application Details
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">University Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.university}
                  onChange={(e) => handleInputChange('university', e.target.value)}
                  placeholder="Enter university name"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Program/Course *</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.course}
                  onChange={(e) => handleInputChange('course', e.target.value)}
                  placeholder="e.g., Computer Science, MBA"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Country *</label>
                <select
                  className="form-input"
                  value={formData.country}
                  onChange={(e) => handleInputChange('country', e.target.value)}
                  required
                >
                  <option value="">Select Country</option>
                  <option value="United States">United States</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="Canada">Canada</option>
                  <option value="Australia">Australia</option>
                  <option value="Germany">Germany</option>
                  <option value="Netherlands">Netherlands</option>
                  <option value="France">France</option>
                  <option value="Switzerland">Switzerland</option>
                  <option value="Singapore">Singapore</option>
                  <option value="New Zealand">New Zealand</option>
                  <option value="Ireland">Ireland</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Study Level</label>
                <select
                  className="form-input"
                  value={formData.studyLevel}
                  onChange={(e) => handleInputChange('studyLevel', e.target.value)}
                >
                  <option value="">Select Study Level</option>
                  <option value="bachelors">Bachelor's Degree</option>
                  <option value="masters">Master's Degree</option>
                  <option value="phd">PhD</option>
                  <option value="diploma">Diploma</option>
                  <option value="certificate">Certificate</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Application Deadline</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.deadline}
                  onChange={(e) => handleInputChange('deadline', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Preferred Start Date</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.preferredStartDate}
                  onChange={(e) => handleInputChange('preferredStartDate', e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* Personal Information Tab */}
        {activeTab === 'personal' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Personal Information
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div className="form-group">
                <label className="form-label">Date of Birth</label>
                <input
                  type="date"
                  className="form-input"
                  value={formData.dateOfBirth}
                  onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Nationality</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.nationality}
                  onChange={(e) => handleInputChange('nationality', e.target.value)}
                  placeholder="e.g., Indian, American"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Passport Number</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.passportNumber}
                  onChange={(e) => handleInputChange('passportNumber', e.target.value)}
                  placeholder="Enter passport number"
                />
              </div>
            </div>

            {/* Current Address */}
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              Current Address
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div className="form-group">
                <label className="form-label">Street Address</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentAddress.street}
                  onChange={(e) => handleNestedChange('currentAddress', 'street', e.target.value)}
                  placeholder="Street address"
                />
              </div>
              <div className="form-group">
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentAddress.city}
                  onChange={(e) => handleNestedChange('currentAddress', 'city', e.target.value)}
                  placeholder="City"
                />
              </div>
              <div className="form-group">
                <label className="form-label">State/Province</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentAddress.state}
                  onChange={(e) => handleNestedChange('currentAddress', 'state', e.target.value)}
                  placeholder="State or Province"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Country</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentAddress.country}
                  onChange={(e) => handleNestedChange('currentAddress', 'country', e.target.value)}
                  placeholder="Country"
                />
              </div>
              <div className="form-group">
                <label className="form-label">ZIP/Postal Code</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentAddress.zipCode}
                  onChange={(e) => handleNestedChange('currentAddress', 'zipCode', e.target.value)}
                  placeholder="ZIP or Postal Code"
                />
              </div>
            </div>

            {/* Emergency Contact */}
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              Emergency Contact
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">Contact Name</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.emergencyContact.name}
                  onChange={(e) => handleNestedChange('emergencyContact', 'name', e.target.value)}
                  placeholder="Full name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  className="form-input"
                  value={formData.emergencyContact.phone}
                  onChange={(e) => handleNestedChange('emergencyContact', 'phone', e.target.value)}
                  placeholder="Phone number"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Relationship</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.emergencyContact.relation}
                  onChange={(e) => handleNestedChange('emergencyContact', 'relation', e.target.value)}
                  placeholder="e.g., Father, Mother, Guardian"
                />
              </div>
            </div>
          </div>
        )}

        {/* Education & Tests Tab */}
        {activeTab === 'education' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Educational Background & Test Scores
            </h3>
            
            {/* Current Education */}
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              Current Education
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div className="form-group">
                <label className="form-label">Institution</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentEducation.institution}
                  onChange={(e) => handleNestedChange('currentEducation', 'institution', e.target.value)}
                  placeholder="Institution name"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Degree</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentEducation.degree}
                  onChange={(e) => handleNestedChange('currentEducation', 'degree', e.target.value)}
                  placeholder="e.g., Bachelor of Science"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Field of Study</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentEducation.fieldOfStudy}
                  onChange={(e) => handleNestedChange('currentEducation', 'fieldOfStudy', e.target.value)}
                  placeholder="e.g., Computer Science"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Current GPA</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.currentGPA}
                  onChange={(e) => handleInputChange('currentGPA', e.target.value)}
                  placeholder="e.g., 3.8/4.0 or 85%"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Graduation Year</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.graduationYear}
                  onChange={(e) => handleInputChange('graduationYear', e.target.value)}
                  placeholder="e.g., 2024"
                />
              </div>
            </div>

            {/* Test Scores */}
            <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>
              Standardized Test Scores
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">IELTS Score</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.ieltsScore}
                  onChange={(e) => handleInputChange('ieltsScore', e.target.value)}
                  placeholder="e.g., 7.5"
                />
              </div>
              <div className="form-group">
                <label className="form-label">TOEFL Score</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.toeflScore}
                  onChange={(e) => handleInputChange('toeflScore', e.target.value)}
                  placeholder="e.g., 105"
                />
              </div>
              <div className="form-group">
                <label className="form-label">GRE Score</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.greScore}
                  onChange={(e) => handleInputChange('greScore', e.target.value)}
                  placeholder="e.g., 325"
                />
              </div>
              <div className="form-group">
                <label className="form-label">GMAT Score</label>
                <input
                  type="text"
                  className="form-input"
                  value={formData.gmatScore}
                  onChange={(e) => handleInputChange('gmatScore', e.target.value)}
                  placeholder="e.g., 650"
                />
              </div>
            </div>
          </div>
        )}

        {/* Experience Tab */}
        {activeTab === 'experience' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Professional & Extracurricular Experience
            </h3>
            
            <p style={{ color: 'var(--gray-600)', marginBottom: '24px' }}>
              Add your work experience, extracurricular activities, and achievements to strengthen your application.
            </p>

            <div style={{ 
              padding: '20px', 
              backgroundColor: 'var(--gray-50)', 
              borderRadius: '8px',
              textAlign: 'center'
            }}>
              <p style={{ color: 'var(--gray-600)' }}>
                Work Experience, Extracurriculars, and Achievements sections will be implemented here.
                For now, you can add this information in your profile and it will auto-fill into applications.
              </p>
            </div>
          </div>
        )}

        {/* Essays Tab */}
        {activeTab === 'essays' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Application Essays & Goals
            </h3>
            
            <div style={{ display: 'grid', gap: '24px' }}>
              <div className="form-group">
                <label className="form-label">Personal Statement</label>
                <textarea
                  className="form-input"
                  rows={6}
                  value={formData.personalStatement}
                  onChange={(e) => handleInputChange('personalStatement', e.target.value)}
                  placeholder="Tell us about yourself, your background, experiences, and what makes you unique..."
                />
                <small style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                  This is your opportunity to showcase your personality and experiences.
                </small>
              </div>

              <div className="form-group">
                <label className="form-label">Statement of Purpose (SOP)</label>
                <textarea
                  className="form-input"
                  rows={6}
                  value={formData.sop}
                  onChange={(e) => handleInputChange('sop', e.target.value)}
                  placeholder="Explain your academic and professional background, research interests, and why you want to pursue this program..."
                />
                <small style={{ color: 'var(--gray-500)', fontSize: '12px' }}>
                  Focus on your academic goals and research interests.
                </small>
              </div>

              <div className="form-group">
                <label className="form-label">Why This Course?</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={formData.whyThisCourse}
                  onChange={(e) => handleInputChange('whyThisCourse', e.target.value)}
                  placeholder="Why do you want to pursue this specific course? How does it align with your goals?"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Career Goals</label>
                <textarea
                  className="form-input"
                  rows={4}
                  value={formData.careerGoals}
                  onChange={(e) => handleInputChange('careerGoals', e.target.value)}
                  placeholder="Describe your short-term and long-term career goals..."
                />
              </div>
            </div>
          </div>
        )}

        {/* Financial Information Tab */}
        {activeTab === 'financial' && (
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px' }}>
              Financial Information
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">Budget Range</label>
                <select
                  className="form-input"
                  value={formData.budgetRange}
                  onChange={(e) => handleInputChange('budgetRange', e.target.value)}
                >
                  <option value="">Select Budget Range</option>
                  <option value="Under $20,000">Under $20,000</option>
                  <option value="$20,000 - $40,000">$20,000 - $40,000</option>
                  <option value="$40,000 - $60,000">$40,000 - $60,000</option>
                  <option value="$60,000 - $80,000">$60,000 - $80,000</option>
                  <option value="Over $80,000">Over $80,000</option>
                </select>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="checkbox"
                    id="scholarshipNeeded"
                    checked={formData.scholarshipNeeded}
                    onChange={(e) => handleInputChange('scholarshipNeeded', e.target.checked)}
                    style={{ marginTop: '0' }}
                  />
                  <label htmlFor="scholarshipNeeded" className="form-label" style={{ marginBottom: '0' }}>
                    I need scholarship or financial aid
                  </label>
                </div>
                <small style={{ color: 'var(--gray-500)', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                  Check this if you plan to apply for scholarships or financial aid
                </small>
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div style={{ 
          display: 'flex', 
          gap: '12px', 
          marginTop: '32px', 
          paddingTop: '20px', 
          borderTop: '1px solid var(--gray-200)' 
        }}>
          <button 
            type="submit"
            className="primary-button" 
            disabled={isSubmitting || !formData.university || !formData.course || !formData.country}
          >
            {isSubmitting ? 'Creating Application...' : (initialData ? 'Update Application' : 'Create Application')}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
