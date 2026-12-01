import type { CollectionConfig } from 'payload'
import { isAppUser, isTrainerUser, trainerOnly } from '@/access/app'

export const Cohorts: CollectionConfig = {
  slug: 'cohorts',
  access: {
    create: trainerOnly,
    delete: trainerOnly,
    read: ({ req }) => {
      if (isTrainerUser(req.user)) return true
      if (!isAppUser(req.user)) return false
      const cohort = req.user.cohort
      const id = typeof cohort === 'object' && cohort ? cohort.id : cohort
      return id ? { id: { equals: id } } : false
    },
    update: trainerOnly,
  },
  admin: {
    group: 'Learning',
    useAsTitle: 'name',
    defaultColumns: ['name', 'code', 'status', 'updatedAt'],
  },
  fields: [
    { name: 'name', type: 'text', required: true, maxLength: 100 },
    { name: 'code', type: 'text', required: true, unique: true, index: true, maxLength: 24 },
    { name: 'description', type: 'textarea', maxLength: 300 },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'active',
      options: ['active', 'paused', 'completed'],
    },
    {
      name: 'trainers',
      type: 'relationship',
      relationTo: 'users',
      hasMany: true,
      filterOptions: { role: { equals: 'trainer' } },
    },
  ],
  versions: true,
}
