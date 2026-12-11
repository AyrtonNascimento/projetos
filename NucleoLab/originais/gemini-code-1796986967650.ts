import { StudentAssessmentsPage } from './pages/StudentAssessmentsPage';

// Dentro de <Routes> no src/App.tsx:
<Route
  path="/avaliacao-pratica"
  element={
    <StudentAssessmentsPage
      studentId={profile?.id}
      onProfileRefresh={syncProfile}
    />
  }
/>