import type { CollectionConfig } from 'payload'
import { trainerFieldOnly, trainerOrSelf } from '@/access/app'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: {
    tokenExpiration: 60 * 60 * 24 * 7,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
  },
  access: {
    create: () => true,
    delete: ({ req }) => req.user?.collection === 'users' && req.user.role === 'trainer',
    read: trainerOrSelf,
    update: trainerOrSelf,
  },
  admin: {
    hidden: true,
    useAsTitle: 'name',
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data

        const existing = await req.payload.count({
          collection: 'users',
          overrideAccess: true,
          req,
        })

        return {
          ...data,
          role: existing.totalDocs === 0 ? 'trainer' : 'trainee',
          status: 'active',
        }
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'trainee',
      saveToJWT: true,
      options: [
        { label: 'Trainer', value: 'trainer' },
        { label: 'Trainee', value: 'trainee' },
      ],
      access: {
        create: () => false,
        update: trainerFieldOnly,
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      saveToJWT: true,
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Paused', value: 'paused' },
      ],
      access: {
        create: () => false,
        update: trainerFieldOnly,
      },
    },
    {
      name: 'avatar',
      type: 'select',
      defaultValue: 'panda',
      options: ['panda', 'fox', 'owl', 'tiger', 'koala', 'frog'],
    },
    {
      name: 'statusMessage',
      type: 'text',
      maxLength: 100,
    },
    {
      name: 'cohort',
      type: 'relationship',
      relationTo: 'cohorts',
      access: {
        create: () => false,
        update: trainerFieldOnly,
      },
    },
  ],
  versions: false,
}
