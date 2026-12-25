import { AuthForm } from '@/components/auth-form';

export default async function Signup({ searchParams }: PageProps) {
  return <AuthForm mode="register" next={(await searchParams).next} />;
}

interface PageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}
