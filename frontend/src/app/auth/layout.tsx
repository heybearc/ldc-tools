import StoreBadges from '@/components/StoreBadges'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f2744] px-4 py-8">
      <div className="max-w-md w-full space-y-8">
        {children}
        <div className="space-y-3 text-center">
          <p className="text-sm text-blue-100">Install the phone or tablet app</p>
          <StoreBadges className="justify-center" />
          <p className="text-xs text-blue-200">Downloading does not create an account.</p>
        </div>
      </div>
    </div>
  );
}
