import { useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router"
import {
  BookOpen,
  ChevronDown,
  Clock3,
  Command,
  Filter,
  FunctionSquare,
  Keyboard,
  Search,
  Sigma,
  Sparkles,
  type LucideIcon,
} from "lucide-react"

import type { Route } from "./+types/prototype.reference"
import { PrototypeSwitcher } from "~/components/prototype-switcher"

// Prototype question: three variants of an Excel reference page, switchable via ?variant=, on /prototype/reference.

const variants = [
  { key: "A", name: "Centered reference" },
  { key: "B", name: "Workspace split" },
  { key: "C", name: "Dense command index" },
]

const tabs = ["Shortcuts", "Formulas", "Formatting", "Advanced", "Functions"]

const shortcutGroups = [
  {
    name: "File",
    rows: [
      ["Create new workbook", ["Ctrl", "N"], ["⌘", "N"]],
      ["Open workbook", ["Ctrl", "O"], ["⌘", "O"]],
      ["Save workbook", ["Ctrl", "S"], ["⌘", "S"]],
      ["Print workbook", ["Ctrl", "P"], ["⌘", "P"]],
    ],
  },
  {
    name: "Editing",
    rows: [
      ["Cut selection", ["Ctrl", "X"], ["⌘", "X"]],
      ["Copy selection", ["Ctrl", "C"], ["⌘", "C"]],
      ["Paste selection", ["Ctrl", "V"], ["⌘", "V"]],
      ["Undo action", ["Ctrl", "Z"], ["⌘", "Z"]],
    ],
  },
]

const formulaCards = [
  {
    title: "Lookup",
    formula: "=XLOOKUP(E2,A:A,B:B)",
    note: "Find matching row values without nested indexes.",
  },
  {
    title: "Clean text",
    formula: "=TRIM(PROPER(A2))",
    note: "Normalize names before matching or exporting.",
  },
  {
    title: "Flag overdue",
    formula: '=IF(TODAY()>D2,"Late","On track")',
    note: "Readable status labels from date comparisons.",
  },
]

const techniques = [
  ["Flash Fill", "Pattern-match adjacent examples to split or clean columns."],
  ["Freeze Panes", "Keep headings visible while reviewing long sheets."],
  ["Quick Analysis", "Preview totals, charts, and formatting from a selection."],
  ["Format Painter", "Apply consistent cell styles across messy reports."],
]

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Prototype - Excel Reference" },
    {
      name: "description",
      content: "Throwaway prototype for an Excel shortcuts and formulas reference page.",
    },
  ]
}

export default function ReferencePrototype() {
  const [searchParams] = useSearchParams()
  const variant = searchParams.get("variant") ?? "A"

  return (
    <>
      {variant === "B" ? (
        <WorkspaceSplit />
      ) : variant === "C" ? (
        <DenseCommandIndex />
      ) : (
        <CenteredReference />
      )}
      <PrototypeSwitcher variants={variants} current={variant} />
    </>
  )
}

function TopBar({ wide = false }: { wide?: boolean }) {
  return (
    <header className="border-b border-zinc-200 bg-white/95">
      <div
        className={`mx-auto flex h-14 items-center justify-between px-5 ${
          wide ? "max-w-7xl" : "max-w-3xl"
        }`}
      >
        <Link to="/prototype/reference" className="flex items-center gap-2 text-sm font-semibold">
          <span className="flex size-5 items-center justify-center rounded bg-emerald-700 text-[11px] font-bold text-white">
            X
          </span>
          Excel Tips & Tricks
        </Link>
        <div className="hidden items-center gap-1 text-xs text-zinc-400 sm:flex">
          Press <KeyCap>/</KeyCap> to search
        </div>
      </div>
    </header>
  )
}

function SearchBox({ compact = false }: { compact?: boolean }) {
  return (
    <label
      className={`flex items-center gap-3 rounded-lg border border-zinc-200 bg-white px-4 text-zinc-500 shadow-sm ${
        compact ? "h-10" : "h-12"
      }`}
    >
      <Search className="size-4 shrink-0" />
      <input
        className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400"
        placeholder="Search shortcuts, formulas, or functions..."
      />
      <KeyCap>/</KeyCap>
    </label>
  )
}

