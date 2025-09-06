'use client';

import { useEffect, useState } from 'react';
import { profileAPI } from '../../../lib/api';
import { usePopup } from './PopupProvider';

interface Address {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
}

interface EducationHistory {
  id?: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  gpa?: string;
  achievements?: string[];
}

interface WorkExperience {
  id?: string;
  company: string;
  position: string;
  startDate: string;
  endDate?: string;
  isCurrentJob: boolean;
  responsibilities: string;
  achievements?: string[];
}

interface Extracurricular {
  id?: string;
  activity: string;
  role: string;
  startDate: string;
  endDate?: string;
  description: string;
  achievements?: string[];
}

interface StudentProfile {
  // Personal Information
  dateOfBirth?: string;
  gender?: string;
  nationality?: string;
  passportNumber?: string;
  passportExpiry?: string;
  
  // Contact Information
  alternateEmail?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  
  // Address Information
  currentAddress?: Address;
  permanentAddress?: Address;
  
  // Educational Information
  currentEducationLevel?: string;
  currentInstitution?: string;
  currentGPA?: string;
  graduationYear?: string;
  previousEducation?: EducationHistory[];
  
  // Test Scores
  ieltsScore?: string;
  toeflScore?: string;
  greScore?: string;
  gmatScore?: string;
  satScore?: string;
  actScore?: string;
  otherTestScores?: any[];
  
  // Study Preferences
  desiredCourse?: string;
  preferredCountries?: string[];
  preferredUniversities?: string[];
  studyLevel?: string;
  budgetRange?: string;
  englishProficiency?: string;
  
  // Work Experience
  workExperience?: WorkExperience[];
  internships?: any[];
  volunteerWork?: any[];
  
  // Additional Information
  extracurriculars?: Extracurricular[];
  achievements?: any[];
  hobbies?: string;
  interests?: string;
  goals?: string;
  personalStatement?: string;
  whyThisCourse?: string;
  careerGoals?: string;
  
  // Metadata
  profileCompletionPercentage?: number;
  lastUpdatedSection?: string;
  autoFilledFromApplication?: boolean;
}

interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  studentProfile?: StudentProfile;
}

