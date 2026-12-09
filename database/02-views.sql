USE quizmaster;

CREATE OR REPLACE VIEW v_submitted_scores AS
SELECT a.quiz_id, a.learner_id, a.attempt_no,
       SUM(CASE WHEN o.is_correct = 1 THEN qq.points ELSE 0 END) AS earned_points,
       SUM(qq.points) AS possible_points,
       COUNT(*) AS question_count,
       COUNT(aa.option_no) AS answered_count,
       SUM(CASE WHEN o.is_correct = 1 THEN 1 ELSE 0 END) AS correct_count
FROM Attempt a
JOIN Quiz_Question qq ON qq.quiz_id = a.quiz_id
LEFT JOIN Attempt_Answer aa ON aa.quiz_id = a.quiz_id AND aa.learner_id = a.learner_id
                            AND aa.attempt_no = a.attempt_no AND aa.question_id = qq.question_id
LEFT JOIN Answer_Option o ON o.question_id = aa.question_id AND o.option_no = aa.option_no
WHERE a.status = 'SUBMITTED'
GROUP BY a.quiz_id, a.learner_id, a.attempt_no;

CREATE OR REPLACE VIEW v_quiz_activity AS
SELECT q.quiz_id, q.quiz_code, COUNT(a.attempt_no) AS attempt_count,
       SUM(CASE WHEN a.status = 'SUBMITTED' THEN 1 ELSE 0 END) AS submitted_count
FROM Quiz q
LEFT JOIN Attempt a ON a.quiz_id = q.quiz_id
GROUP BY q.quiz_id, q.quiz_code;
