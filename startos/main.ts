import { connectionDaemon } from './connections'
import { i18n } from './i18n'
import { sdk } from './sdk'
import { parserPort, uiPort } from './utils'
import { primaryUrl } from './actions/primaryUrl'
import { checkAccount } from './actions/account'

export const main = sdk.setupMain(async ({ effects }) => {
  if (!(await checkAccount(effects)))
    throw new Error(i18n('Set the admin password before starting the service.'))
  const origin = await primaryUrl.bestUsable(effects).const()
  if (!origin)
    throw new Error(i18n('Choose an available address for Profilarr.'))
  const app = sdk.SubContainer.of(
    effects,
    { imageId: 'profilarr' },
    sdk.Mounts.of().mountVolume({
      volume: sdk.volumes.config,
      subpath: null,
      mountpoint: '/config',
      readonly: false,
    }),
    'profilarr-sub',
  )
  await app.writeFile('/app/startos-ca.crt', await sdk.getRootCa(effects))
  const radarr = await connectionDaemon(effects, 'radarr')
  const sonarr = await connectionDaemon(effects, 'sonarr')
  return sdk.Daemons.of(effects)
    .addDaemon('radarr', () => radarr)
    .addDaemon('sonarr', () => sonarr)
    .addDaemon('parser', {
      subcontainer: sdk.SubContainer.of(
        effects,
        { imageId: 'parser' },
        sdk.Mounts.of(),
        'parser-sub',
      ),
      exec: {
        command: sdk.useEntrypoint(),
        env: { ASPNETCORE_URLS: `http://127.0.0.1:${parserPort}` },
      },
      ready: {
        display: i18n('Release Parser'),
        gracePeriod: 30000,
        fn: (signal) =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://127.0.0.1:${parserPort}/health`,
            {
              signal,
              accept: (r) => r.ok,
              successMessage: i18n('The parser is ready'),
              errorMessage: i18n('The parser is not ready'),
            },
          ),
      },
      requires: [],
    })
    .addDaemon('profilarr', {
      subcontainer: app,
      exec: {
        command: sdk.useEntrypoint(),
        runAsInit: true,
        env: {
          PORT: String(uiPort),
          TZ: 'Etc/UTC',
          AUTH: 'on',
          ORIGIN: origin,
          PARSER_HOST: '127.0.0.1',
          PARSER_PORT: String(parserPort),
          DENO_CERT: '/app/startos-ca.crt',
        },
      },
      ready: {
        display: i18n('Web Interface'),
        gracePeriod: 60000,
        fn: (signal) =>
          sdk.healthCheck.checkWebUrl(
            effects,
            `http://127.0.0.1:${uiPort}/api/v1/health`,
            {
              signal,
              accept: (r) => r.ok,
              successMessage: i18n('The web interface is ready'),
              errorMessage: i18n('The web interface is not ready'),
            },
          ),
      },
      requires: ['parser'],
    })
})
