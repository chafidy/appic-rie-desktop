import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { SalesService } from '../services/SalesService'
import {
  closeCashSchema,
  finalizeSaleSchema,
  getTransactionsSchema,
  parseOrThrow,
  transactionIdSchema
} from '../validation'

export function registerSalesHandlers(service: SalesService): void {
  ipcMain.handle(IPC.sales.finalize, (_event, payload) =>
    service.finalizeSale(parseOrThrow(finalizeSaleSchema, payload))
  )

  ipcMain.handle(IPC.sales.closeCash, (_event, payload) =>
    service.closeCash(parseOrThrow(closeCashSchema, payload))
  )

  ipcMain.handle(IPC.sales.getOpenCashStatus, () => service.getOpenCashStatus())

  ipcMain.handle(IPC.sales.getTransactions, (_event, params) =>
    service.getTransactions(parseOrThrow(getTransactionsSchema, params ?? {}))
  )

  ipcMain.handle(IPC.sales.getTransaction, (_event, id) =>
    service.getTransaction(parseOrThrow(transactionIdSchema, id))
  )

  ipcMain.handle(IPC.sales.cancelTransaction, (_event, id) =>
    service.cancelTransaction(parseOrThrow(transactionIdSchema, id))
  )
}
