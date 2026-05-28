import { Suspense } from 'react';

import { AuthForm } from '@/components/AuthForm';

export default function SignupPage() {
  return (
    <div className="auth-wrap">
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </div>
  );
}
