const crypto = require('crypto');

const APP_SECRET = 'd9f2afcd11b568dd76eb57a895430fc5';
const WEBHOOK_URL = 'http://localhost:3001/webhook';
const REQUEST_COUNT = 25;

async function sendSpamRequests() {
  console.log(`Bắt đầu giả lập gửi ${REQUEST_COUNT} requests cùng lúc...`);
  
  const promises = [];
  
  for (let i = 1; i <= REQUEST_COUNT; i++) {
    const payload = JSON.stringify({
      object: 'page',
      entry: [{
        id: '122105616548695537',
        time: Date.now(),
        messaging: [{
          sender: { id: '999999999999' },
          recipient: { id: '122105616548695537' },
          timestamp: Date.now(),
          message: {
            mid: `mid.$${Date.now()}_${i}`,
            text: `Spam message #${i}`
          }
        }]
      }]
    });

    const signature = crypto.createHmac('sha256', APP_SECRET).update(payload).digest('hex');
    
    promises.push(
      fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-hub-signature-256': `sha256=${signature}`
        },
        body: payload
      }).then(() => console.log(`[Request ${i}] Gửi thành công!`))
        .catch(err => console.error(`[Request ${i}] Lỗi:`, err))
    );
  }

  await Promise.all(promises);
  console.log('Đã gửi xong! Bạn hãy mở log của core-service lên xem chữ vàng nhé!');
}

sendSpamRequests();
