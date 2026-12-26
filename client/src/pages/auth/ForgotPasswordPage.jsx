import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button, Input } from '../../components/ui';
import api from '../../lib/api';

export function ForgotPasswordPage() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: '' } });

  const onSubmit = async (values) => {
    setError('');
    setStatus(null);
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', values);
      setStatus({
        message: res.data.message,
        devResetToken: res.data.data?.devResetToken,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your email address to generate a password reset token."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {error && (
          <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3 py-2 text-xs text-status-danger">
            {error}
          </div>
        )}
        {status && (
          <div className="rounded-md border border-accent/50 bg-primary-soft px-3 py-2.5 text-xs text-text space-y-2">
            <p>{status.message}</p>
            {status.devResetToken && (
              <div>
                <p className="font-medium text-primary">Localhost Dev Reset Link:</p>
                <Link
                  to={`/reset-password?token=${status.devResetToken}`}
                  className="break-all text-primary underline"
                >
                  Open reset password page →
                </Link>
              </div>
            )}
          </div>
        )}

        <Input
          label="Email"
          type="email"
          leftIcon={Mail}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', { required: 'Email is required.' })}
        />

        <Button type="submit" className="w-full" loading={loading}>
          Request Reset Token
        </Button>
      </form>
    </AuthLayout>
  );
}
