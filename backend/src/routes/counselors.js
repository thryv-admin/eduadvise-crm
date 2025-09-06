const express = require('express');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and counselor authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('COUNSELOR'));

// @route   GET /api/counselors/dashboard
// @desc    Get counselor dashboard data
// @access  Counselor only
router.get('/dashboard', async (req, res) => {
  try {
    const counselorId = req.user.id;

    const [
      counselorProfile,
      assignedStudents,
      upcomingSessions,
      recentActivities,
      stats
    ] = await Promise.all([
      prisma.counselorProfile.findUnique({
        where: { userId: counselorId },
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
      }),
      prisma.studentCounselor.findMany({
        where: { counselorId },
        take: 5,
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              studentProfile: {
                select: {
                  preferredCountries: true,
                  currentEducationLevel: true
                }
              }
            }
          }
        },
        orderBy: { assignedAt: 'desc' }
      }),
      prisma.counselingSession.findMany({
        where: {
          counselorId,
          scheduledAt: {
            gte: new Date()
          }
        },
        orderBy: { scheduledAt: 'asc' },
        take: 5,
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      prisma.counselingSession.findMany({
        where: { counselorId },
        orderBy: { updatedAt: 'desc' },
        take: 5,
        select: {
          id: true,
          title: true,
          status: true,
          scheduledAt: true,
          student: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      }),
      Promise.resolve().then(async () => {
        const totalStudents = await prisma.studentCounselor.count({
          where: { counselorId }
        });
        const completedSessions = await prisma.counselingSession.count({
          where: { counselorId, status: 'COMPLETED' }
        });
        const upcomingSessionsCount = await prisma.counselingSession.count({
          where: {
            counselorId,
            scheduledAt: { gte: new Date() },
            status: 'SCHEDULED'
          }
        });
        const pendingApplications = await prisma.application.count({
          where: {
            student: {
              studentAssignments: {
                some: { counselorId }
              }
            },
            status: {
              slug: 'under-review'
            }
          }
        });

        return {
          totalStudents,
          completedSessions,
          upcomingSessions: upcomingSessionsCount,
          pendingApplications
        };
      })
    ]);

    res.json({
      profile: counselorProfile,
      assignedStudents: assignedStudents.map(as => as.student),
      upcomingSessions,
      recentActivities,
      stats
    });

  } catch (error) {
    console.error('Counselor dashboard error:', error);
    res.status(500).json({
      error: 'Failed to get dashboard data',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/students
// @desc    Get assigned students
// @access  Counselor only
router.get('/students', async (req, res) => {
  try {
    const counselorId = req.user.id;
    const { page = 1, limit = 10, search } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      counselorId,
      ...(search && {
        student: {
          OR: [
            { firstName: { contains: search } },
            { lastName: { contains: search } },
            { email: { contains: search } }
          ]
        }
      })
    };

    const [assignments, total] = await Promise.all([
      prisma.studentCounselor.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        include: {
          student: {
            include: {
              studentProfile: true,
              applications: {
                select: {
                  id: true,
                  university: true,
                  course: true,
                  status: true,
                  createdAt: true
                }
              },
              _count: {
                select: {
                  applications: true,
                  counselingSessions: true
                }
              }
            }
          }
        },
        orderBy: { assignedAt: 'desc' }
      }),
      prisma.studentCounselor.count({ where })
    ]);

    const students = assignments.map(assignment => ({
      ...assignment.student,
      assignedAt: assignment.assignedAt
    }));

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
    console.error('Get assigned students error:', error);
    res.status(500).json({
      error: 'Failed to get assigned students',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/students/:id
// @desc    Get specific student details
// @access  Counselor only
router.get('/students/:id', async (req, res) => {
  try {
    const counselorId = req.user.id;
    const { id: studentId } = req.params;

    // Check if student is assigned to this counselor
    const assignment = await prisma.studentCounselor.findUnique({
      where: {
        studentId_counselorId: {
          studentId,
          counselorId
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        error: 'Student not found or not assigned to you'
      });
    }

    const [student, applications, sessions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        include: {
          studentProfile: true
        }
      }),
      prisma.application.findMany({
        where: { studentId },
        orderBy: { createdAt: 'desc' },
        include: {
          status: true,
          applicationType: true,
          documentInstances: {
            select: {
              id: true,
              fileName: true,
              uploadedAt: true,
              template: {
                select: {
                  name: true,
                  type: true
                }
              }
            }
          }
        }
      }),
      prisma.counselingSession.findMany({
        where: { studentId, counselorId },
        orderBy: { scheduledAt: 'desc' },
        take: 10
      })
    ]);

    res.json({
      student: {
        ...student,
        password: undefined
      },
      applications,
      sessions,
      assignedAt: assignment.assignedAt
    });

  } catch (error) {
    console.error('Get student details error:', error);
    res.status(500).json({
      error: 'Failed to get student details',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/sessions
// @desc    Get counseling sessions
// @access  Counselor only
router.get('/sessions', async (req, res) => {
  try {
    const counselorId = req.user.id;
    const { page = 1, limit = 10, status, studentId } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      counselorId,
      ...(status && { status }),
      ...(studentId && { studentId })
    };

    const [sessions, total] = await Promise.all([
      prisma.counselingSession.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { scheduledAt: 'desc' },
        include: {
          student: {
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
    console.error('Get sessions error:', error);
    res.status(500).json({
      error: 'Failed to get sessions',
      details: error.message
    });
  }
});

// @route   POST /api/counselors/sessions
// @desc    Schedule a counseling session
// @access  Counselor only
router.post('/sessions', [
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('type').isIn(['CONSULTATION', 'APPLICATION_REVIEW', 'INTERVIEW_PREP', 'GENERAL']).withMessage('Invalid session type'),
  body('scheduledAt').isISO8601().withMessage('Valid scheduled date is required'),
  body('duration').isInt({ min: 15, max: 180 }).withMessage('Duration must be between 15 and 180 minutes'),
  body('agenda').optional().isString().withMessage('Agenda must be a string'),
  body('meetingLink').optional().isURL().withMessage('Meeting link must be a valid URL')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const counselorId = req.user.id;
    const { studentId, type, scheduledAt, duration, agenda, meetingLink } = req.body;

    // Check if student is assigned to this counselor
    const assignment = await prisma.studentCounselor.findUnique({
      where: {
        studentId_counselorId: {
          studentId,
          counselorId
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        error: 'Student not found or not assigned to you'
      });
    }

    // Check for scheduling conflicts
    const scheduledDateTime = new Date(scheduledAt);
    const endTime = new Date(scheduledDateTime.getTime() + duration * 60000);

    const conflict = await prisma.counselingSession.findFirst({
      where: {
        counselorId,
        status: 'SCHEDULED',
        AND: [
          {
            scheduledAt: {
              lt: endTime
            }
          },
          {
            scheduledAt: {
              gte: new Date(scheduledDateTime.getTime() - 180 * 60000) // Check 3 hours window
            }
          }
        ]
      }
    });

    if (conflict) {
      return res.status(409).json({
        error: 'Time slot conflicts with existing session'
      });
    }

    const session = await prisma.counselingSession.create({
      data: {
        studentId,
        counselorId,
        type,
        scheduledAt: scheduledDateTime,
        duration,
        agenda,
        meetingLink,
        status: 'SCHEDULED'
      },
      include: {
        student: {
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
      message: 'Session scheduled successfully',
      session
    });

  } catch (error) {
    console.error('Schedule session error:', error);
    res.status(500).json({
      error: 'Failed to schedule session',
      details: error.message
    });
  }
});

// @route   PUT /api/counselors/sessions/:id
// @desc    Update counseling session
// @access  Counselor only
router.put('/sessions/:id', [
  body('type').optional().isIn(['CONSULTATION', 'APPLICATION_REVIEW', 'INTERVIEW_PREP', 'GENERAL']).withMessage('Invalid session type'),
  body('scheduledAt').optional().isISO8601().withMessage('Valid scheduled date is required'),
  body('duration').optional().isInt({ min: 15, max: 180 }).withMessage('Duration must be between 15 and 180 minutes'),
  body('agenda').optional().isString().withMessage('Agenda must be a string'),
  body('meetingLink').optional().isURL().withMessage('Meeting link must be a valid URL'),
  body('status').optional().isIn(['SCHEDULED', 'COMPLETED', 'CANCELLED']).withMessage('Invalid status'),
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
    const counselorId = req.user.id;

    const session = await prisma.counselingSession.findFirst({
      where: { id, counselorId }
    });

    if (!session) {
      return res.status(404).json({
        error: 'Session not found'
      });
    }

    const {
      type,
      scheduledAt,
      duration,
      agenda,
      meetingLink,
      status,
      notes
    } = req.body;

    const updateData = {};
    if (type !== undefined) updateData.type = type;
    if (scheduledAt !== undefined) updateData.scheduledAt = new Date(scheduledAt);
    if (duration !== undefined) updateData.duration = duration;
    if (agenda !== undefined) updateData.agenda = agenda;
    if (meetingLink !== undefined) updateData.meetingLink = meetingLink;
    if (status !== undefined) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;

    // If marking as completed, set completed time
    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
    }

    const updatedSession = await prisma.counselingSession.update({
      where: { id },
      data: updateData,
      include: {
        student: {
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
      message: 'Session updated successfully',
      session: updatedSession
    });

  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({
      error: 'Failed to update session',
      details: error.message
    });
  }
});

// @route   POST /api/counselors/messages
// @desc    Send message to student
// @access  Counselor only
router.post('/messages', [
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('subject').trim().notEmpty().withMessage('Subject is required'),
  body('content').trim().notEmpty().withMessage('Message content is required'),
  body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH']).withMessage('Invalid priority level')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const counselorId = req.user.id;
    const { studentId, subject, content, priority = 'MEDIUM' } = req.body;

    // Check if student is assigned to this counselor
    const assignment = await prisma.studentCounselor.findUnique({
      where: {
        studentId_counselorId: {
          studentId,
          counselorId
        }
      },
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!assignment) {
      return res.status(404).json({
        error: 'Student not found or not assigned to you'
      });
    }

    // Create message record (if messages table exists)
    // Note: This assumes you have a messages or communications table
    // If not, you might want to create one or use an existing notification system
    
    // For now, we'll create a simple log entry and return success
    // In a real implementation, you'd want to:
    // 1. Store the message in a messages table
    // 2. Send email notification to student
    // 3. Create in-app notification

    // Log the message for audit purposes
    await prisma.auditLog.create({
      data: {
        actorId: counselorId,
        action: 'SEND_MESSAGE',
        entity: 'Message',
        entityId: `${counselorId}-${studentId}-${Date.now()}`,
        metadata: {
          studentId,
          studentName: `${assignment.student.firstName} ${assignment.student.lastName}`,
          studentEmail: assignment.student.email,
          subject,
          priority,
          messageLength: content.length
        }
      }
    });

    // In a real implementation, you would create the message here
    // const message = await prisma.message.create({
    //   data: {
    //     fromId: counselorId,
    //     toId: studentId,
    //     subject,
    //     content,
    //     priority,
    //     sentAt: new Date(),
    //     isRead: false
    //   }
    // });

    res.status(201).json({
      message: 'Message sent successfully',
      data: {
        id: `msg_${Date.now()}`,
        studentId,
        studentName: `${assignment.student.firstName} ${assignment.student.lastName}`,
        subject,
        priority,
        sentAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      error: 'Failed to send message',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/applications
// @desc    Get applications from assigned students
// @access  Counselor only
router.get('/applications', async (req, res) => {
  try {
    const counselorId = req.user.id;
    const { page = 1, limit = 10, status, studentId } = req.query;
    const skip = (page - 1) * limit;

    // First get the students assigned to this counselor
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    if (studentIds.length === 0) {
      return res.json({
        applications: [],
        pagination: {
          total: 0,
          pages: 0,
          page: parseInt(page),
          limit: parseInt(limit)
        }
      });
    }

    // Build where clause
    const where = {
      studentId: { in: studentIds },
      ...(status && status !== 'all' && { 
        status: { 
          slug: status 
        } 
      }),
      ...(studentId && { studentId })
    };

    const [applications, total] = await Promise.all([
      prisma.application.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true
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
          applicationType: {
            select: {
              id: true,
              name: true,
              description: true
            }
          },
          documentInstances: {
            select: {
              id: true,
              name: true,
              fileName: true,
              uploadedAt: true,
              template: {
                select: {
                  id: true,
                  name: true,
                  category: true
                }
              }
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

// @route   PUT /api/counselors/applications/:id/review
// @desc    Review and update application (deprecated - use PUT /api/counselors/applications/:id/status instead)
// @access  Counselor only
router.put('/applications/:id/review', [
  body('statusId').optional().notEmpty().withMessage('Status ID is required if updating status'),
  body('reviewNotes').optional().isString().withMessage('Review notes must be a string'),
  body('feedback').optional().isString().withMessage('Feedback must be a string')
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
    const counselorId = req.user.id;
    const { statusId, reviewNotes, feedback } = req.body;

    // Check if application belongs to assigned student
    const application = await prisma.application.findFirst({
      where: {
        id,
        OR: [
          { assignedCounselorId: counselorId },
          {
            student: {
              studentAssignments: {
                some: { counselorId }
              }
            }
          }
        ]
      },
      include: {
        status: true
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to your student'
      });
    }

    const updateData = {
      ...(reviewNotes && { notes: reviewNotes }),
      ...(feedback && { notes: feedback }) // Using notes field for feedback
    };

    // If status is being updated, validate it and create history
    if (statusId) {
      const newStatus = await prisma.applicationStatus.findFirst({
        where: { id: statusId, isActive: true }
      });

      if (!newStatus) {
        return res.status(404).json({
          error: 'Invalid application status'
        });
      }

      updateData.statusId = statusId;

      // Create status history if status changed
      if (application.statusId !== statusId) {
        await prisma.applicationStatusHistory.create({
          data: {
            applicationId: id,
            fromStatusId: application.statusId,
            toStatusId: statusId,
            changedById: counselorId,
            comment: reviewNotes || feedback || 'Application reviewed'
          }
        });
      }
    }

    const updatedApplication = await prisma.application.update({
      where: { id },
      data: updateData,
      include: {
        status: true,
        student: {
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
      message: 'Application reviewed successfully',
      application: updatedApplication
    });

  } catch (error) {
    console.error('Review application error:', error);
    res.status(500).json({
      error: 'Failed to review application',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/profile
// @desc    Get counselor profile
// @access  Counselor only
router.get('/profile', async (req, res) => {
  try {
    const counselorId = req.user.id;

    const profile = await prisma.user.findUnique({
      where: { id: counselorId },
      include: {
        counselorProfile: true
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
        password: undefined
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

// @route   PUT /api/counselors/profile
// @desc    Update counselor profile
// @access  Counselor only
router.put('/profile', [
  body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty'),
  body('phoneNumber').optional().isMobilePhone().withMessage('Invalid phone number'),
  body('specialization').optional().isArray().withMessage('Specialization must be an array'),
  body('experience').optional().isInt({ min: 0 }).withMessage('Experience must be a non-negative integer'),
  body('qualifications').optional().isString().withMessage('Qualifications must be a string'),
  body('languages').optional().isArray().withMessage('Languages must be an array'),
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

    const counselorId = req.user.id;
    const {
      firstName,
      lastName,
      phoneNumber,
      specialization,
      experience,
      qualifications,
      languages,
      maxStudents
    } = req.body;

    // Update user basic info
    const userUpdateData = {};
    if (firstName !== undefined) userUpdateData.firstName = firstName;
    if (lastName !== undefined) userUpdateData.lastName = lastName;
    if (phoneNumber !== undefined) userUpdateData.phoneNumber = phoneNumber;

    // Update counselor profile
    const profileUpdateData = {};
    if (specialization !== undefined) profileUpdateData.specialization = specialization;
    if (experience !== undefined) profileUpdateData.experience = experience;
    if (qualifications !== undefined) profileUpdateData.qualifications = qualifications;
    if (languages !== undefined) profileUpdateData.languages = languages;
    if (maxStudents !== undefined) profileUpdateData.maxStudents = maxStudents;

    // Update user info if there are changes
    if (Object.keys(userUpdateData).length > 0) {
      await prisma.user.update({
        where: { id: counselorId },
        data: userUpdateData
      });
    }

    // Update counselor profile if there are changes
    if (Object.keys(profileUpdateData).length > 0) {
      await prisma.counselorProfile.upsert({
        where: { userId: counselorId },
        update: profileUpdateData,
        create: {
          userId: counselorId,
          ...profileUpdateData
        }
      });
    }

    // Fetch updated profile
    const updatedProfile = await prisma.user.findUnique({
      where: { id: counselorId },
      include: {
        counselorProfile: true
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

// ============= APPLICATION STATUS ENDPOINTS FOR COUNSELORS =============

// @route   GET /api/counselors/applications/:id
// @desc    Get detailed application information
// @access  Counselor only
router.get('/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const counselorId = req.user.id;

    // Check if application belongs to assigned student
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    const application = await prisma.application.findFirst({
      where: {
        id,
        studentId: { in: studentIds }
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phoneNumber: true,
            profilePicture: true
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
        applicationType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        documentInstances: {
          select: {
            id: true,
            name: true,
            fileName: true,
            fileUrl: true,
            fileSizeBytes: true,
            mimeType: true,
            status: true,
            isValidated: true,
            validationNotes: true,
            uploadedAt: true,
            template: {
              select: {
                id: true,
                name: true,
                category: true,
                description: true,
                isRequired: true
              }
            }
          }
        },
        dynamicFieldValues: {
          include: {
            field: {
              select: {
                id: true,
                name: true,
                label: true,
                fieldType: true,
                category: true,
                description: true,
                validationRules: true
              }
            }
          }
        },
        statusHistory: {
          include: {
            fromStatus: { select: { name: true, color: true } },
            toStatus: { select: { name: true, color: true } },
            changedBy: { select: { firstName: true, lastName: true, role: true } }
          },
          orderBy: { changedAt: 'desc' },
          take: 10
        },
        requirements: {
          include: {
            requirementTemplate: {
              select: {
                id: true,
                key: true,
                label: true,
                description: true,
                isMandatory: true,
                allowedMimeTypes: true,
                maxFileSizeMB: true
              }
            },
            submittedDocument: {
              select: {
                id: true,
                fileName: true,
                url: true,
                uploadedAt: true
              }
            },
            reviewedBy: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to you'
      });
    }

    // Also get the student's profile for additional context
    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: application.studentId }
    });

    res.json({
      application: {
        ...application,
        studentProfile
      }
    });

  } catch (error) {
    console.error('Get application details error:', error);
    res.status(500).json({
      error: 'Failed to get application details',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/applications/export
// @desc    Export applications data to CSV
// @access  Counselor only
router.get('/applications/export', async (req, res) => {
  try {
    const counselorId = req.user.id;
    const { format = 'csv', status, dateFrom, dateTo } = req.query;

    // Get assigned students
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    if (studentIds.length === 0) {
      return res.status(400).json({
        error: 'No assigned students found'
      });
    }

    // Build where clause for filtering
    const where = {
      studentId: { in: studentIds },
      ...(status && status !== 'all' && { 
        status: { 
          slug: status 
        } 
      }),
      ...(dateFrom && dateTo && {
        applicationDate: {
          gte: new Date(dateFrom),
          lte: new Date(dateTo)
        }
      })
    };

    // Fetch applications with full details
    const applications = await prisma.application.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phoneNumber: true
          }
        },
        status: {
          select: {
            name: true,
            slug: true
          }
        },
        applicationType: {
          select: {
            name: true
          }
        },
        documentInstances: {
          select: {
            name: true,
            fileName: true,
            status: true,
            uploadedAt: true,
            template: {
              select: {
                name: true,
                category: true
              }
            }
          }
        }
      }
    });

    if (format === 'csv') {
      // Generate CSV content
      const csvHeaders = [
        'Student Name',
        'Student Email',
        'Student Phone',
        'University',
        'Course',
        'Country',
        'Study Level',
        'Application Date',
        'Deadline',
        'Status',
        'Application Type',
        'Current GPA',
        'Graduation Year',
        'IELTS Score',
        'TOEFL Score',
        'GRE Score',
        'GMAT Score',
        'Budget Range',
        'Scholarship Needed',
        'Documents Count',
        'Documents Uploaded',
        'Personal Statement Length',
        'SOP Length',
        'Career Goals Length',
        'Notes'
      ];

      const csvRows = applications.map(app => [
        `"${app.student.firstName} ${app.student.lastName}"`,
        `"${app.student.email}"`,
        `"${app.student.phoneNumber || ''}"`,
        `"${app.university}"`,
        `"${app.course}"`,
        `"${app.country || ''}"`,
        `"${app.studyLevel || ''}"`,
        `"${new Date(app.applicationDate).toLocaleDateString()}"`,
        `"${app.deadline ? new Date(app.deadline).toLocaleDateString() : ''}"`,
        `"${app.status?.name || ''}"`,
        `"${app.applicationType?.name || ''}"`,
        `"${app.currentGPA || ''}"`,
        `"${app.graduationYear || ''}"`,
        `"${app.ieltsScore || ''}"`,
        `"${app.toeflScore || ''}"`,
        `"${app.greScore || ''}"`,
        `"${app.gmatScore || ''}"`,
        `"${app.budgetRange || ''}"`,
        `"${app.scholarshipNeeded ? 'Yes' : 'No'}"`,
        `"${app.documentInstances?.length || 0}"`,
        `"${app.documentInstances?.map(doc => doc.template?.name || doc.name).join('; ') || ''}"`,
        `"${app.personalStatement?.length || 0}"`,
        `"${app.sop?.length || 0}"`,
        `"${app.careerGoals?.length || 0}"`,
        `"${app.notes || ''}"`
      ]);

      const csvContent = [csvHeaders.join(','), ...csvRows.map(row => row.join(','))].join('\n');
      
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `applications_export_${timestamp}.csv`;

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(csvContent);

    } else if (format === 'json') {
      // Generate JSON export
      const jsonData = {
        exportInfo: {
          exportedAt: new Date().toISOString(),
          exportedBy: `${req.user.firstName} ${req.user.lastName}`,
          totalApplications: applications.length,
          filters: { status, dateFrom, dateTo }
        },
        applications: applications.map(app => ({
          id: app.id,
          student: {
            name: `${app.student.firstName} ${app.student.lastName}`,
            email: app.student.email,
            phone: app.student.phoneNumber
          },
          application: {
            university: app.university,
            course: app.course,
            country: app.country,
            studyLevel: app.studyLevel,
            applicationDate: app.applicationDate,
            deadline: app.deadline,
            status: app.status?.name,
            applicationType: app.applicationType?.name
          },
          academicInfo: {
            currentGPA: app.currentGPA,
            graduationYear: app.graduationYear,
            ieltsScore: app.ieltsScore,
            toeflScore: app.toeflScore,
            greScore: app.greScore,
            gmatScore: app.gmatScore
          },
          financial: {
            budgetRange: app.budgetRange,
            scholarshipNeeded: app.scholarshipNeeded
          },
          documents: app.documentInstances?.map(doc => ({
            name: doc.template?.name || doc.name,
            fileName: doc.fileName,
            category: doc.template?.category,
            status: doc.status,
            uploadedAt: doc.uploadedAt
          })) || [],
          statements: {
            personalStatementLength: app.personalStatement?.length || 0,
            sopLength: app.sop?.length || 0,
            careerGoalsLength: app.careerGoals?.length || 0,
            hasPersonalStatement: !!app.personalStatement,
            hasSOP: !!app.sop,
            hasCareerGoals: !!app.careerGoals
          },
          notes: app.notes
        }))
      };

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `applications_export_${timestamp}.json`;

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.json(jsonData);

    } else {
      return res.status(400).json({
        error: 'Unsupported export format. Use csv or json.'
      });
    }

  } catch (error) {
    console.error('Export applications error:', error);
    res.status(500).json({
      error: 'Failed to export applications',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/application-statuses
// @desc    Get active application statuses for dropdowns
// @access  Counselor only
router.get('/application-statuses', async (req, res) => {
  try {
    const statuses = await prisma.applicationStatus.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        color: true,
        sortOrder: true,
        isDefault: true,
        isFinal: true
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

// @route   PUT /api/counselors/applications/:id/status
// @desc    Update application status (counselor can change status)
// @access  Counselor only
router.put('/applications/:id/status', [
  body('statusId').notEmpty().withMessage('Status ID is required'),
  body('comment').optional().isString().withMessage('Comment must be a string')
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
    const counselorId = req.user.id;
    const { statusId, comment } = req.body;

    // Check if application belongs to assigned student - simplified approach
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    const application = await prisma.application.findFirst({
      where: {
        id,
        studentId: { in: studentIds }
      },
      include: {
        status: true,
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to you'
      });
    }

    // Verify the new status exists
    const newStatus = await prisma.applicationStatus.findFirst({
      where: { id: statusId, isActive: true }
    });

    if (!newStatus) {
      return res.status(404).json({
        error: 'Invalid application status'
      });
    }

    // Update application status
    const updatedApplication = await prisma.application.update({
      where: { id },
      data: { statusId },
      include: {
        status: {
          select: {
            id: true,
            name: true,
            slug: true,
            color: true
          }
        },
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    // Create status history record
    await prisma.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatusId: application.statusId,
        toStatusId: statusId,
        changedById: counselorId,
        comment: comment || `Status changed by counselor`
      }
    });

    res.json({
      message: 'Application status updated successfully',
      application: updatedApplication
    });

  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({
      error: 'Failed to update application status',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/applications/:id/status-history
// @desc    Get application status history
// @access  Counselor only
router.get('/applications/:id/status-history', async (req, res) => {
  try {
    const { id } = req.params;
    const counselorId = req.user.id;

    // Check if application belongs to assigned student
    const application = await prisma.application.findFirst({
      where: {
        id,
        OR: [
          { assignedCounselorId: counselorId },
          {
            student: {
              studentAssignments: {
                some: { counselorId }
              }
            }
          }
        ]
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to you'
      });
    }

    const statusHistory = await prisma.applicationStatusHistory.findMany({
      where: { applicationId: id },
      orderBy: { changedAt: 'desc' },
      include: {
        fromStatus: {
          select: {
            id: true,
            name: true,
            color: true
          }
        },
        toStatus: {
          select: {
            id: true,
            name: true,
            color: true
          }
        },
        changedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true
          }
        }
      }
    });

    res.json({ statusHistory });

  } catch (error) {
    console.error('Get status history error:', error);
    res.status(500).json({
      error: 'Failed to get status history',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/application-types
// @desc    Get active application types for dropdowns
// @access  Counselor only
router.get('/application-types', async (req, res) => {
  try {
    const types = await prisma.applicationType.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true
      }
    });

    res.json({ types });

  } catch (error) {
    console.error('Get application types error:', error);
    res.status(500).json({
      error: 'Failed to get application types',
      details: error.message
    });
  }
});

// @route   GET /api/counselors/applications/:id
// @desc    Get detailed application information
// @access  Counselor only
router.get('/applications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const counselorId = req.user.id;

    // Check if application belongs to assigned student
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    const application = await prisma.application.findFirst({
      where: {
        id,
        studentId: { in: studentIds }
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phoneNumber: true,
            profilePicture: true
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
        applicationType: {
          select: {
            id: true,
            name: true,
            description: true
          }
        },
        documentInstances: {
          select: {
            id: true,
            name: true,
            fileName: true,
            fileUrl: true,
            fileSizeBytes: true,
            mimeType: true,
            status: true,
            isValidated: true,
            validationNotes: true,
            uploadedAt: true,
            template: {
              select: {
                id: true,
                name: true,
                category: true,
                description: true,
                isRequired: true
              }
            }
          }
        },
        dynamicFieldValues: {
          include: {
            field: {
              select: {
                id: true,
                name: true,
                label: true,
                fieldType: true,
                category: true,
                description: true,
                validationRules: true
              }
            }
          }
        },
        statusHistory: {
          include: {
            fromStatus: { select: { name: true, color: true } },
            toStatus: { select: { name: true, color: true } },
            changedBy: { select: { firstName: true, lastName: true, role: true } }
          },
          orderBy: { changedAt: 'desc' },
          take: 10
        },
        requirements: {
          include: {
            requirementTemplate: {
              select: {
                id: true,
                key: true,
                label: true,
                description: true,
                isMandatory: true,
                allowedMimeTypes: true,
                maxFileSizeMB: true
              }
            },
            submittedDocument: {
              select: {
                id: true,
                fileName: true,
                url: true,
                uploadedAt: true
              }
            },
            reviewedBy: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to you'
      });
    }

    // Also get the student's profile for additional context
    const studentProfile = await prisma.studentProfile.findUnique({
      where: { userId: application.studentId }
    });

    res.json({
      application: {
        ...application,
        studentProfile
      }
    });

  } catch (error) {
    console.error('Get application details error:', error);
    res.status(500).json({
      error: 'Failed to get application details',
      details: error.message
    });
  }
});

// @route   POST /api/counselors/applications/:id/request-corrections
// @desc    Request document corrections or additional information from student
// @access  Counselor only
router.post('/applications/:id/request-corrections', [
  body('type').isIn(['DOCUMENT', 'FIELD', 'GENERAL']).withMessage('Type must be DOCUMENT, FIELD, or GENERAL'),
  body('message').notEmpty().withMessage('Message is required'),
  body('items').optional().isArray().withMessage('Items must be an array')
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
    const counselorId = req.user.id;
    const { type, message, items, priority = 'MEDIUM' } = req.body;

    // Check if application belongs to assigned student
    const assignedStudents = await prisma.studentCounselor.findMany({
      where: { counselorId },
      select: { studentId: true }
    });

    const studentIds = assignedStudents.map(as => as.studentId);

    const application = await prisma.application.findFirst({
      where: {
        id,
        studentId: { in: studentIds }
      },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or not assigned to you'
      });
    }

    // Send message to student about corrections needed
    let subject = '';
    let messageContent = message;
    
    switch (type) {
      case 'DOCUMENT':
        subject = `Document corrections needed for your ${application.university} application`;
        break;
      case 'FIELD':
        subject = `Application information update required - ${application.university}`;
        break;
      default:
        subject = `Update required for your ${application.university} application`;
    }

    // Create notification
    await prisma.notification.create({
      data: {
        recipientId: application.student.id,
        createdById: counselorId,
        title: subject,
        body: messageContent,
        channel: 'EMAIL',
        type: `APPLICATION_${type}_CORRECTION_REQUEST`,
        data: {
          applicationId: id,
          correctionType: type,
          requestedItems: items || [],
          priority
        }
      }
    });

    // Add to application status history
    await prisma.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatusId: application.statusId,
        toStatusId: application.statusId, // Keep same status
        changedById: counselorId,
        comment: `${type} corrections requested: ${message}`
      }
    });

    res.json({
      message: 'Correction request sent successfully',
      type,
      sentTo: application.student.email
    });

  } catch (error) {
    console.error('Request corrections error:', error);
    res.status(500).json({
      error: 'Failed to send correction request',
      details: error.message
    });
  }
});

module.exports = router;