function TabRow({ active = "Shortcuts" }: { active?: string }) {
  return (
    <div className="flex min-w-0 gap-5 overflow-x-auto border-b border-zinc-200 text-sm">
      {tabs.map((tab) => (
        <button
          key={tab}
          className={`h-11 shrink-0 border-b-2 px-1 text-left ${
            tab === active
              ? "border-emerald-700 font-medium text-zinc-950"
              : "border-transparent text-zinc-500"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  )
}

function ShortcutTable({ contained = true }: { contained?: boolean }) {
  return (
    <div className="space-y-7">
      {shortcutGroups.map((group) => (
        <section key={group.name}>
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
            {group.name}
          </h3>
          <div
            className={
              contained
                ? "overflow-hidden rounded-lg border border-zinc-200 bg-white"
                : "overflow-hidden border-y border-zinc-200 bg-white"
            }
          >
            <div className="grid grid-cols-[1fr_96px_86px] border-b border-zinc-100 bg-zinc-50 px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              <span>Action</span>
              <span>Windows</span>
              <span>Mac</span>
            </div>
            {group.rows.map(([action, windows, mac]) => (
              <div
                key={action as string}
                className="grid grid-cols-[1fr_96px_86px] items-center border-b border-zinc-100 px-4 py-3 text-sm last:border-b-0"
              >
                <span className="min-w-0 pr-4 text-zinc-800">{action as string}</span>
                <span className="flex gap-1">{(windows as string[]).map((key) => <KeyCap key={key}>{key}</KeyCap>)}</span>
                <span className="flex gap-1">{(mac as string[]).map((key) => <KeyCap key={key}>{key}</KeyCap>)}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function KeyCap({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] font-medium text-zinc-600 shadow-[inset_0_-1px_0_rgba(0,0,0,0.04)]">
      {children}
    </kbd>
  )
}

function CenteredReference() {
  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-950">
      <TopBar />
      <div className="mx-auto max-w-3xl px-5 pb-28 pt-16">
        <section className="max-w-xl">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
            A practical reference
          </p>
          <h1 className="text-4xl font-bold leading-[1.05] tracking-normal sm:text-5xl">
            Excel shortcuts, formulas & techniques, all in one place.
          </h1>
          <p className="mt-5 text-base leading-7 text-zinc-600">
            A fast, searchable guide to the keyboard shortcuts, formulas, formatting
            tricks, and advanced features that make everyday work in Excel quicker.
          </p>
        </section>

        <div className="mt-8">
          <SearchBox />
        </div>

        <div className="mt-9">
          <TabRow />
        </div>

        <section className="mt-9">
          <div className="mb-5 flex items-end justify-between border-b border-zinc-200 pb-3">
            <h2 className="text-2xl font-semibold">Shortcuts</h2>
            <span className="text-xs font-medium text-zinc-400">Keyboard</span>
          </div>
          <div className="mb-6 flex items-center gap-3">
            <span className="text-xs text-zinc-500">Filter by category</span>
            <button className="inline-flex h-10 items-center gap-6 rounded-md border border-zinc-200 bg-white px-3 text-sm text-zinc-700 shadow-sm">
              All categories
              <ChevronDown className="size-4 text-zinc-400" />
            </button>
          </div>
          <ShortcutTable />
        </section>
      </div>
    </main>
  )
}

function WorkspaceSplit() {
  return (
    <main className="min-h-screen bg-white text-zinc-950">
      <TopBar wide />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-0 px-5 pb-28 lg:grid-cols-[260px_1fr_300px]">
        <aside className="hidden border-r border-zinc-200 pt-8 lg:block">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-zinc-400">
            Reference
          </p>
          <nav className="space-y-1 pr-5 text-sm">
            {tabs.map((tab) => (
              <button
                key={tab}
                className={`flex h-10 w-full items-center justify-between rounded-md px-3 text-left ${
                  tab === "Shortcuts" ? "bg-emerald-50 text-emerald-900" : "text-zinc-600"
                }`}
              >
                {tab}
                {tab === "Shortcuts" && <Keyboard className="size-4" />}
              </button>
            ))}
          </nav>
        </aside>

        <section className="px-0 pt-10 lg:px-10">
          <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
                Excel reference
              </p>
              <h1 className="max-w-2xl text-4xl font-bold leading-tight">
                Find the exact shortcut, formula, or technique while you work.
              </h1>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs text-zinc-500 sm:w-64">
              <Metric value="84" label="Shortcuts" />
              <Metric value="42" label="Formulas" />
              <Metric value="18" label="Guides" />
            </div>
          </div>
          <SearchBox compact />
          <div className="mt-7">
            <ShortcutTable contained={false} />
          </div>
        </section>

        <aside className="border-t border-zinc-200 pt-8 lg:border-l lg:border-t-0 lg:pl-6">
          <h2 className="mb-4 text-sm font-semibold">Popular formulas</h2>
          <div className="space-y-3">
            {formulaCards.map((card) => (
              <article key={card.title} className="rounded-lg border border-zinc-200 p-4">
                <div className="mb-2 flex items-center gap-2">
                  <FunctionSquare className="size-4 text-emerald-700" />
                  <h3 className="text-sm font-semibold">{card.title}</h3>
                </div>
                <code className="block rounded bg-zinc-50 px-2 py-1 text-xs text-zinc-700">
                  {card.formula}
                </code>
                <p className="mt-2 text-xs leading-5 text-zinc-500">{card.note}</p>
              </article>
            ))}
          </div>
        </aside>
      </div>
    </main>
  )
}

function DenseCommandIndex() {
  const [query, setQuery] = useState("")
  const items = useMemo(
    () => [
      ...shortcutGroups.flatMap((group) =>
        group.rows.map(([title]) => ({
          title: title as string,
          section: group.name,
          type: "Shortcut",
          icon: Keyboard,
        }))
      ),
      ...formulaCards.map((card) => ({
        title: card.title,
        section: card.formula,
        type: "Formula",
        icon: Sigma,
      })),
      ...techniques.map(([title, section]) => ({
        title,
        section,
        type: "Technique",
        icon: Sparkles,
      })),
    ],
    []
  )
  const filtered = items.filter((item) =>
    `${item.title} ${item.section} ${item.type}`.toLowerCase().includes(query.toLowerCase())
  )

  return (
    <main className="min-h-screen bg-zinc-100 text-zinc-950">
      <TopBar wide />
      <div className="mx-auto max-w-6xl px-5 pb-28 pt-8">
        <section className="grid gap-6 border-b border-zinc-200 pb-7 lg:grid-cols-[1fr_420px] lg:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
              Command index
            </p>
            <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
              One searchable control room for everyday Excel work.
            </h1>
          </div>
          <label className="flex h-12 items-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 shadow-sm">
            <Command className="size-4 text-zinc-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              placeholder="Filter the command index..."
            />
          </label>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
          <aside className="grid grid-cols-2 gap-2 lg:block lg:space-y-2">
            <Pill icon={Keyboard} label="Shortcuts" count="84" active />
            <Pill icon={Sigma} label="Formulas" count="42" />
            <Pill icon={Filter} label="Formatting" count="27" />
            <Pill icon={BookOpen} label="Techniques" count="18" />
          </aside>

          <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <div className="grid grid-cols-[36px_1fr_86px] border-b border-zinc-100 bg-zinc-50 px-3 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 sm:grid-cols-[44px_1fr_110px_130px] sm:px-4">
              <span />
              <span>Name</span>
              <span>Type</span>
              <span className="hidden sm:block">Context</span>
            </div>
            {filtered.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={`${item.type}-${item.title}`}
                  className="grid grid-cols-[36px_1fr_86px] items-center border-b border-zinc-100 px-3 py-3 last:border-b-0 sm:grid-cols-[44px_1fr_110px_130px] sm:px-4"
                >
                  <span className="flex size-8 items-center justify-center rounded-md bg-zinc-100 text-zinc-600">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    <p className="truncate text-xs text-zinc-500">{item.section}</p>
                  </div>
                  <span className="text-sm text-zinc-600">{item.type}</span>
                  <span className="hidden items-center gap-1 text-xs text-zinc-500 sm:flex">
                    <Clock3 className="size-3" />
                    Daily work
                  </span>
                </div>
              )
            })}
          </section>
        </div>
      </div>
    </main>
  )
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-3">
      <p className="text-lg font-semibold text-zinc-950">{value}</p>
      <p>{label}</p>
    </div>
  )
}

function Pill({
  icon: Icon,
  label,
  count,
  active = false,
}: {
  icon: LucideIcon
  label: string
  count: string
  active?: boolean
}) {
  return (
    <button
      className={`flex h-12 w-full items-center justify-between rounded-lg border px-3 text-sm ${
        active
          ? "border-emerald-700 bg-emerald-700 text-white"
          : "border-zinc-200 bg-white text-zinc-700"
      }`}
    >
      <span className="flex items-center gap-2">
        <Icon className="size-4" />
        {label}
      </span>
      <span className={active ? "text-white/75" : "text-zinc-400"}>{count}</span>
    </button>
  )
}
