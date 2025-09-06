const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and admin authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

// @route   GET /api/admin/dashboard-stats
// @desc    Get dashboard statistics
// @access  Admin only
router.get('/dashboard-stats', async (req, res) => {
  try {
    const [
      totalStudents,
      totalCounselors,
      activeApplications,
      recentRegistrations
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'COUNSELOR' } }),
      prisma.application.count({
        where: {
          status: {
            slug: 'under_review'
          }
        }
      }),
      prisma.user.count({
        where: {
          role: 'STUDENT',
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
          }
        }
      })
    ]);

    res.json({
      stats: {
        totalStudents,
        totalCounselors,
        activeApplications,
        recentRegistrations
      }
    });

  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({
      error: 'Failed to get dashboard statistics',
      details: error.message
    });
  }
});

// @route   POST /api/admin/counselors
// @desc    Create a new counselor account
// @access  Admin only
router.post('/counselors', [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('username').optional().trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('specialization').optional().isArray().withMessage('Specialization must be an array'),
  body('experience').optional().isInt({ min: 0 }).withMessage('Experience must be a non-negative integer'),
  body('maxStudents').optional().isInt({ min: 1 }).withMessage('Max students must be at least 1')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      firstName,
      lastName,
      email,
      username,
      phoneNumber,
      password,
      specialization = [],
      experience,
      qualifications,
      languages = [],
      maxStudents = 50
    } = req.body;

    // Check if email already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { username: username || undefined }
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists with this email or username'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create counselor user
    const counselor = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        username,
        phoneNumber,
        password: hashedPassword,
        role: 'COUNSELOR',
        status: 'ACTIVE',
        createdBy: req.user.id
      }
    });

    // Create counselor profile
    await prisma.counselorProfile.create({
      data: {
        userId: counselor.id,
        specialization,
        experience,
        qualifications,
        languages,
        maxStudents
      }
    });

    res.status(201).json({
      message: 'Counselor created successfully',
      counselor: {
        id: counselor.id,
        firstName: counselor.firstName,
        lastName: counselor.lastName,
        email: counselor.email,
        username: counselor.username,
        role: counselor.role,
        createdAt: counselor.createdAt
      }
    });

  } catch (error) {
    console.error('Create counselor error:', error);
    res.status(500).json({
      error: 'Failed to create counselor',
      details: error.message
    });
  }
});

// @route   GET /api/admin/counselors
// @desc    Get all counselors
// @access  Admin only
router.get('/counselors', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      role: 'COUNSELOR',
      ...(search && {
        OR: [
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { email: { contains: search } },
          { username: { contains: search } }
        ]
      }),
      ...(status && { status })
    };

    const [counselors, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          counselorProfile: true,
          counselorAssignments: {
            include: {
              student: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  status: true,
                  applications: {
                    select: {
                      id: true,
                      university: true,
                      course: true,
                      statusId: true,
                      status: {
                        select: {
                          name: true,
                          color: true
                        }
                      },
                      createdAt: true
                    },
                    orderBy: {
                      createdAt: 'desc'
                    },
                    take: 3
                  },
                  _count: {
                    select: {
                      applications: true,
                      counselingSessions: true
                    }
                  }
                }
              }
            }
          },
          _count: {
            select: {
              counselorAssignments: true,
              managedSessions: true
            }
          }
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      counselors,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get counselors error:', error);
    res.status(500).json({
      error: 'Failed to get counselors',
      details: error.message
    });
  }
});

// @route   GET /api/admin/students
// @desc    Get all students
// @access  Admin only
router.get('/students', async (req, res) => {
  try {
    const { page = 1, limit = 10, search, status } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      role: 'STUDENT',
      ...(search && {
        OR: [
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { email: { contains: search } },
          { username: { contains: search } }
        ]
      }),
      ...(status && { status })
    };

    const [students, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          studentProfile: true,
          applications: {
            select: {
              id: true,
              university: true,
              course: true,
              statusId: true,
              status: {
                select: {
                  name: true,
                  color: true
                }
              },
              createdAt: true
            }
          },
          studentAssignments: {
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
          },
          _count: {
            select: {
              applications: true,
              counselingSessions: true
            }
          }
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    res.json({
      students,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      error: 'Failed to get students',
      details: error.message
    });
  }
});

