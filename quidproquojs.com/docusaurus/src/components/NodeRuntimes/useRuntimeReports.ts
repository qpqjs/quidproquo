import { useEffect, useState } from 'react';

import { getRuntimeApiHost } from './getRuntimeApiHost';
import { RUNTIME_SERVICES, RuntimeService } from './RUNTIME_SERVICES';
import { RuntimeDescription } from './RuntimeDescription';

export type RuntimeReport = RuntimeService & {
  url: string;
  description?: RuntimeDescription;
  failed?: boolean;
};

/** Asks every runtime service what it is running on, live, each time the page opens. A service that does not answer is marked failed. */
export const useRuntimeReports = (): RuntimeReport[] => {
  const [reports, setReports] = useState<RuntimeReport[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const apiHost = getRuntimeApiHost(window.location.hostname);
    const initial = RUNTIME_SERVICES.map((service) => ({ ...service, url: `https://${apiHost}/${service.service}/v1/runtime` }));
    setReports(initial);

    const update = (service: string, change: Partial<RuntimeReport>) => {
      if (isCurrent) {
        setReports((current) => current.map((report) => (report.service === service ? { ...report, ...change } : report)));
      }
    };

    for (const report of initial) {
      fetch(report.url)
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`${response.status}`))))
        .then((description: RuntimeDescription) => update(report.service, { description }))
        .catch(() => update(report.service, { failed: true }));
    }

    return () => {
      isCurrent = false;
    };
  }, []);

  return reports;
};
