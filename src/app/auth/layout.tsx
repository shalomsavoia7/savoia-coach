export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-brand-50 to-white flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -right-40 w-96 h-96 bg-brand-100 rounded-full blur-3xl opacity-40" />
        <div className="absolute -bottom-40 -left-20 w-96 h-96 bg-brand-200 rounded-full blur-3xl opacity-30" />
      </div>
      <div className="relative w-full max-w-md">{children}</div>
    </div>
  );
}
