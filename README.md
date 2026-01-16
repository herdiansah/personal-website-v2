# Website PORTFOLIO - Full-Stack Version

A complete full-stack portfolio website with Node.js backend, MySQL database, and dynamic content management.

## Architecture Overview

```
Website-portfolio/
├── index.html           # Main HTML file
├── styles.css           # Styling
├── script-backend.js    # Enhanced JavaScript with API integration
├── assets/              # Static assets
├── backend/                  # Node.js Backend API
│   ├── config/              # Database and server configuration
│   ├── controllers/         # Route controllers
│   ├── routes/              # API routes
│   ├── middleware/          # Express middleware
│   ├── utils/               # Utility functions
│   ├── database/            # SQL schema and sample data
│   └── server.js            # Main server file
├── database/                 # Database files
│   ├── schema.sql           # Database schema
│   └── sample_data.sql      # Sample data
└── package.json             # Root package configuration
```

## Technology Stack

### Frontend
- **HTML5, CSS3, JavaScript (ES6+)**
- **Three.js** for 3D graphics and WebGL
- **Responsive Design** with mobile optimization

### Backend
- **Node.js** with Express.js framework
- **MySQL** database with connection pooling
- **RESTful API** design
- **Rate limiting** and security middleware

### Database
- **MySQL** with optimized queries
- **Relational schema** with foreign keys
- **Database views** for complex queries
- **Analytics tracking** for project views

## Prerequisites

- **Node.js** (v16 or higher)
- **MySQL** (v8 or higher)
- **npm** or **yarn** package manager

## Quick Start

### 1. Clone and Setup
```bash
git clone <repository-url>
cd web-portfolio
npm run setup
```

### 2. Database Setup
```bash
# Create database and user in MySQL
mysql -u root -p
CREATE DATABASE webportfolio_db;
CREATE USER 'portfolio_user'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON webportfolio_db.* TO 'portfolio_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;

# Run database migration and seeding
npm run db:setup
```

### 3. Environment Configuration
```bash
# Edit configuration
nano backend/.env
```

### 4. Start Development Servers
```bash
# Start both frontend and backend
npm run dev

# Or start individually
npm run dev:frontend  # Frontend on port 3000
npm run dev:backend   # Backend API on port 5000
```

## Configuration

### Environment Variables
```bash
# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=webportfolio_db

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
FRONTEND_URL=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## Database Schema

### Core Tables
- **projects** - Portfolio projects with metadata
- **categories** - Project categorization
- **technologies** - Tech stack definitions
- **project_technologies** - Many-to-many relationship
- **skills** - Skills for about section
- **contact_messages** - Contact form submissions
- **project_analytics** - View tracking and analytics

### Database Views
- **projects_with_technologies** - Projects with joined technology data
- **project_statistics** - Aggregated project view statistics

## API Endpoints

### Projects
- `GET /api/projects` - Get all projects with filtering
- `GET /api/projects/:id` - Get single project
- `GET /api/projects/categories` - Get project categories
- `GET /api/projects/technologies` - Get all technologies
- `POST /api/projects/:id/view` - Track project view

### Skills
- `GET /api/skills` - Get all skills
- `GET /api/skills/categories` - Get skill categories

### Contact
- `POST /api/contact` - Submit contact form
- `GET /api/contact/messages` - Get messages (admin)
- `GET /api/contact/stats` - Contact statistics (admin)

### Analytics
- `GET /api/analytics/overall` - Overall analytics
- `GET /api/analytics/dashboard` - Dashboard data
- `GET /api/analytics/project/:id` - Project-specific analytics

## Frontend Features

### 3D Scene
- **Dynamic particle system** with 1500 particles
- **Interactive project planets** as 3D objects
- **Mouse interactions** and hover effects
- **Parallax scrolling** effects
- **Mobile optimization** with reduced particles

### User Interface
- **Responsive design** for all screen sizes
- **Dark theme** with neon accents
- **Smooth animations** and transitions
- **Project modals** with detailed information
- **Contact form** with validation

### Easter Eggs
- **Supernova effect** - Triple-click projects
- **Konami code** - Developer mode (↑↑↓↓←→←→BA)
- **Time-based themes** - Dynamic background colors

## Development Commands

```bash
# Development
npm run dev              # Start both servers
npm run dev:frontend     # Frontend only
npm run dev:backend      # Backend only

# Production
npm start               # Production server
npm run build           # Build for deployment
```

## API Usage Examples

### Fetch Projects
```javascript
const response = await fetch('http://localhost:5000/api/projects?limit=6&featured=true');
const data = await response.json();
console.log(data.projects);
```

### Submit Contact Form
```javascript
const formData = {
  name: 'John Doe',
  email: 'john@example.com',
  subject: 'Project Inquiry',
  message: 'I would like to discuss a project...'
};

const response = await fetch('http://localhost:5000/api/contact', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(formData)
});
```

### Track Project View
```javascript
await fetch(`http://localhost:5000/api/projects/${projectId}/view`, {
  method: 'POST'
});
```

## Security Features

- **Rate limiting** to prevent abuse
- **Input validation** and sanitization
- **CORS configuration** for cross-origin requests
- **SQL injection prevention** with parameterized queries
- **Helmet.js** for security headers

## Analytics & Monitoring

### Built-in Analytics
- **Project view tracking** with IP and user agent
- **Referrer tracking** for traffic sources
- **Time-based analytics** with daily/monthly views
- **Technology popularity** tracking

### Performance Monitoring
- **Query optimization** for fast responses
- **Connection pooling** for database efficiency
- **Response time logging**
- **Error tracking and reporting**

## Testing

### API Testing
```bash
# Test all endpoints
npm test

# Test specific endpoint
curl http://localhost:5000/api/projects
curl -X POST http://localhost:5000/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","subject":"Test","message":"Test message"}'
```

### Database Testing
```bash
# Test database connection
mysql -u portfolio_user -p webportfolio_db

# Check data integrity
SELECT COUNT(*) FROM projects;
SELECT COUNT(*) FROM contact_messages;
```

## Troubleshooting

### Common Issues

**Database Connection Failed**
```bash
# Check MySQL service
sudo systemctl status mysql

# Check credentials
mysql -u portfolio_user -p webportfolio_db

# Reset password if needed
ALTER USER 'portfolio_user'@'localhost' IDENTIFIED BY 'new_password';
```

**Port Already in Use**
```bash
# Find process using port
lsof -i :5000

# Kill process
kill -9 <PID>
```

**Frontend Not Loading**
```bash
# Clear cache and restart
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

### Debug Mode
Enable detailed logging by setting `NODE_ENV=development` in your `.env` file.

## Documentation

- **API Documentation**: `/api` endpoint provides API information
- **Database Schema**: See `database/schema.sql` for complete structure

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Created with ❤️ and lots of caffeine by herdiansah**