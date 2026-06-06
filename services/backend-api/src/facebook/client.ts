import axios from 'axios';
import { config } from '../config';

export class FacebookApiError extends Error {
  public code: number;

  constructor(code: number, message: string) {
    super(message);
    this.code = code;
    this.name = 'FacebookApiError';
  }
}

const fbClient = axios.create({
  baseURL: 'https://graph.facebook.com/v19.0',
});

// Interceptor for attaching access token and logging requests
fbClient.interceptors.request.use((req) => {
  req.params = req.params || {};
  req.params['access_token'] = config.pageAccessToken;
  
  (req as any).metadata = { startTime: Date.now() };
  console.log(`[Facebook API Request] ${req.method?.toUpperCase()} ${req.baseURL}${req.url}`);
  return req;
});

// Interceptor for logging response and handling errors
fbClient.interceptors.response.use(
  (response) => {
    const duration = Date.now() - (response.config as any).metadata.startTime;
    console.log(`[Facebook API Response] ${response.status} - Duration: ${duration}ms`);
    return response;
  },
  (error) => {
    const duration = error.config && (error.config as any).metadata 
      ? Date.now() - (error.config as any).metadata.startTime 
      : 'unknown';
    
    if (error.response) {
      console.error(`[Facebook API Error] ${error.response.status} - Duration: ${duration}ms`);
      const fbError = error.response.data?.error;
      const code = error.response.status;
      const message = fbError?.message || error.message || 'Unknown Facebook API Error';
      throw new FacebookApiError(code, message);
    } else {
      console.error(`[Facebook API Network Error] - Duration: ${duration}ms`, error.message);
      throw new FacebookApiError(500, error.message);
    }
  }
);

export default fbClient;
