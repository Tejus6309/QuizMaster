-- Optional fictional dataset for the DBMS assignment and Workbench reports.

-- These learners are report fixtures and have no usable login password.

USE quizmaster;

INSERT INTO Category (category_id, category_name) VALUES
  (10001, 'Demo Science'),
  (10002, 'Demo History'),
  (10003, 'Demo Geography'),
  (10004, 'Demo Mixed')
ON DUPLICATE KEY UPDATE category_id = Category.category_id;

INSERT INTO Learner (learner_id, full_name, email, registered_on, password_hash) VALUES
  (10001, 'Fixture Learner 1', 'fixture-1@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'),
  (10002, 'Fixture Learner 2', 'fixture-2@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'),
  (10003, 'Fixture Learner 3', 'fixture-3@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'),
  (10004, 'Fixture Learner 4', 'fixture-4@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'),
  (10005, 'Fixture Learner 5', 'fixture-5@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000'),
  (10006, 'Fixture Learner 6', 'fixture-6@example.invalid', '2026-01-01', '00000000000000000000000000000000:00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000')
ON DUPLICATE KEY UPDATE learner_id = Learner.learner_id;

INSERT INTO Quiz (quiz_id, quiz_code, category_id, title, timer_sec_per_item, quiz_mode, status) VALUES
  (10001, 'SC-01', 10001, 'Science Sprint', 20, 'CURATED', 'PUBLISHED'),
  (10002, 'HS-01', 10002, 'History Round', 25, 'ONLINE', 'PUBLISHED'),
  (10003, 'GE-01', 10003, 'Geography Review', 15, 'CART', 'PUBLISHED'),
  (10004, 'CU-DRAFT', 10004, 'Custom Draft', 20, 'CUSTOM', 'DRAFT'),
  (10005, 'MX-OLD', 10004, 'Retired Mixed Set', 30, 'CURATED', 'RETIRED')
ON DUPLICATE KEY UPDATE quiz_id = Quiz.quiz_id;

INSERT INTO Question (question_id, category_id, prompt_text, explanation, source_type, owner_learner_id, difficulty, public_id, catalog_key) VALUES
  (10001, 10001, 'Which gas do plants absorb for photosynthesis?', 'Correct answer: Carbon dioxide', 'CURATED', NULL, 'EASY', 'fixture-question-1', '2e44eced48350889b27d77a136fad74ae8e64a2fa475c1359d366ae3699baeaf'),
  (10002, 10001, 'What is the chemical symbol for iron?', 'Correct answer: Fe', 'CURATED', NULL, 'MEDIUM', 'fixture-question-2', 'b3c6650011bf6505d9b5958266cf779101fe11955aad99ea920434834ad1b833'),
  (10003, 10001, 'What carries sound in ordinary air?', 'Correct answer: Pressure waves', 'CURATED', NULL, 'HARD', 'fixture-question-3', '44794e150a5edf1851b7313f2e4041877e0c65d405a6bc64b187d3ff943ca89e'),
  (10004, 10001, 'How many chambers does a human heart have?', 'Correct answer: Four', 'CURATED', NULL, 'EASY', 'fixture-question-4', '46610e832c64a15fa696daad169e11aed1a6fffe6de2e27317b3e7cb13821257'),
  (10005, 10002, 'Which civilization built Machu Picchu?', 'Correct answer: Inca', 'OPENTDB', NULL, 'MEDIUM', 'fixture-question-5', '39234f73086ecd617fef4b24be5fd231632eb2d60bbeb50a423f75b1290f770b'),
  (10006, 10002, 'In which century did the printing press spread across Europe?', 'Correct answer: Fifteenth', 'OPENTDB', NULL, 'HARD', 'fixture-question-6', 'cd2c2d711415a2890750988e022af92f418caf4e129878f049f9be1096130a30'),
  (10007, 10002, 'Which writing system was used in ancient Egypt?', 'Correct answer: Hieroglyphs', 'OPENTDB', NULL, 'EASY', 'fixture-question-7', '1c5dc1fa24ca9d0466976a28a90fd842c0ec18a55700f3b614ecc9731860e858'),
  (10008, 10002, 'Which European city hosted the original Olympic Games in 1896?', 'Correct answer: Athens', 'OPENTDB', NULL, 'MEDIUM', 'fixture-question-8', '1170b3f88a6f4effbe21adc4248f1857d246958ec147861e4ba74724be8b7f26'),
  (10009, 10003, 'Which ocean borders both Asia and Australia?', 'Correct answer: Pacific', 'CURATED', NULL, 'HARD', 'fixture-question-9', 'e4b02e2d078c09cfa79c36562d3a69d73b33dba1117b4282a52fd782b2412d49'),
  (10010, 10003, 'Which continent contains the Andes?', 'Correct answer: South America', 'CURATED', NULL, 'EASY', 'fixture-question-10', '0752ef9274ab4091d0ef5eae0d653ea371d7438ee5a7762fa509a29a47cd6cbf'),
  (10011, 10003, 'Which country contains the city of Kyoto?', 'Correct answer: Japan', 'CURATED', NULL, 'MEDIUM', 'fixture-question-11', 'a28d86633ac85d4f084cb9bd651ae18a3b859e7e13f12d4de1c8f0eda8b9ec09'),
  (10012, 10004, 'Which integer is the smallest positive prime?', 'Correct answer: 2', 'CUSTOM', 10004, 'HARD', 'fixture-question-12', '77e05d54d6eaf2d9c86db3a22d5edec3c4def1152b4654bba0a89a8c65af30a2')
