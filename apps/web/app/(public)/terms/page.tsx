import { legalRoute } from '@/client/features/legal/legal-route';

const route = legalRoute('terms', '/terms');

export const generateMetadata = route.generateMetadata;
export default route.Page;
