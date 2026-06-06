CREATE TABLE IF NOT EXISTS idempotency_keys (
    command_id VARCHAR(100) PRIMARY KEY,
    processed_at TIMESTAMP DEFAULT NOW(),
    status VARCHAR(20)
);

CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    comment_id VARCHAR(100) UNIQUE,
    post_id VARCHAR(100),
    message TEXT,
    intent VARCHAR(50),
    sentiment VARCHAR(20),
    status VARCHAR(20) DEFAULT 'received',
    created_at TIMESTAMP DEFAULT NOW()
);