ON DUPLICATE KEY UPDATE question_id = Question.question_id;

INSERT INTO Answer_Option (question_id, option_no, option_text, is_correct) VALUES
  (10001, 1, 'Carbon dioxide', 1),
  (10001, 2, 'Helium', 0),
  (10001, 3, 'Oxygen', 0),
  (10002, 1, 'Fe', 1),
  (10002, 2, 'Ir', 0),
  (10002, 3, 'In', 0),
  (10003, 1, 'Pressure waves', 1),
  (10003, 2, 'Light waves', 0),
  (10003, 3, 'Electric current', 0),
  (10004, 1, 'Four', 1),
  (10004, 2, 'Two', 0),
  (10004, 3, 'Six', 0),
  (10005, 1, 'Inca', 1),
  (10005, 2, 'Roman', 0),
  (10005, 3, 'Minoan', 0),
  (10006, 1, 'Fifteenth', 1),
  (10006, 2, 'Twelfth', 0),
  (10006, 3, 'Nineteenth', 0),
  (10007, 1, 'Hieroglyphs', 1),
  (10007, 2, 'Morse code', 0),
  (10007, 3, 'Braille', 0),
  (10008, 1, 'Athens', 1),
  (10008, 2, 'Paris', 0),
  (10008, 3, 'London', 0),
  (10008, 4, 'Dublin', 0),
  (10009, 1, 'Pacific', 1),
  (10009, 2, 'Arctic', 0),
  (10009, 3, 'Atlantic', 0),
  (10010, 1, 'South America', 1),
  (10010, 2, 'Africa', 0),
  (10010, 3, 'Asia', 0),
  (10011, 1, 'Japan', 1),
  (10011, 2, 'Peru', 0),
  (10012, 1, '2', 1),
  (10012, 2, '1', 0),
  (10012, 3, '4', 0)
ON DUPLICATE KEY UPDATE question_id = Answer_Option.question_id;

INSERT INTO Quiz_Question (quiz_id, question_id, position_no, points) VALUES
  (10001, 10001, 1, 1),
  (10001, 10002, 2, 2),
  (10001, 10003, 3, 1),
  (10001, 10004, 4, 1),
  (10002, 10005, 1, 1),
  (10002, 10006, 2, 2),
  (10002, 10001, 3, 1),
  (10002, 10007, 4, 1),
  (10003, 10009, 1, 1),
  (10003, 10010, 2, 2),
  (10003, 10011, 3, 1),
  (10004, 10012, 1, 1),
  (10004, 10004, 2, 2),
  (10005, 10008, 1, 1),
  (10005, 10010, 2, 2)
ON DUPLICATE KEY UPDATE quiz_id = Quiz_Question.quiz_id;

