import type { Metadata } from 'next'
import { Space_Grotesk, IBM_Plex_Sans } from 'next/font/google'
import './globals.css'

const display = Space_Grotesk({
  subsets: ['latin'],
  variable: '--fonte-space-grotesk',
})

const texto = IBM_Plex_Sans({
  subsets: ['latin'],
  variable: '--fonte-ibm-plex',
  weight: ['400', '500', '600'],
})

export const metadata: Metadata = {
  title: 'Plano de Gastos',
  description: 'Planeje os gastos do mês, acompanhe cada envelope e veja o que sobrou.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${display.variable} ${texto.variable}`}>{children}</body>
    </html>
  )
}
