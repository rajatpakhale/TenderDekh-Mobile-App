/**
 * DEMO-ONLY: the static artifact build of the mobile app uses the web demo's in-browser mock API
 * (labelled sample tenders, state kept in localStorage). Swapped in for src/api.ts by metro.config.js
 * when TD_DEMO=1. The real app never imports this file.
 */
export { api, ApiError, NetworkError, isUnauthenticated } from '../../web/demo/mock-api';
export const API_URL = 'in-browser demo';
