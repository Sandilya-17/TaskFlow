# TaskFlow - Project Management Platform

TaskFlow is a full-stack MERN project management and team collaboration platform designed to simplify project planning, task management, and productivity tracking.

## Live Demo

- Application: https://taskflow-frontend-h189.onrender.com
- Backend API: https://taskflow-backend-5i67.onrender.com
- API Health: https://taskflow-backend-5i67.onrender.com/api/health

## Features

- User registration and authentication
- Project and task management
- Interactive Kanban boards
- Team collaboration
- Role-based access control
- Task assignments and priorities
- Calendar and Gantt charts
- Analytics and productivity dashboards
- Workload management
- Real-time notifications
- Workflow automation
- Dark mode
- Responsive user interface

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT |
| Real-time Communication | Socket.IO |
| Deployment | Render |
| Version Control | Git and GitHub |

## Architecture

React Frontend
    |
REST API / Socket.IO
    |
Express.js Backend
    |
MongoDB Atlas

## Local Installation

Clone the repository:

    git clone https://github.com/Sandilya-17/TaskFlow.git
    cd TaskFlow

Backend:

    cd backend
    npm install
    npm run start

Frontend (separate terminal):

    cd frontend
    npm install
    npm run dev

Configure environment variables using the provided example files before starting the application.

## Security

- JWT-based authentication
- Input validation
- Role-based authorization
- Environment-based secret management
- CORS configuration

## Deployment

The frontend and backend are hosted on Render.
MongoDB Atlas provides cloud database storage.

The free backend instance may require additional startup time after inactivity.

## Project Status

Version 1.0 - Deployed

## Author

Sandilya Pulipaka
