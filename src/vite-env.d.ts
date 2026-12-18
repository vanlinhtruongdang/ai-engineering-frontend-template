/// <reference types="vite/client" />

interface RuntimeAppConfig {
  APP_NAME?: string;
  APP_VERSION?: string;
  ENVIRONMENT?: string;
  API_BASE_URL?: string;
  API_PREFIX?: string;
  REQUEST_ID_HEADER?: string;
  LOG_LEVEL?: string;
}

interface Window {
  __APP_CONFIG__?: RuntimeAppConfig;
}

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_VERSION?: string;
  readonly VITE_ENVIRONMENT?: string;
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_API_PREFIX?: string;
  readonly VITE_REQUEST_ID_HEADER?: string;
  readonly VITE_LOG_LEVEL?: string;
}
