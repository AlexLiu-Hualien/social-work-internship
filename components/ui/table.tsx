import * as React from "react"

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...props }, ref) => (
    <div className="relative w-full overflow-auto">
      <table ref={ref} className={"w-full caption-bottom text-sm " + (className || "")} {...props} />
    </div>
  )
)
Table.displayName = "Table"

export const TableHeader = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <thead className={"[&_tr]:border-b " + (className || "")} {...props} />
)
export const TableBody = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tbody className={"[&_tr:last-child]:border-0 " + (className || "")} {...props} />
)
export const TableFooter = ({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) => (
  <tfoot className={"bg-neutral-100 font-medium text-neutral-900 " + (className || "")} {...props} />
)
export const TableRow = ({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) => (
  <tr className={"border-b transition-colors hover:bg-neutral-50/50 " + (className || "")} {...props} />
)
export const TableHead = ({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
  <th
    className={
      "h-10 px-2 text-left align-middle font-medium text-neutral-600 [&:has([role=checkbox])]:pr-0 " + (className || "")
    }
    {...props}
  />
)
export const TableCell = ({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) => (
  <td className={"p-2 align-middle [&:has([role=checkbox])]:pr-0 " + (className || "")} {...props} />
)
export const TableCaption = ({ className, ...props }: React.HTMLAttributes<HTMLTableCaptionElement>) => (
  <caption className={"mt-4 text-sm text-neutral-500 " + (className || "")} {...props} />
)
