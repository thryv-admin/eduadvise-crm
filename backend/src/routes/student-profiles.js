const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and student authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('STUDENT'));

// Helper function to calculate profile completion percentage
const calculateProfileCompletion = (profile) => {
  const fields = [
    'dateOfBirth', 'gender', 'nationality', 'currentEducationLevel',
    'desiredCourse', 'preferredCountries', 'budgetRange', 'goals',
    'currentAddress', 'emergencyContactName', 'englishProficiency'
  ];
  
  let filledFields = 0;
  
  fields.forEach(field => {
    if (profile[field] && profile[field] !== null && profile[field] !== '') {
      if (Array.isArray(profile[field]) && profile[field].length > 0) {
        filledFields++;
      } else if (typeof profile[field] === 'object' && Object.keys(profile[field]).length > 0) {
        filledFields++;
      } else if (typeof profile[field] === 'string' || typeof profile[field] === 'number') {
        filledFields++;
      }
    }
  });
  
  return Math.round((filledFields / fields.length) * 100);
};

// Helper function to auto-fill profile from application data
const autoFillProfileFromApplication = async (studentId, applicationData) => {
  try {
    const currentProfile = await prisma.studentProfile.findUnique({
      where: { userId: studentId }
    });

    const autoFillData = {};
    const autoFilledFields = [];

    // Map application fields to profile fields
    if (applicationData.dateOfBirth && !currentProfile?.dateOfBirth) {
      autoFillData.dateOfBirth = new Date(applicationData.dateOfBirth);
      autoFilledFields.push('dateOfBirth');
    }

    if (applicationData.nationality && !currentProfile?.nationality) {
      autoFillData.nationality = applicationData.nationality;
      autoFilledFields.push('nationality');
    }

    if (applicationData.passportNumber && !currentProfile?.passportNumber) {
      autoFillData.passportNumber = applicationData.passportNumber;
      autoFilledFields.push('passportNumber');
    }

    if (applicationData.currentAddress && !currentProfile?.currentAddress) {
      autoFillData.currentAddress = applicationData.currentAddress;
      autoFilledFields.push('currentAddress');
    }

    if (applicationData.permanentAddress && !currentProfile?.permanentAddress) {
      autoFillData.permanentAddress = applicationData.permanentAddress;
      autoFilledFields.push('permanentAddress');
    }

    if (applicationData.emergencyContact) {
      if (applicationData.emergencyContact.name && !currentProfile?.emergencyContactName) {
        autoFillData.emergencyContactName = applicationData.emergencyContact.name;
        autoFilledFields.push('emergencyContactName');
      }
      if (applicationData.emergencyContact.phone && !currentProfile?.emergencyContactPhone) {
        autoFillData.emergencyContactPhone = applicationData.emergencyContact.phone;
        autoFilledFields.push('emergencyContactPhone');
      }
      if (applicationData.emergencyContact.relation && !currentProfile?.emergencyContactRelation) {
        autoFillData.emergencyContactRelation = applicationData.emergencyContact.relation;
        autoFilledFields.push('emergencyContactRelation');
      }
    }

    if (applicationData.currentGPA && !currentProfile?.currentGPA) {
      autoFillData.currentGPA = applicationData.currentGPA;
      autoFilledFields.push('currentGPA');
    }

    if (applicationData.graduationYear && !currentProfile?.graduationYear) {
      autoFillData.graduationYear = applicationData.graduationYear;
      autoFilledFields.push('graduationYear');
    }

    // Test scores
    if (applicationData.ieltsScore && !currentProfile?.ieltsScore) {
      autoFillData.ieltsScore = applicationData.ieltsScore;
      autoFilledFields.push('ieltsScore');
    }

    if (applicationData.toeflScore && !currentProfile?.toeflScore) {
      autoFillData.toeflScore = applicationData.toeflScore;
      autoFilledFields.push('toeflScore');
    }

    if (applicationData.greScore && !currentProfile?.greScore) {
      autoFillData.greScore = applicationData.greScore;
      autoFilledFields.push('greScore');
    }

    if (applicationData.gmatScore && !currentProfile?.gmatScore) {
      autoFillData.gmatScore = applicationData.gmatScore;
      autoFilledFields.push('gmatScore');
    }

    // Study preferences
    if (applicationData.course && !currentProfile?.desiredCourse) {
      autoFillData.desiredCourse = applicationData.course;
      autoFilledFields.push('desiredCourse');
    }

    if (applicationData.studyLevel && !currentProfile?.studyLevel) {
      autoFillData.studyLevel = applicationData.studyLevel;
      autoFilledFields.push('studyLevel');
    }

    if (applicationData.budgetRange && !currentProfile?.budgetRange) {
      autoFillData.budgetRange = applicationData.budgetRange;
      autoFilledFields.push('budgetRange');
    }

    // Experience and activities
    if (applicationData.workExperience && !currentProfile?.workExperience) {
      autoFillData.workExperience = applicationData.workExperience;
      autoFilledFields.push('workExperience');
    }

    if (applicationData.extracurriculars && !currentProfile?.extracurriculars) {
      autoFillData.extracurriculars = applicationData.extracurriculars;
      autoFilledFields.push('extracurriculars');
    }

    if (applicationData.achievements && !currentProfile?.achievements) {
      autoFillData.achievements = applicationData.achievements;
      autoFilledFields.push('achievements');
    }

    // Statements
    if (applicationData.personalStatement && !currentProfile?.personalStatement) {
      autoFillData.personalStatement = applicationData.personalStatement;
      autoFilledFields.push('personalStatement');
    }

    if (applicationData.whyThisCourse && !currentProfile?.whyThisCourse) {
      autoFillData.whyThisCourse = applicationData.whyThisCourse;
      autoFilledFields.push('whyThisCourse');
    }

    if (applicationData.careerGoals && !currentProfile?.careerGoals) {
      autoFillData.careerGoals = applicationData.careerGoals;
      autoFilledFields.push('careerGoals');
    }

    // Add countries from application
    const currentCountries = currentProfile?.preferredCountries || [];
    if (applicationData.country && !currentCountries.includes(applicationData.country)) {
      autoFillData.preferredCountries = [...currentCountries, applicationData.country];
      autoFilledFields.push('preferredCountries');
    }

    // Add universities from application  
    const currentUniversities = currentProfile?.preferredUniversities || [];
    if (applicationData.university && !currentUniversities.includes(applicationData.university)) {
      autoFillData.preferredUniversities = [...currentUniversities, applicationData.university];
      autoFilledFields.push('preferredUniversities');
    }

    // Only update if there's data to auto-fill
    if (Object.keys(autoFillData).length > 0) {
      autoFillData.autoFilledFromApplication = true;
      autoFillData.autoFilledData = {
        applicationId: applicationData.id,
        fieldsAutoFilled: autoFilledFields,
        autoFilledAt: new Date()
      };

      // Calculate new completion percentage
      const updatedProfile = { ...currentProfile, ...autoFillData };
      autoFillData.profileCompletionPercentage = calculateProfileCompletion(updatedProfile);

      const updated = await prisma.studentProfile.upsert({
        where: { userId: studentId },
        update: autoFillData,
        create: {
          userId: studentId,
          ...autoFillData
        }
      });

      return { updated: true, fieldsUpdated: autoFilledFields, profile: updated };
    }

    return { updated: false, fieldsUpdated: [], profile: currentProfile };
  } catch (error) {
    console.error('Auto-fill profile error:', error);
    throw error;
  }
};

