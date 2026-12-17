import { sdk } from '../sdk'
import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '2.3.1:2',
  releaseNotes: {
    en_US:
      'Set Admin Password creates the admin login. Existing credentials are preserved. Test releases with the built-in private parser. Connect Radarr or Sonarr from StartOS, then choose what to sync and when. Connecting alone does not change profiles.\n\n[Release notes](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    es_ES:
      'Establecer contraseña de administrador crea la cuenta admin y conserva las credenciales existentes al actualizar. Prueba los lanzamientos con el analizador privado integrado. Conecta Radarr o Sonarr desde StartOS y elige qué sincronizar y cuándo. La conexión por sí sola no cambia los perfiles.\n\n[Notas de la versión](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    de_DE:
      'Beim ersten Einrichten wird ein Passwort für admin erzeugt. Bestehende Zugangsdaten bleiben erhalten. Teste Releases mit dem integrierten privaten Parser. Verbinde Radarr oder Sonarr über StartOS und entscheide selbst, was wann synchronisiert wird. Die Verbindung allein ändert keine Profile.\n\n[Versionshinweise](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    pl_PL:
      'Ustawienie hasła administratora tworzy konto admin. Istniejące dane logowania zostają zachowane. Testuj wydania za pomocą wbudowanego prywatnego parsera. Połącz Radarr lub Sonarr w StartOS i wybierz, co i kiedy synchronizować. Samo połączenie nie zmienia profili.\n\n[Informacje o wydaniu](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
    fr_FR:
      'La configuration du mot de passe crée le compte admin. Les identifiants existants sont conservés. Testez les sorties avec l’analyseur privé intégré. Connectez Radarr ou Sonarr depuis StartOS, puis choisissez quoi synchroniser et quand. La connexion seule ne modifie aucun profil.\n\n[Notes de version](https://github.com/Dictionarry-Hub/profilarr/releases/tag/v2.3.1)',
  },
  migrations: {
    up: async ({ effects }) => {
      await sdk.action.clearTask(
        effects,
        'profilarr:create-administrator-account',
      )
    },
    down: IMPOSSIBLE,
  },
})
