import { useEffect, useRef } from 'react';
import { subscribeProject } from '../services/realtime';

export default function useLiveProjects(projectIds, refresh) {
  const callback = useRef(refresh);

  useEffect(() => {
    callback.current = refresh;
  }, [refresh]);

  const key = [...new Set(
    (projectIds || []).filter(Boolean).map(String)
  )].sort().join(',');

  useEffect(() => {
    if (!key) return;

    let timer;

    const update = () => {
      clearTimeout(timer);

      timer = setTimeout(() => {
        Promise.resolve()
          .then(() => callback.current())
          .catch(console.error);
      }, 250);
    };

    const subscriptions = key.split(',').map(id =>
      subscribeProject(id, update)
    );

    return () => {
      clearTimeout(timer);
      subscriptions.forEach(unsubscribe => unsubscribe());
    };
  }, [key]);
}
