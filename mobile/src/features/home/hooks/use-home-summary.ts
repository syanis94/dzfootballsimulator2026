import { useQuery } from '@tanstack/react-query';

import { getHomeSummary } from '@/features/home/api/home-service';

export function useHomeSummary() {
  return useQuery({
    queryKey: ['home-summary'],
    queryFn: getHomeSummary,
  });
}
