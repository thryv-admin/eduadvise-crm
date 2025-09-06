# 🔗 EduAdvise CRM API Documentation

**Base URL:** `http://localhost:3001/api`  
**Version:** 2.0.0  
**Last Updated:** August 25, 2025

## 📋 **Systematic Abbreviations**

### **Request Methods**
- `GET` - Retrieve data
- `POST` - Create new resource
- `PUT` - Update existing resource
- `DELETE` - Remove resource
- `PATCH` - Partial update

### **Response Status Codes**
- `200` - OK (Success)
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `500` - Internal Server Error

### **Authentication Types**
- `PUB` - Public (No auth required)
- `STU` - Student role required
- `COU` - Counselor role required
- `ADM` - Admin role required
- `AUTH` - Any authenticated user

### **Field Types (Dynamic Fields)**
- `TXT` - TEXT
- `TXTAREA` - TEXTAREA  
- `NUM` - NUMBER
- `DATE` - DATE
- `DATETIME` - DATETIME
- `JSON_ARR` - JSON_ARRAY
- `JSON_OBJ` - JSON_OBJECT
- `BOOL` - BOOLEAN
- `SEL` - SELECT
- `MULTI_SEL` - MULTI_SELECT
- `FILE` - FILE
- `EMAIL` - EMAIL
- `PHONE` - PHONE
- `URL` - URL

---

## 🔐 **Authentication Routes**

| Method | Endpoint | Auth | Description | Request Body | Response |
|--------|----------|------|-------------|--------------|----------|
| `POST` | `/auth/check-phone` | `PUB` | Check phone exists | `{"phoneNumber": "+918767239407"}` | `{"exists": boolean}` |
| `POST` | `/auth/send-otp` | `PUB` | Send SMS OTP | `{"phoneNumber": "+918767239407"}` | `{"success": true, "message": "OTP sent"}` |
| `POST` | `/auth/verify-otp` | `PUB` | Verify SMS OTP | `{"phoneNumber": "+918767239407", "otp": "123456"}` | `{"success": true, "message": "OTP verified"}` |
| `POST` | `/auth/resend-otp` | `PUB` | Resend SMS OTP | `{"phoneNumber": "+918767239407"}` | `{"success": true, "message": "OTP resent"}` |
| `POST` | `/auth/send-email-otp` | `PUB` | Send email OTP | `{"email": "user@example.com"}` | `{"success": true, "message": "Email OTP sent"}` |
| `POST` | `/auth/verify-email-otp` | `PUB` | Verify email OTP | `{"email": "user@example.com", "otp": "123456"}` | `{"success": true, "message": "Email OTP verified"}` |
| `POST` | `/auth/resend-email-otp` | `PUB` | Resend email OTP | `{"email": "user@example.com"}` | `{"success": true, "message": "Email OTP resent"}` |
| `POST` | `/auth/register` | `PUB` | Register user | `{"firstName": "John", "lastName": "Doe", "email": "john@example.com", "phoneNumber": "+918767239407", "password": "Password123!", "role": "STUDENT"}` | `{"success": true, "user": {...}, "token": "jwt_token"}` |
| `POST` | `/auth/login` | `PUB` | Login user | `{"usernameEmail": "john@example.com", "password": "Password123!"}` | `{"success": true, "user": {...}, "token": "jwt_token"}` |
| `POST` | `/auth/logout` | `AUTH` | Logout user | `{}` | `{"message": "Logged out successfully"}` |

---

## 👤 **User Management Routes**

| Method | Endpoint | Auth | Description | Request Body | Response |
|--------|----------|------|-------------|--------------|----------|
| `GET` | `/users/me` | `AUTH` | Get current user | `N/A` | `{"success": true, "user": {...}}` |
| `PUT` | `/users/me` | `AUTH` | Update profile | `{"firstName": "Updated", "lastName": "Name"}` | `{"success": true, "user": {...}}` |

---

## 🎓 **Student Routes**

