import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyOrders } from '../../services/customerApi';

// ── Helpers ───────────────────────────────────────────────
const fmt = (n) => n != null ? Number(n).toLocaleString('en-PK') : '—';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-PK', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
const fmtDateTime = (d) => d ? new Date(d).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' }) : '—';

// ── Design Tokens ─────────────────────────────────────────
const T = {
  bg:       '#09080A',
  bgCard:   '#111014',
  bgInput:  '#0D0C10',
  bgModal:  '#131118',
  border:   'rgba(180,148,72,0.12)',
  borderMid:'rgba(180,148,72,0.22)',
  gold:     '#C9A84C',
  goldDim:  '#8B6428',
  goldGlow: 'rgba(201,168,76,0.15)',
  text:     '#EDE6D6',
  textMid:  '#9A8C72',
  textDim:  '#5A5040',
  // Status palette
  pending:  { color: '#E8B84B', bg: 'rgba(232,184,75,0.1)',  border: 'rgba(232,184,75,0.25)' },
  approved: { color: '#6BAED6', bg: 'rgba(107,174,214,0.1)', border: 'rgba(107,174,214,0.25)' },
  completed:{ color: '#74C49A', bg: 'rgba(116,196,154,0.1)', border: 'rgba(116,196,154,0.25)' },
  rejected: { color: '#E07B72', bg: 'rgba(224,123,114,0.1)', border: 'rgba(224,123,114,0.25)' },
  // Type palette
  buy:  { color: '#74C49A', bg: 'rgba(116,196,154,0.1)',  border: 'rgba(116,196,154,0.25)' },
  sell: { color: '#E8906E', bg: 'rgba(232,144,110,0.1)', border: 'rgba(232,144,110,0.25)' },
};

