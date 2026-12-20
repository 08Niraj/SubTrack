import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchSubscriptionById, updateSubscription } from '../api/subscriptions.api.js';
import { ErrorAlert } from '../components/common/ErrorAlert.jsx';
import { LoadingSpinner } from '../components/common/LoadingSpinner.jsx';
import { useToast } from '../components/common/Toast.jsx';
import { SubscriptionForm } from '../components/subscriptions/SubscriptionForm.jsx';
import { getApiErrorMessage } from '../utils/formatters.js';

export function EditSubscriptionPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchSubscriptionById(id);
      setSubscription(data);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, 'Unable to load subscription details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    setSubmitError('');
    try {
      const updated = await updateSubscription(id, payload);
      showToast(`"${updated.name}" updated successfully.`);
      navigate(`/subscriptions/${updated.id}`);
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Failed to update subscription.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <LoadingSpinner label="Loading subscription..." />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Link
          to="/subscriptions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Subscriptions
        </Link>
        <ErrorAlert message={loadError} onRetry={loadSubscription} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        to={`/subscriptions/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Details
      </Link>

      <div className="card p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900">Edit {subscription.name}</h2>
          <p className="mt-1 text-sm text-slate-500">
            Update billing details, reminder window, or payment label. Use status actions on the
            details page to pause, resume, or cancel tracking.
          </p>
        </div>

        <SubscriptionForm
          initialValues={subscription}
          isEdit
          submitting={submitting}
          error={submitError}
          onSubmit={handleSubmit}
          onCancel={() => navigate(`/subscriptions/${id}`)}
        />
      </div>
    </div>
  );
}
