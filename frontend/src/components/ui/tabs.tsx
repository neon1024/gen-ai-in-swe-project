import { createContext, useContext, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

const TabsContext = createContext<{ value: string; onValueChange: (value: string) => void }>({ value: '', onValueChange: () => undefined })

export function Tabs({ value, onValueChange, className, children }: { value: string; onValueChange: (value: string) => void; className?: string; children: ReactNode }) {
  return <TabsContext.Provider value={{ value, onValueChange }}><div className={cn(className)}>{children}</div></TabsContext.Provider>
}
export function TabsList({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="tablist" className={cn('inline-flex items-center gap-1 rounded-lg bg-muted p-1 text-muted-foreground', className)} {...props} />
}
export function TabsTrigger({ value, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { value: string }) {
  const tabs = useContext(TabsContext)
  return <button type="button" role="tab" aria-selected={tabs.value === value} onClick={() => tabs.onValueChange(value)} className={cn('inline-flex items-center justify-center min-h-11 rounded-md px-4 text-sm font-semibold transition-colors hover:text-foreground aria-selected:bg-card aria-selected:text-primary sm:min-h-9', className)} {...props} />
}
