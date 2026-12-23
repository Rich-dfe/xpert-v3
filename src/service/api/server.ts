import { auth } from "@/auth";
import { redirect } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL!;

export async function serverFetch<T>(
  path: string,
  options: RequestInit = {},
  suppliedIdToken?: string
): Promise<T> {

  const session = suppliedIdToken
    ? null
    : await auth();

  const idToken =
    suppliedIdToken ??
    session?.idToken;

  const headers = {
    "Content-Type": "application/json",

    ...(idToken && {
      Authorization: `Bearer ${idToken}`,
    }),

    ...options.headers,
  };

  const response =
    await fetch(
      `${API_URL}${path}`,
      {
        ...options,
        headers,
      }
    );

  //console.log("#### RESPONSE", response);

  // Session has expired, so send the user to sign in again.
  // A supplied token means the user is part way through signing in, so let that show as an error.
  if (response.status === 401 && !suppliedIdToken) {
    redirect("/login");
  }

  if (!response.ok) {
    const message =
      await response.text();

    throw new Error(
      message ||
      "API request failed"
    );
  }

  return response.json() as Promise<T>;
}