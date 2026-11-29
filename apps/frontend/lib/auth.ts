import { getApiBaseUrl, getApiErrorMessage } from "@/lib/api";

export type RegistrationInput = {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
};

/** Creates a standard viewer account. Authentication is handled by NextAuth afterwards. */
export async function register(input: RegistrationInput): Promise<void> {
  const response = await fetch(`${getApiBaseUrl()}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(
      await getApiErrorMessage(
        response,
        "Impossible de créer le compte. Réessayez dans quelques instants.",
      ),
    );
  }
}
