import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { Button, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const passwordVal = watch('password');

  const onSubmit = async (values) => {
    setServerError('');
    setSubmitting(true);
    try {
      const data = await registerUser({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        acceptTerms: values.acceptTerms,
      });
      // Pass dev verification token via state so user can optionally test email verification on localhost
      navigate('/onboarding', {
        replace: true,
        state: { devVerificationToken: data.devVerificationToken },
      });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start tracking goals, habits, and reflections in a calm space."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div className="rounded-md border border-status-danger/30 bg-status-danger-soft px-3 py-2 text-xs text-status-danger">
            {serverError}
          </div>
        )}

        <Input
          label="Full name"
          leftIcon={User}
          placeholder="Your full name"
          error={errors.fullName?.message}
          {...register('fullName', {
            required: 'Full name is required.',
            minLength: { value: 2, message: 'Enter at least 2 characters.' },
          })}
        />

        <Input
          label="Email"
          type="email"
          leftIcon={Mail}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email', {
            required: 'Email is required.',
            pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address.' },
          })}
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          leftIcon={Lock}
          placeholder="Min 8 chars, upper, lower & number"
          error={errors.password?.message}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="p-1 text-text-muted hover:text-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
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
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          leftIcon={Lock}
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', {
            required: 'Please confirm your password.',
            validate: (v) => v === passwordVal || 'Passwords do not match.',
          })}
        />

        <div className="space-y-1">
          <label className="flex items-start gap-2 text-xs text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 h-3.5 w-3.5 accent-primary"
              {...register('acceptTerms', {
                required: 'Please accept the terms to continue.',
              })}
            />
            <span>
              I agree to the terms of use and understand my data is stored locally in MongoDB.
            </span>
          </label>
          {errors.acceptTerms && (
            <p className="text-xs text-status-danger">{errors.acceptTerms.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          Create Account
        </Button>
      </form>
    </AuthLayout>
  );
}
