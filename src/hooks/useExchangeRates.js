import { useQuery } from "@tanstack/react-query";

export function useExchangeRates() {
  const { data = { euroToPln: 0, plnToEur: 0 } } = useQuery({
    queryKey: ["exchangeRates"],
    queryFn: async () => {
      const response = await fetch(
        "https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json",
      );

      if (!response.ok) {
        throw new Error("Błąd pobierania kursu z NBP");
      }

      const jsonData = await response.json();

      if (jsonData?.rates?.[0]?.mid) {
        const midRate = jsonData.rates[0].mid;
        return {
          euroToPln: midRate,
          plnToEur: 1 / midRate,
        };
      }

      throw new Error("Nieprawidłowy format danych z NBP");
    },
    staleTime: 1000 * 60 * 60 * 12,
    retry: 2,
  });

  return data;
}
