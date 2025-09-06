const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Seed Application Statuses
  const applicationStatuses = [
    {
      name: 'Draft',
      slug: 'draft',
      color: '#6B7280',
      sortOrder: 1,
      isDefault: true,
      isFinal: false,
      isActive: true
    },
    {
      name: 'Submitted',
      slug: 'submitted',
      color: '#3B82F6',
      sortOrder: 2,
      isDefault: false,
      isFinal: false,
      isActive: true
    },
    {
      name: 'Under Review',
      slug: 'under_review',
      color: '#F59E0B',
      sortOrder: 3,
      isDefault: false,
      isFinal: false,
      isActive: true
    },
    {
      name: 'Additional Information Required',
      slug: 'additional_info_required',
      color: '#F97316',
      sortOrder: 4,
      isDefault: false,
      isFinal: false,
      isActive: true
    },
    {
      name: 'Interview Scheduled',
      slug: 'interview_scheduled',
      color: '#8B5CF6',
      sortOrder: 5,
      isDefault: false,
      isFinal: false,
      isActive: true
    },
    {
      name: 'Accepted',
      slug: 'accepted',
      color: '#10B981',
      sortOrder: 6,
      isDefault: false,
      isFinal: true,
      isActive: true
    },
    {
      name: 'Rejected',
      slug: 'rejected',
      color: '#EF4444',
      sortOrder: 7,
      isDefault: false,
      isFinal: true,
      isActive: true
    },
    {
      name: 'Withdrawn',
      slug: 'withdrawn',
      color: '#6B7280',
      sortOrder: 8,
      isDefault: false,
      isFinal: true,
      isActive: true
    }
  ];

  console.log('Seeding application statuses...');
  for (const status of applicationStatuses) {
    await prisma.applicationStatus.upsert({
      where: { slug: status.slug },
      update: status,
      create: status,
    });
  }

  // Seed Application Types
  const applicationTypes = [
    {
      name: 'University Application',
      description: 'Standard university application for undergraduate or graduate programs',
      isActive: true
    },
    {
      name: 'Scholarship Application',
      description: 'Application for scholarships and financial aid',
      isActive: true
    },
    {
      name: 'Visa Application Support',
      description: 'Student visa application assistance',
      isActive: true
    },
    {
      name: 'Course Transfer',
      description: 'Application for course or institution transfer',
      isActive: true
    }
  ];

  console.log('Seeding application types...');
  
  // First check if admin user exists for the createdById field
  let adminUser = await prisma.user.findFirst({
    where: { role: 'ADMIN' }
  });

  if (!adminUser) {
    // Create a basic admin user for the createdBy relationship
    adminUser = await prisma.user.create({
      data: {
        firstName: 'System',
        lastName: 'Admin',
        email: 'admin@system.com',
        username: 'system_admin',
        password: 'hashed_password', // This should be properly hashed in production
        role: 'ADMIN',
        status: 'ACTIVE'
      }
    });
  }

  for (const type of applicationTypes) {
    await prisma.applicationType.upsert({
      where: { name: type.name },
      update: type,
      create: {
        ...type,
        createdById: adminUser.id
      },
    });
  }

  // Create test student if not exists
  const testStudent = await prisma.user.upsert({
    where: { email: 'student@test.com' },
    update: {},
    create: {
      firstName: 'John',
      lastName: 'Doe',
      email: 'student@test.com',
      username: 'johndoe',
      password: 'hashed_password', // This should be properly hashed in production
      role: 'STUDENT',
      status: 'ACTIVE'
    }
  });

  // Create student profile
  await prisma.studentProfile.upsert({
    where: { userId: testStudent.id },
    update: {},
    create: {
      userId: testStudent.id
    }
  });

  // Get some status records for applications
  const draftStatus = await prisma.applicationStatus.findFirst({ where: { slug: 'draft' } });
  const submittedStatus = await prisma.applicationStatus.findFirst({ where: { slug: 'submitted' } });
  const underReviewStatus = await prisma.applicationStatus.findFirst({ where: { slug: 'under_review' } });

  // Create test applications
  const testApplications = [
    {
      studentId: testStudent.id,
      statusId: submittedStatus?.id,
      university: 'MIT',
      course: 'Computer Science',
      country: 'USA',
      studyLevel: 'masters',
      applicationDate: new Date()
    },
    {
      studentId: testStudent.id,
      statusId: underReviewStatus?.id,
      university: 'Stanford University',
      course: 'Data Science',
      country: 'USA',
      studyLevel: 'masters',
      applicationDate: new Date()
    },
    {
      studentId: testStudent.id,
      statusId: draftStatus?.id,
      university: 'Harvard University',
      course: 'Business Administration',
      country: 'USA',
      studyLevel: 'masters',
      applicationDate: new Date()
    }
  ];

  for (const app of testApplications) {
    if (app.statusId) { // Only create if status exists
      await prisma.application.create({
        data: app
      });
    }
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
