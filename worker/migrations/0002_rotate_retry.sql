-- 새 코드를 받다가 응답이 끊겨도, 옛 코드·옛 열쇠와 새 열쇠를 모두 아는 기기가 다시 물어보면 답해 준다
ALTER TABLE subs ADD COLUMN prev_hash TEXT;
