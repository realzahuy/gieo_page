import { legalRoute } from '@/client/features/legal/legal-route';

const route = legalRoute('rules', '/rules');

export const generateMetadata = route.generateMetadata;
export default route.Page;
