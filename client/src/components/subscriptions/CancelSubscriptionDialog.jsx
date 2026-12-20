import { useState } from 'react';
import { ConfirmDialog } from '../common/ConfirmDialog.jsx';

export function CancelSubscriptionDialog({ open, subscription, loading, onConfirm, onClose }) {
  const [note, setNote] = useState('');

  function handleConfirm() {
    onConfirm({ cancellationNote: note.trim(), confirmedExternalCancellation: true });
    setNote('');
  }

  function handleClose() {
    setNote('');
    onClose();
  }

  return (
    <ConfirmDialog
      open={open}
      variant="warning"
      title={`Mark "${subscription?.name || 'subscription'}" as cancelled?`}
      description="This records that you have cancelled this subscription directly with the provider and removes it from your active recurring expense totals."
      warning="Important: SubTrack does NOT cancel subscriptions at external providers. Please ensure you have cancelled directly with the service provider to avoid future charges."
      confirmLabel="Mark as Cancelled"
      cancelLabel="Keep Tracking"
      loading={loading}
      onConfirm={handleConfirm}
      onClose={handleClose}
    >
      <div>
        <label htmlFor="cancellation-note" className="label-text text-xs">
          Confirmation note <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input
          id="cancellation-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g., Cancelled on provider website, confirmation #1234"
          maxLength={300}
          className="input-field py-2 text-xs"
        />
      </div>
    </ConfirmDialog>
  );
}
