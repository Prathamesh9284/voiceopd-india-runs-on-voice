const BUTTON = {
  primary: 'bg-teal-700 text-white hover:bg-teal-800',
  secondary: 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

export function Button({ variant = 'primary', className = '', ...props }) {
  return <button className={`rounded-lg px-4 py-2 font-medium disabled:opacity-50 ${BUTTON[variant]} ${className}`} {...props} />;
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`} {...props} />;
}

const BADGE = {
  slate: 'bg-slate-100 text-slate-700',
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-900',
  red: 'bg-red-100 text-red-800',
};

export function Badge({ tone = 'slate', children }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[tone]}`}>{children}</span>;
}

export const inputClass = 'w-full rounded-lg border border-slate-300 px-3 py-2';

export function Field({ label, children }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export function ErrorText({ children }) {
  return children ? <p className="text-sm text-red-700">{children}</p> : null;
}

export const STATUS_TONE = { draft: 'amber', approved: 'green', sent: 'green' };
