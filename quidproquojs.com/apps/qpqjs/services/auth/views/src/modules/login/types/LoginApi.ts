import { QpqMappedApi } from '@qpqjs/web-react';

import { frontendLoginApi } from '../frontendLoginApi';

/** The login api as components call it. */
export type LoginApi = QpqMappedApi<typeof frontendLoginApi>;
