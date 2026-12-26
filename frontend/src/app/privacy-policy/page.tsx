import { redirect } from "next/navigation";

// Keep the commonly used /privacy-policy URL pointing to the canonical policy.
export default function PrivacyPolicyAliasPage() {
  redirect("/privacy");
}
