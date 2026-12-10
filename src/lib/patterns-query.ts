import { listPatterns } from './patterns.functions';

export const collectionQuery = { queryKey: ['patterns'], queryFn: () => listPatterns() };
