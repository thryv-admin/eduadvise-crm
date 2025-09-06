# EduAdvise CRM Backend

A comprehensive backend API for the EduAdvise CRM application built with Node.js, Express, Prisma ORM, and MySQL.

## Features

- **Role-based Authentication**: Admin, Counselor, and Student roles with JWT
- **User Management**: Complete user profile management system
- **Application Tracking**: Student application management and tracking
- **Counseling Sessions**: Schedule and manage counseling sessions
- **Admin Dashboard**: Complete administrative functionality
- **Smart Login**: Automatic role detection and appropriate dashboard routing
- **Security**: Rate limiting, CORS, input validation, and password hashing

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **ORM**: Prisma
- **Authentication**: JWT + bcryptjs
- **Validation**: express-validator
- **Security**: Helmet, CORS, Rate limiting

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- MySQL (v8.0 or higher)
- npm or yarn

### Installation

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the backend root:
   ```env
   # Database
   DATABASE_URL="mysql://username:password@localhost:3306/eduadvise_crm"
   
   # JWT
   JWT_SECRET="your-super-secret-jwt-key-here"
   JWT_EXPIRES_IN="7d"
   
   # Server
   PORT=5000
   NODE_ENV=development
   
   # Frontend URL for CORS
   FRONTEND_URL="http://localhost:3000"
   
   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   ```

4. **Set up the database**:
   ```bash
   # Push schema to database and run seeds
   npm run db:setup
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```

The server will be running at `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new student
- `POST /api/auth/login` - Smart login with role detection
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `POST /api/auth/change-password` - Change password (authenticated)

### Admin Routes
- `GET /api/admin/dashboard-stats` - Get dashboard statistics
- `POST /api/admin/counselors` - Create new counselor
- `GET /api/admin/counselors` - Get all counselors
- `GET /api/admin/students` - Get all students
- `PUT /api/admin/users/:id/status` - Update user status
- `POST /api/admin/assign-counselor` - Assign counselor to student

### Student Routes
- `GET /api/students/dashboard` - Get student dashboard data
- `GET /api/students/profile` - Get student profile
- `PUT /api/students/profile` - Update student profile
- `GET /api/students/applications` - Get student applications
- `POST /api/students/applications` - Create new application
- `PUT /api/students/applications/:id` - Update application
- `POST /api/students/applications/:id/submit` - Submit application
- `GET /api/students/counseling-sessions` - Get counseling sessions

### Counselor Routes
- `GET /api/counselors/dashboard` - Get counselor dashboard data
- `GET /api/counselors/students` - Get assigned students
- `GET /api/counselors/students/:id` - Get specific student details
- `GET /api/counselors/sessions` - Get counseling sessions
- `POST /api/counselors/sessions` - Schedule new session
- `PUT /api/counselors/sessions/:id` - Update session
- `GET /api/counselors/applications` - Get student applications
- `PUT /api/counselors/applications/:id/review` - Review application
- `GET /api/counselors/profile` - Get counselor profile
- `PUT /api/counselors/profile` - Update counselor profile

### User Routes
- `GET /api/users/me` - Get current user profile
- `PUT /api/users/me` - Update current user basic info

## Database Schema

### Users
- Role-based user system (ADMIN, COUNSELOR, STUDENT)
- Complete profile management
- Status tracking (ACTIVE, INACTIVE, SUSPENDED)

### Student Profiles
- Personal information and preferences
- Educational background
- Goals and interests
- Budget and country preferences

### Counselor Profiles
- Specializations and experience
- Qualifications and languages
- Student capacity management

### Applications
- University application tracking
- Document management
- Status workflow (DRAFT → SUBMITTED → UNDER_REVIEW → ACCEPTED/REJECTED)
- Review and feedback system

### Counseling Sessions
- Session scheduling and management
- Multiple session types
- Meeting links and notes
- Status tracking

## Default User Accounts

After running the seed script, you can log in with:

### Admin
- **Email**: `admin@eduadvise.com`
- **Password**: `admin123`
- **Dashboard**: Full system administration

### Counselor
- **Email**: `counselor@eduadvise.com`
- **Password**: `counselor123`
- **Dashboard**: Student and session management

### Student
- **Email**: `student@eduadvise.com`
- **Password**: `student123`
- **Dashboard**: Applications and profile management

## Scripts

- `npm run dev` - Start development server with nodemon
- `npm start` - Start production server
- `npm run db:push` - Push Prisma schema to database
- `npm run db:setup` - Push schema and run seeds (first-time setup)
- `npm run db:reset` - Reset database and reseed
- `npm run seed` - Run seed script only
- `npm run generate` - Generate Prisma client
- `npm run studio` - Open Prisma Studio (database GUI)

## Authentication Flow

1. **Registration**: Students can self-register
2. **Smart Login**: System detects user role and provides appropriate dashboard URL
3. **Role-based Access**: Middleware ensures users can only access their permitted routes
4. **JWT Tokens**: Secure token-based authentication with configurable expiration

## Security Features

- **Password Hashing**: bcryptjs with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Rate Limiting**: Configurable request limits
- **Input Validation**: express-validator for all inputs
- **CORS Protection**: Configured for frontend integration
- **Helmet**: Security headers
- **Role-based Authorization**: Middleware for route protection

## Development

### Database Changes
1. Update `prisma/schema.prisma`
2. Run `npm run db:push` or `npm run migrate`
3. Update seed file if needed
4. Run `npm run seed`

### Adding New Routes
1. Create route file in `src/routes/`
2. Add middleware imports
3. Implement route handlers with validation
4. Add route to `src/server.js`

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secret
3. Configure proper database connection
4. Set up SSL/TLS
5. Configure reverse proxy (nginx/Apache)
6. Set up monitoring and logging

## API Documentation

Visit `http://localhost:5000` for API endpoint information.
Health check available at `http://localhost:5000/health`.

## Support

For issues and questions, please refer to the project documentation or create an issue in the repository.
