# API Endpoints and Specifications

This document outlines the complete API endpoints for the Website Portfolio, based on the backend route definitions and recent updates.

**Last Updated:** Februari 22, 2025
**API Version:** 1.0.0
**Base URL:** `https://website.com`

**Note:** This documentation covers all available endpoints. For detailed request and response specifications, please refer to the corresponding controller files in `backend/controllers`.

## System Health & Status

### Health Check

- **GET /health**
  - **Description:** Returns server health status and basic system information.
  - **Response:**
    ```json
    {
      "status": "OK",
      "timestamp": "2023-10-27T10:00:00.000Z",
      "uptime": 3600,
      "environment": "development"
    }
    ```

### Maintenance Status

- **GET /api/maintenance-status**
  - **Description:** Checks if the site is in maintenance mode.
  - **Response:**
    ```json
    {
      "maintenance_mode": "false",
      "maintenance_message": "We are currently undergoing maintenance. Please check back soon."
    }
    ```

### API Information

- **GET /api**
  - **Description:** Returns basic API information and available endpoints.
  - **Response:**
    ```json
    {
      "message": "Website Portfolio API",
      "version": "1.0.0",
      "endpoints": {
        "projects": "/api/projects",
        "skills": "/api/skills",
        "contact": "/api/contact",
        "analytics": "/api/analytics",
        "auth": "/api/auth",
        "admin": "/api/admin"
      }
    }
    ```

### Public Settings

- **GET /api/settings**
  - **Description:** Retrieves public site settings needed for the frontend.
  - **Response:**
    ```json
    {
      "settings": {
        "contact_email": "contact@example.com",
        "github_url": "https://github.com/username",
        "linkedin_url": "https://linkedin.com/in/username",
        "twitter_url": "https://twitter.com/username",
        "hero_title": "Welcome to My Portfolio",
        "hero_subtitle": "Full Stack Developer",
        "about_text": "About me text...",
        "site_title": "My Portfolio",
        "site_description": "Portfolio website description"
      }
    }
    ```

## Authentication & Security

All admin endpoints require authentication with JWT tokens and role-based access control.

### Access Levels

- **Viewer**: Read-only access to admin data
- **Editor**: Can create and update content (except users)
- **Admin**: Full CRUD permissions and system management

### Security Features

- JWT-based authentication with secure session management
- Input validation with express-validator
- Rate limiting (1000 requests per 15 minutes)
- CORS configuration for specific domains
- Helmet security headers
- SQL injection protection
- XSS protection

## Authentication API (`/api/auth`)

- **POST /api/auth/login**
  - **Description:** Authenticates a user and returns a JWT session token.
  - **Request Body:**
    ```json
    {
      "username": "admin",
      "password": "secure_password"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Login successful",
      "token": "jwt_token_here",
      "user": {
        "id": 1,
        "username": "admin",
        "email": "admin@example.com",
        "role": "admin"
      }
    }
    ```

- **POST /api/auth/logout**
  - **Description:** Logs out the current user by invalidating the session token.
  - **Headers:** `Authorization: Bearer <token>`
  - **Response:**
    ```json
    {
      "message": "Logout successful"
    }
    ```

- **GET /api/auth/me**
  - **Description:** Retrieves information about the currently authenticated user.
  - **Headers:** `Authorization: Bearer <token>`
  - **Response:**
    ```json
    {
      "user": {
        "id": 1,
        "username": "admin",
        "email": "admin@example.com",
        "full_name": "Administrator",
        "role": "admin",
        "last_login": "2025-10-22T12:00:00.000Z"
      }
    }
    ```

- **POST /api/auth/change-password**
  - **Description:** Allows an authenticated user to change their password.
  - **Headers:** `Authorization: Bearer <token>`
  - **Request Body:**
    ```json
    {
      "current_password": "old_password",
      "new_password": "new_secure_password",
      "confirm_password": "new_secure_password"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Password changed successfully"
    }
    ```

- **POST /api/auth/cleanup**
  - **Description:** (Admin only) Cleans up expired user sessions.
  - **Headers:** `Authorization: Bearer <token>`
  - **Response:**
    ```json
    {
      "message": "Session cleanup completed",
      "cleaned_sessions": 5
    }
    ```

## Admin API (`/api/admin`)

All endpoints under `/api/admin` require authentication and appropriate role-based access (Viewer, Editor, or Admin).

