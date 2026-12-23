'use client';
import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { useSignInPrompt } from './SignInPrompt';
import { Button } from './ui/Button';
import { EmptyState } from './ui/States';

export function SignedOutState({ title, description, icon }: { title: string; description: string; icon?: ReactNode }) {
  const { openSignIn } = useSignInPrompt();
  return <EmptyState icon={icon ?? <Lock aria-hidden className="size-6" />} title={title} description={description} action={<Button onClick={() => openSignIn(description)}>Sign in</Button>} />;
}
