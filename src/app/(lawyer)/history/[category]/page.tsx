import { notFound } from "next/navigation"
import { ChatHistory } from "@/components/lawyer/dashboard/chat-history"

export default async function HistoryCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params
  if (category !== "matters" && category !== "standalone") notFound()
  return <ChatHistory key={category} category={category} />
}