### Projects

- **GET /api/admin/projects**
  - **Description:** Retrieves a comprehensive list of all projects, including associated categories, technologies, and view counts.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "projects": [
        {
          "id": 1,
          "title": "Project Title",
          "slug": "project-title",
          "description": "Short project description.",
          "long_description": "Detailed project description.",
          "featured_image": "image_url.jpg",
          "github_url": "https://github.com/user/repo",
          "live_url": "https://project-live-url.com",
          "project_order": 1,
          "is_featured": true,
          "is_published": true,
          "category_id": 1,
          "category_name": "Web Development",
          "category_slug": "web-development",
          "category_color": "#3498db",
          "created_at": "2023-10-27T10:00:00.000Z",
          "updated_at": "2023-10-27T10:00:00.000Z",
          "technologies": ["React", "Node.js"],
          "technology_ids": [1, 2],
          "view_count": 150
        }
      ]
    }
    ```

- **POST /api/admin/projects**
  - **Description:** Creates a new project.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "title": "New Project",
      "slug": "new-project",
      "description": "A brief description.",
      "long_description": "A more detailed description.",
      "featured_image": "image.jpg",
      "github_url": "https://github.com/user/new-project",
      "live_url": "https://new-project.com",
      "category_id": 2,
      "project_order": 2,
      "is_featured": false,
      "is_published": true,
      "technologies": [3, 4]
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Project created successfully",
      "project_id": 2
    }
    ```

- **PUT /api/admin/projects/:id**
  - **Description:** Updates an existing project.
  - **Access:** Editor
  - **Request Body:** (Provide only the fields to be updated)
    ```json
    {
      "title": "Updated Project Title",
      "is_published": false
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Project updated successfully"
    }
    ```

- **DELETE /api/admin/projects/:id**
  - **Description:** Deletes a project.
  - **Access:** Admin
  - **Response:**
    ```json
    {
      "message": "Project deleted successfully"
    }
    ```

### Skills

- **GET /api/admin/skills**
  - **Description:** Retrieves all skills.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "skills": [
        {
          "id": 1,
          "name": "JavaScript",
          "icon": "fab fa-js",
          "category": "technical",
          "proficiency_level": 5,
          "display_order": 1,
          "is_active": true
        }
      ]
    }
    ```

- **POST /api/admin/skills**
  - **Description:** Creates a new skill.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "name": "New Skill",
      "icon": "fa fa-star",
      "category": "soft",
      "proficiency_level": 4,
      "display_order": 2,
      "is_active": true
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Skill created successfully",
      "skill_id": 2
    }
    ```

- **PUT /api/admin/skills/:id**
  - **Description:** Updates an existing skill.
  - **Access:** Editor
  - **Request Body:** (Provide only the fields to be updated)
    ```json
    {
      "name": "Updated Skill Name",
      "proficiency_level": 5
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Skill updated successfully"
    }
    ```

- **DELETE /api/admin/skills/:id**
  - **Description:** Deletes a skill.
  - **Access:** Admin
  - **Response:**
    ```json
    {
      "message": "Skill deleted successfully"
    }
    ```

### Categories

- **GET /api/admin/categories**
  - **Description:** Retrieves all project categories with a count of projects in each.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "categories": [
        {
          "id": 1,
          "name": "Web Development",
          "slug": "web-development",
          "description": "Projects related to web technologies.",
          "color": "#3498db",
          "project_count": 5
        }
      ]
    }
    ```

- **POST /api/admin/categories**
  - **Description:** Creates a new category.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "name": "Mobile Apps",
      "slug": "mobile-apps",
      "description": "Projects for mobile platforms.",
      "color": "#9b59b6"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Category created successfully",
      "category_id": 2
    }
    ```

- **PUT /api/admin/categories/:id**
  - **Description:** Updates an existing category.
  - **Access:** Editor
  - **Request Body:** (Provide only the fields to be updated)
    ```json
    {
      "name": "Mobile Applications",
      "color": "#8e44ad"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Category updated successfully"
    }
    ```

- **DELETE /api/admin/categories/:id**
  - **Description:** Deletes a category. Fails if the category has associated projects.
  - **Access:** Admin
  - **Response:**
    ```json
    {
      "message": "Category deleted successfully"
    }
    ```

### Technologies

