import { primaryUrl } from '../actions/primaryUrl'
import { i18n } from '../i18n'
import { sdk } from '../sdk'
import { dependencies } from '../dependencies'
import { setInterfaces } from '../interfaces'
import { versionGraph } from '../versions'
import { actions } from '../actions'
import { restoreInit } from '../backups'
import { checkAccount } from '../actions/account'

const credentials = sdk.setupOnInit(async (effects) => {
  await checkAccount(effects)
})

export const init = sdk.setupInit(
  restoreInit,
  versionGraph,
  setInterfaces,
  actions,
  primaryUrl.setupTask('important', {
    reason: i18n('Choose an available address for Profilarr.'),
  }),
  dependencies,
  credentials,
)

export const uninit = sdk.setupUninit(versionGraph)
