import { buildConfig } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'

export function createAccountConfig({ databaseUrl, secret, initializeSchema = false }) {
  return buildConfig({
    secret,
    db: sqliteAdapter({ client: { url: databaseUrl }, push: initializeSchema }),
    telemetry: false,
    typescript: { autoGenerate: false },
    admin: { user: 'accounts' },
    collections: [{
      slug: 'accounts',
      auth: {
        loginWithUsername: { requireEmail: false, allowEmailLogin: false },
        useSessions: true,
        removeTokenFromResponses: true,
      },
      // Provisioning and administration are server-side operations.
      access: {
        create: () => false,
        read: ({ req }) => req.user ? { id: { equals: req.user.id } } : false,
        update: () => false,
        delete: () => false,
      },
      fields: [],
    }],
  })
}
