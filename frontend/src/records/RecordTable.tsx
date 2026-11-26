import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  createTable,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { useResource } from '../api'
import { dateLabel, money } from '../format'
import { statuses, type Contact, type Deal, type Kind, type Organization } from '../types'
import { Icon, LateLabel, Loading, PageHeader, StageLabel } from '../ui'
import { DeleteRecord } from './DeleteRecord'
import { labels } from './labels'
import { RecordForm } from './RecordForm'

export type RecordRow = { id: number; name: string } & Partial<Organization & Contact & Deal>
type Key = Exclude<keyof RecordRow, 'id'>
type Column = [key: Key, title: string]

const name: Column = ['name', 'Name']
const organization: Column = ['organization_name', 'Organization']
const fields: Record<Kind, Column[]> = {
  organizations: [name, ['website', 'Website'], ['industry', 'Industry']],
  contacts: [
    name,
    organization,
    ['status', 'Status'],
    ['email', 'Email'],
    ['phone', 'Phone'],
    ['job_title', 'Job title'],
  ],
  deals: [
    name,
    organization,
    ['main_contact_name', 'Main contact'],
    ['stage', 'Stage'],
    ['value_cents', 'Value'],
    ['probability', 'Probability'],
    ['close_date', 'Close date'],
  ],
}

function cell(kind: Kind, key: Key, row: RecordRow) {
  const value = row[key]
  switch (key) {
    case 'name':
      return (
        <Link className="record-link" to={`/${kind}/${row.id}`}>
          {row.name}
        </Link>
      )
    case 'organization_name':
      return <Link to={`/organizations/${row.organization_id}`}>{row.organization_name}</Link>
    case 'main_contact_name':
      return row.main_contact_id ? (
        <Link to={`/contacts/${row.main_contact_id}`}>{row.main_contact_name}</Link>
      ) : (
        '—'
      )
    case 'stage':
      return row.stage && <StageLabel stage={row.stage} />
    case 'status':
      return (
        <span className="status-label" data-status={row.status}>
          {row.status}
        </span>
      )
    case 'close_date':
      return (
        row.close_date && (
          <span className="close-date">
            <time dateTime={row.close_date}>{dateLabel(row.close_date, true)}</time>
            {row.late && <LateLabel />}
          </span>
        )
      )
    case 'value_cents':
      return <span className="numeric">{money(row.value_cents!)}</span>
    case 'probability':
      return <span className="numeric">{row.probability}%</span>
    default:
      return value ? String(value) : '—'
  }
}

export function RecordTable({ kind }: { kind: Kind }) {
  const resource = useResource<RecordRow[]>(`/${kind}`)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }])
  const [dialog, setDialog] = useState<{ action: 'form' | 'delete'; row?: RecordRow }>()
  const { one, many } = labels[kind]
  const close = () => setDialog(undefined)
  const saved = () => {
    close()
    resource.reload()
  }
  const needle = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    const searchable = kind === 'deals' ? fields.deals.slice(0, 4) : fields[kind]
    return (resource.data ?? []).filter(
      (row) =>
        (status === 'All' || row.status === status) &&
        searchable.some(([key]) =>
          String(row[key] ?? '')
            .toLowerCase()
            .includes(needle),
        ),
    )
  }, [resource.data, status, needle, kind])
  const columns = useMemo<ColumnDef<RecordRow>[]>(
    () => [
      ...fields[kind].map(([key, title]): ColumnDef<RecordRow> => ({
        id: key,
        accessorFn: (row) => row[key] ?? undefined,
        header: title,
        cell: ({ row }) => cell(kind, key, row.original),
        sortingFn: key === 'name' || key === 'close_date' ? 'text' : 'auto',
        sortUndefined: 'last',
      })),
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row: { original: row } }) => (
          <div className="row-actions">
            <button
              className="text-button"
              aria-label={`Edit ${row.name}`}
              onClick={() => setDialog({ action: 'form', row })}
            >
              Edit
            </button>
            <button
              className="text-button destructive"
              aria-label={`Delete ${row.name}`}
              onClick={() => setDialog({ action: 'delete', row })}
            >
              Delete
            </button>
          </div>
        ),
      },
    ],
    [kind],
  )
  const table = useMemo(() => {
    const instance = createTable({
      data: filtered,
      columns,
      state: {},
      onSortingChange: setSorting,
      onStateChange: () => {},
      renderFallbackValue: null,
      getCoreRowModel: getCoreRowModel(),
      getSortedRowModel: getSortedRowModel(),
      enableMultiSort: false,
      enableSortingRemoval: false,
    })
    instance.setOptions((options) => ({ ...options, state: { ...instance.initialState, sorting } }))
    return instance
  }, [columns, filtered, sorting])
  const rows = table.getRowModel().rows

  return (
    <>
      <PageHeader title={many}>
        <button className="button primary" onClick={() => setDialog({ action: 'form' })}>
          <Icon name="add" />
          Add {one}
        </button>
      </PageHeader>
      <section className="panel table-panel" aria-label={`${many} table`}>
        <div className="toolbar">
          <label>
            Search {many.toLowerCase()}
            <input
              type="search"
              name="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          {kind === 'contacts' && (
            <label>
              Status
              <select
                name="status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option>All</option>
                {statuses.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map(({ column, id, getContext }) => {
                    const direction = column.getIsSorted()
                    const heading = flexRender(column.columnDef.header, getContext())
                    return (
                      <th
                        key={id}
                        scope="col"
                        aria-sort={
                          direction === 'asc'
                            ? 'ascending'
                            : direction === 'desc'
                              ? 'descending'
                              : undefined
                        }
                      >
                        {column.getCanSort() ? (
                          <button className="table-sort" onClick={column.getToggleSortingHandler()}>
                            {heading}
                            {direction && (
                              <span aria-hidden="true">{direction === 'asc' ? '↑' : '↓'}</span>
                            )}
                          </button>
                        ) : (
                          heading
                        )}
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.original.id}>
                  {row.getVisibleCells().map((item) => (
                    <td key={item.id}>
                      {flexRender(item.column.columnDef.cell, item.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!resource.data ? (
          <Loading error={resource.error} />
        ) : (
          rows.length === 0 && (
            <p className="message" role="status">
              {resource.data.length
                ? `No ${many.toLowerCase()} match your search or filters.`
                : `No ${many.toLowerCase()} yet.`}
            </p>
          )
        )}
      </section>
      {dialog?.action === 'form' && (
        <RecordForm kind={kind} record={dialog.row} onClose={close} onSaved={saved} />
      )}
      {dialog?.action === 'delete' && dialog.row && (
        <DeleteRecord kind={kind} record={dialog.row} onClose={close} onDeleted={saved} />
      )}
    </>
  )
}
