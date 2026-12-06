"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { FolderOpen, MessageSquare, Trash2 } from "lucide-react"
import { apiService, type LawyerConversationSummary } from "@/lib/api.service"
import { Button } from "@/components/ui/button"
import { DeleteConversationDialog } from "@/components/citizen/chat/delete-conversation-dialog"
import { Input } from "@/components/ui/input"

export function ChatHistory({ category }: { category: "matters" | "standalone" }) {
  const [chats, setChats] = useState<LawyerConversationSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [selected, setSelected] = useState<LawyerConversationSummary | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState("")
  const [search, setSearch] = useState("")
  const matters = category === "matters"
  const heading = matters ? "Matter chats" : "Standalone chats"
  const Icon = matters ? FolderOpen : MessageSquare

  useEffect(() => {
    let active = true
    setLoading(true)
    setFailed(false)
    apiService.listLawyerConversations()
      .then(rows => { if (active) setChats(rows.filter(chat => (chat.matterId !== null) === matters)) })
      .catch(() => { if (active) setFailed(true) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [matters, attempt])

  async function deleteChat(chat: LawyerConversationSummary) {
    const title = chat.title || "Untitled conversation"
    if (chat.matterId || deleting) return
    setDeleting(chat.id)
    setDeleteError("")
    try {
      await apiService.deleteLawyerConversation(chat.id)
      setChats(rows => rows.filter(row => row.id !== chat.id))
    } catch {
      setDeleteError(`Could not delete “${title}”. Please try again.`)
    } finally {
      setDeleting(null)
    }
  }

  const query = search.trim().toLowerCase()
  const visible = chats.filter(chat =>
    [chat.title || "Untitled conversation", chat.matter?.title, chat.summary].some(text => text?.toLowerCase().includes(query))
  )
  return (
    <section aria-label={heading} className="h-full overflow-y-auto">
      <div className="mx-auto max-w-4xl space-y-4 px-6 py-6">
        <h1 className="text-2xl font-semibold">{heading}</h1>
        <Input aria-label={`Search ${heading.toLowerCase()}`} placeholder="Search chats…" value={search} onChange={e => setSearch(e.target.value)} />
        {deleteError && <p role="alert" className="text-destructive">{deleteError}</p>}
        {loading ? <p role="status">Loading chats…</p> : failed ? (
          <div role="alert">Could not load chat history. <Button variant="outline" onClick={() => setAttempt(n => n + 1)}>Retry</Button></div>
        ) : visible.length === 0 ? (
          <p className="text-muted-foreground">{query ? "No matching chats." : `No ${heading.toLowerCase()} yet.`}</p>
        ) : (
          <ul className="space-y-2">
            {visible.map(chat => {
              const title = chat.title || "Untitled conversation"
              const date = chat.lastMessageAt ?? chat.createdAt
              const id = encodeURIComponent(chat.id)
              const href = chat.matterId ? `/assistant/matter/${encodeURIComponent(chat.matterId)}?conversation=${id}` : `/assistant/chat/${id}`
              return (
                <li key={chat.id} className="flex items-center gap-2 rounded-xl border bg-card pr-3">
                  <Link href={href} className="flex min-w-0 flex-1 items-center gap-4 rounded-xl p-4 hover:bg-accent focus-visible:outline-primary">
                    <Icon aria-hidden className="h-5 w-5 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{title}</p>
                      {chat.matter && <p className="truncate text-sm text-primary">{chat.matter.title}</p>}
                      {chat.summary && <p className="line-clamp-1 text-sm text-muted-foreground">{chat.summary}</p>}
                      <time dateTime={date} className="text-xs text-muted-foreground">{new Date(date).toLocaleDateString()}</time>
                    </div>
                  </Link>
                  {!matters && (
                    <Button variant="ghost" size="icon" aria-label={`Delete ${title}`} disabled={deleting !== null} onClick={() => setSelected(chat)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <DeleteConversationDialog
        open={selected !== null}
        conversationTitle={selected?.title || "Untitled conversation"}
        onOpenChange={open => { if (!open) setSelected(null) }}
        onConfirm={() => { if (selected) void deleteChat(selected) }}
      />
    </section>
  )
}
