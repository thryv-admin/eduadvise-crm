const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and student authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('STUDENT'));

// @route   GET /api/dynamic-profiles/profile
// @desc    Get student profile with dynamic fields
// @access  Student only
router.get('/profile', async (req, res) => {
  try {
    const studentId = req.user.id;

    const [basicProfile, dynamicFields] = await Promise.all([
      prisma.user.findUnique({
        where: { id: studentId },
        include: {
          studentProfile: true
        }
      }),
      prisma.profileFieldValue.findMany({
        where: { studentId },
        include: {
          field: {
            select: {
              id: true,
              name: true,
              label: true,
              fieldType: true,
              category: true,
              isRequired: true,
              validationRules: true,
              description: true,
              placeholder: true,
              helpText: true
            }
          }
        },
        orderBy: {
          field: {
            category: 'asc'
          }
        }
      })
    ]);

    if (!basicProfile) {
      return res.status(404).json({
        error: 'Profile not found'
      });
    }

    // Group dynamic fields by category
    const dynamicFieldsByCategory = dynamicFields.reduce((acc, fieldValue) => {
      const category = fieldValue.field.category;
      if (!acc[category]) acc[category] = [];
      
      acc[category].push({
        ...fieldValue.field,
        value: getFieldValue(fieldValue),
        isAutoFilled: fieldValue.isAutoFilled,
        autoFilledFrom: fieldValue.autoFilledFrom,
        autoFilledAt: fieldValue.autoFilledAt,
        updatedAt: fieldValue.updatedAt
      });
      
      return acc;
    }, {});

    res.json({
      success: true,
      profile: {
        basicInfo: {
          ...basicProfile,
          password: undefined
        },
        dynamicFields: dynamicFieldsByCategory,
        totalDynamicFields: dynamicFields.length,
        categories: Object.keys(dynamicFieldsByCategory)
      }
    });

  } catch (error) {
    console.error('Get dynamic profile error:', error);
    res.status(500).json({
      error: 'Failed to get profile',
      details: error.message
    });
  }
});

// @route   PUT /api/dynamic-profiles/profile
// @desc    Update student profile with dynamic fields
// @access  Student only
router.put('/profile', [
  body('basicInfo').optional().isObject().withMessage('Basic info must be object'),
  body('dynamicFields').optional().isObject().withMessage('Dynamic fields must be object'),
  body('fieldsToUpdate').optional().isArray().withMessage('Fields to update must be array')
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
    const { basicInfo, dynamicFields, fieldsToUpdate } = req.body;

    const results = {
      basicInfoUpdated: false,
      dynamicFieldsUpdated: 0,
      errors: []
    };

    // Update basic profile info if provided
    if (basicInfo && Object.keys(basicInfo).length > 0) {
      try {
        // Separate user fields from profile fields
        const userFields = ['firstName', 'lastName', 'phoneNumber'];
        const userData = {};
        const profileData = {};

        Object.entries(basicInfo).forEach(([key, value]) => {
          if (userFields.includes(key)) {
            userData[key] = value;
          } else {
            profileData[key] = value;
          }
        });

        // Update user data
        if (Object.keys(userData).length > 0) {
          await prisma.user.update({
            where: { id: studentId },
            data: userData
          });
        }

        // Update profile data
        if (Object.keys(profileData).length > 0) {
          await prisma.studentProfile.upsert({
            where: { userId: studentId },
            update: profileData,
            create: {
              userId: studentId,
              ...profileData
            }
          });
        }

        results.basicInfoUpdated = true;
      } catch (error) {
        results.errors.push(`Basic info update failed: ${error.message}`);
      }
    }

    // Update dynamic fields if provided
    if (dynamicFields && Object.keys(dynamicFields).length > 0) {
      for (const [fieldName, value] of Object.entries(dynamicFields)) {
        try {
          // Get field template
          const fieldTemplate = await prisma.profileFieldTemplate.findUnique({
            where: { name: fieldName }
          });

          if (!fieldTemplate) {
            results.errors.push(`Field template not found: ${fieldName}`);
            continue;
          }

          // Prepare value storage based on field type
          const valueData = prepareFieldValue(value, fieldTemplate.fieldType);

          // Upsert field value
          await prisma.profileFieldValue.upsert({
            where: {
              studentId_fieldId: {
                studentId,
                fieldId: fieldTemplate.id
              }
            },
            update: {
              ...valueData,
              isAutoFilled: false,
              autoFilledFrom: 'manual',
              autoFilledAt: new Date()
            },
            create: {
              studentId,
              fieldId: fieldTemplate.id,
              ...valueData,
              isAutoFilled: false,
              autoFilledFrom: 'manual',
              autoFilledAt: new Date()
            }
          });

          results.dynamicFieldsUpdated++;
        } catch (error) {
          results.errors.push(`Failed to update field ${fieldName}: ${error.message}`);
        }
      }
    }

    // Get updated profile
    const updatedProfile = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        studentProfile: true,
        profileFieldValues: {
          include: {
            field: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      results,
      profile: {
        basicInfo: {
          ...updatedProfile,
          password: undefined
        },
        dynamicFieldsCount: updatedProfile.profileFieldValues.length
      }
    });

  } catch (error) {
    console.error('Update dynamic profile error:', error);
    res.status(500).json({
      error: 'Failed to update profile',
      details: error.message
    });
  }
});

