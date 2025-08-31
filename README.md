# Online Exam Application

A modern, responsive online exam application built with React, TypeScript, and Tailwind CSS. This application supports both desktop and mobile devices, providing a seamless experience for students taking exams and teachers creating and managing them.

## Features

### For Students
- **Take Exams**: Interactive exam interface with multiple question types
- **Timer**: Real-time countdown timer with auto-submission
- **Question Navigation**: Easy navigation between questions with progress tracking
- **Responsive Design**: Works seamlessly on desktop, tablet, and mobile devices
- **Results Tracking**: View detailed exam results and performance analytics

### For Teachers
- **Create Exams**: Build exams with multiple question types (multiple choice, true/false, essay, short answer, fill in the blank, matching)
- **Question Management**: Add, edit, remove, and duplicate questions with point allocation
- **Dynamic Scheduling**: Set exam start and end times with automatic availability
- **Advanced Settings**: Configure passing scores, max attempts, and custom instructions
- **Question Templates**: Quick access to different question types with templates
- **Results Monitoring**: View student performance and exam analytics

### Question Types Supported
- **Multiple Choice**: Choose from predefined options
- **True/False**: Simple boolean questions
- **Essay**: Open-ended text responses
- **Short Answer**: Brief text responses with multiple possible answers
- **Fill in the Blank**: Complete missing words or phrases
- **Matching**: Match items from two columns

## Technology Stack

- **Frontend**: React 18 with TypeScript
- **Styling**: Tailwind CSS for responsive design
- **Icons**: Lucide React icons
- **Routing**: React Router DOM
- **State Management**: React Context API
- **Build Tool**: Create React App

## Getting Started

### Prerequisites

- Node.js (version 14 or higher)
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd online-exam-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

### Build for Production

```bash
npm run build
```

## Usage

### Demo Credentials

The application includes demo accounts for testing:

**Teacher Account:**
- Email: `teacher@example.com`
- Password: `password`

**Student Account:**
- Email: `student@example.com`
- Password: `password`

### Creating an Exam (Teachers)

1. Log in with a teacher account
2. Navigate to "Create Exam" from the dashboard
3. Fill in exam details (title, description, duration)
4. Set exam schedule (start/end times, max attempts)
5. Configure advanced settings (passing score, instructions)
6. Add questions using the question type templates
7. Set correct answers, points, and optional explanations
8. Preview exam summary before saving
9. Save the exam

### Taking an Exam (Students)

1. Log in with a student account
2. View available exams on the dashboard
3. Click "Start Exam" to begin
4. Answer questions using the navigation controls
5. Submit the exam before time runs out
6. View results immediately

## Project Structure

```
src/
├── components/          # Reusable UI components
│   └── Layout.tsx      # Main layout with navigation
├── contexts/           # React Context providers
│   ├── AuthContext.tsx # Authentication state management
│   └── ExamContext.tsx # Exam data and operations
├── pages/              # Application pages
│   ├── Login.tsx       # Login page
│   ├── Register.tsx    # Registration page
│   ├── Dashboard.tsx   # Main dashboard
│   ├── CreateExam.tsx  # Exam creation interface
│   ├── TakeExam.tsx    # Exam taking interface
│   └── ExamResults.tsx # Results and analytics
├── App.tsx             # Main application component
└── index.tsx           # Application entry point
```

## Responsive Design

The application is fully responsive and optimized for:

- **Desktop**: Full-featured interface with side-by-side layouts
- **Tablet**: Adaptive layouts with touch-friendly controls
- **Mobile**: Stacked layouts with mobile-optimized navigation

### Mobile Features

- Touch-friendly buttons and inputs
- Swipe-friendly navigation
- Optimized font sizes for readability
- Mobile hamburger menu
- Responsive grid layouts

## Key Features

### Timer System
- Real-time countdown display
- Auto-submission when time expires
- Visual warnings when time is running low
- Persistent timer across page refreshes

### Question Navigation
- Visual progress indicator
- Question number grid for quick navigation
- Answer status indicators (answered/unanswered)
- Previous/Next navigation buttons

### Results Analytics
- Detailed score breakdown
- Question-by-question analysis
- Performance trends
- Grade calculation (A-F scale)

### Security Features
- Role-based access control
- Session management
- Input validation
- Secure routing

## Customization

### Styling
The application uses Tailwind CSS for styling. You can customize the design by:

1. Modifying the `tailwind.config.js` file
2. Updating color schemes in CSS classes
3. Adding custom components

### Adding New Question Types
To add new question types:

1. Update the `Question` interface in `ExamContext.tsx`
2. Add rendering logic in `TakeExam.tsx`
3. Update the creation form in `CreateExam.tsx`
4. Modify the grading logic in `ExamContext.tsx`

## Deployment

### Build for Production
```bash
npm run build
```

### Deploy to Static Hosting
The application can be deployed to any static hosting service:

- **Netlify**: Connect your repository and set build command to `npm run build`
- **Vercel**: Import your repository and deploy automatically
- **GitHub Pages**: Use GitHub Actions for automated deployment
- **AWS S3**: Upload the build folder to an S3 bucket

## Future Enhancements

- **Backend Integration**: Connect to a real backend API
- **Database**: Implement persistent data storage
- **Real-time Features**: Add live collaboration and notifications
- **Advanced Analytics**: Enhanced reporting and insights
- **File Upload**: Support for image and document uploads
- **Offline Support**: Service worker for offline functionality
- **Multi-language Support**: Internationalization (i18n)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions, please open an issue in the GitHub repository or contact the development team.