// ── SVG Icon helper ───────────────────────────────────────
const Icon = ({ d, size = 16, stroke = 1.6 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const paths = {
  back:      'M19 12H5M12 19l-7-7 7-7',
  refresh:   'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  bag:       'M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4zM3 6h18M16 10a4 4 0 0 1-8 0',
  eye:       'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 12m-3 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  x:         'M18 6L6 18M6 6l12 12',
  clock:     'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  check:     'M20 6L9 17l-5-5',
  checkCirc: 'M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3',
  ban:       'M18.364 18.364A9 9 0 0 0 5.636 5.636m12.728 12.728L5.636 5.636M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  shop:      'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10',
  receipt:   'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M12 11h4M12 15h4M8 11h.01M8 15h.01',
  calendar:  'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  coin:      'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  info:      'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8h.01M11 12h1v4h1',
  chevron:   'M9 18l6-6-6-6',
  filter:    'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
};

// ── Status & type badge configs ───────────────────────────
const STATUS_META = {
  pending:   { label: 'Pending',   iconPath: paths.clock,      tok: T.pending },
  approved:  { label: 'Approved',  iconPath: paths.checkCirc,  tok: T.approved },
  completed: { label: 'Completed', iconPath: paths.check,      tok: T.completed },
  rejected:  { label: 'Rejected',  iconPath: paths.ban,        tok: T.rejected },
};
const TYPE_META = {
  buy:  { label: 'Buy',  tok: T.buy },
  sell: { label: 'Sell', tok: T.sell },
};
const METAL_EMOJI = { gold: '🪙', silver: '🥈', currency: '💱' };

// ── Pill badge ────────────────────────────────────────────
const Badge = ({ label, iconPath, color, bg, border, size = 11 }) => (
  <span style={{
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '3px 9px', borderRadius: 20,
    background: bg, border: `1px solid ${border}`,
    fontSize: size, fontWeight: 700, color,
    letterSpacing: '0.04em', whiteSpace: 'nowrap',
  }}>
    {iconPath && <Icon d={iconPath} size={11} stroke={2} />}
    {label}
  </span>
);

// ── Divider line ──────────────────────────────────────────
const Divider = () => <div style={{ height: 1, background: T.border, margin: '16px 0' }} />;

// ── Order Detail Modal ────────────────────────────────────
function OrderDetailModal({ order, onClose }) {
  if (!order) return null;
  const shop = order.adminId;
  const statusMeta = STATUS_META[order.status] || STATUS_META.pending;
  const typeMeta   = TYPE_META[order.orderType] || { label: order.orderType, tok: T.buy };
  const isCurrency = order.metalType === 'currency';

  // Trap focus & close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [onClose]);

  const Row = ({ label, value, accent }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${T.border}` }}>
      <span style={{ fontSize: 13, color: T.textDim }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: accent || T.text }}>{value}</span>
    </div>
  );

  const TimelineItem = ({ icon, label, date, color }) => date ? (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0' }}>
      <div style={{
        width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
        background: `${color}14`, border: `1px solid ${color}30`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', color,
      }}>
        <Icon d={icon} size={13} stroke={2} />
      </div>
      <div>
        <p style={{ fontSize: 11, color: T.textDim, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 1 }}>{label}</p>
        <p style={{ fontSize: 13, color: T.textMid, fontWeight: 500 }}>{fmtDateTime(date)}</p>
      </div>
    </div>
  ) : null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      padding: '0',
    }}>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'absolute', inset: 0,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(6px)',
      }} />

      {/* Sheet */}
      <div style={{
        position: 'relative', width: '100%', maxWidth: 680,
        maxHeight: '92vh', overflowY: 'auto',
        background: T.bgModal, borderRadius: '24px 24px 0 0',
        border: `1px solid ${T.border}`,
        borderBottom: 'none',
        animation: 'slideUp 0.28s cubic-bezier(0.32,0.72,0,1) both',
        fontFamily: "'Outfit', sans-serif",
      }}>
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 0' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: T.border }} />
        </div>

        {/* Header */}
        <div style={{
          position: 'sticky', top: 0, zIndex: 10,
          background: T.bgModal, borderBottom: `1px solid ${T.border}`,
          padding: '14px 20px 14px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Badge label={typeMeta.label} color={typeMeta.tok.color} bg={typeMeta.tok.bg} border={typeMeta.tok.border} />
            <Badge label={statusMeta.label} iconPath={statusMeta.iconPath} color={statusMeta.tok.color} bg={statusMeta.tok.bg} border={statusMeta.tok.border} />
            {order.metalType && (
              <Badge label={`${METAL_EMOJI[order.metalType] || ''} ${order.metalType}${order.carat ? ` · ${order.carat}` : ''}`}
                color={T.gold} bg={T.goldGlow} border={T.borderMid} />
            )}
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8, border: `1px solid ${T.border}`,
            background: T.bgInput, color: T.textMid, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Icon d={paths.x} size={15} stroke={2} />
          </button>
        </div>

        <div style={{ padding: '20px 20px 32px', display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Total hero */}
          <div style={{
            borderRadius: 16, padding: '20px 24px', textAlign: 'center',
            background: `linear-gradient(135deg, ${T.goldGlow}, rgba(201,168,76,0.04))`,
            border: `1px solid ${T.borderMid}`,
          }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textDim, marginBottom: 6 }}>
              {order.status === 'completed' && order.finalizedAmount ? 'Final Amount' : 'Estimated Total'}
            </p>
            <p style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(28px, 5vw, 38px)', fontWeight: 700,
              color: T.gold, lineHeight: 1, letterSpacing: '-0.02em',
            }}>
              PKR {fmt(order.status === 'completed' && order.finalizedAmount ? order.finalizedAmount : order.totalAmount)}
            </p>
            {order.status === 'completed' && order.finalizedAmount && order.totalAmount !== order.finalizedAmount && (
              <p style={{ fontSize: 12, color: T.textDim, marginTop: 6 }}>
                Estimated was PKR {fmt(order.totalAmount)}
              </p>
            )}
          </div>

          {/* Receipt number */}
          {order.receiptNumber && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 16px', borderRadius: 12,
              background: T.bgInput, border: `1px solid ${T.border}`,
            }}>
              <span style={{ color: T.gold }}><Icon d={paths.receipt} size={16} /></span>
              <div>
                <p style={{ fontSize: 10, color: T.textDim, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 2 }}>Receipt</p>
                <p style={{ fontSize: 13, fontFamily: 'monospace', fontWeight: 700, color: T.gold, letterSpacing: '0.06em' }}>{order.receiptNumber}</p>
              </div>
            </div>
          )}

          {/* Shop */}
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textDim, marginBottom: 10 }}>Shop</p>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 16px', borderRadius: 12,
              background: T.bgInput, border: `1px solid ${T.border}`,
            }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                background: T.goldGlow, border: `1px solid ${T.borderMid}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, fontFamily: "'Cormorant Garamond', serif", fontWeight: 700, color: T.gold,
              }}>
                {shop?.shopName?.charAt(0) || 'G'}
              </div>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: T.text }}>{shop?.shopName || '—'}</p>
                <p style={{ fontSize: 12, color: T.textDim, marginTop: 2 }}>{shop?.phoneNumber || shop?.address || '—'}</p>
              </div>
            </div>
          </div>

          {/* Order details */}
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textDim, marginBottom: 10 }}>Order Details</p>
            <div style={{ borderRadius: 12, background: T.bgInput, border: `1px solid ${T.border}`, padding: '4px 16px' }}>
              <Row label="Quantity" value={`${order.quantity} ${order.unit}${!isCurrency ? ` · ${Number(order.quantityInTola).toFixed(4)} tola` : ''}`} />
              {!isCurrency && <Row label="Rate per Tola" value={`PKR ${fmt(order.finalPricePerTolaPKR)}`} />}
              {order.paymentMethod && <Row label="Payment Method" value={order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1)} />}
              {order.notes && <Row label="Notes" value={order.notes} />}
            </div>
          </div>

          {/* Rejection reason */}
          {order.status === 'rejected' && order.rejectionReason && (
            <div style={{
              padding: '14px 16px', borderRadius: 12,
              background: T.rejected.bg, border: `1px solid ${T.rejected.border}`,
            }}>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.rejected.color, marginBottom: 6 }}>
                Rejection Reason
              </p>
              <p style={{ fontSize: 13, color: T.rejected.color, lineHeight: 1.6 }}>{order.rejectionReason}</p>
            </div>
          )}

          {/* Timeline */}
          <div>
            <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textDim, marginBottom: 8 }}>Timeline</p>
            <div style={{ borderRadius: 12, background: T.bgInput, border: `1px solid ${T.border}`, padding: '4px 16px' }}>
              <TimelineItem icon={paths.calendar} label="Created"   date={order.createdAt}  color={T.textMid} />
              <TimelineItem icon={paths.checkCirc} label="Approved"  date={order.approvedAt} color={T.approved.color} />
              <TimelineItem icon={paths.coin}      label="Completed" date={order.paymentTime} color={T.completed.color} />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// ── Order Row Card ────────────────────────────────────────
