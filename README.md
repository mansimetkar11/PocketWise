# PocketWise — Your Money. Your Control. 💙

PocketWise is a full-stack personal finance management application designed to help users track their income, expenses, budgets, savings goals, and financial progress in one place.

Built with React, TypeScript, and Supabase, PocketWise provides a responsive and interactive financial dashboard with real-time database integration.

## 🚀 Live Demo

[Visit PocketWise](https://pocket-wise-lilac.vercel.app)


## ✨ Features

### Dashboard
- Monthly income, expenses, and net balance overview
- Spending overview and financial summaries
- Recent transactions

### Transactions Management
- Add, edit, and delete income and expense transactions
- Search transactions by description, notes, and category
- Filter by type, account, category, and date
- Sorting and pagination

### Budget Management
- Create, edit, and delete monthly budgets
- Category-wise spending calculations
- Budget progress indicators
- Monthly navigation

### Savings Goals
- Create and manage savings goals
- Add money through goal contributions
- Track savings progress
- View contribution history

### Reports & Analytics
- Income vs. expense charts
- Category-wise expense breakdown
- Monthly spending trends
- Date range filters

### Accounts Management
- Manage cash, bank, savings, credit card, and other accounts
- Live account balance calculations
- Account details and linked transaction counts

### Authentication & Security
- User signup and login
- Password reset functionality
- Protected application routes
- Supabase Row Level Security (RLS)
- User-owned financial records

### Additional Features
- Responsive UI for mobile and desktop
- Light and dark themes
- INR currency formatting

## 🛠️ Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React
- Framer Motion

**Backend & Database**
- Supabase / Bolt Database
- PostgreSQL
- Supabase Authentication
- Row Level Security (RLS)

**Development Tools**
- VS Code
- Git
- GitHub
- npm

## 🏗️ Project Structure

```text
PocketWise/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── common/
│   │   ├── dashboard/
│   │   ├── layout/
│   │   └── onboarding/
│   ├── context/
│   ├── lib/
│   ├── pages/
│   ├── services/
│   │   ├── auth/
│   │   └── database/
│   ├── types/
│   └── utils/
├── supabase/
│   └── migrations/
├── public/
├── package.json
├── vite.config.ts
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js
- npm
- Git
- Supabase/Bolt Database configuration

### Installation

1. Clone the repository:

```bash
git clone https://github.com/mansimetkar11/PocketWise.git
```

2. Navigate to the project directory:

```bash
cd PocketWise
```

3. Install dependencies:

```bash
npm install
```

4. Configure environment variables.

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the placeholder values with your own project configuration. Never commit your `.env` file or secret keys to GitHub.

5. Start the development server:

```bash
npm run dev
```

6. Open the local URL provided by Vite in your browser.

## 🗄️ Database

PocketWise uses PostgreSQL through Supabase/Bolt Database.

Database migrations are available in:

```text
supabase/migrations/
```

The database includes tables for:
- Profiles
- Accounts
- Categories
- Transactions
- Budgets
- Savings Goals
- Goal Contributions

Row Level Security policies help ensure users can access only their own financial records.

## 💰 Currency

The application uses Indian Rupees (INR) for financial amounts.

## 📌 Project Status

Core development and local testing completed.

The application includes authentication, financial transaction management, budgets, savings goals, analytics, and account management.

## 👩‍💻 Developer

**Mansi Metkar**

Computer Engineering Student

- GitHub: [@mansimetkar11](https://github.com/mansimetkar11)
- LinkedIn: [Mansi Metkar](https://linkedin.com/in/mansi-metkar-417831315)

## 📄 License

This project is currently intended for educational and portfolio purposes.


## 📸 Screenshots

### Landing Page                         
![Landing Page](screenshot/frontpage.png)

### Login                     
![Login](screenshot/login.png)

### Dashboard
![Dashboard](screenshot/dashboard.png)

### Accounts
![Accounts](screenshot/accounts.png)

### Budgets
![Budgets](screenshot/budgets.png)

### Savings Goals
![Savings Goals](screenshot/saving-goals.png)

### Reports
![Reports](screenshot/report.png)





