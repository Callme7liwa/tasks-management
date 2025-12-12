# Drag-and-Drop Task Manager

A modern, full-stack task management application with drag-and-drop reordering, real-time persistence, and optimistic UI updates.

## 🎯 Features

- **Authentication**: JWT-based user registration and login
- **Task Management**: Create, read, update, and delete tasks
- **Drag-and-Drop Reordering**: Seamless task reordering with visual feedback
- **Optimistic UI Updates**: Instant UI feedback without waiting for server response
- **Authorization**: Users can only see and manage their own tasks
- **Responsive Design**: Works on desktop and mobile devices

## 🏗️ Architecture

### Tech Stack
- **Backend**: NestJS (Node.js) with TypeScript
- **Frontend**: Next.js (React) with TypeScript
- **Database**: PostgreSQL (containerized with Docker)
- **ORM**: Prisma
- **Authentication**: JWT with Passport.js
- **Styling**: Tailwind CSS
- **Drag-and-Drop**: react-beautiful-dnd
- **State Management**: Zustand

### Project Structure

```
challenge/
├── backend/
│   ├── src/
│   │   ├── auth/                 # Authentication module
│   │   │   ├── dto/             # Data transfer objects
│   │   │   ├── strategies/       # JWT strategy
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.module.ts
│   │   ├── tasks/               # Task management module
│   │   │   ├── dto/
│   │   │   ├── tasks.service.ts
│   │   │   ├── tasks.controller.ts
│   │   │   └── tasks.module.ts
│   │   ├── prisma/              # Database client
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   └── schema.prisma        # Database schema
│   ├── docker-compose.yml        # PostgreSQL setup
│   └── package.json
│
└── frontend/
    ├── pages/
    │   ├── login.tsx
    │   ├── register.tsx
    │   ├── dashboard.tsx
    │   ├── _app.tsx
    │   └── index.tsx
    ├── components/
    │   ├── CreateTaskForm.tsx
    │   ├── TaskCard.tsx
    │   └── TaskList.tsx
    ├── lib/
    │   ├── api.ts               # API client
    │   └── store.ts             # Zustand stores
    ├── styles/
    │   └── globals.css
    └── package.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Docker and Docker Compose
- npm or yarn

### Setup

1. **Clone the repository**
```bash
cd challenge
```

2. **Setup PostgreSQL**
```bash
cd backend
docker-compose up -d
```

3. **Setup Backend**
```bash
cd backend
npm install
cp .env.example .env
# Update .env with your configuration if needed
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

The backend will run on `http://localhost:3001`

4. **Setup Frontend**
```bash
cd frontend
npm install
cp .env.local.example .env.local
# Update .env.local if needed
npm run dev
```

The frontend will run on `http://localhost:3000`

### Testing the Application

1. Open `http://localhost:3000`
2. Register a new account or login
3. Create some tasks
4. Drag tasks to reorder them
5. Edit or delete tasks as needed

## 🎯 Key Design Decisions

### Smart Database Reordering Strategy

**Problem**: Naive implementations update every task's position on each reorder operation, resulting in O(n) database writes.

**Solution**: Fractional Positioning System

Instead of sequential positions (1, 2, 3, ...), we use floating-point positions that allow insertion between existing items:

```
Initial state:
- Task A: position = 1.0
- Task B: position = 2.0
- Task C: position = 3.0

Move Task C between A and B:
- Task C: position = 1.5  (midpoint between 1.0 and 2.0)

Move Task A after C:
- Task A: position = 1.75  (midpoint between 1.5 and 2.0)
```

**Benefits**:
- Only 1 database row is updated per reorder (O(1) complexity)
- No need to recompute all positions
- Works efficiently for frequent drag-and-drop operations
- Minimal database writes

**Trade-off**:
- Positions become granular over time (though Float64 can handle ~15 decimal places)
- Could implement periodic "normalization" jobs to reset positions (not needed for most use cases)

### Optimistic UI Updates

When a user drags a task:
1. UI updates immediately (optimistic update)
2. Request sent to backend asynchronously
3. If request fails, UI reverts to previous state