### **Dashboard & Profile**
| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/students/dashboard` | `STU` | Get dashboard data | `N/A` | `N/A` | `{"totalApplications": 5, "pendingApplications": 2, "acceptedApplications": 1, "upcomingSessions": [...], "recentActivity": [...]}` |
| `GET` | `/students/profile` | `STU` | Get student profile | `N/A` | `N/A` | `{"success": true, "profile": {...}}` |
| `PUT` | `/students/profile` | `STU` | Update profile | `N/A` | `{"dateOfBirth": "2000-01-15", "nationality": "Indian"}` | `{"success": true, "profile": {...}}` |

### **Applications**
| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/students/applications` | `STU` | Get applications | `?status=submitted&page=1&limit=10` | `N/A` | `{"applications": [...], "pagination": {...}}` |
| `POST` | `/students/applications` | `STU` | Create application | `N/A` | `{"university": "MIT", "course": "Computer Science", "country": "USA", "studyLevel": "masters", "deadline": "2025-12-01T00:00:00.000Z"}` | `{"success": true, "application": {...}}` |
| `PUT` | `/students/applications/:id` | `STU` | Update application | `N/A` | `{"personalStatement": "Updated statement"}` | `{"success": true, "application": {...}}` |
| `POST` | `/students/applications/:id/submit` | `STU` | Submit application | `N/A` | `{}` | `{"success": true, "message": "Application submitted"}` |

### **Sessions**
| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/students/counseling-sessions` | `STU` | Get sessions | `N/A` | `N/A` | `{"success": true, "sessions": [...]}` |

---

## 📋 **Student Profile Routes (Detailed)**

| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/student-profiles/profile` | `STU` | Get detailed profile | `N/A` | `N/A` | `{"success": true, "profile": {...}, "completionPercentage": 85, "missingFields": [...]}` |
| `PUT` | `/student-profiles/profile` | `STU` | Update detailed profile | `N/A` | `{"personalInfo": {...}, "educationInfo": {...}, "testScores": {...}}` | `{"success": true, "profile": {...}}` |
| `POST` | `/student-profiles/auto-fill-from-application/:applicationId` | `STU` | Auto-fill from app | `N/A` | `{}` | `{"success": true, "fieldsUpdated": [...], "completionPercentage": 90}` |
| `GET` | `/student-profiles/completion-status` | `STU` | Get completion status | `N/A` | `N/A` | `{"completionPercentage": 85, "completedSections": [...], "missingSections": [...]}` |

---

## ⚡ **Dynamic Profile Routes**

| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/dynamic-profiles/profile` | `STU` | Get dynamic profile | `N/A` | `N/A` | `{"success": true, "profile": {"basicInfo": {...}, "dynamicFields": {...}}}` |
| `PUT` | `/dynamic-profiles/profile` | `STU` | Update dynamic fields | `N/A` | `{"dynamicFields": {"portfolioUrl": "https://example.com", "programmingLanguages": ["JS", "Python"]}}` | `{"success": true, "results": {...}}` |
| `GET` | `/dynamic-profiles/available-fields` | `STU` | Get available fields | `?category=technical` | `N/A` | `{"fields": [...], "fieldsByCategory": {...}, "totalFields": 10, "completedFields": 7}` |
| `POST` | `/dynamic-profiles/auto-fill-from-application/:applicationId` | `STU` | Profile ← Application | `N/A` | `{}` | `{"success": true, "profileFieldsUpdated": 3, "newFieldsDiscovered": 2, "fieldsUpdated": [...], "fieldsDiscovered": [...]}` |
| `POST` | `/dynamic-profiles/auto-fill-application/:applicationId` | `STU` | Application ← Profile | `N/A` | `{}` | `{"success": true, "applicationFieldsUpdated": 5, "staticFieldsUpdated": 3, "fieldsUpdated": [...]}` |

---

## 👨‍🎓 **Counselor Routes**

| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/counselors/dashboard` | `COU` | Get counselor dashboard | `N/A` | `N/A` | `{"assignedStudents": 25, "pendingApplications": 12, "upcomingSessions": [...]}` |
| `GET` | `/counselors/students` | `COU` | Get assigned students | `?page=1&limit=10` | `N/A` | `{"students": [...], "pagination": {...}}` |
| `GET` | `/counselors/applications` | `COU` | Get applications to review | `?status=pending` | `N/A` | `{"applications": [...], "pagination": {...}}` |
| `PUT` | `/counselors/applications/:id/status` | `COU` | Update app status | `N/A` | `{"statusId": "status_id", "comment": "Approved"}` | `{"success": true, "application": {...}}` |
| `GET` | `/counselors/sessions` | `COU` | Get sessions | `?date=2025-08-25` | `N/A` | `{"sessions": [...]}` |
| `POST` | `/counselors/sessions` | `COU` | Create session | `N/A` | `{"studentId": "id", "title": "Career Planning", "scheduledAt": "2025-08-26T10:00:00.000Z"}` | `{"success": true, "session": {...}}` |

