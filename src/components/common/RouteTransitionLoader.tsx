import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';

const LOADER_DURATION = 1000;

function loaderMessage(path: string) {
  if (['/', '/login', '/forgot-password'].includes(path)) return 'Setting up Class...';
  const segments = path.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  // Avoid displaying opaque record IDs in the transition label.
  const label = last && (/^[0-9]+$/.test(last) || /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(last))
    ? segments[segments.length - 2] : last;
  return label ? `Loading ${label.replace(/-/g, ' ')}...` : 'Please Wait...';
}

function LoaderOverlay({ pathname }: { pathname: string }) {
  const [visible, setVisible] = useState(true);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), LOADER_DURATION);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;

  return createPortal(
    <div role="status" aria-live="polite" className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white" style={{ backgroundColor: '#ffffff' }}>
      <div className="relative flex max-w-full flex-col items-center px-4">
        {!imageFailed && <img src={`${import.meta.env.BASE_URL}coding-freak.gif`} alt="" onError={() => setImageFailed(true)} className="w-80 max-w-full h-64 object-contain mix-blend-multiply" />}
        <div className={`${imageFailed ? '' : '-mt-5'} w-56 max-w-full text-center`}>
          <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color: '#6b7280' }}>{loaderMessage(pathname)}</p>
          <div className="h-1 w-full rounded-full overflow-hidden" style={{ backgroundColor: '#f3f4f6' }}>
            <div className="h-full rounded-full coursehive-transition-progress" style={{ backgroundColor: '#4f46e5' }} />
          </div>
        </div>
      </div>
      <style>{`
        @keyframes coursehiveTransitionProgress {
          0% { width: 0%; }
          50% { width: 70%; }
          100% { width: 100%; }
        }
        .coursehive-transition-progress { animation: coursehiveTransitionProgress 1000ms ease-in-out forwards; }
        @media (prefers-reduced-motion: reduce) {
          .coursehive-transition-progress { animation: none; width: 100%; }
        }
      `}</style>
    </div>, document.body
  );
}

export default function RouteTransitionLoader() {
  const { pathname } = useLocation();
  // Only the overlay remounts on route changes. Providers, sockets and the page tree stay mounted.
  return <LoaderOverlay key={pathname} pathname={pathname} />;
}
