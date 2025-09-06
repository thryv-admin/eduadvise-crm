# 📋 EduAdvise CRM API Quick Reference

**Base URL:** `http://localhost:3001/api`

## 🔑 **Authentication**

### **Headers Required**
```javascript
{
  "Authorization": "Bearer jwt_token",
  "Content-Type": "application/json"
}
```

### **Login Flow**
1. `POST /auth/send-otp` → `{"phoneNumber": "+918767239407"}`
2. `POST /auth/verify-otp` → `{"phoneNumber": "+918767239407", "otp": "123456"}`
3. `POST /auth/register` → `{"firstName": "John", "lastName": "Doe", "email": "john@example.com", "phoneNumber": "+918767239407", "password": "Password123!", "role": "STUDENT"}`
4. `POST /auth/login` → `{"usernameEmail": "john@example.com", "password": "Password123!"}`

---

## 📊 **Core Endpoints by Role**

### **🎓 STUDENT ROLE**

#### **Dashboard & Profile**
```javascript
GET /students/dashboard
GET /students/profile
PUT /students/profile → {"dateOfBirth": "2000-01-15", "nationality": "Indian"}
```

#### **Applications**
```javascript
GET /students/applications?status=submitted&page=1&limit=10
POST /students/applications → {"university": "MIT", "course": "CS", "country": "USA", "studyLevel": "masters", "deadline": "2025-12-01"}
PUT /students/applications/:id → {"personalStatement": "Updated statement"}
POST /students/applications/:id/submit
```

#### **Dynamic Profile System**
```javascript
GET /dynamic-profiles/profile
PUT /dynamic-profiles/profile → {"dynamicFields": {"portfolioUrl": "https://example.com", "programmingLanguages": ["JS", "Python"]}}
GET /dynamic-profiles/available-fields?category=technical
POST /dynamic-profiles/auto-fill-from-application/:id  // Profile ← Application
POST /dynamic-profiles/auto-fill-application/:id       // Application ← Profile
```

#### **Student Profile (Detailed)**
```javascript
GET /student-profiles/profile
PUT /student-profiles/profile → {"personalInfo": {...}, "educationInfo": {...}, "testScores": {...}}
POST /student-profiles/auto-fill-from-application/:id
GET /student-profiles/completion-status
```

### **👨‍🎓 COUNSELOR ROLE**

```javascript
GET /counselors/dashboard
GET /counselors/students?page=1&limit=10
GET /counselors/applications?status=pending
PUT /counselors/applications/:id/status → {"statusId": "status_id", "comment": "Approved"}
GET /counselors/sessions?date=2025-08-25
POST /counselors/sessions → {"studentId": "id", "title": "Career Planning", "scheduledAt": "2025-08-26T10:00:00Z"}
```

### **🛠️ ADMIN ROLE**

#### **User Management**
```javascript
GET /admin/dashboard
GET /admin/users?role=STUDENT&page=1&limit=10
POST /admin/users → {"firstName": "John", "lastName": "Doe", "email": "john@example.com", "role": "COUNSELOR"}
PUT /admin/users/:id → {"status": "ACTIVE", "role": "COUNSELOR"}
DELETE /admin/users/:id
```

#### **Dynamic Field Management**
```javascript
GET /admin/profile-fields?category=technical&page=1&limit=10
POST /admin/profile-fields → {"name": "portfolioUrl", "label": "Portfolio URL", "fieldType": "URL", "category": "experience"}
PUT /admin/profile-fields/:id → {"label": "Updated Label", "isRequired": true}
DELETE /admin/profile-fields/:id
POST /admin/profile-fields/discover-from-applications → {"applicationIds": ["id1", "id2"]}
```

#### **Document Templates**
```javascript
GET /admin/document-templates?category=academic
POST /admin/document-templates → {"name": "Transcript", "category": "academic", "allowedMimeTypes": ["application/pdf"], "maxFileSizeMB": 10}
PUT /admin/document-templates/:id → {"name": "Updated Transcript", "maxFileSizeMB": 15}
DELETE /admin/document-templates/:id
POST /admin/document-templates/seed-defaults
```

