import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createSubscription } from '../api/subscriptions.api.js';
import { useToast } from '../components/common/Toast.jsx';
import { SubscriptionForm } from '../components/subscriptions/SubscriptionForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../utils/formatters.js';

export function AddSubscriptionPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(payload) {
    setSubmitting(true);
    setError('');
    try {
      const created = await createSubscription(payload);
      showToast(`"${created.name}" added to SubTrack.`);
      navigate(`/subscriptions/${created.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to add subscription.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to="/subscriptions"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Subscriptions
      </Link>

      <div className="card p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">New Subscription</h2>
          <p className="mt-1 text-sm text-slate-500">
            Enter your recurring service details. Leave next billing date blank to calculate it
            automatically.
          </p>
        </div>

        <SubscriptionForm
          defaultCurrency={user?.defaultCurrency || 'INR'}
          submitting={submitting}
          error={error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/subscriptions')}
        />
      </div>
    </div>
  );
}
