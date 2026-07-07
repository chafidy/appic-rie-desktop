import React from 'react'
import { useToast } from '../../hooks/useToast'

const kindClasses = {
  error: 'bg-red-600 text-white',
  success: 'bg-green-600 text-white',
  info: 'bg-gray-800 text-white'
}

export const ToastContainer: React.FC = () => {
  const { toasts, dismiss } = useToast()

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-96 max-w-[90vw]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-lg shadow-lg px-4 py-3 text-sm flex items-start justify-between gap-3 ${kindClasses[toast.kind]}`}
        >
          <span className="flex-1">{toast.message}</span>
          <button
            onClick={() => dismiss(toast.id)}
            className="opacity-70 hover:opacity-100 leading-none"
            aria-label="Fermer"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  )
}