// @route   GET /api/student-profiles/profile
// @desc    Get complete student profile
// @access  Student only
router.get('/profile', async (req, res) => {
  try {
    const studentId = req.user.id;

    const profile = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        studentProfile: true
      }
    });

    if (!profile) {
      return res.status(404).json({
        error: 'Profile not found'
      });
    }

    // Calculate completion percentage if not set
    if (profile.studentProfile && !profile.studentProfile.profileCompletionPercentage) {
      const completionPercentage = calculateProfileCompletion(profile.studentProfile);
      await prisma.studentProfile.update({
        where: { userId: studentId },
        data: { profileCompletionPercentage: completionPercentage }
      });
      profile.studentProfile.profileCompletionPercentage = completionPercentage;
    }

    res.json({
      success: true,
      profile: {
        ...profile,
        password: undefined // Remove password from response
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'Failed to get profile',
      details: error.message
    });
  }
});

// @route   PUT /api/student-profiles/profile
// @desc    Update complete student profile (comprehensive CRUD)
// @access  Student only
router.put('/profile', [
  // Basic user information validation
  body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Invalid phone number'),
  
  // Personal information validation
  body('dateOfBirth').optional().isISO8601().withMessage('Invalid date format'),
  body('gender').optional().isIn(['Male', 'Female', 'Other', 'Prefer not to say']).withMessage('Invalid gender'),
  body('nationality').optional().isString().withMessage('Nationality must be a string'),
  body('passportNumber').optional().isString().withMessage('Passport number must be a string'),
  body('passportExpiry').optional().isISO8601().withMessage('Invalid passport expiry date'),
  
  // Contact information validation
  body('alternateEmail').optional().isEmail().withMessage('Invalid alternate email'),
  body('emergencyContactName').optional().isString().withMessage('Emergency contact name must be a string'),
  body('emergencyContactPhone').optional().isMobilePhone().withMessage('Invalid emergency contact phone'),
  body('emergencyContactRelation').optional().isString().withMessage('Emergency contact relation must be a string'),
  
  // Address validation
  body('currentAddress').optional().isObject().withMessage('Current address must be an object'),
  body('permanentAddress').optional().isObject().withMessage('Permanent address must be an object'),
  
  // Educational validation
  body('currentEducationLevel').optional().isString().withMessage('Current education level must be a string'),
  body('currentInstitution').optional().isString().withMessage('Current institution must be a string'),
  body('currentGPA').optional().isString().withMessage('Current GPA must be a string'),
  body('graduationYear').optional().isString().withMessage('Graduation year must be a string'),
  
  // Arrays validation
  body('preferredCountries').optional().isArray().withMessage('Preferred countries must be an array'),
  body('preferredUniversities').optional().isArray().withMessage('Preferred universities must be an array'),
  body('previousEducation').optional().isArray().withMessage('Previous education must be an array'),
  body('workExperience').optional().isArray().withMessage('Work experience must be an array'),
  body('extracurriculars').optional().isArray().withMessage('Extracurriculars must be an array'),
  body('achievements').optional().isArray().withMessage('Achievements must be an array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const studentId = req.user.id;
    const profileData = req.body;

    // Separate user data from profile data
    const userData = {};
    const studentProfileData = {};

    // User fields
    const userFields = ['firstName', 'lastName', 'phoneNumber'];
    userFields.forEach(field => {
      if (profileData[field] !== undefined) {
        userData[field] = profileData[field];
      }
    });

    // Profile fields
    const profileFields = [
      'dateOfBirth', 'gender', 'nationality', 'passportNumber', 'passportExpiry',
      'alternateEmail', 'emergencyContactName', 'emergencyContactPhone', 'emergencyContactRelation',
      'currentAddress', 'permanentAddress', 'currentEducationLevel', 'currentInstitution',
      'currentGPA', 'graduationYear', 'previousEducation', 'ieltsScore', 'toeflScore',
      'greScore', 'gmatScore', 'satScore', 'actScore', 'otherTestScores', 'desiredCourse',
      'preferredCountries', 'preferredUniversities', 'studyLevel', 'budgetRange',
      'englishProficiency', 'workExperience', 'internships', 'volunteerWork',
      'extracurriculars', 'achievements', 'hobbies', 'interests', 'goals',
      'personalStatement', 'whyThisCourse', 'careerGoals'
    ];

    profileFields.forEach(field => {
      if (profileData[field] !== undefined) {
        if (field === 'dateOfBirth' || field === 'passportExpiry') {
          studentProfileData[field] = new Date(profileData[field]);
        } else {
          studentProfileData[field] = profileData[field];
        }
      }
    });

    // Track the last updated section
    if (profileData.section) {
      studentProfileData.lastUpdatedSection = profileData.section;
    }

    // Update user data if present
    if (Object.keys(userData).length > 0) {
      await prisma.user.update({
        where: { id: studentId },
        data: userData
      });
    }

    // Update or create student profile
    let updatedProfile;
    if (Object.keys(studentProfileData).length > 0) {
      // Calculate completion percentage
      const currentProfile = await prisma.studentProfile.findUnique({
        where: { userId: studentId }
      });

      const mergedProfile = { ...currentProfile, ...studentProfileData };
      const completionPercentage = calculateProfileCompletion(mergedProfile);
      studentProfileData.profileCompletionPercentage = completionPercentage;

      updatedProfile = await prisma.studentProfile.upsert({
        where: { userId: studentId },
        update: studentProfileData,
        create: {
          userId: studentId,
          ...studentProfileData
        }
      });
    }

    // Fetch complete updated profile
    const completeProfile = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        studentProfile: true
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: {
        ...completeProfile,
        password: undefined
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      details: error.message
    });
  }
});

