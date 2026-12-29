import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="h-36 w-full rounded-2xl bg-secondary/80" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardHeader className="space-y-3">
              <div className="h-10 w-10 rounded-xl bg-secondary" />
              <div className="h-4 w-3/4 rounded bg-secondary" />
              <div className="h-3 w-full rounded bg-secondary/70" />
              <div className="h-3 w-5/6 rounded bg-secondary/70" />
            </CardHeader>
            <CardContent>
              <div className="h-9 w-full rounded-lg bg-secondary" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="h-4 w-40 rounded bg-secondary" />
          <div className="h-12 w-full rounded-lg bg-secondary/70" />
          <div className="h-12 w-full rounded-lg bg-secondary/70" />
        </CardContent>
      </Card>
    </div>
  );
}
