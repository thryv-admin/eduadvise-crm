const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and student authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('STUDENT'));

// @route   GET /api/students/dashboard
// @desc    Get student dashboard data
// @access  Student only
router.get('/dashboard', async (req, res) => {
  try {
    const studentId = req.user.id;
    console.log('Dashboard request for student:', studentId);

    // Start with basic queries and build up
    let studentProfile = null;
    try {
      studentProfile = await prisma.studentProfile.findUnique({
        where: { userId: studentId },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phoneNumber: true
            }
          }
        }
      });
      console.log('Student profile loaded:', !!studentProfile);
    } catch (error) {
      console.error('Error loading student profile:', error.message);
    }

    let applications = [];
    try {
      applications = await prisma.application.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          university: true,
          course: true,
          deadline: true,
          createdAt: true,
          status: {
            select: {
              name: true,
              slug: true,
              color: true
            }
          }
        }
      });
      console.log('Applications loaded:', applications.length);
    } catch (error) {
      console.error('Error loading applications:', error.message);
    }

    let assignedCounselor = null;
    try {
      assignedCounselor = await prisma.studentCounselor.findFirst({
        where: { studentId },
        include: {
          counselor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phoneNumber: true,
              counselorProfile: {
                select: {
                  specialization: true,
                  experience: true
                }
              }
            }
          }
        }
      });
      console.log('Assigned counselor loaded:', !!assignedCounselor);
    } catch (error) {
      console.error('Error loading assigned counselor:', error.message);
    }

    let upcomingSessions = [];
    try {
      upcomingSessions = await prisma.counselingSession.findMany({
        where: {
          studentId,
          scheduledAt: {
            gte: new Date()
          }
        },
        orderBy: { scheduledAt: 'asc' },
        take: 3,
        include: {
          counselor: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      });
      console.log('Upcoming sessions loaded:', upcomingSessions.length);
    } catch (error) {
      console.error('Error loading upcoming sessions:', error.message);
    }

    let recentActivities = [];
    try {
      recentActivities = await prisma.application.findMany({
        where: { studentId },
        orderBy: { updatedAt: 'desc' },
        take: 3,
        select: {
          id: true,
          university: true,
          updatedAt: true,
          status: {
            select: {
              name: true,
              slug: true
            }
          }
        }
      });
      console.log('Recent activities loaded:', recentActivities.length);
    } catch (error) {
      console.error('Error loading recent activities:', error.message);
    }

    // Load statistics
    const stats = {
      totalApplications: 0,
      acceptedApplications: 0,
      pendingApplications: 0,
      completedSessions: 0
    };

    try {
      stats.totalApplications = await prisma.application.count({ where: { studentId } });
    } catch (error) {
      console.error('Error counting total applications:', error.message);
    }

    try {
      stats.acceptedApplications = await prisma.application.count({
        where: { 
          studentId, 
          status: {
            slug: 'accepted'
          }
        }
      });
    } catch (error) {
      console.error('Error counting accepted applications:', error.message);
    }

    try {
      stats.pendingApplications = await prisma.application.count({
        where: { 
          studentId, 
          status: {
            slug: 'under_review'
          }
        }
      });
    } catch (error) {
      console.error('Error counting pending applications:', error.message);
    }

    try {
      stats.completedSessions = await prisma.counselingSession.count({
        where: { studentId, status: 'COMPLETED' }
      });
    } catch (error) {
      console.error('Error counting completed sessions:', error.message);
    }

    console.log('Dashboard data loaded successfully');
    res.json({
      profile: studentProfile,
      applications,
      assignedCounselor: assignedCounselor?.counselor || null,
      upcomingSessions,
      recentActivities,
      stats
    });

  } catch (error) {
    console.error('Student dashboard error:', error);
    res.status(500).json({
      error: 'Failed to get dashboard data',
      details: error.message
    });
  }
});

