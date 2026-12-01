import type { CollectionConfig } from 'payload'
import { ownDocuments, trainerOnly } from '@/access/app'

export const Assignments: CollectionConfig = {
  slug: 'assignments',
  access: {
    create: trainerOnly,
    delete: trainerOnly,
    read: ownDocuments('trainee'),
    update: trainerOnly,
  },
  admin: {
    group: 'Learning',
    useAsTitle: 'title',
    defaultColumns: ['title', 'trainee', 'curriculum', 'status', 'dueDate'],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'trainee', type: 'relationship', relationTo: 'users', required: true },
    { name: 'curriculum', type: 'relationship', relationTo: 'curricula', required: true },
    { name: 'dueDate', type: 'date' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'assigned',
      options: ['assigned', 'in-progress', 'completed'],
    },
    { name: 'progress', type: 'number', required: true, defaultValue: 0, min: 0, max: 100 },
    { name: 'bestScore', type: 'number', min: 0, max: 100 },
  ],
  versions: false,
}
