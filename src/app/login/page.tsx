import { redirectIfLoggedIn } from "@/lib/auth";
import { AuthForm } from "@/components/auth-form";

export default async function LoginPage() {
  await redirectIfLoggedIn();
  return <AuthForm mode="login" />;
}
