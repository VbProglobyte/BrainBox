import type { Access, FieldAccess } from 'payload'

type AppIdentity = {
  id: string | number
  collection?: string
  role?: 'trainer' | 'trainee'
  cohort?: string | number | { id: string | number } | null
}

export const isAppUser = (user: unknown): user is AppIdentity => {
  const identity = user as AppIdentity | null
  return identity?.collection === 'users'
}

export const isTrainerUser = (user: unknown): user is AppIdentity => {
  const identity = user as AppIdentity | null
  return isAppUser(identity) && identity.role === 'trainer'
}

export const appUserOnly: Access = ({ req }) => isAppUser(req.user)

export const trainerOnly: Access = ({ req }) => isTrainerUser(req.user)

export const trainerOrSelf: Access = ({ req }) => {
  if (isTrainerUser(req.user)) return true
  if (!isAppUser(req.user)) return false
  return { id: { equals: req.user.id } }
}

export const trainerFieldOnly: FieldAccess = ({ req }) => isTrainerUser(req.user)

export const appUserFieldOnly: FieldAccess = ({ req }) => isAppUser(req.user)

export const ownDocuments =
  (ownerField: string): Access =>
  ({ req }) => {
    if (isTrainerUser(req.user)) return true
    if (!isAppUser(req.user)) return false
    return { [ownerField]: { equals: req.user.id } }
  }
