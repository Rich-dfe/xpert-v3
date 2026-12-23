import { redirect } from "next/navigation";

// The dashboard sends users to the login page if they are not signed in.
export default function Home() {
  redirect("/dashboard");
}
