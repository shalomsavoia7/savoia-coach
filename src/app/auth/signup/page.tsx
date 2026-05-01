import { Suspense } from 'react';
import SignupClient from './SignupClient';
import { Loader2 } from 'lucide-react';

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="card text-center">
          <Loader2 className="w-8 h-8 text-brand animate-spin mx-auto" />
        </div>
      }
    >
      <SignupClient />
    </Suspense>
  );
}
