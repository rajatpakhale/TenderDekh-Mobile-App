'use client';
import { useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useToggleTrack } from '@/lib/queries';
import { useSignInPrompt } from './SignInPrompt';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { useToast } from './ui/Toast';
import { cn } from './ui/cn';

export function TrackButton({ tenderId, tracked, inPipeline, tourTarget, size = 'md' }: { tenderId: string; tracked: boolean; inPipeline: boolean; tourTarget?: boolean; size?: 'md' | 'lg' }) {
  const toggle = useToggleTrack();
  const toast = useToast();
  const { requireAuth } = useSignInPrompt();
  const [confirm, setConfirm] = useState(false);

  const run = () =>
    toggle.mutate(tenderId, {
      onSuccess: (r) => toast(r.tracked ? 'Tracked. You can find it under Tracked.' : inPipeline ? 'Removed from Tracked and your bid pipeline.' : 'Removed from Tracked.'),
      onError: (e) => toast(e.message, 'error'),
    });

  const onClick = () =>
    requireAuth('Sign in to track tenders and find them later in Tracked.', () => {
      if (tracked && inPipeline) setConfirm(true);
      else run();
    });

  return (
    <>
      <Button
        variant="secondary"
        size={size}
        aria-pressed={tracked}
        loading={toggle.isPending}
        onClick={onClick}
        data-tour={tourTarget ? 'track-action' : undefined}
        className={cn(tracked && 'border-secondary-light bg-secondary-lightest text-secondary-dark hover:bg-secondary-lighter')}
        leadingIcon={tracked ? <BookmarkCheck aria-hidden className="size-4" /> : <Bookmark aria-hidden className="size-4" />}
      >
        {tracked ? 'Tracked' : 'Track'}
      </Button>
      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Stop tracking this tender?" description="This tender is in your bid pipeline. Untracking it also removes it from the pipeline.">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={() => setConfirm(false)}>Keep tracking</Button>
          <Button variant="destructive" onClick={() => { setConfirm(false); run(); }}>Untrack and remove</Button>
        </div>
      </Dialog>
    </>
  );
}
