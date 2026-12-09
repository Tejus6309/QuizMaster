-- Optional additive migration for named quiz collections. No original data is modified.
USE quizmaster;
CREATE TABLE IF NOT EXISTS Saved_Quiz (
  saved_quiz_id INT AUTO_INCREMENT PRIMARY KEY,
  learner_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  question_refs JSON NOT NULL,
  FOREIGN KEY (learner_id) REFERENCES Learner(learner_id) ON DELETE CASCADE
);
