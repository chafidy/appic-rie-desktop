import React, { useEffect, useState } from 'react'
import { Cashier } from './pages/Cashier'
import { Stock } from './pages/Stock'
import { Catalog } from './pages/Catalog'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import {
  CashierIcon,
  StockIcon,
  CatalogIcon,
  ReportsIcon,
  SettingsIcon
} from './components/common/Icons'
import { ToastContainer } from './components/common/ToastContainer'
import { SetupWizard } from './components/SetupWizard'
import { LicenseGate } from './components/LicenseGate'
import type { LicenseStatus, PageKey } from '@shared/types'

const pages: { key: PageKey; label: string; Icon: React.FC<React.SVGProps<SVGSVGElement>> }[] = [
  { key: 'caisse', label: 'Caisse', Icon: CashierIcon },
  { key: 'stock', label: 'Stock', Icon: StockIcon },
  { key: 'catalogue', label: 'Catalogue', Icon: CatalogIcon },
  { key: 'rapports', label: 'Rapports', Icon: ReportsIcon },
  { key: 'configuration', label: 'Configuration', Icon: SettingsIcon }
]

function App(): React.ReactElement {
  const [page, setPage] = useState<PageKey>('caisse')
  const [setupChecked, setSetupChecked] = useState(false)
  const [setupDone, setSetupDone] = useState(true)
  const [license, setLicense] = useState<LicenseStatus | null>(null)

  const loadLicense = (): void => {
    window.api.settings.getLicenseStatus().then(setLicense)
  }

  useEffect(() => {
    window.api.settings.getAll().then((settings) => {
      const setupTermine = settings.find((s) => s.key === 'setup_termine')?.value === '1'
      setSetupDone(setupTermine)
      setSetupChecked(true)
    })
    loadLicense()
  }, [])

  useEffect(() => {
    return window.api.app.onNavigate((targetPage) => setPage(targetPage))
  }, [])

  if (!setupChecked || !license) {
    return <div className="h-screen bg-gray-50" />
  }

  if (!setupDone) {
    return <SetupWizard onComplete={() => setSetupDone(true)} />
  }

  if (license.blocked) {
    return <LicenseGate onActivated={loadLicense} />
  }

  return (
    <div className="flex h-screen flex-col">
      {license.trialActive && (
        <div className="bg-amber-100 text-amber-800 text-sm px-4 py-1.5 text-center">
          Version d'essai — {license.trialDaysLeft} jour{license.trialDaysLeft > 1 ? 's' : ''}{' '}
          restant{license.trialDaysLeft > 1 ? 's' : ''}.{' '}
          <button
            onClick={() => setPage('configuration')}
            className="underline font-medium hover:text-amber-900"
          >
            Activer une licence
          </button>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <nav className="w-20 bg-gray-900 text-white flex flex-col items-center py-4 gap-2">
          {pages.map((p) => (
            <button
              key={p.key}
              onClick={() => setPage(p.key)}
              className={`w-16 py-3 rounded-lg flex flex-col items-center text-xs gap-1 ${
                page === p.key ? 'bg-primary-600' : 'hover:bg-gray-800'
              }`}
            >
              <p.Icon className="w-5 h-5" />
              {p.label}
            </button>
          ))}
        </nav>

        <main className="flex-1 min-w-0">
          {page === 'caisse' && <Cashier />}
          {page === 'stock' && <Stock />}
          {page === 'catalogue' && <Catalog />}
          {page === 'rapports' && <Reports />}
          {page === 'configuration' && <Settings onLicenseChange={loadLicense} />}
        </main>
      </div>

      <ToastContainer />
    </div>
  )
}

export default App