function OrderCard({ order, onClick }) {
  const statusMeta = STATUS_META[order.status] || STATUS_META.pending;
  const typeMeta   = TYPE_META[order.orderType] || { label: order.orderType, tok: T.buy };
  const [hover, setHover] = useState(false);

  return (
    <div onClick={onClick} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        borderRadius: 14, padding: '14px 18px', cursor: 'pointer',
        background: hover ? 'rgba(201,168,76,0.04)' : T.bgCard,
        border: `1px solid ${hover ? T.borderMid : T.border}`,
        transition: 'all 0.15s', display: 'flex', flexDirection: 'column', gap: 10,
      }}>

      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          {/* Type pill */}
          <Badge label={typeMeta.label} color={typeMeta.tok.color} bg={typeMeta.tok.bg} border={typeMeta.tok.border} />
          {/* Metal/Currency chip */}
          <span style={{ fontSize: 13, lineHeight: 1 }}>{METAL_EMOJI[order.metalType] || '📦'}</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: T.textMid }}>
            {order.metalType?.charAt(0).toUpperCase() + order.metalType?.slice(1)}
            {order.carat && order.metalType !== 'currency' && (
              <span style={{ fontSize: 11, color: T.textDim }}> · {order.carat}</span>
            )}
          </span>
        </div>
        {/* Status */}
        <Badge label={statusMeta.label} iconPath={statusMeta.iconPath}
          color={statusMeta.tok.color} bg={statusMeta.tok.bg} border={statusMeta.tok.border} />
      </div>

      {/* Bottom row */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 }}>
        <div>
          <p style={{ fontSize: 13, color: T.textMid, fontWeight: 500 }}>
            {order.quantity} {order.unit}
            {order.adminId?.shopName && (
              <span style={{ color: T.textDim }}> · {order.adminId.shopName}</span>
            )}
          </p>
          <p style={{ fontSize: 11, color: T.textDim, marginTop: 3 }}>{fmtDate(order.createdAt)}</p>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <p style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 18, fontWeight: 700, color: T.gold, lineHeight: 1,
          }}>PKR {fmt(order.totalAmount)}</p>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 4 }}>
            <span style={{ fontSize: 11, color: T.textDim }}>Details</span>
            <span style={{ color: T.textDim }}><Icon d={paths.chevron} size={11} stroke={2} /></span>
          </div>
        </div>
      </div>

      {/* Accent bar based on status */}
      <div style={{
        height: 2, borderRadius: 1,
        background: `linear-gradient(90deg, ${statusMeta.tok.color}60, transparent)`,
        marginTop: -2,
      }} />
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────
function StatCard({ label, count, tok, active, onClick }) {
  const [hover, setHover] = useState(false);
  return (
    <button type="button" onClick={onClick}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      style={{
        padding: '14px 12px', borderRadius: 14, cursor: 'pointer', textAlign: 'center',
        background: active ? tok.bg : hover ? 'rgba(255,255,255,0.02)' : T.bgCard,
        border: `1px solid ${active ? tok.border : hover ? T.borderMid : T.border}`,
        outline: 'none', transition: 'all 0.15s',
        boxShadow: active ? `0 4px 20px ${tok.color}10` : 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      }}>
      <p style={{
        fontFamily: "'Cormorant Garamond', serif",
        fontSize: 28, fontWeight: 700, lineHeight: 1,
        color: active ? tok.color : T.text,
        transition: 'color 0.15s',
      }}>{count}</p>
      <p style={{
        fontSize: 9, fontWeight: 700, letterSpacing: '0.12em',
        textTransform: 'uppercase', color: active ? tok.color : T.textDim,
        transition: 'color 0.15s',
      }}>{label}</p>
    </button>
  );
}