// @route   GET /api/students/profile
// @desc    Get student profile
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

    res.json({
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

// @route   PUT /api/students/profile
// @desc    Update student profile
// @access  Student only
router.put('/profile', [
  body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('dateOfBirth').optional().isISO8601().withMessage('Invalid date format'),
  body('address').optional().isObject().withMessage('Address must be an object'),
  body('emergencyContact').optional().isObject().withMessage('Emergency contact must be an object'),
  body('interestedCountries').optional().isArray().withMessage('Interested countries must be an array'),
  body('interestedCourses').optional().isArray().withMessage('Interested courses must be an array'),
  body('educationLevel').optional().isIn(['HIGH_SCHOOL', 'BACHELORS', 'MASTERS', 'PHD', 'OTHER']).withMessage('Invalid education level'),
  body('budget').optional().isObject().withMessage('Budget must be an object')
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
    const {
      firstName,
      lastName,
      phoneNumber,
      dateOfBirth,
      address,
      emergencyContact,
      interestedCountries,
      interestedCourses,
      educationLevel,
      budget,
      goals,
      preferences
    } = req.body;

    // Update user basic info
    const userUpdateData = {};
    if (firstName !== undefined) userUpdateData.firstName = firstName;
    if (lastName !== undefined) userUpdateData.lastName = lastName;
    if (phoneNumber !== undefined) userUpdateData.phoneNumber = phoneNumber;

    // Update student profile
    const profileUpdateData = {};
    if (dateOfBirth !== undefined) profileUpdateData.dateOfBirth = new Date(dateOfBirth);
    if (address !== undefined) profileUpdateData.address = address;
    if (emergencyContact !== undefined) profileUpdateData.emergencyContact = emergencyContact;
    if (interestedCountries !== undefined) profileUpdateData.interestedCountries = interestedCountries;
    if (interestedCourses !== undefined) profileUpdateData.interestedCourses = interestedCourses;
    if (educationLevel !== undefined) profileUpdateData.educationLevel = educationLevel;
    if (budget !== undefined) profileUpdateData.budget = budget;
    if (goals !== undefined) profileUpdateData.goals = goals;
    if (preferences !== undefined) profileUpdateData.preferences = preferences;

    // Update user info if there are changes
    if (Object.keys(userUpdateData).length > 0) {
      await prisma.user.update({
        where: { id: studentId },
        data: userUpdateData
      });
    }

    // Update or create student profile
    if (Object.keys(profileUpdateData).length > 0) {
      await prisma.studentProfile.upsert({
        where: { userId: studentId },
        update: profileUpdateData,
        create: {
          userId: studentId,
          ...profileUpdateData
        }
      });
    }

    // Fetch updated profile
    const updatedProfile = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        studentProfile: true
      }
    });

    res.json({
      message: 'Profile updated successfully',
      profile: {
        ...updatedProfile,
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

// @route   GET /api/students/applications
// @desc    Get student applications
// @access  Student only
router.get('/applications', async (req, res) => {
  try {
    const studentId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      studentId,
      ...(status && { 
        status: {
          slug: status
        }
      })
    };

    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          status: true,
          assignedCounselor: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          documentInstances: {
            select: {
              id: true,
              name: true,
              fileName: true,
              uploadedAt: true,
              status: true
            }
          }
        }
      }),
      prisma.application.count({ where })
    ]);

    res.json({
      applications,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({
      error: 'Failed to get applications',
      details: error.message
    });
  }
});

