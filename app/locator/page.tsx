import dynamic from 'next/dynamic';

// Import the map lazily to avoid SSR issues
const LocatorMap = dynamic(() => import('@/components/HealthcareLocator'), { ssr: false });

export default function LocatorPage() {
  return (
    <main className="p-6">
      <h1 className="text-3xl font-bold mb-4">Nearby Maternal Healthcare Centers</h1>
      <LocatorMap />
    </main>
  );
}