- **GET /api/admin/technologies**
  - **Description:** Retrieves all technologies.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "technologies": [
        {
          "id": 1,
          "name": "React",
          "icon": "fab fa-react",
          "category": "frontend",
          "proficiency_level": 5
        }
      ]
    }
    ```

- **POST /api/admin/technologies**
  - **Description:** Creates a new technology.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "name": "Vue.js",
      "icon": "fab fa-vuejs",
      "category": "frontend",
      "proficiency_level": 4
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Technology created successfully",
      "technology_id": 2
    }
    ```

- **PUT /api/admin/technologies/:id**
  - **Description:** Updates an existing technology.
  - **Access:** Editor
  - **Request Body:** (Provide only the fields to be updated)
    ```json
    {
      "name": "VueJS"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Technology updated successfully"
    }
    ```

- **GET /api/admin/technologies/:id/usage**
  - **Description:** Retrieves usage information for a specific technology, including which projects use it.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "technology": {
        "id": 1,
        "name": "React"
      },
      "projects": [
        {
          "id": 1,
          "title": "Project Title",
          "slug": "project-title"
        }
      ],
      "usage_count": 1
    }
    ```

- **DELETE /api/admin/technologies/:id**
  - **Description:** Deletes a technology. Fails if the technology is used by any project.
  - **Access:** Admin
  - **Response:**
    ```json
    {
      "message": "Technology deleted successfully"
    }
    ```

### Site Settings

- **GET /api/admin/settings**
  - **Description:** Retrieves all site settings.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "settings": [
        {
          "id": 1,
          "setting_key": "site_title",
          "setting_value": "My Portfolio",
          "setting_type": "text",
          "description": "The main title of the website."
        }
      ]
    }
    ```

