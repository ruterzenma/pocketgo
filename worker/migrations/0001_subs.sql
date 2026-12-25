-- 이름·이메일·IP는 저장하지 않는다. 시각은 밀리초.
CREATE TABLE subs (
  topic TEXT PRIMARY KEY,
  edit_key_hash TEXT NOT NULL,
  prefs TEXT NOT NULL,
  star_only INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  -- 90일 동안 앱을 열지 않아 안내를 시작한 시각. 14일 뒤 지운다
  notice_at INTEGER
);
