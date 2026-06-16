// components/HomePage/Footer.jsx
import { useTheme } from '../../contexts/ThemeContext';

const Footer = () => {
  const { theme } = useTheme();
  const p = theme.primary;

  return (
    <footer
      className="w-full py-8 sm:py-10 px-4 sm:px-6 lg:px-8 transition-colors duration-300"
      style={{
        background: theme.bg,
        borderTop: `1px solid ${p}18`,
      }}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-4">

        {/* Brand - uses theme.brandText like Navbar */}
        <div className="text-center sm:text-left flex-shrink-0">
          <p
            className="text-xl font-black tracking-tight mb-0.5"
            style={{
              fontFamily: '"Playfair Display", serif',
              color: theme.brandText,
            }}
          >
            GOLDKING
          </p>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Pakistan's Live Gold Exchange Platform
          </p>
        </div>

        {/* Pills */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
          {['Live market data', 'Verified shops', 'Secure trading'].map((item, i, arr) => (
            <div key={item} className="flex items-center gap-2 sm:gap-3">
              <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
                {item}
              </span>
              {i < arr.length - 1 && (
                <span className="text-xs" style={{ color: `${p}30` }}>|</span>
              )}
            </div>
          ))}
        </div>

        {/* Copyright */}
        <p
          className="text-xs text-center sm:text-right leading-relaxed flex-shrink-0"
          style={{ color: theme.textMuted, opacity: 0.6 }}
        >
          © {new Date().getFullYear()} GOLDKING. All rights reserved.
          <br />
          <span>Prices for reference. Confirm at shop.</span>
        </p>

      </div>
    </footer>
  );
};

export default Footer;