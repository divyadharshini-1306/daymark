import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button, Input } from '../../components/ui';
import api from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { refreshUser } = useAuth();
  const [token, setToken] = useState(params.get('token') || '');
  const [state, setState] = useState({ status: 'idle', message: '' });

  const verify = async (tok) => {
    setState({ status: 'loading', message: '' });
    try {
      await api.post('/auth/verify-email', { token: tok });
      await refreshUser();
      setState({ status: 'success', message: 'Email address verified.' });
    } catch (err) {
      setState({ status: 'error', message: err.message });
    }
  };

  useEffect(() => {
    const initial = params.get('token');
    if (initial) verify(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="Confirm your email address using the verification token."
      footer={
        <Link to="/" className="font-medium text-primary hover:underline">
          Go to Dashboard
        </Link>
      }
    >
      {state.status === 'success' ? (
        <div className="space-y-4 text-center py-2">
          <CheckCircle2 className="mx-auto h-10 w-10 text-status-success" />
          <p className="text-sm font-medium text-text">{state.message}</p>
          <Link to="/">
            <Button className="w-full">Continue to Daymark</Button>
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify(token);
          }}
          className="space-y-4"
        >
          {state.status === 'error' && (
            <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3 py-2 text-xs text-status-danger">
              {state.message}
            </div>
          )}
          <Input
            label="Verification token"
            leftIcon={KeyRound}
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste verification token"
          />
          <Button type="submit" className="w-full" loading={state.status === 'loading'}>
            Verify Email
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
