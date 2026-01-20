export type BoiInterestResponse = {
  currentInterest: number;
  nextInterestDate?: string;
};

export async function fetchBoiBaseInterest(): Promise<BoiInterestResponse> {
  const res = await fetch("/api/boi/interest", {
    method: "GET",
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Proxy failed: ${res.status}`);
  }

  const data = (await res.json()) as BoiInterestResponse;

  if (typeof data.currentInterest !== "number") {
    throw new Error("Invalid response from BOI");
  }

  return data;
}
