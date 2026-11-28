import { mockAiResponse } from './mockResponses';

export const id = 'mock';
export const isConfigured = () => true;

export async function generate({ task, input }) {
  return JSON.stringify(mockAiResponse(task, input));
}
