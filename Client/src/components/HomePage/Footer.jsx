// components/HomePage/Footer.jsx

const Footer = () => (
  <footer className="bg-[#060402] border-t border-[#c9a84c]/10 py-10 px-6">
    <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
      <div>
        <p
          className="text-xl font-black tracking-tight mb-1"
          style={{
            fontFamily: '"Playfair Display", serif',
            background: 'linear-gradient(135deg, #f0d080, #c9a84c)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}
        >
          GOLDCHAIN
        </p>
        <p className="text-[#4a3e20] text-xs">Pakistan's Live Gold Exchange Platform</p>
      </div>

      <div className="flex gap-6 text-xs text-[#4a3e20]">
        <span>Live market data</span>
        <span className="text-[#c9a84c]/20">|</span>
        <span>Verified shops</span>
        <span className="text-[#c9a84c]/20">|</span>
        <span>Secure trading</span>
      </div>

      <p className="text-[#2a1e08] text-xs text-center sm:text-right">
        © {new Date().getFullYear()} GoldChain. All rights reserved.<br/>
        <span>Prices for reference. Confirm at shop.</span>
      </p>
    </div>
  </footer>
);

export default Footer;