#### **Application Management**
```javascript
GET /admin/application-types
POST /admin/application-types → {"name": "Undergraduate", "description": "Bachelor's degree applications"}
PUT /admin/application-types/:id → {"name": "Graduate", "isActive": true}
GET /admin/application-statuses
POST /admin/application-statuses → {"name": "Under Review", "slug": "under_review", "color": "#FFA500"}
PUT /admin/application-statuses/:id → {"name": "Approved", "color": "#00FF00"}
```

---

## 🎯 **Field Types for Dynamic Fields**

```javascript
const FIELD_TYPES = {
  TEXT: 'TXT',           // Short text
  TEXTAREA: 'TXTAREA',   // Long text
  NUMBER: 'NUM',         // Numeric value
  DATE: 'DATE',          // Date picker
  DATETIME: 'DATETIME',  // Date + time
  JSON_ARRAY: 'JSON_ARR', // Array of values
  JSON_OBJECT: 'JSON_OBJ', // Object/nested data
  BOOLEAN: 'BOOL',       // True/false
  SELECT: 'SEL',         // Single select
  MULTI_SELECT: 'MULTI_SEL', // Multiple select
  FILE: 'FILE',          // File upload
  EMAIL: 'EMAIL',        // Email validation
  PHONE: 'PHONE',        // Phone validation
  URL: 'URL'             // URL validation
}
```

## 📋 **Field Categories**

```javascript
const CATEGORIES = [
  'personal',     // Personal information
  'education',    // Educational background
  'technical',    // Technical skills
  'experience',   // Work/project experience
  'documents',    // Document management
  'additional'    // Auto-discovered fields
]
```

---

## 🔄 **Response Patterns**

### **Success**
```javascript
{
  "success": true,
  "data": {...},
  "message": "Operation completed"
}
```

### **Error**
```javascript
{
  "success": false,
  "error": "Validation failed",
  "details": [{"field": "email", "message": "Invalid format"}]
}
```

### **Pagination**
```javascript
{
  "data": [...],
  "pagination": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

## ⚡ **Key Features**

### **🔄 Bidirectional Auto-Fill**
- Profile → Application: `/dynamic-profiles/auto-fill-application/:id`
- Application → Profile: `/dynamic-profiles/auto-fill-from-application/:id`
- Smart filling (only empty fields)

### **🔍 Field Auto-Discovery**
- New fields created from application.additionalInfo
- Admin can approve/configure discovered fields
- Automatic type inference (URL, EMAIL, ARRAY, etc.)

### **📊 Profile Completion**
- Completion percentage calculation
- Missing field tracking
- Section-based updates

### **🔒 Role-Based Access**
- ADMIN: Full access
- COUNSELOR: Student management
- STUDENT: Personal data only

---

## 🚀 **Quick Setup Examples**

### **React Hook for API Calls**
```javascript
const useAPI = (token) => {
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
  
  const get = (endpoint) => fetch(`http://localhost:3001/api${endpoint}`, { headers });
  const post = (endpoint, data) => fetch(`http://localhost:3001/api${endpoint}`, { 
    method: 'POST', headers, body: JSON.stringify(data) 
  });
  const put = (endpoint, data) => fetch(`http://localhost:3001/api${endpoint}`, { 
    method: 'PUT', headers, body: JSON.stringify(data) 
  });
  
  return { get, post, put };
};
```

### **Dynamic Field Component Example**
```javascript
const DynamicField = ({ field, value, onChange }) => {
  switch(field.fieldType) {
    case 'TEXT': return <input type="text" value={value} onChange={onChange} />;
    case 'TEXTAREA': return <textarea value={value} onChange={onChange} />;
    case 'NUMBER': return <input type="number" value={value} onChange={onChange} />;
    case 'DATE': return <input type="date" value={value} onChange={onChange} />;
    case 'JSON_ARRAY': return <TagInput value={value} onChange={onChange} />;
    case 'URL': return <input type="url" value={value} onChange={onChange} />;
    case 'EMAIL': return <input type="email" value={value} onChange={onChange} />;
    default: return <input type="text" value={value} onChange={onChange} />;
  }
};
```

---

## 📞 **Environment Setup**
```env
DATABASE_URL=mysql://user:pass@localhost:3306/eduadvise_crm
JWT_SECRET=your_jwt_secret_here
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
FRONTEND_URL=http://localhost:3000
PORT=3001
```

**Last Updated:** August 25, 2025
