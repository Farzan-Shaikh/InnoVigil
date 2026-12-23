// Vercel function: POST /api/enquiry. Every other method gets 405 from the platform.
// The logic is in server/enquiry/, because each file in api/ becomes its own function.
import { createEnquiryHandler } from '../server/enquiry/handler.js';

export const POST = createEnquiryHandler();
