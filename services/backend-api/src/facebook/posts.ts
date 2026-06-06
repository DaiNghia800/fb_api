import fbClient from './client';
import { config } from '../config';
import { facebookCircuitBreaker } from '../circuitBreaker';

export const getPosts = async () => {
  return facebookCircuitBreaker.execute(async () => {
    const response = await fbClient.get(`/${config.pageId}/posts`, {
      params: {
        fields: 'id,message,created_time',
      },
    });
    return response.data;
  });
};

export const createPost = async (message: string) => {
  return facebookCircuitBreaker.execute(async () => {
    const response = await fbClient.post(`/${config.pageId}/feed`, {
      message,
    });
    return response.data;
  });
};
