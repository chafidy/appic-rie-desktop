import { join } from 'path'
import { is } from '@electron-toolkit/utils'

export function getIconPath(): string {
  return is.dev
    ? join(__dirname, '../../resources/icon.png')
    : join(process.resourcesPath, 'icon.png')
}
