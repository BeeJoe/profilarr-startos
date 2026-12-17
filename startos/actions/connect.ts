import { FileHelper, T, utils } from '@start9labs/start-sdk'
import type { manifest as radarrManifest } from 'radarr-startos/startos/manifest'
import type { manifest as sonarrManifest } from 'sonarr-startos/startos/manifest'
import { sdk } from '../sdk'
import { storeJson } from '../fileModels/store.json'
import { i18n } from '../i18n'
import { address, services, Service, testConnection } from '../connections'

// Profilarr's create form can also overwrite the remote default delay profile.
// Use the pinned image's SQLite support for just the instance and the initial
// database priorities, matching arrInstances.create and ensureAllInstancePriorities.
const configure = String.raw`
import { DatabaseSync } from 'node:sqlite'
const {id,name,url,token,direct} = JSON.parse(await new Response(Deno.stdin.readable).text())
const db = new DatabaseSync('/config/data/profilarr.db')
db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; BEGIN IMMEDIATE')
try {
  if (!db.prepare("SELECT 1 FROM users WHERE username NOT LIKE 'oidc:%'").get()) Deno.exit(10)
  const existing = db.prepare("SELECT type, api_key FROM arr_instances WHERE rtrim(url, '/')=?").get(url)
  if (existing) {
    if (existing.type !== id || existing.api_key !== token) Deno.exit(11)
  } else {
    if (db.prepare("SELECT 1 FROM arr_instances WHERE name=? OR rtrim(url, '/')=?").get(name,direct)) Deno.exit(11)
    const {lastInsertRowid} = db.prepare(
      'INSERT INTO arr_instances (name,type,url,api_key,enabled) VALUES (?,?,?,?,1)'
    ).run(name,id,url,token)
    db.prepare(
      'INSERT INTO arr_sync_database_priority (instance_id,database_id,priority) SELECT ?,id,ROW_NUMBER() OVER (ORDER BY id) FROM database_instances'
    ).run(lastInsertRowid)
  }
  db.exec('COMMIT')
} finally {
  db.close()
}
`

function mounts(id: Service) {
  const base = sdk.Mounts.of().mountVolume({
    volume: sdk.volumes.config,
    subpath: null,
    mountpoint: '/config',
    readonly: false,
  })
  const options = {
    volumeId: 'public',
    subpath: null,
    readonly: true,
    mountpoint: '/mnt/public',
  } as const
  switch (id) {
    case 'radarr':
      return base.mountDependency<typeof radarrManifest>({
        ...options,
        dependencyId: id,
      })
    case 'sonarr':
      return base.mountDependency<typeof sonarrManifest>({
        ...options,
        dependencyId: id,
      })
  }
}

async function connect(effects: T.Effects, id: Service, token: string) {
  const target = await address(effects, id).once()
  const published = await sdk
    .getServiceManifest(
      effects,
      id,
      (m) => m?.volumes.includes('public') ?? false,
    )
    .once()
  if (!target || !published)
    throw new Error(
      i18n('Install or update the local service and start it first.'),
    )
  const { title, localPort } = services[id]
  await sdk.SubContainer.withTemp(
    effects,
    { imageId: 'profilarr' },
    mounts(id),
    'connect-' + id,
    async (sub) => {
      const key = (
        await FileHelper.string(sub.subpath('/mnt/public/api-key'))
          .read()
          .once()
      )?.trim()
      if (!key || !(await testConnection(id, target, key)))
        throw new Error(i18n('Check the local service and its API key.'))
      const { exitCode } = await sub.exec(
        ['deno', 'eval', '--no-config', configure],
        {
          user: 'profilarr',
          input: JSON.stringify({
            id,
            name: title + ' (StartOS)',
            url: 'http://127.0.0.1:' + localPort,
            direct: 'http://' + target,
            token,
          }),
        },
      )
      if (exitCode === 10)
        throw new Error(
          i18n('Set the admin password before starting the service.'),
        )
      if (exitCode === 11)
        throw new Error(
          i18n(
            'A conflicting connection already exists. Review it in the web interface.',
          ),
        )
      if (exitCode !== 0)
        throw new Error(
          i18n('Could not save the connection. Check the application logs.'),
        )
    },
  )
}

const names = {
  radarr: i18n('Connect Radarr'),
  sonarr: i18n('Connect Sonarr'),
}
export function connectionAction(id: Service) {
  return sdk.Action.withInput(
    `connect-${id}`,
    {
      name: names[id],
      description: i18n(
        'Test the local connection and add an instance without starting sync.',
      ),
      warning: null,
      group: null,
      visibility: 'enabled',
      allowedStatuses: 'only-running',
    },
    sdk.InputSpec.of({
      enabled: sdk.Value.toggle({
        name: i18n('Enable local connection'),
        description: i18n(
          'Switch off to block access and keep the entry. Changes restart the service.',
        ),
        default: true,
      }),
    }),
    async () => ({
      enabled: (await storeJson.read((s) => s[id]?.enabled).once()) ?? true,
    }),
    async ({ effects, input: { enabled } }) => {
      const current = await storeJson.read((s) => s[id]).once()
      const token =
        current?.token ??
        utils.getDefaultString({ charset: 'a-z,A-Z,0-9', len: 32 })
      if (enabled) await connect(effects, id, token)
      if (enabled !== current?.enabled)
        await storeJson.merge(effects, { [id]: { enabled, token } })
      return {
        version: '1',
        title: names[id],
        message: enabled
          ? i18n('Connection tested. Review sync settings in Profilarr.')
          : i18n('Local access disabled.'),
        result: null,
      }
    },
  )
}
