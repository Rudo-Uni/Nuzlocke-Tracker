import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * Shows a banner when a newer version of the app has been published.
 * The app checks for updates when it opens and every hour while it's open.
 */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => registration.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh) return null;
  return (
    <div className="update-banner" role="status">
      <span>A new version of the tracker is available.</span>
      <button className="primary" onClick={() => updateServiceWorker(true)}>
        Update now
      </button>
      <button onClick={() => setNeedRefresh(false)}>Later</button>
    </div>
  );
}