// @route   GET /api/dynamic-profiles/available-fields
// @desc    Get available profile fields for student
// @access  Student only
router.get('/available-fields', [
  query('category').optional().isString().withMessage('Category must be string')
], async (req, res) => {
  try {
    const studentId = req.user.id;
    const { category } = req.query;

    const where = {
      isActive: true,
      ...(category && { category })
    };

    const [availableFields, currentFieldValues] = await Promise.all([
      prisma.profileFieldTemplate.findMany({
        where,
        orderBy: [
          { category: 'asc' },
          { sortOrder: 'asc' },
          { label: 'asc' }
        ]
      }),
      prisma.profileFieldValue.findMany({
        where: { studentId },
        select: {
          fieldId: true,
          isAutoFilled: true,
          autoFilledFrom: true,
          autoFilledAt: true
        }
      })
    ]);

    // Create a map of current values
    const currentValuesMap = currentFieldValues.reduce((acc, val) => {
      acc[val.fieldId] = {
        hasValue: true,
        isAutoFilled: val.isAutoFilled,
        autoFilledFrom: val.autoFilledFrom,
        autoFilledAt: val.autoFilledAt
      };
      return acc;
    }, {});

    // Combine available fields with current status
    const fieldsWithStatus = availableFields.map(field => ({
      ...field,
      currentStatus: currentValuesMap[field.id] || { hasValue: false, isAutoFilled: false }
    }));

    // Group by category
    const fieldsByCategory = fieldsWithStatus.reduce((acc, field) => {
      if (!acc[field.category]) acc[field.category] = [];
      acc[field.category].push(field);
      return acc;
    }, {});

    res.json({
      success: true,
      fields: fieldsWithStatus,
      fieldsByCategory,
      totalFields: fieldsWithStatus.length,
      categories: Object.keys(fieldsByCategory),
      completedFields: fieldsWithStatus.filter(f => f.currentStatus.hasValue).length,
      autoFilledFields: fieldsWithStatus.filter(f => f.currentStatus.isAutoFilled).length
    });

  } catch (error) {
    console.error('Get available fields error:', error);
    res.status(500).json({
      error: 'Failed to get available fields',
      details: error.message
    });
  }
});