export default function ProfileManagement() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState('personal');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [completionStatus, setCompletionStatus] = useState<any>(null);
  const { showSuccess, showError, showWarning } = usePopup();

  // Temporary form state
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    fetchProfile();
    fetchCompletionStatus();
  }, []);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const response = await profileAPI.getProfile();
      if (response.success) {
        setProfile(response.profile);
        setFormData({
          // User fields
          firstName: response.profile.firstName || '',
          lastName: response.profile.lastName || '',
          phoneNumber: response.profile.phoneNumber || '',
          
          // Profile fields
          ...response.profile.studentProfile,
          
          // Handle JSON fields
          currentAddress: response.profile.studentProfile?.currentAddress || {},
          permanentAddress: response.profile.studentProfile?.permanentAddress || {},
          preferredCountries: response.profile.studentProfile?.preferredCountries || [],
          preferredUniversities: response.profile.studentProfile?.preferredUniversities || [],
          previousEducation: response.profile.studentProfile?.previousEducation || [],
          workExperience: response.profile.studentProfile?.workExperience || [],
          internships: response.profile.studentProfile?.internships || [],
          extracurriculars: response.profile.studentProfile?.extracurriculars || [],
          achievements: response.profile.studentProfile?.achievements || [],
          otherTestScores: response.profile.studentProfile?.otherTestScores || []
        });
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCompletionStatus = async () => {
    try {
      const response = await profileAPI.getCompletionStatus();
      if (response.completionPercentage !== undefined) {
        setCompletionStatus(response);
      }
    } catch (error) {
      console.error('Error fetching completion status:', error);
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAddressChange = (addressType: 'currentAddress' | 'permanentAddress', field: string, value: string) => {
    setFormData((prev: any) => ({
      ...prev,
      [addressType]: {
        ...prev[addressType],
        [field]: value
      }
    }));
  };

  const handleArrayAdd = (field: string, newItem: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: [...(prev[field] || []), { ...newItem, id: Date.now().toString() }]
    }));
  };

  const handleArrayRemove = (field: string, index: number) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: prev[field].filter((_: any, i: number) => i !== index)
    }));
  };

  const handleArrayUpdate = (field: string, index: number, updatedItem: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: prev[field].map((item: any, i: number) => 
        i === index ? { ...item, ...updatedItem } : item
      )
    }));
  };

  const handleSave = async () => {
    try {
      setIsSaving(true);
      
      // Clean up the data before sending
      const cleanedData = { ...formData };
      
      // Remove empty address objects
      if (cleanedData.currentAddress && Object.keys(cleanedData.currentAddress).every(key => !cleanedData.currentAddress[key])) {
        delete cleanedData.currentAddress;
      }
      if (cleanedData.permanentAddress && Object.keys(cleanedData.permanentAddress).every(key => !cleanedData.permanentAddress[key])) {
        delete cleanedData.permanentAddress;
      }
      
      // Remove empty arrays
      Object.keys(cleanedData).forEach(key => {
        if (Array.isArray(cleanedData[key]) && cleanedData[key].length === 0) {
          delete cleanedData[key];
        }
      });
      
      // Remove empty strings and null/undefined values
      Object.keys(cleanedData).forEach(key => {
        if (cleanedData[key] === '' || cleanedData[key] === null || cleanedData[key] === undefined) {
          delete cleanedData[key];
        }
      });
      
      const response = await profileAPI.updateProfile({
        ...cleanedData,
        section: activeTab // Track which section was updated
      });
      
      if (response.success) {
        setProfile(response.profile);
        setIsEditing(false);
        await fetchCompletionStatus(); // Refresh completion status
        showSuccess('Profile Saved', 'Your profile has been saved successfully!');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      showError('Save Failed', 'Failed to save profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form data to original profile data
    if (profile) {
      setFormData({
        firstName: profile.firstName || '',
        lastName: profile.lastName || '',
        phoneNumber: profile.phoneNumber || '',
        ...profile.studentProfile,
        currentAddress: profile.studentProfile?.currentAddress || {},
        permanentAddress: profile.studentProfile?.permanentAddress || {},
        preferredCountries: profile.studentProfile?.preferredCountries || [],
        preferredUniversities: profile.studentProfile?.preferredUniversities || [],
        previousEducation: profile.studentProfile?.previousEducation || [],
        workExperience: profile.studentProfile?.workExperience || [],
        internships: profile.studentProfile?.internships || [],
        extracurriculars: profile.studentProfile?.extracurriculars || [],
        achievements: profile.studentProfile?.achievements || [],
        otherTestScores: profile.studentProfile?.otherTestScores || []
      });
    }
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div className="student-spinner"></div>
        <p>Loading your profile...</p>
      </div>
    );
  }

  const renderPersonalInfo = () => (
    <div>
      <h3 style={{ marginBottom: '24px', fontSize: '20px', fontWeight: '600' }}>
        Personal Information
      </h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">First Name</label>
          <input
            type="text"
            className="form-input"
            value={formData.firstName || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('firstName', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Last Name</label>
          <input
            type="text"
            className="form-input"
            value={formData.lastName || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('lastName', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <input
            type="tel"
            className="form-input"
            value={formData.phoneNumber || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Date of Birth</label>
          <input
            type="date"
            className="form-input"
            value={formData.dateOfBirth ? formData.dateOfBirth.split('T')[0] : ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Gender</label>
          <select
            className="form-input"
            value={formData.gender || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('gender', e.target.value)}
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
            <option value="Prefer not to say">Prefer not to say</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Nationality</label>
          <input
            type="text"
            className="form-input"
            value={formData.nationality || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('nationality', e.target.value)}
            placeholder="e.g., Indian, American"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Passport Number</label>
          <input
            type="text"
            className="form-input"
            value={formData.passportNumber || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('passportNumber', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Passport Expiry</label>
          <input
            type="date"
            className="form-input"
            value={formData.passportExpiry ? formData.passportExpiry.split('T')[0] : ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('passportExpiry', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Alternate Email</label>
          <input
            type="email"
            className="form-input"
            value={formData.alternateEmail || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('alternateEmail', e.target.value)}
          />
        </div>
      </div>

      {/* Emergency Contact */}
      <h4 style={{ margin: '32px 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
        Emergency Contact
      </h4>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">Contact Name</label>
          <input
            type="text"
            className="form-input"
            value={formData.emergencyContactName || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('emergencyContactName', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Contact Phone</label>
          <input
            type="tel"
            className="form-input"
            value={formData.emergencyContactPhone || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('emergencyContactPhone', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Relationship</label>
          <select
            className="form-input"
            value={formData.emergencyContactRelation || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('emergencyContactRelation', e.target.value)}
          >
            <option value="">Select Relationship</option>
            <option value="Parent">Parent</option>
            <option value="Guardian">Guardian</option>
            <option value="Sibling">Sibling</option>
            <option value="Spouse">Spouse</option>
            <option value="Relative">Relative</option>
            <option value="Friend">Friend</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderContactInfo = () => (
    <div>
      <h3 style={{ marginBottom: '24px', fontSize: '20px', fontWeight: '600' }}>
        Contact & Address Information
      </h3>

      {/* Current Address */}
      <h4 style={{ margin: '24px 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
        Current Address
      </h4>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">Street Address</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentAddress?.street || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('currentAddress', 'street', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">City</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentAddress?.city || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('currentAddress', 'city', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">State/Province</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentAddress?.state || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('currentAddress', 'state', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Country</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentAddress?.country || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('currentAddress', 'country', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">ZIP/Postal Code</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentAddress?.zipCode || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('currentAddress', 'zipCode', e.target.value)}
          />
        </div>
      </div>

      {/* Permanent Address */}
      <h4 style={{ margin: '32px 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
        Permanent Address
      </h4>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">Street Address</label>
          <input
            type="text"
            className="form-input"
            value={formData.permanentAddress?.street || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('permanentAddress', 'street', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">City</label>
          <input
            type="text"
            className="form-input"
            value={formData.permanentAddress?.city || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('permanentAddress', 'city', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">State/Province</label>
          <input
            type="text"
            className="form-input"
            value={formData.permanentAddress?.state || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('permanentAddress', 'state', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Country</label>
          <input
            type="text"
            className="form-input"
            value={formData.permanentAddress?.country || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('permanentAddress', 'country', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">ZIP/Postal Code</label>
          <input
            type="text"
            className="form-input"
            value={formData.permanentAddress?.zipCode || ''}
            disabled={!isEditing}
            onChange={(e) => handleAddressChange('permanentAddress', 'zipCode', e.target.value)}
          />
        </div>
      </div>
    </div>
  );

  const renderEducationInfo = () => (
    <div>
      <h3 style={{ marginBottom: '24px', fontSize: '20px', fontWeight: '600' }}>
        Educational Information
      </h3>

      {/* Current Education */}
      <h4 style={{ margin: '24px 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
        Current Education
      </h4>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">Current Education Level</label>
          <select
            className="form-input"
            value={formData.currentEducationLevel || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('currentEducationLevel', e.target.value)}
          >
            <option value="">Select Education Level</option>
            <option value="High School">High School</option>
            <option value="Bachelor's Degree">Bachelor's Degree</option>
            <option value="Master's Degree">Master's Degree</option>
            <option value="PhD">PhD</option>
            <option value="Diploma">Diploma</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Current Institution</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentInstitution || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('currentInstitution', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Current GPA</label>
          <input
            type="text"
            className="form-input"
            value={formData.currentGPA || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('currentGPA', e.target.value)}
            placeholder="e.g., 3.8/4.0 or 85%"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Graduation Year</label>
          <input
            type="text"
            className="form-input"
            value={formData.graduationYear || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('graduationYear', e.target.value)}
            placeholder="e.g., 2024"
          />
        </div>
      </div>

      {/* Test Scores */}
      <h4 style={{ margin: '32px 0 16px 0', fontSize: '18px', fontWeight: '600' }}>
        Test Scores
      </h4>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">IELTS Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.ieltsScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('ieltsScore', e.target.value)}
            placeholder="e.g., 7.5"
          />
        </div>

        <div className="form-group">
          <label className="form-label">TOEFL Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.toeflScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('toeflScore', e.target.value)}
            placeholder="e.g., 105"
          />
        </div>

        <div className="form-group">
          <label className="form-label">GRE Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.greScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('greScore', e.target.value)}
            placeholder="e.g., 325"
          />
        </div>

        <div className="form-group">
          <label className="form-label">GMAT Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.gmatScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('gmatScore', e.target.value)}
            placeholder="e.g., 650"
          />
        </div>

        <div className="form-group">
          <label className="form-label">SAT Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.satScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('satScore', e.target.value)}
            placeholder="e.g., 1450"
          />
        </div>

        <div className="form-group">
          <label className="form-label">ACT Score</label>
          <input
            type="text"
            className="form-input"
            value={formData.actScore || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('actScore', e.target.value)}
            placeholder="e.g., 32"
          />
        </div>
      </div>
    </div>
  );

  const renderPreferences = () => (
    <div>
      <h3 style={{ marginBottom: '24px', fontSize: '20px', fontWeight: '600' }}>
        Study Preferences
      </h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        <div className="form-group">
          <label className="form-label">Desired Course/Field</label>
          <input
            type="text"
            className="form-input"
            value={formData.desiredCourse || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('desiredCourse', e.target.value)}
            placeholder="e.g., Computer Science, Business Administration"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Study Level</label>
          <select
            className="form-input"
            value={formData.studyLevel || ''}
            disabled={!isEditing}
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
          <label className="form-label">Budget Range</label>
          <select
            className="form-input"
            value={formData.budgetRange || ''}
            disabled={!isEditing}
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
          <label className="form-label">English Proficiency</label>
          <select
            className="form-input"
            value={formData.englishProficiency || ''}
            disabled={!isEditing}
            onChange={(e) => handleInputChange('englishProficiency', e.target.value)}
          >
            <option value="">Select Proficiency Level</option>
            <option value="Native">Native</option>
            <option value="Fluent">Fluent</option>
            <option value="Advanced">Advanced</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Basic">Basic</option>
          </select>
        </div>
      </div>

      {/* Preferred Countries */}
      <div className="form-group" style={{ marginTop: '24px' }}>
        <label className="form-label">Preferred Countries</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          {(formData.preferredCountries || []).map((country: string, index: number) => (
            <div
              key={index}
              style={{
                padding: '6px 12px',
                backgroundColor: 'var(--light-purple)',
                color: 'var(--primary-purple)',
                borderRadius: '20px',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {country}
              {isEditing && (
                <button
                  onClick={() => {
                    const updatedCountries = formData.preferredCountries.filter((_: any, i: number) => i !== index);
                    handleInputChange('preferredCountries', updatedCountries);
                  }}
                  style={{ background: 'none', border: 'none', color: 'var(--primary-purple)', cursor: 'pointer' }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
        {isEditing && (
          <div style={{ display: 'flex', gap: '12px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Add a country"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const input = e.target as HTMLInputElement;
                  if (input.value.trim()) {
                    const currentCountries = formData.preferredCountries || [];
                    handleInputChange('preferredCountries', [...currentCountries, input.value.trim()]);
                    input.value = '';
                  }
                }
              }}
              style={{ flex: 1 }}
            />
            <button
              className="primary-button"
              onClick={(e) => {
                const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                if (input && input.value.trim()) {
                  const currentCountries = formData.preferredCountries || [];
                  handleInputChange('preferredCountries', [...currentCountries, input.value.trim()]);
                  input.value = '';
                }
              }}
              style={{ whiteSpace: 'nowrap' }}
            >
              Add Country
            </button>
          </div>
        )}
      </div>

      {/* Preferred Universities */}
      <div className="form-group">
        <label className="form-label">Preferred Universities</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          {(formData.preferredUniversities || []).map((university: string, index: number) => (
            <div
              key={index}
              style={{
                padding: '6px 12px',
                backgroundColor: 'var(--light-purple)',
                color: 'var(--primary-purple)',
                borderRadius: '20px',
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {university}
              {isEditing && (
                <button
                  onClick={() => {
                    const updatedUniversities = formData.preferredUniversities.filter((_: any, i: number) => i !== index);
                    handleInputChange('preferredUniversities', updatedUniversities);
                  }}
                  style={{ background: 'none', border: 'none', color: 'var(--primary-purple)', cursor: 'pointer' }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
        {isEditing && (
          <div style={{ display: 'flex', gap: '12px' }}>
            <input
              type="text"
              className="form-input"
              placeholder="Add a university"
              onKeyPress={(e) => {
                if (e.key === 'Enter') {
                  const input = e.target as HTMLInputElement;
                  if (input.value.trim()) {
                    const currentUniversities = formData.preferredUniversities || [];
                    handleInputChange('preferredUniversities', [...currentUniversities, input.value.trim()]);
                    input.value = '';
                  }
                }
              }}
              style={{ flex: 1 }}
            />
            <button
              className="primary-button"
              onClick={(e) => {
                const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                if (input && input.value.trim()) {
                  const currentUniversities = formData.preferredUniversities || [];
                  handleInputChange('preferredUniversities', [...currentUniversities, input.value.trim()]);
                  input.value = '';
                }
              }}
              style={{ whiteSpace: 'nowrap' }}
            >
              Add University
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderExperienceAndStatements = () => (
    <div>
      <h3 style={{ marginBottom: '24px', fontSize: '20px', fontWeight: '600' }}>
        Experience & Statements
      </h3>

      {/* Work Experience Section */}
      <div style={{ marginBottom: '32px' }}>
        <h4 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>
          Work Experience
        </h4>
        
        {(formData.workExperience || []).map((experience: WorkExperience, index: number) => (
          <div
            key={index}
            style={{
              border: '1px solid var(--gray-200)',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '16px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
              <div>
                <h5 style={{ fontWeight: '600', marginBottom: '4px' }}>
                  {experience.position} at {experience.company}
                </h5>
                <p style={{ color: 'var(--gray-600)', fontSize: '14px' }}>
                  {experience.startDate} - {experience.isCurrentJob ? 'Present' : experience.endDate}
                </p>
              </div>
              {isEditing && (
                <button
                  onClick={() => handleArrayRemove('workExperience', index)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            <p style={{ color: 'var(--gray-700)', marginBottom: '8px' }}>
              <strong>Responsibilities:</strong> {experience.responsibilities}
            </p>
            {experience.achievements && experience.achievements.length > 0 && (
              <p style={{ color: 'var(--gray-700)' }}>
                <strong>Achievements:</strong> {experience.achievements.join(', ')}
              </p>
            )}
          </div>
        ))}

        {isEditing && (
          <div
            style={{
              border: '2px dashed var(--gray-300)',
              borderRadius: '8px',
              padding: '20px'
            }}
          >
            <h5 style={{ marginBottom: '16px', fontWeight: '600' }}>Add Work Experience</h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Company Name"
                id="work-company"
              />
              <input
                type="text"
                className="form-input"
                placeholder="Position"
                id="work-position"
              />
              <input
                type="date"
                className="form-input"
                placeholder="Start Date"
                id="work-start"
              />
              <input
                type="date"
                className="form-input"
                placeholder="End Date"
                id="work-end"
              />
            </div>
            <div style={{ marginTop: '16px' }}>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Responsibilities and achievements"
                id="work-responsibilities"
              />
            </div>
            <button
              className="primary-button"
              onClick={() => {
                const company = (document.getElementById('work-company') as HTMLInputElement)?.value;
                const position = (document.getElementById('work-position') as HTMLInputElement)?.value;
                const startDate = (document.getElementById('work-start') as HTMLInputElement)?.value;
                const endDate = (document.getElementById('work-end') as HTMLInputElement)?.value;
                const responsibilities = (document.getElementById('work-responsibilities') as HTMLTextAreaElement)?.value;
                
                if (company && position && startDate && responsibilities) {
                  const newExperience: WorkExperience = {
                    company,
                    position,
                    startDate,
                    endDate: endDate || undefined,
                    isCurrentJob: !endDate,
                    responsibilities
                  };
                  handleArrayAdd('workExperience', newExperience);
                  
                  // Clear form
                  (document.getElementById('work-company') as HTMLInputElement).value = '';
                  (document.getElementById('work-position') as HTMLInputElement).value = '';
                  (document.getElementById('work-start') as HTMLInputElement).value = '';
                  (document.getElementById('work-end') as HTMLInputElement).value = '';
                  (document.getElementById('work-responsibilities') as HTMLTextAreaElement).value = '';
                }
              }}
              style={{ marginTop: '16px' }}
            >
              Add Experience
            </button>
          </div>
        )}
      </div>

      {/* Extracurricular Activities */}
      <div style={{ marginBottom: '32px' }}>
        <h4 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>
          Extracurricular Activities
        </h4>
        
        {(formData.extracurriculars || []).map((activity: Extracurricular, index: number) => (
          <div
            key={index}
            style={{
              border: '1px solid var(--gray-200)',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '16px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
              <div>
                <h5 style={{ fontWeight: '600', marginBottom: '4px' }}>
                  {activity.activity} - {activity.role}
                </h5>
                <p style={{ color: 'var(--gray-600)', fontSize: '14px' }}>
                  {activity.startDate} - {activity.endDate || 'Present'}
                </p>
              </div>
              {isEditing && (
                <button
                  onClick={() => handleArrayRemove('extracurriculars', index)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    padding: '4px'
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            <p style={{ color: 'var(--gray-700)' }}>{activity.description}</p>
          </div>
        ))}

        {isEditing && (
          <div
            style={{
              border: '2px dashed var(--gray-300)',
              borderRadius: '8px',
              padding: '20px'
            }}
          >
            <h5 style={{ marginBottom: '16px', fontWeight: '600' }}>Add Extracurricular Activity</h5>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              <input
                type="text"
                className="form-input"
                placeholder="Activity Name"
                id="extra-activity"
              />
              <input
                type="text"
                className="form-input"
                placeholder="Your Role"
                id="extra-role"
              />
              <input
                type="date"
                className="form-input"
                placeholder="Start Date"
                id="extra-start"
              />
              <input
                type="date"
                className="form-input"
                placeholder="End Date (optional)"
                id="extra-end"
              />
            </div>
            <div style={{ marginTop: '16px' }}>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Description of your involvement and achievements"
                id="extra-description"
              />
            </div>
            <button
              className="primary-button"
              onClick={() => {
                const activity = (document.getElementById('extra-activity') as HTMLInputElement)?.value;
                const role = (document.getElementById('extra-role') as HTMLInputElement)?.value;
                const startDate = (document.getElementById('extra-start') as HTMLInputElement)?.value;
                const endDate = (document.getElementById('extra-end') as HTMLInputElement)?.value;
                const description = (document.getElementById('extra-description') as HTMLTextAreaElement)?.value;
                
                if (activity && role && startDate && description) {
                  const newActivity: Extracurricular = {
                    activity,
                    role,
                    startDate,
                    endDate: endDate || undefined,
                    description
                  };
                  handleArrayAdd('extracurriculars', newActivity);
                  
                  // Clear form
                  (document.getElementById('extra-activity') as HTMLInputElement).value = '';
                  (document.getElementById('extra-role') as HTMLInputElement).value = '';
                  (document.getElementById('extra-start') as HTMLInputElement).value = '';
                  (document.getElementById('extra-end') as HTMLInputElement).value = '';
                  (document.getElementById('extra-description') as HTMLTextAreaElement).value = '';
                }
              }}
              style={{ marginTop: '16px' }}
            >
              Add Activity
            </button>
          </div>
        )}
      </div>

      {/* Personal Statements */}
      <div>
        <h4 style={{ marginBottom: '16px', fontSize: '18px', fontWeight: '600' }}>
          Personal Statements
        </h4>
        
        <div style={{ display: 'grid', gap: '20px' }}>
          <div className="form-group">
            <label className="form-label">Personal Statement</label>
            <textarea
              className="form-input"
              rows={6}
              value={formData.personalStatement || ''}
              disabled={!isEditing}
              onChange={(e) => handleInputChange('personalStatement', e.target.value)}
              placeholder="Tell us about yourself, your background, and what makes you unique..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Statement of Purpose (SOP)</label>
            <textarea
              className="form-input"
              rows={6}
              value={formData.whyThisCourse || ''}
              disabled={!isEditing}
              onChange={(e) => handleInputChange('whyThisCourse', e.target.value)}
              placeholder="Why do you want to pursue this course? What are your academic and professional goals?"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Career Goals</label>
            <textarea
              className="form-input"
              rows={4}
              value={formData.careerGoals || ''}
              disabled={!isEditing}
              onChange={(e) => handleInputChange('careerGoals', e.target.value)}
              placeholder="Describe your short-term and long-term career goals..."
            />
          </div>

          <div className="form-group">
            <label className="form-label">Goals & Aspirations</label>
            <textarea
              className="form-input"
              rows={4}
              value={formData.goals || ''}
              disabled={!isEditing}
              onChange={(e) => handleInputChange('goals', e.target.value)}
              placeholder="What are your overall goals and aspirations in life?"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="content-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="content-title">Profile Management</h1>
            <p className="content-subtitle">
              Manage your comprehensive student profile for university applications.
            </p>
            {completionStatus && (
              <div style={{ 
                marginTop: '12px', 
                display: 'flex', 
                alignItems: 'center', 
                gap: '16px',
                padding: '12px 16px',
                backgroundColor: 'var(--light-purple)',
                borderRadius: '8px'
              }}>
                <div style={{ 
                  fontSize: '24px', 
                  fontWeight: 'bold', 
                  color: 'var(--primary-purple)' 
                }}>
                  {completionStatus.completionPercentage || 0}%
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--primary-purple)' }}>
                    Profile Complete
                  </div>
                  {completionStatus.suggestions && completionStatus.suggestions.length > 0 && (
                    <div style={{ fontSize: '12px', color: 'var(--gray-600)' }}>
                      {completionStatus.suggestions[0]}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          <div>
            {isEditing ? (
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  className="secondary-button"
                  onClick={handleCancel}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button 
                  className="primary-button" 
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            ) : (
              <button
                className="primary-button"
                onClick={() => {
                  setIsEditing(true);
                  showSuccess('Edit Mode Enabled', 'You can now edit your profile fields. Click Save Changes when you\'re done or Cancel to discard changes.');
                }}
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="component-card">
        <div style={{ borderBottom: '1px solid var(--gray-200)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
            {[
              { id: 'personal', label: 'Personal & Passport' },
              { id: 'contact', label: 'Contact & Addresses' },
              { id: 'education', label: 'Education & Test Scores' },
              { id: 'preferences', label: 'Preferences & Goals' },
              { id: 'experience', label: 'Experience & Statements' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '12px 0',
                  border: 'none',
                  background: 'none',
                  fontSize: '16px',
                  fontWeight: '500',
                  color: activeTab === tab.id ? 'var(--primary-purple)' : 'var(--gray-600)',
                  borderBottom: activeTab === tab.id ? '2px solid var(--primary-purple)' : '2px solid transparent',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'personal' && renderPersonalInfo()}
        {activeTab === 'contact' && renderContactInfo()}
        {activeTab === 'education' && renderEducationInfo()}
        {activeTab === 'preferences' && renderPreferences()}
        {activeTab === 'experience' && renderExperienceAndStatements()}
      </div>
    </div>
  );
}