INSERT INTO Attempt (quiz_id, learner_id, attempt_no, started_at, submitted_at, status, client_run_id) VALUES
  (10001, 10001, 1, '2026-01-01 13:00:00', '2026-01-01 13:00:25', 'SUBMITTED', '59e90000-0000-4000-8000-000000000001'),
  (10001, 10001, 2, '2026-01-02 13:00:00', '2026-01-02 13:00:26', 'SUBMITTED', '59e90000-0000-4000-8000-000000000002'),
  (10001, 10002, 1, '2026-01-03 13:00:00', '2026-01-03 13:00:27', 'SUBMITTED', '59e90000-0000-4000-8000-000000000003'),
  (10001, 10003, 1, '2026-01-04 13:00:00', NULL, 'ABANDONED', '59e90000-0000-4000-8000-000000000004'),
  (10001, 10004, 1, '2026-01-05 13:00:00', NULL, 'OPEN', '59e90000-0000-4000-8000-000000000005'),
  (10001, 10005, 1, '2026-01-06 13:00:00', '2026-01-06 13:00:30', 'SUBMITTED', '59e90000-0000-4000-8000-000000000006'),
  (10002, 10001, 1, '2026-01-07 13:00:00', '2026-01-07 13:00:31', 'SUBMITTED', '59e90000-0000-4000-8000-000000000007'),
  (10002, 10002, 1, '2026-01-08 13:00:00', '2026-01-08 13:00:32', 'SUBMITTED', '59e90000-0000-4000-8000-000000000008'),
  (10002, 10003, 1, '2026-01-09 13:00:00', '2026-01-09 13:00:33', 'SUBMITTED', '59e90000-0000-4000-8000-000000000009'),
  (10003, 10002, 1, '2026-01-10 13:00:00', NULL, 'ABANDONED', '59e90000-0000-4000-8000-000000000010'),
  (10003, 10003, 1, '2026-01-11 13:00:00', NULL, 'ABANDONED', '59e90000-0000-4000-8000-000000000011'),
  (10003, 10005, 1, '2026-01-12 13:00:00', NULL, 'ABANDONED', '59e90000-0000-4000-8000-000000000012')
ON DUPLICATE KEY UPDATE quiz_id = Attempt.quiz_id;

INSERT INTO Attempt_Answer (quiz_id, learner_id, attempt_no, question_id, option_no, answered_at, seconds_used) VALUES
  (10001, 10001, 1, 10001, 1, '2026-01-01 13:00:05', 5),
  (10001, 10001, 1, 10002, 2, '2026-01-01 13:00:10', 6),
  (10001, 10001, 1, 10003, 1, '2026-01-01 13:00:15', 7),
  (10001, 10001, 2, 10001, 1, '2026-01-02 13:00:05', 5),
  (10001, 10001, 2, 10002, 2, '2026-01-02 13:00:10', 6),
  (10001, 10001, 2, 10004, 1, '2026-01-02 13:00:15', 7),
  (10001, 10002, 1, 10001, 1, '2026-01-03 13:00:05', 5),
  (10001, 10002, 1, 10003, 2, '2026-01-03 13:00:10', 6),
  (10001, 10002, 1, 10004, 1, '2026-01-03 13:00:15', 7),
  (10001, 10004, 1, 10001, 1, '2026-01-05 13:00:05', 5),
  (10001, 10005, 1, 10001, 1, '2026-01-06 13:00:05', 5),
  (10001, 10005, 1, 10002, 2, '2026-01-06 13:00:10', 6),
  (10002, 10001, 1, 10005, 1, '2026-01-07 13:00:05', 5),
  (10002, 10001, 1, 10006, 2, '2026-01-07 13:00:10', 6),
  (10002, 10002, 1, 10005, 1, '2026-01-08 13:00:05', 5),
  (10002, 10002, 1, 10006, 2, '2026-01-08 13:00:10', 6)
ON DUPLICATE KEY UPDATE quiz_id = Attempt_Answer.quiz_id;

INSERT INTO Study_Cart (learner_id, question_id, saved_at) VALUES
  (10001, 10002, '2026-01-13 09:00:00'),
  (10002, 10002, '2026-01-13 09:00:00'),
  (10002, 10007, '2026-01-13 09:00:00'),
  (10003, 10009, '2026-01-13 09:00:00'),
  (10004, 10012, '2026-01-13 09:00:00'),
  (10005, 10001, '2026-01-13 09:00:00')
ON DUPLICATE KEY UPDATE learner_id = Study_Cart.learner_id;
