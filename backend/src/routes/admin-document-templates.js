const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and admin authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

// @route   GET /api/admin/document-templates
// @desc    Get all document templates
// @access  Admin only
router.get('/', [
  query('category').optional().isString().withMessage('Category must be a string'),
  query('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  query('isRequired').optional().isBoolean().withMessage('isRequired must be boolean')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { category, isActive, isRequired, page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      ...(category && { category }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
      ...(isRequired !== undefined && { isRequired: isRequired === 'true' })
    };

    const [templates, total] = await Promise.all([
      prisma.documentTemplate.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: [
          { category: 'asc' },
          { sortOrder: 'asc' },
          { name: 'asc' }
        ],
        include: {
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          _count: {
            select: {
              studentDocuments: true
            }
          }
        }
      }),
      prisma.documentTemplate.count({ where })
    ]);

    res.json({
      success: true,
      templates,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get document templates error:', error);
    res.status(500).json({
      error: 'Failed to get document templates',
      details: error.message
    });
  }
});

// @route   POST /api/admin/document-templates
// @desc    Create new document template
// @access  Admin only
router.post('/', [
  body('name').trim().notEmpty().withMessage('Document name is required'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('description').optional().isString().withMessage('Description must be string'),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('sortOrder').optional().isInt().withMessage('sortOrder must be integer'),
  body('allowedMimeTypes').optional().isArray().withMessage('allowedMimeTypes must be array'),
  body('maxFileSizeMB').optional().isInt({ min: 1, max: 100 }).withMessage('maxFileSizeMB must be between 1-100'),
  body('applicableCourses').optional().isArray().withMessage('applicableCourses must be array'),
  body('applicableCountries').optional().isArray().withMessage('applicableCountries must be array'),
  body('applicableStudyLevels').optional().isArray().withMessage('applicableStudyLevels must be array'),
  body('instructions').optional().isString().withMessage('instructions must be string'),
  body('sampleDocument').optional().isURL().withMessage('sampleDocument must be valid URL')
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
      name,
      category,
      description,
      isRequired = true,
      sortOrder = 0,
      allowedMimeTypes,
      maxFileSizeMB = 10,
      applicableCourses,
      applicableCountries,
      applicableStudyLevels,
      instructions,
      sampleDocument
    } = req.body;

    const template = await prisma.documentTemplate.create({
      data: {
        name,
        category,
        description,
        isRequired,
        sortOrder,
        allowedMimeTypes,
        maxFileSizeMB,
        applicableCourses,
        applicableCountries,
        applicableStudyLevels,
        instructions,
        sampleDocument,
        createdById: req.user.id
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Document template created successfully',
      template
    });

  } catch (error) {
    console.error('Create document template error:', error);
    res.status(500).json({
      error: 'Failed to create document template',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/document-templates/:id
// @desc    Update document template
// @access  Admin only
router.put('/:id', [
  body('name').optional().trim().notEmpty().withMessage('Document name cannot be empty'),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  body('maxFileSizeMB').optional().isInt({ min: 1, max: 100 }).withMessage('maxFileSizeMB must be between 1-100'),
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

    const existingTemplate = await prisma.documentTemplate.findUnique({
      where: { id }
    });

    if (!existingTemplate) {
      return res.status(404).json({
        error: 'Document template not found'
      });
    }

    const updatedTemplate = await prisma.documentTemplate.update({
      where: { id },
      data: req.body,
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Document template updated successfully',
      template: updatedTemplate
    });

  } catch (error) {
    console.error('Update document template error:', error);
    res.status(500).json({
      error: 'Failed to update document template',
      details: error.message
    });
  }
});

// @route   DELETE /api/admin/document-templates/:id
// @desc    Delete document template
// @access  Admin only
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingTemplate = await prisma.documentTemplate.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            studentDocuments: true
          }
        }
      }
    });

    if (!existingTemplate) {
      return res.status(404).json({
        error: 'Document template not found'
      });
    }

    // Soft delete if template has associated documents
    if (existingTemplate._count.studentDocuments > 0) {
      await prisma.documentTemplate.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: `Document template deactivated (used by ${existingTemplate._count.studentDocuments} documents)`,
        action: 'deactivated'
      });
    } else {
      // Hard delete if no associated documents
      await prisma.documentTemplate.delete({
        where: { id }
      });

      res.json({
        success: true,
        message: 'Document template deleted successfully',
        action: 'deleted'
      });
    }

  } catch (error) {
    console.error('Delete document template error:', error);
    res.status(500).json({
      error: 'Failed to delete document template',
      details: error.message
    });
  }
});

// @route   GET /api/admin/document-templates/categories
// @desc    Get all document categories
// @access  Admin only
router.get('/categories', async (req, res) => {
  try {
    const categories = await prisma.documentTemplate.groupBy({
      by: ['category'],
      where: { isActive: true },
      _count: { category: true },
      orderBy: { category: 'asc' }
    });

    res.json({
      success: true,
      categories: categories.map(cat => ({
        name: cat.category,
        templateCount: cat._count.category
      }))
    });

  } catch (error) {
    console.error('Get document categories error:', error);
    res.status(500).json({
      error: 'Failed to get document categories',
      details: error.message
    });
  }
});

