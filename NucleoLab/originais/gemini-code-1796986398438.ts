<QuestionBuilderForm
  authorId={profile.id}
  tracks={tracksList}
  editingQuestion={questionToEdit}
  onSaved={async () => {
    setQuestionToEdit(null);
    await reloadQuestions();
  }}
  onCancelEdit={() => setQuestionToEdit(null)}
/>