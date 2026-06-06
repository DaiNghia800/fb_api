Tôi đang xây dựng một hệ thống phân tán quản lý Facebook Page với kiến trúc microservices + Kafka.

Ngôn ngữ: Node.js (TypeScript) cho tất cả service.
Database: PostgreSQL.
Message broker: Apache Kafka.
Monitoring: Prometheus + Alertmanager.
Container: Docker + Docker Compose.

Cấu trúc thư mục gốc:
fb_api/
├── docker-compose.yml
├── prometheus/
│   ├── prometheus.yml
│   └── alert.rules.yml
├── alertmanager/
│   └── alertmanager.yml
└── services/
    ├── backend-api/        (port 3000)
    ├── webhook-service/    (port 3001)
    ├── core-service/       (port 3002)
    └── retry-service/      (port 3003)

Mỗi service là một Node.js project độc lập có package.json riêng.
Dùng kafkajs cho Kafka, pg cho PostgreSQL, express cho HTTP server.