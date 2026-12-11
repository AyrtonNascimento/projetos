{studentId && (
  <StudentClassesAndInviteSection
    studentId={studentId}
    selectedClassId={selectedClassFilter}
    onSelectClassFilter={setSelectedClassFilter}
    onAssessmentsRefresh={loadAssessmentsList}
  />
)}