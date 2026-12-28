import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  FileSearch,
  FileText,
  History,
  Map,
  MessageSquareText,
  Sparkles,
} from "lucide-react";
import { CAREER_TOOLS, type CareerTool } from "@/lib/tools";
import type { HistoryItem } from "@/lib/dal/history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const TOOL_ICONS: Record<
  CareerTool["id"],
  React.ComponentType<{ className?: string }>
> = {
  chat: MessageSquareText,
  resume: FileSearch,
  roadmap: Map,
  "cover-letter": FileText,
};

export function DashboardView({
  recentItems = [],
}: {
  recentItems?: HistoryItem[];
}) {
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section
        aria-label="Workspace overview"
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-6 text-white shadow-sm sm:p-8"
      >
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/95">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Your Private Career Workspace</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            AI Career Coach Agent
          </h2>
          <p className="text-sm leading-relaxed text-indigo-50 sm:text-base">
            Smarter career decisions start here — get tailored Q&amp;A guidance,
            rubric-based PDF resume feedback, visual learning roadmaps, and
            honest cover letters grounded in your real experience.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/chat">
              <Button
                size="lg"
                className="bg-white text-indigo-700 hover:bg-indigo-50"
              >
                Let&apos;s Get Started
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/profile">
              <Button
                size="lg"
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                Complete Profile
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Available AI Tools */}
      <section aria-labelledby="ai-tools-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="ai-tools-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Available AI Tools
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose a tool below to start a new career coaching session.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAREER_TOOLS.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            return (
              <Card
                key={tool.id}
                className="flex flex-col justify-between transition-shadow hover:shadow-md"
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge variant="secondary">{tool.badge}</Badge>
                  </div>
                  <CardTitle className="text-base">{tool.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {tool.description}
                  </CardDescription>
                </CardHeader>
                <CardFooter>
                  <Link href={tool.href} className="w-full">
                    <Button variant="dark" className="w-full justify-between">
                      <span>{tool.ctaLabel}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Previous History */}
      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="history-heading"
              className="text-lg font-semibold tracking-tight text-foreground"
            >
              Previous History
            </h2>
            <p className="text-sm text-muted-foreground">
              Your saved chats, resume analyses, roadmaps, and cover letters.
            </p>
          </div>
          <Link href="/history">
            <Button variant="outline" size="sm">
              View All
            </Button>
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                <History className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                No career sessions yet
              </h3>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                Your private history will appear here once you run an AI Career
                Q&amp;A, Resume Analysis, Roadmap, or Cover Letter.
              </p>
              <div className="mt-4">
                <Link href="/chat">
                  <Button size="sm">Start Your First Session</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {recentItems.map((item) => (
              <Card key={`${item.type}-${item.id}`}>
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-muted-foreground">
                      {item.subtitle} ·{" "}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Link href={item.href}>
                    <Button variant="outline" size="sm" className="gap-1.5">
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
