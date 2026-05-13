import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../services/authAPI';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { HiOutlineMail, HiOutlineArrowLeft, HiOutlineCheckCircle } from 'react-icons/hi';

export default function ForgotPassword() {
  const [email, setEmail]         = useState('');
  const [message, setMessage]     = useState('');
  const [error, setError]         = useState('');
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword({ email });
      setMessage(data.message);
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-luxury-dark via-luxury-darker to-luxury-soft">
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gold-400">GoldChain</h1>
          <p className="text-gray-300 mt-2">Reset your password</p>
        </div>

        {submitted ? (
          <div className="text-center space-y-4">
            <HiOutlineCheckCircle className="text-green-400 text-5xl mx-auto" />
            <p className="text-green-400 font-medium">{message}</p>
            <p className="text-gray-400 text-sm">
              Check your inbox for the reset link. It expires in <span className="text-white font-medium">15 minutes</span>.
            </p>
            <Link
              to="/login"
              className="text-gold-400 hover:underline flex items-center justify-center gap-1 text-sm mt-4"
            >
              <HiOutlineArrowLeft /> Back to login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-gray-400 text-sm text-center mb-6">
              Enter your email and we'll send you a reset link.
            </p>
            <div className="relative">
              <HiOutlineMail className="absolute left-3 top-3.5 text-gray-400" />
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 bg-white/10 border-white/30 text-white placeholder-gray-400"
                required
              />
            </div>

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <Button
              disabled={loading}
              className="w-full py-3 bg-gold-500 hover:bg-gold-600 text-white font-bold"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </Button>

            <div className="text-center pt-2">
              <Link
                to="/login"
                className="text-gold-400 hover:underline flex items-center justify-center gap-1 text-sm"
              >
                <HiOutlineArrowLeft /> Back to login
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}