type AuthMode = 'mock' | 'http';
type TelemetryMode = 'mock' | 'gps';

export const env = {
  apiUrl: (import.meta.env.VITE_API_URL as string | undefined) ?? '',
  authMode: ((import.meta.env.VITE_AUTH_MODE as string | undefined) ?? 'mock') as AuthMode,
  telemetryMode: ((import.meta.env.VITE_TELEMETRY_MODE as string | undefined) ??
    'mock') as TelemetryMode,
  maintenanceWhatsapp: (import.meta.env.VITE_MAINTENANCE_WHATSAPP as string | undefined) ?? '',
  whatsappDriverId: (import.meta.env.VITE_WHATSAPP_DRIVER_ID as string | undefined) ?? '',
  whatsappDriverPhone: (import.meta.env.VITE_WHATSAPP_DRIVER_PHONE as string | undefined) ?? '',
} as const;