// @route   POST /api/students/applications
// @desc    Create new application with auto-profile fill
// @access  Student only
router.post('/applications', [
  body('university').trim().notEmpty().withMessage('University is required'),
  body('course').trim().notEmpty().withMessage('Course is required'),
  body('country').trim().notEmpty().withMessage('Country is required'),
  body('deadline').optional().isISO8601().withMessage('Valid application deadline is required'),
  
  // Personal information (optional but will auto-fill profile)
  body('dateOfBirth').optional().isISO8601().withMessage('Invalid date of birth'),
  body('nationality').optional().isString().withMessage('Nationality must be a string'),
  body('passportNumber').optional().isString().withMessage('Passport number must be a string'),
  body('currentAddress').optional().isObject().withMessage('Current address must be an object'),
  body('permanentAddress').optional().isObject().withMessage('Permanent address must be an object'),
  body('emergencyContact').optional().isObject().withMessage('Emergency contact must be an object'),
  
  // Education
  body('studyLevel').optional().isIn(['bachelors', 'masters', 'phd', 'diploma', 'certificate']).withMessage('Invalid study level'),
  body('currentEducation').optional().isObject().withMessage('Current education must be an object'),
  body('educationHistory').optional().isArray().withMessage('Education history must be an array'),
  body('currentGPA').optional().isString().withMessage('Current GPA must be a string'),
  body('graduationYear').optional().isString().withMessage('Graduation year must be a string'),
  
  // Test scores
  body('ieltsScore').optional().isString().withMessage('IELTS score must be a string'),
  body('toeflScore').optional().isString().withMessage('TOEFL score must be a string'),
  body('greScore').optional().isString().withMessage('GRE score must be a string'),
  body('gmatScore').optional().isString().withMessage('GMAT score must be a string'),
  
  // Experience and activities
  body('workExperience').optional().isArray().withMessage('Work experience must be an array'),
  body('extracurriculars').optional().isArray().withMessage('Extracurriculars must be an array'),
  body('achievements').optional().isArray().withMessage('Achievements must be an array'),
  
  // Statements
  body('personalStatement').optional().isString().withMessage('Personal statement must be a string'),
  body('sop').optional().isString().withMessage('Statement of purpose must be a string'),
  body('whyThisCourse').optional().isString().withMessage('Why this course must be a string'),
  body('careerGoals').optional().isString().withMessage('Career goals must be a string'),
  
  // Financial
  body('budgetRange').optional().isString().withMessage('Budget range must be a string'),
  body('scholarshipNeeded').optional().isBoolean().withMessage('Scholarship needed must be boolean'),
  
  body('requirements').optional().isArray().withMessage('Requirements must be an array'),
  body('additionalInfo').optional().isObject().withMessage('Additional info must be an object')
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
    const applicationData = req.body;

    // Get default draft status
    const defaultStatus = await prisma.applicationStatus.findFirst({
      where: { isDefault: true, isActive: true },
      orderBy: { sortOrder: 'asc' }
    });

    // Create application with all provided data
    const application = await prisma.application.create({
      data: {
        studentId,
        university: applicationData.university,
        course: applicationData.course,
        country: applicationData.country,
        studyLevel: applicationData.studyLevel,
        
        // Personal information
        dateOfBirth: applicationData.dateOfBirth ? new Date(applicationData.dateOfBirth) : undefined,
        nationality: applicationData.nationality,
        passportNumber: applicationData.passportNumber,
        currentAddress: applicationData.currentAddress,
        permanentAddress: applicationData.permanentAddress,
        emergencyContact: applicationData.emergencyContact,
        
        // Educational background
        currentEducation: applicationData.currentEducation,
        educationHistory: applicationData.educationHistory,
        currentGPA: applicationData.currentGPA,
        graduationYear: applicationData.graduationYear,
        
        // Test scores
        ieltsScore: applicationData.ieltsScore,
        toeflScore: applicationData.toeflScore,
        greScore: applicationData.greScore,
        gmatScore: applicationData.gmatScore,
        testScores: applicationData.testScores,
        
        // Experience
        workExperience: applicationData.workExperience,
        extracurriculars: applicationData.extracurriculars,
        achievements: applicationData.achievements,
        
        // Application statements
        personalStatement: applicationData.personalStatement,
        sop: applicationData.sop,
        whyThisCourse: applicationData.whyThisCourse,
        careerGoals: applicationData.careerGoals,
        
        // Financial
        budgetRange: applicationData.budgetRange,
        scholarshipNeeded: applicationData.scholarshipNeeded,
        
        // Timeline
        applicationDate: new Date(),
        deadline: applicationData.deadline ? new Date(applicationData.deadline) : undefined,
        preferredStartDate: applicationData.preferredStartDate ? new Date(applicationData.preferredStartDate) : undefined,
        
        // Status
        statusId: defaultStatus?.id,
        
        // Additional
        notes: applicationData.personalStatement || '',
        additionalInfo: applicationData.additionalInfo
      }
    });

    // Auto-fill profile from application data
    try {
      const autoFillResult = await autoFillProfileFromApplication(studentId, application);
      
      res.status(201).json({
        success: true,
        message: 'Application created successfully',
        application,
        profileAutoFill: {
          updated: autoFillResult.updated,
          fieldsUpdated: autoFillResult.fieldsUpdated
        }
      });
    } catch (autoFillError) {
      console.error('Auto-fill error (non-blocking):', autoFillError);
      
      // Still return success for application creation even if auto-fill fails
      res.status(201).json({
        success: true,
        message: 'Application created successfully (profile auto-fill failed)',
        application,
        profileAutoFill: {
          updated: false,
          error: 'Auto-fill failed but application was created'
        }
      });
    }

  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({
      error: 'Failed to create application',
      details: error.message
    });
  }
});