// @route   POST /api/dynamic-profiles/auto-fill-from-application/:applicationId
// @desc    Enhanced auto-fill with bidirectional sync and dynamic field discovery
// @access  Student only
router.post('/auto-fill-from-application/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    const studentId = req.user.id;

    // Get application with dynamic field values
    const [application, applicationFieldValues] = await Promise.all([
      prisma.application.findFirst({
        where: { 
          id: applicationId,
          studentId: studentId
        }
      }),
      prisma.applicationFieldValue.findMany({
        where: { applicationId },
        include: {
          field: true
        }
      })
    ]);

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or access denied'
      });
    }

    const autoFillResults = {
      profileFieldsUpdated: 0,
      newFieldsDiscovered: 0,
      fieldsUpdated: [],
      fieldsDiscovered: [],
      errors: []
    };

    // Auto-fill from static application fields (existing logic)
    const staticFields = await autoFillStaticFields(studentId, application, autoFillResults);

    // Auto-fill from dynamic application fields
    for (const appFieldValue of applicationFieldValues) {
      try {
        const fieldValue = getFieldValue(appFieldValue);
        
        // Check if profile already has this field
        const existingProfileValue = await prisma.profileFieldValue.findUnique({
          where: {
            studentId_fieldId: {
              studentId,
              fieldId: appFieldValue.field.id
            }
          }
        });

        // Only auto-fill if profile field is empty
        if (!existingProfileValue || isFieldValueEmpty(existingProfileValue)) {
          const valueData = prepareFieldValue(fieldValue, appFieldValue.field.fieldType);
          
          await prisma.profileFieldValue.upsert({
            where: {
              studentId_fieldId: {
                studentId,
                fieldId: appFieldValue.field.id
              }
            },
            update: {
              ...valueData,
              isAutoFilled: true,
              autoFilledFrom: applicationId,
              autoFilledAt: new Date()
            },
            create: {
              studentId,
              fieldId: appFieldValue.field.id,
              ...valueData,
              isAutoFilled: true,
              autoFilledFrom: applicationId,
              autoFilledAt: new Date()
            }
          });

          autoFillResults.profileFieldsUpdated++;
          autoFillResults.fieldsUpdated.push(appFieldValue.field.name);
        }
      } catch (error) {
        autoFillResults.errors.push(`Failed to auto-fill field ${appFieldValue.field.name}: ${error.message}`);
      }
    }

    // Discover new fields from application.additionalInfo
    if (application.additionalInfo && typeof application.additionalInfo === 'object') {
      const discoveryResults = await discoverAndCreateFieldsFromData(
        application.additionalInfo, 
        'additional', 
        applicationId,
        req.user.id
      );
      
      autoFillResults.newFieldsDiscovered += discoveryResults.fieldsCreated;
      autoFillResults.fieldsDiscovered.push(...discoveryResults.fieldsDiscovered);
    }

    res.json({
      success: true,
      message: `Auto-fill completed: ${autoFillResults.profileFieldsUpdated} fields updated, ${autoFillResults.newFieldsDiscovered} new fields discovered`,
      results: autoFillResults
    });

  } catch (error) {
    console.error('Enhanced auto-fill error:', error);
    res.status(500).json({
      error: 'Failed to auto-fill profile from application',
      details: error.message
    });
  }
});