// @route   POST /api/student-profiles/auto-fill-from-application/:applicationId
// @desc    Auto-fill profile from application data
// @access  Student only
router.post('/auto-fill-from-application/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    const studentId = req.user.id;

    // Get application with all details
    const application = await prisma.application.findFirst({
      where: { 
        id: applicationId,
        studentId: studentId // Ensure student owns the application
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or access denied'
      });
    }

    // Auto-fill profile from application
    const result = await autoFillProfileFromApplication(studentId, application);

    if (result.updated) {
      res.json({
        success: true,
        message: `Profile auto-filled with ${result.fieldsUpdated.length} fields from application`,
        fieldsUpdated: result.fieldsUpdated,
        profile: result.profile
      });
    } else {
      res.json({
        success: true,
        message: 'No new fields to auto-fill (profile already complete or no matching data)',
        fieldsUpdated: [],
        profile: result.profile
      });
    }

  } catch (error) {
    console.error('Auto-fill profile error:', error);
    res.status(500).json({
      error: 'Failed to auto-fill profile from application',
      details: error.message
    });
  }
});

// @route   GET /api/student-profiles/completion-status
// @desc    Get profile completion status and suggestions
// @access  Student only
router.get('/completion-status', async (req, res) => {
  try {
    const studentId = req.user.id;

    const profile = await prisma.studentProfile.findUnique({
      where: { userId: studentId }
    });

    if (!profile) {
      return res.json({
        completionPercentage: 0,
        suggestions: ['Create your profile to get started'],
        missingFields: ['All profile fields']
      });
    }

    const completionPercentage = calculateProfileCompletion(profile);

    // Identify missing critical fields
    const criticalFields = [
      { field: 'dateOfBirth', label: 'Date of Birth' },
      { field: 'currentEducationLevel', label: 'Current Education Level' },
      { field: 'desiredCourse', label: 'Desired Course' },
      { field: 'preferredCountries', label: 'Preferred Countries' },
      { field: 'budgetRange', label: 'Budget Range' },
      { field: 'englishProficiency', label: 'English Proficiency' },
      { field: 'goals', label: 'Career Goals' },
      { field: 'emergencyContactName', label: 'Emergency Contact' }
    ];

    const missingFields = criticalFields
      .filter(({ field }) => !profile[field] || 
        (Array.isArray(profile[field]) && profile[field].length === 0))
      .map(({ label }) => label);

    const suggestions = [];
    if (missingFields.length > 0) {
      suggestions.push(`Complete ${missingFields.length} critical fields: ${missingFields.slice(0, 3).join(', ')}`);
    }
    if (!profile.ieltsScore && !profile.toeflScore) {
      suggestions.push('Add English test scores (IELTS/TOEFL)');
    }
    if (!profile.workExperience || profile.workExperience.length === 0) {
      suggestions.push('Add work experience or internships');
    }
    if (!profile.personalStatement) {
      suggestions.push('Write a personal statement');
    }

    res.json({
      completionPercentage,
      suggestions: suggestions.length > 0 ? suggestions : ['Your profile looks complete!'],
      missingFields,
      lastUpdatedSection: profile.lastUpdatedSection,
      autoFilledFromApplication: profile.autoFilledFromApplication
    });

  } catch (error) {
    console.error('Get completion status error:', error);
    res.status(500).json({
      error: 'Failed to get completion status',
      details: error.message
    });
  }
});