- **PUT /api/admin/settings**
  - **Description:** Updates multiple site settings at once.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "settings": {
        "site_title": "My Awesome Portfolio",
        "contact_email": "contact@example.com"
      }
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Settings updated successfully"
    }
    ```

- **POST /api/admin/settings**
  - **Description:** Creates a new site setting.
  - **Access:** Admin
  - **Request Body:**
    ```json
    {
      "key": "new_setting",
      "value": "some_value",
      "type": "text",
      "description": "Description of the new setting.",
      "is_public": true
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Setting created successfully",
      "setting_id": 2
    }
    ```

- **DELETE /api/admin/settings/:key**
  - **Description:** Deletes a site setting.
  - **Access:** Admin
  - **Response:**
    ```json
    {
      "message": "Setting deleted successfully"
    }
    ```

### Contact Messages

- **GET /api/admin/contact/messages**
  - **Description:** Retrieves contact form submissions with pagination and filtering.
  - **Access:** Editor
  - **Query Parameters:** `page`, `limit`, `is_read`, `search`
  - **Response:**
    ```json
    {
      "messages": [...],
      "pagination": {...},
      "unread_count": 5
    }
    ```

- **GET /api/admin/contact/stats**
  - **Description:** Retrieves statistics about contact messages.
  - **Access:** Editor
  - **Response:**
    ```json
    {
      "stats": {
        "total_messages": 100,
        "unread_messages": 5,
        "last_24h": 10,
        "last_7d": 30,
        "last_30d": 80
      },
      "monthly_stats": [
        { "month": "2023-10", "message_count": 50 },
        { "month": "2023-09", "message_count": 30 }
      ]
    }
    ```

- **PATCH /api/admin/contact/messages/:messageId/read**
  - **Description:** Marks a specific contact message as read.
  - **Access:** Editor
  - **Response:**
    ```json
    {
      "success": true,
      "message": "Message marked as read"
    }
    ```

### Project Images

- **GET /api/admin/projects/:id/images**
  - **Description:** Retrieves all images for a specific project.
  - **Access:** Viewer
  - **Response:**
    ```json
    {
      "project": { "id": 1, "title": "Project Title" },
      "images": [
        {
          "id": 1,
          "image_url": "image1.jpg",
          "alt_text": "Image 1",
          "is_primary": true,
          "display_order": 1
        }
      ]
    }
    ```

- **POST /api/admin/projects/:id/images**
  - **Description:** Adds a new image to a project (max 4 images per project).
  - **Access:** Editor
  - **Request Body:**
    ```json
    {
      "image_url": "new_image.jpg",
      "alt_text": "New Image",
      "is_primary": false,
      "display_order": 2
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Image added successfully",
      "image_id": 2
    }
    ```

- **PUT /api/admin/projects/:id/images/:imageId**
  - **Description:** Updates an existing project image.
  - **Access:** Editor
  - **Request Body:** (Provide only the fields to be updated)
    ```json
    {
      "alt_text": "Updated alt text"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Image updated successfully"
    }
    ```

- **DELETE /api/admin/projects/:id/images/:imageId**
  - **Description:** Deletes a project image.
  - **Access:** Editor
  - **Response:**
    ```json
    {
      "message": "Image deleted successfully"
    }
    ```

- **POST /api/admin/projects/:id/images/reorder**
  - **Description:** Updates the display order of multiple project images.
  - **Access:** Editor
  - **Request Body:**
    ```json
    {
      "image_orders": [
        { "id": 1, "display_order": 2 },
        { "id": 2, "display_order": 1 }
      ]
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Images reordered successfully"
    }
    ```

### User Profile Management

- **GET /api/admin/profile**
  - **Description:** Retrieves the profile of the currently authenticated user.
  - **Access:** Viewer
  - **Headers:** `Authorization: Bearer <token>`
  - **Response:**
    ```json
    {
      "user": {
        "id": 1,
        "username": "admin",
        "email": "admin@example.com",
        "full_name": "Admin User",
        "role": "admin",
        "last_login": "2025-10-22T12:00:00.000Z",
        "created_at": "2025-10-01T00:00:00.000Z",
        "updated_at": "2025-10-22T12:00:00.000Z"
      }
    }
    ```

- **PUT /api/admin/profile**
  - **Description:** Updates the profile of the currently authenticated user.
  - **Access:** Viewer
  - **Headers:** `Authorization: Bearer <token>`
  - **Request Body:**
    ```json
    {
      "full_name": "Administrator",
      "email": "administrator@example.com"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Profile updated successfully",
      "user": {
        "id": 1,
        "username": "admin",
        "email": "administrator@example.com",
        "full_name": "Administrator",
        "role": "admin"
      }
    }
    ```

- **POST /api/admin/change-password**
  - **Description:** Changes the password for the currently authenticated user.
  - **Access:** Viewer
  - **Headers:** `Authorization: Bearer <token>`
  - **Request Body:**
    ```json
    {
      "current_password": "old_password",
      "new_password": "new_secure_password",
      "confirm_password": "new_secure_password"
    }
    ```
  - **Response:**
    ```json
    {
      "message": "Password changed successfully"
    }
    ```

## Public API (`/api`)

### Analytics (`/api/analytics`)

- **GET /overall**
  - **Description:** Retrieves overall public analytics data.

- **GET /dashboard**
  - **Description:** Retrieves data for the public analytics dashboard.

- **GET /project/:projectId**
  - **Description:** Retrieves public analytics for a specific project.

### Authentication (`/api/auth`)

- **POST /login**
  - **Description:** Authenticates a user and returns a session token.
  - **Request Body:**
    ```json
    {
      "username": "user",
      "password": "password"
    }
    ```

- **POST /logout**
  - **Description:** Logs out the current user by invalidating the session token.

- **GET /me**
  - **Description:** Retrieves information about the currently authenticated user.

- **POST /change-password**
  - **Description:** Allows an authenticated user to change their password.

- **POST /cleanup**
  - **Description:** (Admin only) Cleans up expired user sessions.

### Contact (`/api/contact`)

- **POST /**
  - **Description:** Submits the public contact form.
  - **Request Body:**
    ```json
    {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "subject": "Inquiry",
      "message": "This is a test message."
    }
    ```

### Projects (`/api/projects`)

- **GET /**
  - **Description:** Retrieves a paginated and filterable list of public projects.
  - **Query Parameters:** `page`, `limit`, `category`, `technology`, `featured`, `sort`

- **GET /categories**
  - **Description:** Retrieves all project categories.

- **GET /technologies**
  - **Description:** Retrieves all technologies.

- **GET /:identifier**
  - **Description:** Retrieves a single project by its ID or slug.

- **POST /:projectId/view**
  - **Description:** Tracks a view for a specific project.

- **POST /update-fallback**
  - **Description:** (Admin only) Manually triggers an update of the public fallback data file.

### Skills (`/api/skills`)

- **GET /api/skills**
  - **Description:** Retrieves a list of all public skills, grouped by category.
  - **Query Parameters:**
    - `category` (optional): Filter by specific skill category
    - `active` (optional, default: true): Filter by active status
  - **Response:**
    ```json
    {
      "skills": [
        {
          "id": 1,
          "name": "JavaScript",
          "icon": "fab fa-js",
          "proficiency_level": 5,
          "category": "technical",
          "display_order": 1
        }
      ],
      "skills_by_category": {
        "technical": [
          {
            "id": 1,
            "name": "JavaScript",
            "icon": "fab fa-js",
            "proficiency_level": 5,
            "category": "technical",
            "display_order": 1
          }
        ],
        "soft": [
          {
            "id": 2,
            "name": "Communication",
            "icon": "fa fa-comments",
            "proficiency_level": 4,
            "category": "soft",
            "display_order": 1
          }
        ]
      },
      "categories": ["technical", "soft"]
    }
    ```

- **GET /api/skills/categories**
  - **Description:** Retrieves skill categories with statistics.
  - **Response:**
    ```json
    {
      "categories": [
        {
          "name": "technical",
          "skill_count": 5,
          "avg_proficiency": "4.2"
        },
        {
          "name": "soft",
          "skill_count": 3,
          "avg_proficiency": "4.0"
        }
      ]
    }
    ```

## Error Handling

All API endpoints return consistent error responses with appropriate HTTP status codes.

### Standard Error Response Format

```json
{
  "error": "Error message description",
  "message": "Detailed error information (when applicable)",
  "details": [
    {
      "field": "field_name",
      "message": "Validation error message"
    }
  ]
}
```

### Common HTTP Status Codes

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Invalid request data or validation errors
- **401 Unauthorized**: Authentication required or invalid
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **422 Unprocessable Entity**: Validation failed
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Server error

### Authentication Errors

```json
{
  "error": "Authentication required",
  "message": "Please provide a valid JWT token"
}
```

### Validation Errors

```json
{
  "error": "Validation failed",
  "details": [
    {
      "field": "email",
      "message": "Please enter a valid email address"
    },
    {
      "field": "password",
      "message": "Password must be at least 8 characters long"
    }
  ]
}
```

## API Usage Examples

### Authentication Flow

```bash
# 1. Login
curl -X POST https://your-domain.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"your_password"}'

