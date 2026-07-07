// Noms des canaux IPC partagés entre main, preload et renderer

export const IPC = {
  app: {
    navigate: 'app:navigate'
  },
  sales: {
    finalize: 'sales:finalize',
    closeCash: 'sales:closeCash',
    getOpenCashStatus: 'sales:getOpenCashStatus',
    getTransactions: 'sales:getTransactions',
    getTransaction: 'sales:getTransaction',
    cancelTransaction: 'sales:cancelTransaction',
    printReceipt: 'sales:printReceipt'
  },
  stock: {
    getInventory: 'stock:getInventory',
    recordInbound: 'stock:recordInbound',
    recordLoss: 'stock:recordLoss',
    getLowStockAlerts: 'stock:getLowStockAlerts',
    getMovements: 'stock:getMovements',
    exportInventory: 'stock:exportInventory'
  },
  catalog: {
    createProduct: 'catalog:createProduct',
    updateProduct: 'catalog:updateProduct',
    deleteProduct: 'catalog:deleteProduct',
    search: 'catalog:search',
    getByBarcode: 'catalog:getByBarcode',
    getCategories: 'catalog:getCategories',
    importFromFile: 'catalog:importFromFile',
    export: 'catalog:export'
  },
  reports: {
    getDailyStats: 'reports:getDailyStats',
    getTopProducts: 'reports:getTopProducts',
    getProfitAnalysis: 'reports:getProfitAnalysis',
    getCashClosures: 'reports:getCashClosures',
    exportForAccounting: 'reports:exportForAccounting',
    getDashboard: 'reports:getDashboard'
  },
  settings: {
    getAll: 'settings:getAll',
    update: 'settings:update',
    pickFile: 'settings:pickFile',
    pickFolder: 'settings:pickFolder',
    exportBackup: 'settings:exportBackup',
    restoreBackup: 'settings:restoreBackup',
    getPrinters: 'settings:getPrinters',
    runAutoBackupNow: 'settings:runAutoBackupNow',
    completeSetup: 'settings:completeSetup',
    getLicenseStatus: 'settings:getLicenseStatus',
    activateLicense: 'settings:activateLicense'
  }
} as const
