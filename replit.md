# Overview

RUTPLAN is a local business discovery platform designed for Turkey that enables users to find, connect with, and book appointments with nearby tradespeople and service providers. The application combines business search functionality with integrated mapping, messaging, and appointment scheduling features. Built as a full-stack React application with Express backend, the system supports multiple user roles (customers, businesses, and admins) and provides a comprehensive platform for local service discovery and booking.

# User Preferences

Preferred communication style: Simple, everyday language.
Mobile-first development: Super optimize everything for mobile phones (iPhone and Android).
App-first approach: Main page should be the app directly, with attraction elements integrated into relevant app locations.

# System Architecture

## Frontend Architecture

**React Single Page Application (SPA) - Mobile-First**
- Built with React 18 and TypeScript for type safety
- Uses Wouter for lightweight client-side routing instead of React Router
- Implements shadcn/ui component library with Radix UI primitives for consistent, accessible UI components
- Styled with Tailwind CSS using a custom design system with CSS variables for theming
- State management handled through TanStack Query (React Query) for server state and built-in React state for local UI state
- **Mobile-optimized**: Super optimized for iPhone and Android with touch-friendly interactions

**Component Structure**
- **App-first approach**: Main page (/) displays the application directly, no separate landing page
- Mobile-optimized business discovery interface with integrated attraction elements
- Touch-friendly business cards with direct calling functionality
- Sticky mobile header with compact navigation
- Mobile-first responsive design with optimized spacing and typography
- Custom hooks for authentication, mobile detection, and toast notifications
- Welcome section with integrated feature showcase for new users

## Backend Architecture

**Express.js REST API**
- Node.js with Express framework using TypeScript
- RESTful API design with clear endpoint separation
- Authentication middleware using Replit's OpenID Connect integration
- Session-based authentication with PostgreSQL session storage
- Request logging middleware for API monitoring

**Route Organization**
- Authentication routes for OAuth flow
- Business search and CRUD operations
- Appointment management endpoints
- Real-time messaging API with polling mechanism
- Admin moderation endpoints

## Data Storage Solutions

**PostgreSQL Database with Drizzle ORM**
- Uses Neon serverless PostgreSQL for cloud hosting
- Drizzle ORM provides type-safe database operations with schema-first approach
- Database schema defined in shared TypeScript files for consistency
- Supports complex relationships between users, businesses, services, appointments, and messaging

**Schema Design**
- Users table with role-based access (customer, business, admin)
- Businesses table with location data, contact information, and operating hours
- Services and campaigns linked to businesses
- Appointment system with status tracking
- Chat and messaging system for customer-business communication
- Review and rating system for business feedback

## Authentication and Authorization

**Replit OAuth Integration**
- Uses Replit's OpenID Connect for user authentication
- Passport.js strategy for OAuth flow handling
- Session-based authentication with secure HTTP-only cookies
- Role-based access control with middleware protection for routes
- Automatic session management with PostgreSQL session store

**Security Measures**
- Prepared statements via Drizzle ORM prevent SQL injection
- Session-based authentication with secure cookie settings
- CSRF protection through session validation
- Input validation using Zod schemas for type safety

# External Dependencies

**Core Framework Dependencies**
- React 18 with TypeScript for frontend framework
- Express.js for backend server framework
- Drizzle ORM with PostgreSQL dialect for database operations
- Neon Database for serverless PostgreSQL hosting

**UI and Styling**
- shadcn/ui component library with Radix UI primitives
- Tailwind CSS for utility-first styling
- Lucide React for consistent iconography
- Inter font family for typography

**State Management and Data Fetching**
- TanStack Query (React Query) for server state management
- React Hook Form with Zod resolvers for form handling
- Date-fns for date manipulation and formatting

**Development and Build Tools**
- Vite for fast development server and building
- TypeScript for type safety across the stack
- ESBuild for server-side bundling
- PostCSS with Autoprefixer for CSS processing

**Authentication and Session Management**
- OpenID Client for OAuth integration with Replit
- Passport.js for authentication strategies
- Connect-PG-Simple for PostgreSQL session storage
- Express-session for session management

**Map Integration**
- Leaflet.js loaded via CDN for interactive mapping
- Custom map container component for business location display
- Geolocation API integration for location-based search

**Communication Features**
- AJAX polling for real-time messaging (no WebSocket dependency)
- WhatsApp integration for external messaging
- Phone dialer integration for direct calling