This provides instant feedback without waiting for network latency.

### Type Sharing

Types are defined separately in:
- Backend: DTOs in `src/auth/dto/` and `src/tasks/dto/`
- Frontend: Store interfaces in `lib/store.ts`

Both use strict TypeScript (`strict: true`), ensuring type safety across the stack.

## 🔐 Security

- **Password Hashing**: bcrypt with salt rounds of 10
- **JWT Tokens**: Signed with environment secret
- **Authorization**: Every endpoint checks user ownership of resources
- **CORS**: Configured to allow only frontend origin
- **Validation**: Input validation using class-validator on all endpoints

## 📊 Database Schema

```prisma
model User {
  id        String     @id @default(cuid())
  email     String     @unique
  password  String
  name      String?
  tasks     Task[]
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model Task {
  id          String   @id @default(cuid())
  title       String
  description String?
  status      String   @default("todo")
  position    Float    @default(0)      # Fractional positioning
  userId      String
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

## 📝 API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user

### Tasks (all require JWT token)
- `POST /tasks` - Create task
- `GET /tasks` - Get all user tasks
- `GET /tasks/:id` - Get specific task
- `PUT /tasks/:id` - Update task
- `DELETE /tasks/:id` - Delete task
- `POST /tasks/reorder/:id` - Reorder task (smart algorithm)

## 🧪 Testing

### Backend
```bash
cd backend
npm run test              # Run unit tests
npm run test:e2e         # Run end-to-end tests
npm run test:cov         # Run with coverage
```

### Frontend
```bash
cd frontend
npm run lint             # Run linter
npm run type-check       # Check types
```

## 📦 Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://user:password@localhost:5432/task_manager
JWT_SECRET=your_secret_key_here
JWT_EXPIRATION=7d
NODE_ENV=development
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

## 🚀 Production Deployment

### Backend (e.g., Heroku, Railway, Render)
```bash
npm run build
npm run start:prod
```

### Frontend (e.g., Vercel, Netlify)
```bash
npm run build
npm run start
```

## 🔄 Data Flow

1. **Create Task**:
   - User submits form
   - Frontend optimistically adds to store
   - Backend creates in DB
   - Confirmation received

2. **Reorder Task**:
   - User drags task
   - Frontend optimistically updates order
   - Backend calculates new fractional position
   - Only 1 row updated in DB
   - If failed, reverts UI

3. **Edit Task**:
   - User clicks edit
   - Frontend shows inline editor
   - Backend updates single row
   - UI reflects changes

## 🎨 UI/UX Highlights

- Clean, modern interface with Tailwind CSS
- Smooth drag-and-drop with visual feedback
- Color-coded task status badges
- Responsive layout for all screen sizes
- Loading states and error handling
- Optimistic updates for perceived speed

## 📈 Performance Considerations

- **Database**: Indexed on `userId` and `position` for fast queries
- **API**: Minimal payload sizes
- **Frontend**: Zustand for efficient state updates
- **Drag-and-Drop**: Efficient rendering with react-beautiful-dnd

## 🐛 Known Limitations & Future Enhancements

1. **Current**: Simple todo/in-progress/done status
   - **Future**: Custom status categories

2. **Current**: No task filtering/search
   - **Future**: Advanced filtering and search capabilities

3. **Current**: Single user perspective
   - **Future**: Team collaboration features

4. **Current**: No task due dates or reminders
   - **Future**: Deadline management and notifications

5. **Current**: No position normalization
   - **Future**: Background job to periodically reset positions

## 📄 License

MIT

## ✨ Summary

This task manager demonstrates:
- ✅ Production-ready NestJS backend with proper authentication
- ✅ Modern React/Next.js frontend with state management
- ✅ Smart database strategy for reordering (key differentiator)
- ✅ Optimistic UI updates for better UX
- ✅ TypeScript strict mode throughout
- ✅ Clean architecture with feature-based module structure
- ✅ Proper error handling and validation
- ✅ Responsive, accessible UI with Tailwind CSS