// @route   POST /api/dynamic-profiles/auto-fill-application/:applicationId
// @desc    Reverse auto-fill - Fill application from profile
// @access  Student only
router.post('/auto-fill-application/:applicationId', async (req, res) => {
  try {
    const { applicationId } = req.params;
    const studentId = req.user.id;

    // Get application and profile data
    const [application, profileFieldValues] = await Promise.all([
      prisma.application.findFirst({
        where: { 
          id: applicationId,
          studentId: studentId
        }
      }),
      prisma.profileFieldValue.findMany({
        where: { studentId },
        include: {
          field: true
        }
      })
    ]);

    if (!application) {
      return res.status(404).json({
        error: 'Application not found or access denied'
      });
    }

    const fillResults = {
      applicationFieldsUpdated: 0,
      staticFieldsUpdated: 0,
      fieldsUpdated: [],
      errors: []
    };

    // Fill dynamic application fields from profile
    for (const profileFieldValue of profileFieldValues) {
      try {
        if (!isFieldValueEmpty(profileFieldValue)) {
          const fieldValue = getFieldValue(profileFieldValue);
          const valueData = prepareFieldValue(fieldValue, profileFieldValue.field.fieldType);

          await prisma.applicationFieldValue.upsert({
            where: {
              applicationId_fieldId: {
                applicationId,
                fieldId: profileFieldValue.field.id
              }
            },
            update: {
              ...valueData,
              isAutoFilled: true,
              autoFilledFrom: 'profile',
              autoFilledAt: new Date()
            },
            create: {
              applicationId,
              fieldId: profileFieldValue.field.id,
              ...valueData,
              isAutoFilled: true,
              autoFilledFrom: 'profile',
              autoFilledAt: new Date()
            }
          });

          fillResults.applicationFieldsUpdated++;
          fillResults.fieldsUpdated.push(profileFieldValue.field.name);
        }
      } catch (error) {
        fillResults.errors.push(`Failed to fill application field ${profileFieldValue.field.name}: ${error.message}`);
      }
    }

    // Fill static application fields from profile
    const staticFillResults = await fillStaticApplicationFields(applicationId, studentId, fillResults);

    res.json({
      success: true,
      message: `Application auto-fill completed: ${fillResults.applicationFieldsUpdated} dynamic fields, ${fillResults.staticFieldsUpdated} static fields updated`,
      results: fillResults
    });

  } catch (error) {
    console.error('Reverse auto-fill error:', error);
    res.status(500).json({
      error: 'Failed to auto-fill application from profile',
      details: error.message
    });
  }
});

// Helper Functions
function getFieldValue(fieldValueRecord) {
  if (fieldValueRecord.jsonValue !== null) return fieldValueRecord.jsonValue;
  if (fieldValueRecord.textValue !== null) return fieldValueRecord.textValue;
  if (fieldValueRecord.numberValue !== null) return fieldValueRecord.numberValue;
  if (fieldValueRecord.dateValue !== null) return fieldValueRecord.dateValue;
  if (fieldValueRecord.booleanValue !== null) return fieldValueRecord.booleanValue;
  return null;
}

function prepareFieldValue(value, fieldType) {
  const valueData = {
    textValue: null,
    numberValue: null,
    dateValue: null,
    booleanValue: null,
    jsonValue: null
  };

  switch (fieldType) {
    case 'NUMBER':
      valueData.numberValue = parseFloat(value);
      break;
    case 'DATE':
    case 'DATETIME':
      valueData.dateValue = new Date(value);
      break;
    case 'BOOLEAN':
      valueData.booleanValue = Boolean(value);
      break;
    case 'JSON_ARRAY':
    case 'JSON_OBJECT':
      valueData.jsonValue = typeof value === 'object' ? value : JSON.parse(value);
      break;
    default:
      valueData.textValue = String(value);
  }

  return valueData;
}

function isFieldValueEmpty(fieldValueRecord) {
  return !fieldValueRecord || (
    fieldValueRecord.textValue === null &&
    fieldValueRecord.numberValue === null &&
    fieldValueRecord.dateValue === null &&
    fieldValueRecord.booleanValue === null &&
    fieldValueRecord.jsonValue === null
  );
}

