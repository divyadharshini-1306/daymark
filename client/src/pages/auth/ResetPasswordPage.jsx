import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button, Input } from '../../components/ui';
import api from '../../lib/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      token: params.get('token') || '',
      password: '',
      confirmPassword: '',
    },
  });

  const pw = watch('password');

  const onSubmit = async (values) => {
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        token: values.token,
        password: values.password,
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="All existing sessions will be signed out after resetting."
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      }
    >
      {done ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-status-success font-medium">
            Your password has been updated.
          </p>
          <Link to="/login">
            <Button className="w-full">Sign In with New Password</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {error && (
            <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3 py-2 text-xs text-status-danger">
              {error}
            </div>
          )}

          <Input
            label="Reset token"
            leftIcon={KeyRound}
            placeholder="Paste reset token"
            error={errors.token?.message}
            {...register('token', { required: 'Reset token is required.' })}
          />

          <Input
            label="New password"
            type="password"
            leftIcon={Lock}
            placeholder="Min 8 chars, upper, lower & number"
            error={errors.password?.message}
            {...register('password', {
              required: 'Password is required.',
              minLength: { value: 8, message: 'At least 8 characters.' },
              pattern: {
                value: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,
                message: 'Include uppercase, lowercase, and a number.',
              },
            })}
          />

          <Input
            label="Confirm new password"
            type="password"
            leftIcon={Lock}
            error={errors.confirmPassword?.message}
            {...register('confirmPassword', {
              validate: (v) => v === pw || 'Passwords do not match.',
            })}
          />

          <Button type="submit" className="w-full" loading={loading}>
            Reset Password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
