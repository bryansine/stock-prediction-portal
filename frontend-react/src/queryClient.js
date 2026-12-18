import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000, // 2 minutes default freshness
      gcTime: 15 * 60 * 1000, // 15 minutes in memory
      refetchOnWindowFocus: false, // avoids surprise quota hits when switching browser tabs
      retry: (failureCount, error) => {
        const status = error?.response?.status
        if (status === 429 || status === 401 || status === 403 || status === 404) {
          return false
        }
        return failureCount < 1
      },
    },
  },
})