// @route   GET /api/admin/students/export
// @desc    Export students data to Excel
// @access  Admin only
router.get('/students/export', async (req, res) => {
  try {
    const { format = 'excel' } = req.query;

    // Get all students with complete profile data
    const students = await prisma.user.findMany({
      where: {
        role: 'STUDENT'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phoneNumber: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        // Explicitly exclude sensitive fields like password, username
        studentProfile: true,
        studentAssignments: {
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
        },
        applications: {
          select: {
            id: true,
            university: true,
            course: true,
            country: true,
            studyLevel: true,
            statusId: true,
            status: {
              select: {
                name: true,
                color: true
              }
            },
            applicationDate: true,
            deadline: true,
            createdAt: true
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        profileFieldValues: {
          include: {
            field: {
              select: {
                name: true,
                label: true,
                fieldType: true
              }
            }
          }
        },
        _count: {
          select: {
            applications: true,
            counselingSessions: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform data for export
    // Note: Sensitive information like passwords, usernames, and tokens are excluded for security
    const exportData = students.map(student => {
      const profile = student.studentProfile;
      const assignedCounselor = student.studentAssignments?.[0]?.counselor;
      
      // Get dynamic profile field values
      const dynamicFields = {};
      const sensitiveFieldNames = ['password', 'pass', 'secret', 'token', 'key', 'ssn', 'social']; // Fields to exclude
      
      student.profileFieldValues?.forEach(fieldValue => {
        const fieldName = fieldValue.field.label || fieldValue.field.name;
        
        // Skip sensitive fields
        if (sensitiveFieldNames.some(sensitive => fieldName.toLowerCase().includes(sensitive.toLowerCase()))) {
          return;
        }
        
        let value = '';
        
        // Handle different field types
        switch (fieldValue.field.fieldType) {
          case 'TEXT':
          case 'TEXTAREA':
          case 'EMAIL':
          case 'PHONE':
          case 'URL':
            value = fieldValue.textValue || '';
            break;
          case 'NUMBER':
            value = fieldValue.numberValue || '';
            break;
          case 'DATE':
          case 'DATETIME':
            value = fieldValue.dateValue ? new Date(fieldValue.dateValue).toLocaleDateString() : '';
            break;
          case 'BOOLEAN':
            value = fieldValue.booleanValue ? 'Yes' : 'No';
            break;
          case 'JSON_ARRAY':
          case 'JSON_OBJECT':
          case 'MULTI_SELECT':
            value = fieldValue.jsonValue ? JSON.stringify(fieldValue.jsonValue) : '';
            break;
          default:
            value = fieldValue.textValue || '';
        }
        
        dynamicFields[fieldName] = value;
      });

      // Latest application info
      const latestApplication = student.applications?.[0];

      return {
        // Basic Information
        'Student ID': student.id,
        'First Name': student.firstName,
        'Last Name': student.lastName,
        'Email': student.email,
        'Phone Number': student.phoneNumber || '',
        'Status': student.status,
        'Registration Date': new Date(student.createdAt).toLocaleDateString(),
        'Last Login': student.lastLoginAt ? new Date(student.lastLoginAt).toLocaleDateString() : 'Never',

        // Profile Information
        'Date of Birth': profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : '',
        'Gender': profile?.gender || '',
        'Nationality': profile?.nationality || '',
        'Passport Number': profile?.passportNumber || '',
        'Passport Expiry': profile?.passportExpiry ? new Date(profile.passportExpiry).toLocaleDateString() : '',
        
        // Contact Information
        'Alternate Email': profile?.alternateEmail || '',
        'Emergency Contact Name': profile?.emergencyContactName || '',
        'Emergency Contact Phone': profile?.emergencyContactPhone || '',
        'Emergency Contact Relation': profile?.emergencyContactRelation || '',
        
        // Address Information
        'Current Address': profile?.currentAddress ? JSON.stringify(profile.currentAddress) : '',
        'Permanent Address': profile?.permanentAddress ? JSON.stringify(profile.permanentAddress) : '',
        
        // Educational Information
        'Current Education Level': profile?.currentEducationLevel || '',
        'Current Institution': profile?.currentInstitution || '',
        'Current GPA': profile?.currentGPA || '',
        'Graduation Year': profile?.graduationYear || '',
        'Previous Education': profile?.previousEducation ? JSON.stringify(profile.previousEducation) : '',
        
        // Test Scores
        'IELTS Score': profile?.ieltsScore || '',
        'TOEFL Score': profile?.toeflScore || '',
        'GRE Score': profile?.greScore || '',
        'GMAT Score': profile?.gmatScore || '',
        'SAT Score': profile?.satScore || '',
        'ACT Score': profile?.actScore || '',
        'Other Test Scores': profile?.otherTestScores ? JSON.stringify(profile.otherTestScores) : '',
        
        // Study Preferences
        'Desired Course': profile?.desiredCourse || '',
        'Preferred Countries': profile?.preferredCountries ? JSON.stringify(profile.preferredCountries) : '',
        'Preferred Universities': profile?.preferredUniversities ? JSON.stringify(profile.preferredUniversities) : '',
        'Study Level': profile?.studyLevel || '',
        'Budget Range': profile?.budgetRange || '',
        'English Proficiency': profile?.englishProficiency || '',
        
        // Work Experience & Activities
        'Work Experience': profile?.workExperience ? JSON.stringify(profile.workExperience) : '',
        'Internships': profile?.internships ? JSON.stringify(profile.internships) : '',
        'Volunteer Work': profile?.volunteerWork ? JSON.stringify(profile.volunteerWork) : '',
        'Extracurriculars': profile?.extracurriculars ? JSON.stringify(profile.extracurriculars) : '',
        'Achievements': profile?.achievements ? JSON.stringify(profile.achievements) : '',
        'Hobbies': profile?.hobbies || '',
        'Interests': profile?.interests || '',
        
        // Goals & Statements
        'Goals': profile?.goals || '',
        'Personal Statement': profile?.personalStatement || '',
        'Why This Course': profile?.whyThisCourse || '',
        'Career Goals': profile?.careerGoals || '',
        
        // Profile Completion
        'Profile Completion %': profile?.profileCompletionPercentage || 0,
        'Last Updated Section': profile?.lastUpdatedSection || '',
        
        // Counselor Assignment
        'Assigned Counselor': assignedCounselor ? `${assignedCounselor.firstName} ${assignedCounselor.lastName}` : 'Not Assigned',
        'Counselor Email': assignedCounselor?.email || '',
        
        // Application Statistics
        'Total Applications': student._count?.applications || 0,
        'Total Sessions': student._count?.counselingSessions || 0,
        
        // Latest Application Details
        'Latest Application University': latestApplication?.university || '',
        'Latest Application Course': latestApplication?.course || '',
        'Latest Application Country': latestApplication?.country || '',
        'Latest Application Study Level': latestApplication?.studyLevel || '',
        'Latest Application Status': latestApplication?.status?.name || '',
        'Latest Application Date': latestApplication?.applicationDate ? new Date(latestApplication.applicationDate).toLocaleDateString() : '',
        'Latest Application Deadline': latestApplication?.deadline ? new Date(latestApplication.deadline).toLocaleDateString() : '',
        
        // Dynamic Profile Fields
        ...dynamicFields
      };
    });

    // Set response headers for file download
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `students-export-${timestamp}.json`;
    
    if (format === 'excel') {
      // For Excel format, we'll send JSON and let frontend handle Excel conversion
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="students-data-${timestamp}.json"`);
    } else {
      // For JSON format
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }
    
    res.json({
      data: exportData,
      metadata: {
        totalStudents: exportData.length,
        exportDate: new Date().toISOString(),
        exportedBy: req.user.id,
        format: format,
        dataSecurityNote: 'Sensitive information like passwords and usernames have been excluded for security',
        fieldsExported: [
          'Basic Information (Name, Email, Phone, Status)',
          'Profile Data (Personal, Educational, Test Scores)',
          'Study Preferences and Goals', 
          'Applications and Sessions Statistics',
          'Counselor Assignment Information',
          'Dynamic Profile Fields'
        ]
      }
    });

  } catch (error) {
    console.error('Export students error:', error);
    res.status(500).json({
      error: 'Failed to export students',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status
// @access  Admin only
router.put('/users/:id/status', [
  body('status').isIn(['ACTIVE', 'INACTIVE', 'SUSPENDED']).withMessage('Invalid status')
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
    const { status } = req.body;

    const user = await prisma.user.findUnique({
      where: { id }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Prevent admin from deactivating themselves
    if (user.id === req.user.id && status !== 'ACTIVE') {
      return res.status(400).json({
        error: 'Cannot change your own account status'
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { status }
    });

    res.json({
      message: 'User status updated successfully',
      user: {
        id: updatedUser.id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        status: updatedUser.status
      }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      error: 'Failed to update user status',
      details: error.message
    });
  }
});

// @route   POST /api/admin/assign-counselor
// @desc    Assign a counselor to a student
// @access  Admin only
router.post('/assign-counselor', [
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('counselorId').notEmpty().withMessage('Counselor ID is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { studentId, counselorId } = req.body;

    // Verify student and counselor exist
    const [student, counselor] = await Promise.all([
      prisma.user.findFirst({
        where: { id: studentId, role: 'STUDENT' }
      }),
      prisma.user.findFirst({
        where: { id: counselorId, role: 'COUNSELOR' }
      })
    ]);

    if (!student || !counselor) {
      return res.status(404).json({
        error: 'Student or counselor not found'
      });
    }

    // Check if student already has any counselor assignment
    const existingStudentAssignment = await prisma.studentCounselor.findFirst({
      where: {
        studentId
      },
      include: {
        counselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    // If student already has a counselor assigned
    if (existingStudentAssignment) {
      // If trying to assign to the same counselor, return appropriate message
      if (existingStudentAssignment.counselorId === counselorId) {
        return res.status(409).json({
          error: 'This student is already assigned to this counselor'
        });
      }
      
      // If trying to assign to a different counselor, update the existing assignment
      const updatedAssignment = await prisma.studentCounselor.update({
        where: {
          id: existingStudentAssignment.id
        },
        data: {
          counselorId,
          assignedBy: req.user.id,
          updatedAt: new Date()
        },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
            }
          },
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

      return res.status(200).json({
        message: `Student reassigned from ${existingStudentAssignment.counselor.firstName} ${existingStudentAssignment.counselor.lastName} to new counselor successfully`,
        assignment: updatedAssignment,
        type: 'reassignment'
      });
    }

    // Create new assignment if student has no existing assignment
    const assignment = await prisma.studentCounselor.create({
      data: {
        studentId,
        counselorId,
        assignedBy: req.user.id
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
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

    res.status(201).json({
      message: 'Counselor assigned successfully',
      assignment,
      type: 'new_assignment'
    });

  } catch (error) {
    console.error('Assign counselor error:', error);
    res.status(500).json({
      error: 'Failed to assign counselor',
      details: error.message
    });
  }
});

// @route   DELETE /api/admin/unassign-counselor
// @desc    Unassign a counselor from a student
// @access  Admin only
router.delete('/unassign-counselor', [
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('counselorId').optional()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { studentId, counselorId } = req.body;

    // If counselorId is provided, remove specific assignment
    // If not provided, remove all assignments for the student
    const whereCondition = counselorId 
      ? { studentId_counselorId: { studentId, counselorId } }
      : { studentId };

    // Check if assignment exists
    const existingAssignments = await prisma.studentCounselor.findMany({
      where: counselorId ? { studentId, counselorId } : { studentId },
      include: {
        student: {
          select: { id: true, firstName: true, lastName: true }
        },
        counselor: {
          select: { id: true, firstName: true, lastName: true }
        }
      }
    });

    if (existingAssignments.length === 0) {
      return res.status(404).json({
        error: 'No assignment found to remove'
      });
    }

    // Remove assignment(s)
    await prisma.studentCounselor.deleteMany({
      where: counselorId ? { studentId, counselorId } : { studentId }
    });

    res.json({
      message: counselorId 
        ? 'Counselor unassigned successfully' 
        : 'All counselor assignments removed successfully',
      removedAssignments: existingAssignments.length
    });

  } catch (error) {
    console.error('Unassign counselor error:', error);
    res.status(500).json({
      error: 'Failed to unassign counselor',
      details: error.message
    });
  }
});

// ============= APPLICATION STATUS MANAGEMENT =============

// @route   GET /api/admin/application-statuses
// @desc    Get all application statuses (for admin management)
// @access  Admin only
router.get('/application-statuses', async (req, res) => {
  try {
    const statuses = await prisma.applicationStatus.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        _count: {
          select: {
            applications: true
          }
        }
      }
    });

    res.json({ statuses });

  } catch (error) {
    console.error('Get application statuses error:', error);
    res.status(500).json({
      error: 'Failed to get application statuses',
      details: error.message
    });
  }
});

// @route   POST /api/admin/application-statuses
// @desc    Create new application status
// @access  Admin only
router.post('/application-statuses', [
  body('name').trim().notEmpty().withMessage('Status name is required'),
  body('slug').trim().notEmpty().withMessage('Status slug is required'),
  body('color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Color must be a valid hex color'),
  body('sortOrder').optional().isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be boolean'),
  body('isFinal').optional().isBoolean().withMessage('isFinal must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, slug, color, sortOrder, isDefault = false, isFinal = false } = req.body;

    // Check if slug already exists
    const existingStatus = await prisma.applicationStatus.findUnique({
      where: { slug }
    });

    if (existingStatus) {
      return res.status(409).json({
        error: 'Status with this slug already exists'
      });
    }

    // If this is set as default, remove default from others
    if (isDefault) {
      await prisma.applicationStatus.updateMany({
        where: { isDefault: true },
        data: { isDefault: false }
      });
    }

    const status = await prisma.applicationStatus.create({
      data: {
        name,
        slug,
        color,
        sortOrder: sortOrder || 0,
        isDefault,
        isFinal,
        createdById: req.user.id
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    res.status(201).json({
      message: 'Application status created successfully',
      status
    });

  } catch (error) {
    console.error('Create application status error:', error);
    res.status(500).json({
      error: 'Failed to create application status',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/application-statuses/:id
// @desc    Update application status
// @access  Admin only
router.put('/application-statuses/:id', [
  body('name').optional().trim().notEmpty().withMessage('Status name cannot be empty'),
  body('color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Color must be a valid hex color'),
  body('sortOrder').optional().isInt({ min: 0 }).withMessage('Sort order must be a non-negative integer'),
  body('isDefault').optional().isBoolean().withMessage('isDefault must be boolean'),
  body('isFinal').optional().isBoolean().withMessage('isFinal must be boolean'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean')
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
    const { name, color, sortOrder, isDefault, isFinal, isActive } = req.body;

    const existingStatus = await prisma.applicationStatus.findUnique({
      where: { id }
    });

    if (!existingStatus) {
      return res.status(404).json({
        error: 'Application status not found'
      });
    }

    // If this is set as default, remove default from others
    if (isDefault && !existingStatus.isDefault) {
      await prisma.applicationStatus.updateMany({
        where: { 
          isDefault: true,
          id: { not: id }
        },
        data: { isDefault: false }
      });
    }

    const status = await prisma.applicationStatus.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(color && { color }),
        ...(sortOrder !== undefined && { sortOrder }),
        ...(isDefault !== undefined && { isDefault }),
        ...(isFinal !== undefined && { isFinal }),
        ...(isActive !== undefined && { isActive })
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    res.json({
      message: 'Application status updated successfully',
      status
    });

  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({
      error: 'Failed to update application status',
      details: error.message
    });
  }
});

// @route   DELETE /api/admin/application-statuses/:id
// @desc    Delete application status (soft delete by deactivating)
// @access  Admin only
router.delete('/application-statuses/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingStatus = await prisma.applicationStatus.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            applications: true
          }
        }
      }
    });

    if (!existingStatus) {
      return res.status(404).json({
        error: 'Application status not found'
      });
    }

    // Check if status is being used by applications
    if (existingStatus._count.applications > 0) {
      // Soft delete - deactivate instead of deleting
      const status = await prisma.applicationStatus.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({
        message: `Application status deactivated (used by ${existingStatus._count.applications} applications)`,
        status
      });
    } else {
      // Hard delete if not used
      await prisma.applicationStatus.delete({
        where: { id }
      });

      res.json({
        message: 'Application status deleted successfully'
      });
    }

  } catch (error) {
    console.error('Delete application status error:', error);
    res.status(500).json({
      error: 'Failed to delete application status',
      details: error.message
    });
  }
});

// ============================================================================
// APPLICATION MANAGEMENT ENDPOINTS
// ============================================================================

// @route   GET /api/admin/applications
// @desc    Get all applications with filtering, pagination and search
// @access  Admin only
router.get('/applications', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';
    const statusFilter = req.query.status || '';
    const priorityFilter = req.query.priority || '';

    // Build where clause
    const whereClause = {
      ...(search && {
        OR: [
          { university: { contains: search, mode: 'insensitive' } },
          { course: { contains: search, mode: 'insensitive' } },
          { country: { contains: search, mode: 'insensitive' } },
          { student: { firstName: { contains: search, mode: 'insensitive' } } },
          { student: { lastName: { contains: search, mode: 'insensitive' } } },
          { student: { email: { contains: search, mode: 'insensitive' } } }
        ]
      }),
      ...(statusFilter && {
        status: { slug: { equals: statusFilter.toLowerCase() } }
      })
    };

    // Get applications with relations
    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            username: true
          }
        },
        status: {
          select: {
            id: true,
            name: true,
            slug: true,
            color: true
          }
        },
        assignedCounselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        requirements: {
          include: {
            requirementTemplate: true,
            submittedDocument: true
          }
        },
        documentInstances: {
          select: {
            id: true,
            name: true,
            status: true,
            uploadedAt: true
          }
        },
        _count: {
          select: {
            requirements: true,
            documentInstances: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit
    });

    // Get total count for pagination
    const total = await prisma.application.count({ where: whereClause });

    // Format applications for frontend
    const formattedApplications = applications.map(application => ({
      id: application.id,
      studentId: application.studentId,
      student: application.student,
      university: application.university,
      course: application.course,
      country: application.country,
      studyLevel: application.studyLevel,
      status: application.status?.slug?.toUpperCase() || 'DRAFT',
      statusColor: application.status?.color,
      priority: 'MEDIUM', // You might want to add a priority field to the schema
      assignedCounselor: application.assignedCounselor,
      submittedAt: application.applicationDate,
      deadline: application.deadline,
      documents: application.documentInstances,
      documentsCount: application._count.documentInstances,
      requirementsCount: application._count.requirements,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt,
      notes: application.notes
    }));

    res.json({
      applications: formattedApplications,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: skip + limit < total,
        hasPrevPage: page > 1
      }
    });

  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({
      error: 'Failed to fetch applications',
      details: error.message
    });
  }
});

// @route   GET /api/admin/applications/:id
// @desc    Get single application with full details
// @access  Admin only
router.get('/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const application = await prisma.application.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            studentProfile: true
          }
        },
        status: true,
        assignedCounselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        applicationType: true,
        requirements: {
          include: {
            requirementTemplate: true,
            submittedDocument: true,
            reviewedBy: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          }
        },
        documentInstances: {
          include: {
            template: true
          }
        },
        statusHistory: {
          include: {
            fromStatus: true,
            toStatus: true,
            changedBy: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { changedAt: 'desc' }
        },
        dynamicFieldValues: {
          include: {
            field: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    res.json(application);

  } catch (error) {
    console.error('Get application details error:', error);
    res.status(500).json({
      error: 'Failed to fetch application details',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/applications/:id/status
// @desc    Update application status with notes
// @access  Admin only
router.put('/applications/:id/status', [
  body('statusId').notEmpty().withMessage('Status ID is required'),
  body('notes').optional().isString().withMessage('Notes must be a string')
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
    const { statusId, notes, priority } = req.body;

    // Check if application exists
    const application = await prisma.application.findUnique({
      where: { id },
      include: { status: true }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    // Check if status exists
    const newStatus = await prisma.applicationStatus.findUnique({
      where: { id: statusId }
    });

    if (!newStatus) {
      return res.status(404).json({
        error: 'Status not found'
      });
    }

    // Update application in a transaction
    const result = await prisma.$transaction(async (prisma) => {
      // Update application
      const updatedApplication = await prisma.application.update({
        where: { id },
        data: {
          statusId,
          ...(notes && { notes }),
          updatedAt: new Date()
        },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              username: true
            }
          },
          status: true,
          assignedCounselor: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          }
        }
      });

      // Add status history record
      await prisma.applicationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatusId: application.statusId,
          toStatusId: statusId,
          changedById: req.user.id,
          comment: notes || null
        }
      });

      return updatedApplication;
    });

    res.json({
      message: 'Application status updated successfully',
      application: result
    });

  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({
      error: 'Failed to update application status',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/applications/:id/assign-counselor
// @desc    Assign/reassign counselor to application
// @access  Admin only
router.put('/applications/:id/assign-counselor', [
  body('counselorId').notEmpty().withMessage('Counselor ID is required')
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
    const { counselorId } = req.body;

    // Check if application exists
    const application = await prisma.application.findUnique({
      where: { id }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    // Check if counselor exists and is active
    const counselor = await prisma.user.findFirst({
      where: {
        id: counselorId,
        role: 'COUNSELOR',
        status: 'ACTIVE'
      }
    });

    if (!counselor) {
      return res.status(404).json({
        error: 'Counselor not found or inactive'
      });
    }

    // Update application
    const updatedApplication = await prisma.application.update({
      where: { id },
      data: {
        assignedCounselorId: counselorId,
        updatedAt: new Date()
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            username: true
          }
        },
        assignedCounselor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    res.json({
      message: 'Counselor assigned successfully',
      application: updatedApplication
    });

  } catch (error) {
    console.error('Assign counselor error:', error);
    res.status(500).json({
      error: 'Failed to assign counselor',
      details: error.message
    });
  }
});

// @route   DELETE /api/admin/applications/:id
// @desc    Delete application (soft delete)
// @access  Admin only
router.delete('/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const application = await prisma.application.findUnique({
      where: { id }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found'
      });
    }

    // For now, let's use hard delete. In production, you might want soft delete
    await prisma.application.delete({
      where: { id }
    });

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

module.exports = router;
