import { redirectIfLoggedIn } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export default async function SignupPage() {
  await redirectIfLoggedIn();
  return <AuthForm mode="signup" />;
}