// @route   GET /api/admin/document-templates/for-application
// @desc    Get applicable document templates for specific application criteria
// @access  Admin only
router.get('/for-application', [
  query('course').optional().isString().withMessage('Course must be string'),
  query('country').optional().isString().withMessage('Country must be string'),
  query('studyLevel').optional().isString().withMessage('studyLevel must be string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { course, country, studyLevel } = req.query;

    let where = { isActive: true };

    // Filter by applicability
    if (course || country || studyLevel) {
      const orConditions = [];

      // Include templates that don't have specific requirements (applicable to all)
      orConditions.push({
        applicableCourses: null,
        applicableCountries: null,
        applicableStudyLevels: null
      });

      if (course) {
        orConditions.push({ applicableCourses: { array_contains: course } });
      }
      if (country) {
        orConditions.push({ applicableCountries: { array_contains: country } });
      }
      if (studyLevel) {
        orConditions.push({ applicableStudyLevels: { array_contains: studyLevel } });
      }

      where.OR = orConditions;
    }

    const templates = await prisma.documentTemplate.findMany({
      where,
      orderBy: [
        { isRequired: 'desc' },
        { category: 'asc' },
        { sortOrder: 'asc' }
      ]
    });

    res.json({
      success: true,
      templates,
      filter: { course, country, studyLevel },
      totalCount: templates.length,
      requiredCount: templates.filter(t => t.isRequired).length,
      optionalCount: templates.filter(t => !t.isRequired).length
    });

  } catch (error) {
    console.error('Get applicable templates error:', error);
    res.status(500).json({
      error: 'Failed to get applicable templates',
      details: error.message
    });
  }
});

// @route   POST /api/admin/document-templates/seed-default
// @desc    Seed default document templates
// @access  Admin only
router.post('/seed-default', async (req, res) => {
  try {
    const defaultTemplates = [
      {
        name: 'Academic Transcript',
        category: 'academic',
        description: 'Official academic transcript from previous institution',
        isRequired: true,
        sortOrder: 1,
        allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxFileSizeMB: 10,
        instructions: 'Upload official academic transcript. Must be in English or translated.',
        applicableStudyLevels: ['bachelors', 'masters', 'phd']
      },
      {
        name: 'Statement of Purpose',
        category: 'personal',
        description: 'Personal statement explaining motivation and goals',
        isRequired: true,
        sortOrder: 2,
        allowedMimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        maxFileSizeMB: 5,
        instructions: 'Write a compelling statement of purpose (500-1000 words).'
      },
      {
        name: 'Letter of Recommendation',
        category: 'academic',
        description: 'Letter of recommendation from professor or employer',
        isRequired: true,
        sortOrder: 3,
        allowedMimeTypes: ['application/pdf'],
        maxFileSizeMB: 5,
        instructions: 'Provide 2-3 letters of recommendation from academic or professional references.'
      },
      {
        name: 'Resume/CV',
        category: 'personal',
        description: 'Current resume or curriculum vitae',
        isRequired: true,
        sortOrder: 4,
        allowedMimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        maxFileSizeMB: 3,
        instructions: 'Provide updated resume highlighting relevant experience and achievements.'
      },
      {
        name: 'Passport Copy',
        category: 'identification',
        description: 'Copy of valid passport',
        isRequired: true,
        sortOrder: 5,
        allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxFileSizeMB: 5,
        instructions: 'Provide clear copy of passport pages showing photo and validity dates.'
      },
      {
        name: 'Financial Statement',
        category: 'financial',
        description: 'Proof of financial capacity',
        isRequired: false,
        sortOrder: 6,
        allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxFileSizeMB: 10,
        instructions: 'Provide bank statements or financial guarantee letters.'
      },
      {
        name: 'English Proficiency Test',
        category: 'tests',
        description: 'IELTS/TOEFL/PTE test results',
        isRequired: false,
        sortOrder: 7,
        allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        maxFileSizeMB: 5,
        instructions: 'Upload official English test scores if available.',
        applicableCountries: ['USA', 'UK', 'Canada', 'Australia', 'New Zealand']
      },
      {
        name: 'Portfolio',
        category: 'academic',
        description: 'Academic or professional portfolio',
        isRequired: false,
        sortOrder: 8,
        allowedMimeTypes: ['application/pdf', 'application/zip'],
        maxFileSizeMB: 50,
        instructions: 'Upload portfolio for creative or technical programs.',
        applicableCourses: ['Art', 'Design', 'Architecture', 'Computer Science', 'Engineering']
      }
    ];

    let createdCount = 0;
    const createdTemplates = [];

    for (const templateData of defaultTemplates) {
      try {
        // Check if template already exists
        const existing = await prisma.documentTemplate.findFirst({
          where: { name: templateData.name }
        });

        if (!existing) {
          const template = await prisma.documentTemplate.create({
            data: {
              ...templateData,
              createdById: req.user.id
            }
          });
          createdTemplates.push(template);
          createdCount++;
        }
      } catch (error) {
        console.log(`Failed to create template ${templateData.name}:`, error.message);
      }
    }

    res.json({
      success: true,
      message: `Created ${createdCount} default document templates`,
      createdTemplates,
      totalDefault: defaultTemplates.length,
      totalCreated: createdCount
    });

  } catch (error) {
    console.error('Seed default templates error:', error);
    res.status(500).json({
      error: 'Failed to seed default templates',
      details: error.message
    });
  }
});

module.exports = router;