async function autoFillStaticFields(studentId, application, results) {
  // Map static application fields to profile fields
  const mappings = [
    { app: 'personalStatement', profile: 'personalStatement' },
    { app: 'whyThisCourse', profile: 'whyThisCourse' },
    { app: 'careerGoals', profile: 'careerGoals' },
    // Add more mappings as needed
  ];

  for (const mapping of mappings) {
    if (application[mapping.app]) {
      try {
        // Check if corresponding profile field template exists
        const fieldTemplate = await prisma.profileFieldTemplate.findUnique({
          where: { name: mapping.profile }
        });

        if (fieldTemplate) {
          const existingValue = await prisma.profileFieldValue.findUnique({
            where: {
              studentId_fieldId: {
                studentId,
                fieldId: fieldTemplate.id
              }
            }
          });

          if (!existingValue || isFieldValueEmpty(existingValue)) {
            await prisma.profileFieldValue.upsert({
              where: {
                studentId_fieldId: {
                  studentId,
                  fieldId: fieldTemplate.id
                }
              },
              update: {
                textValue: application[mapping.app],
                isAutoFilled: true,
                autoFilledFrom: application.id,
                autoFilledAt: new Date()
              },
              create: {
                studentId,
                fieldId: fieldTemplate.id,
                textValue: application[mapping.app],
                isAutoFilled: true,
                autoFilledFrom: application.id,
                autoFilledAt: new Date()
              }
            });

            results.profileFieldsUpdated++;
            results.fieldsUpdated.push(mapping.profile);
          }
        }
      } catch (error) {
        results.errors.push(`Failed to auto-fill ${mapping.profile}: ${error.message}`);
      }
    }
  }
}

async function fillStaticApplicationFields(applicationId, studentId, results) {
  // Get student profile
  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: studentId }
  });

  if (!studentProfile) return;

  // Map profile fields to application fields
  const mappings = [
    { profile: 'personalStatement', app: 'personalStatement' },
    { profile: 'whyThisCourse', app: 'whyThisCourse' },
    { profile: 'careerGoals', app: 'careerGoals' },
    { profile: 'budgetRange', app: 'budgetRange' },
    // Add more mappings as needed
  ];

  const updateData = {};
  let fieldsToUpdate = 0;

  for (const mapping of mappings) {
    if (studentProfile[mapping.profile]) {
      updateData[mapping.app] = studentProfile[mapping.profile];
      fieldsToUpdate++;
      results.fieldsUpdated.push(mapping.app);
    }
  }

  if (fieldsToUpdate > 0) {
    try {
      await prisma.application.update({
        where: { id: applicationId },
        data: updateData
      });
      
      results.staticFieldsUpdated = fieldsToUpdate;
    } catch (error) {
      results.errors.push(`Failed to update static application fields: ${error.message}`);
    }
  }
}

async function discoverAndCreateFieldsFromData(data, category, applicationId, createdById) {
  const results = {
    fieldsCreated: 0,
    fieldsDiscovered: []
  };

  const existingFields = await prisma.profileFieldTemplate.findMany({
    select: { name: true }
  });
  const existingFieldNames = new Set(existingFields.map(f => f.name));

  for (const [fieldName, value] of Object.entries(data)) {
    if (value !== null && value !== '' && !existingFieldNames.has(fieldName)) {
      try {
        const fieldType = inferFieldType(value);
        
        const field = await prisma.profileFieldTemplate.create({
          data: {
            name: fieldName,
            label: formatFieldLabel(fieldName),
            fieldType,
            category,
            discoveredFromApplication: true,
            firstSeenInApplicationId: applicationId,
            createdById
          }
        });

        results.fieldsCreated++;
        results.fieldsDiscovered.push(field.name);
        existingFieldNames.add(fieldName);
      } catch (error) {
        console.log(`Failed to create discovered field ${fieldName}:`, error.message);
      }
    }
  }

  return results;
}

function inferFieldType(value) {
  if (typeof value === 'boolean') return 'BOOLEAN';
  if (typeof value === 'number') return 'NUMBER';
  if (Array.isArray(value)) return 'JSON_ARRAY';
  if (typeof value === 'object') return 'JSON_OBJECT';
  if (typeof value === 'string') {
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'EMAIL';
    if (/^https?:\/\/.+/.test(value)) return 'URL';
    if (/^\+?[\d\s\-\(\)]{10,}$/.test(value)) return 'PHONE';
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return 'DATE';
    if (value.length > 100) return 'TEXTAREA';
    return 'TEXT';
  }
  return 'TEXT';
}

function formatFieldLabel(fieldName) {
  return fieldName
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .replace(/\b\w/g, str => str.toUpperCase());
}

module.exports = router;
