import { legalRoute } from '@/client/features/legal/legal-route';

const route = legalRoute('privacy', '/privacy-policy');

export const generateMetadata = route.generateMetadata;
export default route.Page;