// Helper function for auto-filling profile (same as in student-profiles.js)
const autoFillProfileFromApplication = async (studentId, applicationData) => {
  try {
    const currentProfile = await prisma.studentProfile.findUnique({
      where: { userId: studentId }
    });

    const autoFillData = {};
    const autoFilledFields = [];

    // Map application fields to profile fields (only if profile field is empty)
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
    if (applicationData.workExperience && (!currentProfile?.workExperience || currentProfile.workExperience.length === 0)) {
      autoFillData.workExperience = applicationData.workExperience;
      autoFilledFields.push('workExperience');
    }

    if (applicationData.extracurriculars && (!currentProfile?.extracurriculars || currentProfile.extracurriculars.length === 0)) {
      autoFillData.extracurriculars = applicationData.extracurriculars;
      autoFilledFields.push('extracurriculars');
    }

    if (applicationData.achievements && (!currentProfile?.achievements || currentProfile.achievements.length === 0)) {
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

// @route   PUT /api/students/applications/:id
// @desc    Update application
// @access  Student only
router.put('/applications/:id', [
  body('university').optional().trim().notEmpty().withMessage('University cannot be empty'),
  body('course').optional().trim().notEmpty().withMessage('Course cannot be empty'),
  body('deadline').optional().isISO8601().withMessage('Valid application deadline is required'),
  body('requirements').optional().isArray().withMessage('Requirements must be an array'),
  body('personalStatement').optional().isString().withMessage('Personal statement must be a string'),
  body('additionalInfo').optional().isObject().withMessage('Additional info must be an object')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const studentId = req.user.id;

    // Check if application exists and belongs to student
    const existingApplication = await prisma.application.findFirst({
      where: { id, studentId }
    });

    if (!existingApplication) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    // Don't allow updates to submitted or accepted applications
    if (['SUBMITTED', 'ACCEPTED', 'REJECTED'].includes(existingApplication.status)) {
      return res.status(400).json({
        error: 'Cannot update application in current status'
      });
    }

    const {
      university,
      course,
      deadline,
      requirements,
      personalStatement,
      additionalInfo
    } = req.body;

    const updateData = {};
    if (university !== undefined) updateData.university = university;
    if (course !== undefined) updateData.course = course;
    if (deadline !== undefined) updateData.deadline = new Date(deadline);
    if (requirements !== undefined) updateData.requirements = requirements;
    if (personalStatement !== undefined) updateData.notes = personalStatement;
    if (additionalInfo !== undefined) updateData.additionalInfo = additionalInfo;

    const updatedApplication = await prisma.application.update({
      where: { id },
      data: updateData
    });

    res.json({
      message: 'Application updated successfully',
      application: updatedApplication
    });

  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({
      error: 'Failed to update application',
      details: error.message
    });
  }
});

// @route   POST /api/students/applications/:id/submit
// @desc    Submit application
// @access  Student only
router.post('/applications/:id/submit', async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = req.user.id;

    const application = await prisma.application.findFirst({
      where: { id, studentId }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    if (application.status !== 'DRAFT') {
      return res.status(400).json({
        error: 'Only draft applications can be submitted'
      });
    }

    const submittedApplication = await prisma.application.update({
      where: { id },
      data: {
        status: 'SUBMITTED',
        submittedAt: new Date()
      }
    });

    res.json({
      message: 'Application submitted successfully',
      application: submittedApplication
    });

  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({
      error: 'Failed to submit application',
      details: error.message
    });
  }
});

// @route   DELETE /api/students/applications/:id
// @desc    Delete an application
// @access  Student only
router.delete('/applications/:id', async (req, res) => {
  try {
    const applicationId = req.params.id;
    const studentId = req.user.id;

    console.log('🗑️ Delete application request:', { applicationId, studentId });

    // First, verify the application exists and belongs to the student
    const existingApplication = await prisma.application.findFirst({
      where: {
        id: applicationId,
        studentId: studentId
      }
    });

    if (!existingApplication) {
      return res.status(404).json({
        error: 'Application not found or you do not have permission to delete it'
      });
    }

    // Delete the application (this will cascade delete related records)
    await prisma.application.delete({
      where: {
        id: applicationId
      }
    });

    console.log('✅ Application deleted successfully:', applicationId);
    
    res.json({
      message: 'Application deleted successfully'
    });

  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({
      error: 'Failed to delete application',
      details: error.message
    });
  }
});

// @route   GET /api/students/counseling-sessions
// @desc    Get student's counseling sessions
// @access  Student only
router.get('/counseling-sessions', async (req, res) => {
  try {
    const studentId = req.user.id;
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      studentId,
      ...(status && { status })
    };

    const [sessions, total] = await Promise.all([
      prisma.counselingSession.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { scheduledAt: 'desc' },
        include: {
          counselor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          }
        }
      }),
      prisma.counselingSession.count({ where })
    ]);

    res.json({
      sessions,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get counseling sessions error:', error);
    res.status(500).json({
      error: 'Failed to get counseling sessions',
      details: error.message
    });
  }
});

