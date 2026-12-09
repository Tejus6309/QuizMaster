CREATE DATABASE IF NOT EXISTS quizmaster CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE quizmaster;

CREATE TABLE IF NOT EXISTS Category (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  category_name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS Learner (
  learner_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  registered_on DATE NOT NULL,
  password_hash VARCHAR(180) NOT NULL
);

CREATE TABLE IF NOT EXISTS Quiz (
  quiz_id INT AUTO_INCREMENT PRIMARY KEY,
  quiz_code VARCHAR(20) NOT NULL UNIQUE,
  category_id INT NOT NULL,
  title VARCHAR(120) NOT NULL,
  timer_sec_per_item SMALLINT NOT NULL DEFAULT 20 CHECK (timer_sec_per_item BETWEEN 5 AND 120),
  quiz_mode VARCHAR(12) NOT NULL CHECK (quiz_mode IN ('CURATED','ONLINE','CART','CUSTOM','RETRY')),
  status VARCHAR(12) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','RETIRED')),
  FOREIGN KEY (category_id) REFERENCES Category(category_id)
);

CREATE TABLE IF NOT EXISTS Question (
  question_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  prompt_text VARCHAR(500) NOT NULL,
  explanation VARCHAR(1000),
  source_type VARCHAR(12) NOT NULL CHECK (source_type IN ('CURATED','OPENTDB','CUSTOM')),
  owner_learner_id INT,
  difficulty VARCHAR(8) NOT NULL DEFAULT 'MEDIUM' CHECK (difficulty IN ('EASY','MEDIUM','HARD')),
  public_id VARCHAR(120) NOT NULL,
  catalog_key CHAR(64) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK ((source_type = 'CUSTOM' AND owner_learner_id IS NOT NULL)
      OR (source_type <> 'CUSTOM' AND owner_learner_id IS NULL)),
  FOREIGN KEY (category_id) REFERENCES Category(category_id),
  FOREIGN KEY (owner_learner_id) REFERENCES Learner(learner_id)
);

CREATE TABLE IF NOT EXISTS Quiz_Question (
  quiz_id INT NOT NULL,
  question_id INT NOT NULL,
  position_no SMALLINT NOT NULL CHECK (position_no > 0),
  points SMALLINT NOT NULL DEFAULT 1 CHECK (points BETWEEN 1 AND 100),
  PRIMARY KEY (quiz_id, question_id),
  UNIQUE (quiz_id, position_no),
  FOREIGN KEY (quiz_id) REFERENCES Quiz(quiz_id),
  FOREIGN KEY (question_id) REFERENCES Question(question_id)
);

CREATE TABLE IF NOT EXISTS Answer_Option (
  question_id INT NOT NULL,
  option_no TINYINT NOT NULL CHECK (option_no BETWEEN 1 AND 6),
  option_text VARCHAR(250) NOT NULL,
  is_correct TINYINT NOT NULL DEFAULT 0 CHECK (is_correct IN (0,1)),
  PRIMARY KEY (question_id, option_no),
  FOREIGN KEY (question_id) REFERENCES Question(question_id)
);

CREATE TABLE IF NOT EXISTS Attempt (
  quiz_id INT NOT NULL,
  learner_id INT NOT NULL,
  attempt_no SMALLINT NOT NULL CHECK (attempt_no > 0),
  started_at DATETIME NOT NULL,
  submitted_at DATETIME,
  status VARCHAR(10) NOT NULL DEFAULT 'OPEN',
  client_run_id CHAR(36) NOT NULL,
  difficulty_label VARCHAR(8) NOT NULL DEFAULT 'mixed',
  PRIMARY KEY (quiz_id, learner_id, attempt_no),
  UNIQUE (learner_id, client_run_id),
  CHECK ((status = 'SUBMITTED' AND submitted_at IS NOT NULL AND submitted_at >= started_at)
      OR (status IN ('OPEN','ABANDONED') AND submitted_at IS NULL)),
  FOREIGN KEY (quiz_id) REFERENCES Quiz(quiz_id),
  FOREIGN KEY (learner_id) REFERENCES Learner(learner_id)
);

CREATE TABLE IF NOT EXISTS Attempt_Answer (
  quiz_id INT NOT NULL,
  learner_id INT NOT NULL,
  attempt_no SMALLINT NOT NULL,
  question_id INT NOT NULL,
  option_no TINYINT NOT NULL,
  answered_at DATETIME NOT NULL,
  seconds_used SMALLINT NOT NULL CHECK (seconds_used BETWEEN 0 AND 120),
  PRIMARY KEY (quiz_id, learner_id, attempt_no, question_id),
  FOREIGN KEY (quiz_id, learner_id, attempt_no) REFERENCES Attempt(quiz_id, learner_id, attempt_no) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id, question_id) REFERENCES Quiz_Question(quiz_id, question_id),
  FOREIGN KEY (question_id, option_no) REFERENCES Answer_Option(question_id, option_no)
);

CREATE TABLE IF NOT EXISTS Study_Cart (
  learner_id INT NOT NULL,
  question_id INT NOT NULL,
  saved_at DATETIME NOT NULL,
  PRIMARY KEY (learner_id, question_id),
  FOREIGN KEY (learner_id) REFERENCES Learner(learner_id),
  FOREIGN KEY (question_id) REFERENCES Question(question_id)
);

CREATE TABLE IF NOT EXISTS Auth_Session (
  token_hash CHAR(64) PRIMARY KEY,
  learner_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (learner_id) REFERENCES Learner(learner_id) ON DELETE CASCADE
);
