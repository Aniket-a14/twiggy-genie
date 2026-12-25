import { AuthForm } from '@/components/auth-form';

export default async function Login({ searchParams }: PageProps) {
  return <AuthForm mode="login" next={(await searchParams).next} />;
}

interface PageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}