// @route   POST /api/students/session-requests
// @desc    Request a new counseling session
// @access  Student only
router.post('/session-requests', [
  body('sessionType').isIn(['CONSULTATION', 'APPLICATION_REVIEW', 'INTERVIEW_PREP', 'GENERAL']).withMessage('Invalid session type'),
  body('preferredDate').isISO8601().withMessage('Valid preferred date is required'),
  body('duration').isInt({ min: 15, max: 180 }).withMessage('Duration must be between 15 and 180 minutes'),
  body('description').notEmpty().withMessage('Description is required'),
  body('meetingType').isIn(['ONLINE', 'IN_PERSON', 'PHONE']).withMessage('Invalid meeting type')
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
    const { sessionType, preferredDate, duration, description, agenda, meetingType } = req.body;

    console.log('📅 Session request received:', { studentId, sessionType, preferredDate });

    // Check if student has an assigned counselor
    const assignment = await prisma.studentCounselor.findFirst({
      where: { studentId },
      include: {
        counselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!assignment) {
      return res.status(400).json({
        error: 'No counselor assigned. Please contact support to get assigned to a counselor first.'
      });
    }

    // Create a session with SCHEDULED status (counselor can confirm later)
    const session = await prisma.counselingSession.create({
      data: {
        studentId,
        counselorId: assignment.counselorId,
        title: `${sessionType.replace('_', ' ')} Session`,
        description,
        agenda: agenda || '',
        scheduledAt: new Date(preferredDate),
        duration: parseInt(duration),
        meetingType,
        status: 'SCHEDULED' // Default to scheduled, counselor can confirm
      },
      include: {
        counselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    console.log('✅ Session created successfully:', session.id);

    // TODO: Send notification to counselor about new session request
    // This could be implemented later with the notification system

    res.status(201).json({
      message: 'Session request submitted successfully',
      session
    });

  } catch (error) {
    console.error('Session request error:', error);
    res.status(500).json({
      error: 'Failed to submit session request',
      details: error.message
    });
  }
});

// @route   GET /api/students/activities
// @desc    Get student recent activities
// @access  Student only
router.get('/activities', async (req, res) => {
  try {
    const studentId = req.user.id;
    const { page = 1, limit = 20, type } = req.query;
    const skip = (page - 1) * limit;

    console.log('📋 Activities request:', { studentId, page, limit, type });

    // Build activities from various sources
    const activities = [];

    // Application activities
    const applications = await prisma.application.findMany({
      where: { studentId },
      orderBy: { updatedAt: 'desc' },
      take: parseInt(limit),
      include: {
        status: {
          select: {
            name: true,
            slug: true
          }
        }
      }
    });

    applications.forEach(app => {
      // Application created
      activities.push({
        id: `app-created-${app.id}`,
        type: 'application_created',
        title: 'Application Created',
        description: `Started new application for ${app.university}`,
        timestamp: app.createdAt,
        metadata: {
          applicationId: app.id,
          universityName: app.university,
          course: app.course
        }
      });

      // Application status changes (if updated recently)
      if (app.updatedAt > app.createdAt) {
        activities.push({
          id: `app-updated-${app.id}`,
          type: app.status?.slug === 'submitted' ? 'application_submitted' : 'application_updated',
          title: app.status?.slug === 'submitted' ? 'Application Submitted' : 'Application Updated',
          description: `${app.status?.slug === 'submitted' ? 'Successfully submitted' : 'Updated'} ${app.university} application`,
          timestamp: app.updatedAt,
          metadata: {
            applicationId: app.id,
            universityName: app.university,
            course: app.course,
            status: app.status?.name
          }
        });
      }
    });

    // Counseling session activities
    const sessions = await prisma.counselingSession.findMany({
      where: { studentId },
      orderBy: { updatedAt: 'desc' },
      take: parseInt(limit),
      include: {
        counselor: {
          select: {
            firstName: true,
            lastName: true
          }
        }
      }
    });

    sessions.forEach(session => {
      // Session created/scheduled
      activities.push({
        id: `session-created-${session.id}`,
        type: 'session_scheduled',
        title: 'Session Scheduled',
        description: `${session.title} with ${session.counselor.firstName} ${session.counselor.lastName}`,
        timestamp: session.createdAt,
        metadata: {
          sessionId: session.id,
          counselorName: `${session.counselor.firstName} ${session.counselor.lastName}`,
          sessionTitle: session.title,
          scheduledAt: session.scheduledAt
        }
      });

      // Session completed
      if (session.status === 'COMPLETED') {
        activities.push({
          id: `session-completed-${session.id}`,
          type: 'session_completed',
          title: 'Session Completed',
          description: `Completed ${session.title} with ${session.counselor.firstName} ${session.counselor.lastName}`,
          timestamp: session.updatedAt,
          metadata: {
            sessionId: session.id,
            counselorName: `${session.counselor.firstName} ${session.counselor.lastName}`,
            sessionTitle: session.title,
            notes: session.notes
          }
        });
      }
    });

    // Profile updates (we can track this by checking updatedAt vs createdAt)
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: studentId }
    });

    if (profile && profile.updatedAt > profile.createdAt) {
      activities.push({
        id: `profile-updated-${profile.id}`,
        type: 'profile_update',
        title: 'Profile Updated',
        description: 'Updated academic information and profile details',
        timestamp: profile.updatedAt,
        metadata: {}
      });
    }

    // Document uploads (if document system is implemented)
    try {
      const documents = await prisma.studentDocumentInstance.findMany({
        where: { studentId },
        orderBy: { uploadedAt: 'desc' },
        take: parseInt(limit),
        include: {
          template: {
            select: {
              name: true
            }
          }
        }
      });

      documents.forEach(doc => {
        activities.push({
          id: `document-uploaded-${doc.id}`,
          type: 'document_uploaded',
          title: 'Document Uploaded',
          description: `Uploaded ${doc.fileName || doc.template?.name || 'document'}`,
          timestamp: doc.uploadedAt,
          metadata: {
            documentId: doc.id,
            documentName: doc.fileName || doc.template?.name,
            status: doc.status
          }
        });
      });
    } catch (error) {
      console.log('No document instances found or table not available');
    }

    // Sort all activities by timestamp (most recent first)
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Apply filtering if type specified
    let filteredActivities = activities;
    if (type && type !== 'all') {
      if (type === 'applications') {
        filteredActivities = activities.filter(a => 
          ['application_created', 'application_submitted', 'application_updated', 'document_uploaded'].includes(a.type)
        );
      } else if (type === 'sessions') {
        filteredActivities = activities.filter(a => 
          ['session_scheduled', 'session_completed'].includes(a.type)
        );
      } else if (type === 'profile') {
        filteredActivities = activities.filter(a => a.type === 'profile_update');
      }
    }

    // Pagination
    const total = filteredActivities.length;
    const paginatedActivities = filteredActivities.slice(skip, skip + parseInt(limit));

    res.json({
      activities: paginatedActivities,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Activities error:', error);
    res.status(500).json({
      error: 'Failed to get activities',
      details: error.message
    });
  }
});

module.exports = router;
