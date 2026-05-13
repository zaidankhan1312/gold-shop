import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../../services/authAPI';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { HiOutlineLockClosed, HiOutlineArrowLeft } from 'react-icons/hi';

export default function ResetPassword() {
  const { token }                   = useParams();
  const navigate                    = useNavigate();
  const [newPassword, setNew]       = useState('');
  const [confirm, setConfirm]       = useState('');
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirm) return setError('Passwords do not match.');
    if (newPassword.length < 8)  return setError('Password must be at least 8 characters.');

    setLoading(true);
    try {
      await authAPI.resetPassword(token, { newPassword });
      navigate('/login', { state: { message: 'Password reset successfully! Please log in.' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-luxury-dark via-luxury-darker to-luxury-soft">
      <div className="w-full max-w-md bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">

        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gold-400">GoldChain</h1>
          <p className="text-gray-300 mt-2">Choose a new password</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-3 top-3.5 text-gray-400" />
            <Input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNew(e.target.value)}
              className="pl-10 bg-white/10 border-white/30 text-white placeholder-gray-400"
              required
            />
          </div>
          <div className="relative">
            <HiOutlineLockClosed className="absolute left-3 top-3.5 text-gray-400" />
            <Input
              type="password"
              placeholder="Confirm new password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="pl-10 bg-white/10 border-white/30 text-white placeholder-gray-400"
              required
            />
          </div>

          {error && <p className="text-red-400 text-sm text-center">{error}</p>}

          <Button
            disabled={loading}
            className="w-full py-3 bg-gold-500 hover:bg-gold-600 text-white font-bold"
          >
            {loading ? 'Resetting...' : 'Reset Password'}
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
      </div>
    </div>
  );
}