// ── Empty state ───────────────────────────────────────────
function EmptyState({ filter, onClear, onBrowse }) {
  return (
    <div style={{
      textAlign: 'center', padding: '56px 24px',
      borderRadius: 18, border: `1px dashed ${T.border}`,
      background: T.bgCard,
    }}>
      <div style={{ fontSize: 40, marginBottom: 16 }}>
        {filter ? '🔍' : '🛍️'}
      </div>
      <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: T.textMid, marginBottom: 8 }}>
        {filter ? `No ${filter} orders` : 'No orders yet'}
      </p>
      <p style={{ fontSize: 13, color: T.textDim, lineHeight: 1.7, maxWidth: 280, margin: '0 auto 24px' }}>
        {filter
          ? `You don't have any ${filter} orders right now.`
          : 'Browse shops to place your first gold or silver order.'}
      </p>
      {filter ? (
        <button onClick={onClear} style={{
          padding: '10px 22px', borderRadius: 10, border: `1px solid ${T.border}`,
          background: T.bgInput, color: T.textMid, fontSize: 13, fontWeight: 600,
          cursor: 'pointer', fontFamily: "'Outfit', sans-serif",
        }}>Clear Filter</button>
      ) : (
        <button onClick={onBrowse} style={{
          padding: '12px 28px', borderRadius: 12, border: 'none', cursor: 'pointer',
          background: `linear-gradient(135deg, ${T.gold}, ${T.goldDim})`,
          color: '#1A1408', fontWeight: 700, fontSize: 14,
          fontFamily: "'Outfit', sans-serif", letterSpacing: '0.02em',
        }}>Browse Shops</button>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────
export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();

  const fetchOrders = useCallback(async (isRefresh = false) => {
    setError('');
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      const res = await getMyOrders(params);
      setOrders(res.data?.orders || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load orders');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const counts = {
    all:       orders.length,
    pending:   orders.filter(o => o.status === 'pending').length,
    approved:  orders.filter(o => o.status === 'approved').length,
    completed: orders.filter(o => o.status === 'completed').length,
    rejected:  orders.filter(o => o.status === 'rejected').length,
  };

  const totalValue = orders
    .filter(o => o.status === 'completed')
    .reduce((sum, o) => sum + (Number(o.finalizedAmount || o.totalAmount) || 0), 0);

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Outfit:wght@300;400;500;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: ${T.bg}; font-family: 'Outfit', sans-serif; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes shimmer {
      0% { background-position: -200% center; }
      100% { background-position: 200% center; }
    }
    .fade-up { animation: fadeUp 0.4s ease both; }
    .fade-up-1 { animation: fadeUp 0.4s 0.08s ease both; }
    .fade-up-2 { animation: fadeUp 0.4s 0.16s ease both; }
    .fade-up-3 { animation: fadeUp 0.4s 0.24s ease both; }
    .order-list > * { animation: fadeUp 0.35s ease both; }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.goldDim}; border-radius: 2px; }
    .shine-text {
      background: linear-gradient(90deg, ${T.gold} 0%, #F0D080 40%, ${T.gold} 60%, #8B6428 100%);
      background-size: 200% auto;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      animation: shimmer 4s linear infinite;
    }
  `;

  // ── Loading ──────────────────────────────────────────────
  if (loading) return (
    <div style={{ background: T.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <style>{css}</style>
      <div style={{
        width: 40, height: 40, borderRadius: '50%',
        border: `2px solid ${T.gold}20`, borderTopColor: T.gold,
        animation: 'spin 0.8s linear infinite',
      }} />
      <p style={{ color: T.textDim, fontSize: 13, letterSpacing: '0.08em', fontFamily: "'Outfit', sans-serif" }}>Loading orders…</p>
    </div>
  );

  // ── Main render ──────────────────────────────────────────
  return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Outfit', sans-serif", color: T.text }}>
      <style>{css}</style>

      {/* ── Sticky Nav ── */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 40,
        display: 'flex', alignItems: 'center', gap: 16,
        padding: '0 20px', height: 52,
        background: 'rgba(9,8,10,0.94)',
        borderBottom: `1px solid ${T.border}`,
        backdropFilter: 'blur(16px)',
      }}>
        <button onClick={() => navigate('/')} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', cursor: 'pointer',
          color: T.textDim, fontSize: 13, fontFamily: "'Outfit', sans-serif",
          padding: 0, transition: 'color 0.15s',
        }}
        onMouseEnter={e => e.currentTarget.style.color = T.gold}
        onMouseLeave={e => e.currentTarget.style.color = T.textDim}>
          <Icon d={paths.back} size={14} stroke={2} />
          Home
        </button>
        <div style={{ flex: 1 }} />
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textDim }}>
          My Orders
        </span>
        <div style={{ flex: 1 }} />
        {/* Refresh */}
        <button onClick={() => fetchOrders(true)} disabled={refreshing} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 14px', borderRadius: 8,
          background: 'transparent', border: `1px solid ${T.border}`,
          color: T.textDim, fontSize: 12, fontWeight: 600,
          cursor: refreshing ? 'not-allowed' : 'pointer',
          opacity: refreshing ? 0.5 : 1, transition: 'all 0.15s',
          fontFamily: "'Outfit', sans-serif",
        }}
        onMouseEnter={e => { if (!refreshing) e.currentTarget.style.borderColor = T.borderMid; }}
        onMouseLeave={e => e.currentTarget.style.borderColor = T.border}>
          <span style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none', display: 'flex' }}>
            <Icon d={paths.refresh} size={13} stroke={2} />
          </span>
          Refresh
        </button>
      </div>

      {/* ── Page Body ── */}
      <div style={{ maxWidth: 680, margin: '0 auto', padding: '28px 20px 80px' }}>

        {/* ── Page Header ── */}
        <div className="fade-up" style={{ marginBottom: 28 }}>
          {/* Ambient glow */}
          <div style={{
            position: 'relative',
            paddingBottom: 20,
            borderBottom: `1px solid ${T.border}`,
          }}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: T.textDim, marginBottom: 6 }}>
              Transaction History
            </p>
            <h1 style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 'clamp(28px, 5vw, 36px)', fontWeight: 700,
              letterSpacing: '-0.01em', lineHeight: 1.1,
              marginBottom: 6,
            }}>
              <span className="shine-text">My Orders</span>
            </h1>
            <p style={{ fontSize: 13, color: T.textDim }}>
              {counts.all} order{counts.all !== 1 ? 's' : ''} · PKR {fmt(totalValue)} completed value
            </p>
          </div>
        </div>

        {/* ── Error ── */}
        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 16px', borderRadius: 12, marginBottom: 20,
            background: 'rgba(224,123,114,0.08)', border: '1px solid rgba(224,123,114,0.2)',
            color: T.rejected.color, fontSize: 13,
          }}>
            <Icon d={paths.info} size={16} />
            {error}
          </div>
        )}

        {/* ── Stat cards ── */}
        <div className="fade-up-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 24 }}>
          {[
            { key: 'pending',   label: 'Pending',   tok: T.pending },
            { key: 'approved',  label: 'Approved',  tok: T.approved },
            { key: 'completed', label: 'Completed', tok: T.completed },
            { key: 'rejected',  label: 'Rejected',  tok: T.rejected },
          ].map(({ key, label, tok }) => (
            <StatCard key={key} label={label} count={counts[key]} tok={tok}
              active={statusFilter === key}
              onClick={() => setStatusFilter(prev => prev === key ? '' : key)} />
          ))}
        </div>

        {/* ── Active filter pill ── */}
        {statusFilter && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }} className="fade-up">
            <span style={{ fontSize: 12, color: T.textDim }}>Showing:</span>
            <button onClick={() => setStatusFilter('')} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '4px 12px', borderRadius: 20,
              background: T[statusFilter]?.bg || T.goldGlow,
              border: `1px solid ${T[statusFilter]?.border || T.borderMid}`,
              color: T[statusFilter]?.color || T.gold,
              fontSize: 12, fontWeight: 700, cursor: 'pointer',
              fontFamily: "'Outfit', sans-serif",
            }}>
              {statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
              <Icon d={paths.x} size={11} stroke={2.5} />
            </button>
          </div>
        )}

        {/* ── Orders list ── */}
        <div className="fade-up-2">
          {orders.length === 0 ? (
            <EmptyState filter={statusFilter} onClear={() => setStatusFilter('')} onBrowse={() => navigate('/')} />
          ) : (
            <div className="order-list" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {orders.map((order, i) => (
                <div key={order._id} style={{ animationDelay: `${i * 0.04}s` }}>
                  <OrderCard order={order} onClick={() => setSelectedOrder(order)} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Summary footer strip (if orders exist) ── */}
        {orders.length > 0 && (
          <div className="fade-up-3" style={{
            marginTop: 28, padding: '16px 20px', borderRadius: 14,
            background: T.bgCard, border: `1px solid ${T.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
            flexWrap: 'wrap',
          }}>
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.textDim, marginBottom: 4 }}>
                Completed Value
              </p>
              <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, fontWeight: 700, color: T.gold }}>
                PKR {fmt(totalValue)}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              {[
                { label: 'Buy orders',  val: orders.filter(o => o.orderType === 'buy').length,  color: T.buy.color },
                { label: 'Sell orders', val: orders.filter(o => o.orderType === 'sell').length, color: T.sell.color },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <p style={{ fontSize: 20, fontWeight: 700, fontFamily: "'Cormorant Garamond', serif", color }}>{val}</p>
                  <p style={{ fontSize: 10, color: T.textDim, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ── Detail Modal ── */}
      {selectedOrder && (
        <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </div>
  );
}