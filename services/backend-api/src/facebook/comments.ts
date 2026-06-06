import fbClient from './client';
import { facebookCircuitBreaker } from '../circuitBreaker';

export const getComments = async (postId: string) => {
  return facebookCircuitBreaker.execute(async () => {
    const response = await fbClient.get(`/${postId}/comments`);
    return response.data;
  });
};

export const createComment = async (postId: string, message: string) => {
  return facebookCircuitBreaker.execute(async () => {
    const response = await fbClient.post(`/${postId}/comments`, {
      message,
    });
    return response.data;
  });
};
