# Student Dashboard Components

This document provides an overview of the student dashboard components and their functionality.

## Dashboard Structure

The student dashboard consists of a main layout with sidebar navigation and 5 core components:

### 1. Dashboard Layout (`DashboardLayout.tsx`)
- **Purpose**: Main layout wrapper with sidebar navigation
- **Features**: 
  - Sidebar with navigation items
  - User welcome section
  - Logout functionality
  - Purple theme (rgb(103,0,103)) and white design
- **Navigation Items**:
  - Dashboard Overview
  - Profile Management
  - Applications
  - Counseling Sessions
  - Recent Activities

### 2. Statistics Overview (`StatisticsOverview.tsx`)
- **Purpose**: Main dashboard landing page with key metrics
- **Features**:
  - Statistics cards (Total Applications, Active Applications, etc.)
  - Quick action buttons
  - Application progress overview
  - Visual progress indicators
- **Statistics Displayed**:
  - Total Applications: 8
  - Active Applications: 3  
  - Completed Sessions: 12
  - Profile Completion: 85%
  - Upcoming Sessions: 2
  - Documents Uploaded: 24

### 3. Profile Management (`ProfileManagement.tsx`)
- **Purpose**: Comprehensive profile management interface
- **Features**:
  - Three tabbed sections: Personal Info, Academic Info, Extracurriculars
  - Editable form fields with validation
  - Add/remove extracurricular activities
  - Save/cancel functionality
- **Sections**:
  - **Personal Information**: Name, email, phone, DOB, gender, address
  - **Academic Information**: Grade, GPA, school, graduation year, intended major, test scores
  - **Extracurriculars**: Dynamic list of activities with descriptions

### 4. Applications Management (`ApplicationsManagement.tsx`)
- **Purpose**: Track and manage university applications
- **Features**:
  - Create new applications
  - Requirements checklist for each application
  - Progress tracking
  - Status management (Draft, Submitted, Under Review, etc.)
  - Deadline tracking with overdue alerts
- **Application Status Types**:
  - Draft, Submitted, Under Review, Accepted, Rejected, Waitlisted
- **Sample Applications**:
  - MIT Computer Science (Under Review)
  - Stanford Computer Science (Submitted)
  - Harvard Computer Science (Draft)

### 5. Counseling Sessions (`CounselingSession.tsx`)
- **Purpose**: Schedule and manage counseling sessions
- **Features**:
  - Schedule new sessions
  - View upcoming and past sessions
  - Meeting links integration
  - Session types and notes
  - Reschedule/cancel functionality
- **Session Types**:
  - Career Guidance
  - Application Review
  - Interview Preparation
  - College Selection
  - General Counseling

### 6. Recent Activities (`RecentActivities.tsx`)
- **Purpose**: Activity timeline and engagement tracking
- **Features**:
  - Filtered activity view (All, Applications, Sessions, Profile)
  - Timeline visualization
  - Activity metadata and context
  - Weekly summary statistics
- **Activity Types**:
  - Profile updates
  - Application creation/submission
  - Session scheduling/completion
  - Document uploads
  - Message notifications
  - Deadline reminders

## Theme and Design

- **Primary Color**: Purple (rgb(103,0,103))
- **Secondary Color**: White (#ffffff)
- **Design Style**: Modern, clean interface with card-based layout
- **Responsive**: Mobile-friendly design
- **Icons**: SVG-based icons for consistency

## Navigation Flow

1. **Login** → Authentication check → Role verification
2. **Dashboard Overview** → Default landing page with statistics
3. **Sidebar Navigation** → Switch between components
4. **Component-specific Actions** → Create, edit, manage content
5. **Logout** → Clear authentication and redirect to login

## Authentication Integration

- Token-based authentication
- Role verification (STUDENT only)
- Auto-redirect based on authentication status
- Session persistence across page reloads

## Backend Integration Ready

All components are designed to integrate with the existing backend API:
- Student routes (`/api/students/*`)
- Authentication routes (`/api/auth/*`)
- Dynamic profile system
- Document management
- Session scheduling

## File Structure

```
frontend/src/app/student-dashboard/
├── page.tsx                    # Main dashboard page
├── components/
│   ├── DashboardLayout.tsx     # Layout wrapper
│   ├── StatisticsOverview.tsx  # Overview page
│   ├── ProfileManagement.tsx   # Profile management
│   ├── ApplicationsManagement.tsx # Applications tracking
│   ├── CounselingSession.tsx   # Session management
│   └── RecentActivities.tsx    # Activity timeline
└── styles/
    └── theme.css              # Purple theme styles
```

This comprehensive dashboard provides students with all the tools they need to manage their college application journey effectively.
