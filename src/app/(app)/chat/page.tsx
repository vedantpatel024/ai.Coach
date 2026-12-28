import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatWorkspace } from "@/components/chat/chat-workspace";
import { requireUserForPage } from "@/lib/dal/auth";
import { getConversationMessages, listConversations } from "@/lib/dal/chat";

export const dynamic = "force-dynamic";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { supabase, user } = await requireUserForPage();
  const { id } = await searchParams;

  const conversations = await listConversations(supabase, user.id);
  const initialMessages = id
    ? await getConversationMessages(supabase, user.id, id)
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link href="/dashboard">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Workspace
          </Button>
        </Link>
      </div>

      <ChatWorkspace
        initialConversations={conversations}
        initialConversationId={id ?? null}
        initialMessages={initialMessages}
      />
    </div>
  );
}
