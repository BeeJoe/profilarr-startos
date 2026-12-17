import { sdk } from '../sdk'
import { primaryUrl } from './primaryUrl'
import { connectionAction } from './connect'
import { setAdminPassword } from './account'

export const actions = sdk.Actions.of()
  .addAction(setAdminPassword)
  .addAction(primaryUrl.action)
  .addAction(connectionAction('radarr'))
  .addAction(connectionAction('sonarr'))