---

## 🛠️ **Admin Routes**

### **Core Admin**
| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/admin/dashboard` | `ADM` | Get admin dashboard | `N/A` | `N/A` | `{"totalUsers": 500, "totalApplications": 200, "systemHealth": {...}}` |
| `GET` | `/admin/users` | `ADM` | Get all users | `?role=STUDENT&page=1&limit=10` | `N/A` | `{"users": [...], "pagination": {...}}` |
| `POST` | `/admin/users` | `ADM` | Create user | `N/A` | `{"firstName": "John", "lastName": "Doe", "email": "john@example.com", "role": "COUNSELOR"}` | `{"success": true, "user": {...}}` |
| `PUT` | `/admin/users/:id` | `ADM` | Update user | `N/A` | `{"status": "ACTIVE", "role": "COUNSELOR"}` | `{"success": true, "user": {...}}` |
| `DELETE` | `/admin/users/:id` | `ADM` | Delete user | `N/A` | `{}` | `{"success": true, "message": "User deleted"}` |

### **Application Management**
| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/admin/application-types` | `ADM` | Get app types | `N/A` | `N/A` | `{"applicationTypes": [...]}` |
| `POST` | `/admin/application-types` | `ADM` | Create app type | `N/A` | `{"name": "Undergraduate", "description": "Bachelor's degree applications"}` | `{"success": true, "applicationType": {...}}` |
| `PUT` | `/admin/application-types/:id` | `ADM` | Update app type | `N/A` | `{"name": "Graduate", "isActive": true}` | `{"success": true, "applicationType": {...}}` |
| `GET` | `/admin/application-statuses` | `ADM` | Get app statuses | `N/A` | `N/A` | `{"statuses": [...]}` |
| `POST` | `/admin/application-statuses` | `ADM` | Create app status | `N/A` | `{"name": "Under Review", "slug": "under_review", "color": "#FFA500"}` | `{"success": true, "status": {...}}` |
| `PUT` | `/admin/application-statuses/:id` | `ADM` | Update app status | `N/A` | `{"name": "Approved", "color": "#00FF00"}` | `{"success": true, "status": {...}}` |

---

## 🎛️ **Admin Profile Fields (Dynamic Fields Management)**

| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/admin/profile-fields` | `ADM` | Get all field templates | `?category=technical&discoveredFromApplication=true&page=1&limit=10` | `N/A` | `{"success": true, "fields": [...], "pagination": {...}, "categories": [...]}` |
| `POST` | `/admin/profile-fields` | `ADM` | Create field template | `N/A` | `{"name": "portfolioUrl", "label": "Portfolio URL", "fieldType": "URL", "category": "experience", "description": "Link to portfolio", "validationRules": {"required": true}}` | `{"success": true, "field": {...}}` |
| `GET` | `/admin/profile-fields/:id` | `ADM` | Get specific field | `N/A` | `N/A` | `{"success": true, "field": {...}}` |
| `PUT` | `/admin/profile-fields/:id` | `ADM` | Update field template | `N/A` | `{"label": "Updated Label", "isRequired": true, "validationRules": {...}}` | `{"success": true, "field": {...}}` |
| `DELETE` | `/admin/profile-fields/:id` | `ADM` | Delete field template | `N/A` | `{}` | `{"success": true, "message": "Field template deleted"}` |
| `POST` | `/admin/profile-fields/discover-from-applications` | `ADM` | Auto-discover fields | `N/A` | `{"applicationIds": ["id1", "id2"]}` | `{"success": true, "fieldsDiscovered": 5, "newFields": [...]}` |
| `GET` | `/admin/profile-fields/categories` | `ADM` | Get field categories | `N/A` | `N/A` | `{"categories": ["personal", "education", "technical", "experience"]}` |
| `GET` | `/admin/profile-fields/usage-stats` | `ADM` | Get field usage stats | `N/A` | `N/A` | `{"totalFields": 25, "activeFields": 22, "usageByCategory": {...}}` |

---

## 📄 **Admin Document Templates**

| Method | Endpoint | Auth | Description | Query Params | Request Body | Response |
|--------|----------|------|-------------|--------------|--------------|----------|
| `GET` | `/admin/document-templates` | `ADM` | Get all doc templates | `?category=academic&isActive=true&page=1&limit=10` | `N/A` | `{"success": true, "templates": [...], "pagination": {...}}` |
| `POST` | `/admin/document-templates` | `ADM` | Create doc template | `N/A` | `{"name": "Transcript", "category": "academic", "description": "Official transcript", "allowedMimeTypes": ["application/pdf"], "maxFileSizeMB": 10, "applicableCourses": ["Computer Science"]}` | `{"success": true, "template": {...}}` |
| `GET` | `/admin/document-templates/:id` | `ADM` | Get specific template | `N/A` | `N/A` | `{"success": true, "template": {...}}` |
| `PUT` | `/admin/document-templates/:id` | `ADM` | Update doc template | `N/A` | `{"name": "Updated Transcript", "maxFileSizeMB": 15, "isRequired": true}` | `{"success": true, "template": {...}}` |
| `DELETE` | `/admin/document-templates/:id` | `ADM` | Delete doc template | `N/A` | `{}` | `{"success": true, "message": "Template deleted"}` |
| `POST` | `/admin/document-templates/seed-defaults` | `ADM` | Create default templates | `N/A` | `{}` | `{"success": true, "templatesCreated": 15, "templates": [...]}` |
| `GET` | `/admin/document-templates/categories` | `ADM` | Get doc categories | `N/A` | `N/A` | `{"categories": ["academic", "personal", "financial", "technical"]}` |

---

## 🔒 **Authentication & Headers**

### **Required Headers**
```javascript
{
  "Authorization": "Bearer jwt_token",
  "Content-Type": "application/json"
}
```

### **Role Hierarchy**
- `ADMIN` - Full system access
- `COUNSELOR` - Student management, application review
- `STUDENT` - Personal data, applications, profile

---

## 📊 **Standard Response Formats**

### **Success Response**
```json
{
  "success": true,
  "data": {...},
  "message": "Operation completed successfully",
  "timestamp": "2025-08-25T17:30:00.000Z"
}
```

### **Error Response**
```json
{
  "success": false,
  "error": "Validation failed",
  "details": [
    {
      "field": "email",
      "message": "Invalid email format",
      "code": "INVALID_EMAIL"
    }
  ],
  "timestamp": "2025-08-25T17:30:00.000Z"
}
```

### **Pagination Response**
```json
{
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## 🚀 **Key Integration Features**

### **Dynamic Field System**
- **Field Types**: 15 different types (`TXT`, `NUM`, `DATE`, `JSON_ARR`, etc.)
- **Categories**: Organized by purpose (`personal`, `education`, `technical`, `experience`)
- **Auto-Discovery**: Fields created automatically from application data
- **Validation Rules**: Configurable validation per field
- **Applicability**: Course/country-specific field visibility

### **Bidirectional Auto-Fill**
- **Profile ← Application**: `/dynamic-profiles/auto-fill-from-application/:id`
- **Application ← Profile**: `/dynamic-profiles/auto-fill-application/:id`
- **Smart Filling**: Only fills empty fields, preserves existing data
- **Field Discovery**: Creates new fields from unknown data

### **Document Management**
- **Template-Based**: Admin-configurable document requirements
- **File Validation**: MIME type and size restrictions
- **Course-Specific**: Different docs for different programs
- **Status Tracking**: Upload, review, approval workflow

### **Advanced Features**
- **JWT Authentication**: Secure token-based auth
- **Role-Based Access**: Different permissions per role
- **OTP Verification**: SMS and email verification
- **Rate Limiting**: Built-in abuse protection
- **Comprehensive Logging**: Activity tracking and audit trails

---

## 📝 **Quick Reference**

### **Common Endpoints**
- **Health Check**: `GET /health`
- **Login**: `POST /auth/login`
- **Student Dashboard**: `GET /students/dashboard`
- **Create Application**: `POST /students/applications`
- **Dynamic Profile**: `GET /dynamic-profiles/profile`
- **Admin Dashboard**: `GET /admin/dashboard`

### **Environment Variables**
```env
DATABASE_URL=mysql://user:pass@localhost:3306/eduadvise_crm
JWT_SECRET=your_jwt_secret
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
```

---

**📞 Support:** For integration assistance, contact the development team.  
**🔄 Last Updated:** August 25, 2025  
**📝 Version:** 2.0.0