// @route   DELETE /api/student-profiles/profile-section/:section
// @desc    Delete specific profile section data
// @access  Student only
router.delete('/profile-section/:section', async (req, res) => {
  try {
    const { section } = req.params;
    const studentId = req.user.id;

    const allowedSections = [
      'education', 'testScores', 'workExperience', 'extracurriculars',
      'achievements', 'addresses', 'emergencyContact'
    ];

    if (!allowedSections.includes(section)) {
      return res.status(400).json({
        error: 'Invalid section',
        message: `Section must be one of: ${allowedSections.join(', ')}`
      });
    }

    const updateData = {};

    switch (section) {
      case 'education':
        updateData.currentEducationLevel = null;
        updateData.currentInstitution = null;
        updateData.currentGPA = null;
        updateData.graduationYear = null;
        updateData.previousEducation = [];
        break;
      case 'testScores':
        updateData.ieltsScore = null;
        updateData.toeflScore = null;
        updateData.greScore = null;
        updateData.gmatScore = null;
        updateData.satScore = null;
        updateData.actScore = null;
        updateData.otherTestScores = [];
        break;
      case 'workExperience':
        updateData.workExperience = [];
        updateData.internships = [];
        updateData.volunteerWork = [];
        break;
      case 'extracurriculars':
        updateData.extracurriculars = [];
        break;
      case 'achievements':
        updateData.achievements = [];
        break;
      case 'addresses':
        updateData.currentAddress = null;
        updateData.permanentAddress = null;
        break;
      case 'emergencyContact':
        updateData.emergencyContactName = null;
        updateData.emergencyContactPhone = null;
        updateData.emergencyContactRelation = null;
        break;
    }

    await prisma.studentProfile.update({
      where: { userId: studentId },
      data: updateData
    });

    // Recalculate completion percentage
    const updatedProfile = await prisma.studentProfile.findUnique({
      where: { userId: studentId }
    });

    const completionPercentage = calculateProfileCompletion(updatedProfile);
    await prisma.studentProfile.update({
      where: { userId: studentId },
      data: { profileCompletionPercentage: completionPercentage }
    });

    res.json({
      success: true,
      message: `${section} section cleared successfully`,
      newCompletionPercentage: completionPercentage
    });

  } catch (error) {
    console.error('Delete profile section error:', error);
    res.status(500).json({
      error: 'Failed to delete profile section',
      details: error.message
    });
  }
});

module.exports = router;
