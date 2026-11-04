# OpenPage – Blog Platform

## 1. Project Overview

OpenPage is a web-based blogging platform developed to publish articles, share project information, and collect feedback from readers. The platform provides a simple and user-friendly interface where visitors can explore published articles, read detailed content, and share their opinions or suggestions.

OpenPage is designed to work alongside the ColdStar OTT platform. Both applications use the same Supabase backend and database infrastructure while maintaining separate content management functionalities.

The platform also includes an administrative dashboard that allows authorized administrators to manage blog articles and monitor the content published on the website.

## 2. Project Objectives

The main objective of OpenPage is to create a centralized platform for publishing articles and collecting feedback from users.

The project aims to:

- Provide a platform for publishing and managing blog articles.
- Allow visitors to read published articles.
- Collect feedback and suggestions from readers.
- Send submitted feedback to the manager through email.
- Automatically send a thank-you email after successful feedback submission.
- Provide an administrative dashboard for managing blog content.
- Maintain a shared backend infrastructure with the ColdStar OTT platform.
- Provide a responsive and user-friendly interface.

## 3. Technologies Used

### Frontend

- **Next.js:** Used to develop the web application and manage pages and routing.
- **React.js:** Used to build reusable and interactive user interface components.
- **TypeScript:** Used to improve code quality and provide type safety.
- **Tailwind CSS:** Used to create responsive layouts and application styling.

### Backend and Database

- **Supabase:** Used as the backend platform for database management and authentication.
- **PostgreSQL:** Used to store blog articles, user-related information, and other application data.
- **Supabase Auth:** Used to authenticate users and administrators.
- **Supabase SSR:** Used to integrate Supabase authentication with server-side rendering in Next.js.

### Deployment

- **Vercel:** Used for deploying and hosting the Next.js application.

## 4. Main Features

### 4.1 Blog Homepage

The homepage provides visitors with access to published blog articles. Users can explore available articles and select an article to read its complete content.

### 4.2 Article Management

The article management functionality allows authorized administrators to manage blog content.

Administrators can:

- Create and publish new articles.
- Manage existing articles.
- View the available article listings.
- Access individual article content.
- Maintain the information published on the blog platform.

### 4.3 Article Details

Each published article has an individual page where visitors can read its complete content.

The article pages are designed to present information in an organized and readable format.

### 4.4 Reader Feedback

OpenPage provides a feedback mechanism that allows readers to share their opinions, suggestions, and comments about published content or the platform.

When a reader submits feedback, the application is designed to send the submitted information to the manager through email.

### 4.5 Automated Thank-You Email

After a reader successfully submits feedback, the platform is designed to send an automatic thank-you email acknowledging the submission.

This functionality helps improve communication with readers and provides confirmation that their feedback has been received.

### 4.6 Admin Dashboard

OpenPage includes an administrative dashboard that provides authorized administrators with access to blog management functionality.

The administrative section is designed to manage articles and monitor the platform's content.

## 5. Database Architecture

OpenPage uses Supabase with PostgreSQL as its database infrastructure.

An important architectural feature of the project is that OpenPage and ColdStar OTT share the same Supabase database.

Both platforms are maintained as separate applications but use a common backend infrastructure.

This architecture allows the applications to share selected authentication and database resources while keeping their respective functionalities separate.

The blog platform manages article-related information, while ColdStar OTT manages movie-related information.

## 6. Authentication and Admin Access

OpenPage uses Supabase Auth for authentication.

The application includes an administrative login page and an admin dashboard.

The admin login functionality is designed to verify the user's authentication status and administrative authorization before allowing access to protected management pages.

The application also uses the Supabase RPC function `is_openpage_admin` for checking OpenPage administrative authorization.

This helps ensure that only authorized administrators can access the administrative functionality.

## 7. Project Architecture

OpenPage follows a full-stack web application architecture using Next.js and Supabase.

The frontend is developed using Next.js, React.js, TypeScript, and Tailwind CSS. The application communicates with Supabase to retrieve and manage article information.

Supabase provides database and authentication services. The application also supports feedback-related email workflows.

**Application Flow:**

1. A visitor opens the OpenPage website.
2. The visitor browses the available blog articles.
3. The visitor selects an article to read its complete content.
4. The application retrieves the required article information from Supabase.
5. The visitor can submit feedback through the feedback functionality.
6. The feedback workflow sends the submitted information to the manager through email.
7. A thank-you email is designed to be sent to the reader after successful feedback submission.
8. Authorized administrators can log in and access the admin dashboard to manage blog content.

## 8. Project Structure

The application includes the following main pages and routes:

- `src/app/page.tsx` – Handles the main homepage of OpenPage.
- `src/app/admin/page.tsx` – Provides the administrative dashboard.
- `src/app/admin/articles/page.tsx` – Handles article management functionality.
- `src/app/admin/login/page.tsx` – Provides the administrative login page.
- `src/app/articles/page.tsx` – Displays the available blog articles.
- `src/app/articles/[slug]/page.tsx` – Displays individual article details.
- `src/app/ArticleList.tsx` – Contains the article listing component.
- `src/app/api/articles/route.ts` – Handles article-related API functionality.

## 9. Installation and Setup

### Prerequisites

Before running the project, ensure that Node.js, npm, Visual Studio Code, and access to the configured Supabase project are available.

### Step 1: Clone the Repository

Clone the OpenPage project repository to your local system.

```bash
git clone <YOUR_REPOSITORY_URL>
```

Navigate to the project directory.

```bash
cd OpenPage
```

### Step 2: Install Dependencies

Install the required dependencies using npm.

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env.local` file in the root directory of the project.

Add the required Supabase configuration values.

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the placeholder values with the correct credentials from your Supabase project.

Never expose private service-role keys or other secret credentials in a public repository.

### Step 4: Run the Development Server

Start the Next.js development server.

```bash
npm run dev
```

Open the application in your browser using the local development URL displayed in the terminal.

## 10. Deployment

OpenPage is designed to be deployed using Vercel.

The project repository can be connected to Vercel, and the required environment variables can be configured in the project settings.

After deployment, the application can be accessed through its assigned public URL.

## 11. Future Enhancements

The platform can be enhanced with additional functionality, including:

- Article search functionality.
- Article categories and filtering.
- Reader engagement analytics.
- Improved feedback management.
- Additional email notification workflows.
- Article scheduling and publishing controls.
- Enhanced administrative reporting.
- Improved content management features.

## 12. Conclusion

OpenPage is a full-stack blogging platform developed to simplify article publishing, content management, and reader feedback collection.

By using Next.js, TypeScript, Tailwind CSS, and Supabase, the application provides a modern web development architecture with database integration and authentication.

Its shared Supabase infrastructure with ColdStar OTT demonstrates how multiple applications can operate independently while using common backend resources.

OpenPage provides a foundation for building a content publishing platform that can be expanded with additional features and administrative capabilities.

---

**Project Name:** OpenPage  
**Project Type:** Full-Stack Blog Platform  
**Frontend:** Next.js, React.js, TypeScript, Tailwind CSS  
**Backend:** Supabase  
**Database:** PostgreSQL  
**Authentication:** Supabase Auth  
**Deployment:** Vercel  
**Related Application:** ColdStar OTT
