import OperatorNav from './nav'

export default function OperatorLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col min-h-screen">
      <OperatorNav />
      <div className="flex-grow p-6">
        {children}
      </div>
    </div>
  )
}