# 2. Use the returned token for authenticated requests
curl -X GET https://your-domain.com/api/admin/projects \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Creating a Project

```bash
curl -X POST https://your-domain.com/api/admin/projects \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "New Project",
    "slug": "new-project",
    "description": "Project description",
    "category_id": 1,
    "technologies": [1, 2, 3]
  }'
```

## Rate Limiting

- **Limit**: 1000 requests per 15 minutes per IP address
- **Headers**: Rate limit information is included in response headers
- **Response on limit exceeded**:
  ```json
  {
    "error": "Rate limit exceeded",
    "message": "Too many requests. Please try again later."
  }
  ```

## CORS Configuration

The API is configured to accept requests from specific domains. Ensure your frontend domain is included in the CORS whitelist.

## Data Validation

All input data is validated using express-validator with comprehensive rules for:

- Required fields
- Data types and formats
- String lengths
- Email formats
- Numeric ranges
- Custom validation rules

## Fallback Data System

The API includes a fallback data system that serves static JSON files when the database is unavailable. This ensures the frontend remains functional even during database outages.

- **Fallback data location**: `/public/fallback-data.json`
- **Manual update endpoint**: `POST /api/projects/update-fallback` (Admin only)
- **Auto-update**: Fallback data is automatically updated when content changes

---

## Quick Reference

| Endpoint | Method | Access | Description |
|----------|--------|--------|-------------|
| `/health` | GET | Public | Server health check |
| `/api` | GET | Public | API information |
| `/api/settings` | GET | Public | Public site settings |
| `/api/auth/login` | POST | Public | User authentication |
| `/api/projects` | GET | Public | Get all projects |
| `/api/projects/:id` | GET | Public | Get single project |
| `/api/skills` | GET | Public | Get all skills |
| `/api/contact` | POST | Public | Submit contact form |
| `/api/admin/*` | * | Auth | Admin endpoints (see above) |

---

**For technical support or API questions, please refer to the controller files in `backend/controllers/` or contact the development team.**
