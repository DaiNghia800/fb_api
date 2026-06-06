export interface NormalizedEvent {
  event_id: string;        // unique ID để dedup
  event_type: 'comment' | 'message';
  page_id: string;
  user_id: string;
  content: string;
  post_id?: string;        // chỉ có với comment
  comment_id?: string;     // chỉ có với comment
  raw_payload: object;     // payload gốc để debug
  received_at: string;     // ISO timestamp
}

export function normalizeEvent(payload: any): NormalizedEvent[] {
  const events: NormalizedEvent[] = [];
  const received_at = new Date().toISOString();

  if (payload.object === 'page' && payload.entry) {
    for (const entry of payload.entry) {
      const page_id = entry.id;
      
      // Handle messages
      if (entry.messaging) {
        for (const messagingEvent of entry.messaging) {
          if (messagingEvent.message) {
            events.push({
              event_id: messagingEvent.message.mid,
              event_type: 'message',
              page_id: page_id,
              user_id: messagingEvent.sender.id,
              content: messagingEvent.message.text,
              raw_payload: messagingEvent,
              received_at
            });
          }
        }
      }
      
      // Handle comments (feed changes)
      if (entry.changes) {
        for (const change of entry.changes) {
          if (change.field === 'feed' && change.value.item === 'comment' && change.value.verb === 'add') {
            events.push({
              event_id: change.value.comment_id, // comment_id is unique enough for event_id
              event_type: 'comment',
              page_id: page_id,
              user_id: change.value.from.id,
              content: change.value.message,
              post_id: change.value.post_id,
              comment_id: change.value.comment_id,
              raw_payload: change,
              received_at
            });
          }
        }
      }
    }
  }

  return events;
}
