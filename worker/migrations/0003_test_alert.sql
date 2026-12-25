-- 시험 알림 부탁. 발송기가 가져가면 test_pending을 지운다
ALTER TABLE subs ADD COLUMN test_at INTEGER;
ALTER TABLE subs ADD COLUMN test_pending INTEGER NOT NULL DEFAULT 0;
