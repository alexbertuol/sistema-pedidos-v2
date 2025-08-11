import { useQuery } from "@tanstack/react-query";
import { OrderStats } from "@shared/schema";

export function useStats() {
  return useQuery({
    queryKey: ["/api/stats"],
    queryFn: async (): Promise<OrderStats> => {
      const response = await fetch("/api/stats");
      if (!response.ok) {
        throw new Error("Failed to fetch statistics");
      }
      return response.json();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    refetchIntervalInBackground: false,
  });
}

export function useMonthlyStats(year: number, month: number) {
  return useQuery({
    queryKey: ["/api/stats", year, month],
    queryFn: async (): Promise<OrderStats> => {
      const response = await fetch(`/api/stats/${year}/${month}`);
      if (!response.ok) {
        throw new Error("Failed to fetch monthly statistics");
      }
      return response.json();
    },
  });
}
