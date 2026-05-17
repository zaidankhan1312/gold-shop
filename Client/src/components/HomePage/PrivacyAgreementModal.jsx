import { useState } from 'react';
import { HiOutlineShieldCheck, HiOutlineExclamation } from 'react-icons/hi';

export default function PrivacyAgreementModal({ open, onAccept, onCancel, shopName }) {
  const [checked, setChecked] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-[#0e0b06] rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-5 border border-[#c9a84c]/20"
        style={{ animation: 'fadeUp 0.3s ease' }}>
        
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
            style={{ background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)' }}>
            <HiOutlineShieldCheck className="w-7 h-7 text-[#c9a84c]" />
          </div>
          <h2 className="text-xl font-bold text-white" style={{ fontFamily: '"Playfair Display", serif' }}>
            Price Agreement
          </h2>
          <p className="text-sm text-[#6b6040] mt-1">
            Please read and agree before placing your order with {shopName || 'this shop'}
          </p>
        </div>

        {/* Terms */}
        <div className="space-y-3 text-sm text-[#8b7340] leading-relaxed"
          style={{ fontFamily: 'sans-serif' }}>
          
          <div className="flex gap-3 p-4 rounded-xl" style={{ background: 'rgba(201,168,76,0.05)', border: '1px solid rgba(201,168,76,0.1)' }}>
            <HiOutlineExclamation className="w-5 h-5 text-[#c9a84c] shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="font-semibold text-[#c9a84c]">Important Notice:</p>
              <ul className="space-y-2 list-disc list-inside">
                <li>The price shown in the order form is <strong className="text-[#c9a84c]">indicative only</strong> and reflects current market rates.</li>
                <li>The <strong className="text-[#c9a84c]">final rate</strong> will be calculated at the <strong className="text-[#c9a84c]">time of payment</strong>, not at the time of form submission.</li>
                <li>If you submit the form but payment is made later, the <strong className="text-[#c9a84c]">current market rate at payment time</strong> will apply.</li>
                <li>Gold and silver prices fluctuate constantly. The shop reserves the right to adjust prices based on live market rates.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Checkbox */}
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="agree"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-[#c9a84c]/30 bg-transparent text-[#c9a84c] focus:ring-[#c9a84c] focus:ring-offset-0"
          />
          <label htmlFor="agree" className="text-xs text-[#6b6040] leading-relaxed cursor-pointer" style={{ fontFamily: 'sans-serif' }}>
            I understand and agree that the final price will be determined at the time of payment based on live market rates.
          </label>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl border border-[#c9a84c]/20 text-sm font-semibold text-[#6b6040] hover:bg-[#c9a84c]/5 transition"
            style={{ fontFamily: 'sans-serif' }}
          >
            Cancel
          </button>
          <button
            onClick={() => onAccept()}
            disabled={!checked}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-[#0a0804] transition disabled:opacity-50"
            style={{
              background: checked ? 'linear-gradient(135deg, #c9a84c, #8b6914)' : 'rgba(201,168,76,0.2)',
              fontFamily: 'sans-serif'
            }}
          >
            Agree & Continue
          </button>
        </div>
      </div>
    </div>
  );
}