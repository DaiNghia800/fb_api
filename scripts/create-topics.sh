#!/bin/bash

# Wait for Kafka to be ready
echo "Waiting for Kafka to be ready..."
sleep 10

# Create topics
topics=("raw_events" "reply_commands" "send_failed" "send_retry" "dead_letter")

for topic in "${topics[@]}"; do
  echo "Creating topic: $topic"
  kafka-topics --create --if-not-exists --bootstrap-server kafka:9092 --partitions 1 --replication-factor 1 --topic $topic
done

echo "Topics created successfully."
